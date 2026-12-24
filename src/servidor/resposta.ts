import "server-only";
import type { z } from "zod";

const TAMANHO_MAXIMO = 10_000;

export const responder = (corpo: unknown, status = 200) =>
  Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });

export const recusar = (erro: string, status: number) => responder({ erro }, status);

/** Devolve os dados validados ou null; nunca confia no que veio do navegador. */
export async function lerCorpo<T>(pedido: Request, formato: z.ZodType<T>): Promise<T | null> {
  try {
    const texto = await pedido.text();
    if (texto.length > TAMANHO_MAXIMO) return null;
    const { success, data } = formato.safeParse(JSON.parse(texto));
    return success ? data : null;
  } catch {
    return null;
  }
}
