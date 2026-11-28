/** Datos generales de la tienda. */
export const URL_DEL_SITIO = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");

export const NOMBRE_DEL_SITIO = "Alba Step";

export const DESCRIPCION_DEL_SITIO =
  "Zapatillas originales de las marcas que buscas, con recomendaciones según tu estilo.";

/** WhatsApp que recibe los pedidos (formato internacional, sin +). */
export const WHATSAPP_PEDIDOS = "51937175126";
