"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ErroDoServidor } from "@/lib/chamar";

export const campo = "w-full rounded-2xl bg-white px-4 font-normal text-noite ring-2 ring-mar ring-inset";
export const botaoSalvar =
  "h-12 rounded-full bg-mar px-7 font-bold text-white transition active:scale-[0.98] disabled:opacity-50";

type Aviso = { texto: string; erro: boolean } | null;

/** Salva, avisa o que aconteceu e atualiza a tela; se a entrada venceu, volta para a senha. */
export function useSalvar() {
  const router = useRouter();
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);

  const salvar = async (acao: () => Promise<unknown>, sucesso: string) => {
    setSalvando(true);
    setAviso(null);
    try {
      await acao();
      setAviso({ texto: sucesso, erro: false });
      router.refresh();
      return true;
    } catch (falha) {
      if ((falha as ErroDoServidor).status === 401) router.refresh();
      setAviso({ texto: (falha as Error).message, erro: true });
      return false;
    } finally {
      setSalvando(false);
    }
  };
  return { salvando, aviso, setAviso, salvar };
}

export function Recado({ aviso }: { aviso: Aviso }) {
  return (
    <p role="status" className={`font-semibold ${aviso?.erro ? "rounded-2xl bg-brasa p-3 text-noite" : "text-mar"}`} hidden={!aviso}>
      {aviso?.texto}
    </p>
  );
}
