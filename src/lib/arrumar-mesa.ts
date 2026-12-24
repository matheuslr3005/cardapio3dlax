import type { Medida } from "./cardapio";

export type Colocado<T> = { item: T; xCm: number; zCm: number };
export type MesaArrumada<T> = { colocados: Colocado<T>[]; larguraCm: number; profundidadeCm: number };

const FOLGA_CM = 4;

/**
 * Distribui os pratos em fileiras, como um garçom faria: os maiores ao fundo,
 * sem encostar, dentro da largura da mesa. O centro do conjunto fica em (0, 0).
 */
export function arrumarMesa<T extends { medida: Medida }>(itens: T[], larguraMaximaCm = 80): MesaArrumada<T> {
  const fileiras: { itens: T[]; largura: number; profundidade: number }[] = [];
  for (const item of [...itens].sort((a, b) => b.medida.profundidadeCm - a.medida.profundidadeCm)) {
    const { larguraCm, profundidadeCm } = item.medida;
    const fileira = fileiras.find((f) => f.largura + FOLGA_CM + larguraCm <= larguraMaximaCm);
    if (fileira) {
      fileira.itens.push(item);
      fileira.largura += FOLGA_CM + larguraCm;
      fileira.profundidade = Math.max(fileira.profundidade, profundidadeCm);
    } else {
      fileiras.push({ itens: [item], largura: larguraCm, profundidade: profundidadeCm });
    }
  }

  const larguraCm = Math.max(0, ...fileiras.map((f) => f.largura));
  const profundidadeCm =
    fileiras.reduce((soma, f) => soma + f.profundidade, 0) + FOLGA_CM * Math.max(0, fileiras.length - 1);

  const colocados: Colocado<T>[] = [];
  let z = -profundidadeCm / 2;
  for (const fileira of fileiras) {
    let x = -fileira.largura / 2;
    for (const item of fileira.itens) {
      colocados.push({ item, xCm: x + item.medida.larguraCm / 2, zCm: z + fileira.profundidade / 2 });
      x += item.medida.larguraCm + FOLGA_CM;
    }
    z += fileira.profundidade + FOLGA_CM;
  }
  return { colocados, larguraCm, profundidadeCm };
}
