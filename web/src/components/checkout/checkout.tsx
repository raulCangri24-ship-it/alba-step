"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCarrito } from "@/lib/carrito";
import { useSesion } from "@/lib/sesion";
import type { DatosCheckout } from "@/lib/esquemas";
import { EstadoVacio } from "@/components/estado-vacio";
import { FormularioPedido } from "./formulario-pedido";
import { ResumenPedido } from "./resumen-pedido";
import { useCotizacionCarrito } from "./use-cotizacion-carrito";
import { abrirWhatsApp, prepararPedido, type PedidoPreparado } from "./whatsapp";

const accionPrincipal = "inline-flex min-h-12 items-center justify-center boton-primario bg-(--color-acento) px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.06em] text-white hover:bg-(--color-acento-hover) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta)";
const accionSecundaria = "inline-flex min-h-12 items-center justify-center boton-secundario border border-(--color-tinta) px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.06em] hover:bg-(--color-nube) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta)";

export function Checkout() {
  const vaciar = useCarrito((estado) => estado.vaciar);
  const registrar = useSesion((estado) => estado.registrar);
  const { lineas, montado, cotizacion, error, cargando, reintentar } = useCotizacionCarrito();
  const [pedidoEnviado, setPedidoEnviado] = useState<PedidoPreparado | null>(null);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const confirmando = useRef(false);
  const tituloConfirmacion = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (pedidoEnviado) tituloConfirmacion.current?.focus();
  }, [pedidoEnviado]);

  function confirmar(datos: DatosCheckout) {
    if (confirmando.current || pedidoEnviado) return;
    // El resolver del formulario es asíncrono: verificar también el store actual.
    if (!cotizacion || useCarrito.getState().lineas !== lineas) {
      setErrorEnvio("Tu carrito cambió. Revisa el resumen y vuelve a enviar el pedido.");
      return;
    }

    confirmando.current = true;
    setErrorEnvio(null);
    const pedido = prepararPedido(cotizacion, datos);
    setPedidoEnviado(pedido);
    abrirWhatsApp(pedido.enlace);
    for (const id of new Set(cotizacion.lineas.map((linea) => linea.id))) {
      registrar(id, "pedido");
    }
    vaciar();
  }

  if (!montado) {
    return (
      <div>
        <h1 className="font-(family-name:--font-display) text-[40px] font-semibold leading-[1.1]">Tu pedido</h1>
        <p role="status" className="mt-6 text-sm text-(--color-gris-fuerte)">Cargando tu pedido…</p>
      </div>
    );
  }

  // Se conserva el resumen enviado aunque el carrito ya esté vacío.
  if (pedidoEnviado) {
    const { codigo, datos, cotizacion: resumen, enlace } = pedidoEnviado;
    return (
      <div className="grid gap-10 lg:grid-cols-[minmax(0,640px)_400px] lg:justify-between">
        <section className="min-w-0">
          <h1
            ref={tituloConfirmacion}
            tabIndex={-1}
            className="font-(family-name:--font-display) text-[40px] font-semibold leading-[1.1] outline-none"
          >
            Tu pedido está listo
          </h1>
          <p className="cifra mt-5 text-xl font-bold">Código: {codigo}</p>
          <p className="mt-4 text-sm leading-relaxed text-(--color-gris-fuerte)">
            Envía el mensaje que abrimos en WhatsApp para confirmar tu pedido con Alba Step.
            Puedes volver a abrirlo con el botón de abajo.
          </p>

          <dl className="mt-8 space-y-4 border-y border-(--color-linea) py-6 text-sm">
            <Dato etiqueta="Nombre" valor={datos.nombre} />
            <Dato etiqueta="Celular" valor={datos.celular} />
            <Dato etiqueta="Distrito o ciudad" valor={datos.distrito} />
            {datos.direccion && <Dato etiqueta="Dirección o referencia" valor={datos.direccion} />}
            {datos.nota && <Dato etiqueta="Nota" valor={datos.nota} />}
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:items-start">
            <button type="button" onClick={() => abrirWhatsApp(enlace)} className={accionPrincipal}>
              Abrir WhatsApp de nuevo
            </button>
            <Link href="/zapatillas" className={accionSecundaria}>Seguir comprando</Link>
          </div>
        </section>
        <aside className="min-w-0 lg:self-start">
          <ResumenPedido cotizacion={resumen} />
        </aside>
      </div>
    );
  }

  if (lineas.length === 0) {
    return (
      <div>
        <h1 className="font-(family-name:--font-display) text-[40px] font-semibold leading-[1.1]">Tu pedido</h1>
        <div className="mt-10">
          <EstadoVacio
            titulo="Tu carrito está vacío"
            detalle="Elige tus zapatillas y una talla para empezar tu pedido."
            accion={<Link href="/zapatillas" className={accionPrincipal}>Ver zapatillas</Link>}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,640px)_400px] lg:justify-between">
      <section className="min-w-0">
        <h1 className="font-(family-name:--font-display) text-[40px] font-semibold leading-[1.1]">Completa tu pedido</h1>
        <p className="mb-8 mt-4 text-sm leading-relaxed text-(--color-gris-fuerte)">
          Déjanos tus datos y revisa las zapatillas que elegiste.
        </p>
        {errorEnvio && <p role="alert" className="mb-5 text-sm text-(--color-peligro)">{errorEnvio}</p>}
        <FormularioPedido bloqueado={!cotizacion || cargando} onEnviar={confirmar} />
        <Link
          href="/carrito"
          className="mt-6 inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta)"
        >
          Revisar mi carrito
        </Link>
      </section>

      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <ResumenPedido cotizacion={cotizacion} cargando={cargando} error={error} onReintentar={reintentar} />
      </aside>
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-(--color-gris-fuerte)">{etiqueta}</dt>
      <dd className="cifra whitespace-pre-line break-words">{valor}</dd>
    </div>
  );
}
