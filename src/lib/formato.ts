import type { Medida } from "./cardapio";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const numero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

export const formatarPreco = (valor: number) => moeda.format(valor);
export const formatarCm = (valor: number) => `${numero.format(valor)} cm`;
export const maiorLado = (m: Medida) => Math.max(m.larguraCm, m.profundidadeCm);

/** Vazio na raiz do domínio; "/repositorio" no GitHub Pages. Links do Next já recebem isso sozinhos, arquivos não. */
export const CAMINHO_BASE = process.env.NEXT_PUBLIC_CAMINHO_BASE ?? "";

export const arquivoDeReferencia = (id: string) => `${CAMINHO_BASE}/referencias/${id}.glb`;

export const arquivos = (slug: string) => ({
  glb: `${CAMINHO_BASE}/pratos/${slug}.glb`,
  usdz: `${CAMINHO_BASE}/pratos/${slug}.usdz`,
  topo: `${CAMINHO_BASE}/pratos/${slug}-topo.webp`,
  capa: `${CAMINHO_BASE}/pratos/${slug}-capa.webp`,
});
