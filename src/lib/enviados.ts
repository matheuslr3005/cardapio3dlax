"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { chamar } from "./chamar";
import { encerrado, type PedidoEnviado } from "./estados";

const VALIDADE_MS = 12 * 3_600_000;
const MAXIMO = 20;
const INTERVALO_MS = 5000;
const NENHUM: readonly string[] = [];

type Guardado = { id: string; em: number };

const ouvintes = new Set<() => void>();
const memoria = new Map<string, readonly string[]>();
const chave = (restaurante: string) => `enviados:${restaurante}`;

/** Fica no localStorage para o cliente continuar acompanhando mesmo se fechar a aba. */
export function interpretarEnviados(texto: string | null, agora: number): Guardado[] {
  try {
    const bruto: unknown = JSON.parse(texto ?? "[]");
    if (!Array.isArray(bruto)) return [];
    return bruto.filter((g) => typeof g?.id === "string" && typeof g?.em === "number" && agora - g.em < VALIDADE_MS).slice(0, MAXIMO);
  } catch {
    return [];
  }
}

function guardados(restaurante: string) {
  try {
    return interpretarEnviados(localStorage.getItem(chave(restaurante)), Date.now());
  } catch {
    return [];
  }
}

function ids(restaurante: string) {
  let lista = memoria.get(restaurante);
  if (!lista) {
    lista = guardados(restaurante).map((g) => g.id);
    memoria.set(restaurante, lista);
  }
  return lista;
}

export function guardarEnviado(restaurante: string, id: string) {
  const lista = [{ id, em: Date.now() }, ...guardados(restaurante).filter((g) => g.id !== id)].slice(0, MAXIMO);
  memoria.set(
    restaurante,
    [id, ...ids(restaurante).filter((i) => i !== id)].slice(0, MAXIMO),
  );
  try {
    localStorage.setItem(chave(restaurante), JSON.stringify(lista));
  } catch {
    // armazenamento bloqueado: acompanha só enquanto a página estiver aberta
  }
  ouvintes.forEach((avisar) => avisar());
}

const assinar = (avisar: () => void) => {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
};

/** Pedidos já enviados por este celular, do mais novo para o mais antigo, atualizados enquanto a tela está aberta. */
export function useEnviados(restaurante: string) {
  const lista = useSyncExternalStore(
    assinar,
    () => ids(restaurante),
    () => NENHUM,
  );
  const [pedidos, setPedidos] = useState<PedidoEnviado[]>([]);
  const consulta = lista.join(",");

  useEffect(() => {
    if (!consulta) return;
    let ativo = true;
    let relogio: ReturnType<typeof setTimeout>;
    const buscar = async () => {
      clearTimeout(relogio);
      let continuar = true;
      if (!document.hidden) {
        try {
          const recebidos = await chamar<PedidoEnviado[]>(`/api/${restaurante}/pedidos?ids=${consulta}`);
          if (!ativo) return;
          setPedidos(recebidos);
          continuar = recebidos.some((p) => !encerrado(p.estado));
        } catch {
          // mantém o último andamento na tela e tenta de novo
        }
      }
      if (ativo && continuar) relogio = setTimeout(buscar, INTERVALO_MS);
    };
    const aoVoltar = () => !document.hidden && buscar();
    document.addEventListener("visibilitychange", aoVoltar);
    buscar();
    return () => {
      ativo = false;
      clearTimeout(relogio);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [restaurante, consulta]);

  return pedidos;
}
