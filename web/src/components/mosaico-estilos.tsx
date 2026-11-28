import Link from "next/link";
import { ETIQUETA_TIPO, type OpcionesDeFiltro } from "@/lib/api";

const ESTILOS = ["running", "urbana", "basquet", "skate", "training", "botas"] as const;

/** Cada foto editorial conduce al filtro real, con el conteo actual del catálogo. */
export function MosaicoEstilos({ tipos }: { tipos: OpcionesDeFiltro["tipos"] }) {
  return (
    <section className="mosaico-estilos" aria-labelledby="titulo-estilos">
      <h2 id="titulo-estilos">Explora por estilo</h2>
      <div className="mosaico-rejilla">
        {ESTILOS.map((valor) => {
          const cantidad = tipos.find((tipo) => tipo.valor === valor)?.cantidad ?? 0;
          const etiqueta = ETIQUETA_TIPO[valor];
          return (
            <Link key={valor} href={`/zapatillas?tipo=${valor}`} className="mosaico-estilo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/categorias/${valor}.jpg`} alt="" width="1200" height="1200" loading="lazy" decoding="async" />
              <span className="mosaico-velo" aria-hidden />
              <span className="mosaico-contenido">
                <span className="mosaico-cantidad cifra">{cantidad} {cantidad === 1 ? "modelo" : "modelos"}</span>
                <span className="mosaico-nombre">{etiqueta}</span>
                <span className="mosaico-accion" aria-hidden>Ver {etiqueta} →</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
