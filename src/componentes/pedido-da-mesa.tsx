"use client";

import { WhatsappLogoIcon } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { PratoDoCardapio } from "@/lib/cardapio";
import { arquivos, formatarPreco } from "@/lib/formato";
import { linkDoWhatsapp, mensagemDoPedido, totalDe, usePedido } from "@/lib/pedido";
import { Onda } from "@/marca/onda";
import { MesaCompleta } from "./mesa-completa";
import { Quantidade } from "./quantidade";

type Props = { restaurante: string; whatsapp: string | null; pratos: PratoDoCardapio[] };

const botaoPrincipal =
  "flex h-14 w-full items-center justify-center gap-3 rounded-full bg-acao px-6 text-lg font-bold text-sobre-acao transition active:scale-[0.98]";

export function PedidoDaMesa({ restaurante, whatsapp, pratos }: Props) {
  const { quantidades, observacao, mesa, anotar, limpar } = usePedido(restaurante);
  const telaDoGarcom = useRef<HTMLDialogElement>(null);
  const linhas = pratos.filter((p) => quantidades[p.slug]).map((p) => ({ ...p, quantidade: quantidades[p.slug] }));
  const total = formatarPreco(totalDe(linhas));

  if (linhas.length === 0) {
    return (
      <div data-cor="mar" className="flex min-h-[calc(100dvh-4.25rem)] flex-col items-start gap-4 px-5 pt-14 sm:px-10">
        <h1 className="font-letreiro text-4xl leading-tight">Seu pedido está vazio</h1>
        <p className="max-w-[42ch] text-lg leading-snug text-tinta-suave">
          Adicione pratos pelo cardápio. Depois você pode ver todos eles juntos na mesa, no tamanho real.
        </p>
        <Link href={`/${restaurante}`} className="mt-2 flex h-14 items-center rounded-full bg-acao px-8 font-bold text-sobre-acao">
          Ver o cardápio
        </Link>
      </div>
    );
  }

  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-4.25rem)] lg:grid-cols-[1.35fr_1fr]">
      <div data-cor="mar">
        <div className="px-5 pt-2 pb-8 lg:px-10">
          <MesaCompleta itens={linhas} />
        </div>
        <Onda para="espuma" className="lg:hidden" />
      </div>

      <section aria-labelledby="titulo-pedido" data-cor="espuma" className="flex flex-col gap-6 px-5 pt-6 pb-16 lg:px-10">
        <h1 id="titulo-pedido" className="font-letreiro text-3xl leading-tight sm:text-4xl">
          {mesa ? `Pedido da mesa ${mesa}` : "Seu pedido"}
        </h1>
        <ul className="flex flex-col gap-5">
          {linhas.map((l) => (
            <li key={l.slug} className="flex items-center gap-4">
              <Image src={arquivos(l.slug).topo} alt="" width={64} height={64} className="size-16 shrink-0 object-contain" />
              <div className="min-w-0 flex-1">
                <p className="leading-tight font-semibold">{l.nome}</p>
                <p className="text-tinta-suave">{formatarPreco(l.preco * l.quantidade)}</p>
              </div>
              <Quantidade restaurante={restaurante} slug={l.slug} nome={l.nome} />
            </li>
          ))}
        </ul>
        <label className="flex flex-col gap-2 font-semibold">
          Observação para a cozinha
          <textarea
            value={observacao}
            onChange={(e) => anotar(e.target.value)}
            maxLength={300}
            rows={2}
            className="rounded-louca bg-white p-4 font-normal ring-2 ring-mar ring-inset"
          />
        </label>
        <p className="flex items-baseline justify-between border-t-2 border-tinta pt-4 text-2xl font-bold">
          <span>Total</span>
          {total}
        </p>
        <div className="flex flex-col gap-2">
          {whatsapp ? (
            <a
              href={linkDoWhatsapp(whatsapp, mensagemDoPedido({ mesa, linhas, observacao, total }))}
              target="_blank"
              rel="noreferrer"
              className={botaoPrincipal}
            >
              <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
              Enviar pelo WhatsApp
            </a>
          ) : (
            <button type="button" onClick={() => telaDoGarcom.current?.showModal()} className={botaoPrincipal}>
              Mostrar ao garçom
            </button>
          )}
          <button type="button" onClick={limpar} className="h-11 font-semibold text-tinta-suave underline underline-offset-4">
            Limpar pedido
          </button>
        </div>
      </section>

      <dialog
        ref={telaDoGarcom}
        aria-labelledby="titulo-garcom"
        data-cor="sol"
        className="m-0 h-dvh max-h-none w-screen max-w-none"
      >
        <div className="mx-auto flex min-h-full max-w-lg flex-col gap-6 p-6">
          <h2 id="titulo-garcom" className="font-letreiro text-5xl">
            {mesa ? `Mesa ${mesa}` : "Pedido"}
          </h2>
          <ul className="flex flex-col gap-4 text-2xl leading-tight">
            {linhas.map((l) => (
              <li key={l.slug} className="flex gap-4">
                <span className="w-12 shrink-0 font-bold tabular-nums">{l.quantidade}x</span>
                {l.nome}
              </li>
            ))}
          </ul>
          {observacao.trim() && <p className="text-xl leading-snug">Observação: {observacao.trim()}</p>}
          <p className="text-2xl font-bold">Total: {total}</p>
          <button type="button" onClick={() => telaDoGarcom.current?.close()} className={`${botaoPrincipal} mt-auto`}>
            Voltar ao pedido
          </button>
        </div>
      </dialog>
    </div>
  );
}
