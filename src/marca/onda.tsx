import { useId } from "react";
import type { CorDaMarca } from "@/lib/cardapio";

const fundos: Record<CorDaMarca, string> = { espuma: "text-espuma", mar: "text-mar", sol: "text-sol" };

/**
 * Borda ondulada que leva de uma cor à próxima. Fica na base da área de cima,
 * pintada com a cor da área de baixo. O período de 120 px casa com a animação `correnteza`.
 */
export function Onda({ para, espuma = false, className = "" }: { para: CorDaMarca; espuma?: boolean; className?: string }) {
  const id = useId();
  return (
    <div aria-hidden className={`pointer-events-none relative h-9 overflow-hidden sm:h-12 ${fundos[para]} ${className}`}>
      <svg className="absolute inset-y-0 left-0 h-full w-[calc(100%+240px)]">
        <defs>
          <pattern id={`${id}f`} width="120" height="48" patternUnits="userSpaceOnUse">
            <path d="M0 16q30 -20 60 0t60 0V48H0z" fill="currentColor" />
          </pattern>
        </defs>
        {espuma && <rect width="100%" height="48" fill={`url(#${id}f)`} className="animate-correnteza-lenta opacity-35" />}
        <rect y={espuma ? 9 : 0} width="100%" height="48" fill={`url(#${id}f)`} className="animate-correnteza" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-current" />
    </div>
  );
}
