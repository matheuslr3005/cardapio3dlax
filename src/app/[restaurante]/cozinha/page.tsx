import type { Metadata } from "next";
import { QuadroDaCozinha } from "@/componentes/cozinha/quadro";
import { Entrada } from "@/componentes/entrada";
import { metadadosDoAplicativo } from "@/lib/aplicativo";
import { entrou } from "@/servidor/acesso";
import { banco } from "@/servidor/banco";
import { lerPainel } from "@/servidor/pedidos";

export async function generateMetadata({ params }: PageProps<"/[restaurante]/cozinha">): Promise<Metadata> {
  return metadadosDoAplicativo((await params).restaurante, "cozinha");
}

export default async function PaginaDaCozinha({ params }: PageProps<"/[restaurante]/cozinha">) {
  const { restaurante } = await params;
  if (!(await entrou("cozinha", restaurante))) return <Entrada restaurante={restaurante} area="cozinha" />;
  return <QuadroDaCozinha restaurante={restaurante} inicial={await lerPainel(banco(), restaurante)} />;
}
