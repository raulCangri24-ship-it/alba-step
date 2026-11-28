"""Entrena SVD y ALS usando únicamente las interacciones de train."""

import os

# Evita que BLAS abra muchos hilos para matrices pequeñas.
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")

import time
from itertools import product
from pathlib import Path

import numpy as np
import pandas as pd
from implicit.als import AlternatingLeastSquares
from scipy.sparse import csr_matrix
from surprise import Dataset, Reader, SVD, accuracy
from threadpoolctl import threadpool_limits

RAIZ = Path(__file__).resolve().parents[1]
ARTEFACTOS = RAIZ / "ml/artefactos"
RESULTADOS = RAIZ / "ml/resultados"
SEMILLA = 42


def esperar_archivos(rutas, minutos=45):
    """El ETL y los otros módulos pueden estar ejecutándose en paralelo."""
    limite = time.monotonic() + minutos * 60
    while True:
        faltan = [str(ruta) for ruta in rutas if not ruta.is_file()]
        if not faltan:
            return
        restante = limite - time.monotonic()
        if restante <= 0:
            raise TimeoutError("No llegaron estos archivos: " + ", ".join(faltan))
        print("Esperando (revisión cada 2 min): " + ", ".join(faltan), flush=True)
        time.sleep(min(120, restante))


def cargar_datos():
    rutas = [RAIZ / "data/procesado" / f"{nombre}.csv"
             for nombre in ("productos", "resenas")]
    esperar_archivos(rutas)
    productos = pd.read_csv(rutas[0]).sort_values("id").reset_index(drop=True)
    resenas = pd.read_csv(rutas[1], dtype={"usuario_id": str, "split": str})
    resenas["split"] = resenas["split"].fillna("")
    resenas["usuario_3mas"] = (
        resenas["usuario_3mas"].astype(str).str.lower().isin(["true", "1", "1.0"])
    )
    if not np.array_equal(productos["id"], np.arange(1, len(productos) + 1)):
        raise ValueError("El contrato requiere productos con ids consecutivos 1..N.")
    if resenas["usuario_id"].isna().any():
        raise ValueError("Hay reseñas sin usuario_id.")
    if not resenas["producto_id"].isin(productos["id"]).all():
        raise ValueError("Hay reseñas con productos fuera del catálogo actual.")
    if not resenas["calificacion"].isin([1, 2, 3, 4, 5]).all():
        raise ValueError("Las calificaciones deben estar entre 1 y 5.")
    for split in ("train", "val", "test"):
        parte = resenas[resenas["split"].eq(split)]
        if parte.empty or not parte["usuario_3mas"].all():
            raise ValueError(f"Split {split} vacío o con usuarios fuera del protocolo.")
    return productos, resenas


def buscar_svd(trainset, validacion):
    mejor, mejor_rmse = None, float("inf")
    filas = []
    for factores, tasa, regularizacion in product([10, 20, 50], [0.005, 0.01], [0.02, 0.1]):
        modelo = SVD(n_factors=factores, lr_all=tasa, reg_all=regularizacion,
                     n_epochs=30, random_state=SEMILLA)
        modelo.fit(trainset)
        predicciones = modelo.test(validacion)
        rmse = accuracy.rmse(predicciones, verbose=False)
        mae = accuracy.mae(predicciones, verbose=False)
        filas.append({"n_factors": factores, "lr_all": tasa,
                      "reg_all": regularizacion, "n_epochs": 30,
                      "rmse_val": rmse, "mae_val": mae})
        print(f"SVD factores={factores}, lr={tasa}, reg={regularizacion}: "
              f"val RMSE={rmse:.6f}, MAE={mae:.6f}", flush=True)
        if rmse < mejor_rmse:
            mejor, mejor_rmse = modelo, rmse
    pd.DataFrame(filas).to_csv(RESULTADOS / "rejilla_svd.csv", index=False)
    return mejor


def exportar_svd(modelo):
    trainset = modelo.trainset
    usuarios = np.array([trainset.to_raw_uid(i) for i in range(trainset.n_users)], dtype=str)
    productos = np.array([int(trainset.to_raw_iid(i)) for i in range(trainset.n_items)])
    ruta = ARTEFACTOS / "colab.npz"
    np.savez_compressed(ruta, mu=float(trainset.global_mean), bu=modelo.bu,
                        bi=modelo.bi, pu=modelo.pu, qi=modelo.qi,
                        usuarios=usuarios, productos=productos)

    # Se comprueba el archivo exportado, sin ocultar errores con el recorte a 1..5.
    pares = list(trainset.all_ratings())
    rng = np.random.default_rng(SEMILLA)
    errores = []
    with np.load(ruta) as datos:
        for indice in rng.choice(len(pares), size=20, replace=len(pares) < 20):
            u, i, _ = pares[indice]
            reconstruida = (float(datos["mu"]) + datos["bu"][u] + datos["bi"][i]
                            + datos["qi"][i] @ datos["pu"][u])
            original = modelo.predict(str(datos["usuarios"][u]),
                                      int(datos["productos"][i]), clip=False).est
            errores.append(abs(reconstruida - original))
    if max(errores) > 1e-6:
        raise AssertionError(f"La exportación SVD difiere de Surprise: {max(errores)}")
    print(f"Exportación SVD: 20 pares correctos; error máximo={max(errores):.3g}", flush=True)
    return usuarios, productos


def entrenar_als(train, usuarios, productos):
    filas = {u: i for i, u in enumerate(usuarios)}
    columnas = {int(p): i for i, p in enumerate(productos)}
    # Cada reseña aporta confianza; CSR suma los pares repetidos.
    confianza = (1 + 10 * train["calificacion"].to_numpy() / 5).astype(np.float32)
    matriz = csr_matrix((confianza, (train["usuario_id"].map(filas).to_numpy(),
                                      train["producto_id"].map(columnas).to_numpy())),
                        shape=(len(usuarios), len(productos)))
    modelo = AlternatingLeastSquares(factors=32, regularization=0.05,
                                     iterations=30, random_state=SEMILLA,
                                     num_threads=1)
    modelo.fit(matriz, show_progress=False)
    if modelo.user_factors.shape[0] != len(usuarios) or modelo.item_factors.shape[0] != len(productos):
        raise AssertionError("Los factores ALS no corresponden a la matriz usuario-producto.")
    np.savez_compressed(ARTEFACTOS / "als.npz", user_factors=modelo.user_factors,
                        item_factors=modelo.item_factors,
                        usuarios=usuarios, productos=productos)
    print(f"ALS entrenado: {matriz.shape[0]} usuarios, {matriz.shape[1]} productos.", flush=True)


def reportar_svd(modelo, resenas):
    metricas = []
    for split in ("val", "test"):
        parte = resenas[resenas["split"].eq(split)]
        predicciones = modelo.test(list(parte[["usuario_id", "producto_id", "calificacion"]]
                                       .itertuples(index=False, name=None)))
        rmse = accuracy.rmse(predicciones, verbose=False)
        mae = accuracy.mae(predicciones, verbose=False)
        metricas.append({"split": split, "rmse": rmse, "mae": mae, "n_resenas": len(parte)})
        salida = parte[["usuario_id", "producto_id", "calificacion"]].copy()
        salida["prediccion"] = [p.est for p in predicciones]
        salida.to_csv(RESULTADOS / f"predicciones_svd_{split}.csv", index=False)
        print(f"SVD {split}: RMSE={rmse:.6f}, MAE={mae:.6f} ({len(parte)} reseñas)", flush=True)
    pd.DataFrame(metricas).to_csv(RESULTADOS / "colaborativo_metricas.csv", index=False)


def main():
    _, resenas = cargar_datos()
    ARTEFACTOS.mkdir(parents=True, exist_ok=True)
    RESULTADOS.mkdir(parents=True, exist_ok=True)
    # Entrenamiento = train de los usuarios evaluados + TODAS las reseñas de usuarios
    # con 1-2 reseñas (no se evalúan, pero enseñan qué zapatillas gustan).
    train = resenas[resenas["split"].isin(["train", ""])]
    val = resenas[resenas["split"].eq("val")]
    columnas = ["usuario_id", "producto_id", "calificacion"]
    trainset = Dataset.load_from_df(train[columnas], Reader(rating_scale=(1, 5))).build_full_trainset()
    validacion = list(val[columnas].itertuples(index=False, name=None))
    with threadpool_limits(limits=1, user_api="blas"):
        modelo = buscar_svd(trainset, validacion)
        reportar_svd(modelo, resenas)
        usuarios, productos = exportar_svd(modelo)
        entrenar_als(train, usuarios, productos)
    print("Colaborativo terminado. No se reentrena con val ni test.", flush=True)


if __name__ == "__main__":
    main()
