# Contrato de datos

Qué archivo produce cada etapa y con qué columnas. Si cambias una columna, avisa: la tienda (`api/`) lee estos archivos.

Nada de `data/` ni de `ml/artefactos/` se sube a GitHub (solo `metricas.json` y `pesos.json`). Todo se regenera con los scripts.

## Fuentes (data/raw/)

| Archivo | Origen |
|---|---|
| `df_384_looc.csv` | StockX Sneakers (embSneakers, UNIST). Repo: https://github.com/embSneakers/embSneakers · datos: https://bit.ly/3DvnC6p |
| `amz_train.parquet`, `amz_test.parquet` | Amazon Shoe Reviews: https://huggingface.co/datasets/mesmalif/amazon-shoe-reviews |

El `.pkl` original con `imageUrl` ya no está en la fuente; las URLs de imagen se reconstruyen desde el título (`images.stockx.com`).

## Parámetros fijos

- Tipo de cambio: **3,46 soles por dólar** (BCRP, promedio interbancario del 27/11/2026).
- Semilla aleatoria: **42**.
- K = 5.

## Etapa 1a: imágenes (`ml/etl/descargar_imagenes.py`)

- `data/imagenes/{pid}.jpg`: 224x224, RGB, fondo blanco.
- `data/imagenes_ok.csv`: `pid, url, ancho_original, alto_original, md5`
- `data/imagenes_log.json`: intentos, éxitos y errores por marca.

## Etapa 1b: ETL (`ml/etl/preparar_datos.py`)

### `data/procesado/productos.csv` (una fila por zapatilla con imagen válida)

| Columna | Tipo | Nota |
|---|---|---|
| id | int | 1..N, id interno |
| pid | str | id de StockX |
| slug | str | para la URL de la tienda |
| nombre | str | título de StockX |
| marca | str | normalizada (Nike, adidas, New Balance...) |
| modelo | str | columna `shoe` |
| colorway | str | original |
| color | str | color principal en español (negro, blanco, rojo...) |
| tipo | str | running, basquet, urbana, skate, training, botas |
| material | str | cuero, gamuza, malla, tejido, lona, sintetico |
| material_inferido | bool | True si se dedujo por reglas y no está en el nombre |
| publico | str | hombre, mujer, ninos |
| descripcion | str | descripción original de StockX, sin HTML (inglés) |
| descripcion_es | str | descripción corta en español generada desde los atributos (para mostrar) |
| precio_usd | float | retailPrice |
| precio_soles | float | round(precio_usd * 3.46) |
| fecha_lanzamiento | date | |
| ventas_stockx | int | market.deadstockSold (ventas reales en StockX) |
| tallas | str | lista separada por comas, según público |
| imagen | str | `imagenes/{pid}.jpg` |

### `data/procesado/resenas.csv` (una fila por reseña de Amazon asignada a una zapatilla)

| Columna | Tipo | Nota |
|---|---|---|
| resena_id | str | review_id de Amazon |
| usuario_id | str | customer_id de Amazon |
| producto_id | int | `productos.id` asignado (unión por marca) |
| marca | str | |
| calificacion | int | labels + 1 (1 a 5) |
| sentimiento | int o vacío | 1 si calificacion >= 4, 0 si <= 2, vacío si 3 |
| texto | str | review_headline + ". " + text |
| titulo_amazon | str | product_title original (trazabilidad) |
| fecha | date | review_date |
| usuario_3mas | bool | el usuario tiene 3+ reseñas asignadas |
| split | str | train, val, test (solo si usuario_3mas; vacío si no) |

### Reglas de la unión (semisintética, documentada como limitación)

1. Se descartan las reseñas de accesorios (bolsos, lentes, billeteras, medias, etc.).
2. La marca se detecta en `product_title` buscando las marcas del catálogo.
3. Si el título dice el tipo (running, basketball, boot...) o el público (Men's, Women's, Kids), se respeta.
4. La reseña se asigna a una zapatilla de la misma marca (y del mismo tipo y público si se pudo detectar). Se elige al azar con semilla 42, con probabilidad proporcional a `ventas_stockx`: lo más vendido recibe más reseñas, como en una tienda real.
5. División por usuario (solo usuarios con 3+ reseñas), ordenada por fecha: el 20 % más reciente va a test (mínimo 1), la siguiente más reciente a val y el resto a train.

## Etapa 2: ML (`ml/`), artefactos en `ml/artefactos/`

| Archivo | Contenido |
|---|---|
| `vectores.npy` | (N, 2048) float32, filas con norma 1, fila k = producto id k+1 |
| `atributos.npz` | clave `X`: matriz densa (N, d) float32, filas con norma 1, mismo orden |
| `colab.npz` | factores del SVD entrenado con train: `mu` (float), `bu` (U,), `bi` (M,), `pu` (U, f), `qi` (M, f), `usuarios` (U,) ids de usuario, `productos` (M,) ids de producto. Se exportan desde Surprise para que la API no dependa de Surprise |
| `sentimiento.csv` | `producto_id, sentimiento` en [0,1] (solo productos con reseñas) |
| `pesos.json` | `{"w_vis":..,"w_atr":..,"w_colab":..,"w_sent":..}` (suman 1) |
| `metricas.json` | todas las filas de la Tabla 3 |

La fórmula del híbrido está en `ml/hibrido.py` y la usan **tanto la evaluación como la API**. La evaluación no debe reimplementarla: debe llamar a `componentes()` y `puntaje()`.

## Protocolo de evaluación (Tabla 3, K = 5)

- **Usuarios evaluados:** los de `usuario_3mas`. Historial = sus reseñas de `train` (para validación) o `train` + `val` (para prueba).
- **Ranking con muestreo de negativos** (He et al., 2017): para cada usuario, candidatos = sus productos relevantes (los de `val` o `test`) + 99 productos al azar que el usuario nunca reseñó (semilla 42, los mismos negativos para todos los modelos). Cada modelo ordena esos candidatos; se calculan Precision@5, Recall@5 y NDCG@5 (relevancia binaria) y se promedian sobre usuarios.
- **Modelos:** aleatorio (puntaje al azar), popularidad (nº de reseñas en train; desempate por `ventas_stockx`), visual (solo `vis`), atributos (solo `atr`), colaborativo SVD (solo `colab`), opiniones (solo `sent`), híbrido sin visual y híbrido completo. Todos los puntajes salen de `ml/hibrido.componentes()` y `puntaje()`.
- **Pesos:** búsqueda en rejilla sobre el símplex con paso 0,1 (w ≥ 0, suman 1) maximizando NDCG@5 en **validación**. El híbrido sin visual tiene su propia rejilla con w_vis = 0. Luego ambos se miden en **prueba**. ΔNDCG@5 = completo − sin visual.
- **RMSE y MAE:** sobre las calificaciones de `test`. SVD (entrenado solo con train; hiperparámetros elegidos por RMSE en val). Líneas base: aleatoria (uniforme 1–5, semilla 42) y popularidad (promedio del producto en train; si no tiene, media global).
- **Accuracy y F1 (opiniones):** reseñas con `sentimiento` no vacío y que NO sean val/test de usuarios 3+, divididas 80/20 estratificado (semilla 42). `sentimiento.csv` se calcula solo con esas reseñas (sin las de val/test), para no filtrar información a la evaluación del ranking.
