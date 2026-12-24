import { z } from "zod";
import { buscarRestaurante } from "@/lib/cardapio";
import { exigir } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { lerVendas } from "@/servidor/gestao";
import { recusar, responder } from "@/servidor/resposta";

const Dia = z.iso.date().nullable();

export async function GET(pedido: Request, { params }: RouteContext<"/api/[restaurante]/gestao/vendas">) {
  const { restaurante } = await params;
  return exigir("gestao", restaurante, async () => {
    const dia = Dia.safeParse(new URL(pedido.url).searchParams.get("dia"));
    if (!dia.success) return recusar("Dia inválido", 400);
    return responder(await lerVendas(banco(), restaurante, buscarRestaurante(restaurante)!.fuso, dia.data));
  });
}
