import type { MetadataRoute } from "next";
import { icone } from "@/lib/aplicativo";
import { AREAS, nomeDaArea } from "@/lib/areas";
import { buscarRestaurante } from "@/lib/cardapio";
import { recusar } from "@/servidor/resposta";

export async function GET(_: Request, { params }: RouteContext<"/api/[restaurante]/aplicativo/[area]">) {
  const { restaurante: slug, area: nome } = await params;
  const restaurante = buscarRestaurante(slug);
  const area = AREAS.find((a) => a === nome);
  if (!restaurante || !area) return recusar("Aplicativo não encontrado", 404);
  const inicio = `/${slug}/${area}`;
  const manifesto: MetadataRoute.Manifest = {
    id: inicio,
    start_url: inicio,
    scope: inicio,
    name: `${nomeDaArea[area]} ${restaurante.nome}`,
    short_name: nomeDaArea[area],
    lang: "pt-BR",
    display: area === "cozinha" ? "fullscreen" : "standalone",
    background_color: "#0f2fb0",
    theme_color: "#0f2fb0",
    icons: [192, 512].flatMap((tamanho) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: icone(slug, area, tamanho),
        sizes: `${tamanho}x${tamanho}`,
        type: "image/png",
        purpose,
      })),
    ),
  };
  return Response.json(manifesto, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } });
}
