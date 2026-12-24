import { notFound } from "next/navigation";
import { MesaDaUrl } from "@/componentes/mesa-da-url";
import { restaurantes } from "@/lib/cardapio";
import { lerRestaurante } from "@/servidor/cardapio";

export const dynamicParams = false;

export const generateStaticParams = () => restaurantes.map((r) => ({ restaurante: r.slug }));

export default async function LayoutDoRestaurante({ children, params }: LayoutProps<"/[restaurante]">) {
  const { restaurante: slug } = await params;
  const restaurante = await lerRestaurante(slug);
  if (!restaurante) notFound();
  return (
    <>
      <MesaDaUrl restaurante={slug} mesas={restaurante.mesas} />
      {children}
    </>
  );
}
