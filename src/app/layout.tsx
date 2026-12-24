import type { Metadata, Viewport } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";

const endereco = process.env.ENDERECO_DO_SITE ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(endereco),
  title: "Cardápio em realidade aumentada",
  description: "Veja cada prato no tamanho real, na sua mesa, antes de pedir.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e3e9ec" },
    { media: "(prefers-color-scheme: dark)", color: "#101a27" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
