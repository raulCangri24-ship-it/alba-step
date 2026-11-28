import { FotoZapatilla } from "@/components/foto-zapatilla";

/** La misma foto de la ficha, en tamaño de carrito o resumen. */
export function MiniaturaProducto({
  url,
  nombre,
  tamano = "md",
}: {
  url: string | null;
  nombre: string;
  tamano?: "sm" | "md";
}) {
  return (
    <FotoZapatilla
      url={url}
      nombre={nombre}
      className={`flex-none ${tamano === "sm" ? "size-14" : "size-20 sm:size-24"}`}
    />
  );
}
