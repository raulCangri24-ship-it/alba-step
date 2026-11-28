"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import { useCarrito, unidadesEn } from "@/lib/carrito";
import { VueloAlCarrito } from "@/components/vuelo-al-carrito";

const ENLACES = [
  { href: "/zapatillas", texto: "Catálogo" },
  { href: "/zapatillas?tipo=running", texto: "Running" },
  { href: "/zapatillas?tipo=urbana", texto: "Urbanas" },
  { href: "/zapatillas?tipo=basquet", texto: "Básquet" },
  { href: "/zapatillas?publico=mujer", texto: "Mujer" },
  { href: "/zapatillas?orden=valorados", texto: "Mejor valoradas" },
];

/**
 * La cabecera de la tienda, en negro.
 *
 * En la portada flota sobre el héroe y se oscurece al bajar. El contador del
 * carrito sale del navegador: el total en dinero solo lo sabe la API.
 */
export function Cabecera() {
  const lineas = useCarrito((estado) => estado.lineas);
  const unidades = unidadesEn(lineas);
  const ruta = usePathname();
  const enPortada = ruta === "/";

  const [bajo, setBajo] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);
  // El carrito vive en localStorage: hasta hidratar, servidor y cliente no coinciden.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  // Un centinela arriba de la página: cuando deja de verse, el usuario bajó.
  const centinela = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!enPortada || !centinela.current) {
      setBajo(false);
      return;
    }
    const observador = new IntersectionObserver(([entrada]) => setBajo(!entrada.isIntersecting));
    observador.observe(centinela.current);
    return () => observador.disconnect();
  }, [enPortada]);

  useEffect(() => setMenuAbierto(false), [ruta]);
  useEffect(() => {
    document.body.style.overflow = menuAbierto ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuAbierto]);

  const transparente = enPortada && !bajo && !menuAbierto;
  const icono = useRef<HTMLAnchorElement>(null);

  return (
    <>
      <span ref={centinela} aria-hidden className="pointer-events-none absolute left-0 top-16 h-px w-px" />

      <header
        className={`cabecera-tienda sticky top-0 z-30 text-white duration-300 ${
          enPortada ? "-mb-16 lg:-mb-[72px]" : ""
        } ${transparente ? "bg-transparent" : "bg-(--color-tinta)"}`}
      >
        <div className="relative z-10 mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-2 sm:gap-6 sm:px-4 lg:h-[72px] lg:gap-10 lg:px-12">
          <div className="flex items-center gap-1 lg:gap-0">
            <button
              type="button"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-expanded={menuAbierto}
              aria-controls="menu-movil"
              aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
              className="flex size-11 items-center justify-center lg:hidden"
            >
              {menuAbierto ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>

            <Link href="/" aria-label="Alba Step, inicio" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marca/logo-negativo.svg" alt="Alba Step" className="h-8 w-auto lg:h-9" />
            </Link>
          </div>

          <nav
            aria-label="Principal"
            className="hidden h-full flex-1 items-stretch gap-7 text-[13px] font-normal uppercase tracking-[0.05em] text-(--color-linea) lg:flex"
          >
            {ENLACES.map((enlace) => (
              <Link
                key={enlace.href}
                href={enlace.href}
                className="flex items-center underline-offset-4 hover:text-white hover:underline"
              >
                {enlace.texto}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center">
            <Link
              href="/zapatillas?buscar=1"
              aria-label="Buscar zapatillas"
              className="flex size-11 items-center justify-center hover:text-(--color-acento)"
            >
              <Search className="size-5" strokeWidth={1.5} aria-hidden />
            </Link>
            <Link
              ref={icono}
              href="/carrito"
              aria-label={
                montado && unidades > 0
                  ? `Carrito, ${unidades} ${unidades === 1 ? "unidad" : "unidades"}`
                  : "Carrito"
              }
              className="relative flex size-11 items-center justify-center hover:text-(--color-acento)"
            >
              <ShoppingBag className="size-5" strokeWidth={1.5} aria-hidden />
              {montado && unidades > 0 && (
                <span
                  data-contador
                  className="cifra absolute right-0.5 top-1 flex min-w-5 items-center justify-center rounded-full bg-(--color-acento) px-1 text-[11px] font-bold leading-5 text-white"
                >
                  {unidades}
                </span>
              )}
            </Link>
            <VueloAlCarrito icono={icono} />
          </div>
        </div>

        {/* El menú del celular: pantalla completa en negro, letra grande. */}
        <div
          id="menu-movil"
          hidden={!menuAbierto}
          className="fixed inset-x-0 bottom-0 top-16 z-30 overflow-y-auto bg-(--color-tinta) px-6 pb-12 pt-6 lg:hidden"
        >
          <nav aria-label="Menú" className="flex flex-col">
            {ENLACES.map((enlace) => (
              <Link
                key={enlace.href}
                href={enlace.href}
                onClick={() => setMenuAbierto(false)}
                className="border-b border-white/10 py-4 font-(family-name:--font-display) text-[30px] font-semibold leading-tight"
              >
                {enlace.texto}
              </Link>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}
