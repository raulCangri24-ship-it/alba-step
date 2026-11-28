"""Clasifica opiniones y promedia P(positivo) sin usar los splits reservados."""

import json
import time
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import Pipeline
from threadpoolctl import threadpool_limits

RAIZ = Path(__file__).resolve().parents[1]
ARTEFACTOS = RAIZ / "ml/artefactos"
SEMILLA = 42


def cargar_resenas():
    rutas = [RAIZ / "data/procesado" / f"{nombre}.csv" for nombre in ("productos", "resenas")]
    limite = time.monotonic() + 45 * 60
    while not all(ruta.is_file() for ruta in rutas):
        restante = limite - time.monotonic()
        if restante <= 0:
            raise TimeoutError("Los CSV de entrada no llegaron en 45 minutos.")
        print("Esperando productos.csv y resenas.csv; revisión cada 2 minutos.", flush=True)
        time.sleep(min(120, restante))
    productos = pd.read_csv(rutas[0]).sort_values("id")
    if productos.empty or not np.array_equal(productos["id"], np.arange(1, len(productos) + 1)):
        raise ValueError("Los ids de productos deben ser exactamente 1..N, sin repetirse.")
    resenas = pd.read_csv(rutas[1], dtype={"split": str})
    if not resenas["producto_id"].isin(productos["id"]).all():
        raise ValueError("Hay reseñas con producto_id fuera del catálogo actual.")
    frecuentes = resenas["usuario_3mas"].astype(str).str.strip().str.lower().isin(["true", "1", "1.0"])
    split = resenas["split"].fillna("").str.strip().str.lower()
    excluidas = frecuentes & split.isin(["val", "test"])
    # Se aplica el mismo filtro al entrenamiento y al promedio final por producto.
    permitidas = resenas.loc[~excluidas].copy()
    # Muchos títulos de Amazon son literalmente "Five Stars" o "One Star": eso es la
    # calificación escrita, no una opinión. Se quita para que el modelo no haga trampa.
    permitidas["texto"] = (permitidas["texto"].fillna("")
                           .str.replace(r"\b(one|two|three|four|five|[1-5])\s+stars?\b", " ",
                                        case=False, regex=True))
    permitidas["sentimiento"] = pd.to_numeric(permitidas["sentimiento"], errors="raise")
    etiquetadas = permitidas["sentimiento"].dropna()
    if not etiquetadas.isin([0, 1]).all() or etiquetadas.nunique() != 2:
        raise ValueError("Se necesitan etiquetas de sentimiento 0 y 1 (o vacías para calificación 3).")
    print(f"Reseñas permitidas: {len(permitidas)}; excluidas val/test: {int(excluidas.sum())}", flush=True)
    return permitidas


def entrenar(permitidas):
    datos = permitidas.dropna(subset=["sentimiento"])
    x_train, x_test, y_train, y_test = train_test_split(
        datos["texto"], datos["sentimiento"].astype(int),
        test_size=0.2, stratify=datos["sentimiento"], random_state=SEMILLA,
    )
    if y_train.value_counts().min() < 5:
        raise ValueError("La validación de 5 folds necesita al menos 5 reseñas de cada clase en train.")
    modelo = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=2, max_features=20000,
                                  sublinear_tf=True)),
        ("clasificador", LogisticRegression(max_iter=1000, random_state=SEMILLA)),
    ])
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEMILLA)
    busqueda = GridSearchCV(modelo, {"clasificador__C": [0.5, 1, 2, 4]},
                            cv=folds, scoring="f1", n_jobs=1, error_score="raise")
    # El vocabulario también se aprende dentro de cada fold para evitar filtraciones.
    print(f"Entrenando con {len(y_train)} reseñas; prueba: {len(y_test)}.", flush=True)
    with threadpool_limits(limits=1):
        busqueda.fit(x_train, y_train)
    modelo = busqueda.best_estimator_
    prediccion = modelo.predict(x_test)
    metricas = {
        "accuracy": float(accuracy_score(y_test, prediccion)),
        "f1": float(f1_score(y_test, prediccion, pos_label=1)),
        "confusion_matrix": confusion_matrix(y_test, prediccion, labels=[0, 1]).tolist(),
        "confusion_matrix_labels": [0, 1],
        "n_train": len(y_train),
        "n_test": len(y_test),
        "C": float(busqueda.best_params_["clasificador__C"]),
        "f1_cv_por_C": {str(parametros["clasificador__C"]): float(f1)
                        for parametros, f1 in zip(busqueda.cv_results_["params"],
                                                   busqueda.cv_results_["mean_test_score"])},
    }
    palabras = modelo.named_steps["tfidf"].get_feature_names_out()
    coeficientes = modelo.named_steps["clasificador"].coef_[0]
    orden = np.argsort(coeficientes)
    for nombre, indices in (("palabras_positivas", orden[-10:][::-1]),
                            ("palabras_negativas", orden[:10])):
        metricas[nombre] = [{"termino": str(palabras[i]), "coeficiente": float(coeficientes[i])}
                            for i in indices]
    return modelo, metricas


def promediar_sentimiento(modelo, permitidas):
    clase_positiva = list(modelo.classes_).index(1)
    probabilidades = np.empty(len(permitidas), dtype=np.float64)
    # Los lotes evitan mantener todos los bigramas del catálogo en memoria.
    for inicio in range(0, len(permitidas), 4096):
        probabilidades[inicio:inicio + 4096] = modelo.predict_proba(
            permitidas["texto"].iloc[inicio:inicio + 4096]
        )[:, clase_positiva]
    valores = pd.DataFrame({"producto_id": permitidas["producto_id"].to_numpy(dtype=int),
                            "sentimiento": probabilidades})
    return valores.groupby("producto_id", as_index=False, sort=True)["sentimiento"].mean()


def main():
    permitidas = cargar_resenas()
    inicio = time.perf_counter()
    modelo, metricas = entrenar(permitidas)
    sentimiento = promediar_sentimiento(modelo, permitidas)
    metricas["n_resenas_promediadas"] = len(permitidas)
    metricas["tiempo_segundos"] = round(time.perf_counter() - inicio, 2)
    ARTEFACTOS.mkdir(parents=True, exist_ok=True)
    sentimiento.to_csv(ARTEFACTOS / "sentimiento.csv", index=False)
    (ARTEFACTOS / "metricas_opiniones.json").write_text(
        json.dumps(metricas, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
    )
    print(f"Accuracy: {metricas['accuracy']:.6f}; F1 positivo: {metricas['f1']:.6f}; C: {metricas['C']}")
    print(f"Matriz de confusión (filas reales, columnas predichas; orden 0, 1): {metricas['confusion_matrix']}")
    print("Términos positivos:", ", ".join(p["termino"] for p in metricas["palabras_positivas"]))
    print("Términos negativos:", ", ".join(p["termino"] for p in metricas["palabras_negativas"]))
    print(f"Guardado sentimiento.csv: {sentimiento.shape}")
    print(f"Tiempo total opiniones: {metricas['tiempo_segundos']:.2f} s", flush=True)


if __name__ == "__main__":
    main()
