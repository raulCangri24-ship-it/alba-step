import Link from "next/link";
import { Star } from "lucide-react";
import type { ResumenZapatilla } from "@/lib/api";
import { soles } from "@/lib/dinero";
import { FotoZapatilla } from "@/components/foto-zapatilla";

/**
 * Una zapatilla en la rejilla. La foto sobre el gris estudio y los datos justo
 * debajo. Si viene de una recomendación, `motivo` dice por qué en una línea.
 */
export function TarjetaZapatilla({
  zapatilla,
  prioridad = false,
  motivo,
  revela = true,
}: {
  zapatilla: ResumenZapatilla;
  prioridad?: boolean;
  motivo?: string;
  revela?: boolean;
}) {
  return (
    <Link href={`/zapatillas/${zapatilla.slug}`} className="tarjeta-zapatilla group block min-w-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta)" data-revela={revela ? "" : undefined}>
      <div className="relative overflow-hidden">
        <FotoZapatilla url={zapatilla.imagen} nombre={zapatilla.nombre} prioridad={prioridad} />
      </div>

      <div className="flex flex-col gap-1 pt-2 pb-4">
        <p className="text-xs font-normal uppercase tracking-[0.08em] text-(--color-gris-fuerte)">
          {zapatilla.marca}
        </p>
        <h3 className="min-h-[2lh] break-words font-(family-name:--font-display) text-[14px] font-semibold leading-snug sm:text-[15px]">
          <span className="tarjeta-nombre">{zapatilla.nombre}</span>
        </h3>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="cifra whitespace-nowrap text-base font-bold">{soles(zapatilla.precio)}</p>
          {zapatilla.calificacion != null && (
            <p className="cifra flex items-center gap-1 text-xs text-(--color-gris-fuerte)">
              <Star className="size-3.5 fill-(--color-acento) text-(--color-acento)" aria-hidden />
              {zapatilla.calificacion.toFixed(1)}
              <span className="text-(--color-gris)">({zapatilla.nResenas})</span>
            </p>
          )}
        </div>
        {motivo && <p className="text-xs text-(--color-gris)">{motivo}</p>}
      </div>
    </Link>
  );
}
