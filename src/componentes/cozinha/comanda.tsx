import type { Comanda, Estado } from "@/lib/estados";

const MINUTOS_ATRASADO = 20;

type Passo = { rotulo: string; para: Estado };
const avancar: Partial<Record<Estado, Passo>> = {
  novo: { rotulo: "Começar", para: "preparando" },
  preparando: { rotulo: "Está pronto", para: "pronto" },
  pronto: { rotulo: "Foi para a mesa", para: "entregue" },
};
const voltar: Partial<Record<Estado, Estado>> = { preparando: "novo", pronto: "preparando", entregue: "pronto" };

type Props = {
  comanda: Comanda;
  ocupada: boolean;
  aoLiberar: (mesa: number) => void;
  aoMudar: (comanda: Comanda, para: Estado) => void;
};

export function CartaoDaComanda({ comanda, ocupada, aoLiberar, aoMudar }: Props) {
  const { estado, mesa, numero, minutos, itens, observacao } = comanda;
  const proximo = avancar[estado];
  const anterior = voltar[estado];
  const atrasada = minutos >= MINUTOS_ATRASADO && (estado === "novo" || estado === "preparando");
  const podeCancelar = estado === "aguardando" || estado === "novo" || estado === "preparando";
  const discreto = "h-11 px-2 font-semibold underline underline-offset-4 disabled:opacity-50";

  return (
    <li className="flex flex-col gap-4 rounded-louca bg-white p-5 text-noite">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-letreiro text-3xl leading-none">Mesa {mesa}</h3>
          <p className="mt-1 text-[#41507f]">Pedido {numero}</p>
        </div>
        <p className={`rounded-full px-3 py-1 font-bold tabular-nums ${atrasada ? "bg-brasa" : "bg-espuma"}`}>
          {minutos < 1 ? "agora" : `${minutos} min`}
        </p>
      </div>
      <ul className="flex flex-col gap-1.5 text-xl leading-tight font-semibold">
        {itens.map((i) => (
          <li key={i.slug} className="flex gap-3">
            <span className="w-9 shrink-0 font-bold tabular-nums">{i.quantidade}x</span>
            {i.nome}
          </li>
        ))}
      </ul>
      {observacao && <p className="rounded-xl bg-sol px-4 py-3 text-lg leading-snug font-semibold break-words">{observacao}</p>}
      {estado === "aguardando" && (
        <button
          type="button"
          disabled={ocupada}
          onClick={() => aoLiberar(mesa)}
          className="h-14 rounded-full bg-brasa text-lg font-bold transition active:scale-[0.98] disabled:opacity-50"
        >
          Liberar mesa {mesa}
        </button>
      )}
      {proximo && (
        <button
          type="button"
          disabled={ocupada}
          onClick={() => aoMudar(comanda, proximo.para)}
          className="h-14 rounded-full bg-mar text-lg font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
        >
          {proximo.rotulo}
        </button>
      )}
      <div className="-mt-2 -mb-2 flex justify-between">
        {anterior ? (
          <button type="button" disabled={ocupada} onClick={() => aoMudar(comanda, anterior)} className={discreto}>
            Voltar um passo
          </button>
        ) : (
          <span />
        )}
        {podeCancelar && (
          <button
            type="button"
            disabled={ocupada}
            onClick={() => window.confirm(`Cancelar o pedido ${numero} da mesa ${mesa}?`) && aoMudar(comanda, "cancelado")}
            className={discreto}
          >
            Cancelar
          </button>
        )}
      </div>
    </li>
  );
}
