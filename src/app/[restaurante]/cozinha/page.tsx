import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntradaDaCozinha } from "@/componentes/cozinha/entrada";
import { QuadroDaCozinha } from "@/componentes/cozinha/quadro";
import { buscarRestaurante } from "@/lib/cardapio";
import { banco } from "@/servidor/banco";
import { cozinhaEntrou } from "@/servidor/cozinha";
import { lerPainel } from "@/servidor/pedidos";

export const metadata: Metadata = { title: "Cozinha", robots: { index: false } };

export default async function PaginaDaCozinha({ params }: PageProps<"/[restaurante]/cozinha">) {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) notFound();
  if (!(await cozinhaEntrou(restaurante.slug))) return <EntradaDaCozinha restaurante={restaurante.slug} />;
  return <QuadroDaCozinha restaurante={restaurante.slug} inicial={await lerPainel(banco(), restaurante.slug)} />;
}
