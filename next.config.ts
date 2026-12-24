import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // three e model-viewer precisam compartilhar uma única cópia do three
  transpilePackages: ["@google/model-viewer"],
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
