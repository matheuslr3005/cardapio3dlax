const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const formatarPreco = (valor: number) => moeda.format(valor);

export const arquivoDeReferencia = (id: string) => `/referencias/${id}.glb`;

export const arquivos = (slug: string) => ({
  glb: `/pratos/${slug}.glb`,
  usdz: `/pratos/${slug}.usdz`,
  topo: `/pratos/${slug}-topo.webp`,
  capa: `/pratos/${slug}-capa.webp`,
});
