"use client";

import type { ModelViewerElement } from "@google/model-viewer";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * - verificando: ainda não sabemos
 * - sim: dá para projetar na mesa
 * - celular-sem-ar: aparelho ou navegador sem suporte
 * - computador: mostramos um QR code para continuar no celular
 */
export type SuporteAR = "verificando" | "sim" | "celular-sem-ar" | "computador";

const INTERVALO_MS = 200;
const DESISTIR_APOS_MS = 4000;

const ehToque = () => window.matchMedia("(pointer: coarse)").matches;

export function useAR() {
  const visor = useRef<ModelViewerElement>(null);
  const [suporte, setSuporte] = useState<SuporteAR>("verificando");
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    let relogio: ReturnType<typeof setTimeout>;

    // canActivateAR depende de consultas assíncronas ao aparelho e não emite evento: só resta perguntar de novo.
    const verificar = (inicio: number) => {
      if (cancelado) return;
      if (visor.current?.canActivateAR) return setSuporte("sim");
      if (!ehToque()) return setSuporte("computador");
      if (Date.now() - inicio > DESISTIR_APOS_MS) return setSuporte("celular-sem-ar");
      relogio = setTimeout(verificar, INTERVALO_MS, inicio);
    };

    import("@google/model-viewer").then(
      () => verificar(Date.now()),
      () => !cancelado && setErro("Não foi possível carregar o visualizador 3D. Confira a conexão e recarregue a página."),
    );
    return () => {
      cancelado = true;
      clearTimeout(relogio);
    };
  }, []);

  useEffect(() => {
    const elemento = visor.current;
    if (!elemento) return;
    const aoMudarAR = (evento: Event) => {
      const { status } = (evento as CustomEvent<{ status: string }>).detail;
      if (status === "failed") setErro("A câmera não abriu. Permita o acesso à câmera e tente de novo.");
    };
    const aoFalhar = () => setErro("O modelo 3D não carregou. Confira a conexão e recarregue a página.");
    // O enquadramento automático considera só o primeiro modelo; com vários na cena, os demais saem cortados.
    const enquadrar = async () => {
      await elemento.updateFraming();
      elemento.jumpCameraToGoal();
    };
    elemento.addEventListener("load", enquadrar);
    elemento.addEventListener("ar-status", aoMudarAR);
    elemento.addEventListener("error", aoFalhar);
    return () => {
      elemento.removeEventListener("load", enquadrar);
      elemento.removeEventListener("ar-status", aoMudarAR);
      elemento.removeEventListener("error", aoFalhar);
    };
  }, []);

  const projetar = useCallback(async () => {
    setErro(null);
    try {
      await visor.current?.activateAR();
    } catch {
      setErro("Não foi possível abrir a realidade aumentada neste aparelho.");
    }
  }, []);

  return { visor, suporte, erro, projetar };
}
