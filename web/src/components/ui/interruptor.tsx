"use client";

/**
 * El interruptor del panel (CA-20): encender o apagar algo de un toque, con la
 * perilla que se desliza y el riel que se pinta. Es un `role="switch"`, así que
 * el lector de pantalla dice "activado" o "desactivado".
 */
export function Interruptor({
  encendido,
  onCambio,
  etiqueta,
  deshabilitado = false,
  tono = "morado",
}: {
  encendido: boolean;
  onCambio: (encendido: boolean) => void;
  /** Para el lector de pantalla, si no hay un texto visible que lo nombre. */
  etiqueta?: string;
  deshabilitado?: boolean;
  tono?: "morado" | "exito";
}) {
  const riel = tono === "exito" ? "bg-(--color-exito)" : "bg-(--color-acento)";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={encendido}
      aria-label={etiqueta}
      disabled={deshabilitado}
      onClick={() => onCambio(!encendido)}
      className={`group relative inline-flex h-7 w-12 flex-none items-center rounded-full transition-colors duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-acento) disabled:cursor-not-allowed disabled:opacity-40 ${
        encendido ? riel : "bg-(--color-linea-fuerte)"
      }`}
    >
      <span
        aria-hidden
        className={`absolute left-1 size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(13,13,13,.3)] transition-[transform,width] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:w-6 ${
          encendido ? "translate-x-5 group-active:translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}
