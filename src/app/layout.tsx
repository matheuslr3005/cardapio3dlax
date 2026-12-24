import type { Metadata, Viewport } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource/shrikhand/latin-400.css";
import "./globals.css";

const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(dominio ? `https://${dominio}` : "http://localhost:3000"),
  title: "Cardápio em realidade aumentada",
  description: "Veja cada prato no tamanho real, na sua mesa, antes de pedir.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0f2fb0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
