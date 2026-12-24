import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { restaurantes } from "@/lib/cardapio";
import {
  acompanhar,
  type Consultar,
  enviarPedido,
  fecharMesa,
  lerPainel,
  liberarMesa,
  mudarEstado,
  NovoPedido,
  PedidoRecusado,
} from "@/servidor/pedidos";
import { conferirSenha, criarSessao, embaralhar, sessaoValida } from "@/servidor/sessao";

const casa = restaurantes[0];
const cheeseburger = 3900;
const db = new PGlite();
const consultar: Consultar = async (texto, valores) => (await db.query<Record<string, unknown>>(texto, valores)).rows;
const novo = (mesa = 7, mais = {}) => ({
  id: crypto.randomUUID(),
  mesa,
  observacao: "",
  itens: [{ slug: "cheeseburger", quantidade: 2 }],
  totalCentavos: 2 * cheeseburger,
  ...mais,
});
const enviar = (p = novo()) => enviarPedido(consultar, casa, p);

beforeAll(() => db.exec(readFileSync("banco/esquema.sql", "utf8")));
beforeEach(() => db.exec("truncate pedidos, mesas, tentativas_de_senha"));
afterAll(() => db.close());

describe("pedido até a cozinha", () => {
  it("o esquema pode rodar de novo sem erro", () => expect(db.exec(readFileSync("banco/esquema.sql", "utf8"))).resolves.toBeDefined());

  it("espera o garçom na primeira vez e vai direto depois de liberada a mesa", async () => {
    const primeiro = await enviar();
    expect(primeiro).toMatchObject({ estado: "aguardando", mesa: 7, totalCentavos: 7800 });
    await liberarMesa(consultar, casa.slug, 7);
    expect((await acompanhar(consultar, casa.slug, [primeiro.id]))[0].estado).toBe("novo");
    expect((await enviar()).estado).toBe("novo");
    expect((await enviar(novo(8))).estado).toBe("aguardando");
    await fecharMesa(consultar, casa.slug, 7);
    expect((await enviar()).estado).toBe("aguardando");
  });

  it("mesa esquecida aberta fecha sozinha", async () => {
    await liberarMesa(consultar, casa.slug, 7);
    await db.exec("update mesas set aberta_ate = now() - interval '1 minute'");
    expect((await enviar()).estado).toBe("aguardando");
  });

  it("reenviar o mesmo pedido não duplica, nem com a mesa no limite", async () => {
    const p = novo();
    const [a, b] = await Promise.all([enviar(p), enviar(p)]);
    expect(a.numero).toBe(b.numero);
    await enviar();
    await enviar();
    expect((await enviar(p)).numero).toBe(a.numero);
    expect((await lerPainel(consultar, casa.slug)).comandas).toHaveLength(3);
  });

  it("limita pedidos sem garçom e libera a fila depois do prazo", async () => {
    for (let i = 0; i < 3; i++) await enviar();
    await expect(enviar()).rejects.toThrow(PedidoRecusado);
    await db.exec("update pedidos set criado_em = now() - interval '3 hours'");
    await enviar();
    expect((await lerPainel(consultar, casa.slug)).comandas).toHaveLength(1);
  });

  it("recusa mesa e prato que não existem e ignora preço vindo do celular", async () => {
    await expect(enviar(novo(casa.mesas + 1))).rejects.toThrow(PedidoRecusado);
    await expect(enviar(novo(1, { itens: [{ slug: "inventado", quantidade: 1 }] }))).rejects.toThrow(PedidoRecusado);
    const adulterado = NovoPedido.parse(novo(1, { itens: [{ slug: "cheeseburger", quantidade: 1, precoCentavos: 1, nome: "x" }], totalCentavos: cheeseburger }));
    expect((await enviar(adulterado)).totalCentavos).toBe(3900);
    expect(NovoPedido.safeParse(novo(1, { itens: [{ slug: "cheeseburger", quantidade: 0 }] })).success).toBe(false);
    expect(NovoPedido.safeParse(novo(1, { observacao: "a".repeat(301) })).success).toBe(false);
  });

  it("segue o caminho da cozinha e o segundo tablet não atropela o primeiro", async () => {
    await liberarMesa(consultar, casa.slug, 7);
    const { id } = await enviar();
    const mudar = (de: Parameters<typeof mudarEstado>[3], para: Parameters<typeof mudarEstado>[4]) => mudarEstado(consultar, casa.slug, id, de, para);
    expect(await mudar("novo", "pronto")).toBe(false);
    expect(await mudar("novo", "preparando")).toBe(true);
    expect(await mudar("novo", "preparando")).toBe(false);
    expect(await mudar("preparando", "pronto")).toBe(true);
    expect(await mudar("pronto", "entregue")).toBe(true);
    expect((await lerPainel(consultar, casa.slug)).comandas[0].estado).toBe("entregue");
    expect(await mudarEstado(consultar, "outro", id, "entregue", "pronto")).toBe(false);
  });

  it("um restaurante não vê os pedidos do outro", async () => {
    const { id } = await enviar();
    expect(await acompanhar(consultar, "outro", [id])).toEqual([]);
    expect((await lerPainel(consultar, "outro")).comandas).toEqual([]);
  });
});

describe("senha da cozinha", () => {
  const tentar = (tentativa: string, origem = "a") =>
    conferirSenha(consultar, { chave: "cozinha:casa", senha: "certa", tentativa, origem, segredo: "s" });

  it("bloqueia quem insiste, sem travar os outros", async () => {
    for (let i = 0; i < 8; i++) expect(await tentar("errada")).toBe("errada");
    expect(await tentar("certa")).toBe("bloqueada");
    expect(await tentar("certa", "b")).toBe("certa");
  });

  it("senha trocada fica embaralhada e continua entrando", async () => {
    const senha = embaralhar("nova senha");
    expect(senha).not.toContain("nova");
    expect(embaralhar("nova senha")).not.toBe(senha);
    const com = (tentativa: string) => conferirSenha(consultar, { chave: "c", senha, tentativa, origem: "z", segredo: "s" });
    expect(await com("nova senha")).toBe("certa");
    expect(await com("outra")).toBe("errada");
    expect(await com(senha)).toBe("errada"); // vazar o banco não dá a senha
  });

  it("não guarda o IP", async () => {
    await tentar("errada", "203.0.113.9");
    expect(JSON.stringify(await consultar("select * from tentativas_de_senha", []))).not.toContain("203.0.113.9");
  });

  it("a sessão vence e cai com troca de senha, de restaurante ou adulteração", () => {
    const sessao = criarSessao("s", "casa", "1", 16, 0);
    expect(sessaoValida("s", "casa", "1", sessao, 1000)).toBe(true);
    expect(sessaoValida("s", "casa", "2", sessao, 1000)).toBe(false);
    expect(sessaoValida("s", "outra", "1", sessao, 1000)).toBe(false);
    expect(sessaoValida("s", "casa", "1", sessao, 17 * 3_600_000)).toBe(false);
    expect(sessaoValida("s", "casa", "1", sessao.replace(/^\d+/, "99999999999999"), 1000)).toBe(false);
    expect(sessaoValida("s", "casa", "1", undefined)).toBe(false);
  });
});
