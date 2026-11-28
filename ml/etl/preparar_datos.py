"""Prepara el catálogo StockX y su unión semisintética con reseñas de Amazon."""

import argparse
import html
import json
import re
import unicodedata
from pathlib import Path

import numpy as np
import pandas as pd


RAIZ = Path(__file__).resolve().parents[2]
CAMBIO = 3.46
SEMILLA = 42
PRODUCTOS_COLUMNAS = [
    "id", "pid", "slug", "nombre", "marca", "modelo", "colorway", "color",
    "tipo", "material", "material_inferido", "publico", "descripcion",
    "descripcion_es", "precio_usd", "precio_soles", "fecha_lanzamiento",
    "ventas_stockx", "tallas", "imagen",
]
RESENAS_COLUMNAS = [
    "resena_id", "usuario_id", "producto_id", "marca", "calificacion",
    "sentimiento", "texto", "titulo_amazon", "fecha", "usuario_3mas", "split",
]
MARCAS = {
    marca.casefold(): marca for marca in [
        "Nike", "adidas", "New Balance", "ASICS", "Puma", "Reebok", "Converse",
        "Vans", "Saucony", "Timberland", "Jordan", "Under Armour",
    ]
}
TALLAS = {
    "hombre": "39,40,41,42,43,44", "mujer": "35,36,37,38,39,40",
    "ninos": "28,29,30,31,32,33,34",
}
MATERIAL_POR_TIPO = {
    "running": "malla", "training": "malla", "basquet": "sintetico",
    "urbana": "cuero", "skate": "gamuza", "botas": "cuero",
}
# Prevalecen botas, skate y training cuando coinciden con categorías generales.
TIPOS_CATALOGO = [
    ("botas", r'\bboots?\b|\b6\s*["″]'),
    ("skate", r"\b(?:sb|skate|skateboarding)\b"),
    ("training", r"\b(?:trainers?|training|metcon|nano)\b"),
    ("basquet", r"\b(?:basketball|lebron|kobe|kd|kyrie|foamposite)\b"),
    ("running", r"\b(?:run|running|runners?|pegasus|vomero|ultra\s?boost)\b"
                r"|\bgel[-\s]|\bzoom\s+fly\b"),
]
COLORES = {
    "black": "negro", "white": "blanco", "red": "rojo", "blue": "azul",
    "navy": "azul", "royal": "azul", "grey": "gris", "gray": "gris",
    "green": "verde", "olive": "verde", "pink": "rosado", "purple": "morado",
    "orange": "naranja", "yellow": "amarillo", "brown": "marron",
    "tan": "marron", "wheat": "marron", "beige": "beige", "cream": "beige",
    "sail": "beige", "bone": "beige",
}
COLOR_RE = re.compile(r"\b(" + "|".join(COLORES) + r")\b", re.I)
ACCESORIOS_RE = re.compile(
    r"\b(?:bags?|purses?|wallets?|sunglasses|eyeglasses|watch(?:es)?|socks?|"
    r"insoles?|laces?|backpacks?|handbags?|totes?|belts?|hats?|caps?|jewelry|cases?)\b",
    re.I,
)
CALZADO_RE = re.compile(r"\b(?:shoes?|sneakers?|boots?)\b", re.I)
PUBLICO_RE = re.compile(
    r"\b(?P<mujer>wom[ae]n(?:['’]s|s)?)\b|"
    r"\b(?P<ninos>kids?(?:['’]s)?|boys?(?:['’]s)?|girls?(?:['’]s)?)\b|"
    r"\b(?P<hombre>m[ae]n(?:['’]s|s)?)\b", re.I,
)
TIPO_AMAZON_RE = re.compile(
    r"\b(?P<running>running)\b|\b(?P<basquet>basketball)\b|"
    r"\b(?P<skate>skate|skateboarding)\b|\b(?P<botas>boots?)\b|"
    r"\b(?P<training>training|trainers?)\b", re.I,
)


def limpiar_texto(valor):
    if pd.isna(valor):
        return ""
    texto = re.sub(r"<[^>]*>", " ", html.unescape(str(valor)))
    return " ".join(texto.split())


def normalizar_marca(valor):
    if pd.isna(valor):
        return None
    marca = " ".join(str(valor).split())
    return MARCAS.get(marca.casefold(), marca)


def crear_slug(nombre, identificador):
    texto = unicodedata.normalize("NFKD", nombre).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", texto.lower()).strip("-") + f"-{identificador}"


def detectar_tipo(texto, marca):
    for tipo, patron in TIPOS_CATALOGO:
        if re.search(patron, texto, re.I):
            return tipo
    if marca == "New Balance" and re.search(r"\b(?:990|993)(?:v\d+)?\b", texto, re.I):
        return "running"
    return "urbana"


def detectar_color(colorway):
    primero = str(colorway).split("/", 1)[0]
    coincidencia = COLOR_RE.search(primero)
    return COLORES[coincidencia[0].lower()] if coincidencia else "multicolor"


def detectar_material(texto, tipo):
    for patron, material in [
        ("leather", "cuero"), ("suede", "gamuza"), ("mesh", "malla"),
        ("knit", "tejido"), ("canvas", "lona"),
    ]:
        if patron in texto.lower():
            return material, False
    return MATERIAL_POR_TIPO[tipo], True


def fecha_stockx(valor):
    if pd.isna(valor):
        return pd.NaT
    texto = str(valor).strip()
    # Algunas fechas incluyen relanzamientos; se conserva la primera fecha.
    if re.match(r"^\d{4}-", texto):
        texto = texto.split("/", 1)[0]
        # Corrige días con un cero extra, por ejemplo 2020-06-013.
        partes = texto.split("-")
        if len(partes) == 3 and all(parte.isdigit() for parte in partes):
            texto = f"{int(partes[0]):04d}-{int(partes[1]):02d}-{int(partes[2]):02d}"
    return pd.to_datetime(texto, errors="coerce", format="mixed")


def descripcion_es(fila):
    nombres_tipo = {"basquet": "de básquet", "running": "de running",
                    "training": "de entrenamiento", "skate": "de skate"}
    prenda = "Bota" if fila.tipo == "botas" else "Zapatilla"
    tipo = "" if fila.tipo == "botas" else " " + nombres_tipo.get(fila.tipo, fila.tipo)
    publico = "niños" if fila.publico == "ninos" else fila.publico
    texto = (f"{prenda}{tipo} de {fila.marca} para {publico}, "
             f"color {fila.color}, en {fila.material}.")
    if pd.notna(fila.fecha_lanzamiento):
        texto += f" Lanzamiento {fila.fecha_lanzamiento.year}."
    return texto


def preparar_productos(ruta_imagenes):
    stockx = pd.read_csv(
        RAIZ / "data/raw/df_384_looc.csv",
        usecols=lambda c: not c.isdigit(), low_memory=False, dtype={"pid": "string"},
    )
    imagenes = pd.read_csv(ruta_imagenes, usecols=["pid"], dtype={"pid": "string"})
    assert imagenes["pid"].notna().all(), "Hay pid vacíos en el listado de imágenes"
    assert imagenes["pid"].isin(stockx["pid"]).all(), "Hay imágenes sin producto StockX"
    p = stockx.loc[stockx["pid"].isin(imagenes["pid"])].copy()
    p = p.sort_values("pid", kind="stable").reset_index(drop=True)
    assert not p.empty, "No hay productos con imagen válida"
    p = p.rename(columns={
        "title": "nombre", "brand": "marca", "shoe": "modelo",
        "description": "descripcion", "retailPrice": "precio_usd",
        "market.deadstockSold": "ventas_stockx",
    })
    p["id"] = np.arange(1, len(p) + 1)
    p["marca"] = p["marca"].map(normalizar_marca)
    p["publico"] = p["gender"].map({"men": "hombre", "women": "mujer"}).fillna("ninos")
    p["color"] = p["colorway"].map(detectar_color)
    textos_tipo = p[["nombre", "primaryCategory", "secondaryCategory"]].fillna("").agg(" ".join, axis=1)
    p["tipo"] = [detectar_tipo(texto, marca) for texto, marca in zip(textos_tipo, p["marca"])]
    p["descripcion"] = p["descripcion"].map(limpiar_texto)
    p.loc[p["descripcion"].eq(""), "descripcion"] = p["nombre"]
    materiales = [detectar_material(f"{f.nombre} {f.descripcion}", f.tipo)
                  for f in p.itertuples()]
    p["material"] = [material for material, _ in materiales]
    p["material_inferido"] = [inferido for _, inferido in materiales]
    p["precio_usd"] = pd.to_numeric(p["precio_usd"], errors="coerce").astype(float)
    p["precio_soles"] = (p["precio_usd"] * CAMBIO).round(0)
    p["ventas_stockx"] = pd.to_numeric(p["ventas_stockx"], errors="coerce").fillna(0).astype(int)
    p["fecha_lanzamiento"] = pd.to_datetime(p["releaseDate"].map(fecha_stockx))
    p["descripcion_es"] = [descripcion_es(fila) for fila in p.itertuples()]
    p["slug"] = [crear_slug(nombre, identificador) for nombre, identificador in zip(p["nombre"], p["id"])]
    p["tallas"] = p["publico"].map(TALLAS)
    p["imagen"] = "imagenes/" + p["pid"] + ".jpg"
    return p[PRODUCTOS_COLUMNAS]


def preparar_amazon(productos):
    columnas = ["customer_id", "review_id", "product_id", "product_title", "labels",
                "review_headline", "text", "review_date"]
    resenas = pd.concat([
        pd.read_parquet(RAIZ / f"data/raw/amz_{parte}.parquet", columns=columnas)
        for parte in ("train", "test")
    ], ignore_index=True)
    conteos = {"inicial": len(resenas)}
    titulos = resenas["product_title"].fillna("")
    ruido = titulos.str.contains(ACCESORIOS_RE) & ~titulos.str.contains(CALZADO_RE)
    resenas = resenas.loc[~ruido].copy()
    conteos["sin_ruido"] = len(resenas)
    marcas = {marca.casefold(): marca for marca in productos["marca"].unique()}
    patron = re.compile(r"(?<!\w)(" + "|".join(
        re.escape(marca) for marca in sorted(marcas, key=len, reverse=True)
    ) + r")(?!\w)", re.I)

    def marca_del_titulo(titulo):
        coincidencia = patron.search(titulo)
        return marcas[coincidencia[0].casefold()] if coincidencia else None

    resenas["marca"] = resenas["product_title"].fillna("").map(marca_del_titulo)
    resenas = resenas.loc[resenas["marca"].notna()].copy()
    conteos["con_marca"] = len(resenas)
    resenas = resenas.rename(columns={
        "review_id": "resena_id", "customer_id": "usuario_id",
        "product_title": "titulo_amazon", "review_date": "fecha",
    })
    for columna in ("resena_id", "usuario_id"):
        resenas[columna] = resenas[columna].astype("string")
    resenas["calificacion"] = pd.to_numeric(resenas["labels"], errors="raise").astype(int) + 1
    resenas["sentimiento"] = resenas["calificacion"].map({1: 0, 2: 0, 4: 1, 5: 1}).astype("Int64")
    resenas["texto"] = resenas["review_headline"].fillna("") + ". " + resenas["text"].fillna("")
    resenas["fecha"] = pd.to_datetime(resenas["fecha"], errors="coerce", format="mixed").dt.normalize()
    return resenas.sort_values("resena_id", kind="stable").reset_index(drop=True), conteos


def opciones_asignacion(productos, publico, tipo):
    candidatos = productos
    if publico:
        candidatos = candidatos.loc[candidatos["publico"].eq(publico)]
    if tipo:
        candidatos = candidatos.loc[candidatos["tipo"].eq(tipo)]
    if candidatos.empty:  # Relaja primero tipo y después público.
        candidatos = productos.loc[productos["publico"].eq(publico)] if publico else productos
    if candidatos.empty:
        candidatos = productos
    # Versión principal: más probabilidad para lo más vendido (como en una tienda real).
    # Versión "uniforme" (análisis de sensibilidad): todas igual de probables.
    if ASIGNACION == "uniforme":
        pesos = np.ones(len(candidatos))
    else:
        pesos = candidatos["ventas_stockx"].to_numpy(dtype=float) + 1
    return candidatos["id"].to_numpy(), pesos / pesos.sum()


def asignar_productos(resenas, productos):
    rng = np.random.default_rng(SEMILLA)
    por_marca = {marca: grupo for marca, grupo in productos.groupby("marca", sort=False)}
    opciones = {}
    asignados = []
    for fila in resenas.itertuples():
        publico = PUBLICO_RE.search(fila.titulo_amazon)
        tipo = TIPO_AMAZON_RE.search(fila.titulo_amazon)
        clave = (fila.marca, publico.lastgroup if publico else None,
                 tipo.lastgroup if tipo else None)
        if clave not in opciones:
            opciones[clave] = opciones_asignacion(por_marca[fila.marca], clave[1], clave[2])
        ids, probabilidades = opciones[clave]
        asignados.append(rng.choice(ids, p=probabilidades))
    resenas["producto_id"] = pd.Series(asignados, index=resenas.index, dtype="int64")
    return resenas


def dividir_por_usuario(resenas):
    resenas = resenas.sort_values(["usuario_id", "fecha", "resena_id"], kind="stable").copy()
    usuarios = resenas.groupby("usuario_id", sort=False)
    cantidad = usuarios["resena_id"].transform("size")
    posicion = usuarios.cumcount()
    resenas["usuario_3mas"] = cantidad.ge(3)
    resenas["split"] = ""
    # Redondeo hacia arriba del 20 %: garantiza al menos una reseña de test.
    inicio_test = cantidad - (cantidad + 4) // 5
    elegibles = resenas["usuario_3mas"]
    resenas.loc[elegibles & posicion.ge(inicio_test), "split"] = "test"
    resenas.loc[elegibles & posicion.eq(inicio_test - 1), "split"] = "val"
    resenas.loc[elegibles & posicion.lt(inicio_test - 1), "split"] = "train"
    return resenas.sort_values("resena_id", kind="stable")[RESENAS_COLUMNAS].reset_index(drop=True)


def distribucion(serie):
    return {str(clave): int(valor) for clave, valor in serie.value_counts().sort_index().items()}


def crear_resumen(productos, resenas, filtros, ruta_imagenes):
    return {
        "archivo_imagenes": str(ruta_imagenes),
        "productos_total": len(productos),
        "productos_por_marca": distribucion(productos["marca"]),
        "productos_por_tipo": distribucion(productos["tipo"]),
        "productos_por_color": distribucion(productos["color"]),
        "productos_por_publico": distribucion(productos["publico"]),
        "productos_por_material_inferido": distribucion(productos["material_inferido"]),
        "productos_sin_fecha_lanzamiento": int(productos["fecha_lanzamiento"].isna().sum()),
        "resenas_tras_filtro": filtros,
        "usuarios_totales": int(resenas["usuario_id"].nunique()),
        "usuarios_con_3mas": int(resenas.loc[resenas["usuario_3mas"], "usuario_id"].nunique()),
        "resenas_por_split": distribucion(resenas["split"].replace("", "sin_split")),
        "productos_con_resenas": int(resenas["producto_id"].nunique()),
        "distribucion_calificacion": distribucion(resenas["calificacion"]),
        "distribucion_sentimiento": {
            **distribucion(resenas["sentimiento"].dropna()),
            "vacio": int(resenas["sentimiento"].isna().sum()),
        },
    }


def validar(productos, resenas):
    assert list(productos.columns) == PRODUCTOS_COLUMNAS
    assert list(resenas.columns) == RESENAS_COLUMNAS
    for columna in ("id", "pid", "slug"):
        assert productos[columna].is_unique, f"Productos con {columna} duplicado"
    assert productos["id"].tolist() == list(range(1, len(productos) + 1))
    assert resenas["resena_id"].is_unique, "Hay resena_id duplicados"
    # StockX puede omitir la fecha; se conserva vacía sin inventar un lanzamiento.
    obligatorias_productos = [c for c in PRODUCTOS_COLUMNAS if c != "fecha_lanzamiento"]
    assert productos[obligatorias_productos].notna().all().all(), "Hay nulos en columnas obligatorias de productos"
    obligatorias = [c for c in RESENAS_COLUMNAS if c not in ("sentimiento", "split")]
    assert resenas[obligatorias].notna().all().all(), "Hay nulos en columnas obligatorias de reseñas"
    assert resenas["producto_id"].isin(productos["id"]).all(), "Hay productos inexistentes"
    marcas = productos.set_index("id")["marca"]
    assert resenas["producto_id"].map(marcas).eq(resenas["marca"]).all()
    assert resenas["calificacion"].isin([1, 2, 3, 4, 5]).all()
    esperado = resenas["calificacion"].map({1: 0, 2: 0, 4: 1, 5: 1}).astype("Int64")
    assert resenas["sentimiento"].equals(esperado)
    assert productos["ventas_stockx"].ge(0).all()
    assert np.isfinite(productos[["precio_usd", "precio_soles"]].to_numpy()).all()
    assert productos["precio_soles"].eq((productos["precio_usd"] * CAMBIO).round(0)).all()
    cantidades = resenas.groupby("usuario_id")["resena_id"].transform("size")
    assert resenas["usuario_3mas"].eq(cantidades.ge(3)).all()
    elegibles = resenas.loc[resenas["usuario_3mas"]]
    particiones = pd.crosstab(elegibles["usuario_id"], elegibles["split"])
    particiones = particiones.reindex(columns=["train", "val", "test"], fill_value=0)
    assert particiones.ge(1).all().all(), "Cada usuario 3+ debe tener train, val y test"
    assert particiones["val"].eq(1).all()
    assert resenas.loc[~resenas["usuario_3mas"], "split"].eq("").all()


ASIGNACION = "ventas"


def main():
    global ASIGNACION
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--imagenes", type=Path, default=Path("data/imagenes_ok.csv"))
    parser.add_argument("--asignacion", choices=["ventas", "uniforme"], default="ventas",
                        help="cómo elegir la zapatilla de cada reseña dentro de su marca/tipo/público")
    args = parser.parse_args()
    ASIGNACION = args.asignacion
    ruta_imagenes = args.imagenes if args.imagenes.is_absolute() else RAIZ / args.imagenes
    if not ruta_imagenes.is_file():
        parser.error(f"No existe {ruta_imagenes}; indica un listado válido con --imagenes")
    productos = preparar_productos(ruta_imagenes)
    resenas, filtros = preparar_amazon(productos)
    resenas = dividir_por_usuario(asignar_productos(resenas, productos))
    validar(productos, resenas)
    resumen = crear_resumen(productos, resenas, filtros, args.imagenes)
    salida = RAIZ / "data/procesado"
    salida.mkdir(parents=True, exist_ok=True)
    productos.to_csv(salida / "productos.csv", index=False, date_format="%Y-%m-%d")
    resenas.to_csv(salida / "resenas.csv", index=False, date_format="%Y-%m-%d")
    contenido = json.dumps(resumen, ensure_ascii=False, indent=2)
    (salida / "resumen_etl.json").write_text(contenido + "\n", encoding="utf-8")
    print(contenido)


if __name__ == "__main__":
    main()
