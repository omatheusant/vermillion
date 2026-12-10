import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
