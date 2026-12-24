import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PedidoDaMesa } from "@/componentes/pedido-da-mesa";
import { buscarRestaurante, pratosDe } from "@/lib/cardapio";

export const metadata: Metadata = { title: "Pedido da mesa" };

export default async function PaginaDoPedido({ params }: PageProps<"/[restaurante]/pedido">) {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) notFound();
  return (
    <main className="mx-auto max-w-6xl px-5 pb-16">
      <nav className="py-3">
        <Link href={`/${restaurante.slug}`} className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-2 font-semibold">
          <ArrowLeftIcon size={22} weight="bold" aria-hidden />
          Cardápio
        </Link>
      </nav>
      <PedidoDaMesa restaurante={restaurante.slug} whatsapp={restaurante.whatsapp} pratos={pratosDe(restaurante)} />
    </main>
  );
}
