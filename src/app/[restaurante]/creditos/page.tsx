import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buscarRestaurante, pratosDe } from "@/lib/cardapio";
import pratosDoPipeline from "../../../../pipeline/pratos.json";

export const metadata: Metadata = { title: "Créditos dos modelos 3D" };

type Credito = { titulo: string; autor: string; url: string; licenca: string };
const pipeline: Record<string, { credito?: Credito }> = pratosDoPipeline;

export default async function PaginaDeCreditos({ params }: PageProps<"/[restaurante]/creditos">) {
  const restaurante = buscarRestaurante((await params).restaurante);
  if (!restaurante) notFound();
  const creditos = pratosDe(restaurante).flatMap((prato) => {
    const credito = pipeline[prato.slug]?.credito;
    return credito ? [{ prato: prato.nome, ...credito }] : [];
  });

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-letreiro text-4xl leading-tight">Créditos dos modelos 3D</h1>
      <p className="mt-3 max-w-[60ch] leading-relaxed text-tinta-suave">
        Modelos de outros autores, redimensionados, simplificados e recortados para este cardápio. As licenças são{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" className="underline underline-offset-4">
          CC BY 4.0
        </a>{" "}
        e{" "}
        <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br" className="underline underline-offset-4">
          CC0
        </a>
        .
      </p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2">
        {creditos.map((c) => (
          <li key={c.prato}>
            <p className="font-semibold">{c.prato}</p>
            <p className="text-tinta-suave">
              <a href={c.url} className="underline underline-offset-4">
                {c.titulo}
              </a>
              , de {c.autor} ({c.licenca})
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-10">
        <Link href={`/${restaurante.slug}`} className="font-semibold underline underline-offset-4">
          Voltar ao cardápio
        </Link>
      </p>
    </main>
  );
}
