"use client";

import { CookingPotIcon, WhatsappLogoIcon } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { PratoDoCardapio } from "@/lib/cardapio";
import { chamar, type ErroDoServidor } from "@/lib/chamar";
import { guardarEnviado, useEnviados } from "@/lib/enviados";
import type { PedidoEnviado } from "@/lib/estados";
import { arquivos, formatarPreco } from "@/lib/formato";
import { linkDoWhatsapp, mensagemDoPedido, totalDe, usePedido } from "@/lib/pedido";
import { Onda } from "@/marca/onda";
import { Andamento } from "./andamento";
import { MesaCompleta } from "./mesa-completa";
import { Quantidade } from "./quantidade";

type Props = { restaurante: string; whatsapp: string | null; mesas: number; pratos: PratoDoCardapio[] };

const botaoPrincipal =
  "flex h-14 w-full items-center justify-center gap-3 rounded-full bg-acao px-6 text-lg font-bold text-sobre-acao transition active:scale-[0.98]";

const botaoSecundario =
  "flex h-12 w-full items-center justify-center gap-3 rounded-full px-6 font-bold ring-2 ring-current transition ring-inset active:scale-[0.98]";

export function PedidoDaMesa({ restaurante, whatsapp, mesas, pratos }: Props) {
  const { quantidades, observacao, mesa, anotar, sentar, limpar } = usePedido(restaurante);
  const telaDoGarcom = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const escolhidos = pratos.filter((p) => quantidades[p.slug]);
  const linhas = escolhidos.filter((p) => !p.esgotado).map((p) => ({ ...p, quantidade: quantidades[p.slug] }));
  const esgotados = escolhidos.filter((p) => p.esgotado).map((p) => p.nome);
  const valor = totalDe(linhas);
  const total = formatarPreco(valor);
  const enviados = useEnviados(restaurante);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const tentativa = useRef({ conteudo: "", id: "" });

  const enviar = async () => {
    const conteudo = { mesa: Number(mesa), observacao, itens: linhas.map(({ slug, quantidade }) => ({ slug, quantidade })), totalCentavos: Math.round(valor * 100) };
    // Se a resposta se perder no wi-fi e a pessoa tocar de novo, o mesmo id evita o pedido em dobro.
    const texto = JSON.stringify(conteudo);
    if (tentativa.current.conteudo !== texto) tentativa.current = { conteudo: texto, id: crypto.randomUUID() };
    setEnviando(true);
    setErro(null);
    try {
      const { id } = await chamar<PedidoEnviado>(`/api/${restaurante}/pedidos`, "POST", { id: tentativa.current.id, ...conteudo });
      guardarEnviado(restaurante, id);
      tentativa.current = { conteudo: "", id: "" };
      limpar();
      window.scrollTo({ top: 0 });
    } catch (falha) {
      setErro((falha as Error).message);
      // O dono mudou um preço ou esgotou um prato: traz o cardápio novo sem perder o pedido.
      if ((falha as ErroDoServidor).status === 409) router.refresh();
    } finally {
      setEnviando(false);
    }
  };

  const avisoDeEsgotados = esgotados.length > 0 && (
    <p role="status" className="rounded-louca bg-sol p-4 leading-snug font-semibold text-noite">
      Acabou e saiu do seu pedido: {new Intl.ListFormat("pt-BR").format(esgotados)}.
    </p>
  );

  if (linhas.length === 0 && enviados.length > 0) {
    return (
      <div data-cor="mar" className="min-h-[calc(100dvh-4.25rem)] px-5 pt-6 pb-16 sm:px-10">
        <div className="mx-auto flex max-w-lg flex-col gap-8">
          <h1 className="font-letreiro text-4xl leading-tight">{mesa ? `Pedidos da mesa ${mesa}` : "Seus pedidos"}</h1>
          {enviados.map((p) => (
            <Andamento key={p.id} pedido={p} />
          ))}
          <Link href={`/${restaurante}`} className="flex h-14 items-center justify-center rounded-full bg-acao px-8 text-lg font-bold text-sobre-acao">
            Pedir mais alguma coisa
          </Link>
        </div>
      </div>
    );
  }

  if (linhas.length === 0) {
    return (
      <div data-cor="mar" className="flex min-h-[calc(100dvh-4.25rem)] flex-col items-start gap-4 px-5 pt-14 sm:px-10">
        <h1 className="font-letreiro text-4xl leading-tight">Seu pedido está vazio</h1>
        {avisoDeEsgotados}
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
        {avisoDeEsgotados}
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
        <label className="flex items-center justify-between gap-4 font-semibold">
            Sua mesa
            <select
              value={mesa ?? ""}
              onChange={(e) => sentar(e.target.value)}
              className="h-12 rounded-full bg-white px-5 font-bold ring-2 ring-mar ring-inset"
            >
              <option value="" disabled>
                Escolher
              </option>
              {Array.from({ length: mesas }, (_, i) => (
                <option key={i} value={i + 1}>
                  Mesa {i + 1}
                </option>
              ))}
            </select>
          </label>
        <div className="flex flex-col gap-2">
          <button type="button" onClick={enviar} disabled={!mesa || enviando} className={`${botaoPrincipal} disabled:opacity-50`}>
            <CookingPotIcon size={26} weight="bold" aria-hidden />
            {enviando ? "Enviando..." : "Enviar para a cozinha"}
          </button>
          {erro && (
            <p role="alert" className="rounded-louca bg-noite p-4 leading-snug font-semibold text-espuma">
              {erro}
            </p>
          )}
          {whatsapp ? (
            <a
              href={linkDoWhatsapp(whatsapp, mensagemDoPedido({ mesa, linhas, observacao, total }))}
              target="_blank"
              rel="noreferrer"
              className={botaoSecundario}
            >
              <WhatsappLogoIcon size={24} weight="bold" aria-hidden />
              Enviar pelo WhatsApp
            </a>
          ) : (
            <button type="button" onClick={() => telaDoGarcom.current?.showModal()} className={botaoSecundario}>
              Mostrar ao garçom
            </button>
          )}
          <button type="button" onClick={limpar} className="h-11 font-semibold text-tinta-suave underline underline-offset-4">
            Limpar pedido
          </button>
        </div>
        {enviados.length > 0 && (
          <div className="flex flex-col gap-6 border-t-2 border-tinta pt-6">
            <h2 className="font-letreiro text-2xl">Já enviados</h2>
            {enviados.map((p) => (
              <Andamento key={p.id} pedido={p} />
            ))}
          </div>
        )}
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
