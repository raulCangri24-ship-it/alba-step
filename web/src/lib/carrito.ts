"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ItemCarrito } from "@/lib/api";

/**
 * El carrito vive en el navegador (localStorage). Solo guarda qué zapatilla,
 * qué talla y cuántas: el precio lo calcula la API al cotizar.
 */
export type LineaCarrito = { clave: string; item: ItemCarrito };

type EstadoCarrito = {
  lineas: LineaCarrito[];
  agregar: (item: ItemCarrito) => void;
  cambiarCantidad: (clave: string, cantidad: number) => void;
  quitar: (clave: string) => void;
  vaciar: () => void;
};

/** La misma zapatilla en la misma talla es la misma línea. */
export function claveDe(item: ItemCarrito): string {
  return `${item.zapatillaId}:${item.talla}`;
}

export const useCarrito = create<EstadoCarrito>()(
  persist(
    (set) => ({
      lineas: [],
      agregar: (item) =>
        set((estado) => {
          const clave = claveDe(item);
          const existente = estado.lineas.find((l) => l.clave === clave);
          if (!existente) return { lineas: [...estado.lineas, { clave, item }] };
          return {
            lineas: estado.lineas.map((l) =>
              l.clave === clave
                ? { ...l, item: { ...l.item, cantidad: l.item.cantidad + item.cantidad } }
                : l,
            ),
          };
        }),
      // Bajar a cero quita la línea.
      cambiarCantidad: (clave, cantidad) =>
        set((estado) => ({
          lineas:
            cantidad < 1
              ? estado.lineas.filter((l) => l.clave !== clave)
              : estado.lineas.map((l) =>
                  l.clave === clave ? { ...l, item: { ...l.item, cantidad } } : l,
                ),
        })),
      quitar: (clave) =>
        set((estado) => ({ lineas: estado.lineas.filter((l) => l.clave !== clave) })),
      vaciar: () => set({ lineas: [] }),
    }),
    { name: "alba-carrito" },
  ),
);

/** Cuántas unidades hay en total, para el contador de la cabecera. */
export function unidadesEn(lineas: LineaCarrito[]): number {
  return lineas.reduce((suma, l) => suma + l.item.cantidad, 0);
}
