import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { pratosDe, precosDe, restaurantes } from "@/lib/cardapio";
import { escreverPreco, lerPreco } from "@/lib/formato";
import { ajustarPrato, comAjustes, definirMesas, gravarSenha, lerSenha, lerVendas, MudancaNoPrato } from "@/servidor/gestao";
import { type Consultar, enviarPedido, PedidoRecusado } from "@/servidor/pedidos";

const casa = restaurantes[0];
const db = new PGlite();
const consultar: Consultar = async (texto, valores) => (await db.query<Record<string, unknown>>(texto, valores)).rows;
const pratoAgora = async (slug: string) => pratosDe(await comAjustes(consultar, casa)).find((p) => p.slug === slug)!;
const enviar = async (totalCentavos: number, id = crypto.randomUUID()) =>
  enviarPedido(consultar, await comAjustes(consultar, casa), {
    id,
    mesa: 1,
    observacao: "",
    itens: [{ slug: "cheeseburger", quantidade: 1 }],
    totalCentavos,
  });

beforeAll(() => db.exec(readFileSync("banco/esquema.sql", "utf8")));
beforeEach(() => db.exec("truncate pedidos, mesas, ajustes_de_pratos, configuracoes"));
afterAll(() => db.close());

describe("ajustes do dono", () => {
  it("sem ajustes, vale o cardápio do arquivo", async () => expect(await comAjustes(consultar, casa)).toEqual(casa));

  it("cada mudança preserva as outras", async () => {
    await ajustarPrato(consultar, casa.slug, "cheeseburger", { precoCentavos: 4290 });
    await ajustarPrato(consultar, casa.slug, "cheeseburger", { esgotado: true });
    await ajustarPrato(consultar, casa.slug, "cheeseburger", { nome: "X-burger", descricao: "" });
    expect(await pratoAgora("cheeseburger")).toMatchObject({ preco: 42.9, esgotado: true, nome: "X-burger", descricao: "" });
    await ajustarPrato(consultar, casa.slug, "cheeseburger", { esgotado: false });
    expect(await pratoAgora("cheeseburger")).toMatchObject({ preco: 42.9, esgotado: false });
    expect(await comAjustes(consultar, { ...casa, slug: "outra" })).toEqual({ ...casa, slug: "outra" });
  });

  it("prato esgotado não entra no pedido", async () => {
    await ajustarPrato(consultar, casa.slug, "cheeseburger", { esgotado: true });
    expect(precosDe(await comAjustes(consultar, casa))).not.toHaveProperty("cheeseburger");
    await expect(enviar(3900)).rejects.toThrow(/esgotar/);
  });

  it("não cobra um preço diferente do que o cliente viu, e o reenvio de um pedido aceito continua valendo", async () => {
    const id = crypto.randomUUID();
    const { numero } = await enviar(3900, id);
    await ajustarPrato(consultar, casa.slug, "cheeseburger", { precoCentavos: 4500 });
    await expect(enviar(3900)).rejects.toThrow(PedidoRecusado);
    expect(await enviar(3900, id)).toMatchObject({ numero, totalCentavos: 3900 });
    expect((await enviar(4500)).totalCentavos).toBe(4500);
  });

  it("recusa valores sem sentido", () => {
    for (const ruim of [{ precoCentavos: 0 }, { precoCentavos: -1 }, { precoCentavos: 10.5 }, { nome: "  " }, { esgotado: "sim" }]) {
      expect(MudancaNoPrato.safeParse(ruim).success).toBe(false);
    }
  });

  it("mesas e senhas não se atropelam", async () => {
    await definirMesas(consultar, casa.slug, 30);
    await gravarSenha(consultar, casa.slug, "cozinha", "a");
    await gravarSenha(consultar, casa.slug, "gestao", "b");
    await definirMesas(consultar, casa.slug, 25);
    expect((await comAjustes(consultar, casa)).mesas).toBe(25);
    expect([await lerSenha(consultar, casa.slug, "cozinha"), await lerSenha(consultar, casa.slug, "gestao")]).toEqual(["a", "b"]);
    expect(await lerSenha(consultar, "outra", "cozinha")).toBeNull();
  });
});

describe("vendas do dia", () => {
  const fuso = "America/Sao_Paulo";
  const vender = (quando: string, estado: string, total: number) =>
    consultar(
      `insert into pedidos (id, restaurante, mesa, estado, itens, total_centavos, criado_em) values ($1, $2, 3, $3, $4::jsonb, $5::int, $6::timestamptz)`,
      [crypto.randomUUID(), casa.slug, estado, JSON.stringify([{ slug: "x", nome: "X", quantidade: 2, precoCentavos: total / 2 }]), total, quando],
    );

  it("a madrugada conta no dia anterior; cancelados e não liberados não somam", async () => {
    await vender("2026-03-10T04:59:00-03:00", "entregue", 100);
    await vender("2026-03-10T05:00:00-03:00", "entregue", 1000);
    await vender("2026-03-10T21:30:00-03:00", "novo", 2000);
    await vender("2026-03-10T22:00:00-03:00", "cancelado", 4000);
    await vender("2026-03-10T22:10:00-03:00", "aguardando", 8000);
    await vender("2026-03-11T01:00:00-03:00", "entregue", 500);
    const vendas = await lerVendas(consultar, casa.slug, fuso, "2026-03-10");
    expect(vendas).toMatchObject({ dia: "2026-03-10", totalCentavos: 3500, quantidade: 3 });
    expect(vendas.pedidos.map((p) => p.hora)).toEqual(["01:00", "22:10", "22:00", "21:30", "05:00"]);
    expect(vendas.maisPedidos).toEqual([{ nome: "X", quantidade: 6, totalCentavos: 3500 }]);
    expect((await lerVendas(consultar, "outra", fuso, "2026-03-10")).pedidos).toEqual([]);
  });

  it("sem dia, abre hoje", async () => {
    await vender(new Date().toISOString(), "novo", 700);
    const vendas = await lerVendas(consultar, casa.slug, fuso, null);
    expect(vendas.dia).toBe(vendas.hoje);
    expect(vendas.totalCentavos).toBe(700);
  });
});

describe("preço digitado", () => {
  it.each([["39", 3900], ["39,9", 3990], ["39.90", 3990], ["R$ 1.250,00", 125000], ["1.250", 125000], ["0,29", 29]])("%s", (texto, centavos) =>
    expect(lerPreco(texto)).toBe(centavos),
  );
  it.each(["", "abc", "1,234", "-5", "3 9,9,9", "12.34.56"])("recusa %j", (texto) => expect(lerPreco(texto)).toBeNull());
  it("vai e volta", () => expect(lerPreco(escreverPreco(39.9))).toBe(3990));
});
