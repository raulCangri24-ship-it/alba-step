"""Tabla 3 con negativos fijos y selección de pesos exclusivamente en val."""

import json

import numpy as np
import pandas as pd
from threadpoolctl import threadpool_limits

if __package__:
    from . import hibrido
    from .colaborativo import ARTEFACTOS, RESULTADOS, SEMILLA, cargar_datos, esperar_archivos
else:
    import hibrido
    from colaborativo import ARTEFACTOS, RESULTADOS, SEMILLA, cargar_datos, esperar_archivos

K = 5
N_NEGATIVOS = 99
# Se repite con 5 muestras de negativos y se promedia: con 83 usuarios una sola
# muestra es ruidosa.
SEMILLAS = [42, 43, 44, 45, 46]
NOMBRES = ["Línea base aleatoria", "Línea base de popularidad", "Visual (ResNet50)",
           "Atributos (TF-IDF y one-hot)", "Colaborativo (SVD)", "Colaborativo (ALS)",
           "Opiniones (TF-IDF y regresión logística)", "Híbrido sin módulo visual",
           "Híbrido completo"]
CLAVES_METRICAS = ["rmse", "mae", "precision@5", "recall@5", "ndcg@5", "accuracy", "f1"]


def pesos_unitarios(componente):
    return {f"w_{c}": float(c == componente) for c in hibrido.COMPONENTES}


def muestrear_negativos(productos, resenas, semilla):
    rng = np.random.default_rng(semilla)
    catalogo = productos["id"].to_numpy(dtype=int)
    usuarios = sorted(resenas.loc[resenas["usuario_3mas"], "usuario_id"].unique())
    vistos = resenas.groupby("usuario_id")["producto_id"].agg(set).to_dict()
    negativos = {}
    for usuario in usuarios:
        disponibles = catalogo[~np.isin(catalogo, list(vistos[usuario]))]
        if len(disponibles) < N_NEGATIVOS:
            raise ValueError(f"{usuario} tiene solo {len(disponibles)} negativos disponibles; se exigen 99.")
        negativos[usuario] = rng.choice(disponibles, N_NEGATIVOS, replace=False)
    return negativos


def preparar_casos(a, resenas, negativos, split, semilla):
    anteriores = ["train"] if split == "val" else ["train", "val"]
    historiales = (resenas[resenas["split"].isin(anteriores)]
                   .groupby("usuario_id")["producto_id"].agg(list).to_dict())
    objetivos = dict(tuple(resenas[resenas["split"].eq(split)].groupby("usuario_id")))
    if set(objetivos) != set(negativos) or not set(negativos).issubset(historiales):
        raise ValueError(f"Todos los usuarios 3+ deben tener historial y objetivos en {split}.")
    rng_orden = np.random.default_rng(semilla)
    rng_azar = np.random.default_rng(semilla)
    casos, filas = [], []
    for usuario in sorted(negativos):
        objetivo = objetivos[usuario]
        relevantes = np.unique(objetivo["producto_id"].to_numpy(dtype=int))
        candidatos = np.concatenate([relevantes, negativos[usuario]])
        # El desempate no debe revelar qué candidatos son relevantes.
        candidatos = rng_orden.permutation(candidatos)
        etiquetas = np.isin(candidatos, relevantes)
        comp = hibrido.componentes(a, historiales[usuario], usuario)
        pred_svd = hibrido.prediccion_svd(a, usuario)
        if pred_svd is None:
            raise ValueError(f"El usuario {usuario} del split {split} no tiene factores SVD de train.")
        azar = rng_azar.random(len(candidatos))
        casos.append({"usuario": usuario, "candidatos": candidatos, "relevantes": etiquetas,
                      "comp": {c: None if v is None else v[candidatos - 1] for c, v in comp.items()},
                      "azar": azar, "svd": pred_svd[candidatos - 1],
                      "productos_objetivo": objetivo["producto_id"].to_numpy(dtype=int),
                      "calificaciones": objetivo["calificacion"].to_numpy(dtype=float),
                      "prediccion_svd": pred_svd[objetivo["producto_id"].to_numpy(dtype=int) - 1]})
        filas.extend({"split": split, "semilla": semilla, "usuario_id": usuario, "orden": orden,
                      "producto_id": int(pid), "relevante": int(relevante)}
                     for orden, (pid, relevante) in enumerate(zip(candidatos, etiquetas)))
    pd.DataFrame(filas).to_csv(RESULTADOS / f"candidatos_{split}_{semilla}.csv", index=False)
    return casos


def casos_todas_semillas(a, productos, resenas, split):
    """Casos de evaluación para cada semilla de negativos, juntos (se promedian)."""
    casos = []
    for semilla in SEMILLAS:
        negativos = muestrear_negativos(productos, resenas, semilla)
        casos += preparar_casos(a, resenas, negativos, split, semilla)
    print(f"{split}: {len(casos) // len(SEMILLAS)} usuarios x {len(SEMILLAS)} muestras de 99 negativos.", flush=True)
    return casos


def metricas_ranking(scores, relevantes):
    top = np.argsort(-np.asarray(scores), kind="stable")[:K]
    aciertos = relevantes[top].astype(float)
    descuentos = 1 / np.log2(np.arange(2, len(top) + 2))
    n_relevantes = int(relevantes.sum())
    idcg = descuentos[:min(K, n_relevantes)].sum()
    return np.array([aciertos.sum() / K, aciertos.sum() / n_relevantes,
                     float(aciertos @ descuentos) / idcg])


def evaluar_ranking(casos, pesos=None, modelo=None, popularidad=None, detalle=None):
    valores = []
    for caso in casos:
        if pesos is not None:
            scores = hibrido.puntaje(caso["comp"], pesos)
            if scores is None:
                scores = caso["azar"]
        elif modelo == "popularidad":
            scores = popularidad[caso["candidatos"] - 1]
        else:
            scores = caso[modelo]
        if not np.isfinite(scores).all():
            raise ValueError("Hay puntajes no finitos en la evaluación.")
        metrica = metricas_ranking(scores, caso["relevantes"])
        valores.append(metrica)
        if detalle is not None:
            detalle.append({"usuario_id": caso["usuario"], "precision@5": metrica[0],
                            "recall@5": metrica[1], "ndcg@5": metrica[2]})
    promedio = np.mean(valores, axis=0)
    return dict(zip(["precision@5", "recall@5", "ndcg@5"], map(float, promedio)))


def rejilla_pesos(sin_visual=False):
    for vis in ([0] if sin_visual else range(11)):
        for atr in range(11 - vis):
            for colab in range(11 - vis - atr):
                sent = 10 - vis - atr - colab
                yield dict(zip(["w_vis", "w_atr", "w_colab", "w_sent"],
                               [vis / 10, atr / 10, colab / 10, sent / 10]))


def buscar_pesos(casos, sin_visual=False):
    mejor_peso, mejor_ndcg = None, -1.0
    filas = []
    for pesos in rejilla_pesos(sin_visual):
        metricas = evaluar_ranking(casos, pesos=pesos)
        filas.append({**pesos, **metricas})
        if metricas["ndcg@5"] > mejor_ndcg:
            mejor_peso, mejor_ndcg = pesos, metricas["ndcg@5"]
    nombre = "sin_visual" if sin_visual else "completo"
    pd.DataFrame(filas).to_csv(RESULTADOS / f"rejilla_hibrido_{nombre}.csv", index=False)
    print(f"Mejor híbrido {nombre}: NDCG@5 val={mejor_ndcg:.6f}, {mejor_peso}", flush=True)
    return mejor_peso, mejor_ndcg


def puntajes_popularidad(productos, train):
    conteos = train.groupby("producto_id").size().reindex(productos["id"], fill_value=0).to_numpy()
    ventas = productos["ventas_stockx"].fillna(0).rank(method="dense").to_numpy()
    # La fracción solo desempata: nunca supera una reseña de diferencia.
    return conteos + ventas / (len(productos) + 1)


def metricas_calificacion(casos, train):
    medias = train.groupby("producto_id")["calificacion"].mean().to_dict()
    global_train = float(train["calificacion"].mean())
    rng = np.random.default_rng(SEMILLA)
    filas = []
    for caso in casos:
        for pid, real, svd in zip(caso["productos_objetivo"], caso["calificaciones"], caso["prediccion_svd"]):
            filas.append({"usuario_id": caso["usuario"], "producto_id": int(pid),
                          "calificacion": float(real), "aleatorio": float(rng.uniform(1, 5)),
                          "popularidad": medias.get(int(pid), global_train), "svd": float(svd)})
    predicciones = pd.DataFrame(filas)
    predicciones.to_csv(RESULTADOS / "predicciones_calificaciones_test.csv", index=False)
    resultado = {}
    for clave in ("aleatorio", "popularidad", "svd"):
        error = predicciones[clave] - predicciones["calificacion"]
        resultado[clave] = {"rmse": float(np.sqrt(np.mean(error ** 2))),
                            "mae": float(np.mean(np.abs(error)))}
    return resultado


def escribir_tabla(filas, pesos_completo, pesos_sin_visual, delta, n_usuarios):
    lineas = ["# Tabla 3. Evaluación de los modelos", "",
              "| Modelo | RMSE | MAE | P@5 | R@5 | NDCG@5 | Accuracy | F1 |",
              "|---|---:|---:|---:|---:|---:|---:|---:|"]
    for fila in filas:
        valores = ["—" if fila[c] is None else f"{fila[c]:.3f}" for c in CLAVES_METRICAS]
        lineas.append("| " + " | ".join([fila["modelo"], *valores]) + " |")
    lineas += ["", f"ΔNDCG@5 (completo − sin visual): **{delta:.3f}**.", "",
               "Pesos (visual, atributos, colaborativo, opiniones), elegidos en validación:", "",
               f"- Híbrido completo: {tuple(pesos_completo.values())}.",
               f"- Híbrido sin módulo visual: {tuple(pesos_sin_visual.values())}.", "",
               f"Usuarios evaluados en test: {n_usuarios}. K = {K}; 99 negativos por usuario, promedio de 5 muestras (semillas 42-46).",
               "", "RMSE/MAE usan las calificaciones de test. Los guiones indican métricas que no aplican "
               "o, para Accuracy/F1, un archivo de métricas de opiniones todavía ausente.",
               "El orden de candidatos se mezcla al azar para desempatar sin favorecer a los relevantes.",
               "Colaborativo (SVD) ordena por la calificación predicha; Colaborativo (ALS) es el componente colaborativo del híbrido."]
    (RESULTADOS / "tabla3.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")


def main():
    productos, resenas = cargar_datos()
    RESULTADOS.mkdir(parents=True, exist_ok=True)
    ARTEFACTOS.mkdir(parents=True, exist_ok=True)
    esperar_archivos([ARTEFACTOS / n for n in
                      ("vectores.npy", "atributos.npz", "sentimiento.csv", "colab.npz", "als.npz")], minutos=60)
    # El ETL puede haber regenerado los ids mientras esperábamos los otros módulos.
    productos, resenas = cargar_datos()
    ruta_pesos = ARTEFACTOS / "pesos.json"
    if not ruta_pesos.exists():
        # Artefactos exige este archivo al cargar; se reemplaza tras la búsqueda en val.
        ruta_pesos.write_text(json.dumps({f"w_{c}": 0.25 for c in hibrido.COMPONENTES}), encoding="utf-8")
    a = hibrido.Artefactos()
    if len(a.vis) != len(productos) or len(a.atr) != len(productos):
        raise ValueError("Los artefactos visuales y de atributos no corresponden al catálogo actual.")
    # Entrenamiento = train de los usuarios evaluados + TODAS las reseñas de usuarios
    # con 1-2 reseñas (no se evalúan, pero enseñan qué zapatillas gustan).
    train = resenas[resenas["split"].isin(["train", ""])]
    if (set(a.fila_usuario) != set(train["usuario_id"])
            or set(np.flatnonzero(a.col_producto >= 0) + 1) != set(train["producto_id"])
            or set(a.fila_als) != set(train["usuario_id"])
            or set(np.flatnonzero(a.col_als >= 0) + 1) != set(train["producto_id"])):
        raise ValueError("Los ids colaborativos no corresponden a train. Ejecuta colaborativo.py otra vez.")
    with threadpool_limits(limits=1, user_api="blas"):
        val = casos_todas_semillas(a, productos, resenas, "val")
        pesos_completo, ndcg_completo = buscar_pesos(val)
        pesos_sin_visual, ndcg_sin_visual = buscar_pesos(val, sin_visual=True)
        ruta_pesos.write_text(json.dumps(pesos_completo, indent=2) + "\n", encoding="utf-8")
        # Test se abre después de fijar los pesos; puntaje siempre los recibe explícitos.
        test = casos_todas_semillas(a, productos, resenas, "test")
        popularidad = puntajes_popularidad(productos, train)
        configuraciones = [{"modelo": "azar"}, {"modelo": "popularidad", "popularidad": popularidad},
                           {"pesos": pesos_unitarios("vis")}, {"pesos": pesos_unitarios("atr")},
                           {"modelo": "svd"}, {"pesos": pesos_unitarios("colab")},
                           {"pesos": pesos_unitarios("sent")}, {"pesos": pesos_sin_visual},
                           {"pesos": pesos_completo}]
        filas = []
        for numero, (nombre, opciones) in enumerate(zip(NOMBRES, configuraciones), start=1):
            detalle = []
            ranking = evaluar_ranking(test, **opciones, detalle=detalle)
            fila = {"modelo": nombre, **{c: None for c in CLAVES_METRICAS}, **ranking}
            filas.append(fila)
            pd.DataFrame(detalle).to_csv(RESULTADOS / f"ranking_test_{numero}.csv", index=False)
    # RMSE/MAE: una sola vez por reseña (los casos de la primera semilla).
    calificacion = metricas_calificacion(test[: len(test) // len(SEMILLAS)], train)
    for indice, clave in [(0, "aleatorio"), (1, "popularidad"), (4, "svd")]:
        filas[indice].update(calificacion[clave])
    ruta_opiniones = ARTEFACTOS / "metricas_opiniones.json"
    if ruta_opiniones.exists():
        opiniones = json.loads(ruta_opiniones.read_text())
        filas[6].update({c: float(opiniones[c]) for c in ("accuracy", "f1")})
    else:
        print("metricas_opiniones.json ausente: Accuracy y F1 quedan en null.", flush=True)
    delta = filas[8]["ndcg@5"] - filas[7]["ndcg@5"]
    metricas = {"modelos": filas,
                "pesos": {"hibrido_completo": pesos_completo, "hibrido_sin_visual": pesos_sin_visual},
                "ndcg@5_validacion": {"hibrido_completo": ndcg_completo, "hibrido_sin_visual": ndcg_sin_visual},
                "delta_ndcg5": delta, "n_usuarios": len(test) // len(SEMILLAS),
                "n_negativos": N_NEGATIVOS, "semillas_negativos": SEMILLAS, "k": K}
    (ARTEFACTOS / "metricas.json").write_text(json.dumps(metricas, ensure_ascii=False, indent=2,
                                                       allow_nan=False) + "\n", encoding="utf-8")
    escribir_tabla(filas, pesos_completo, pesos_sin_visual, delta, len(test) // len(SEMILLAS))
    print((RESULTADOS / "tabla3.md").read_text(), flush=True)


if __name__ == "__main__":
    main()
