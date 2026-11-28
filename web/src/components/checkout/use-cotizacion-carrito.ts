"use client";

import { useEffect, useState } from "react";
import { api, ErrorApi, type Cotizacion } from "@/lib/api";
import { useCarrito, type LineaCarrito } from "@/lib/carrito";

type Resultado = {
  lineas: LineaCarrito[];
  intento: number;
  cotizacion: Cotizacion | null;
  error: string | null;
};

/** Solo expone importes si corresponden a las líneas actuales del carrito. */
export function useCotizacionCarrito() {
  const lineas = useCarrito((estado) => estado.lineas);
  const [montado, setMontado] = useState(false);
  const [intento, setIntento] = useState(0);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  useEffect(() => setMontado(true), []);

  useEffect(() => {
    if (!montado || lineas.length === 0) return;

    let vigente = true;
    api.cotizar(lineas.map((linea) => linea.item))
      .then((cotizacion) => {
        if (!vigente) return;
        // La API puede omitir una zapatilla retirada: no enviar un pedido parcial.
        const completa = cotizacion.lineas.length === lineas.length && lineas.every(
          ({ item }) => cotizacion.lineas.some(
            (linea) => linea.id === item.zapatillaId &&
              linea.talla === item.talla && linea.cantidad === item.cantidad,
          ),
        );
        setResultado({
          lineas,
          intento,
          cotizacion,
          error: completa ? null : "Hay zapatillas que ya no están disponibles. Revisa tu carrito y quítalas para continuar.",
        });
      })
      .catch((error: unknown) => {
        if (!vigente) return;
        setResultado({
          lineas,
          intento,
          cotizacion: null,
          error: error instanceof ErrorApi
            ? error.mensaje
            : "No pudimos calcular tu pedido. Vuelve a intentarlo.",
        });
      });

    return () => { vigente = false; };
  }, [lineas, montado, intento]);

  // Esta comparación también invalida el total antes de que se ejecute el efecto.
  const actual = montado && lineas.length > 0 &&
    resultado?.lineas === lineas && resultado.intento === intento;

  return {
    lineas,
    montado,
    cotizacion: actual && !resultado.error ? resultado.cotizacion : null,
    // Las fotos y nombres anteriores sirven de referencia; sus precios no se usan.
    detalles: resultado?.cotizacion?.lineas ?? [],
    error: actual ? resultado.error : null,
    cargando: montado && lineas.length > 0 && !actual,
    reintentar: () => setIntento((valor) => valor + 1),
  };
}
