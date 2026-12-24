"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { chamar } from "@/lib/chamar";
import { Logo } from "@/marca/logo";
import { ligarSom } from "./som";

export function EntradaDaCozinha({ restaurante }: { restaurante: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, entrar] = useTransition();

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const senha = String(new FormData(evento.currentTarget).get("senha"));
    void ligarSom();
    setErro(null);
    entrar(async () => {
      try {
        await chamar(`/api/${restaurante}/cozinha/entrar`, "POST", { senha });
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
        <h1 className="font-letreiro text-3xl">Cozinha</h1>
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
      </form>
    </main>
  );
}
