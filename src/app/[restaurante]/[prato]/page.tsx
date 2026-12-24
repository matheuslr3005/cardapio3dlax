import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BarraDoPedido } from "@/componentes/barra-do-pedido";
import { Esgotado } from "@/componentes/esgotado";
import { Quantidade } from "@/componentes/quantidade";
import { Topo } from "@/componentes/topo";
import { VisorDoPrato } from "@/componentes/visor-do-prato";
import { type CorDaMarca, pratosDe, precosDe, restaurantes } from "@/lib/cardapio";
import { arquivos, formatarPreco } from "@/lib/formato";
import { Onda } from "@/marca/onda";
import { lerRestaurante } from "@/servidor/cardapio";

export const generateStaticParams = () =>
  restaurantes.flatMap((r) => pratosDe(r).map((p) => ({ restaurante: r.slug, prato: p.slug })));

async function buscar(params: PageProps<"/[restaurante]/[prato]">["params"]) {
  const { restaurante: slugDoRestaurante, prato: slugDoPrato } = await params;
  const restaurante = await lerRestaurante(slugDoRestaurante);
  const prato = restaurante && pratosDe(restaurante).find((p) => p.slug === slugDoPrato);
  return restaurante && prato ? { restaurante, prato } : null;
}

export async function generateMetadata({ params }: PageProps<"/[restaurante]/[prato]">): Promise<Metadata> {
  const achado = await buscar(params);
  if (!achado) return {};
  const { restaurante, prato } = achado;
  return {
    title: `${prato.nome} no ${restaurante.nome}`,
    description: prato.descricao,
    openGraph: { images: [arquivos(prato.slug).capa] },
  };
}

export default async function PaginaDoPrato({ params }: PageProps<"/[restaurante]/[prato]">) {
  const achado = await buscar(params);
  if (!achado) notFound();
  const { restaurante, prato } = achado;
  // O palco do 3D usa a cor da categoria; o texto fica sempre em uma cor diferente, separado pela onda.
  const corDoPalco = restaurante.categorias.find((c) => c.pratos.includes(prato))?.cor ?? "mar";
  const corDoTexto: CorDaMarca = corDoPalco === "espuma" ? "mar" : "espuma";

  return (
    <>
      <main className="lg:grid lg:min-h-dvh lg:grid-cols-[1.35fr_1fr]">
        <div data-cor={corDoPalco}>
          <Topo restaurante={restaurante.slug} cor={corDoPalco} />
          <div className="px-5 pb-6 lg:px-10">
            <VisorDoPrato slug={prato.slug} nome={prato.nome} medida={prato.medida} />
          </div>
          <Onda para={corDoTexto} className="lg:hidden" />
        </div>

        <div data-cor={corDoTexto} className="flex flex-col gap-6 px-5 pt-5 pb-36 lg:justify-center lg:px-12 lg:pt-12">
          <div>
            <h1 className="font-letreiro text-4xl leading-[1.08] text-balance sm:text-5xl">{prato.nome}</h1>
            <p className="mt-4 max-w-[52ch] text-lg leading-snug text-tinta-suave">{prato.descricao}</p>
          </div>

          <div className="flex items-center justify-between gap-4">
            <p>
              <span className="text-3xl font-bold">{formatarPreco(prato.preco)}</span>
              <span className="block text-tinta-suave">Serve {prato.serve}</span>
            </p>
            {prato.esgotado ? <Esgotado /> : <Quantidade restaurante={restaurante.slug} slug={prato.slug} nome={prato.nome} />}
          </div>

          <p className="text-sm leading-relaxed text-tinta-suave">
            {prato.contem.length > 0 && <>Contém {new Intl.ListFormat("pt-BR").format(prato.contem)}. </>}
            Tem alergia ou restrição? Avise o garçom antes de pedir.
          </p>
        </div>
      </main>
      <BarraDoPedido
        restaurante={restaurante.slug}
        precos={precosDe(restaurante)}
      />
    </>
  );
}
