import type { Metadata } from "next";
import { type Area, nomeDaArea } from "./areas";

export const icone = (restaurante: string, area: Area, tamanho: number) => `/marca/${restaurante}-${area}-${tamanho}.png`;

/** Faz a página poder ser instalada no tablet ou no celular, com ícone próprio. */
export const metadadosDoAplicativo = (restaurante: string, area: Area): Metadata => ({
  title: nomeDaArea[area],
  robots: { index: false },
  manifest: `/api/${restaurante}/aplicativo/${area}`,
  icons: { apple: icone(restaurante, area, 180) },
  appleWebApp: { capable: true, title: nomeDaArea[area], statusBarStyle: "black-translucent" },
});
