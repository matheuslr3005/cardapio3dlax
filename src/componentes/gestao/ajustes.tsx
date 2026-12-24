"use client";

import type { FormEvent } from "react";
import type { Area } from "@/lib/areas";
import { chamar } from "@/lib/chamar";
import { MAXIMO_DE_MESAS, MINIMO_DA_SENHA } from "@/lib/limites";
import { botaoSalvar, campo, Recado, useSalvar } from "./campos";

const elo = "font-semibold text-mar underline underline-offset-4";

export function Ajustes({ restaurante, mesas }: { restaurante: string; mesas: number }) {
  return (
    <div className="flex flex-col gap-10">
      <FormularioDeMesas restaurante={restaurante} mesas={mesas} />
      <TrocaDeSenha
        restaurante={restaurante}
        area="cozinha"
        titulo="Senha da cozinha"
        explicacao="Ao trocar, todos os tablets da cozinha saem e pedem a senha nova. Faça isso se um aparelho sumir ou alguém deixar a equipe."
      />
      <TrocaDeSenha
        restaurante={restaurante}
        area="gestao"
        titulo="Sua senha"
        explicacao="É a senha desta área. Não passe para a equipe: ela dá acesso aos preços e às vendas."
      />
    </div>
  );
}

function FormularioDeMesas({ restaurante, mesas }: { restaurante: string; mesas: number }) {
  const { salvando, aviso, salvar } = useSalvar();
  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const novas = Number(new FormData(evento.currentTarget).get("mesas"));
    void salvar(() => chamar(`/api/${restaurante}/gestao/mesas`, "PUT", { mesas: novas }), "Salvo. Imprima os QR codes das mesas novas.");
  };
  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">Mesas</h2>
      <label className="flex flex-col gap-1.5 font-semibold">
        Quantas mesas você tem
        <input name="mesas" type="number" min={1} max={MAXIMO_DE_MESAS} required defaultValue={mesas} className={`${campo} h-12 max-w-40`} />
      </label>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button disabled={salvando} className={botaoSalvar}>
          Salvar mesas
        </button>
        <a href={`/${restaurante}/qr`} target="_blank" rel="noreferrer" className={elo}>
          Imprimir os QR codes
        </a>
      </div>
      <Recado aviso={aviso} />
    </form>
  );
}

function TrocaDeSenha({ restaurante, area, titulo, explicacao }: { restaurante: string; area: Area; titulo: string; explicacao: string }) {
  const { salvando, aviso, salvar } = useSalvar();
  const pedeAtual = area === "gestao";
  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const { nova, atual } = Object.fromEntries(new FormData(formulario));
    if (await salvar(() => chamar(`/api/${restaurante}/gestao/senhas/${area}`, "PUT", { nova, atual }), "Senha trocada.")) formulario.reset();
  };
  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl font-bold">{titulo}</h2>
        <p className="mt-1 max-w-[60ch] text-tinta-suave">{explicacao}</p>
      </div>
      {pedeAtual && (
        <label className="flex flex-col gap-1.5 font-semibold">
          Senha atual
          <input name="atual" type="password" required autoComplete="current-password" className={`${campo} h-12 max-w-sm`} />
        </label>
      )}
      <label className="flex flex-col gap-1.5 font-semibold">
        Senha nova, com {MINIMO_DA_SENHA[area]} caracteres ou mais
        <input
          name="nova"
          type={pedeAtual ? "password" : "text"}
          required
          minLength={MINIMO_DA_SENHA[area]}
          maxLength={100}
          autoComplete={pedeAtual ? "new-password" : "off"}
          className={`${campo} h-12 max-w-sm`}
        />
      </label>
      <button disabled={salvando} className={`${botaoSalvar} self-start`}>
        {pedeAtual ? "Trocar minha senha" : "Trocar senha da cozinha"}
      </button>
      <Recado aviso={aviso} />
    </form>
  );
}
