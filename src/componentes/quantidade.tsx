"use client";

import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { MAXIMO_POR_PRATO, usePedido } from "@/lib/pedido";

const botao = "grid size-11 place-items-center rounded-full transition active:scale-95 disabled:opacity-40";

export function Quantidade({ restaurante, slug, nome }: { restaurante: string; slug: string; nome: string }) {
  const { quantidades, definir } = usePedido(restaurante);
  const quantidade = quantidades[slug] ?? 0;

  if (quantidade === 0) {
    return (
      <button
        type="button"
        onClick={() => definir(slug, 1)}
        aria-label={`Adicionar ${nome} ao pedido`}
        className="flex h-11 items-center gap-2 rounded-full bg-louca px-5 font-semibold text-cobalto ring-2 ring-cobalto transition ring-inset active:scale-[0.98]"
      >
        <PlusIcon size={18} weight="bold" aria-hidden />
        Adicionar
      </button>
    );
  }

  return (
    <div className="flex h-11 items-center rounded-full bg-cobalto text-sobre-cobalto">
      <button type="button" className={botao} onClick={() => definir(slug, quantidade - 1)} aria-label={`Tirar um ${nome}`}>
        <MinusIcon size={18} weight="bold" aria-hidden />
      </button>
      <span className="min-w-6 text-center font-bold tabular-nums" aria-live="polite" aria-label={`${quantidade} de ${nome}`}>
        {quantidade}
      </span>
      <button
        type="button"
        className={botao}
        disabled={quantidade >= MAXIMO_POR_PRATO}
        onClick={() => definir(slug, quantidade + 1)}
        aria-label={`Mais um ${nome}`}
      >
        <PlusIcon size={18} weight="bold" aria-hidden />
      </button>
    </div>
  );
}
