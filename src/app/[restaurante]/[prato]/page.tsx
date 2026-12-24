import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarraDoPedido } from "@/componentes/barra-do-pedido";
import { Quantidade } from "@/componentes/quantidade";
import { VisorDoPrato } from "@/componentes/visor-do-prato";
import { buscarRestaurante, pratosDe, restaurantes } from "@/lib/cardapio";
import { arquivos, formatarCm, formatarPreco } from "@/lib/formato";

export const generateStaticParams = () =>
  restaurantes.flatMap((r) => pratosDe(r).map((p) => ({ restaurante: r.slug, prato: p.slug })));

async function buscar(params: PageProps<"/[restaurante]/[prato]">["params"]) {
  const { restaurante: slugDoRestaurante, prato: slugDoPrato } = await params;
  const restaurante = buscarRestaurante(slugDoRestaurante);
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
  const { larguraCm, profundidadeCm, alturaCm } = prato.medida;

  return (
    <>
      <main className="mx-auto max-w-6xl px-5 pb-36">
        <nav className="py-3">
          <Link href={`/${restaurante.slug}`} className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-2 font-semibold">
            <ArrowLeftIcon size={22} weight="bold" aria-hidden />
            Cardápio
          </Link>
        </nav>
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
          <VisorDoPrato slug={prato.slug} nome={prato.nome} medida={prato.medida} />

          <div className="flex flex-col gap-6 lg:pt-10">
            <div>
              <h1 className="text-3xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">{prato.nome}</h1>
              <p className="mt-3 max-w-[52ch] text-lg leading-snug text-tinta-suave">{prato.descricao}</p>
            </div>

            <dl className="grid grid-cols-3 rounded-louca bg-louca py-4 ring-2 ring-cobalto ring-inset">
              {[
                ["Largura", larguraCm],
                ["Profundidade", profundidadeCm],
                ["Altura", alturaCm],
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className="flex flex-col-reverse px-4">
                  <dt className="text-sm text-tinta-suave">{rotulo}</dt>
                  <dd className="text-2xl font-bold tabular-nums">{formatarCm(Number(valor))}</dd>
                </div>
              ))}
            </dl>

            <div className="flex items-center justify-between gap-4">
              <p>
                <span className="text-2xl font-bold">{formatarPreco(prato.preco)}</span>
                <span className="block text-tinta-suave">Serve {prato.serve}</span>
              </p>
              <Quantidade restaurante={restaurante.slug} slug={prato.slug} nome={prato.nome} />
            </div>

            <p className="text-sm leading-relaxed text-tinta-suave">
              {prato.contem.length > 0 && <>Contém {new Intl.ListFormat("pt-BR").format(prato.contem)}. </>}
              Tem alergia ou restrição? Avise o garçom antes de pedir.
            </p>
          </div>
        </div>
      </main>
      <BarraDoPedido
        restaurante={restaurante.slug}
        precos={Object.fromEntries(pratosDe(restaurante).map((p) => [p.slug, p.preco]))}
      />
    </>
  );
}
