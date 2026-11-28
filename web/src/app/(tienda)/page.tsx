import Link from "next/link";
import { api, type OpcionesDeFiltro, type ResumenZapatilla } from "@/lib/api";
import { EstadoVacio } from "@/components/estado-vacio";
import { FilaDeZapatillas } from "@/components/fila-de-zapatillas";
import { RecomendadosParaTi } from "@/components/recomendados-para-ti";
import { HeroeEntrada, SolDelHeroe } from "@/components/heroe-entrada";
import { MarqueeMarcas } from "@/components/marquee-marcas";
import { MosaicoEstilos } from "@/components/mosaico-estilos";

/** Portada editorial; recomendaciones y conteos conservan los datos de la API. */
export default async function Inicio() {
  let populares: ResumenZapatilla[] = [];
  let opciones: OpcionesDeFiltro | null = null;
  try {
    [populares, opciones] = await Promise.all([api.populares(30), api.filtros()]);
  } catch {
    opciones = null;
  }

  return (
    <main>
      <Heroe />
      <MarqueeMarcas marcas={opciones?.marcas ?? []} />

      {!opciones ? (
        <section id="lo-mas-vendido" className="mx-auto max-w-[1440px] px-4 py-12 sm:px-12 md:py-16">
          <EstadoVacio
            titulo="No pudimos cargar el catálogo"
            detalle="La tienda no logró comunicarse con la API. Vuelve a intentarlo en un momento."
          />
        </section>
      ) : (
        <div className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-12">
          <RecomendadosParaTi>
            <div id="lo-mas-vendido">
              <FilaDeZapatillas
                titulo="Lo más vendido y mejor valorado"
                bajada="Los modelos con más ventas registradas y mejores reseñas."
                zapatillas={populares.slice(0, 10)}
                accion={
                  <Link
                    href="/zapatillas"
                    className="flex min-h-12 items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-(--color-gris-fuerte) hover:text-(--color-acento)"
                  >
                    Ver catálogo <span data-flecha aria-hidden>→</span>
                  </Link>
                }
              />
            </div>
          </RecomendadosParaTi>
          <MosaicoEstilos tipos={opciones.tipos} />
        </div>
      )}
    </main>
  );
}

function Heroe() {
  return (
    <section className="heroe-portada" aria-labelledby="titulo-portada">
      <picture className="heroe-portada-foto">
        <source media="(max-width: 767px)" srcSet="/portada/heroe-movil.jpg" width="1120" height="1400" />
        {/* El picture elige una sola descarga y permite un encuadre propio en móvil. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/portada/heroe.jpg" alt="" width="2172" height="724" fetchPriority="high" decoding="async" />
      </picture>
      <div className="heroe-portada-velo" aria-hidden />
      <HeroeEntrada>
        <div className="heroe-portada-contenido">
          <p className="heroe-insignia">
            <span className="heroe-insignia-temporada"><SolDelHeroe />Nueva temporada</span>
            <span className="heroe-insignia-ia">Recomendaciones con IA</span>
          </p>
          <h1 id="titulo-portada" className="heroe-titular">
            <span className="heroe-linea"><span data-heroe-linea>Tu próximo paso{" "}</span></span>
            <span className="heroe-linea"><span data-heroe-linea>empieza aquí.</span></span>
          </h1>
          <p data-heroe-texto className="heroe-bajada">
            Descubre zapatillas para tu día. Encuentra tu estilo y recibe recomendaciones mientras exploras.
          </p>
          <div className="heroe-acciones">
            <Link href="#lo-mas-vendido" data-heroe-texto className="heroe-enlace">
              Ver lo más vendido <span aria-hidden>›</span>
            </Link>
            <Link href="/zapatillas" data-heroe-texto className="boton-primario heroe-boton">
              Ver catálogo <span data-flecha aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </HeroeEntrada>
    </section>
  );
}
