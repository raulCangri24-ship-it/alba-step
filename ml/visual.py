"""Extrae un vector visual por zapatilla con ResNet50 preentrenada."""

import tempfile
import time
from pathlib import Path

import numpy as np
import pandas as pd
import torch
from PIL import Image
from torch import nn
from torchvision import transforms
from torchvision.models import ResNet50_Weights, resnet50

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
    productos = pd.read_csv(ruta, dtype={"pid": str}).sort_values("id").reset_index(drop=True)
    if productos.empty or not np.array_equal(productos["id"], np.arange(1, len(productos) + 1)):
        raise ValueError("Los ids de productos deben ser exactamente 1..N, sin repetirse.")
    return productos


def extraer_vectores(productos):
    dispositivo = torch.device("mps" if torch.backends.mps.is_available() else "cpu")
    print(f"Dispositivo: {dispositivo}", flush=True)
    # La caché temporal evita añadir los pesos descargados al repositorio.
    torch.hub.set_dir(str(Path(tempfile.gettempdir()) / "alba-step-torch"))
    modelo = resnet50(weights=ResNet50_Weights.IMAGENET1K_V2)
    modelo.fc = nn.Identity()
    modelo = modelo.to(dispositivo).eval()
    transformar = transforms.Compose([
        transforms.Resize(224),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])
    vectores = np.empty((len(productos), 2048), dtype=np.float32)
    with torch.no_grad():
        for inicio in range(0, len(productos), 64):
            imagenes = []
            for pid in productos["pid"].iloc[inicio:inicio + 64]:
                with Image.open(RAIZ / "data/imagenes" / f"{pid}.jpg") as imagen:
                    imagenes.append(transformar(imagen.convert("RGB")))
            lote = torch.stack(imagenes).to(dispositivo)
            vectores[inicio:inicio + len(imagenes)] = modelo(lote).cpu().numpy()
            print(f"Imágenes: {min(inicio + 64, len(productos))}/{len(productos)}", flush=True)
    normas = np.linalg.norm(vectores, axis=1, keepdims=True)
    if not np.isfinite(vectores).all() or (vectores < 0).any() or (normas == 0).any():
        raise ValueError("ResNet produjo vectores inválidos o vacíos.")
    return vectores / normas


def mostrar_vecinos(productos, vectores):
    # Se toman tres posiciones repartidas por el catálogo, sin incluirse a sí mismas.
    for i in np.unique(np.linspace(0, len(productos) - 1, min(3, len(productos)), dtype=int)):
        similitudes = vectores @ vectores[i]
        similitudes[i] = -1
        vecinos = np.argsort(-similitudes, kind="stable")[:min(3, len(productos) - 1)]
        print(f"\n{productos.iloc[i]['nombre']}:")
        for j in vecinos:
            print(f"  {similitudes[j]:.4f}  {productos.iloc[j]['nombre']}")


def main():
    productos = cargar_productos()
    inicio = time.perf_counter()
    vectores = extraer_vectores(productos)
    ARTEFACTOS.mkdir(parents=True, exist_ok=True)
    np.save(ARTEFACTOS / "vectores.npy", vectores)
    print(f"Guardado vectores.npy: {vectores.shape}, {vectores.dtype}")
    mostrar_vecinos(productos, vectores)
    print(f"Tiempo total visual: {time.perf_counter() - inicio:.2f} s", flush=True)


if __name__ == "__main__":
    main()
