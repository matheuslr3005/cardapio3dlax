"use client";

import { useSyncExternalStore } from "react";
import { CAMINHO_BASE } from "@/lib/formato";
import { QrCode } from "./qr-code";

const semAssinatura = () => () => {};

export function CartoesDeMesa({ slug, nome, mesas }: { slug: string; nome: string; mesas: number }) {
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
          <h1 className="text-3xl font-bold tracking-tight">QR codes das mesas</h1>
          <p className="mt-1 text-tinta-suave">Um cartão por mesa. O pedido já sai com o número certo.</p>
        </div>
        <button type="button" onClick={() => window.print()} className="h-12 rounded-full bg-cobalto px-6 font-bold text-sobre-cobalto">
          Imprimir
        </button>
      </header>
      {local && (
        <p className="nao-imprimir mb-8 rounded-louca bg-louca p-4 font-semibold ring-2 ring-tinta ring-inset">
          Não imprima ainda: esta página está em {origem}. Abra-a pelo endereço definitivo do site, com https, para gerar os códigos certos.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 print:grid-cols-2 print:gap-4">
        {origem &&
          Array.from({ length: mesas }, (_, i) => i + 1).map((mesa) => (
            <li
              key={mesa}
              className="flex break-inside-avoid flex-col items-center gap-3 rounded-louca bg-white p-5 text-center text-[#0e1a2b] ring-3 ring-[#1a3fc4] ring-inset"
            >
              <p className="text-lg leading-tight font-bold">{nome}</p>
              <QrCode endereco={`${origem}${CAMINHO_BASE}/${slug}/?mesa=${mesa}`} className="w-full max-w-44" />
              <p className="leading-snug">Veja os pratos no tamanho real, aqui na mesa</p>
              <p className="text-2xl font-bold text-[#1a3fc4]">Mesa {mesa}</p>
            </li>
          ))}
      </ul>
    </>
  );
}
