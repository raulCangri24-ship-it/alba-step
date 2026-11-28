/** La misma huella que una tarjeta real, sin contenido de relleno. */
export function EsqueletoZapatilla() {
  return (
    <div aria-hidden className="min-w-0">
      <div className="esqueleto aspect-square" />
      <div className="space-y-2 pt-3 pb-4">
        <div className="esqueleto h-3 w-1/3" />
        <div className="esqueleto h-8 w-full" />
        <div className="esqueleto h-4 w-1/2" />
      </div>
    </div>
  );
}
