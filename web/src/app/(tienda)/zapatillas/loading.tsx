import { EsqueletoZapatilla } from "@/components/esqueletos-zapatillas";

export default function CargandoCatalogo() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-12 sm:py-12" aria-busy="true">
      <p role="status" className="sr-only">Cargando catálogo…</p>
      <div aria-hidden className="mb-8 space-y-6">
        <div className="esqueleto h-4 w-28" />
        <div className="esqueleto h-12 max-w-3xl" />
        <div className="esqueleto h-10 w-48" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <div aria-hidden className="hidden space-y-6 lg:block">
          {Array.from({ length: 5 }, (_, i) => <div key={i} className="esqueleto h-12" />)}
        </div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <EsqueletoZapatilla key={i} />)}
        </div>
      </div>
    </main>
  );
}
