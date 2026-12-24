"use client";

import { BellRingingIcon, BellSlashIcon, WifiSlashIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { chamar, ErroDoServidor } from "@/lib/chamar";
import type { Comanda, Estado, Painel } from "@/lib/estados";
import { Logo } from "@/marca/logo";
import { Instalar } from "../instalar";
import { CartaoDaComanda } from "./comanda";
import { ligarSom, somLigado, tocarCampainha } from "./som";

const INTERVALO_MS = 3000;
const REPETIR_CAMPAINHA_MS = 30_000;
/** Uma falha isolada é normal no wi-fi; duas seguidas já podem esconder um pedido. */
const FALHAS_PARA_AVISAR = 2;

const COLUNAS: { estado: Estado; titulo: string; vazio: string }[] = [
  { estado: "novo", titulo: "Novos", vazio: "Nenhum pedido esperando." },
  { estado: "preparando", titulo: "Preparando", vazio: "Nada no fogo agora." },
  { estado: "pronto", titulo: "Prontos", vazio: "Nada para levar à mesa." },
];

/** Tablet na parede não pode apagar a tela. */
function useTelaAcesa() {
  useEffect(() => {
    let trava: WakeLockSentinel | undefined;
    const acender = async () => {
      if (document.hidden) return;
      trava = await navigator.wakeLock?.request("screen").catch(() => undefined);
    };
    void acender();
    document.addEventListener("visibilitychange", acender);
    return () => {
      document.removeEventListener("visibilitychange", acender);
      void trava?.release();
    };
  }, []);
}

export function QuadroDaCozinha({ restaurante, inicial }: { restaurante: string; inicial: Painel }) {
  const router = useRouter();
  const [painel, setPainel] = useState(inicial);
  const [falhas, setFalhas] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupada, setOcupada] = useState(false);
  const [som, setSom] = useState(false);
  const versao = useRef(0);
  const base = `/api/${restaurante}/cozinha`;
  useTelaAcesa();

  const atualizar = useCallback(async () => {
    const minha = ++versao.current;
    try {
      const recebido = await chamar<Painel>(base);
      // Uma resposta atrasada não pode desfazer o que a tela já mostrou.
      if (minha !== versao.current) return;
      setPainel(recebido);
      setFalhas(0);
    } catch (falha) {
      if ((falha as ErroDoServidor).status === 401) router.refresh();
      setFalhas((n) => n + 1);
    }
  }, [base, router]);

  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout>;
    let ativo = true;
    const ciclo = async () => {
      await atualizar();
      setSom(somLigado());
      if (ativo) relogio = setTimeout(ciclo, INTERVALO_MS);
    };
    relogio = setTimeout(ciclo, 0);
    return () => {
      ativo = false;
      clearTimeout(relogio);
    };
  }, [atualizar]);

  // Ao reabrir o aplicativo, liga o som sozinho se o aparelho deixar; se não, no primeiro toque em qualquer lugar.
  useEffect(() => {
    const ligar = () => void ligarSom().then(() => setSom(somLigado()));
    ligar();
    document.addEventListener("click", ligar, { once: true });
    return () => document.removeEventListener("click", ligar);
  }, []);

  const chamando = painel.comandas.filter((c) => c.estado === "aguardando" || c.estado === "novo");
  const quemChama = chamando.map((c) => c.id).join();
  const jaTocou = useRef(new Set<string>());
  useEffect(() => {
    if (!quemChama) return;
    const nova = quemChama.split(",").filter((id) => !jaTocou.current.has(id));
    nova.forEach((id) => jaTocou.current.add(id));
    if (nova.length > 0) tocarCampainha();
    const repetir = setInterval(tocarCampainha, REPETIR_CAMPAINHA_MS);
    return () => clearInterval(repetir);
  }, [quemChama]);

  const agir = async (acao: () => Promise<unknown>) => {
    setOcupada(true);
    setAviso(null);
    try {
      await acao();
    } catch (falha) {
      setAviso((falha as Error).message);
    }
    await atualizar();
    setOcupada(false);
  };
  const liberar = (mesa: number) => agir(() => chamar(`${base}/mesas/${mesa}`, "PUT"));
  const fechar = (mesa: number) =>
    window.confirm(`Fechar a mesa ${mesa}? O próximo pedido dela volta a esperar o garçom.`) &&
    agir(() => chamar(`${base}/mesas/${mesa}`, "DELETE"));
  const mudar = (c: Comanda, para: Estado) => agir(() => chamar(`${base}/pedidos/${c.id}`, "PATCH", { de: c.estado, para }));
  const sair = () => agir(async () => {
    await chamar(`${base}/entrar`, "DELETE");
    router.refresh();
  });

  const coluna = (estado: Estado) => painel.comandas.filter((c) => c.estado === estado);
  const aguardando = coluna("aguardando");
  const entregues = coluna("entregue");
  const cartao = (c: Comanda) => <CartaoDaComanda key={c.id} comanda={c} ocupada={ocupada} aoLiberar={liberar} aoMudar={mudar} />;

  return (
    <main data-cor="mar" className="flex min-h-dvh flex-col gap-6 p-4 pb-10 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo className="h-12 w-auto" />
          <h1 className="font-letreiro text-3xl">Cozinha</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {som ? (
            <p className="flex items-center gap-2 font-semibold">
              <BellRingingIcon size={22} weight="bold" aria-hidden />
              Som ligado
            </p>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await ligarSom();
                setSom(somLigado());
                tocarCampainha();
              }}
              className="flex h-12 items-center gap-2 rounded-full bg-sol px-5 font-bold text-noite"
            >
              <BellSlashIcon size={22} weight="bold" aria-hidden />
              Ligar o som
            </button>
          )}
          <Instalar />
          <button type="button" onClick={sair} className="h-12 px-3 font-semibold underline underline-offset-4">
            Sair
          </button>
        </div>
      </header>

      {falhas >= FALHAS_PARA_AVISAR && (
        <p role="alert" className="flex items-center gap-3 rounded-louca bg-brasa p-4 text-lg font-bold text-noite">
          <WifiSlashIcon size={28} weight="bold" className="shrink-0" aria-hidden />
          Sem conexão: pedidos novos não estão chegando. Confira a internet.
        </p>
      )}
      {aviso && (
        <p role="alert" className="rounded-louca bg-noite p-4 text-lg font-semibold">
          {aviso}
        </p>
      )}

      {aguardando.length > 0 && (
        <section aria-labelledby="col-aguardando" className="rounded-[2rem] bg-sol p-4 text-noite sm:p-5">
          <h2 id="col-aguardando" className="text-2xl font-bold">
            Esperando o garçom ({aguardando.length})
          </h2>
          <p className="mt-1 mb-4 text-lg leading-snug">Confira se tem gente na mesa e libere. Os próximos pedidos dela vão direto para a cozinha.</p>
          <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">{aguardando.map(cartao)}</ul>
        </section>
      )}

      <div className="grid flex-1 items-start gap-6 md:grid-cols-3">
        {COLUNAS.map(({ estado, titulo, vazio }) => {
          const comandas = coluna(estado);
          return (
            <section key={estado} aria-labelledby={`col-${estado}`}>
              <h2 id={`col-${estado}`} className="mb-4 text-2xl font-bold">
                {titulo} {comandas.length > 0 && `(${comandas.length})`}
              </h2>
              {comandas.length > 0 ? <ul className="flex flex-col gap-4">{comandas.map(cartao)}</ul> : <p className="text-tinta-suave">{vazio}</p>}
            </section>
          );
        })}
      </div>

      {painel.mesasAbertas.length > 0 && (
        <section aria-labelledby="mesas-abertas" className="flex flex-col gap-3">
          <h2 id="mesas-abertas" className="text-xl font-bold">
            Mesas abertas
          </h2>
          <ul className="flex flex-wrap gap-3">
            {painel.mesasAbertas.map((mesa) => (
              <li key={mesa}>
                <button
                  type="button"
                  disabled={ocupada}
                  onClick={() => fechar(mesa)}
                  className="h-12 rounded-full px-5 font-semibold ring-2 ring-current transition ring-inset active:scale-[0.98] disabled:opacity-50"
                >
                  Fechar mesa {mesa}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {entregues.length > 0 && (
        <details>
          <summary className="h-11 cursor-pointer text-xl font-bold">Entregues há pouco ({entregues.length})</summary>
          <ul className="mt-3 grid items-start gap-4 md:grid-cols-3">{entregues.map(cartao)}</ul>
        </details>
      )}
    </main>
  );
}
