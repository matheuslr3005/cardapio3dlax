import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import type { Area } from "@/lib/areas";
import { buscarRestaurante } from "@/lib/cardapio";
import { banco } from "./banco";
import { lerSenha } from "./gestao";
import { lerCorpo, recusar, responder } from "./resposta";
import { conferirSenha, criarSessao, sessaoValida } from "./sessao";

const UM_DIA = 24;
/** O tablet da cozinha entra uma vez e fica. Para derrubar um aparelho perdido, troque a senha. */
const HORAS_DE_SESSAO: Record<Area, number> = { cozinha: 365 * UM_DIA, gestao: 30 * UM_DIA };
const PREFIXO_DA_VARIAVEL: Record<Area, string> = { cozinha: "SENHA", gestao: "SENHA_GESTAO" };

const chave = (area: Area, restaurante: string) => `${area}:${restaurante}`;
const nomeDoCookie = (area: Area, restaurante: string) => `${area}-${restaurante}`;

function segredo() {
  const valor = process.env.SEGREDO_DA_SESSAO;
  if (!valor) throw new Error("Falta SEGREDO_DA_SESSAO");
  return valor;
}

/** A senha trocada na gestão (embaralhada) ou a inicial, de SENHA_CASA_MAROLA e SENHA_GESTAO_CASA_MAROLA. */
async function senhaDe(area: Area, restaurante: string) {
  const inicial = process.env[`${PREFIXO_DA_VARIAVEL[area]}_${restaurante.toUpperCase().replaceAll("-", "_")}`];
  return (await lerSenha(banco(), restaurante, area)) ?? inicial ?? null;
}

export async function entrou(area: Area, restaurante: string) {
  const cookie = (await cookies()).get(nomeDoCookie(area, restaurante))?.value;
  if (!cookie) return false;
  const senha = await senhaDe(area, restaurante);
  return senha !== null && sessaoValida(segredo(), chave(area, restaurante), senha, cookie);
}

export async function abrirSessao(area: Area, restaurante: string) {
  const senha = await senhaDe(area, restaurante);
  if (!senha) throw new Error(`${restaurante} está sem senha de ${area}`);
  const horas = HORAS_DE_SESSAO[area];
  (await cookies()).set(nomeDoCookie(area, restaurante), criarSessao(segredo(), chave(area, restaurante), senha, horas), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: horas * 3600,
  });
}

/** Devolve null se a senha confere, ou a recusa pronta para responder. */
export async function recusaDaSenha(pedido: Request, area: Area, restaurante: string, tentativa: string) {
  const senha = await senhaDe(area, restaurante);
  if (!senha) return recusar("Este restaurante ainda não foi configurado", 404);
  // Na Vercel este cabeçalho é escrito pela plataforma, não pelo visitante.
  const origem = pedido.headers.get("x-real-ip") ?? "sem-ip";
  const resultado = await conferirSenha(banco(), { chave: chave(area, restaurante), senha, tentativa, origem, segredo: segredo() });
  if (resultado === "bloqueada") return recusar("Muitas tentativas. Espere 15 minutos.", 429);
  if (resultado === "errada") return recusar("Senha errada", 401);
  return null;
}

const Entrada = z.object({ senha: z.string().min(1).max(100) });

export async function entrar(pedido: Request, area: Area, restaurante: string) {
  if (!buscarRestaurante(restaurante)) return recusar("Restaurante não encontrado", 404);
  const entrada = await lerCorpo(pedido, Entrada);
  if (!entrada) return recusar("Digite a senha", 400);
  const recusa = await recusaDaSenha(pedido, area, restaurante, entrada.senha);
  if (recusa) return recusa;
  await abrirSessao(area, restaurante);
  return responder({ ok: true });
}

export async function sair(area: Area, restaurante: string) {
  (await cookies()).delete(nomeDoCookie(area, restaurante));
  return responder({ ok: true });
}

/** Toda rota com senha passa por aqui antes de tocar no banco. */
export async function exigir(area: Area, restaurante: string, fazer: () => Promise<Response>) {
  if (!buscarRestaurante(restaurante)) return recusar("Restaurante não encontrado", 404);
  if (!(await entrou(area, restaurante))) return recusar("Sua entrada venceu. Digite a senha de novo.", 401);
  return fazer();
}
