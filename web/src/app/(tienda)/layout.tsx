import { Cabecera } from "@/components/cabecera";
import { Pie } from "@/components/pie";
import { Movimiento } from "@/components/movimiento";

/** El marco de la tienda: cabecera y pie. */
export default function LayoutTienda({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // `overflow-x: clip`: las secciones a todo el ancho no generan scroll lateral.
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <a
        href="#contenido"
        className="sr-only z-50 bg-white px-4 py-3 text-sm font-bold text-(--color-tinta) focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline-2 focus:outline-(--color-acento)"
      >
        Saltar al contenido
      </a>
      <Cabecera />
      <Movimiento />
      <div id="contenido" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </div>
      <Pie />
    </div>
  );
}
