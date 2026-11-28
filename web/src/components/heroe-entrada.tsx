"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";

/** Entrada editorial finita; sin JavaScript el contenido ya está visible. */
export function HeroeEntrada({ children }: { children: ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const elemento = raiz.current;
    if (!elemento) return;
    const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Una pestaña en segundo plano nunca debe esperar a una animación para mostrar texto.
    if (movimientoReducido.matches || document.visibilityState === "hidden") {
      elemento.removeAttribute("data-heroe-oculto");
      return;
    }
    try {
      if (sessionStorage.getItem("alba-heroe-visto")) {
        elemento.removeAttribute("data-heroe-oculto");
        return;
      }
    } catch { /* La animación también funciona sin almacenamiento. */ }

    const recordar = () => {
      try { sessionStorage.setItem("alba-heroe-visto", "1"); } catch { /* Opcional. */ }
    };
    let entrada: gsap.core.Timeline;
    const contexto = gsap.context(() => {
      entrada = gsap.timeline({
        defaults: { ease: "expo.out" },
        onComplete: recordar,
      })
        .from("[data-horizonte]", { x: -64, duration: 0.24 }, 0)
        .from("[data-sol]", { y: 24, duration: 0.86 }, 0.14)
        .from("[data-heroe-linea]", { yPercent: 100, duration: 0.6, stagger: 0.08 }, 0.26)
        .from("[data-heroe-texto]", { opacity: 0, y: 12, duration: 0.4, stagger: 0.05 }, 0.55);
      elemento.removeAttribute("data-heroe-oculto");
    }, raiz);

    const mostrarFinal = () => {
      if (movimientoReducido.matches || document.visibilityState === "hidden") {
        entrada.progress(1).kill();
        elemento.removeAttribute("data-heroe-oculto");
      }
    };
    movimientoReducido.addEventListener("change", mostrarFinal);
    document.addEventListener("visibilitychange", mostrarFinal);
    return () => {
      movimientoReducido.removeEventListener("change", mostrarFinal);
      document.removeEventListener("visibilitychange", mostrarFinal);
      contexto.revert();
    };
  }, []);

  return (
    <div id={id} ref={raiz} suppressHydrationWarning className="heroe-entrada">
      <script dangerouslySetInnerHTML={{ __html: `if(document.visibilityState!=='hidden'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let visto=false;try{visto=!!sessionStorage.getItem('alba-heroe-visto')}catch{}if(!visto)document.getElementById(${JSON.stringify(id)})?.setAttribute('data-heroe-oculto','')}` }} />
      {children}
    </div>
  );
}

export function SolDelHeroe() {
  const clip = useId();
  const horizonte = useId();
  return (
    <svg width="24" height="24" viewBox="0 0 64 64" aria-hidden className="shrink-0 text-(--color-acento)">
      <defs>
        <clipPath id={clip}><rect width="64" height="36" /></clipPath>
        <clipPath id={horizonte}><path data-horizonte d="M0 0h64v64H0Z" /></clipPath>
      </defs>
      <g fill="currentColor">
        <g clipPath={`url(#${clip})`}><path data-sol d="M8 36a24 24 0 0 1 48 0h-8a16 16 0 0 0-32 0Z" /></g>
        <g clipPath={`url(#${horizonte})`}><path d="M8 44h48l-8 8H8Z" /></g>
      </g>
    </svg>
  );
}
