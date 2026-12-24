import type { Estado, ItemPedido } from "./estados";

export type PedidoDoDia = {
  numero: number;
  mesa: number;
  estado: Estado;
  hora: string;
  itens: ItemPedido[];
  totalCentavos: number;
};

export type Vendas = {
  /** AAAA-MM-DD */
  dia: string;
  hoje: string;
  pedidos: PedidoDoDia[];
  totalCentavos: number;
  /** Pedidos que contam no total: ficam de fora os cancelados e os que ninguém liberou. */
  quantidade: number;
  maisPedidos: { nome: string; quantidade: number; totalCentavos: number }[];
};

export const vendeu = (estado: Estado) => estado !== "cancelado" && estado !== "aguardando";

export function resumir(dia: string, hoje: string, pedidos: PedidoDoDia[]): Vendas {
  const validos = pedidos.filter((p) => vendeu(p.estado));
  const pratos = new Map<string, Vendas["maisPedidos"][number]>();
  for (const { slug, nome, quantidade, precoCentavos } of validos.flatMap((p) => p.itens)) {
    const soma = pratos.get(slug) ?? { nome, quantidade: 0, totalCentavos: 0 };
    pratos.set(slug, {
      nome,
      quantidade: soma.quantidade + quantidade,
      totalCentavos: soma.totalCentavos + precoCentavos * quantidade,
    });
  }
  return {
    dia,
    hoje,
    pedidos,
    totalCentavos: validos.reduce((soma, p) => soma + p.totalCentavos, 0),
    quantidade: validos.length,
    maisPedidos: [...pratos.values()].sort((a, b) => b.quantidade - a.quantidade || b.totalCentavos - a.totalCentavos),
  };
}
