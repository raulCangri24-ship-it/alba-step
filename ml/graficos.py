"""Genera las figuras de resultados de Alba Step en español."""

import json
import textwrap
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from PIL import Image


RAIZ = Path(__file__).resolve().parents[1]
SALIDA = RAIZ / "ml/resultados/figuras"
NARANJA = "#BC4B20"
GRIS = "#68615B"
CLARO = "#DDD5CA"


def guardar(figura, nombre):
    figura.savefig(SALIDA / nombre, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(figura)
    print(f"Generada: {SALIDA / nombre}")


def barras_ndcg(metricas, nombre, titulo, destacados, comparar_hibridos=False):
    filas = metricas["modelos"]
    nombres_cortos = {
        "Línea base aleatoria": "Aleatoria",
        "Línea base de popularidad": "Popularidad",
        "Visual (ResNet50)": "Visual",
        "Atributos (TF-IDF y one-hot)": "Atributos",
        "Colaborativo (SVD)": "SVD",
        "Colaborativo (ALS)": "ALS",
        "Opiniones (TF-IDF y regresión logística)": "Opiniones",
        "Híbrido sin módulo visual": "Híbrido sin visual",
        "Híbrido completo": "Híbrido completo",
    }
    nombres = [nombres_cortos.get(f["modelo"], f["modelo"]) for f in filas]
    valores = [f["ndcg@5"] for f in filas]
    colores = [NARANJA if any(clave in f["modelo"].lower() for clave in destacados) else GRIS for f in filas]
    fig, ax = plt.subplots(figsize=(10, 5.5))
    posiciones = np.arange(len(nombres))
    ax.bar(posiciones, valores, color=colores, width=0.72)
    ax.set_xticks(posiciones, nombres, rotation=25, ha="right")
    ax.set_ylabel("NDCG@5")
    ax.set_title(titulo)
    ax.set_ylim(0, max(valores) * 1.22)
    ax.spines[["top", "right"]].set_visible(False)
    ax.grid(axis="y", color=CLARO, linewidth=0.7)
    ax.set_axisbelow(True)
    for x, y in zip(posiciones, valores):
        ax.text(x, y + max(valores) * 0.02, f"{y:.3f}".replace(".", ","), ha="center", va="bottom", fontsize=8)
    if comparar_hibridos:
        por_nombre = {f["modelo"]: f["ndcg@5"] for f in filas}
        sin_visual = por_nombre["Híbrido sin módulo visual"]
        completo = por_nombre["Híbrido completo"]
        resumen = f"Sin visual: {sin_visual:.3f}  ·  Completo: {completo:.3f}".replace(".", ",")
        ax.text(0.99, 0.97, resumen, transform=ax.transAxes,
                ha="right", va="top", color=NARANJA, fontsize=9)
    guardar(fig, nombre)


def figura_confusion(metricas):
    matriz = np.asarray(metricas["confusion_matrix"])
    etiquetas = ["Negativa", "Positiva"]
    fig, ax = plt.subplots(figsize=(5.6, 4.8))
    imagen = ax.imshow(matriz, cmap="Oranges")
    ax.set_xticks(range(2), etiquetas)
    ax.set_yticks(range(2), etiquetas)
    ax.set_xlabel("Predicción")
    ax.set_ylabel("Valor real")
    ax.set_title("Matriz de confusión de opiniones")
    for i in range(2):
        for j in range(2):
            ax.text(j, i, str(matriz[i, j]), ha="center", va="center",
                    color="white" if matriz[i, j] > matriz.max() * 0.55 else GRIS, fontsize=12)
    fig.colorbar(imagen, ax=ax, label="Número de reseñas", shrink=0.82)
    guardar(fig, "03_matriz_confusion_opiniones.png")


def figura_rejilla():
    datos = pd.read_csv(RAIZ / "ml/resultados/rejilla_hibrido_completo.csv")
    # Para cada par de pesos mostrados, se representa el mejor reparto evaluado
    # entre los pesos visual y de opiniones restantes.
    tabla = datos.pivot_table(index="w_atr", columns="w_colab", values="ndcg@5", aggfunc="max")
    fig, ax = plt.subplots(figsize=(8, 6))
    imagen = ax.imshow(tabla.to_numpy(), origin="lower", aspect="auto", cmap="Oranges")
    ax.set_xticks(np.arange(len(tabla.columns)), [f"{v:.1f}" for v in tabla.columns])
    ax.set_yticks(np.arange(len(tabla.index)), [f"{v:.1f}" for v in tabla.index])
    ax.set_xlabel("Peso colaborativo (ALS)")
    ax.set_ylabel("Peso de atributos")
    ax.set_title("NDCG@5 según los pesos del híbrido")
    ax.text(0.5, -0.15, "Cada celda muestra el máximo al variar los pesos visuales y de opiniones.",
            transform=ax.transAxes, ha="center", va="top", fontsize=8, color=GRIS)
    fig.colorbar(imagen, ax=ax, label="Mejor NDCG@5 para cada par", shrink=0.82)
    guardar(fig, "04_mapa_calor_pesos.png")


def figura_vecinos():
    ruta_vectores = RAIZ / "ml/artefactos/vectores.npy"
    ruta_productos = RAIZ / "data/procesado/productos.csv"
    if not ruta_vectores.is_file() or not ruta_productos.is_file():
        print("Omitida figura 05: faltan vectores.npy o data/procesado/productos.csv.")
        return
    productos = pd.read_csv(ruta_productos).sort_values("id").reset_index(drop=True)
    vectores = np.load(ruta_vectores)
    if len(productos) != len(vectores):
        raise ValueError("El número de productos no coincide con el de vectores visuales.")
    indices = np.unique(np.linspace(0, len(productos) - 1, 4, dtype=int))
    fig, ejes = plt.subplots(len(indices), 5, figsize=(16, 12))
    for fila, consulta in enumerate(indices):
        similitudes = vectores @ vectores[consulta]
        similitudes[consulta] = -np.inf
        vecinos = np.argsort(-similitudes, kind="stable")[:4]
        for columna, indice in enumerate([consulta, *vecinos]):
            pid = str(productos.iloc[indice]["pid"])
            ruta = RAIZ / "data/imagenes" / f"{pid}.jpg"
            with Image.open(ruta) as foto:
                ejes[fila, columna].imshow(foto.convert("RGB"))
            encabezado = "Consulta" if columna == 0 else f"Vecino {columna} · {similitudes[indice]:.2f}".replace(".", ",")
            nombre = textwrap.fill(str(productos.iloc[indice]["nombre"]), width=24)
            ejes[fila, columna].set_title(f"{encabezado}\n{nombre}", fontsize=7, pad=5)
            ejes[fila, columna].axis("off")
    fig.suptitle("Vecinos visuales más cercanos según ResNet50", fontsize=14)
    guardar(fig, "05_vecinos_visuales.png")


def main():
    SALIDA.mkdir(parents=True, exist_ok=True)
    with open(RAIZ / "ml/artefactos/metricas.json", encoding="utf-8") as archivo:
        barras_ndcg(json.load(archivo), "01_ndcg_tabla3.png", "Recomendación personalizada · Tabla 3",
                    destacados=("popularidad", "completo"))
    with open(RAIZ / "ml/artefactos/metricas_similares.json", encoding="utf-8") as archivo:
        barras_ndcg(json.load(archivo), "02_ndcg_tabla4.png", "Zapatillas similares · Tabla 4",
                    destacados=("sin módulo visual", "completo"), comparar_hibridos=True)
    with open(RAIZ / "ml/artefactos/metricas_opiniones.json", encoding="utf-8") as archivo:
        figura_confusion(json.load(archivo))
    figura_rejilla()
    figura_vecinos()


if __name__ == "__main__":
    plt.rcParams.update({"font.family": "DejaVu Sans", "axes.titleweight": "bold", "axes.labelcolor": GRIS,
                         "xtick.color": GRIS, "ytick.color": GRIS, "text.color": GRIS})
    main()
