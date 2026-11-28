"""Combina atributos categóricos, descripción y precio de cada zapatilla."""

import time
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import MinMaxScaler, OneHotEncoder, normalize

RAIZ = Path(__file__).resolve().parents[1]
ARTEFACTOS = RAIZ / "ml/artefactos"


def cargar_productos():
    ruta = RAIZ / "data/procesado/productos.csv"
    limite = time.monotonic() + 45 * 60
    while not ruta.is_file():
        restante = limite - time.monotonic()
        if restante <= 0:
            raise TimeoutError("productos.csv no llegó en 45 minutos.")
        print("Esperando productos.csv; revisión cada 2 minutos.", flush=True)
        time.sleep(min(120, restante))
    productos = pd.read_csv(ruta).sort_values("id").reset_index(drop=True)
    if productos.empty or not np.array_equal(productos["id"], np.arange(1, len(productos) + 1)):
        raise ValueError("Los ids de productos deben ser exactamente 1..N, sin repetirse.")
    return productos


def crear_atributos(productos):
    columnas = ["marca", "tipo", "color", "material"]
    codificador = OneHotEncoder(sparse_output=False, dtype=np.float32)
    categorias = codificador.fit_transform(productos[columnas].fillna("desconocido"))
    tfidf = TfidfVectorizer(stop_words="english", max_features=500, min_df=2,
                            dtype=np.float32)
    texto = tfidf.fit_transform(productos["descripcion"].fillna("")).toarray()
    precios = productos[["precio_soles"]].to_numpy(dtype=np.float32)
    if not np.isfinite(precios).all() or (precios < 0).any():
        raise ValueError("Los precios deben ser números no negativos y sin vacíos.")
    p = MinMaxScaler().fit_transform(precios)
    # El precio va como [p, 1 - p]: una sola columna, al normalizarla, valdría
    # siempre 1 y no aportaría nada. Con dos columnas, dos precios parecidos
    # apuntan en la misma dirección y el coseno lo detecta.
    precio = np.concatenate([p, 1 - p], axis=1)
    # Cada bloque aporta la misma norma, aunque tenga muchas más columnas.
    bloques = [normalize(bloque, norm="l2") for bloque in (categorias, texto, precio)]
    matriz = normalize(np.concatenate(bloques, axis=1), norm="l2").astype(np.float32)
    print(f"Columnas: categorías={categorias.shape[1]}, texto={texto.shape[1]}, precio=2")
    return matriz


def mostrar_vecinos(productos, matriz):
    for i in np.unique(np.linspace(0, len(productos) - 1, min(3, len(productos)), dtype=int)):
        similitudes = matriz @ matriz[i]
        similitudes[i] = -1
        vecinos = np.argsort(-similitudes, kind="stable")[:min(3, len(productos) - 1)]
        print(f"\n{productos.iloc[i]['nombre']}:")
        for j in vecinos:
            print(f"  {similitudes[j]:.4f}  {productos.iloc[j]['nombre']}")


def main():
    productos = cargar_productos()
    inicio = time.perf_counter()
    matriz = crear_atributos(productos)
    ARTEFACTOS.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(ARTEFACTOS / "atributos.npz", X=matriz)
    print(f"Guardado atributos.npz: {matriz.shape}, {matriz.dtype}")
    mostrar_vecinos(productos, matriz)
    print(f"Tiempo total atributos: {time.perf_counter() - inicio:.2f} s", flush=True)


if __name__ == "__main__":
    main()
