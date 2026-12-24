import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartoesDeMesa } from "@/componentes/cartoes-de-mesa";
import { buscarRestaurante } from "@/lib/cardapio";

export const metadata: Metadata = { title: "QR codes das mesas", robots: { index: false } };

export default async function PaginaDosQrCodes({ params }: PageProps<"/[restaurante]/qr">) {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) notFound();
  return (
    <main className="mx-auto max-w-5xl px-5 py-10 print:p-0">
      <CartoesDeMesa slug={restaurante.slug} nome={restaurante.nome} mesas={restaurante.mesas} />
    </main>
  );
}
