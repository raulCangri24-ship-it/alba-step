"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Desplegable } from "@/components/ui/desplegable";

/**
 * El orden del catálogo. Es lo único de la barra de filtros que necesita
 * JavaScript: elegir un orden navega a la misma URL con `orden`.
 *
 * CA-20: con el desplegable de la tienda, no el `<select>` genérico.
 */
export function OrdenCatalogo() {
  const router = useRouter();
  const parametros = useSearchParams();
  // Con una búsqueda activa y sin orden elegido la API ordena por relevancia
  // (CA-24); "Alfabético" sería mentira.

  function cambiar(valor: string) {
    const siguientes = new URLSearchParams(parametros.toString());
    if (valor) siguientes.set("orden", valor);
    else siguientes.delete("orden");
    siguientes.delete("pagina");
    const query = siguientes.toString();
    router.push(query ? `/zapatillas?${query}` : "/zapatillas", { scroll: false });
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-(--color-gris)" id="etiqueta-orden">
        Ordenar por
      </span>
      <Desplegable
        valor={parametros.get("orden") ?? ""}
        onCambio={cambiar}
        etiqueta="Ordenar por"
        compacto
        className="w-48"
        opciones={[
          { valor: "", texto: "Más vendidas" },
          { valor: "valorados", texto: "Mejor valoradas" },
          { valor: "nuevos", texto: "Más nuevas" },
          { valor: "precio-asc", texto: "Precio: menor a mayor" },
          { valor: "precio-desc", texto: "Precio: mayor a menor" },
        ]}
      />
    </div>
  );
}
