"use client";

import { useSyncExternalStore } from "react";
import { CAMINHO_BASE } from "@/lib/formato";
import { Logo } from "@/marca/logo";
import { QrCode } from "./qr-code";

const semAssinatura = () => () => {};

export function CartoesDeMesa({ slug, mesas }: { slug: string; mesas: number }) {
  const origem = useSyncExternalStore(
    semAssinatura,
    () => window.location.origin,
    () => null,
  );
  const local = origem !== null && !origem.startsWith("https://");

  return (
    <>
      <header className="nao-imprimir mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-letreiro text-4xl leading-tight">QR codes das mesas</h1>
          <p className="mt-1 text-tinta-suave">Um cartão por mesa. O pedido já sai com o número certo.</p>
        </div>
        <button type="button" onClick={() => window.print()} className="h-12 rounded-full bg-acao px-6 font-bold text-sobre-acao">
          Imprimir
        </button>
      </header>
      {local && (
        <p className="nao-imprimir mb-8 rounded-louca p-4 font-semibold ring-2 ring-tinta ring-inset">
          Não imprima ainda: esta página está em {origem}. Abra-a pelo endereço definitivo do site, com https, para gerar os códigos certos.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 print:grid-cols-2 print:gap-4">
        {origem &&
          Array.from({ length: mesas }, (_, i) => i + 1).map((mesa) => (
            <li
              key={mesa}
              className="flex break-inside-avoid flex-col items-center gap-3 overflow-hidden rounded-louca bg-mar p-5 text-center text-espuma [print-color-adjust:exact]"
            >
              <Logo className="w-4/5" />
              <QrCode endereco={`${origem}${CAMINHO_BASE}/${slug}/?mesa=${mesa}`} className="w-full max-w-44 rounded-2xl" />
              <p className="leading-snug">Aponte a câmera e veja os pratos aqui na mesa</p>
              <p className="rounded-full bg-sol px-5 py-1 text-xl font-bold text-noite">Mesa {mesa}</p>
            </li>
          ))}
      </ul>
    </>
  );
}
