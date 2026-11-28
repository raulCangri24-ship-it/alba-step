import type { ResumenZapatilla } from "@/lib/api";
import { TarjetaZapatilla } from "@/components/tarjeta-zapatilla";

/**
 * Una fila de zapatillas con título: la usan "Recomendados para ti",
 * "Zapatillas similares" y "Lo más vendido".
 */
export function FilaDeZapatillas({
  titulo,
  bajada,
  zapatillas,
  mostrarMotivo = false,
  accion,
}: {
  titulo: string;
  bajada?: string;
  zapatillas: ResumenZapatilla[];
  mostrarMotivo?: boolean;
  accion?: React.ReactNode;
}) {
  return (
    <section className="pt-12 md:pt-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4" data-revela>
        <div>
          <h2 className="font-(family-name:--font-display) text-[clamp(28px,2.6vw,38px)] font-semibold leading-none">
            {titulo}
          </h2>
          {bajada && <p className="mt-3 max-w-xl text-sm text-(--color-gris-fuerte)">{bajada}</p>}
        </div>
        {accion}
      </div>
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 md:grid-cols-3 lg:grid-cols-5">
        {zapatillas.map((z) => (
          <TarjetaZapatilla
            key={z.id}
            zapatilla={z}
            motivo={mostrarMotivo ? motivoDe(z) : undefined}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * Por qué se recomienda, en una línea: el componente que más aportó.
 * Sirve para la demo: se ve qué parte del modelo híbrido decidió.
 */
export function motivoDe(z: ResumenZapatilla): string | undefined {
  const p = z.puntajes;
  if (!p) return undefined;
  const partes: [string, number | null][] = [
    ["Parecido visual", p.vis],
    ["Mismas características", p.atr],
    ["Clientes como tú", p.colab],
    ["Bien valorada", p.sent],
  ];
  const [nombre, valor] = partes
    .filter(([, v]) => v != null)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0] ?? ["", null];
  return valor == null ? undefined : `${nombre} · ${Math.round(valor * 100)} %`;
}
