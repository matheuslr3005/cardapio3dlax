import { MAXIMO_DE_MESAS } from "@/lib/limites";
import { exigir } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { atualizarCardapio } from "@/servidor/cardapio";
import { definirMesas, Mesas } from "@/servidor/gestao";
import { lerCorpo, recusar, responder } from "@/servidor/resposta";

export async function PUT(pedido: Request, { params }: RouteContext<"/api/[restaurante]/gestao/mesas">) {
  const { restaurante } = await params;
  return exigir("gestao", restaurante, async () => {
    const corpo = await lerCorpo(pedido, Mesas);
    if (!corpo) return recusar(`O número de mesas vai de 1 a ${MAXIMO_DE_MESAS}`, 400);
    await definirMesas(banco(), restaurante, corpo.mesas);
    atualizarCardapio();
    return responder({ ok: true });
  });
}
