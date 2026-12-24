"use client";

import { useEffect } from "react";
import { usePedido } from "@/lib/pedido";

/** O QR code de cada mesa traz ?mesa=N. Guardamos o número para o pedido sair identificado. */
export function MesaDaUrl({ restaurante, mesas }: { restaurante: string; mesas: number }) {
  const { sentar } = usePedido(restaurante);
  useEffect(() => {
    const mesa = Number(new URLSearchParams(window.location.search).get("mesa"));
    if (Number.isInteger(mesa) && mesa >= 1 && mesa <= mesas) sentar(String(mesa));
  }, [sentar, mesas]);
  return null;
}
