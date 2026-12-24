"use client";

import { QrCode } from "./qr-code";

/** Só é montado depois que o navegador confirmou que não há AR, então `window` sempre existe aqui. */
export function QrDestaPagina() {
  return (
    <div className="flex items-center gap-5 rounded-louca bg-louca p-5 ring-2 ring-cobalto ring-inset">
      <QrCode endereco={window.location.href} className="size-32 shrink-0 rounded-lg" />
      <div>
        <p className="text-lg leading-tight font-bold">Veja na sua mesa pelo celular</p>
        <p className="mt-1 text-sm leading-snug text-tinta-suave">Aponte a câmera do celular para o código e toque em Ver na minha mesa.</p>
      </div>
    </div>
  );
}
