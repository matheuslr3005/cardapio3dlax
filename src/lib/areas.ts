/** Telas com senha do restaurante: a cozinha recebe pedidos, a gestão é só do dono. */
export const AREAS = ["cozinha", "gestao"] as const;
export type Area = (typeof AREAS)[number];

export const nomeDaArea: Record<Area, string> = { cozinha: "Cozinha", gestao: "Gestão" };
