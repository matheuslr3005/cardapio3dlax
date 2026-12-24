"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RestauranteDoCardapio } from "@/lib/cardapio";
import { chamar } from "@/lib/chamar";
import type { Vendas } from "@/lib/vendas";
import { Logo } from "@/marca/logo";
import { Instalar } from "../instalar";
import { Ajustes } from "./ajustes";
import { Pratos } from "./pratos";
import { VendasDoDia } from "./vendas";

const ABAS = ["Vendas", "Pratos", "Ajustes"] as const;

export function PainelDaGestao({ restaurante, vendas }: { restaurante: RestauranteDoCardapio; vendas: Vendas }) {
  const router = useRouter();
  const [aba, setAba] = useState<(typeof ABAS)[number]>("Vendas");
  const { slug } = restaurante;

  const sair = async () => {
    await chamar(`/api/${slug}/gestao/entrar`, "DELETE").catch(() => {});
    router.refresh();
  };

  return (
    <div data-cor="espuma" className="min-h-dvh">
      <header data-cor="mar" className="px-5 pt-5 pb-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex items-center gap-4">
            <Logo className="h-11 w-auto" />
            <h1 className="font-letreiro text-2xl">Gestão</h1>
          </div>
          <button type="button" onClick={sair} className="h-11 px-2 font-semibold underline underline-offset-4">
            Sair
          </button>
          <nav className="flex w-full flex-wrap items-center gap-x-5 font-semibold">
            <a href={`/${slug}`} target="_blank" rel="noreferrer" className="flex h-11 items-center underline underline-offset-4">
              Ver o cardápio
            </a>
            <a href={`/${slug}/cozinha`} target="_blank" rel="noreferrer" className="flex h-11 items-center underline underline-offset-4">
              Abrir a cozinha
            </a>
            <Instalar className="-ml-3" />
          </nav>
        </div>
      </header>

      <div role="tablist" aria-label="Áreas da gestão" className="sticky top-3 z-10 mx-auto mt-5 flex w-[calc(100%-2.5rem)] max-w-md rounded-full bg-noite p-1">
        {ABAS.map((nome) => (
          <button
            key={nome}
            type="button"
            role="tab"
            id={`aba-${nome}`}
            aria-controls="conteudo"
            aria-selected={aba === nome}
            onClick={() => setAba(nome)}
            className="h-11 flex-1 rounded-full font-semibold text-espuma transition-colors aria-selected:bg-sol aria-selected:text-noite"
          >
            {nome}
          </button>
        ))}
      </div>

      <main id="conteudo" role="tabpanel" aria-labelledby={`aba-${aba}`} className="mx-auto max-w-3xl px-5 pt-9 pb-20">
        {aba === "Vendas" && <VendasDoDia restaurante={slug} inicial={vendas} />}
        {aba === "Pratos" && <Pratos restaurante={restaurante} />}
        {aba === "Ajustes" && <Ajustes restaurante={slug} mesas={restaurante.mesas} />}
      </main>
    </div>
  );
}
