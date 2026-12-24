export const ESTADOS = ["aguardando", "novo", "preparando", "pronto", "entregue", "cancelado"] as const;
export type Estado = (typeof ESTADOS)[number];

/** Só estas mudanças a cozinha pode fazer. `novo` a partir de `aguardando` acontece ao liberar a mesa. */
const MUDANCAS: Record<Estado, readonly Estado[]> = {
  aguardando: ["cancelado"],
  novo: ["preparando", "cancelado"],
  preparando: ["pronto", "novo", "cancelado"],
  pronto: ["entregue", "preparando"],
  entregue: ["pronto"],
  cancelado: [],
};

export const podeMudar = (de: Estado, para: Estado) => MUDANCAS[de].includes(para);

export const encerrado = (estado: Estado) => estado === "entregue" || estado === "cancelado";

export type ItemPedido = { slug: string; nome: string; quantidade: number; precoCentavos: number };

/** O que o cliente vê do próprio pedido */
export type PedidoEnviado = { id: string; numero: number; mesa: number; estado: Estado; itens: ItemPedido[]; totalCentavos: number };

/** O que a cozinha vê */
export type Comanda = PedidoEnviado & { observacao: string; minutos: number };

export type Painel = { comandas: Comanda[]; mesasAbertas: number[] };
