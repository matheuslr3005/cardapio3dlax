"use client";

import Link from "next/link";
import { formatarPreco } from "@/lib/formato";
import { usePedido } from "@/lib/pedido";

export function BarraDoPedido({ restaurante, precos }: { restaurante: string; precos: Record<string, number> }) {
  const { quantidades } = usePedido(restaurante);
  const linhas = Object.entries(quantidades).filter(([slug]) => slug in precos);
  const itens = linhas.reduce((soma, [, q]) => soma + q, 0);
  if (itens === 0) return null;
  const total = linhas.reduce((soma, [slug, q]) => soma + precos[slug] * q, 0);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Link
        href={`/${restaurante}/pedido`}
        className="pointer-events-auto mx-auto flex h-14 max-w-md items-center justify-between gap-3 rounded-full bg-cobalto px-5 font-semibold whitespace-nowrap text-sobre-cobalto shadow-[0_10px_30px_rgb(var(--sombra)/0.35)] transition active:scale-[0.98]"
      >
        <span>
          Ver pedido ({itens} {itens === 1 ? "item" : "itens"})
        </span>
        <span>{formatarPreco(total)}</span>
      </Link>
    </div>
  );
}
