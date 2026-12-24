const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export const formatarPreco = (valor: number) => moeda.format(valor);

export const arquivoDeReferencia = (id: string) => `/referencias/${id}.glb`;

export const arquivos = (slug: string) => ({
  glb: `/pratos/${slug}.glb`,
  usdz: `/pratos/${slug}.usdz`,
  topo: `/pratos/${slug}-topo.webp`,
  capa: `/pratos/${slug}-capa.webp`,
});

/** Lê o que a pessoa digitou ("39", "39,9", "1.250,00") em centavos; null se não for um preço. */
export function lerPreco(texto: string): number | null {
  const limpo = texto.replace(/R\$|\s/g, "");
  if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(limpo) && !/^\d+\.\d{1,2}$/.test(limpo)) return null;
  const numero = limpo.includes(",") || /\.\d{3}$/.test(limpo) ? limpo.replaceAll(".", "").replace(",", ".") : limpo;
  return Math.round(Number(numero) * 100);
}

export const escreverPreco = (valor: number) => valor.toFixed(2).replace(".", ",");
