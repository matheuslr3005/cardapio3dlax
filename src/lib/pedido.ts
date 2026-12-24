"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { MAXIMO_POR_PRATO } from "./limites";

export type Quantidades = Record<string, number>;
type Estado = { quantidades: Quantidades; observacao: string; mesa: string | null };

export const VAZIO: Estado = { quantidades: {}, observacao: "", mesa: null };

const ouvintes = new Set<() => void>();
const memoria = new Map<string, Estado>();
const chave = (restaurante: string) => `pedido:${restaurante}`;

/** Aceita só o que tem o formato esperado: o armazenamento pode ter sido mexido ou ser de uma versão antiga. */
export function interpretar(texto: string | null): Estado {
  if (!texto) return VAZIO;
  try {
    const bruto = JSON.parse(texto) as Partial<Estado> | null;
    const quantidades: Quantidades = {};
    for (const [slug, q] of Object.entries(bruto?.quantidades ?? {})) {
      if (Number.isInteger(q) && q > 0) quantidades[slug] = Math.min(q, MAXIMO_POR_PRATO);
    }
    return {
      quantidades,
      observacao: typeof bruto?.observacao === "string" ? bruto.observacao : "",
      mesa: typeof bruto?.mesa === "string" ? bruto.mesa : null,
    };
  } catch {
    return VAZIO;
  }
}

function ler(restaurante: string): Estado {
  let estado = memoria.get(restaurante);
  if (!estado) {
    try {
      estado = interpretar(sessionStorage.getItem(chave(restaurante)));
    } catch {
      estado = VAZIO; // armazenamento bloqueado (aba anônima, por exemplo): segue só em memória
    }
    memoria.set(restaurante, estado);
  }
  return estado;
}

function gravar(restaurante: string, mudar: (atual: Estado) => Estado) {
  const novo = mudar(ler(restaurante));
  memoria.set(restaurante, novo);
  try {
    sessionStorage.setItem(chave(restaurante), JSON.stringify(novo));
  } catch {
    // continua em memória
  }
  ouvintes.forEach((avisar) => avisar());
}

const assinar = (avisar: () => void) => {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
};

export function usePedido(restaurante: string) {
  const estado = useSyncExternalStore(
    assinar,
    () => ler(restaurante),
    () => VAZIO,
  );

  const definir = useCallback(
    (slug: string, quantidade: number) =>
      gravar(restaurante, (atual) => {
        const quantidades = { ...atual.quantidades };
        if (quantidade <= 0) delete quantidades[slug];
        else quantidades[slug] = Math.min(quantidade, MAXIMO_POR_PRATO);
        return { ...atual, quantidades };
      }),
    [restaurante],
  );
  const anotar = useCallback((observacao: string) => gravar(restaurante, (a) => ({ ...a, observacao })), [restaurante]);
  const sentar = useCallback((mesa: string) => gravar(restaurante, (a) => ({ ...a, mesa })), [restaurante]);
  const limpar = useCallback(() => gravar(restaurante, (a) => ({ ...VAZIO, mesa: a.mesa })), [restaurante]);

  return useMemo(() => ({ ...estado, definir, anotar, sentar, limpar }), [estado, definir, anotar, sentar, limpar]);
}

export type LinhaDoPedido = { nome: string; preco: number; quantidade: number };

export const totalDe = (linhas: LinhaDoPedido[]) => linhas.reduce((soma, l) => soma + l.preco * l.quantidade, 0);

export function mensagemDoPedido(p: { mesa: string | null; linhas: LinhaDoPedido[]; observacao: string; total: string }) {
  return [
    p.mesa ? `Pedido da mesa ${p.mesa}` : "Pedido",
    "",
    ...p.linhas.map((l) => `${l.quantidade}x ${l.nome}`),
    ...(p.observacao.trim() ? ["", `Observação: ${p.observacao.trim()}`] : []),
    "",
    `Total: ${p.total}`,
  ].join("\n");
}

export const linkDoWhatsapp = (numero: string, mensagem: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
