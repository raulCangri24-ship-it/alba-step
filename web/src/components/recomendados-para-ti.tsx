"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { api, type ResumenZapatilla, type UsuarioDemo } from "@/lib/api";
import { useSesion } from "@/lib/sesion";
import { motivoDe } from "@/components/fila-de-zapatillas";
import { TarjetaZapatilla } from "@/components/tarjeta-zapatilla";
import { EsqueletoZapatilla } from "@/components/esqueletos-zapatillas";

/**
 * "Recomendados para ti".
 *
 * Quien recién entra no tiene historial: no se muestra nada aquí y la portada
 * enseña lo más vendido. En cuanto abre una zapatilla, la sesión la recuerda y
 * el modelo híbrido arma la lista a partir de lo que vio. El selector de abajo
 * permite ver la tienda como un cliente real del dataset (con compras), para
 * mostrar también el componente colaborativo en la sustentación.
 */
export function RecomendadosParaTi({ children }: { children?: ReactNode }) {
  const vistos = useSesion((e) => e.vistos);
  const usuarioDemo = useSesion((e) => e.usuarioDemo);
  const elegirUsuarioDemo = useSesion((e) => e.elegirUsuarioDemo);
  const olvidar = useSesion((e) => e.olvidar);

  const [montado, setMontado] = useState(false);
  const [recs, setRecs] = useState<ResumenZapatilla[]>([]);
  const [cargando, setCargando] = useState(false);
  const [usuarios, setUsuarios] = useState<UsuarioDemo[]>([]);

  useEffect(() => setMontado(true), []);
  useEffect(() => {
    api.usuariosDemo().then(setUsuarios).catch(() => {});
  }, []);

  const hayHistorial = vistos.length > 0 || usuarioDemo !== null;
  const clave = `${usuarioDemo}|${vistos.join(",")}`;

  useEffect(() => {
    if (!hayHistorial) {
      setRecs([]);
      setCargando(false);
      return;
    }
    let vigente = true;
    setCargando(true);
    api
      .paraTi({ usuarioId: usuarioDemo, vistos, k: 5 })
      .then((r) => vigente && setRecs(r.zapatillas))
      .catch(() => vigente && setRecs([]))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
    // `clave` resume vistos y usuario: evita volver a pedir si no cambiaron.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  if (!montado) return children;

  const demo = usuarios.find((u) => u.id === usuarioDemo);
  const base = demo
    ? `Según el historial de ${demo.alias} (${demo.compras} compras: ${demo.marcas})${
        vistos.length ? ` y las ${vistos.length} zapatillas que viste` : ""
      }.`
    : vistos.length === 1
      ? "Según la zapatilla que viste."
      : `Según las ${vistos.length} zapatillas que viste.`;

  return (
    <div>
      {hayHistorial && (
        <SeleccionPersonalizada zapatillas={recs} bajada={base} cargando={cargando} />
      )}

      {children}

      {/* Barra de demostración: discreta, para la sustentación. */}
      <div className="mt-6 flex flex-wrap items-center gap-3 border border-(--color-linea) bg-(--color-nube) px-4 py-3 text-xs text-(--color-gris-fuerte)">
        <span className="font-normal uppercase tracking-[0.08em]">Modo demostración</span>
        <label className="flex min-w-0 flex-wrap items-center gap-2">
          Ver la tienda como
          <select
            value={usuarioDemo ?? ""}
            onChange={(e) => elegirUsuarioDemo(e.target.value || null)}
            className="min-h-9 max-w-full border border-(--color-linea-fuerte) bg-white px-2 text-xs"
          >
            <option value="">Visitante nuevo</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.alias} · {u.compras} compras
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={olvidar}
          className="h-9 border border-(--color-tinta) px-3 font-bold uppercase tracking-[0.06em] hover:bg-(--color-nube)"
        >
          Reiniciar sesión
        </button>
        <span className="text-(--color-gris)">
          {hayHistorial
            ? `${vistos.length} ${vistos.length === 1 ? "zapatilla vista" : "zapatillas vistas"} en esta sesión`
            : "Sin historial: se muestra lo más vendido"}
        </span>
      </div>
    </div>
  );
}

/** Los datos recibidos y los visibles se separan solo para coreografiar el relevo. */
function SeleccionPersonalizada({ zapatillas, bajada, cargando }: {
  zapatillas: ResumenZapatilla[];
  bajada: string;
  cargando: boolean;
}) {
  const rejilla = useRef<HTMLDivElement>(null);
  const leyenda = useRef<HTMLDivElement>(null);
  const [seleccion, setSeleccion] = useState({ zapatillas: [] as ResumenZapatilla[], bajada, anteriorBajada: "" });

  useLayoutEffect(() => {
    if (cargando || !rejilla.current) return;
    const cambiar = () => setSeleccion((anterior) => ({ zapatillas, bajada, anteriorBajada: anterior.bajada }));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cambiar();
      return;
    }
    const contexto = gsap.context(() => {
      const tarjetas = rejilla.current?.children;
      gsap.to(tarjetas ? Array.from(tarjetas) : [], { opacity: 0, duration: 0.12, ease: "expo.out", onComplete: cambiar });
    }, rejilla);
    return () => contexto.revert();
    // La bajada se captura con el resultado: no cambia mientras llega la API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zapatillas, cargando]);

  useLayoutEffect(() => {
    if (!seleccion.zapatillas.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const contexto = gsap.context(() => {
      gsap.fromTo(Array.from(rejilla.current?.children ?? []),
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.32, ease: "expo.out", stagger: 0.04, clearProps: "transform,opacity" });
      const actual = leyenda.current?.querySelector("[data-bajada-actual]");
      if (actual) gsap.fromTo(actual, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "expo.out" });
      const anterior = leyenda.current?.querySelector("[data-bajada-anterior]");
      if (anterior) gsap.fromTo(anterior, { opacity: 1 }, { opacity: 0, duration: 0.2, ease: "expo.out" });
    }, rejilla);
    return () => contexto.revert();
  }, [seleccion]);

  if (!cargando && !zapatillas.length && !seleccion.zapatillas.length) return null;
  const esqueleto = !seleccion.zapatillas.length;

  return (
    <section className="pt-12 md:pt-16" aria-busy={cargando} aria-label="Recomendados para ti">
      <div className="mb-8">
        <h2 className="font-(family-name:--font-display) text-[clamp(28px,2.6vw,38px)] font-semibold leading-none">Recomendados para ti</h2>
        <div ref={leyenda} className="mt-3 grid max-w-xl text-sm text-(--color-gris-fuerte)">
          {seleccion.anteriorBajada && seleccion.anteriorBajada !== seleccion.bajada && (
            <p data-bajada-anterior aria-hidden className="col-start-1 row-start-1" style={{ opacity: 0 }}>{seleccion.anteriorBajada}</p>
          )}
          <p data-bajada-actual className="col-start-1 row-start-1">{seleccion.bajada}</p>
        </div>
      </div>
      {esqueleto && <span role="status" className="sr-only">Cargando recomendaciones…</span>}
      <div ref={rejilla} className="grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-3 lg:grid-cols-5">
        {esqueleto
          ? Array.from({ length: 5 }, (_, i) => <EsqueletoZapatilla key={i} />)
          : seleccion.zapatillas.map((z) => <TarjetaZapatilla key={z.id} zapatilla={z} motivo={motivoDe(z)} revela={false} />)}
      </div>
    </section>
  );
}
