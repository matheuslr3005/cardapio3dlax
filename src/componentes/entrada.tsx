"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { type Area, nomeDaArea } from "@/lib/areas";
import { chamar } from "@/lib/chamar";
import { Logo } from "@/marca/logo";
import { ligarSom } from "./cozinha/som";
import { Instalar } from "./instalar";

export function Entrada({ restaurante, area }: { restaurante: string; area: Area }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, entrar] = useTransition();

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const senha = String(new FormData(evento.currentTarget).get("senha"));
    if (area === "cozinha") void ligarSom();
    setErro(null);
    entrar(async () => {
      try {
        await chamar(`/api/${restaurante}/${area}/entrar`, "POST", { senha });
        router.refresh();
      } catch (falha) {
        setErro((falha as Error).message);
      }
    });
  };

  return (
    <main data-cor="mar" className="grid min-h-dvh place-items-center p-6">
      <form onSubmit={enviar} className="flex w-full max-w-sm flex-col gap-5">
        <Logo className="w-56" />
        <h1 className="font-letreiro text-3xl">{nomeDaArea[area]}</h1>
        <label className="flex flex-col gap-2 font-semibold">
          Senha
          <input
            name="senha"
            type="password"
            required
            autoComplete="current-password"
            className="h-14 rounded-louca bg-white px-5 text-xl text-noite"
          />
        </label>
        {erro && (
          <p role="alert" className="rounded-louca bg-noite p-4 font-semibold">
            {erro}
          </p>
        )}
        <button disabled={entrando} className="h-14 rounded-full bg-acao text-lg font-bold text-sobre-acao transition active:scale-[0.98] disabled:opacity-60">
          {entrando ? "Entrando..." : "Entrar"}
        </button>
        <Instalar className="self-center" />
      </form>
    </main>
  );
}
