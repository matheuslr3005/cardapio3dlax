import "server-only";
import { revalidatePath } from "next/cache";
import { cache } from "react";
import { buscarRestaurante } from "@/lib/cardapio";
import { banco } from "./banco";
import { comAjustes } from "./gestao";

/** O cardápio como o cliente vê agora, já com as mudanças do dono. */
export const lerRestaurante = cache(async (slug: string) => {
  const base = buscarRestaurante(slug);
  return base ? comAjustes(banco(), base) : null;
});

/** As páginas do cardápio ficam prontas em cache; depois de uma mudança na gestão, a próxima visita as refaz. */
export const atualizarCardapio = () => revalidatePath("/[restaurante]", "layout");
