import { MAXIMO_DE_MESAS } from "@/lib/limites";
import { exigir } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { fecharMesa, liberarMesa } from "@/servidor/pedidos";
import { recusar, responder } from "@/servidor/resposta";

type Contexto = RouteContext<"/api/[restaurante]/cozinha/mesas/[mesa]">;

async function naMesa({ params }: Contexto, fazer: (restaurante: string, mesa: number) => Promise<void>) {
  const { restaurante, mesa } = await params;
  return exigir("cozinha", restaurante, async () => {
    const numero = Number(mesa);
    if (!Number.isInteger(numero) || numero < 1 || numero > MAXIMO_DE_MESAS) return recusar("Mesa inválida", 400);
    await fazer(restaurante, numero);
    return responder({ ok: true });
  });
}

/** Libera: os pedidos da mesa passam a ir direto para a cozinha. */
export const PUT = (_: Request, contexto: Contexto) => naMesa(contexto, (r, m) => liberarMesa(banco(), r, m));

/** Fecha: o próximo pedido da mesa volta a esperar o garçom. */
export const DELETE = (_: Request, contexto: Contexto) => naMesa(contexto, (r, m) => fecharMesa(banco(), r, m));
