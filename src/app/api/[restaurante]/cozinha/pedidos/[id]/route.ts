import { z } from "zod";
import { ESTADOS } from "@/lib/estados";
import { banco } from "@/servidor/banco";
import { mudarEstado } from "@/servidor/pedidos";
import { lerCorpo, naCozinha, recusar, responder } from "@/servidor/resposta";

const Mudanca = z.object({ de: z.enum(ESTADOS), para: z.enum(ESTADOS) });

export async function PATCH(pedido: Request, { params }: RouteContext<"/api/[restaurante]/cozinha/pedidos/[id]">) {
  const { restaurante, id } = await params;
  return naCozinha(restaurante, async () => {
    const mudanca = await lerCorpo(pedido, Mudanca);
    if (!mudanca || !z.uuid().safeParse(id).success) return recusar("Mudança inválida", 400);
    const mudou = await mudarEstado(banco(), restaurante, id, mudanca.de, mudanca.para);
    return mudou ? responder({ ok: true }) : recusar("Este pedido já mudou em outra tela", 409);
  });
}
