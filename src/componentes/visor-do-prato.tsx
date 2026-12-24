"use client";

import { useState } from "react";
import type { Medida } from "@/lib/cardapio";
import { arquivoDeReferencia, arquivos } from "@/lib/formato";
import { AcaoAR } from "./acao-ar";
import { useAR } from "./use-ar";

/** Objetos que todo mundo conhece, modelados no tamanho real (pipeline/referencias.py). */
const REFERENCIAS = [
  { id: "talheres", nome: "Talheres", larguraCm: 6 },
  { id: "lata", nome: "Lata", larguraCm: 6.6 },
  { id: "cartao", nome: "Cartão", larguraCm: 8.6 },
] as const;
const FOLGA_CM = 3;

type Props = { slug: string; nome: string; medida: Medida };

export function VisorDoPrato({ slug, nome, medida }: Props) {
  const { visor, suporte, erro, projetar } = useAR();
  const [comparar, setComparar] = useState<string | null>(null);
  const { glb, usdz, capa } = arquivos(slug);
  const referencia = REFERENCIAS.find((r) => r.id === comparar);
  const afastamento = referencia ? (medida.larguraCm / 2 + FOLGA_CM + referencia.larguraCm / 2) / 100 : 0;

  return (
    <div className="flex flex-col gap-5">
      <model-viewer
        ref={visor}
        src={glb}
        ios-src={usdz}
        alt={`Modelo 3D de ${nome}. Arraste para girar.`}
        ar
        ar-modes="webxr scene-viewer quick-look"
        ar-scale="fixed"
        ar-placement="floor"
        camera-controls
        camera-orbit="0deg 52deg 106%"
        min-camera-orbit="auto 0deg auto"
        max-camera-orbit="auto 86deg auto"
        touch-action="pan-y"
        shadow-intensity="1.1"
        shadow-softness="0.7"
        environment-image="neutral"
        tone-mapping="neutral"
        interaction-prompt="none"
        loading="eager"
        className="-mx-5 block h-[min(46dvh,28rem)] w-[calc(100%+2.5rem)] lg:mx-0 lg:w-full lg:h-[52dvh]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- fica dentro do slot do web component */}
        <img slot="poster" src={capa} alt="" className="prato-sombra mx-auto h-full w-[82%] object-contain" />
        {/* esconde o botão padrão: o nosso fica embaixo, ao alcance do polegar */}
        <span slot="ar-button" />
        {referencia && <extra-model src={arquivoDeReferencia(referencia.id)} offset={`${afastamento} 0 0`} background />}
      </model-viewer>

      <AcaoAR
        suporte={suporte}
        erro={erro}
        projetar={projetar}
        rotulo="Ver na minha mesa"
        semSuporte="Este navegador não abre realidade aumentada. No iPhone, use o Safari; no Android, o Chrome. Aqui você ainda pode girar o prato e comparar o tamanho dele com objetos conhecidos."
      />

      <fieldset className="flex flex-wrap items-center justify-center gap-2">
        <legend className="sr-only">Comparar o tamanho com um objeto</legend>
        <span className="text-sm text-tinta-suave" aria-hidden>
          Comparar com
        </span>
        {REFERENCIAS.map(({ id, nome: rotulo }) => (
          <button
            key={id}
            type="button"
            aria-pressed={comparar === id}
            onClick={() => setComparar(comparar === id ? null : id)}
            className="h-11 rounded-full px-3.5 text-sm font-semibold ring-2 ring-current/30 transition ring-inset active:scale-[0.98] aria-pressed:bg-tinta aria-pressed:text-fundo"
          >
            {rotulo}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
