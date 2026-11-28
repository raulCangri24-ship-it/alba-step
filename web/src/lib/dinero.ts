/**
 * Cómo se escribe la plata: "S/" antes del monto y dos decimales, como en Perú.
 * Las clases que muestran precios llevan además `cifra` (cifras tabulares).
 */
export function soles(monto: number | null | undefined): string {
  if (monto === null || monto === undefined) return "—";
  return `S/ ${monto.toFixed(2)}`;
}
