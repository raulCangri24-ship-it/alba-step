import { Star } from "lucide-react";
import type { ResenasDeLaFicha } from "@/lib/api";

/**
 * Las reseñas de la zapatilla, con el promedio arriba. Vienen del dataset
 * Amazon Shoe Reviews (en inglés) y son las que usa el módulo de opiniones.
 */
export function ResenasFicha({ datos }: { datos: ResenasDeLaFicha }) {
  return (
    <section aria-labelledby="titulo-resenas" className="mt-20 border-t border-(--color-linea) pt-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="sello">Reseñas</p>
          <h2 id="titulo-resenas" className="mt-3 font-(family-name:--font-display) text-[clamp(28px,2.6vw,36px)] font-semibold leading-none">
            Lo que opinan quienes la compraron
          </h2>
          <p className="mt-3 text-xs text-(--color-gris)">Reseñas originales en inglés.</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="cifra text-[44px] leading-none">{datos.promedio.toFixed(1)}</span>
          <span>
            <Estrellas valor={datos.promedio} className="size-5" />
            <span className="cifra mt-1 block text-xs text-(--color-gris-fuerte)">
              {datos.cantidad} {datos.cantidad === 1 ? "reseña" : "reseñas"}
            </span>
          </span>
        </div>
      </div>

      <ul className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {datos.resenas.map((r, i) => (
          <li key={i} data-revela className="flex flex-col gap-3 border border-(--color-linea) p-6">
            <Estrellas valor={r.estrellas} />
            <p className="flex-1 break-words text-sm leading-relaxed" lang="en">
              {r.texto}
            </p>
            <p className="text-xs text-(--color-gris-fuerte)">
              {r.autor} ·{" "}
              {new Date(r.fecha).toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Estrellas({ valor, className = "size-4" }: { valor: number; className?: string }) {
  return (
    <span className="flex gap-0.5" aria-label={`${valor.toFixed(1)} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={`${className} ${
            n <= Math.round(valor)
              ? "fill-(--color-acento) text-(--color-acento)"
              : "fill-transparent text-(--color-linea-fuerte)"
          }`}
        />
      ))}
    </span>
  );
}
