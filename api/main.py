"""API de Alba Step: tienda (catálogo, ficha, carrito) y recomendaciones.

Correr local: uvicorn main:app --reload --port 8000   (desde api/)
"""
import os
import sys
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from db import conectar

RAIZ = Path(__file__).resolve().parent.parent
sys.path.append(str(RAIZ))                       # para importar ml.hibrido
from ml import hibrido  # noqa: E402

URL_PUBLICA = os.getenv("URL_PUBLICA", "http://localhost:8000")
IMAGENES = Path(os.getenv("IMAGENES", RAIZ / "data" / "imagenes"))            # 224 px (modelo)
IMAGENES_WEB = Path(os.getenv("IMAGENES_WEB", RAIZ / "data" / "imagenes_web"))  # 640 px (tienda)

app = FastAPI(title="Alba Step API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/imagenes/{archivo}")
def imagen(archivo: str):
    """La foto en 640 px si existe; si no, la de 224 px que usa el modelo."""
    nombre = Path(archivo).name                     # evita rutas tipo ../
    for carpeta in (IMAGENES_WEB, IMAGENES):
        ruta = carpeta / nombre
        if ruta.is_file():
            return FileResponse(ruta, media_type="image/jpeg",
                                headers={"Cache-Control": "public, max-age=86400"})
    raise HTTPException(404, "Imagen no encontrada.")

# Los artefactos del ML se cargan una vez. Si todavía no existen, la tienda
# funciona igual y recomienda lo más vendido.
try:
    MODELO = hibrido.Artefactos()
except FileNotFoundError:
    MODELO = None
    print("Aviso: no hay artefactos en ml/artefactos; se recomienda por popularidad.")

ORDENES = {
    "relevancia": "ventas_stockx DESC, id",
    "valorados": "calificacion DESC NULLS LAST, n_resenas DESC, id",
    "precio-asc": "precio_soles ASC, id",
    "precio-desc": "precio_soles DESC, id",
    "nuevos": "fecha_lanzamiento DESC NULLS LAST, id",
}

CAMPOS_RESUMEN = "id, slug, nombre, marca, tipo, publico, color, precio_soles, pid, calificacion, n_resenas"


def resumen(f):
    """Una zapatilla como la necesita la tarjeta del catálogo."""
    return {
        "id": f["id"], "slug": f["slug"], "nombre": f["nombre"], "marca": f["marca"],
        "tipo": f["tipo"], "publico": f["publico"], "color": f["color"],
        "precio": float(f["precio_soles"]),
        "imagen": f"{URL_PUBLICA}/imagenes/{f['pid']}.jpg",
        "calificacion": float(f["calificacion"]) if f["calificacion"] is not None else None,
        "nResenas": f["n_resenas"],
    }


def por_ids(ids):
    """Resúmenes en el mismo orden que la lista de ids."""
    if not ids:
        return []
    with conectar() as con:
        filas = con.execute(f"SELECT {CAMPOS_RESUMEN} FROM zapatilla WHERE id = ANY(%s)", (list(ids),)).fetchall()
    porid = {f["id"]: resumen(f) for f in filas}
    return [porid[i] for i in ids if i in porid]


def populares(k, excluir=()):
    """Lo más vendido y mejor valorado: lo que ve quien recién entra."""
    with conectar() as con:
        filas = con.execute(
            f"SELECT {CAMPOS_RESUMEN} FROM zapatilla WHERE NOT (id = ANY(%s)) "
            "ORDER BY ventas_stockx DESC, calificacion DESC NULLS LAST LIMIT %s",
            (list(excluir), k),
        ).fetchall()
    return [resumen(f) for f in filas]


# ───────────────────────── Catálogo ─────────────────────────

@app.get("/api/catalogo")
def catalogo(marca: str = "", tipo: str = "", publico: str = "", color: str = "", q: str = "",
             precioMin: float | None = None, precioMax: float | None = None,
             orden: str = "relevancia", pagina: int = 0, tamano: int = Query(24, le=96)):
    condiciones, params = [], []
    for campo, valor in [("marca", marca), ("tipo", tipo), ("publico", publico), ("color", color)]:
        if valor:
            condiciones.append(f"{campo} = ANY(%s)")
            params.append(valor.split(","))
    for palabra in q.split():                       # varias palabras: deben estar todas
        condiciones.append("(nombre || ' ' || marca || ' ' || coalesce(colorway, '')) ILIKE %s")
        params.append(f"%{palabra}%")
    if precioMin is not None:
        condiciones.append("precio_soles >= %s")
        params.append(precioMin)
    if precioMax is not None:
        condiciones.append("precio_soles <= %s")
        params.append(precioMax)
    where = "WHERE " + " AND ".join(condiciones) if condiciones else ""

    with conectar() as con:
        total = con.execute(f"SELECT COUNT(*) AS n FROM zapatilla {where}", params).fetchone()["n"]
        filas = con.execute(
            f"SELECT {CAMPOS_RESUMEN} FROM zapatilla {where} ORDER BY {ORDENES.get(orden, ORDENES['relevancia'])} "
            "LIMIT %s OFFSET %s", params + [tamano, pagina * tamano],
        ).fetchall()
    return {"content": [resumen(f) for f in filas], "totalElements": total,
            "totalPages": -(-total // tamano), "number": pagina, "size": tamano}


@app.get("/api/catalogo/filtros")
def filtros():
    with conectar() as con:
        def contar(campo):
            return con.execute(f"SELECT {campo} AS valor, COUNT(*) AS cantidad FROM zapatilla "
                               f"GROUP BY {campo} ORDER BY cantidad DESC").fetchall()
        precios = con.execute("SELECT MIN(precio_soles) AS a, MAX(precio_soles) AS b FROM zapatilla").fetchone()
        return {"marcas": contar("marca"), "tipos": contar("tipo"), "publicos": contar("publico"),
                "colores": contar("color"), "precioMin": float(precios["a"]), "precioMax": float(precios["b"])}


@app.get("/api/catalogo/{slug}")
def ficha(slug: str):
    with conectar() as con:
        f = con.execute("SELECT * FROM zapatilla WHERE slug = %s", (slug,)).fetchone()
    if not f:
        raise HTTPException(404, "No encontramos esa zapatilla.")
    return {**resumen(f), "modelo": f["modelo"], "colorway": f["colorway"], "material": f["material"],
            "descripcion": f["descripcion"], "descripcionEs": f["descripcion_es"],
            "tallas": (f["tallas"] or "").split(","),
            "fechaLanzamiento": f["fecha_lanzamiento"].isoformat() if f["fecha_lanzamiento"] else None}


@app.get("/api/catalogo/{slug}/resenas")
def resenas(slug: str, limite: int = 6):
    with conectar() as con:
        z = con.execute("SELECT id, calificacion, n_resenas FROM zapatilla WHERE slug = %s", (slug,)).fetchone()
        if not z:
            raise HTTPException(404, "No encontramos esa zapatilla.")
        filas = con.execute("SELECT calificacion, texto, usuario_id, fecha FROM resena WHERE zapatilla_id = %s "
                            "ORDER BY fecha DESC LIMIT %s", (z["id"], limite)).fetchall()
    return {"promedio": float(z["calificacion"] or 0), "cantidad": z["n_resenas"],
            "resenas": [{"estrellas": r["calificacion"], "texto": r["texto"],
                         "autor": f"Cliente {r['usuario_id'][-4:]}", "fecha": r["fecha"].isoformat()} for r in filas]}


@app.get("/api/zapatillas")
def zapatillas(ids: str):
    """Resúmenes de varias zapatillas (para el carrito)."""
    return por_ids([int(i) for i in ids.split(",") if i.strip().isdigit()])


# ───────────────────────── Carrito y pedido ─────────────────────────

class ItemCarrito(BaseModel):
    zapatillaId: int
    talla: str
    cantidad: int


class Cotizar(BaseModel):
    items: list[ItemCarrito]


@app.post("/api/carrito/cotizar")
def cotizar(cuerpo: Cotizar):
    """El precio siempre se calcula aquí, nunca en el navegador."""
    datos = {z["id"]: z for z in por_ids([i.zapatillaId for i in cuerpo.items])}
    lineas = []
    for item in cuerpo.items:
        z = datos.get(item.zapatillaId)
        if z and item.cantidad > 0:
            lineas.append({**z, "talla": item.talla, "cantidad": item.cantidad,
                           "precioUnitario": z["precio"], "total": round(z["precio"] * item.cantidad, 2)})
    subtotal = round(sum(l["total"] for l in lineas), 2)
    return {"lineas": lineas, "subtotal": subtotal, "total": subtotal}


class Interaccion(BaseModel):
    sesion: str
    zapatillaId: int
    tipo: str


@app.post("/api/interacciones", status_code=204)
def registrar(i: Interaccion):
    """Guarda vistas, añadidos al carrito y pedidos (sirven para reentrenar después)."""
    if i.tipo not in ("vista", "carrito", "pedido"):
        raise HTTPException(400, "Tipo no válido.")
    with conectar() as con:
        con.execute("INSERT INTO interaccion (sesion, zapatilla_id, tipo) VALUES (%s, %s, %s)",
                    (i.sesion[:64], i.zapatillaId, i.tipo))


# ───────────────────────── Recomendaciones ─────────────────────────

def con_puntajes(recs):
    """Junta el resumen de cada zapatilla con sus puntajes (para mostrar el porqué)."""
    datos = {z["id"]: z for z in por_ids([r["id"] for r in recs])}
    return [{**datos[r["id"]], "puntajes": r} for r in recs if r["id"] in datos]


@app.get("/api/recomendaciones/populares")
def recomendaciones_populares(k: int = 8):
    return populares(k)


@app.get("/api/recomendaciones/similares/{zapatilla_id}")
def similares(zapatilla_id: int, k: int = 5):
    """Zapatillas similares a la que se está viendo (no depende del usuario)."""
    if MODELO is None:
        return populares(k, excluir=[zapatilla_id])
    # Pesos elegidos en la evaluación de similares (Tabla 4, etiquetas reales).
    return con_puntajes(hibrido.recomendar(MODELO, [zapatilla_id], k=k, pesos=MODELO.pesos_similares))


class ParaTi(BaseModel):
    usuarioId: str | None = None      # usuario demo del dataset (o ninguno)
    vistos: list[int] = []             # lo que la sesión miró o añadió al carrito
    k: int = 8


@app.post("/api/recomendaciones/para-ti")
def para_ti(p: ParaTi):
    historial = list(p.vistos)
    if p.usuarioId:
        with conectar() as con:
            filas = con.execute("SELECT zapatilla_id FROM resena WHERE usuario_id = %s AND split = 'train'",
                                (p.usuarioId,)).fetchall()
        historial = [f["zapatilla_id"] for f in filas] + historial
    historial = list(dict.fromkeys(historial))[-20:]    # sin repetidos, lo más reciente
    if MODELO is None or not historial:
        return {"modo": "populares", "zapatillas": populares(p.k, excluir=historial)}
    recs = hibrido.recomendar(MODELO, historial, usuario=p.usuarioId, k=p.k)
    return {"modo": "hibrido", "zapatillas": con_puntajes(recs)}


@app.get("/api/usuarios-demo")
def usuarios_demo(n: int = 8):
    """Usuarios reales del dataset con más historial, para mostrar la personalización."""
    with conectar() as con:
        filas = con.execute("""
            SELECT r.usuario_id, COUNT(*) AS n, string_agg(DISTINCT z.marca, ', ') AS marcas
            FROM resena r JOIN zapatilla z ON z.id = r.zapatilla_id
            WHERE r.split = 'train' GROUP BY r.usuario_id ORDER BY n DESC, r.usuario_id LIMIT %s
        """, (n,)).fetchall()
    return [{"id": f["usuario_id"], "alias": f"Cliente {f['usuario_id'][-4:]}",
             "compras": f["n"], "marcas": f["marcas"]} for f in filas]


@app.get("/api/salud")
def salud():
    return {"ok": True, "modelo": MODELO is not None}
