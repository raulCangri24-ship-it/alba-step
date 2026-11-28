/**
 * Lo que se muestra cuando no hay nada que mostrar.
 *
 * Existe porque la regla del proyecto es que una pantalla sin datos diga qué
 * falta, nunca invente un dato de relleno. Ver CLAUDE.md.
 */
export function EstadoVacio({
  titulo,
  detalle,
  accion,
}: {
  titulo: string;
  detalle?: string;
  accion?: React.ReactNode;
}) {
  return (
    <div className="border border-(--color-linea) bg-(--color-nube) px-6 py-16 text-center sm:px-8">
      <svg width="32" height="32" viewBox="0 0 64 64" fill="currentColor" aria-hidden className="mx-auto mb-5 text-(--color-gris)">
        <path d="M8 36a24 24 0 0 1 48 0h-8a16 16 0 0 0-32 0Z" />
        <path d="M8 44h48l-8 8H8Z" />
      </svg>
      <p className="break-words font-(family-name:--font-display) text-2xl font-semibold">{titulo}</p>
      {detalle && (
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-(--color-gris-fuerte)">
          {detalle}
        </p>
      )}
      {accion && <div className="mt-6">{accion}</div>}
    </div>
  );
}
