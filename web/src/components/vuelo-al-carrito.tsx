"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { Check } from "lucide-react";
import { EVENTO_AGREGADO, type AnuncioCarrito } from "@/lib/anuncio-carrito";

const DURACION_AVISO = 4200;

/** La foto enlaza visualmente la compra con el contador de la cabecera. */
export function VueloAlCarrito({ icono }: { icono: RefObject<HTMLAnchorElement | null> }) {
  const [aviso, setAviso] = useState<AnuncioCarrito | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const reloj = useRef<number | undefined>(undefined);

  useEffect(() => {
    const fotos = new Set<HTMLImageElement>();
    const contexto = gsap.context(() => {});

    function animar(anuncio: AnuncioCarrito) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const destino = icono.current;
      if (!destino) return;
      contexto.add(() => {
        if (anuncio.origen && anuncio.imagen) {
          const foto = volar(anuncio.imagen, anuncio.origen, destino, () => {
            fotos.delete(foto);
            contexto.add(() => saltar(destino));
          });
          fotos.add(foto);
        } else {
          saltar(destino);
        }
      });
    }

    function alAgregar(evento: Event) {
      const anuncio = (evento as CustomEvent<AnuncioCarrito>).detail;
      animar(anuncio);
      setAviso(anuncio);
      window.clearTimeout(reloj.current);
      reloj.current = window.setTimeout(() => setAviso(null), DURACION_AVISO);
    }

    window.addEventListener(EVENTO_AGREGADO, alAgregar);
    return () => {
      window.removeEventListener(EVENTO_AGREGADO, alAgregar);
      window.clearTimeout(reloj.current);
      contexto.revert();
      fotos.forEach((foto) => foto.remove());
    };
  }, [icono]);

  useLayoutEffect(() => {
    if (!aviso || !caja.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const contexto = gsap.context(() => {
      gsap.fromTo(caja.current,
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: 0.4, ease: "power3.out", delay: 0.3 });
    }, caja);
    return () => contexto.revert();
  }, [aviso]);

  if (!aviso) return null;

  return (
    <div
      ref={caja}
      role="status"
      onPointerEnter={() => window.clearTimeout(reloj.current)}
      onPointerLeave={() => {
        window.clearTimeout(reloj.current);
        reloj.current = window.setTimeout(() => setAviso(null), 1800);
      }}
      className="absolute right-2 top-full z-40 mt-2 w-[min(22rem,calc(100vw-1rem))] border border-(--color-linea-fuerte) bg-white p-4 text-(--color-tinta) sm:right-4 lg:right-12"
    >
      <div className="flex gap-3">
        {aviso.imagen ? (
          <div className="estudio size-16 flex-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={aviso.imagen} alt="" />
          </div>
        ) : (
          <span className="flex size-16 flex-none items-center justify-center bg-(--color-nube)">
            <Check className="size-5 text-(--color-exito)" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.08em] text-(--color-exito)">
            <Check className="size-3.5 shrink-0" aria-hidden /> Agregado a tu carrito
          </p>
          <p className="mt-1 line-clamp-2 break-words text-sm font-bold">{aviso.titulo}</p>
          <p className="break-words text-xs text-(--color-gris-fuerte)">{aviso.detalle}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setAviso(null)} className="boton-secundario px-2 py-2 text-xs uppercase tracking-[0.06em]">
          Seguir comprando
        </button>
        <Link href="/carrito" onClick={() => setAviso(null)} className="boton-primario flex items-center justify-center px-2 py-2 text-center text-xs uppercase tracking-[0.06em]">
          Ver carrito
        </Link>
      </div>
    </div>
  );
}

function volar(imagen: string, origen: DOMRect, destino: HTMLElement, alLlegar: () => void) {
  const fin = destino.getBoundingClientRect();
  const lado = Math.min(96, Math.max(56, origen.height));
  const foto = document.createElement("img");
  foto.src = imagen;
  foto.alt = "";
  Object.assign(foto.style, {
    position: "fixed",
    left: `${origen.left + origen.width / 2 - lado / 2}px`,
    top: `${origen.top + origen.height / 2 - lado / 2}px`,
    width: `${lado}px`,
    height: `${lado}px`,
    objectFit: "cover",
    zIndex: "60",
    pointerEvents: "none",
    background: "#F7F4EF",
  });
  document.body.appendChild(foto);
  const dx = fin.left + fin.width / 2 - (origen.left + origen.width / 2);
  const dy = fin.top + fin.height / 2 - (origen.top + origen.height / 2);

  gsap.timeline({ onComplete: () => { foto.remove(); alLlegar(); } })
    .fromTo(foto, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.18, ease: "power3.out" })
    .to(foto, { x: dx, duration: 0.55, ease: "power1.inOut" }, ">-0.02")
    .to(foto, { y: dy, duration: 0.55, ease: "power2.in" }, "<")
    .to(foto, { scale: 0.25, opacity: 0.4, duration: 0.55, ease: "power2.in" }, "<");
  return foto;
}

function saltar(destino: HTMLElement) {
  const contador = destino.querySelector("[data-contador]") ?? destino;
  gsap.timeline({ defaults: { ease: "expo.out" } })
    .fromTo(contador, { scale: 1 }, { scale: 1.25, duration: 0.13, overwrite: true })
    .to(contador, { scale: 1, duration: 0.13 });
}
