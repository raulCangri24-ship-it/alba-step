import type { Metadata } from "next";
import Link from "next/link";
import { X } from "lucide-react";
import { api, ETIQUETA_PUBLICO, ETIQUETA_TIPO } from "@/lib/api";
import { TarjetaZapatilla } from "@/components/tarjeta-zapatilla";
import { FiltrosCatalogo, hrefCon, valoresDe } from "@/components/filtros-catalogo";
import { OrdenCatalogo } from "@/components/orden-catalogo";
import { EstadoVacio } from "@/components/estado-vacio";
import { EntradaBusquedaCatalogo } from "@/components/entrada-busqueda-catalogo";

const DESCRIPCION =
  "Catálogo de zapatillas Nike, adidas, New Balance, ASICS y más, con recomendaciones según tu estilo.";

/** El texto buscado, limpio; `undefined` si no hay o es demasiado corto. */
function busquedaDe(q: string | undefined): string | undefined {
  const limpio = q?.trim().replace(/\s+/g, " ").slice(0, 80);
  return limpio && limpio.length >= 2 ? limpio : undefined;
}

/**
 * Una búsqueda no es una página que Google deba indexar: el título dice qué se
 * buscó y `noindex` evita miles de resultados sueltos en el buscador.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}): Promise<Metadata> {
  const q = busquedaDe((await searchParams).q);
  if (!q) return { title: "Zapatillas · Alba Step", description: DESCRIPCION };
  return {
    title: `Resultados para «${q}» · Alba Step`,
    description: DESCRIPCION,
    robots: { index: false, follow: true },
  };
}

type Parametros = {
  q?: string;
  buscar?: string;
  marca?: string;
  tipo?: string;
  publico?: string;
  color?: string;
  precioMin?: string;
  precioMax?: string;
  orden?: string;
  pagina?: string;
};

/**
 * El catálogo.
 *
 * Los filtros viven en la URL, así que esta página se renderiza en el servidor
 * y un enlace filtrado se puede compartir tal cual.
 */
export default async function Catalogo({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}) {
  const parametros = { ...(await searchParams) };
  const pagina = Number(parametros.pagina ?? 0);
  const busqueda = busquedaDe(parametros.q);
  // Una búsqueda demasiado corta no se manda ni se conserva en los enlaces.
  if (!busqueda) parametros.q = undefined;
  else parametros.q = busqueda;

  let datos;
  let opciones;
  try {
    [datos, opciones] = await Promise.all([
      api.catalogo({
        q: busqueda,
        marca: parametros.marca,
        tipo: parametros.tipo,
        publico: parametros.publico,
        color: parametros.color,
        precioMin: parametros.precioMin,
        precioMax: parametros.precioMax,
        orden: parametros.orden,
        pagina,
        tamano: 24,
      }),
      api.filtros(),
    ]);
  } catch {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-16 sm:px-12">
        <EstadoVacio
          titulo="No pudimos cargar el catálogo"
          detalle="La tienda no logró comunicarse con la API. Vuelve a intentarlo en un momento."
        />
      </main>
    );
  }

  // El título dice qué se está mirando: la búsqueda, el tipo, el público o la marca.
  const unico = (clave: keyof Parametros) => {
    const v = parametros[clave];
    return v && !v.includes(",") ? v : undefined;
  };
  const titulo = busqueda
    ? `Resultados para «${busqueda}»`
    : unico("tipo")
      ? (ETIQUETA_TIPO[unico("tipo")!] ?? "Catálogo")
      : unico("publico")
        ? `Zapatillas para ${ETIQUETA_PUBLICO[unico("publico")!]?.toLowerCase() ?? ""}`
        : (unico("marca") ?? (parametros.orden === "valorados" ? "Mejor valoradas" : "Catálogo"));

  const aPagina = (numero: number) => {
    const base = hrefCon(parametros, {});
    return `${base}${base.includes("?") ? "&" : "?"}pagina=${numero}`;
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-8 pt-8 sm:px-12 sm:pt-12">
      <nav aria-label="Ruta" className="mb-4 text-xs text-(--color-gris)">
        <Link href="/" className="hover:text-(--color-acento)">Inicio</Link>
        <span aria-hidden className="mx-2">·</span>
        {busqueda ? (
          <>
            <Link href="/zapatillas" className="hover:text-(--color-acento)">Catálogo</Link>
            <span aria-hidden className="mx-2">·</span>
            <span>Búsqueda</span>
          </>
        ) : titulo === "Catálogo" ? (
          <span>Catálogo</span>
        ) : (
          <>
            <Link href="/zapatillas" className="hover:text-(--color-acento)">Catálogo</Link>
            <span aria-hidden className="mx-2">·</span>
            <span>{titulo}</span>
          </>
        )}
      </nav>

      {/* Buscador: un formulario GET simple, la búsqueda queda en la URL. */}
      <form action="/zapatillas" className="mb-8 flex max-w-3xl border-b border-(--color-tinta)">
        <EntradaBusquedaCatalogo busqueda={busqueda} enfocar={Boolean(parametros.buscar)} />
        <button type="submit" className="px-3 text-xs font-bold uppercase tracking-[0.08em]">
          Buscar
        </button>
      </form>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
        <div className="min-w-0 max-w-full">
          <h1 className="break-words font-(family-name:--font-display) text-[40px] font-semibold leading-[1.1]">
            {titulo}
          </h1>
          <p className="mt-1 text-xs text-(--color-gris)">
            <span className="cifra">{datos.totalElements}</span>{" "}
            {busqueda
              ? datos.totalElements === 1
                ? "resultado"
                : "resultados"
              : datos.totalElements === 1
                ? "zapatilla"
                : "zapatillas"}
          </p>
          {busqueda && (
            // La búsqueda activa, como etiqueta que se quita sin tocar los
            // demás filtros.
            <Link
              href={hrefCon(parametros, { q: undefined })}
              aria-label={`Quitar la búsqueda «${busqueda}»`}
              className="mt-3 inline-flex min-h-9 max-w-full items-center gap-2 border border-(--color-tinta) pl-3 pr-2.5 text-[13px] font-bold hover:bg-(--color-nube)"
            >
              <span className="break-words">«{busqueda}»</span>
              <X className="size-3.5 flex-none" aria-hidden />
            </Link>
          )}
        </div>
        <OrdenCatalogo />
      </div>

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <FiltrosCatalogo opciones={opciones} parametros={parametros} />

        <div>
          {datos.content.length === 0 ? (
            <EstadoVacio
              titulo={busqueda ? `No encontramos «${busqueda}»` : "No hay zapatillas con esos filtros"}
              detalle={
                busqueda
                  ? "Prueba con otra marca o con menos palabras, o quita algún filtro."
                  : "Prueba quitando alguno de los filtros."
              }
              accion={
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/zapatillas"
                    className="inline-flex h-12 items-center boton-secundario border border-(--color-tinta) px-6 text-sm font-bold uppercase tracking-[0.06em] hover:bg-(--color-nube)"
                  >
                    Ver todo el catálogo
                  </Link>
                </div>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-3 xl:grid-cols-4">
                {datos.content.map((zapatilla, i) => (
                  <TarjetaZapatilla key={zapatilla.id} zapatilla={zapatilla} prioridad={i < 4} />
                ))}
              </div>

              {datos.totalPages > 1 && (
                <nav
                  aria-label="Páginas"
                  className="mt-12 flex items-center justify-between border-t border-(--color-linea) pt-6 text-sm"
                >
                  {pagina > 0 ? (
                    <Link
                      href={aPagina(pagina - 1)}
                      className="flex min-h-11 items-center uppercase tracking-[0.06em] hover:text-(--color-acento)"
                    >
                      ← Anterior
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span className="cifra text-(--color-gris)">
                    Página {pagina + 1} de {datos.totalPages}
                  </span>
                  {pagina + 1 < datos.totalPages ? (
                    <Link
                      href={aPagina(pagina + 1)}
                      className="flex min-h-11 items-center uppercase tracking-[0.06em] hover:text-(--color-acento)"
                    >
                      Siguiente →
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
