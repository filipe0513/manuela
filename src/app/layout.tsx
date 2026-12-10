import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito } from "next/font/google";
import "./globals.css";

const fonteTitulo = Fraunces({ variable: "--fonte-titulo-carregada", subsets: ["latin"], style: ["normal", "italic"] });
const fonteTexto = Nunito({ variable: "--fonte-texto", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Manuela",
  description: "A história da Manuela.",
  // Fora do Google: ver também robots.ts e o cabeçalho X-Robots-Tag em next.config.ts.
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = {
  themeColor: "#fbf6f1",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${fonteTitulo.variable} ${fonteTexto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
