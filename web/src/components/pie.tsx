import Link from "next/link";
import { WHATSAPP_PEDIDOS } from "@/lib/sitio";

/**
 * El pie de la tienda. Deja claro que es un proyecto académico: los productos
 * y las reseñas vienen de datasets públicos, no de una tienda real.
 */
export function Pie() {
  return (
    <footer className="bg-(--color-tinta) text-(--color-linea)">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-14 sm:px-12 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label="Alba Step, inicio" className="inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/marca/logo-negativo.svg" alt="Alba Step" className="h-9 w-auto" />
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed">
            Zapatillas elegidas para ti: te mostramos modelos parecidos a los que te gustan, por su
            forma, sus detalles y lo que opinan otros compradores.
          </p>
        </div>

        <nav aria-label="Tienda" className="flex flex-col gap-2 text-sm">
          <p className="mb-2 text-xs font-normal uppercase tracking-[0.08em] text-white">Tienda</p>
          <Enlace href="/zapatillas">Catálogo</Enlace>
          <Enlace href="/zapatillas?orden=valorados">Mejor valoradas</Enlace>
          <Enlace href="/carrito">Carrito</Enlace>
        </nav>

        <div className="flex flex-col gap-2 text-sm">
          <p className="mb-2 text-xs font-normal uppercase tracking-[0.08em] text-white">Pedidos</p>
          <a
            href={`https://wa.me/${WHATSAPP_PEDIDOS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center underline-offset-4 hover:text-white hover:underline"
          >
            WhatsApp
          </a>
        </div>
      </div>

      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1440px] px-6 py-6 text-xs leading-relaxed text-(--color-linea) sm:px-12">
          © {new Date().getFullYear()} Alba Step · Proyecto académico del curso Sistemas Inteligentes y
          Machine Learning (UPN). Catálogo basado en el dataset público StockX Sneakers y reseñas de
          Amazon Shoe Reviews; precios referenciales en soles.
        </p>
      </div>
    </footer>
  );
}

function Enlace({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-10 items-center underline-offset-4 hover:text-white hover:underline">
      {children}
    </Link>
  );
}
