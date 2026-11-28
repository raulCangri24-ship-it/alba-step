import type { NextConfig } from "next";

/**
 * Configuración de Next.js para Alba Step.
 *
 * Cabeceras de seguridad básicas. Las fotos vienen de la API (FastAPI sirve
 * data/imagenes), por eso se usa <img> y no next/image.
 */
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
