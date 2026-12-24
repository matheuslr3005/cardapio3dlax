import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Entrada } from "@/componentes/entrada";
import { PainelDaGestao } from "@/componentes/gestao/painel";
import { metadadosDoAplicativo } from "@/lib/aplicativo";
import { entrou } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { lerRestaurante } from "@/servidor/cardapio";
import { lerVendas } from "@/servidor/gestao";

export async function generateMetadata({ params }: PageProps<"/[restaurante]/gestao">): Promise<Metadata> {
  return metadadosDoAplicativo((await params).restaurante, "gestao");
}

export default async function PaginaDaGestao({ params }: PageProps<"/[restaurante]/gestao">) {
  const { restaurante: slug } = await params;
  if (!(await entrou("gestao", slug))) return <Entrada restaurante={slug} area="gestao" />;
  const restaurante = await lerRestaurante(slug);
  if (!restaurante) notFound();
  return <PainelDaGestao restaurante={restaurante} vendas={await lerVendas(banco(), slug, restaurante.fuso, null)} />;
}
