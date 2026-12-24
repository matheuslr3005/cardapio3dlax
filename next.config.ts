import type { NextConfig } from "next";

/**
 * No GitHub Pages o site é estático e mora em um subcaminho (/nome-do-repositorio).
 * O workflow de publicação define SITE_ESTATICO e NEXT_PUBLIC_CAMINHO_BASE; fora dele, nada muda.
 */
const estatico = process.env.SITE_ESTATICO === "1";

const paraSiteEstatico: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_CAMINHO_BASE,
  trailingSlash: true,
  images: { unoptimized: true },
};

const paraServidor: NextConfig = {
  async headers() {
    return [
      {
        // O Safari só abre o AR Quick Look se o USDZ vier com este tipo
        source: "/pratos/:arquivo*.usdz",
        headers: [{ key: "Content-Type", value: "model/vnd.usdz+zip" }],
      },
      {
        source: "/:pasta(pratos|referencias)/:arquivo*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

const nextConfig: NextConfig = {
  ...(estatico ? paraSiteEstatico : paraServidor),
  // three e model-viewer precisam compartilhar uma única cópia do three
  transpilePackages: ["@google/model-viewer"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
