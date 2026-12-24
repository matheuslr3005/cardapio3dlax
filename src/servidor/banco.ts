import "server-only";
import { neon } from "@neondatabase/serverless";
import type { Consultar } from "./pedidos";

let conexao: Consultar | null = null;

/** Conecta só no primeiro uso: assim o `next build` roda sem banco. */
export function banco(): Consultar {
  if (!conexao) {
    const endereco = process.env.DATABASE_URL;
    if (!endereco) throw new Error("Falta DATABASE_URL (rode `vercel env pull`)");
    const sql = neon(endereco);
    conexao = (texto, valores) => sql.query(texto, valores);
  }
  return conexao;
}
