"""Modelo híbrido de Alba Step (Ecuación 13 del informe).

score(u, i) = w_vis * vis + w_atr * atr + w_colab * colab + w_sent * sent

Este archivo lo usan la evaluación (ml/) y la tienda (api/): así lo que se mide
en la Tabla 3 es exactamente lo que se ve en la web.

Todo se normaliza a [0, 1]:
- vis y atr: coseno entre vectores no negativos (ResNet50 después de ReLU y
  atributos one-hot/TF-IDF/precio), ya están en [0, 1].
- colab: puntaje de ALS (filtrado colaborativo implícito) escalado a [0, 1]
  entre todos los productos. Se usa ALS y no SVD para ordenar porque la matriz
  usuario-producto es muy dispersa (regla del informe). SVD se mantiene para
  predecir calificaciones (RMSE y MAE), ver prediccion_svd().
- sent: promedio de P(positivo) de las reseñas del producto.

Si un componente no existe (usuario sin historial en SVD, producto sin reseñas),
su peso se reparte entre los demás. Eso es lo que mitiga el arranque en frío.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd

ARTEFACTOS = Path(__file__).resolve().parent / "artefactos"
COMPONENTES = ["vis", "atr", "colab", "sent"]


class Artefactos:
    """Carga una sola vez lo que produce el entrenamiento (ver docs/CONTRATO_DATOS.md)."""

    def __init__(self, carpeta=ARTEFACTOS):
        carpeta = Path(carpeta)
        self.vis = np.load(carpeta / "vectores.npy")             # (N, 2048), filas con norma 1
        self.atr = np.load(carpeta / "atributos.npz")["X"]       # (N, d), filas con norma 1
        n = self.vis.shape[0]

        # Factores del SVD exportados como números (sin depender de Surprise)
        c = np.load(carpeta / "colab.npz", allow_pickle=True)
        self.mu, self.bu, self.bi = float(c["mu"]), c["bu"], c["bi"]
        self.pu, self.qi = c["pu"], c["qi"]
        self.fila_usuario = {str(u): k for k, u in enumerate(c["usuarios"])}
        self.col_producto = np.full(n, -1)                       # producto -> columna en qi/bi
        for k, pid in enumerate(c["productos"]):
            self.col_producto[int(pid) - 1] = k

        # Factores de ALS (los que ordenan en el híbrido)
        als = np.load(carpeta / "als.npz", allow_pickle=True)
        self.als_u, self.als_i = als["user_factors"], als["item_factors"]
        self.fila_als = {str(u): k for k, u in enumerate(als["usuarios"])}
        self.col_als = np.full(n, -1)
        for k, pid in enumerate(als["productos"]):
            self.col_als[int(pid) - 1] = k

        s = pd.read_csv(carpeta / "sentimiento.csv")
        self.sent = np.full(n, float(s["sentimiento"].mean()))   # sin reseñas = promedio global
        self.sent[s["producto_id"].to_numpy() - 1] = s["sentimiento"].to_numpy()

        self.pesos = json.loads((carpeta / "pesos.json").read_text())             # Tabla 3: "para ti"
        ruta = carpeta / "pesos_similares.json"                                   # Tabla 4: "similares"
        self.pesos_similares = json.loads(ruta.read_text()) if ruta.exists() else {**self.pesos, "w_colab": 0}


def _parecido(matriz, historial):
    """Similitud promedio de cada producto con los productos del historial (índices 0..N-1)."""
    if len(historial) == 0:
        return None
    return np.clip(matriz @ matriz[historial].mean(axis=0), 0, 1)


def _colab(a, usuario):
    """Puntaje ALS del usuario para todos los productos, escalado a [0, 1] (min-max)."""
    fila = a.fila_als.get(str(usuario))
    if fila is None:
        return None
    ok = a.col_als >= 0
    crudo = a.als_i[a.col_als[ok]] @ a.als_u[fila]
    pred = np.full(len(a.col_als), crudo.min())          # sin factor = el mínimo
    pred[ok] = crudo
    rango = pred.max() - pred.min()
    return (pred - pred.min()) / rango if rango > 0 else np.zeros_like(pred)


def prediccion_svd(a, usuario):
    """Calificación predicha por SVD (1 a 5) para todos los productos; None si no se conoce al usuario."""
    fila = a.fila_usuario.get(str(usuario))
    if fila is None:
        return None
    pred = np.full(len(a.col_producto), a.mu + a.bu[fila])
    ok = a.col_producto >= 0
    cols = a.col_producto[ok]
    pred[ok] += a.bi[cols] + a.qi[cols] @ a.pu[fila]
    return np.clip(pred, 1, 5)


def componentes(a, historial, usuario=None):
    """Los cuatro puntajes (o None si no aplica) para todos los productos.

    historial: ids de producto (1..N) con los que el usuario interactuó, o el que está viendo.
    usuario: id de usuario conocido por el SVD (None si es anónimo).
    """
    idx = np.array([h - 1 for h in historial], dtype=int)
    return {
        "vis": _parecido(a.vis, idx),
        "atr": _parecido(a.atr, idx),
        "colab": _colab(a, usuario) if usuario is not None else None,
        "sent": a.sent,
    }


def puntaje(comp, pesos):
    """Ecuación 13 con los pesos renormalizados a los componentes disponibles."""
    usados = {c: pesos[f"w_{c}"] for c in COMPONENTES if comp[c] is not None and pesos[f"w_{c}"] > 0}
    total = sum(usados.values())
    if total == 0:
        return None
    return sum(w / total * comp[c] for c, w in usados.items())


def recomendar(a, historial, usuario=None, k=5, excluir=(), pesos=None):
    """Top-k productos (ids 1..N) con sus componentes, para la tienda y la evaluación."""
    pesos = pesos or a.pesos
    comp = componentes(a, historial, usuario)
    score = puntaje(comp, pesos)
    if score is None:
        return []
    score = score.copy()
    for pid in list(historial) + list(excluir):
        score[pid - 1] = -1                                   # no recomendar lo ya visto
    top = np.argsort(-score)[:k]
    # Solo se informan los componentes que de verdad entraron al puntaje (peso > 0),
    # para que el "motivo" que muestra la tienda sea honesto.
    usados = [c for c in COMPONENTES if comp[c] is not None and pesos[f"w_{c}"] > 0]
    return [
        {"id": int(i) + 1, "score": round(float(score[i]), 4),
         **{c: (round(float(comp[c][i]), 4) if c in usados else None) for c in COMPONENTES}}
        for i in top
    ]
