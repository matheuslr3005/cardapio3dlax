import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarraDoPedido } from "@/componentes/barra-do-pedido";
import { Categorias } from "@/componentes/categorias";
import { ItemDoCardapio } from "@/componentes/item-do-cardapio";
import { NumeroDaMesa } from "@/componentes/numero-da-mesa";
import { buscarRestaurante, pratosDe } from "@/lib/cardapio";
import { arquivos, CAMINHO_BASE } from "@/lib/formato";
import { Logo } from "@/marca/logo";
import { Onda } from "@/marca/onda";

export async function generateMetadata({ params }: PageProps<"/[restaurante]">): Promise<Metadata> {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) return {};
  return {
    title: `Cardápio ${restaurante.nome}`,
    description: `Veja os pratos do ${restaurante.nome} no tamanho real, na sua mesa, antes de pedir.`,
    openGraph: { images: [{ url: `${CAMINHO_BASE}/marca/${restaurante.slug}-compartilhar.jpg`, width: 1200, height: 630 }] },
  };
}

export default async function Cardapio({ params }: PageProps<"/[restaurante]">) {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) notFound();

  const { categorias } = restaurante;
  const capa = pratosDe(restaurante).find((p) => p.slug === restaurante.pratoDaCapa);

  return (
    <>
      <header data-cor="mar" className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-5 pt-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-10 lg:pt-10">
          <div className="relative z-10 lg:pb-16">
            <div className="flex h-10 justify-end lg:justify-start">
              <NumeroDaMesa restaurante={restaurante.slug} />
            </div>
            <h1>
              <Logo animado className="mt-1 w-full max-w-136" />
            </h1>
            <p className="mt-3 font-letreiro text-2xl leading-tight text-sol sm:text-3xl">{restaurante.chamada}</p>
            <p className="mt-2 max-w-[34ch] text-lg leading-snug">Toque em um prato e veja como ele fica na sua mesa antes de pedir.</p>
          </div>
          {capa && (
            <Image
              src={arquivos(capa.slug).topo}
              alt={capa.nome}
              width={720}
              height={Math.round((720 * capa.medida.profundidadeCm) / capa.medida.larguraCm)}
              sizes="(min-width: 64rem) 34rem, 92vw"
              preload
              className="prato-sombra mx-auto mt-4 -mb-6 h-auto w-[92%] max-w-136 animate-boiar lg:mt-0 lg:w-full"
            />
          )}
        </div>
        <Onda para={categorias[0].cor} espuma />
      </header>

      <main data-cor={categorias[0].cor}>
        <Categorias itens={categorias.map(({ id, nome }) => ({ id, nome }))} />

        {categorias.map((categoria, i) => (
          <section key={categoria.id} id={categoria.id} data-cor={categoria.cor} aria-labelledby={`${categoria.id}-titulo`}>
            <div className="mx-auto max-w-6xl px-5 pt-10 pb-14 sm:pt-14 sm:pb-20">
              <h2 id={`${categoria.id}-titulo`} className="font-letreiro text-[2.75rem] leading-none sm:text-6xl">
                {categoria.nome}
              </h2>
              <ul className="em-escala mt-9 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                {categoria.pratos.map((prato, j) => (
                  <ItemDoCardapio key={prato.slug} restaurante={restaurante.slug} prato={prato} prioridade={i === 0 && j === 0} />
                ))}
              </ul>
            </div>
            <Onda para={categorias[i + 1]?.cor ?? "mar"} />
          </section>
        ))}
      </main>

      <footer data-cor="mar" className="px-5 pt-10 pb-36">
        <div className="mx-auto flex max-w-6xl flex-col gap-5">
          <Logo className="w-44" />
          <div className="flex flex-col gap-2 text-sm text-tinta-suave">
            {restaurante.demonstracao && <p>Cardápio de demonstração: restaurante, preços e ingredientes são fictícios.</p>}
            <p>
              <Link href={`/${restaurante.slug}/creditos`} className="underline underline-offset-4">
                Créditos dos modelos 3D
              </Link>
            </p>
          </div>
        </div>
      </footer>
      <BarraDoPedido
        restaurante={restaurante.slug}
        precos={Object.fromEntries(pratosDe(restaurante).map((p) => [p.slug, p.preco]))}
      />
    </>
  );
}
