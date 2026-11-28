import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ErrorApi, ETIQUETA_TIPO } from "@/lib/api";
import { FichaZapatillaCliente } from "@/components/ficha-zapatilla";
import { ResenasFicha } from "@/components/resenas-ficha";
import { FilaDeZapatillas } from "@/components/fila-de-zapatillas";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const z = await api.ficha(slug);
    return { title: `${z.nombre} · Alba Step`, description: z.descripcionEs };
  } catch {
    return { title: "Zapatilla · Alba Step" };
  }
}

/**
 * La ficha de una zapatilla y, debajo, "Zapatillas similares".
 *
 * Las similares las calcula el modelo híbrido con esta zapatilla como
 * referencia: parecido visual (ResNet50) + atributos + opiniones. No depende
 * del usuario, así que también funciona para quien recién entra.
 */
export default async function Ficha({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let zapatilla;
  try {
    zapatilla = await api.ficha(slug);
  } catch (error) {
    if (error instanceof ErrorApi && error.estado === 404) notFound();
    throw error;
  }

  // Si algo de esto falla, la ficha sale igual, sin esa sección.
  const [resenas, similares] = await Promise.all([
    api.resenasDeLaFicha(slug).catch(() => null),
    api.similares(zapatilla.id, 5).catch(() => []),
  ]);

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-8 pt-6 sm:px-12 sm:pt-10">
      <nav aria-label="Ruta" className="mb-6 text-xs text-(--color-gris)">
        <Link href="/zapatillas" className="hover:text-(--color-acento)">
          Catálogo
        </Link>
        <span aria-hidden className="mx-2">·</span>
        <Link href={`/zapatillas?tipo=${zapatilla.tipo}`} className="hover:text-(--color-acento)">
          {ETIQUETA_TIPO[zapatilla.tipo] ?? zapatilla.tipo}
        </Link>
        <span aria-hidden className="mx-2">·</span>
        <span>{zapatilla.nombre}</span>
      </nav>

      <FichaZapatillaCliente zapatilla={zapatilla} />

      {similares.length > 0 && (
        <FilaDeZapatillas
          titulo="Zapatillas similares"
          bajada="Parecidas en forma, color y estilo, según su foto y sus características."
          zapatillas={similares}
          mostrarMotivo
        />
      )}

      {resenas && resenas.cantidad > 0 && <ResenasFicha datos={resenas} />}
    </main>
  );
}
