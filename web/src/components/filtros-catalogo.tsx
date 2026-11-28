import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { ETIQUETA_PUBLICO, ETIQUETA_TIPO, type OpcionesDeFiltro } from "@/lib/api";

export type ParametrosCatalogo = Record<string, string | undefined>;

const CLAVES = ["tipo", "marca", "publico", "color", "precioMin", "precioMax"];

const RANGOS = [
  { texto: "Hasta S/ 350", min: undefined, max: "350" },
  { texto: "S/ 350 a S/ 600", min: "350", max: "600" },
  { texto: "Más de S/ 600", min: "600", max: undefined },
];

/** El enlace al catálogo con los filtros actuales más los cambios (sin página). */
export function hrefCon(actuales: ParametrosCatalogo, cambios: ParametrosCatalogo) {
  const siguientes = new URLSearchParams();
  for (const [clave, valor] of Object.entries({ ...actuales, ...cambios })) {
    if (clave !== "pagina" && clave !== "buscar" && valor) siguientes.set(clave, valor);
  }
  const query = siguientes.toString();
  return query ? `/zapatillas?${query}` : "/zapatillas";
}

export function valoresDe(parametros: ParametrosCatalogo, clave: string): string[] {
  return (parametros[clave] ?? "").split(",").filter(Boolean);
}

function alternar(parametros: ParametrosCatalogo, clave: string, valor: string): string | undefined {
  const actuales = valoresDe(parametros, clave);
  const siguientes = actuales.includes(valor)
    ? actuales.filter((v) => v !== valor)
    : [...actuales, valor];
  return siguientes.length > 0 ? siguientes.join(",") : undefined;
}

const capital = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/**
 * Los filtros del catálogo. Viven en la URL: dentro de un grupo suman
 * (Nike o adidas) y entre grupos se cruzan (Nike y running).
 */
export function FiltrosCatalogo({
  opciones,
  parametros,
}: {
  opciones: OpcionesDeFiltro;
  parametros: ParametrosCatalogo;
}) {
  const activos = CLAVES.filter((clave) => parametros[clave]).length;

  /** Un grupo de casillas para un campo (tipo, marca, público o color). */
  const casillas = (clave: string, lista: { valor: string; cantidad: number }[], etiqueta: (v: string) => string) =>
    lista.map((o) => (
      <Casilla
        key={o.valor}
        parametros={parametros}
        elegida={valoresDe(parametros, clave).includes(o.valor)}
        cambios={{ [clave]: alternar(parametros, clave, o.valor) }}
        texto={`${etiqueta(o.valor)} (${o.cantidad})`}
      />
    ));

  const grupos = (
    <div className="border-b border-(--color-linea)">
      <Grupo titulo="Tipo" elegidos={valoresDe(parametros, "tipo").length} abierto>
        {casillas("tipo", opciones.tipos, (v) => ETIQUETA_TIPO[v] ?? capital(v))}
      </Grupo>
      <Grupo titulo="Marca" elegidos={valoresDe(parametros, "marca").length} abierto>
        {casillas("marca", opciones.marcas, (v) => v)}
      </Grupo>
      <Grupo titulo="Público" elegidos={valoresDe(parametros, "publico").length}>
        {casillas("publico", opciones.publicos, (v) => ETIQUETA_PUBLICO[v] ?? capital(v))}
      </Grupo>
      <Grupo titulo="Color" elegidos={valoresDe(parametros, "color").length}>
        {casillas("color", opciones.colores, capital)}
      </Grupo>
      <Grupo titulo="Precio" elegidos={parametros.precioMin || parametros.precioMax ? 1 : 0}>
        {RANGOS.map((r) => (
          <Opcion
            key={r.texto}
            parametros={parametros}
            cambios={{ precioMin: r.min, precioMax: r.max }}
            texto={r.texto}
          />
        ))}
      </Grupo>

      {activos > 0 && (
        <Link
          href={hrefCon({ orden: parametros.orden, q: parametros.q }, {})}
          className="my-3 inline-flex min-h-11 items-center text-[13px] font-normal uppercase tracking-[0.06em] text-(--color-acento) underline underline-offset-4"
        >
          Limpiar filtros
        </Link>
      )}
    </div>
  );

  return (
    <>
      {/* Celular */}
      <details className="group border-y border-(--color-linea) lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-sm font-bold uppercase tracking-[0.08em] [&::-webkit-details-marker]:hidden">
          <span>
            Filtros
            {activos > 0 && <span className="cifra ml-2 text-(--color-acento)">({activos})</span>}
          </span>
          <span aria-hidden className="text-lg transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <div className="pb-6 pt-2">{grupos}</div>
      </details>

      {/* Escritorio */}
      <aside aria-label="Filtros" className="hidden lg:block">
        {grupos}
      </aside>
    </>
  );
}

/**
 * Un grupo de filtros que se despliega. `open` es solo el estado inicial: si el
 * comprador abre o cierra uno, se respeta mientras navega, salvo que elija algo
 * en él (entonces queda abierto, para que vea lo que marcó).
 */
function Grupo({
  titulo,
  elegidos = 0,
  abierto = false,
  children,
}: {
  titulo: string;
  elegidos?: number;
  abierto?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={abierto || elegidos > 0} className="filtro-grupo group/grupo border-t border-(--color-linea)">
      <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 text-base font-bold hover:text-(--color-acento) [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          {titulo}
          {elegidos > 0 && (
            <span className="cifra flex size-5 items-center justify-center rounded-full bg-(--color-acento) text-[11px] font-bold text-white">
              {elegidos}
            </span>
          )}
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 flex-none text-(--color-gris) transition-transform duration-300 group-open/grupo:rotate-180"
        />
      </summary>
      <ul aria-label={titulo} className="flex flex-wrap gap-x-4 pb-4 lg:flex-col">
        {children}
      </ul>
    </details>
  );
}

/** Una opción de filtro. Si ya está elegida, el enlace la quita. */
function Opcion({
  parametros,
  cambios,
  texto,
}: {
  parametros: ParametrosCatalogo;
  cambios: ParametrosCatalogo;
  texto: string;
}) {
  const elegida = Object.entries(cambios).every(([clave, valor]) => (parametros[clave] ?? undefined) === valor);
  const quitar = Object.fromEntries(Object.keys(cambios).map((clave) => [clave, undefined]));

  return (
    <li>
      <Link
        href={hrefCon(parametros, elegida ? quitar : cambios)}
        aria-current={elegida ? "true" : undefined}
        scroll={false}
        className={`flex min-h-10 items-center gap-2.5 text-sm hover:text-(--color-acento) ${
          elegida ? "font-bold" : "text-(--color-gris-fuerte)"
        }`}
      >
        <span
          aria-hidden
          className={`flex size-4 flex-none items-center justify-center border ${
            elegida ? "border-(--color-acento) bg-(--color-acento)" : "border-(--color-linea-fuerte) bg-white"
          }`}
        >
          {elegida && (
            <svg viewBox="0 0 12 12" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2.5 6.2 5 8.5l4.5-5" />
            </svg>
          )}
        </span>
        {texto}
      </Link>
    </li>
  );
}

/** Una casilla de un filtro múltiple: el enlace la pone o la quita (CA-22). */
function Casilla({
  parametros,
  elegida,
  cambios,
  texto,
}: {
  parametros: ParametrosCatalogo;
  elegida: boolean;
  cambios: ParametrosCatalogo;
  texto: string;
}) {
  return (
    <li>
      <Link
        href={hrefCon(parametros, cambios)}
        aria-current={elegida ? "true" : undefined}
        scroll={false}
        className={`flex min-h-10 items-center gap-2.5 text-sm hover:text-(--color-acento) ${
          elegida ? "font-bold" : "text-(--color-gris-fuerte)"
        }`}
      >
        <Marca elegida={elegida} />
        {texto}
      </Link>
    </li>
  );
}

function Marca({ elegida }: { elegida: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-4 flex-none items-center justify-center border ${
        elegida ? "border-(--color-acento) bg-(--color-acento)" : "border-(--color-linea-fuerte) bg-white"
      }`}
    >
      {elegida && (
        <svg viewBox="0 0 12 12" className="size-3 text-white" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M2.5 6.2 5 8.5l4.5-5" />
        </svg>
      )}
    </span>
  );
}
