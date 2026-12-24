import { describe, expect, it } from "vitest";
import { arrumarMesa } from "@/lib/arrumar-mesa";

const prato = (larguraCm: number, profundidadeCm: number) => ({ medida: { larguraCm, profundidadeCm, alturaCm: 5 } });

describe("arrumarMesa", () => {
  it("um prato sozinho fica no centro", () => {
    expect(arrumarMesa([prato(27, 27)])).toMatchObject({ colocados: [{ xCm: 0, zCm: 0 }], larguraCm: 27, profundidadeCm: 27 });
  });

  it("nenhum prato encosta em outro nem sai da área calculada", () => {
    const itens = [prato(36, 36), prato(34, 34), prato(33, 21), prato(13, 15), prato(27, 27), prato(16, 16), prato(31, 13), prato(24, 24)];
    const { colocados, larguraCm, profundidadeCm } = arrumarMesa(itens);
    expect(colocados).toHaveLength(itens.length);
    expect(larguraCm).toBeLessThanOrEqual(80);
    for (const [i, a] of colocados.entries()) {
      expect(Math.abs(a.xCm) + a.item.medida.larguraCm / 2).toBeLessThanOrEqual(larguraCm / 2 + 1e-6);
      expect(Math.abs(a.zCm) + a.item.medida.profundidadeCm / 2).toBeLessThanOrEqual(profundidadeCm / 2 + 1e-6);
      for (const b of colocados.slice(i + 1)) {
        const folgaX = Math.abs(a.xCm - b.xCm) - (a.item.medida.larguraCm + b.item.medida.larguraCm) / 2;
        const folgaZ = Math.abs(a.zCm - b.zCm) - (a.item.medida.profundidadeCm + b.item.medida.profundidadeCm) / 2;
        expect(Math.max(folgaX, folgaZ)).toBeGreaterThanOrEqual(4 - 1e-6);
      }
    }
  });
});
