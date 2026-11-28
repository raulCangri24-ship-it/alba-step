/**
 * Cliente de la API de Alba Step (FastAPI, carpeta api/).
 *
 * El navegador solo manda identificadores y cantidades; los precios los
 * calcula siempre la API.
 */
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** En Docker, el servidor de Next llama a la API por la red interna. */
const BASE_SERVIDOR =
  typeof window === "undefined" ? (process.env.API_URL_INTERNO ?? BASE) : BASE;

export class ErrorApi extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
  get mensaje(): string {
    return this.message;
  }
}

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  const respuesta = await fetch(`${BASE_SERVIDOR}${ruta}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  if (!respuesta.ok) {
    const cuerpo = await respuesta.json().catch(() => ({}));
    throw new ErrorApi(
      respuesta.status,
      cuerpo.detail ?? "No pudimos completar la operación. Inténtalo de nuevo.",
    );
  }
  const texto = await respuesta.text();
  return (texto ? JSON.parse(texto) : undefined) as T;
}

// ─────────────────────────── Tipos ───────────────────────────

export type Publico = "hombre" | "mujer" | "ninos";

export const ETIQUETA_PUBLICO: Record<string, string> = {
  hombre: "Hombre",
  mujer: "Mujer",
  ninos: "Niños",
};

export const ETIQUETA_TIPO: Record<string, string> = {
  running: "Running",
  basquet: "Básquet",
  urbana: "Urbana",
  skate: "Skate",
  training: "Training",
  botas: "Botas",
};

/** Puntajes del modelo híbrido (Ecuación 13), para explicar una recomendación. */
export type Puntajes = {
  score: number;
  vis: number | null;
  atr: number | null;
  colab: number | null;
  sent: number | null;
};

export type ResumenZapatilla = {
  id: number;
  slug: string;
  nombre: string;
  marca: string;
  tipo: string;
  publico: Publico;
  color: string;
  precio: number;
  imagen: string;
  calificacion: number | null;
  nResenas: number;
  puntajes?: Puntajes;
};

export type FichaZapatilla = ResumenZapatilla & {
  modelo: string | null;
  colorway: string | null;
  material: string;
  descripcion: string | null;
  descripcionEs: string;
  tallas: string[];
  fechaLanzamiento: string | null;
};

export type Pagina<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
};

type Conteo = { valor: string; cantidad: number };

export type OpcionesDeFiltro = {
  marcas: Conteo[];
  tipos: Conteo[];
  publicos: Conteo[];
  colores: Conteo[];
  precioMin: number;
  precioMax: number;
};

export type ResenasDeLaFicha = {
  promedio: number;
  cantidad: number;
  resenas: { estrellas: number; texto: string; autor: string; fecha: string }[];
};

/** Una línea del carrito. Sin precio, a propósito: lo pone la API. */
export type ItemCarrito = { zapatillaId: number; talla: string; cantidad: number };

export type LineaCotizada = ResumenZapatilla & {
  talla: string;
  cantidad: number;
  precioUnitario: number;
  total: number;
};

export type Cotizacion = { lineas: LineaCotizada[]; subtotal: number; total: number };

export type UsuarioDemo = { id: string; alias: string; compras: number; marcas: string };

export type RespuestaParaTi = {
  modo: "populares" | "hibrido";
  zapatillas: ResumenZapatilla[];
};

// ─────────────────────────── Llamadas ───────────────────────────

export const api = {
  catalogo: (
    parametros: Record<string, string | number | undefined>,
    opciones?: { signal?: AbortSignal },
  ) => {
    const query = new URLSearchParams();
    for (const [clave, valor] of Object.entries(parametros)) {
      if (valor !== undefined && valor !== "") query.set(clave, String(valor));
    }
    return pedir<Pagina<ResumenZapatilla>>(`/api/catalogo?${query}`, { signal: opciones?.signal });
  },
  filtros: () => pedir<OpcionesDeFiltro>("/api/catalogo/filtros"),
  ficha: (slug: string) => pedir<FichaZapatilla>(`/api/catalogo/${slug}`),
  resenasDeLaFicha: (slug: string) => pedir<ResenasDeLaFicha>(`/api/catalogo/${slug}/resenas`),
  zapatillas: (ids: number[]) =>
    ids.length === 0
      ? Promise.resolve([] as ResumenZapatilla[])
      : pedir<ResumenZapatilla[]>(`/api/zapatillas?ids=${[...new Set(ids)].join(",")}`),

  cotizar: (items: ItemCarrito[]) =>
    pedir<Cotizacion>("/api/carrito/cotizar", { method: "POST", body: JSON.stringify({ items }) }),

  registrar: (sesion: string, zapatillaId: number, tipo: "vista" | "carrito" | "pedido") =>
    pedir<void>("/api/interacciones", {
      method: "POST",
      body: JSON.stringify({ sesion, zapatillaId, tipo }),
    }),

  populares: (k = 8) => pedir<ResumenZapatilla[]>(`/api/recomendaciones/populares?k=${k}`),
  similares: (id: number, k = 5) =>
    pedir<ResumenZapatilla[]>(`/api/recomendaciones/similares/${id}?k=${k}`),
  paraTi: (cuerpo: { usuarioId: string | null; vistos: number[]; k?: number }) =>
    pedir<RespuestaParaTi>("/api/recomendaciones/para-ti", {
      method: "POST",
      body: JSON.stringify(cuerpo),
    }),
  usuariosDemo: () => pedir<UsuarioDemo[]>("/api/usuarios-demo"),
};
