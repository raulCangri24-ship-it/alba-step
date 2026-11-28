import type { Metadata } from "next";
import "./globals.css";
import { DESCRIPCION_DEL_SITIO, NOMBRE_DEL_SITIO, URL_DEL_SITIO } from "@/lib/sitio";

export const metadata: Metadata = {
  metadataBase: new URL(URL_DEL_SITIO),
  title: NOMBRE_DEL_SITIO,
  description: DESCRIPCION_DEL_SITIO,
  icons: { icon: "/marca/isotipo.svg" },
};

/** Las fuentes de la marca (Archivo e Inter) se sirven desde public/fuentes. */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
