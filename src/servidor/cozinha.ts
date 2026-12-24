import "server-only";
import { cookies } from "next/headers";
import { criarSessao, HORAS_DE_SESSAO, sessaoValida } from "./sessao";

const nomeDoCookie = (restaurante: string) => `cozinha-${restaurante}`;

/** Cada restaurante tem a sua: SENHA_CASA_MAROLA, SENHA_OUTRO_NOME... */
export const senhaDaCozinha = (restaurante: string) => process.env[`SENHA_${restaurante.toUpperCase().replaceAll("-", "_")}`];

export function segredo() {
  const valor = process.env.SEGREDO_DA_SESSAO;
  if (!valor) throw new Error("Falta SEGREDO_DA_SESSAO");
  return valor;
}

export async function cozinhaEntrou(restaurante: string) {
  const senha = senhaDaCozinha(restaurante);
  const cookie = (await cookies()).get(nomeDoCookie(restaurante))?.value;
  return Boolean(senha && cookie) && sessaoValida(segredo(), restaurante, senha!, cookie);
}

export async function abrirSessao(restaurante: string, senha: string) {
  (await cookies()).set(nomeDoCookie(restaurante), criarSessao(segredo(), restaurante, senha), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: HORAS_DE_SESSAO * 3600,
  });
}

export async function encerrarSessao(restaurante: string) {
  (await cookies()).delete(nomeDoCookie(restaurante));
}
