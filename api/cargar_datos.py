"""Carga productos.csv y resenas.csv (salida del ETL) en PostgreSQL.

Uso: python api/cargar_datos.py   (borra y vuelve a cargar; es idempotente)
"""
import os
from pathlib import Path

import pandas as pd

from db import ESQUEMA, conectar

DATOS = Path(os.getenv("DATOS", Path(__file__).resolve().parent.parent / "data" / "procesado"))

COLS_Z = ["id", "pid", "slug", "nombre", "marca", "modelo", "colorway", "color", "tipo", "material",
          "publico", "descripcion", "descripcion_es", "precio_usd", "precio_soles", "fecha_lanzamiento",
          "ventas_stockx", "tallas", "imagen"]
COLS_R = ["resena_id", "usuario_id", "producto_id", "calificacion", "sentimiento", "texto", "fecha", "split"]


def limpio(df):
    """pandas usa NaN para vacíos; PostgreSQL necesita None."""
    return [tuple(None if pd.isna(v) else (int(v) if hasattr(v, "item") and float(v).is_integer() else v)
                  for v in fila) for fila in df.itertuples(index=False)]


def main():
    productos = pd.read_csv(DATOS / "productos.csv")
    resenas = pd.read_csv(DATOS / "resenas.csv", dtype={"usuario_id": str, "resena_id": str})
    resenas["sentimiento"] = resenas["sentimiento"].astype("Int64")   # vacío si calificación 3
    productos["fecha_lanzamiento"] = pd.to_datetime(productos["fecha_lanzamiento"], errors="coerce").dt.date

    with conectar() as con, con.cursor() as cur:
        cur.execute("DROP TABLE IF EXISTS interaccion, resena, zapatilla")
        cur.execute(ESQUEMA)
        with cur.copy(f"COPY zapatilla ({', '.join(COLS_Z)}) FROM STDIN") as copia:
            for fila in limpio(productos[COLS_Z]):
                copia.write_row(fila)
        with cur.copy("COPY resena (resena_id, usuario_id, zapatilla_id, calificacion, sentimiento, texto, fecha, split) FROM STDIN") as copia:
            for fila in limpio(resenas[COLS_R]):
                copia.write_row(fila)
        # Promedio y número de reseñas por zapatilla (para mostrar estrellas y ordenar)
        cur.execute("""
            UPDATE zapatilla z SET calificacion = r.prom, n_resenas = r.n
            FROM (SELECT zapatilla_id, AVG(calificacion) AS prom, COUNT(*) AS n
                  FROM resena GROUP BY zapatilla_id) r
            WHERE z.id = r.zapatilla_id
        """)
        cur.execute("SELECT COUNT(*) AS n FROM zapatilla")
        nz = cur.fetchone()["n"]
        cur.execute("SELECT COUNT(*) AS n FROM resena")
        nr = cur.fetchone()["n"]
    print(f"Cargadas {nz} zapatillas y {nr} reseñas.")


if __name__ == "__main__":
    main()
