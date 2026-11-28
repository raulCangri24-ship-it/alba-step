"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * El movimiento al bajar por la tienda, en un solo sitio. Vive en el layout y
 * se rearma en cada página.
 *
 * - `data-revela`: el bloque sube y aparece cuando entra en pantalla. Solo se
 *   esconde lo que **todavía no se ve**, así no parpadea lo que ya estaba a la
 *   vista, y sin JavaScript todo queda visible. Lo que llega después (una
 *   lista que se pide a la API) también entra con un fundido corto, para que
 *   no aparezca de golpe.
 *
 * Con `prefers-reduced-motion` no hace nada: el contenido ya está en su sitio.
 */
export function Movimiento() {
  const ruta = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    // Este contenedor persiste cuando Suspense reemplaza un loading.tsx.
    const raiz = document.getElementById("contenido");
    if (!raiz) return;

    let primeraPasada = true;
    const contexto = gsap.context(() => {}, raiz);
    const preparados = new Set<HTMLElement>();

    function preparar(elementos: HTMLElement[]) {
      const alto = window.innerHeight;
      const nuevos = elementos.filter((el) => !el.dataset.revelaListo);
      nuevos.forEach((el) => {
        el.dataset.revelaListo = "1";
        preparados.add(el);
      });

      contexto.add(() => {
        const abajo = nuevos.filter((el) => el.getBoundingClientRect().top > alto * 0.96);
        const aLaVista = nuevos.filter((el) => !abajo.includes(el));

        if (abajo.length) {
          gsap.set(abajo, { opacity: 0, y: 14 });
          ScrollTrigger.batch(abajo, {
            start: "top 96%",
            once: true,
            onEnter: (lote) => contexto.add(() => {
              gsap.to(lote, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out", stagger: { each: 0.04, amount: 0.2 }, overwrite: true, clearProps: "transform,opacity" });
            }),
          });
        }
        // Lo que llegó tarde pero ya está a la vista: un fundido corto.
        if (!primeraPasada && aLaVista.length) {
          gsap.fromTo(
            aLaVista,
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.3, ease: "expo.out", stagger: { each: 0.04, amount: 0.2 }, clearProps: "transform,opacity" },
          );
        }
      });
    }

    // Un cuadro después: el contenido de la página nueva ya está pintado.
    const cuadro = requestAnimationFrame(() => {
      preparar(gsap.utils.toArray<HTMLElement>("[data-revela]", raiz));
      primeraPasada = false;
    });

    const observador = new MutationObserver(() => {
      if (primeraPasada) return;
      preparar(gsap.utils.toArray<HTMLElement>("[data-revela]:not([data-revela-listo])", raiz));
      ScrollTrigger.refresh();
    });
    observador.observe(raiz, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      contexto.revert();
      preparados.forEach((el) => delete el.dataset.revelaListo);
    };
  }, [ruta]);

  return null;
}
