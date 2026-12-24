"use client";

import { useMemo } from "react";
import { arrumarMesa } from "@/lib/arrumar-mesa";
import type { Medida } from "@/lib/cardapio";
import { arquivos, formatarCm } from "@/lib/formato";
import { AcaoAR } from "./acao-ar";
import { useAR } from "./use-ar";

/** Acima disso a memória de celulares simples não aguenta. */
const MAXIMO_NA_MESA = 8;

type Item = { slug: string; nome: string; medida: Medida; quantidade: number };

export function MesaCompleta({ itens }: { itens: Item[] }) {
  const { visor, suporte, erro, projetar } = useAR();
  const unidades = useMemo(() => itens.flatMap((i) => Array.from({ length: i.quantidade }, () => i)), [itens]);
  const { colocados, larguraCm, profundidadeCm } = useMemo(() => arrumarMesa(unidades.slice(0, MAXIMO_NA_MESA)), [unidades]);
  const [principal, ...demais] = colocados;
  const deFora = unidades.length - colocados.length;

  return (
    <section aria-labelledby="titulo-mesa" className="flex flex-col gap-5">
      <div>
        <h2 id="titulo-mesa" className="text-2xl font-bold tracking-tight">
          Tudo junto na mesa
        </h2>
        <p className="mt-1 max-w-[52ch] leading-snug text-tinta-suave">
          {unidades.length === 1 ? "O prato ocupa" : "Lado a lado, os pratos ocupam"} {formatarCm(larguraCm)} por {formatarCm(profundidadeCm)}.
          {deFora > 0 && ` A visualização mostra os ${MAXIMO_NA_MESA} maiores; ${deFora === 1 ? "1 ficou" : `${deFora} ficaram`} de fora.`}
        </p>
      </div>
      {/* Sem scene-viewer: ele só recebe um arquivo por vez e mostraria a mesa incompleta. */}
      <model-viewer
        ref={visor}
        src={arquivos(principal.item.slug).glb}
        alt={`Mesa em 3D com ${colocados.map((c) => c.item.nome).join(", ")}`}
        ar
        ar-modes="webxr quick-look"
        ar-scale="fixed"
        ar-placement="floor"
        camera-controls
        camera-orbit="0deg 42deg 92%"
        min-camera-orbit="auto 0deg auto"
        max-camera-orbit="auto 86deg auto"
        touch-action="pan-y"
        shadow-intensity="1.1"
        shadow-softness="0.7"
        environment-image="neutral"
        tone-mapping="neutral"
        interaction-prompt="none"
        loading="eager"
        className="block h-[min(44dvh,26rem)] w-full lg:h-[60dvh]"
      >
        <span slot="ar-button" />
        {demais.map((c, i) => (
          <extra-model
            key={`${i}-${c.item.slug}`}
            src={arquivos(c.item.slug).glb}
            offset={`${(c.xCm - principal.xCm) / 100} 0 ${(c.zCm - principal.zCm) / 100}`}
          />
        ))}
      </model-viewer>
      <AcaoAR
        suporte={suporte}
        erro={erro}
        projetar={projetar}
        rotulo="Ver tudo na minha mesa"
        semSuporte="Este aparelho não projeta vários pratos de uma vez. Abra um prato pelo cardápio para vê-lo sozinho na mesa."
      />
    </section>
  );
}
