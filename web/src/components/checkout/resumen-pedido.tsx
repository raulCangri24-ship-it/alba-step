import type { Cotizacion } from "@/lib/api";
import { soles } from "@/lib/dinero";
import { MiniaturaProducto } from "@/components/miniatura-producto";

export function ResumenPedido({
  cotizacion,
  cargando = false,
  error,
  onReintentar,
}: {
  cotizacion: Cotizacion | null;
  cargando?: boolean;
  error?: string | null;
  onReintentar?: () => void;
}) {
  const unidades = cotizacion?.lineas.reduce((suma, linea) => suma + linea.cantidad, 0);

  return (
    <div className="bg-(--color-nube) p-6 sm:p-8" aria-busy={cargando}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-(family-name:--font-display) text-2xl font-semibold leading-tight">Tu pedido</h2>
        {unidades !== undefined && (
          <span className="cifra text-sm text-(--color-gris-fuerte)">
            {unidades} {unidades === 1 ? "unidad" : "unidades"}
          </span>
        )}
      </div>

      {cotizacion ? (
        <ul className="mt-5 divide-y divide-(--color-linea) border-y border-(--color-linea)">
          {cotizacion.lineas.map((linea) => (
            <li key={`${linea.id}:${linea.talla}`} className="flex gap-4 py-5">
              <MiniaturaProducto url={linea.imagen} nombre={linea.nombre} tamano="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-normal uppercase tracking-[0.08em] text-(--color-gris-fuerte)">{linea.marca}</p>
                <p className="mt-1 break-words text-sm font-bold leading-snug">{linea.nombre}</p>
                <p className="cifra mt-1 text-xs text-(--color-gris-fuerte)">Talla {linea.talla} · Cantidad {linea.cantidad}</p>
                <p className="cifra mt-1 text-xs font-bold text-(--color-gris-fuerte)">{soles(linea.precioUnitario)} por unidad</p>
                <p className="cifra mt-2 text-sm font-bold">{soles(linea.total)}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : cargando ? (
        <div className="mt-5 border-y border-(--color-linea) py-5">
          <div className="space-y-3" aria-hidden>
            <span className="block h-4 w-3/4 bg-(--color-linea)" />
            <span className="block h-4 w-1/2 bg-(--color-linea)" />
          </div>
          <p role="status" className="mt-4 text-sm text-(--color-gris-fuerte)">Calculando los importes actuales…</p>
        </div>
      ) : null}

      {error && (
        <div className="mt-5">
          <p role="alert" className="text-sm leading-relaxed text-(--color-peligro)">{error}</p>
          {onReintentar && (
            <button
              type="button"
              onClick={onReintentar}
              className="mt-2 min-h-11 text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta)"
            >
              Volver a calcular
            </button>
          )}
        </div>
      )}

      <dl className="mt-5 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-(--color-gris-fuerte)">Subtotal</dt>
          <dd className="cifra whitespace-nowrap font-bold">{soles(cotizacion?.subtotal)}</dd>
        </div>
        <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-(--color-linea) pt-5">
          <dt className="text-lg font-bold">Total</dt>
          <dd className="cifra whitespace-nowrap text-2xl font-bold">{soles(cotizacion?.total)}</dd>
        </div>
      </dl>
    </div>
  );
}
