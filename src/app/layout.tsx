import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const fonteTexto = Geist({ variable: "--fonte-texto", subsets: ["latin"] });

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
    <html lang="pt-BR" className={fonteTexto.variable}>
      <body>{children}</body>
    </html>
  );
}
