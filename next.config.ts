import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "*.supabase.co";

const nextConfig: NextConfig = {
  // Retratos de NPC, capas de locais e artes de clã vêm do Storage
  // público do Supabase em tamanho original (até ~2,5MB cada). Passando
  // pelo otimizador do Next, cada um sai redimensionado para o tamanho em
  // que aparece na tela, em WebP. Só o bucket público: mídia privada
  // (Darkgram, correspondência) continua nas rotas autenticadas.
  images: {
    remotePatterns: [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }],
    qualities: [75, 85],
    // As URLs do Storage carregam ?v=<versão>: trocar a arte gera outra URL.
    minimumCacheTTL: 2678400,
  },
  // Cache Components desligado por ora: a maior parte das rotas (/app/**)
  // é dados por usuário autenticado (Fase C+), então forçar contornos de
  // Suspense/"use cache" agora seria prematuro. Revisitar quando os
  // padrões de fetch reais existirem.
  experimental: {
    serverActions: {
      // Upload de PDF do Acervo (createLibraryDocumentAction) manda o
      // PDF + capa opcional no mesmo FormData — teto bem acima do
      // padrão de 1MB do Next, folga sobre MAX_LIBRARY_PDF_BYTES (30MB,
      // src/lib/media.ts) + overhead do multipart.
      bodySizeLimit: "35mb",
    },
  },
  // Os Condenados viraram uma aba do Códice (wiki única). Links antigos,
  // inclusive dossiês já compartilhados, seguem funcionando.
  async redirects() {
    return [
      { source: "/personagens", destination: "/codice/condenados", permanent: true },
      { source: "/personagens/:slug", destination: "/codice/condenados/:slug", permanent: true },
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
