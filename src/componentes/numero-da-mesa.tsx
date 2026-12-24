"use client";

import { usePedido } from "@/lib/pedido";

export function NumeroDaMesa({ restaurante }: { restaurante: string }) {
  const { mesa } = usePedido(restaurante);
  if (!mesa) return null;
  return (
    <p className="shrink-0 rounded-full bg-louca px-4 py-2 font-semibold tabular-nums ring-2 ring-cobalto ring-inset">Mesa {mesa}</p>
  );
}
