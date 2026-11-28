/**
 * El aviso de "agregado al carrito".
 *
 * Quien agrega (la ficha, el armador) no conoce la cabecera, y la cabecera no
 * conoce a quien agrega. Se hablan por un evento del navegador: el botón dice
 * desde dónde sale y con qué foto, y la cabecera hace volar la foto hasta el
 * ícono del carrito y muestra el aviso.
 *
 * No lleva precio a propósito: el precio lo dice la API en el carrito.
 */
export type AnuncioCarrito = {
  /** De dónde sale la foto que vuela: el botón que se tocó o la foto misma. */
  origen: DOMRect | null;
  imagen: string | null;
  titulo: string;
  detalle: string;
};

export const EVENTO_AGREGADO = "alba:agregado";

export function anunciarAgregado(anuncio: AnuncioCarrito) {
  window.dispatchEvent(new CustomEvent<AnuncioCarrito>(EVENTO_AGREGADO, { detail: anuncio }));
}
