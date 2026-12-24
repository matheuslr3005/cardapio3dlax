import { z } from "zod";
import { banco } from "@/servidor/banco";
import { lerRestaurante } from "@/servidor/cardapio";
import { acompanhar, enviarPedido, NovoPedido, PedidoRecusado } from "@/servidor/pedidos";
import { lerCorpo, recusar, responder } from "@/servidor/resposta";

const Ids = z.array(z.uuid()).min(1).max(20);

export async function POST(pedido: Request, { params }: RouteContext<"/api/[restaurante]/pedidos">) {
  const restaurante = await lerRestaurante((await params).restaurante);
  if (!restaurante) return recusar("Restaurante não encontrado", 404);
  const novo = await lerCorpo(pedido, NovoPedido);
  if (!novo) return recusar("Não entendemos o pedido. Recarregue a página e tente de novo.", 400);
  try {
    return responder(await enviarPedido(banco(), restaurante, novo), 201);
  } catch (erro) {
    if (erro instanceof PedidoRecusado) return recusar(erro.message, 409);
    throw erro;
  }
}

export async function GET(pedido: Request, { params }: RouteContext<"/api/[restaurante]/pedidos">) {
  const ids = Ids.safeParse(new URL(pedido.url).searchParams.get("ids")?.split(","));
  if (!ids.success) return recusar("Pedidos inválidos", 400);
  return responder(await acompanhar(banco(), (await params).restaurante, ids.data));
}
