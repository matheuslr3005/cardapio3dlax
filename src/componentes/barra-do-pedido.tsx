"use client";

import Link from "next/link";
import { encerrado } from "@/lib/estados";
import { useEnviados } from "@/lib/enviados";
import { formatarPreco } from "@/lib/formato";
import { usePedido } from "@/lib/pedido";
import { recado } from "./andamento";

export function BarraDoPedido({ restaurante, precos }: { restaurante: string; precos: Record<string, number> }) {
  const { quantidades } = usePedido(restaurante);
  const linhas = Object.entries(quantidades).filter(([slug]) => slug in precos);
  const itens = linhas.reduce((soma, [, q]) => soma + q, 0);
  const emAndamento = useEnviados(restaurante).find((p) => !encerrado(p.estado));
  if (itens === 0 && !emAndamento) return null;
  const total = linhas.reduce((soma, [slug, q]) => soma + precos[slug] * q, 0);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Link
        href={`/${restaurante}/pedido`}
        className="pointer-events-auto mx-auto flex h-14 max-w-md items-center justify-between gap-3 rounded-full bg-brasa px-5 font-bold whitespace-nowrap text-noite shadow-[0_10px_30px_rgb(11_26_82/0.4)] transition active:scale-[0.98]"
      >
        {itens > 0 ? (
          <>
            <span>
              Ver pedido ({itens} {itens === 1 ? "item" : "itens"})
            </span>
            <span>{formatarPreco(total)}</span>
          </>
        ) : (
          emAndamento && (
            <>
              <span>Pedido {emAndamento.numero}</span>
              <span className="truncate">{recado[emAndamento.estado]}</span>
            </>
          )
        )}
      </Link>
    </div>
  );
}
