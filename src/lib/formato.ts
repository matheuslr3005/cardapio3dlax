const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const formatarPreco = (valor: number) => moeda.format(valor);

/** Vazio na raiz do domínio; "/repositorio" no GitHub Pages. Links do Next já recebem isso sozinhos, arquivos não. */
export const CAMINHO_BASE = process.env.NEXT_PUBLIC_CAMINHO_BASE ?? "";

export const arquivoDeReferencia = (id: string) => `${CAMINHO_BASE}/referencias/${id}.glb`;

export const arquivos = (slug: string) => ({
  glb: `${CAMINHO_BASE}/pratos/${slug}.glb`,
  usdz: `${CAMINHO_BASE}/pratos/${slug}.usdz`,
  topo: `${CAMINHO_BASE}/pratos/${slug}-topo.webp`,
  capa: `${CAMINHO_BASE}/pratos/${slug}-capa.webp`,
});
