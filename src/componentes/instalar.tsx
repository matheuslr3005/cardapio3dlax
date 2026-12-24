"use client";

import { DownloadSimpleIcon } from "@phosphor-icons/react";
import { useRef, useSyncExternalStore } from "react";

/** Evento do Chrome e do Edge, ainda fora dos tipos do TypeScript. */
type ConviteParaInstalar = Event & { prompt: () => Promise<unknown> };
type Jeito = "convite" | "manual" | null;

let convite: ConviteParaInstalar | null = null;
const ouvintes = new Set<() => void>();
const mudou = (novo: ConviteParaInstalar | null) => {
  convite = novo;
  ouvintes.forEach((avisar) => avisar());
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (evento) => {
    evento.preventDefault();
    mudou(evento as ConviteParaInstalar);
  });
  window.addEventListener("appinstalled", () => mudou(null));
}

const assinar = (avisar: () => void) => {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
};

function jeitoDeInstalar(): Jeito {
  if (window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) return null;
  if (convite) return "convite";
  // O iPad se apresenta como Mac; o toque na tela o entrega.
  const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return apple ? "manual" : null;
}

/** Só aparece quando dá para instalar e ainda não está instalado. */
export function Instalar({ className = "" }: { className?: string }) {
  const jeito = useSyncExternalStore(assinar, jeitoDeInstalar, () => null);
  const passos = useRef<HTMLDialogElement>(null);
  if (!jeito) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (jeito === "manual") return passos.current?.showModal();
          void convite?.prompt();
          mudou(null); // o navegador só aceita usar cada convite uma vez
        }}
        className={`flex h-12 items-center gap-2 px-3 font-semibold underline underline-offset-4 ${className}`}
      >
        <DownloadSimpleIcon size={22} weight="bold" aria-hidden />
        Instalar neste aparelho
      </button>
      <dialog ref={passos} aria-labelledby="titulo-instalar" data-cor="espuma" className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-louca p-6">
        <h2 id="titulo-instalar" className="text-2xl font-bold">
          Instalar no iPad ou iPhone
        </h2>
        <ol className="mt-4 flex list-decimal flex-col gap-3 pl-5 text-lg leading-snug">
          <li>Abra esta página no Safari.</li>
          <li>Toque em Compartilhar, o quadrado com a seta para cima.</li>
          <li>Escolha Adicionar à Tela de Início.</li>
          <li>Abra pelo ícone novo e digite a senha uma vez.</li>
        </ol>
        <button type="button" onClick={() => passos.current?.close()} className="mt-6 h-12 w-full rounded-full bg-acao font-bold text-sobre-acao">
          Entendi
        </button>
      </dialog>
    </>
  );
}
