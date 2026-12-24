import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartoesDeMesa } from "@/componentes/cartoes-de-mesa";
import { lerRestaurante } from "@/servidor/cardapio";

export const metadata: Metadata = { title: "QR codes das mesas", robots: { index: false } };

export default async function PaginaDosQrCodes({ params }: PageProps<"/[restaurante]/qr">) {
  const restaurante = await lerRestaurante((await params).restaurante);
  if (!restaurante) notFound();
  return (
    <main className="mx-auto max-w-5xl px-5 py-10 print:p-0">
      <CartoesDeMesa slug={restaurante.slug} mesas={restaurante.mesas} />
    </main>
  );
}
