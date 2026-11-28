"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { useRouter } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { ETIQUETA_PUBLICO, ETIQUETA_TIPO, type FichaZapatilla } from "@/lib/api";
import { soles } from "@/lib/dinero";
import { useCarrito } from "@/lib/carrito";
import { useSesion } from "@/lib/sesion";
import { FotoZapatilla } from "@/components/foto-zapatilla";
import { anunciarAgregado } from "@/lib/anuncio-carrito";

/**
 * La ficha de una zapatilla: foto, talla y botones de compra.
 *
 * Al abrirla se registra la vista en la sesión: con eso cambia "Recomendados
 * para ti" en la portada. Al agregar no se guarda precio, solo id, talla y
 * cantidad; el precio lo decide la API.
 */
export function FichaZapatillaCliente({ zapatilla }: { zapatilla: FichaZapatilla }) {
  const router = useRouter();
  const agregar = useCarrito((e) => e.agregar);
  const registrar = useSesion((e) => e.registrar);
  const [talla, setTalla] = useState<string | null>(null);
  const [agregado, setAgregado] = useState(false);
  const [avisoTalla, setAvisoTalla] = useState(false);
  const foto = useRef<HTMLDivElement>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const tallas = useRef<HTMLFieldSetElement>(null);
  const leyenda = useRef<HTMLSpanElement>(null);
  const compra = useRef<HTMLButtonElement>(null);
  const contexto = useRef<gsap.Context | null>(null);
  const relojAgregado = useRef<number | undefined>(undefined);
  const relojTalla = useRef<number | undefined>(undefined);
  const [errorTalla, setErrorTalla] = useState(false);
  const [barraVisible, setBarraVisible] = useState(false);
  const ultimoAgregado = useRef(false);

  useEffect(() => {
    const boton = compra.current;
    if (!boton) return;
    const observador = new IntersectionObserver(([entrada]) => setBarraVisible(!entrada.isIntersecting));
    observador.observe(boton);
    return () => observador.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cajaFoto = foto.current;
    const imagen = cajaFoto?.querySelector("img");
    let alEntrar: ((evento: PointerEvent) => void) | undefined;
    let alMover: ((evento: PointerEvent) => void) | undefined;
    let alSalir: (() => void) | undefined;
    const animacion = gsap.context(() => {
      const entrada = gsap.timeline({ defaults: { ease: "expo.out" } })
        .fromTo(foto.current, { clipPath: "inset(6%)" }, { clipPath: "inset(0%)", duration: 0.55 }, 0)
        .from("[data-ficha-dato]", { opacity: 0, y: 12, duration: 0.4, stagger: 0.04 }, 0.1);
      if (imagen) entrada.fromTo(imagen, { scale: 1.04 }, { scale: 1, duration: 0.55 }, 0);
      if (!cajaFoto || !imagen || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      gsap.set(imagen, { transformOrigin: "50% 50%" });
      const escala = gsap.quickTo(imagen, "scale", { duration: 0.25, ease: "power3.out" });
      const origen = gsap.quickSetter(imagen, "transformOrigin");
      alMover = (evento) => {
        const caja = cajaFoto.getBoundingClientRect();
        const x = Math.max(0, Math.min(100, ((evento.clientX - caja.left) / caja.width) * 100));
        const y = Math.max(0, Math.min(100, ((evento.clientY - caja.top) / caja.height) * 100));
        origen(`${x}% ${y}%`);
      };
      alEntrar = (evento) => { entrada.progress(1); alMover?.(evento); escala(1.6); };
      alSalir = () => { escala(1); };
      cajaFoto.addEventListener("pointerenter", alEntrar);
      cajaFoto.addEventListener("pointermove", alMover);
      cajaFoto.addEventListener("pointerleave", alSalir);
    }, raiz);
    return () => {
      if (alEntrar) cajaFoto?.removeEventListener("pointerenter", alEntrar);
      if (alMover) cajaFoto?.removeEventListener("pointermove", alMover);
      if (alSalir) cajaFoto?.removeEventListener("pointerleave", alSalir);
      animacion.revert();
    };
  }, [zapatilla.id]);

  useLayoutEffect(() => {
    contexto.current = gsap.context(() => {}, raiz);
    return () => {
      contexto.current?.revert();
      contexto.current = null;
      window.clearTimeout(relojAgregado.current);
      window.clearTimeout(relojTalla.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (!talla) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animacion = gsap.context(() => {
      gsap.fromTo(leyenda.current, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: "expo.out" });
    }, raiz);
    return () => animacion.revert();
  }, [talla]);

  useLayoutEffect(() => {
    if (ultimoAgregado.current === agregado) return;
    ultimoAgregado.current = agregado;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animacion = gsap.context(() => {
      const normal = gsap.utils.toArray<HTMLElement>("[data-agregar-normal]", raiz.current);
      const listo = gsap.utils.toArray<HTMLElement>("[data-agregar-listo]", raiz.current);
      gsap.fromTo(normal, { opacity: agregado ? 1 : 0, y: agregado ? 0 : -8 }, { opacity: agregado ? 0 : 1, y: agregado ? -8 : 0, duration: 0.18, ease: "expo.out", overwrite: true });
      gsap.fromTo(listo, { opacity: agregado ? 0 : 1, y: agregado ? 8 : 0 }, { opacity: agregado ? 1 : 0, y: agregado ? 0 : 8, duration: 0.18, ease: "expo.out", overwrite: true });
    }, raiz);
    return () => animacion.revert();
  }, [agregado]);

  function avisarTalla() {
    setErrorTalla(true);
    window.clearTimeout(relojTalla.current);
    relojTalla.current = window.setTimeout(() => setErrorTalla(false), 1200);
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (window.matchMedia("(max-width: 1023px)").matches) {
      tallas.current?.scrollIntoView({ block: "center", behavior: quieto ? "auto" : "smooth" });
    }
    if (quieto) return;
    contexto.current?.add(() => {
      gsap.timeline({ defaults: { ease: "expo.out", overwrite: "auto" } })
        .to(tallas.current, { x: -6, duration: 0.075 })
        .to(tallas.current, { x: 6, duration: 0.075 })
        .to(tallas.current, { x: -3, duration: 0.075 })
        .to(tallas.current, { x: 0, duration: 0.075 });
    });
  }

  useEffect(() => {
    registrar(zapatilla.id, "vista");
  }, [zapatilla.id, registrar]);

  function meterAlCarrito(): boolean {
    if (!talla) {
      setAvisoTalla(true);
      avisarTalla();
      return false;
    }
    agregar({ zapatillaId: zapatilla.id, talla, cantidad: 1 });
    registrar(zapatilla.id, "carrito");
    return true;
  }

  const anio = zapatilla.fechaLanzamiento?.slice(0, 4);

  return (
    <div ref={raiz} className="grid gap-8 pb-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:pb-0">
      <div ref={foto} className="self-start overflow-hidden">
        <FotoZapatilla url={zapatilla.imagen} nombre={zapatilla.nombre} prioridad />
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <div>
          <p data-ficha-dato className="mb-2 text-base font-normal uppercase tracking-[0.08em] text-(--color-gris-fuerte)">
            {zapatilla.marca}
          </p>
          <h1 data-ficha-dato className="break-words font-(family-name:--font-display) text-[clamp(30px,3vw,40px)] font-semibold leading-[1.1]">
            {zapatilla.nombre}
          </h1>
          <p data-ficha-dato className="mt-2 text-sm text-(--color-gris)">
            {ETIQUETA_TIPO[zapatilla.tipo] ?? zapatilla.tipo} · {ETIQUETA_PUBLICO[zapatilla.publico]}
            {zapatilla.calificacion != null && (
              <>
                {" "}· <span className="cifra">{zapatilla.calificacion.toFixed(1)}</span> de 5 (
                {zapatilla.nResenas} {zapatilla.nResenas === 1 ? "reseña" : "reseñas"})
              </>
            )}
          </p>
        </div>

        <div data-ficha-dato>
          <p className="cifra text-[32px] font-bold leading-none tracking-tight">{soles(zapatilla.precio)}</p>
          {/* En zapatillas el precio retail es el mismo en todas las tallas (el dataset trae uno solo). */}
          <p className="mt-2 text-xs text-(--color-gris)">Mismo precio en todas las tallas</p>
        </div>

        <fieldset data-ficha-dato ref={tallas} className="tallas-zapatilla scroll-mt-28" data-error={errorTalla || undefined}>
          <legend className="pb-3 text-xs font-normal uppercase tracking-[0.08em]">Elige tu talla (EU)<span ref={leyenda}>{talla ? ` · ${talla}` : ""}</span></legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {zapatilla.tallas.map((t) => (
              <button
                key={t}
                type="button"
                onClick={(evento) => {
                  setTalla(t);
                  setAvisoTalla(false);
                  setErrorTalla(false);
                  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
                  const boton = evento.currentTarget;
                  contexto.current?.add(() => {
                    gsap.fromTo(boton, { scale: 0.96 }, { scale: 1, duration: 0.16, ease: "expo.out", overwrite: true });
                  });
                }}
                aria-pressed={talla === t}
                className={`cifra h-12 border text-sm font-bold ${
                  talla === t
                    ? "border-(--color-tinta) bg-(--color-tinta) text-white"
                    : "border-(--color-linea-fuerte) hover:border-(--color-tinta)"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          {avisoTalla && (
            <p role="status" className="mt-3 text-sm text-(--color-peligro)">
              Elige una talla para continuar.
            </p>
          )}
        </fieldset>

        <div data-ficha-dato className="flex flex-col gap-3">
          <button
            ref={compra}
            type="button"
            onClick={(evento) => {
              if (!meterAlCarrito()) return;
              setAgregado(true);
              anunciarAgregado({
                origen: (foto.current ?? evento.currentTarget).getBoundingClientRect(),
                imagen: zapatilla.imagen,
                titulo: zapatilla.nombre,
                detalle: `${zapatilla.marca}, talla ${talla}`,
              });
              window.clearTimeout(relojAgregado.current);
              relojAgregado.current = window.setTimeout(() => setAgregado(false), 1800);
            }}
            data-agregado={agregado || undefined}
            className="boton-primario relative grid min-h-12 w-full place-items-center px-4 py-3 text-sm uppercase tracking-[0.06em]"
            aria-label={agregado ? "Agregado" : "Agregar al carrito"}
          >
              <span data-agregar-listo aria-hidden className="col-start-1 row-start-1 flex items-center gap-2" style={{ opacity: agregado ? 1 : 0 }}>
                <Check className="size-4" aria-hidden /> Agregado
              </span>
              <span data-agregar-normal aria-hidden className="col-start-1 row-start-1" style={{ opacity: agregado ? 0 : 1 }}>
                Agregar al carrito <span data-flecha aria-hidden>→</span>
              </span>
          </button>
          <button
            type="button"
            onClick={() => meterAlCarrito() && router.push("/checkout")}
            className="flex h-12 w-full items-center justify-center gap-3 boton-secundario border border-(--color-tinta) bg-(--color-tinta) text-sm font-bold uppercase tracking-[0.06em] text-white hover:bg-(--color-gris-fuerte)"
          >
            Comprar ahora
          </button>
        </div>

        <div className="border-b border-(--color-linea)">
          <Seccion titulo="Descripción" abierta>
            <p>{zapatilla.descripcionEs}</p>
            {zapatilla.descripcion && zapatilla.descripcion !== zapatilla.nombre && (
              <details className="mt-4">
                <summary className="cursor-pointer py-2 text-(--color-gris-fuerte) underline underline-offset-4">Descripción original (inglés)</summary>
                <p className="mt-2 text-(--color-gris)" lang="en">{zapatilla.descripcion}</p>
              </details>
            )}
          </Seccion>
          <Seccion titulo="Detalles">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2">
              {[
                ["Modelo", zapatilla.modelo],
                ["Colorway", zapatilla.colorway],
                ["Color", zapatilla.color],
                ["Material", zapatilla.material],
                ["Lanzamiento", anio],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-(--color-gris)">{k}</dt>
                    <dd className="min-w-0 break-words capitalize">{v}</dd>
                  </div>
                ))}
            </dl>
          </Seccion>
        </div>
      </div>
      {barraVisible && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-(--color-linea) bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-12">
            <p className="cifra shrink-0 text-xl font-bold">{soles(zapatilla.precio)}</p>
            <button type="button" onClick={() => compra.current?.click()} data-agregado={agregado || undefined} className="boton-primario grid min-w-36 place-items-center px-5 py-3 text-sm" aria-label={agregado ? "Agregado" : "Agregar al carrito"}>
              <span data-agregar-normal aria-hidden className="col-start-1 row-start-1" style={{ opacity: agregado ? 0 : 1 }}>Agregar <span data-flecha>→</span></span>
              <span data-agregar-listo aria-hidden className="col-start-1 row-start-1 flex items-center gap-2" style={{ opacity: agregado ? 1 : 0 }}><Check className="size-4" /> Agregado</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Seccion({
  titulo,
  abierta = false,
  children,
}: {
  titulo: string;
  abierta?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={abierta} className="group border-t border-(--color-linea)">
      <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between text-base font-bold [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown aria-hidden className="size-4 text-(--color-gris) transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-5 text-sm leading-relaxed text-(--color-gris-fuerte)">{children}</div>
    </details>
  );
}
