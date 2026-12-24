"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { chamar, type ErroDoServidor } from "@/lib/chamar";
import type { Estado } from "@/lib/estados";
import { formatarPreco } from "@/lib/formato";
import { type Vendas, vendeu } from "@/lib/vendas";

const ATUALIZAR_MS = 60_000;

const situacao: Record<Estado, string> = {
  aguardando: "Esperando o garçom",
  novo: "Na fila",
  preparando: "Em preparo",
  pronto: "Pronto",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

const reais = (centavos: number) => formatarPreco(centavos / 100);
const porExtenso = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const meioDia = (dia: string) => new Date(`${dia}T12:00:00Z`);

function somarDias(dia: string, dias: number) {
  const data = meioDia(dia);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

export function VendasDoDia({ restaurante, inicial }: { restaurante: string; inicial: Vendas }) {
  const router = useRouter();
  const [vendas, setVendas] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const pedidoAtual = useRef(0);
  const ehHoje = vendas.dia === vendas.hoje;

  const abrir = async (dia: string | null) => {
    const este = ++pedidoAtual.current;
    try {
      const recebidas = await chamar<Vendas>(`/api/${restaurante}/gestao/vendas${dia ? `?dia=${dia}` : ""}`);
      if (este !== pedidoAtual.current) return;
      setVendas(recebidas);
      setErro(null);
    } catch (falha) {
      if (este !== pedidoAtual.current) return;
      if ((falha as ErroDoServidor).status === 401) router.refresh();
      setErro((falha as Error).message);
    }
  };

  const atualizar = useRef(abrir);
  useEffect(() => {
    atualizar.current = abrir;
  });
  useEffect(() => {
    if (!ehHoje) return;
    const relogio = setInterval(() => !document.hidden && atualizar.current(null), ATUALIZAR_MS);
    return () => clearInterval(relogio);
  }, [ehHoje]);

  const seta = "grid size-12 shrink-0 place-items-center rounded-full ring-2 ring-current ring-inset disabled:opacity-30";
  const data = porExtenso.format(meioDia(vendas.dia));

  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-center justify-between gap-3">
        <button type="button" aria-label="Dia anterior" onClick={() => abrir(somarDias(vendas.dia, -1))} className={seta}>
          <CaretLeftIcon size={22} weight="bold" aria-hidden />
        </button>
        <h2 className="text-center text-lg leading-tight font-bold">
          {ehHoje ? "Hoje, " : ""}
          {data}
        </h2>
        <button type="button" aria-label="Próximo dia" disabled={ehHoje} onClick={() => abrir(somarDias(vendas.dia, 1))} className={seta}>
          <CaretRightIcon size={22} weight="bold" aria-hidden />
        </button>
      </div>

      {erro && (
        <p role="alert" className="rounded-2xl bg-brasa p-4 font-semibold">
          {erro}
        </p>
      )}

      <div>
        <p className="font-letreiro text-5xl leading-none text-mar sm:text-6xl">{reais(vendas.totalCentavos)}</p>
        <p className="mt-3 text-lg">
          {vendas.quantidade === 0
            ? "Nenhum pedido neste dia."
            : `em ${vendas.quantidade} ${vendas.quantidade === 1 ? "pedido" : "pedidos"}, média de ${reais(Math.round(vendas.totalCentavos / vendas.quantidade))}`}
        </p>
      </div>

      {vendas.maisPedidos.length > 0 && (
        <section aria-labelledby="mais-pedidos">
          <h3 id="mais-pedidos" className="text-2xl font-bold">
            Mais pedidos
          </h3>
          <ol className="mt-3">
            {vendas.maisPedidos.map((p) => (
              <li key={p.nome} className="flex items-baseline gap-4 py-2 text-lg">
                <span className="w-10 shrink-0 font-bold tabular-nums">{p.quantidade}x</span>
                <span className="min-w-0 flex-1">{p.nome}</span>
                <span className="text-tinta-suave">{reais(p.totalCentavos)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {vendas.pedidos.length > 0 && (
        <section aria-labelledby="todos-os-pedidos">
          <h3 id="todos-os-pedidos" className="text-2xl font-bold">
            Todos os pedidos
          </h3>
          <ul className="mt-3 flex flex-col gap-3">
            {vendas.pedidos.map((p) => (
              <li key={p.numero} className="rounded-louca bg-white p-4 sm:p-5">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-lg font-bold">
                    Mesa {p.mesa}, {p.hora}
                  </p>
                  <p className={`text-lg font-bold ${vendeu(p.estado) ? "" : "text-tinta-suave line-through"}`}>{reais(p.totalCentavos)}</p>
                </div>
                <p className="mt-1">{p.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(", ")}</p>
                <p className="mt-1 text-tinta-suave">
                  Pedido {p.numero}. {situacao[p.estado]}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-tinta-suave">
        O dia vai das 5h às 5h. São os valores dos pedidos feitos pelo cardápio; cancelados e não liberados ficam de fora do total.
      </p>
    </div>
  );
}
