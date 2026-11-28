import type { Cotizacion } from "@/lib/api";
import type { DatosCheckout } from "@/lib/esquemas";
import { soles } from "@/lib/dinero";
import { WHATSAPP_PEDIDOS } from "@/lib/sitio";

export function prepararPedido(
  cotizacion: Cotizacion,
  datos: DatosCheckout,
  ahora = Date.now(),
) {
  const codigo = `AS-${ahora.toString(36).slice(-6).padStart(6, "0").toUpperCase()}`;
  const mensaje = [
    `Hola Alba Step, quiero hacer este pedido (${codigo}):`,
    ...cotizacion.lineas.map((linea) =>
      `- ${linea.cantidad} x ${linea.nombre}, talla ${linea.talla} - ${soles(linea.total)}`,
    ),
    `Total: ${soles(cotizacion.total)}`,
    `Nombre: ${datos.nombre}`,
    `Celular: ${datos.celular}`,
    `Distrito: ${datos.distrito}`,
    ...(datos.direccion ? [`Dirección: ${datos.direccion}`] : []),
    ...(datos.nota ? [`Nota: ${datos.nota}`] : []),
  ].join("\n");

  return {
    codigo,
    cotizacion,
    datos,
    mensaje,
    enlace: `https://wa.me/${WHATSAPP_PEDIDOS}?text=${encodeURIComponent(mensaje)}`,
  };
}

export type PedidoPreparado = ReturnType<typeof prepararPedido>;

export function abrirWhatsApp(enlace: string) {
  try {
    const ventana = window.open(enlace, "_blank");
    if (ventana) {
      ventana.opener = null;
      return;
    }
  } catch {
    // Algunos navegadores lanzan una excepción al bloquear la ventana.
  }
  window.location.href = enlace;
}
