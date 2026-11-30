# Traspaso para Neil: parte de Machine Learning

Hola Neil. Esto es lo que necesitas para hacerte cargo del ML de Alba Step: el código ya funciona y tiene resultados reales; tu trabajo es **reproducirlo, entenderlo a fondo para defenderlo, generar los gráficos y llenar la parte de resultados del informe**.

Lee en este orden:
1. Este archivo.
2. `docs/NOTAS_DEFENSA.md`: explicación simple de cada módulo, resultados y preguntas probables de la profesora.
3. `docs/CONTRATO_DATOS.md`: qué archivo produce cada paso y cómo se evalúa.

---

## 1. Qué está hecho

| Módulo | Archivo | Resultado clave |
|---|---|---|
| Descarga de fotos | `ml/etl/descargar_imagenes.py` | 1 545 zapatillas con foto válida (224 px) |
| Fotos para la tienda | `ml/etl/imagenes_web.py` | Las mismas 1 545 a 640 px (solo para mostrar) |
| ETL y unión de datasets | `ml/etl/preparar_datos.py` | 1 545 productos, 13 658 reseñas, 83 usuarios con 3+ |
| Visual (ResNet50) | `ml/visual.py` | `vectores.npy` (1545 × 2048), 81 s en GPU de Mac |
| Atributos | `ml/atributos.py` | `atributos.npz` (one-hot + TF-IDF + precio) |
| Opiniones | `ml/opiniones.py` | Accuracy 0,907 · F1 0,921 |
| Colaborativo | `ml/colaborativo.py` | SVD (RMSE 1,218) y ALS |
| Híbrido | `ml/hibrido.py` | La fórmula; la usan la evaluación **y** la tienda |
| Evaluación Tabla 3 | `ml/evaluar.py` | `ml/resultados/tabla3.md` |
| Evaluación Tabla 4 | `ml/evaluar_similares.py` | `ml/resultados/tabla4_similares.md` |

**El resultado en una frase:** para "Zapatillas similares" el híbrido con imagen gana (NDCG@5 0,699 frente a 0,647 sin imagen, y 0,000 de la popularidad); para la recomendación personalizada, con nuestros datos semisintéticos, la popularidad (0,311) supera al híbrido (0,247). El porqué está medido y explicado en `NOTAS_DEFENSA.md` §5: no lo cambies sin hablar con Raúl.

---

## 2. Tu parte, por etapas

### Etapa N1: reproducir en tu máquina (domingo 29, ~1 h)

```bash
git clone https://github.com/raulCangri24-ship-it/alba-step.git
cd alba-step
uv venv --python 3.11 .venv          # instala uv: https://docs.astral.sh/uv/
uv pip install -p .venv pandas "pyarrow<17" requests pillow scikit-learn "numpy<2" torch torchvision implicit scikit-surprise threadpoolctl matplotlib
```

Datos (no están en el repo). Colócalos en `data/raw/`:
- `df_384_looc.csv` (222 MB): carpeta oficial de embSneakers → https://bit.ly/3DvnC6p
- `amz_train.parquet` y `amz_test.parquet`: los baja el script de abajo desde https://huggingface.co/datasets/mesmalif/amazon-shoe-reviews

```bash
.venv/bin/python ml/etl/descargar_amazon.py     # Amazon Shoe Reviews (21 MB)
.venv/bin/python ml/etl/descargar_imagenes.py   # ~10-15 min; baja EXACTAMENTE las 1 545 de ml/etl/catalogo.csv
.venv/bin/python ml/etl/imagenes_web.py         # fotos a 640 px para la tienda (~10 min, opcional)
.venv/bin/python ml/etl/preparar_datos.py
bash ml/entrenar_todo.sh                        # ~5 min (en Windows: corre cada línea del .sh a mano)
```

**Terminado cuando:** tu `ml/resultados/tabla3.md` y `tabla4_similares.md` tienen **las mismas cifras** que las de la sección 1. Si alguna difiere, avisa a Raúl antes de seguir (puede ser una versión distinta de una librería).

### Etapa N2: entender para defender (domingo 29 – lunes 30)

Para cada módulo debes poder explicar **sin leer**: qué entra, qué sale, por qué se eligió y qué limitación tiene. Usa `NOTAS_DEFENSA.md` y abre el código mientras lees.

**Terminado cuando:** respondes en voz alta todas las "Preguntas probables" de `NOTAS_DEFENSA.md` sin mirar las respuestas, y puedes explicar:
- por qué la Tabla 3 usa 99 negativos;
- por qué ALS y no SVD en el híbrido;
- por qué el visual tiene peso 0 en la Tabla 3 pero 0,5 en la Tabla 4;
- qué demuestra el análisis de sensibilidad.

### Etapa N3: gráficos para el informe y el PPT (lunes 30)

Crea `ml/graficos.py` que genere en `ml/resultados/figuras/` (PNG a 200 dpi, textos en español):
1. Barras de NDCG@5 de la Tabla 3, con la popularidad marcada.
2. Barras de NDCG@5 de la Tabla 4 (similares), destacando sin visual vs. completo.
3. Matriz de confusión de opiniones (`ml/artefactos/metricas_opiniones.json`).
4. Mapa de calor de la rejilla de pesos (`ml/resultados/rejilla_hibrido_completo.csv`: NDCG@5 según w_atr y w_colab).
5. "Vecinos visuales": 4 zapatillas de consulta y sus 4 más parecidas por ResNet50, con fotos (de `data/imagenes/`), como prueba visual del módulo.

Prompt listo para Codex (pégalo tal cual desde la raíz del repo):

```text
Lee docs/TRASPASO_NEIL.md (Etapa N3) y crea ml/graficos.py que genere las 5 figuras descritas en ml/resultados/figuras/ con matplotlib (PNG, 200 dpi, títulos y ejes en español, paleta de la marca: naranja #BC4B20 para lo destacado, grises #68615B/#DDD5CA para el resto, fondo blanco, sin cuadrícula pesada). Lee los datos de ml/resultados/tabla3.md o mejor de ml/artefactos/metricas.json, ml/artefactos/metricas_similares.json, ml/artefactos/metricas_opiniones.json, ml/resultados/rejilla_hibrido_completo.csv, ml/artefactos/vectores.npy y data/procesado/productos.csv. Solo puedes crear ml/graficos.py y archivos en ml/resultados/figuras/. Código simple, comentarios en español. Termina ejecutándolo con .venv/bin/python ml/graficos.py y lista las figuras generadas.
```

**Terminado cuando:** las 5 figuras existen, las cifras coinciden con las tablas y **tú revisaste cada una** (no aceptes nada de Codex sin abrirlo).

### Etapa N4: resultados del informe (lunes 30 – martes 1)

Con tus compañeros del informe, llena:
- **Tabla 3:** copia `ml/resultados/tabla3.md` (incluye la fila extra "Colaborativo (ALS)").
- **Nueva Tabla 4** (similares) y su párrafo: copia `ml/resultados/tabla4_similares.md`.
- **3.1, conjunto de datos:** reemplaza "Kaggle + interacciones sintéticas" por StockX + Amazon Shoe Reviews y la unión semisintética por marca. El texto base está en `NOTAS_DEFENSA.md` §3.
- **4.1, justificación:** por qué ALS en el híbrido (densidad 0,085 %), por qué 99 negativos (He et al., 2017), análisis de sensibilidad.
- **OE2, bloque de código:** pega la función `recomendar()` y `puntaje()` de `ml/hibrido.py` (es el algoritmo central).
- **Discusión y conclusiones:** NOTAS_DEFENSA §5 "Cómo contar el resultado". Compara con los antecedentes: Morales Murillo (2024) y Bolivar (2025) dicen que el híbrido mitiga el arranque en frío, y aquí se ve en "similares" y en el visitante nuevo; Moquillaza (2023) atribuye su 47,5 % a la calidad de los datos, que es lo mismo que nos pasa a nosotros en la Tabla 3.

Agrega la referencia nueva: He, X., Liao, L., Zhang, H., Nie, L., Hu, X., & Chua, T.-S. (2017). Neural collaborative filtering. *WWW '17*, 173–182.

**Terminado cuando:** ninguna cifra del informe difiere de `metricas.json` y no queda ningún "[Pendiente]" en el capítulo IV.

### Opcional (solo si sobra tiempo, después de N4)

- **BERT para opiniones:** compara con TF-IDF + regresión logística en las mismas 2 199 reseñas de prueba. Solo agrega una fila; no cambies el módulo que usa la tienda.
- **Intervalos de confianza:** hacer bootstrap por usuario del NDCG@5 de la Tabla 3, para decir si la diferencia con la popularidad es significativa.

---

## 3. Reglas

- **No cambies `ml/hibrido.py` ni el formato de los artefactos** sin avisar a Raúl: la tienda los lee (ver `docs/CONTRATO_DATOS.md`).
- **Todo lo que haga Codex lo revisas tú:** lo lees, lo ejecutas y comparas las cifras. Anota en `docs/REGISTRO.md` qué hiciste tú y qué hizo Codex.
- **No se suben datos, fotos ni artefactos pesados** al repo (el `.gitignore` ya lo evita).
- **Nunca inventes cifras:** si un número no sale del código, no va al informe.

## 4. Cómo ver la tienda funcionando

Con Docker Desktop abierto y los datos y artefactos generados:

```bash
docker compose up --build
```

Luego abre http://localhost:3000. El recorrido de la demo está en `README.md` ("Cómo probar la recomendación").
