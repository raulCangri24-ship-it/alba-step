export default function CargandoFicha() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-12 sm:py-12" aria-busy="true">
      <p role="status" className="sr-only">Cargando zapatilla…</p>
      <div aria-hidden className="esqueleto mb-6 h-4 w-40" />
      <div aria-hidden className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div className="esqueleto aspect-square" />
        <div className="space-y-6">
          <div className="esqueleto h-4 w-1/3" />
          <div className="esqueleto h-20" />
          <div className="esqueleto h-4 w-3/4" />
          <div className="esqueleto h-9 w-32" />
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="esqueleto h-12" />)}
          </div>
          <div className="esqueleto h-12" />
          <div className="esqueleto h-12" />
        </div>
      </div>
    </main>
  );
}
