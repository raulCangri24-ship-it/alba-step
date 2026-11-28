"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { useCarrito, unidadesEn } from "@/lib/carrito";
import { soles } from "@/lib/dinero";
import { EstadoVacio } from "@/components/estado-vacio";
import { MiniaturaProducto } from "@/components/miniatura-producto";
import { useCotizacionCarrito } from "@/components/checkout/use-cotizacion-carrito";

const accionPrincipal = "flex min-h-12 w-full items-center justify-center boton-primario bg-(--color-acento) px-4 py-3 text-center text-sm font-bold uppercase tracking-[0.06em] text-white hover:bg-(--color-acento-hover) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta)";
const foco = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta)";

export default function Carrito() {
  const cambiarCantidad = useCarrito((estado) => estado.cambiarCantidad);
  const quitar = useCarrito((estado) => estado.quitar);
  const vaciar = useCarrito((estado) => estado.vaciar);
  const { lineas, montado, cotizacion, detalles, error, cargando, reintentar } = useCotizacionCarrito();

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-8 sm:px-12 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-(family-name:--font-display) text-[40px] font-semibold leading-[1.1]">
          Tu carrito
        </h1>
        {montado && lineas.length > 0 && (
          <button
            type="button"
            onClick={vaciar}
            className={`min-h-11 text-[13px] font-bold uppercase tracking-[0.06em] text-(--color-gris-fuerte) hover:text-(--color-peligro) ${foco}`}
          >
            Vaciar carrito
          </button>
        )}
      </div>

      {!montado ? (
        <p role="status" className="mt-6 text-sm text-(--color-gris-fuerte)">Cargando tu carrito…</p>
      ) : lineas.length === 0 ? (
        <div className="mt-10">
          <EstadoVacio
            titulo="Tu carrito está vacío"
            detalle="Elige tus zapatillas y una talla para empezar tu pedido."
            accion={
              <Link
                href="/zapatillas"
                className={`inline-flex min-h-12 items-center boton-primario bg-(--color-acento) px-6 py-3 text-sm font-bold uppercase tracking-[0.06em] text-white hover:bg-(--color-acento-hover) ${foco}`}
              >
                Ver zapatillas
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {error && (
            <div className="mt-8 border border-(--color-peligro) p-5">
              <p role="alert" className="text-sm text-(--color-peligro)">{error}</p>
              <button
                type="button"
                onClick={reintentar}
                className={`mt-2 min-h-11 text-sm underline underline-offset-4 ${foco}`}
              >
                Volver a calcular
              </button>
            </div>
          )}

          <div className="mt-6 grid gap-10 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
            <div className="min-w-0">
              <ul className="divide-y divide-(--color-linea) border-y border-(--color-linea)" aria-label="Zapatillas en tu carrito">
                {lineas.map(({ clave, item }) => {
                  const cotizada = cotizacion?.lineas.find(
                    (linea) => linea.id === item.zapatillaId && linea.talla === item.talla,
                  );
                  const detalle = cotizada ?? detalles.find(
                    (linea) => linea.id === item.zapatillaId && linea.talla === item.talla,
                  );
                  const nombre = detalle?.nombre ?? "Zapatilla sin cotizar";

                  return (
                    <li key={clave} className="flex gap-4 py-6 sm:gap-6">
                      <MiniaturaProducto url={detalle?.imagen ?? null} nombre={nombre} />
                      <div className="min-w-0 flex-1">
                        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                          <div className="min-w-0">
                            {detalle?.marca && (
                              <p className="text-xs font-normal uppercase tracking-[0.08em] text-(--color-gris-fuerte)">
                                {detalle.marca}
                              </p>
                            )}
                            <p className="mt-1 break-words text-base font-bold leading-snug">
                              {detalle ? (
                                <Link href={`/zapatillas/${detalle.slug}`} className={`underline-offset-4 hover:underline ${foco}`}>
                                  {nombre}
                                </Link>
                              ) : nombre}
                            </p>
                            <p className="cifra mt-2 text-sm text-(--color-gris-fuerte)">Talla {item.talla}</p>
                            <p className="cifra mt-1 text-sm font-bold text-(--color-gris-fuerte)">
                              {cotizada ? soles(cotizada.precioUnitario) : "—"} por unidad
                            </p>
                          </div>
                          <div className="sm:text-right">
                            <p className="text-xs text-(--color-gris-fuerte)">Total de la línea</p>
                            <p className="cifra mt-1 whitespace-nowrap text-base font-bold">
                              {cotizada ? soles(cotizada.total) : "—"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-4">
                          <div className="flex items-center border border-(--color-linea-fuerte)">
                            <button
                              type="button"
                              onClick={() => cambiarCantidad(clave, item.cantidad - 1)}
                              className={`flex size-11 items-center justify-center hover:bg-(--color-nube) ${foco}`}
                              aria-label={`Quitar una unidad de ${nombre}, talla ${item.talla}`}
                            >
                              <Minus className="size-4" aria-hidden />
                            </button>
                            <span className="cifra w-10 text-center text-sm" aria-label="Cantidad">{item.cantidad}</span>
                            <button
                              type="button"
                              onClick={() => cambiarCantidad(clave, item.cantidad + 1)}
                              className={`flex size-11 items-center justify-center hover:bg-(--color-nube) ${foco}`}
                              aria-label={`Agregar una unidad de ${nombre}, talla ${item.talla}`}
                            >
                              <Plus className="size-4" aria-hidden />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => quitar(clave)}
                            aria-label={`Quitar ${nombre}, talla ${item.talla} del carrito`}
                            className={`min-h-11 text-xs text-(--color-gris-fuerte) underline underline-offset-4 hover:text-(--color-peligro) ${foco}`}
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <Link
                href="/zapatillas"
                className={`mt-6 inline-flex min-h-11 items-center text-sm underline underline-offset-4 ${foco}`}
              >
                Seguir comprando
              </Link>
            </div>

            <aside className="lg:sticky lg:top-28 lg:self-start" aria-label="Resumen del carrito" aria-busy={cargando}>
              <div className="bg-(--color-nube) p-6 sm:p-8">
                <h2 className="font-(family-name:--font-display) text-2xl font-semibold leading-tight">Resumen</h2>
                <p className="cifra mt-2 text-sm text-(--color-gris-fuerte)">
                  {unidadesEn(lineas)} {unidadesEn(lineas) === 1 ? "unidad" : "unidades"}
                </p>
                <dl className="mt-5 text-sm">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-(--color-gris-fuerte)">Subtotal</dt>
                    <dd className="cifra whitespace-nowrap font-bold">{soles(cotizacion?.subtotal)}</dd>
                  </div>
                  <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-(--color-linea-fuerte) pt-4">
                    <dt className="font-normal uppercase tracking-[0.08em]">Total</dt>
                    <dd className="cifra whitespace-nowrap text-2xl font-bold">{soles(cotizacion?.total)}</dd>
                  </div>
                </dl>
                {cargando && <p role="status" className="mt-4 text-sm text-(--color-gris-fuerte)">Calculando los importes actuales…</p>}
                {cotizacion ? (
                  <Link href="/checkout" className={`mt-6 ${accionPrincipal}`}>Continuar con el pedido</Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="boton-primario mt-6 min-h-12 w-full px-4 py-3 text-sm uppercase tracking-[0.06em]"
                  >
                    Continuar con el pedido
                  </button>
                )}
              </div>
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
