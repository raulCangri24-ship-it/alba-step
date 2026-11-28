"""Descarga Amazon Shoe Reviews (Hugging Face) a data/raw/ con los nombres que usa el ETL.

Uso: .venv/bin/python ml/etl/descargar_amazon.py
"""
from pathlib import Path

import requests

BASE = "https://huggingface.co/datasets/mesmalif/amazon-shoe-reviews/resolve/main/data/"
ARCHIVOS = {
    "amz_train.parquet": "train-00000-of-00001-773a6739a0a31a7a.parquet",
    "amz_test.parquet": "test-00000-of-00001-55b7802d6735ea3e.parquet",
}
DESTINO = Path(__file__).resolve().parents[2] / "data/raw"

DESTINO.mkdir(parents=True, exist_ok=True)
for local, remoto in ARCHIVOS.items():
    respuesta = requests.get(BASE + remoto, timeout=120)
    respuesta.raise_for_status()
    (DESTINO / local).write_bytes(respuesta.content)
    print(f"{local}: {len(respuesta.content) / 1e6:.1f} MB")
