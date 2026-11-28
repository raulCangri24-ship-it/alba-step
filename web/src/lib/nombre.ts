/**
 * El nombre con el que la tienda saluda: solo el primero.
 *
 * El registro y Google entregan el nombre completo ("raul crisanto") y en la
 * cabecera ocupa lugar y suena a formulario. Se toma la primera palabra y, si
 * viene toda en minúsculas o toda en mayúsculas (como se suele escribir en un
 * campo), se deja con la inicial en mayúscula. Un "McDonald" o un "DeLaCruz"
 * escrito con cuidado no se toca.
 *
 * Devuelve `null` si no hay nombre, para que quien lo use decida el texto de
 * reserva.
 */
export function primerNombre(nombre: string | null | undefined): string | null {
  const palabra = nombre?.trim().split(/\s+/)[0];
  if (!palabra) return null;
  const sinCuidado = palabra === palabra.toLowerCase() || palabra === palabra.toUpperCase();
  return sinCuidado ? palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase() : palabra;
}
