import { banco } from "@/servidor/banco";
import { fecharMesa, liberarMesa } from "@/servidor/pedidos";
import { naCozinha, recusar, responder } from "@/servidor/resposta";

type Contexto = RouteContext<"/api/[restaurante]/cozinha/mesas/[mesa]">;

async function naMesa({ params }: Contexto, fazer: (restaurante: string, mesa: number) => Promise<void>) {
  const { restaurante, mesa } = await params;
  return naCozinha(restaurante, async ({ slug, mesas }) => {
    const numero = Number(mesa);
    if (!Number.isInteger(numero) || numero < 1 || numero > mesas) return recusar("Mesa inválida", 400);
    await fazer(slug, numero);
    return responder({ ok: true });
  });
}

/** Libera: os pedidos da mesa passam a ir direto para a cozinha. */
export const PUT = (_: Request, contexto: Contexto) => naMesa(contexto, (r, m) => liberarMesa(banco(), r, m));

/** Fecha: o próximo pedido da mesa volta a esperar o garçom. */
export const DELETE = (_: Request, contexto: Contexto) => naMesa(contexto, (r, m) => fecharMesa(banco(), r, m));
