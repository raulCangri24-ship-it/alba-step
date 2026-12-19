# Alba Step

Tienda online de zapatillas con un sistema de recomendación híbrido (imagen con ResNet50, atributos, filtrado colaborativo con ALS y SVD, y opiniones). Proyecto del curso Sistemas Inteligentes y Machine Learning (UPN).

Stack: Next.js (tienda), FastAPI (API y modelos), PostgreSQL, Docker Compose. El ML está en `ml/`.

## Cómo iniciar

Requisito: Docker Desktop abierto.

El repositorio no incluye datos ni fotos (tamaño y derechos de StockX). Hay que copiar en esta carpeta las carpetas `data/` (procesado, imagenes, imagenes_web) y `ml/artefactos/` del paquete del proyecto.

1. Abre una terminal en esta carpeta.
2. Ejecuta `docker compose up --build -d` (la primera vez tarda de 3 a 8 minutos).
3. Abre http://localhost:3000

Apagar: `docker compose stop`. Volver a abrir: `docker compose up -d`. Empezar de cero: `docker compose down -v`.

## Regenerar datos y modelos (opcional)

Con Python 3.11 y las dependencias de `api/requirements.txt` más torch, scikit-learn, scikit-surprise e implicit:

1. Datos: `ml/etl/descargar_amazon.py`, `ml/etl/descargar_imagenes.py`, `ml/etl/preparar_datos.py` (el catálogo de StockX va en `data/raw/`).
2. Modelos y evaluación: `ml/entrenar_todo.sh`.
