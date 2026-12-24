import { buscarRestaurante, pratosDe } from "@/lib/cardapio";
import { exigir } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { atualizarCardapio } from "@/servidor/cardapio";
import { ajustarPrato, MudancaNoPrato } from "@/servidor/gestao";
import { lerCorpo, recusar, responder } from "@/servidor/resposta";

export async function PATCH(pedido: Request, { params }: RouteContext<"/api/[restaurante]/gestao/pratos/[prato]">) {
  const { restaurante, prato } = await params;
  return exigir("gestao", restaurante, async () => {
    if (!pratosDe(buscarRestaurante(restaurante)!).some((p) => p.slug === prato)) return recusar("Prato não encontrado", 404);
    const mudanca = await lerCorpo(pedido, MudancaNoPrato);
    if (!mudanca) return recusar("Confira o nome, o preço e a descrição", 400);
    await ajustarPrato(banco(), restaurante, prato, mudanca);
    atualizarCardapio();
    return responder({ ok: true });
  });
}
