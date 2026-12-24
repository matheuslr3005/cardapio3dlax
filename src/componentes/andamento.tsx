import type { Estado, PedidoEnviado } from "@/lib/estados";
import { formatarPreco } from "@/lib/formato";

export const recado: Record<Estado, string> = {
  aguardando: "Esperando o garçom liberar a mesa",
  novo: "Na fila da cozinha",
  preparando: "Em preparo",
  pronto: "Pronto, já vai para a sua mesa",
  entregue: "Entregue. Bom apetite!",
  cancelado: "Cancelado. Fale com o garçom",
};

const PASSOS: Estado[] = ["novo", "preparando", "pronto", "entregue"];

export function Andamento({ pedido }: { pedido: PedidoEnviado }) {
  const passo = PASSOS.indexOf(pedido.estado);
  return (
    <article className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-xl font-bold">Pedido {pedido.numero}</h3>
        <p className="text-tinta-suave">{formatarPreco(pedido.totalCentavos / 100)}</p>
      </div>
      {pedido.estado !== "cancelado" && (
        <div aria-hidden className="flex gap-1.5">
          {PASSOS.map((p, i) => (
            <span key={p} className={`h-2.5 flex-1 rounded-full transition-colors ${i <= passo ? "bg-acao" : "bg-current/20"}`} />
          ))}
        </div>
      )}
      <p role="status" className="text-lg font-semibold">
        {recado[pedido.estado]}
      </p>
      <ul className="text-tinta-suave">
        {pedido.itens.map((i) => (
          <li key={i.slug}>
            {i.quantidade}x {i.nome}
          </li>
        ))}
      </ul>
    </article>
  );
}
