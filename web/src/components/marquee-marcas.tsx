"use client";

import { useState } from "react";
import type { OpcionesDeFiltro } from "@/lib/api";

/** Nombres del catálogo compuestos en tipografía, sin reproducir logotipos. */
export function MarqueeMarcas({ marcas }: { marcas: OpcionesDeFiltro["marcas"] }) {
  const [pausado, setPausado] = useState(false);
  if (marcas.length === 0) return null;

  const vuelta = Array.from({ length: Math.max(1, Math.ceil(12 / marcas.length)) }, () => marcas).flat();
  const fila = (copia: boolean) => (
    <div className="marquee-vuelta" aria-hidden={copia || undefined}>
      {vuelta.map((marca, i) => (
        <span
          key={`${marca.valor}-${i}`}
          aria-hidden={(!copia && i >= marcas.length) || undefined}
          className={i % 2 === 0 ? "marquee-marca marquee-marca-archivo" : "marquee-marca marquee-marca-inter"}
        >
          {marca.valor}
        </span>
      ))}
    </div>
  );

  return (
    <section aria-label="Marcas del catálogo" className="marquee-marcas">
      <div className="marquee-cabecera">
        <p>Las marcas que van contigo</p>
        <button
          type="button"
          className="marquee-control"
          aria-pressed={pausado}
          aria-controls="marquee-catalogo"
          aria-label={pausado ? "Reanudar el movimiento de marcas" : "Pausar el movimiento de marcas"}
          onClick={() => setPausado((valor) => !valor)}
        >
          <span aria-hidden>{pausado ? "Reanudar →" : "Pausar Ⅱ"}</span>
        </button>
      </div>
      <div className="marquee-mascara" tabIndex={0} role="region" aria-label="Listado de marcas; se pausa al enfocar">
        <div id="marquee-catalogo" className="marquee-pista" data-pausado={pausado}>
          {fila(false)}
          {fila(true)}
        </div>
      </div>
    </section>
  );
}
