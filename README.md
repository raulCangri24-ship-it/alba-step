# Alba Step

Tienda web de zapatillas con un **sistema de recomendación híbrido**: similitud visual (ResNet50), atributos (one-hot + TF-IDF + precio), filtrado colaborativo (SVD) y análisis de opiniones (TF-IDF + regresión logística).

Proyecto académico del curso **Sistemas Inteligentes y Machine Learning** (UPN).

- **Tienda:** Next.js (React) + Tailwind, en `web/`
- **API:** FastAPI + PostgreSQL, en `api/`
- **Machine learning:** Python, en `ml/`
- **Documentación:** `docs/`. Empieza por `docs/NOTAS_DEFENSA.md`

## Quiero ver la tienda funcionando

Sin programar ni entrenar nada (Windows o Mac, ~15 min): sigue [`docs/ABRIR_LA_TIENDA.md`](docs/ABRIR_LA_TIENDA.md). Necesitas Docker Desktop y el paquete `AlbaStep_datos_listos.zip` que te pasa Raúl (no está en GitHub por los derechos de las fotos).

## Equipo y tareas pendientes

- **Neil (Machine Learning):** empieza por [`docs/TRASPASO_NEIL.md`](docs/TRASPASO_NEIL.md). Sus tareas también están en la pestaña **Issues** del repositorio (una por etapa, N1 a N4).
- **Defensa:** [`docs/NOTAS_DEFENSA.md`](docs/NOTAS_DEFENSA.md). **Demo:** [`docs/GUION_DEMO.md`](docs/GUION_DEMO.md). **Quién hizo qué:** [`docs/REGISTRO.md`](docs/REGISTRO.md).

## Requisitos

- Docker Desktop
- Python 3.11 con [uv](https://docs.astral.sh/uv/) (solo para regenerar datos y modelos)
- Node 22 (solo para desarrollar la web sin Docker)

## 1. Preparar datos y modelos (una vez)

Los datos y los modelos no están en el repositorio, por tamaño y por los derechos de las fotos. Se regeneran así:

```bash
uv venv --python 3.11 .venv
uv pip install -p .venv pandas "pyarrow<17" requests pillow scikit-learn "numpy<2" torch torchvision implicit scikit-surprise threadpoolctl

# 1) StockX: df_384_looc.csv en data/raw/ (enlace en docs/CONTRATO_DATOS.md). Amazon:
.venv/bin/python ml/etl/descargar_amazon.py

.venv/bin/python ml/etl/descargar_imagenes.py   # fotos 224x224 en data/imagenes/ (las usa el modelo)
.venv/bin/python ml/etl/imagenes_web.py         # las mismas a 640 px (las muestra la tienda)
.venv/bin/python ml/etl/preparar_datos.py       # data/procesado/productos.csv y resenas.csv
bash ml/entrenar_todo.sh                        # artefactos en ml/artefactos/, Tablas 3 y 4
```

La Tabla 3 queda en `ml/resultados/tabla3.md` y todas las métricas en `ml/artefactos/metricas.json`.

## 2. Levantar la tienda

```bash
docker compose up --build
```

- Tienda: http://localhost:3000
- API: http://localhost:8000/docs

Al arrancar, la API carga `data/procesado/*.csv` en PostgreSQL y lee los artefactos de `ml/artefactos/`.

## Cómo probar la recomendación

1. Entra a la portada: sin historial verás "Lo más vendido y mejor valorado".
2. Abre dos o tres zapatillas: en la portada aparece "Recomendados para ti", con el motivo de cada una.
3. En la ficha, "Zapatillas similares" muestra modelos parecidos por foto y características.
4. En "Modo demostración" (portada), elige un cliente del dataset para ver las recomendaciones con su historial de compras.
5. Agrega al carrito y envía el pedido: se abre WhatsApp con el resumen.
