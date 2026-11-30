import type { NextConfig } from "next";

/**
 * Configuración de Next.js para Alba Step.
 *
 * Cabeceras de seguridad básicas. Las fotos vienen de la API (FastAPI sirve
 * data/imagenes), por eso se usa <img> y no next/image.
 */
const nextConfig: NextConfig = {
  // Empaqueta solo lo necesario para correr: la imagen Docker pasa de ~1,5 GB a ~250 MB.
  output: "standalone",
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
