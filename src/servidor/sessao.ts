import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { Consultar } from "./pedidos";

const MAXIMO_POR_ORIGEM = 8;
const MAXIMO_POR_RESTAURANTE = 60;
const JANELA = "15 minutes";

const iguais = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

const EMBARALHADA = "scrypt";
const TAMANHO_DO_HASH = 32;

/** Senhas trocadas na gestão nunca são guardadas como foram digitadas. */
export function embaralhar(senha: string, sal = randomBytes(16).toString("base64url")) {
  return [EMBARALHADA, sal, scryptSync(senha, sal, TAMANHO_DO_HASH).toString("base64url")].join("$");
}

function confere(tentativa: string, guardada: string) {
  const [tipo, sal, hash] = guardada.split("$");
  return iguais(tipo === EMBARALHADA && sal && hash ? embaralhar(tentativa, sal) : tentativa, guardada);
}

/** A senha entra na assinatura: trocar a senha derruba todas as telas abertas. */
const assinar = (segredo: string, chave: string, senha: string, ate: number) =>
  createHmac("sha256", segredo).update(JSON.stringify([chave, senha, ate])).digest("base64url");

export function criarSessao(segredo: string, chave: string, senha: string, horas: number, agora = Date.now()) {
  const ate = agora + horas * 3_600_000;
  return `${ate}.${assinar(segredo, chave, senha, ate)}`;
}

export function sessaoValida(segredo: string, chave: string, senha: string, sessao: string | undefined, agora = Date.now()) {
  const [prazo, assinatura] = sessao?.split(".") ?? [];
  const ate = Number(prazo);
  if (!assinatura || !Number.isSafeInteger(ate) || ate < agora) return false;
  return iguais(assinatura, assinar(segredo, chave, senha, ate));
}

export type ResultadoDaSenha = "certa" | "errada" | "bloqueada";

/** Guarda só o hash da origem, nunca o IP. */
export async function conferirSenha(
  consultar: Consultar,
  p: { chave: string; senha: string; tentativa: string; origem: string; segredo: string },
): Promise<ResultadoDaSenha> {
  const origem = createHmac("sha256", p.segredo).update(p.origem).digest("base64url");
  // Registra antes de contar: tentativas simultâneas não passam juntas pela checagem.
  await consultar(`delete from tentativas_de_senha where em < now() - interval '${JANELA}'`, []);
  await consultar("insert into tentativas_de_senha (restaurante, origem) values ($1, $2)", [p.chave, origem]);
  const [contagem] = await consultar(
    `select count(*) filter (where origem = $2)::int as da_origem, count(*)::int as do_restaurante
     from tentativas_de_senha where restaurante = $1 and em > now() - interval '${JANELA}'`,
    [p.chave, origem],
  );
  if (Number(contagem.da_origem) > MAXIMO_POR_ORIGEM || Number(contagem.do_restaurante) > MAXIMO_POR_RESTAURANTE) return "bloqueada";
  if (!confere(p.tentativa, p.senha)) return "errada";
  await consultar("delete from tentativas_de_senha where restaurante = $1 and origem = $2", [p.chave, origem]);
  return "certa";
}
