"use client";

import { CubeFocusIcon } from "@phosphor-icons/react";
import { QrDestaPagina } from "./qr-desta-pagina";
import type { SuporteAR } from "./use-ar";

type Props = {
  suporte: SuporteAR;
  erro: string | null;
  projetar: () => void;
  rotulo: string;
  semSuporte: string;
};

export function AcaoAR({ suporte, erro, projetar, rotulo, semSuporte }: Props) {
  return (
    <div className="flex flex-col gap-3">
      {(suporte === "sim" || suporte === "verificando") && (
        <>
          <button
            type="button"
            onClick={projetar}
            disabled={suporte === "verificando"}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-full bg-cobalto px-6 text-lg font-bold text-sobre-cobalto transition active:scale-[0.98] disabled:opacity-60"
          >
            <CubeFocusIcon size={26} weight="bold" aria-hidden />
            {rotulo}
          </button>
          <p className="text-center text-sm text-tinta-suave">Aponte a câmera para a mesa e mova o celular devagar.</p>
        </>
      )}
      {suporte === "computador" && <QrDestaPagina />}
      {suporte === "celular-sem-ar" && (
        <p className="rounded-louca bg-louca p-4 text-sm leading-relaxed">{semSuporte}</p>
      )}
      {erro && (
        <p role="alert" className="rounded-louca bg-louca p-4 text-sm leading-relaxed font-semibold ring-2 ring-tinta ring-inset">
          {erro}
        </p>
      )}
    </div>
  );
}
