"use client";

import { useEffect, useState } from "react";

export function EntradaBusquedaCatalogo({ busqueda, enfocar }: { busqueda?: string; enfocar: boolean }) {
  const [amplio, setAmplio] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const actualizar = () => setAmplio(media.matches);
    actualizar();
    media.addEventListener("change", actualizar);
    return () => media.removeEventListener("change", actualizar);
  }, []);

  return (
    <input
      name="q"
      defaultValue={busqueda ?? ""}
      autoFocus={enfocar}
      placeholder={amplio ? "Busca por modelo, marca o color: Air Max, Samba, negro…" : "Modelo, marca o color"}
      aria-label="Buscar zapatillas"
      className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-(--color-gris)"
    />
  );
}
