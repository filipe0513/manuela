import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Fotos do admin chegam já comprimidas pelo celular (~200–400 KB); a Vercel limita o corpo a 4,5 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
  async redirects() {
    // Não existe página de palpites: o quiz é a última seção da página principal.
    return [{ source: "/palpites", destination: "/#palpites", permanent: false }];
  },
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] }];
  },
};

export default nextConfig;
