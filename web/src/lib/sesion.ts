"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";

/**
 * Lo que la tienda recuerda de este visitante, sin login.
 *
 * - vistos: zapatillas que abrió o añadió al carrito (lo más reciente al final).
 *   Con esto se arma "Recomendados para ti" desde el primer clic.
 * - usuarioDemo: un cliente real del dataset elegido en el selector de demo,
 *   para mostrar cómo recomienda el modelo a alguien con historial de compras.
 */
type EstadoSesion = {
  id: string;
  vistos: number[];
  usuarioDemo: string | null;
  registrar: (zapatillaId: number, tipo: "vista" | "carrito" | "pedido") => void;
  elegirUsuarioDemo: (id: string | null) => void;
  olvidar: () => void;
};

const MAXIMO_VISTOS = 20;

function nuevoId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const useSesion = create<EstadoSesion>()(
  persist(
    (set, get) => ({
      id: nuevoId(),
      vistos: [],
      usuarioDemo: null,
      registrar: (zapatillaId, tipo) => {
        set((e) => ({
          vistos: [...e.vistos.filter((v) => v !== zapatillaId), zapatillaId].slice(-MAXIMO_VISTOS),
        }));
        // También queda en la base (tabla interaccion); si falla, no molesta al usuario.
        api.registrar(get().id, zapatillaId, tipo).catch(() => {});
      },
      elegirUsuarioDemo: (usuarioDemo) => set({ usuarioDemo }),
      olvidar: () => set({ id: nuevoId(), vistos: [], usuarioDemo: null }),
    }),
    { name: "alba-sesion" },
  ),
);
