"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export type OpcionDesplegable = { valor: string; texto: string; detalle?: string };

/**
 * El desplegable de la tienda (CA-20: "no uno genérico").
 *
 * Reemplaza al `<select>` del navegador donde se ve: el orden del catálogo y la
 * región, provincia y distrito del checkout. Con `buscable`, arriba de la
 * lista va un campo para filtrar: 196 provincias no se recorren a dedo.
 *
 * Accesible como un listbox: se abre con Enter, espacio o flecha abajo; se
 * recorre con las flechas, Inicio y Fin; Enter elige; Escape cierra y devuelve
 * el foco al botón. Tocar fuera también cierra.
 */
export function Desplegable({
  valor,
  opciones,
  onCambio,
  vacio = "Elige una opción",
  etiqueta,
  buscable = false,
  deshabilitado = false,
  className = "",
  compacto = false,
}: {
  valor: string;
  opciones: OpcionDesplegable[];
  onCambio: (valor: string) => void;
  /** Lo que dice sin nada elegido. */
  vacio?: string;
  /** Para lectores de pantalla, si no hay un `<label>` visible que lo nombre. */
  etiqueta?: string;
  buscable?: boolean;
  deshabilitado?: boolean;
  className?: string;
  /** Más bajo, para barras de herramientas como el orden del catálogo. */
  compacto?: boolean;
}) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [resaltada, setResaltada] = useState(0);
  const raiz = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const buscador = useRef<HTMLInputElement>(null);

  const elegida = opciones.find((o) => o.valor === valor);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda);
    return q ? opciones.filter((o) => normalizar(o.texto).includes(q)) : opciones;
  }, [opciones, busqueda]);

  // Al abrir, resalta la elegida y pone el foco donde corresponde.
  useEffect(() => {
    if (!abierto) return;
    const i = Math.max(0, opciones.findIndex((o) => o.valor === valor));
    setResaltada(i);
    requestAnimationFrame(() => (buscable ? buscador.current : lista.current)?.focus());
  }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setResaltada(0), [busqueda]);

  // La opción resaltada siempre a la vista.
  useEffect(() => {
    lista.current?.querySelector(`[data-indice="${resaltada}"]`)?.scrollIntoView({ block: "nearest" });
  }, [resaltada]);

  useEffect(() => {
    if (!abierto) return;
    const alTocarFuera = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) cerrar(false);
    };
    document.addEventListener("pointerdown", alTocarFuera);
    return () => document.removeEventListener("pointerdown", alTocarFuera);
  }, [abierto]);

  function cerrar(devolverFoco = true) {
    setAbierto(false);
    setBusqueda("");
    if (devolverFoco) boton.current?.focus();
  }

  function elegir(opcion: OpcionDesplegable | undefined) {
    if (!opcion) return;
    onCambio(opcion.valor);
    cerrar();
  }

  function alTeclear(e: React.KeyboardEvent) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setResaltada((i) => Math.min(i + 1, visibles.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setResaltada((i) => Math.max(i - 1, 0));
        break;
      case "Home":
        e.preventDefault();
        setResaltada(0);
        break;
      case "End":
        e.preventDefault();
        setResaltada(visibles.length - 1);
        break;
      case "Enter":
        e.preventDefault();
        elegir(visibles[resaltada]);
        break;
      case "Escape":
        e.preventDefault();
        cerrar();
        break;
      case "Tab":
        cerrar(false);
        break;
      default:
        // Sin buscador: escribir una letra salta a la primera que empieza así.
        if (!buscable && e.key.length === 1) {
          const i = visibles.findIndex((o) => normalizar(o.texto).startsWith(normalizar(e.key)));
          if (i >= 0) setResaltada(i);
        }
    }
  }

  return (
    <div ref={raiz} className={`relative ${className}`}>
      <button
        ref={boton}
        type="button"
        disabled={deshabilitado}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={`${id}-lista`}
        aria-label={etiqueta ? `${etiqueta}: ${elegida?.texto ?? vacio}` : undefined}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        onKeyDown={(e) => {
          if (!abierto && ["ArrowDown", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            setAbierto(true);
          }
        }}
        className={`flex w-full items-center justify-between gap-3 border bg-white px-3 py-2 text-left text-base disabled:cursor-not-allowed disabled:bg-(--color-nube) disabled:text-(--color-gris) ${
          compacto ? "min-h-11 sm:text-sm" : "min-h-12"
        } ${abierto ? "border-(--color-acento)" : "border-(--color-linea-fuerte) hover:border-(--color-tinta)"}`}
      >
        <span className={`min-w-0 break-words ${elegida ? "" : "text-(--color-gris)"}`}>{elegida?.texto ?? vacio}</span>
        <ChevronDown
          aria-hidden
          className={`size-4 flex-none transition-transform duration-300 ${abierto ? "rotate-180 text-(--color-acento)" : ""}`}
        />
      </button>

      {abierto && (
        <div
          className="animate-in fade-in slide-in-from-top-1 absolute inset-x-0 top-full z-40 mt-1 min-w-56 origin-top border border-(--color-tinta) bg-white duration-200"
          onKeyDown={alTeclear}
        >
          {buscable && (
            <label className="flex items-center gap-2 border-b border-(--color-linea) px-3">
              <Search className="size-4 flex-none text-(--color-gris)" aria-hidden />
              <input
                ref={buscador}
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar"
                aria-label="Buscar en la lista"
                aria-controls={`${id}-lista`}
                aria-activedescendant={visibles[resaltada] ? `${id}-${resaltada}` : undefined}
                className="h-11 w-full bg-transparent text-base outline-none"
              />
            </label>
          )}
          <ul
            ref={lista}
            id={`${id}-lista`}
            role="listbox"
            tabIndex={-1}
            aria-label={etiqueta}
            aria-activedescendant={visibles[resaltada] ? `${id}-${resaltada}` : undefined}
            className="max-h-72 overflow-y-auto overscroll-contain py-1 outline-none"
          >
            {visibles.length === 0 ? (
              <li className="px-3 py-3 text-sm text-(--color-gris)">Sin resultados</li>
            ) : (
              visibles.map((opcion, i) => {
                const esLaElegida = opcion.valor === valor;
                return (
                  <li
                    key={opcion.valor}
                    id={`${id}-${i}`}
                    data-indice={i}
                    role="option"
                    aria-selected={esLaElegida}
                    onPointerMove={() => setResaltada(i)}
                    onClick={() => elegir(opcion)}
                    className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 text-sm ${
                      i === resaltada ? "bg-(--color-nube)" : ""
                    } ${esLaElegida ? "font-bold text-(--color-acento)" : ""}`}
                  >
                    <span>
                      {opcion.texto}
                      {opcion.detalle && (
                        <span className="block text-xs font-normal text-(--color-gris)">{opcion.detalle}</span>
                      )}
                    </span>
                    {esLaElegida && <Check className="size-4 flex-none" aria-hidden />}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Sin tildes ni mayúsculas: "ancash" encuentra "Áncash". */
function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
