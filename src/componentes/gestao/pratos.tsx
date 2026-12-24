"use client";

import Image from "next/image";
import { type FormEvent, useState } from "react";
import type { PratoDoCardapio, RestauranteDoCardapio } from "@/lib/cardapio";
import { chamar } from "@/lib/chamar";
import { arquivos, escreverPreco, formatarPreco, lerPreco } from "@/lib/formato";
import { PRECO_MAXIMO_CENTAVOS } from "@/lib/limites";
import { botaoSalvar, campo, Recado, useSalvar } from "./campos";

export function Pratos({ restaurante }: { restaurante: RestauranteDoCardapio }) {
  return (
    <div className="flex flex-col gap-10">
      {restaurante.categorias.map((c) => (
        <section key={c.id} aria-labelledby={`gestao-${c.id}`}>
          <h2 id={`gestao-${c.id}`} className="text-2xl font-bold">
            {c.nome}
          </h2>
          <ul className="mt-4 flex flex-col gap-3">
            {c.pratos.map((p) => (
              <Prato key={p.slug} endereco={`/api/${restaurante.slug}/gestao/pratos/${p.slug}`} prato={p} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Prato({ endereco, prato }: { endereco: string; prato: PratoDoCardapio }) {
  const [editando, setEditando] = useState(false);
  const { salvando, aviso, setAviso, salvar } = useSalvar();

  const alternar = () =>
    salvar(
      () => chamar(endereco, "PATCH", { esgotado: !prato.esgotado }),
      prato.esgotado ? "De volta ao cardápio." : "Marcado como esgotado. Ninguém consegue pedir.",
    );

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const precoCentavos = lerPreco(String(dados.get("preco")));
    if (!precoCentavos || precoCentavos > PRECO_MAXIMO_CENTAVOS) {
      return setAviso({ texto: "Confira o preço. Exemplo: 39,90", erro: true });
    }
    const mudanca = { nome: String(dados.get("nome")), descricao: String(dados.get("descricao")), precoCentavos };
    if (await salvar(() => chamar(endereco, "PATCH", mudanca), "Salvo. Já está no cardápio.")) setEditando(false);
  };

  return (
    <li className="flex flex-col gap-4 rounded-louca bg-white p-4 sm:p-5">
      <div className="flex items-center gap-4">
        <Image
          src={arquivos(prato.slug).topo}
          alt=""
          width={64}
          height={64}
          className={`size-16 shrink-0 object-contain ${prato.esgotado ? "opacity-40 grayscale" : ""}`}
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-lg leading-tight font-bold">{prato.nome}</h3>
          <p className="text-tinta-suave">{formatarPreco(prato.preco)}</p>
        </div>
        <button type="button" role="switch" aria-checked={!prato.esgotado} aria-label={`${prato.nome} disponível`} disabled={salvando} onClick={alternar} className="group flex shrink-0 flex-col items-center gap-1 text-sm font-semibold disabled:opacity-50">
          <span className="flex h-8 w-14 items-center rounded-full bg-tinta-suave p-1 transition-colors group-aria-checked:bg-mar">
            <span className="size-6 rounded-full bg-white transition-transform group-aria-checked:translate-x-6" />
          </span>
          {prato.esgotado ? "Esgotado" : "Disponível"}
        </button>
      </div>
      {editando ? (
        <form onSubmit={enviar} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 font-semibold">
            Nome
            <input name="nome" defaultValue={prato.nome} required maxLength={80} className={`${campo} h-12`} />
          </label>
          <label className="flex flex-col gap-1.5 font-semibold">
            Preço em reais
            <input name="preco" defaultValue={escreverPreco(prato.preco)} required inputMode="decimal" autoComplete="off" className={`${campo} h-12`} />
          </label>
          <label className="flex flex-col gap-1.5 font-semibold">
            Descrição
            <textarea name="descricao" defaultValue={prato.descricao} maxLength={300} rows={3} className={`${campo} py-3`} />
          </label>
          <div className="flex items-center gap-3">
            <button disabled={salvando} className={botaoSalvar}>
              {salvando ? "Salvando..." : "Salvar"}
            </button>
            <button type="button" onClick={() => setEditando(false)} className="h-12 px-3 font-semibold underline underline-offset-4">
              Desistir
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setAviso(null);
            setEditando(true);
          }}
          aria-label={`Editar ${prato.nome}`}
          className="-my-2 h-11 self-start font-semibold text-mar underline underline-offset-4"
        >
          Editar nome, preço e descrição
        </button>
      )}
      <Recado aviso={aviso} />
    </li>
  );
}
