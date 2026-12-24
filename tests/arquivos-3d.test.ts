import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pratosDe, restaurantes } from "@/lib/cardapio";
import { arquivos } from "@/lib/formato";

const publico = (caminho: string) => `public${caminho}`;

/** Lê a caixa envolvente direto do cabeçalho JSON do GLB, em centímetros. */
function medirGlb(caminho: string) {
  const dados = readFileSync(caminho);
  const json = JSON.parse(dados.subarray(20, 20 + dados.readUInt32LE(12)).toString());
  const minimo = [Infinity, Infinity, Infinity];
  const maximo = [-Infinity, -Infinity, -Infinity];
  for (const no of json.nodes) {
    expect(no.scale ?? no.matrix ?? no.rotation, "o GLB deve sair com a escala já aplicada").toBeUndefined();
    const posicao = no.translation ?? [0, 0, 0];
    for (const p of json.meshes[no.mesh].primitives) {
      const { min, max } = json.accessors[p.attributes.POSITION];
      for (let i = 0; i < 3; i++) {
        minimo[i] = Math.min(minimo[i], (min[i] + posicao[i]) * 100);
        maximo[i] = Math.max(maximo[i], (max[i] + posicao[i]) * 100);
      }
    }
  }
  return { largura: maximo[0] - minimo[0], altura: maximo[1] - minimo[1], profundidade: maximo[2] - minimo[2], base: minimo[1] };
}

describe.each(restaurantes.flatMap(pratosDe))("$slug", ({ slug, medida }) => {
  const caminhos = arquivos(slug);

  it("tem no AR exatamente o tamanho que o cardápio anuncia (1 mm)", () => {
    const glb = medirGlb(publico(caminhos.glb));
    expect(Math.abs(glb.largura - medida.larguraCm)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(glb.profundidade - medida.profundidadeCm)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(glb.altura - medida.alturaCm)).toBeLessThanOrEqual(0.1);
    expect(Math.abs(glb.base)).toBeLessThanOrEqual(0.1);
  });

  it("carrega rápido no 4G", () => {
    for (const arquivo of [caminhos.glb, caminhos.usdz]) expect(statSync(publico(arquivo)).size).toBeLessThan(3_000_000);
    for (const imagem of [caminhos.topo, caminhos.capa]) expect(statSync(publico(imagem)).size).toBeLessThan(200_000);
  });
});
