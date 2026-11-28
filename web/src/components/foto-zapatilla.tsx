import { cn } from "@/lib/utils";

/**
 * La foto de una zapatilla, o su hueco, montada 1:1 sobre el gris estudio.
 *
 * Se usa `img` y no `next/image` a propósito: `next/image` exige declarar el
 * dominio remoto en `next.config.ts`, y el dominio público de R2 todavía no
 * existe. Declarar uno inventado haría fallar la tienda el día que llegue el de
 * verdad. Cuando el cliente entregue el dominio, esto cambia en un solo sitio.
 *
 * Sin foto NO se muestra una imagen de relleno: se muestra el hueco con el
 * nombre, porque una foto que no es de la zapatilla engaña al comprador.
 */
export function FotoZapatilla({
  url,
  nombre,
  className = "",
  prioridad = false,
}: {
  url: string | null;
  nombre: string;
  className?: string;
  prioridad?: boolean;
}) {
  if (!url) {
    return (
      <div
        className={cn("flex aspect-square items-center justify-center bg-(--color-nube)", className)}
      >
        <span className="px-4 text-center text-xs uppercase tracking-[0.08em] text-(--color-gris)">
          Foto pendiente
        </span>
      </div>
    );
  }

  return (
    <div className={cn("estudio aspect-square", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={nombre}
        loading={prioridad ? "eager" : "lazy"}
        fetchPriority={prioridad ? "high" : "auto"}
        decoding="async"
      />
    </div>
  );
}
