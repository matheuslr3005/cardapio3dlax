import type { Medida } from "./cardapio";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

export const formatarPreco = (valor: number) => moeda.format(valor);
export const formatarCm = (valor: number) => `${numero.format(valor)} cm`;
export const maiorLado = (m: Medida) => Math.max(m.larguraCm, m.profundidadeCm);

export const arquivos = (slug: string) => ({
  glb: `/pratos/${slug}.glb`,
  usdz: `/pratos/${slug}.usdz`,
  topo: `/pratos/${slug}-topo.webp`,
  capa: `/pratos/${slug}-capa.webp`,
});
