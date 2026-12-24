import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PedidoDaMesa } from "@/componentes/pedido-da-mesa";
import { Topo } from "@/componentes/topo";
import { pratosDe } from "@/lib/cardapio";
import { lerRestaurante } from "@/servidor/cardapio";

export const metadata: Metadata = { title: "Pedido da mesa" };

export default async function PaginaDoPedido({ params }: PageProps<"/[restaurante]/pedido">) {
  const restaurante = await lerRestaurante((await params).restaurante);
  if (!restaurante) notFound();
  return (
    <main>
      <Topo restaurante={restaurante.slug} cor="mar" />
      <PedidoDaMesa restaurante={restaurante.slug} whatsapp={restaurante.whatsapp} mesas={restaurante.mesas} pratos={pratosDe(restaurante)} />
    </main>
  );
}
