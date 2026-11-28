"""Evaluación de "Zapatillas similares" con etiquetas reales (Tabla 4).

Pregunta: dada una zapatilla, ¿el modelo pone en su top 5 otras versiones del
MISMO modelo (columna `modelo` de StockX, p. ej. "Nike Air Max 90" en otro
colorway)? A diferencia de la Tabla 3, aquí la respuesta correcta viene del
dataset y no de la unión semisintética con Amazon, así que mide de forma justa
el aporte de la imagen.

Se ordena TODO el catálogo (sin muestreo de negativos) excluyendo la propia
zapatilla. Relevantes = las demás zapatillas con el mismo `modelo`.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))
from ml import hibrido  # noqa: E402

K = 5


def metricas(scores, relevantes):
    """P@5, R@5 y NDCG@5 con relevancia binaria."""
    top = np.argsort(-scores, kind="stable")[:K]
    aciertos = relevantes[top].astype(float)
    descuentos = 1 / np.log2(np.arange(2, K + 2))
    idcg = descuentos[: min(K, int(relevantes.sum()))].sum()
    return aciertos.sum() / K, aciertos.sum() / relevantes.sum(), float(aciertos @ descuentos) / idcg


def main():
    productos = pd.read_csv(RAIZ / "data/procesado/productos.csv").sort_values("id")
    a = hibrido.Artefactos()
    modelo = productos["modelo"].fillna("").to_numpy()
    rng = np.random.default_rng(42)
    popularidad = productos["ventas_stockx"].to_numpy(dtype=float)

    consultas = [i for i in range(len(productos)) if modelo[i] and (modelo == modelo[i]).sum() >= 2]
    # Validación y prueba separadas POR MODELO (un mismo modelo no cae en las dos).
    modelos = sorted({modelo[i] for i in consultas})
    en_val = set(rng.permutation(modelos)[: len(modelos) // 2])
    val = [i for i in consultas if modelo[i] in en_val]
    test = [i for i in consultas if modelo[i] not in en_val]

    # Componentes de cada consulta (se calculan una vez).
    comp = {i: hibrido.componentes(a, [i + 1]) for i in consultas}
    azar = {i: rng.random(len(productos)) for i in consultas}

    def evaluar(lista, puntajes):
        valores = []
        for i in lista:
            relevantes = modelo == modelo[i]
            relevantes[i] = False
            scores = puntajes(i).copy()
            scores[i] = -np.inf                       # nunca recomendarse a sí misma
            valores.append(metricas(scores, relevantes))
        return np.mean(valores, axis=0)

    def con_pesos(pesos):
        return lambda i: hibrido.puntaje(comp[i], pesos)

    def rejilla(sin_visual):
        """Pesos (vis, atr, sent) con paso 0,1 elegidos por NDCG@5 en validación."""
        mejor, mejor_ndcg = None, -1
        for vis in ([0] if sin_visual else range(11)):
            for atr in range(11 - vis):
                pesos = {"w_vis": vis / 10, "w_atr": atr / 10, "w_colab": 0, "w_sent": (10 - vis - atr) / 10}
                ndcg = evaluar(val, con_pesos(pesos))[2]
                if ndcg > mejor_ndcg:
                    mejor, mejor_ndcg = pesos, ndcg
        return mejor

    pesos_sin_visual, pesos_completo = rejilla(True), rejilla(False)
    configs = {
        "Línea base aleatoria": lambda i: azar[i],
        "Línea base de popularidad": lambda i: popularidad,
        "Visual (ResNet50)": con_pesos({"w_vis": 1, "w_atr": 0, "w_colab": 0, "w_sent": 0}),
        "Atributos (TF-IDF y one-hot)": con_pesos({"w_vis": 0, "w_atr": 1, "w_colab": 0, "w_sent": 0}),
        "Opiniones (TF-IDF y regresión logística)": con_pesos({"w_vis": 0, "w_atr": 0, "w_colab": 0, "w_sent": 1}),
        "Híbrido sin módulo visual": con_pesos(pesos_sin_visual),
        "Híbrido completo": con_pesos(pesos_completo),
    }
    filas = []
    for nombre, puntajes in configs.items():
        p, r, n = evaluar(test, puntajes)
        filas.append({"modelo": nombre, "precision@5": p, "recall@5": r, "ndcg@5": n})
    delta = filas[-1]["ndcg@5"] - filas[-2]["ndcg@5"]

    lineas = ["# Tabla 4. Zapatillas similares: recuperar el mismo modelo (etiquetas reales)", "",
              "| Modelo | P@5 | R@5 | NDCG@5 |", "|---|---:|---:|---:|"]
    lineas += [f"| {f['modelo']} | {f['precision@5']:.3f} | {f['recall@5']:.3f} | {f['ndcg@5']:.3f} |" for f in filas]
    lineas += ["", f"ΔNDCG@5 (completo − sin visual): **{delta:.3f}**.", "",
               f"Pesos (visual, atributos, opiniones) elegidos en validación: completo {tuple(pesos_completo[c] for c in ('w_vis', 'w_atr', 'w_sent'))}, "
               f"sin visual {tuple(pesos_sin_visual[c] for c in ('w_vis', 'w_atr', 'w_sent'))}.", "",
               f"Prueba: {len(test)} consultas; validación: {len(val)} (separadas por modelo).",
               f"Total: {len(consultas)} zapatillas que tienen al menos otra versión del mismo modelo "
               f"({productos['modelo'].nunique()} modelos distintos). Se ordena todo el catálogo ({len(productos)}).",
               "Relevante = otra zapatilla con el mismo `modelo` en StockX (dato real, no sintético)."]
    salida = RAIZ / "ml/resultados"
    salida.mkdir(exist_ok=True)
    (salida / "tabla4_similares.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")
    (RAIZ / "ml/artefactos/metricas_similares.json").write_text(
        json.dumps({"consultas_test": len(test), "consultas_val": len(val), "k": K, "modelos": filas,
                    "pesos_completo": pesos_completo, "pesos_sin_visual": pesos_sin_visual, "delta_ndcg5": delta}, ensure_ascii=False, indent=2) + "\n")
    # La tienda usa estos pesos en el bloque "Zapatillas similares" de la ficha.
    (RAIZ / "ml/artefactos/pesos_similares.json").write_text(json.dumps(pesos_completo, indent=2) + "\n")
    print("\n".join(lineas))


if __name__ == "__main__":
    main()
