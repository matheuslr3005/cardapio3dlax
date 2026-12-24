"use client";

import QRCode from "qrcode";
import { useMemo } from "react";

/** Preto no branco sempre, mesmo no tema escuro: é o que as câmeras leem melhor. */
export function QrCode({ endereco, className }: { endereco: string; className?: string }) {
  const { lado, desenho } = useMemo(() => {
    const { modules } = QRCode.create(endereco, { errorCorrectionLevel: "M" });
    let desenho = "";
    for (let y = 0; y < modules.size; y++)
      for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) desenho += `M${x + 2} ${y + 2}h1v1h-1z`;
    return { lado: modules.size + 4, desenho };
  }, [endereco]);

  return (
    <svg viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label={`QR code para ${endereco}`} className={className} shapeRendering="crispEdges">
      <rect width={lado} height={lado} fill="#fff" />
      <path d={desenho} fill="#0e1a2b" />
    </svg>
  );
}
