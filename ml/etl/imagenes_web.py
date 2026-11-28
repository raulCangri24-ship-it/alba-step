"""Fotos en mayor resolución (640 px) solo para MOSTRAR en la tienda.

El modelo usa las de 224 px (data/imagenes); en la ficha se ven a ~680 px y a
224 se notan borrosas. Este script baja de nuevo cada foto ya validada y
comprueba que sea LA MISMA imagen comparándola con la de 224 px.

Uso: .venv/bin/python ml/etl/imagenes_web.py
"""
import io
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from descargar_imagenes import descargar_imagen, get_url_variants  # noqa: E402

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ / "data/imagenes"
DESTINO = RAIZ / "data/imagenes_web"
LADO = 640


def cuadrada(img, lado):
    """Fondo blanco, relleno a cuadrado sin recortar y redimensionada."""
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        fondo = Image.new("RGB", img.size, "white")
        fondo.paste(img, mask=img.split()[-1])
        img = fondo
    img = img.convert("RGB")
    m = max(img.size)
    lienzo = Image.new("RGB", (m, m), "white")
    lienzo.paste(img, ((m - img.width) // 2, (m - img.height) // 2))
    return lienzo.resize((lado, lado), Image.Resampling.LANCZOS)


def procesar(fila):
    pid = fila["pid"]
    salida = DESTINO / f"{pid}.jpg"
    if salida.exists():
        return "ya"
    referencia = np.asarray(Image.open(ORIGEN / f"{pid}.jpg"), dtype=float)
    for url in get_url_variants(fila):
        contenido, _ = descargar_imagen(url)
        if contenido is None:
            continue
        try:
            img = cuadrada(Image.open(io.BytesIO(contenido)), LADO)
        except Exception:
            continue
        # ¿Es la misma foto? Se compara su versión de 224 px con la del modelo.
        chica = np.asarray(img.resize((224, 224), Image.Resampling.LANCZOS), dtype=float)
        if np.abs(chica - referencia).mean() < 6:
            img.save(salida, "JPEG", quality=82, optimize=True)
            return "ok"
    return "fallo"


def main():
    DESTINO.mkdir(exist_ok=True)
    ok = pd.read_csv(RAIZ / "data/imagenes_ok.csv")
    raw = pd.read_csv(RAIZ / "data/raw/df_384_looc.csv", usecols=["pid", "title", "urlKey"])
    filas = raw[raw["pid"].isin(ok["pid"])].drop_duplicates("pid").to_dict("records")
    with ThreadPoolExecutor(max_workers=12) as pool:
        resultados = list(pool.map(procesar, filas))
    print(pd.Series(resultados).value_counts().to_dict())


if __name__ == "__main__":
    main()
