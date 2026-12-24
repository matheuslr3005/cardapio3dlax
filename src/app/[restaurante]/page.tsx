import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarraDoPedido } from "@/componentes/barra-do-pedido";
import { Categorias } from "@/componentes/categorias";
import { ItemDoCardapio } from "@/componentes/item-do-cardapio";
import { NumeroDaMesa } from "@/componentes/numero-da-mesa";
import { buscarRestaurante, pratosDe } from "@/lib/cardapio";

export async function generateMetadata({ params }: PageProps<"/[restaurante]">): Promise<Metadata> {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) return {};
  return {
    title: `Cardápio ${restaurante.nome}`,
    description: `Veja os pratos do ${restaurante.nome} no tamanho real, na sua mesa, antes de pedir.`,
  };
}

export default async function Cardapio({ params }: PageProps<"/[restaurante]">) {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) notFound();

  return (
    <>
      <main className="mx-auto max-w-6xl px-5 pb-36">
        <header className="flex flex-col gap-3 pt-8 pb-6 sm:pt-12">
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-4xl leading-none font-bold tracking-tight sm:text-6xl">{restaurante.nome}</h1>
            <NumeroDaMesa restaurante={restaurante.slug} />
          </div>
          <p className="max-w-[46ch] text-lg leading-snug text-tinta-suave">
            Os pratos aparecem em escala entre si. Toque em um deles para vê-lo no tamanho real, em cima da sua mesa.
          </p>
        </header>

        <Categorias itens={restaurante.categorias.map(({ id, nome }) => ({ id, nome }))} />

        {restaurante.categorias.map((categoria, i) => (
          <section key={categoria.id} id={categoria.id} aria-labelledby={`${categoria.id}-titulo`} className="pt-10">
            <h2 id={`${categoria.id}-titulo`} className="text-2xl font-bold tracking-tight sm:text-3xl">
              {categoria.nome}
            </h2>
            <ul className="em-escala mt-6 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {categoria.pratos.map((prato, j) => (
                <ItemDoCardapio key={prato.slug} restaurante={restaurante.slug} prato={prato} prioridade={i === 0 && j < 2} />
              ))}
            </ul>
          </section>
        ))}

        <footer className="mt-20 flex flex-col gap-2 border-t border-linha pt-6 text-sm text-tinta-suave">
          {restaurante.demonstracao && <p>Cardápio de demonstração: restaurante, preços e ingredientes são fictícios.</p>}
          <p>
            <Link href={`/${restaurante.slug}/creditos`} className="underline underline-offset-4">
              Créditos dos modelos 3D
            </Link>
          </p>
        </footer>
      </main>
      <BarraDoPedido
        restaurante={restaurante.slug}
        precos={Object.fromEntries(pratosDe(restaurante).map((p) => [p.slug, p.preco]))}
      />
    </>
  );
}
