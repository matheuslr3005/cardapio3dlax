import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Consultar } from "./pedidos";

export const HORAS_DE_SESSAO = 16;
const MAXIMO_POR_ORIGEM = 8;
const MAXIMO_POR_RESTAURANTE = 60;
const JANELA = "15 minutes";

const iguais = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/** A senha entra na assinatura: trocar a senha derruba todas as telas abertas. */
const assinar = (segredo: string, restaurante: string, senha: string, ate: number) =>
  createHmac("sha256", segredo).update(JSON.stringify([restaurante, senha, ate])).digest("base64url");

export function criarSessao(segredo: string, restaurante: string, senha: string, agora = Date.now()) {
  const ate = agora + HORAS_DE_SESSAO * 3_600_000;
  return `${ate}.${assinar(segredo, restaurante, senha, ate)}`;
}

export function sessaoValida(segredo: string, restaurante: string, senha: string, sessao: string | undefined, agora = Date.now()) {
  const [prazo, assinatura] = sessao?.split(".") ?? [];
  const ate = Number(prazo);
  if (!assinatura || !Number.isSafeInteger(ate) || ate < agora) return false;
  return iguais(assinatura, assinar(segredo, restaurante, senha, ate));
}

export type ResultadoDaSenha = "certa" | "errada" | "bloqueada";

/** Guarda só o hash da origem, nunca o IP. */
export async function conferirSenha(
  consultar: Consultar,
  p: { restaurante: string; senha: string; tentativa: string; origem: string; segredo: string },
): Promise<ResultadoDaSenha> {
  const origem = createHmac("sha256", p.segredo).update(p.origem).digest("base64url");
  // Registra antes de contar: tentativas simultâneas não passam juntas pela checagem.
  await consultar(`delete from tentativas_de_senha where em < now() - interval '${JANELA}'`, []);
  await consultar("insert into tentativas_de_senha (restaurante, origem) values ($1, $2)", [p.restaurante, origem]);
  const [contagem] = await consultar(
    `select count(*) filter (where origem = $2)::int as da_origem, count(*)::int as do_restaurante
     from tentativas_de_senha where restaurante = $1 and em > now() - interval '${JANELA}'`,
    [p.restaurante, origem],
  );
  if (Number(contagem.da_origem) > MAXIMO_POR_ORIGEM || Number(contagem.do_restaurante) > MAXIMO_POR_RESTAURANTE) return "bloqueada";
  if (!iguais(p.tentativa, p.senha)) return "errada";
  await consultar("delete from tentativas_de_senha where restaurante = $1 and origem = $2", [p.restaurante, origem]);
  return "certa";
}
