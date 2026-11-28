# Notas para la defensa — Alba Step

Explicaciones simples de cada módulo y decisión, con las preguntas probables de la profesora y una respuesta corta. Las cifras exactas están en `ml/artefactos/metricas.json` y `ml/resultados/tabla3.md`.

---

## 1. La idea en una frase

Una tienda de zapatillas que, en vez de mostrar solo "lo más vendido", recomienda según lo que miras: mezcla cuatro señales (cómo se ve la zapatilla, sus características, lo que compraron clientes parecidos y lo que opinan en sus reseñas) en un solo puntaje.

**Pregunta de investigación:** ¿un modelo híbrido recomienda con más precisión que la recomendación por popularidad? Se responde con la Tabla 3: si el NDCG@5 del híbrido es mayor que el de popularidad, sí.

---

## 2. Arquitectura

```
Navegador (Next.js / React + Tailwind)
        │  pide catálogo, ficha, carrito y recomendaciones
        ▼
API FastAPI (Python) ──► PostgreSQL (zapatillas, reseñas, interacciones)
        │
        └─► ml/hibrido.py + artefactos (.npy / .npz / .csv) calculados una vez
```

- **¿Por qué FastAPI y no el backend de la plantilla (Java)?** La tienda solo necesita unos 8 endpoints, y el ML está en Python. Con FastAPI todo queda en un lenguaje y la API puede cargar los vectores directamente. Adaptar el backend Java costaba lo mismo o más y obligaba a tener dos servidores.
- **¿Por qué Next.js si el informe dice React?** Next.js es un framework de React. Reutilizamos el frontend de una tienda que ya funcionaba, para no rehacer catálogo, carrito y diseño desde cero.
- **¿Por qué los vectores van en .npy y no en PostgreSQL?** Son 1 500 × 2 048 números. Calcular similitudes con numpy en memoria es inmediato; meterlos en la base no aporta nada para este tamaño.
- **Clave para la defensa:** la fórmula del híbrido está en UN solo archivo (`ml/hibrido.py`) y la usan tanto la evaluación como la tienda. Lo que se midió en la Tabla 3 es exactamente lo que se ve en la web.

---

## 3. Datos

| Dataset | Qué aporta | Problemas encontrados |
|---|---|---|
| **StockX Sneakers** (embSneakers, UNIST) | Catálogo: nombre, marca, colorway, precio, categoría, público, descripción y ventas reales | El `.pkl` con las URLs de imagen ya no está en la fuente oficial; reconstruimos las URLs desde el nombre (solo baja ~37 %; Jordan no baja) |
| **Amazon Shoe Reviews** (Hugging Face) | Usuarios reales, calificaciones 1–5 y texto de reseñas | No comparte IDs con StockX; 14–20 % de ruido (bolsos, lentes); solo 2 meses de 2015 |

- **Unión semisintética:** como no hay IDs en común, cada reseña de Amazon se asigna a una zapatilla del catálogo **de la misma marca** (y del mismo tipo y público si el título lo dice), al azar, con más probabilidad para las más vendidas. El usuario y su opinión son reales; la zapatilla exacta es una asignación coherente. **Es una limitación y se dice así.**
- **Catálogo reducido (~1 500 zapatillas):** solo las que tienen foto válida y son de marcas que también aparecen en Amazon. Es suficiente para demostrar el sistema y entra en la laptop.
- **Precios:** retail de StockX en dólares × 3,46 (tipo de cambio BCRP del 27/11/2026), redondeado.
- **Lo que se generó por reglas:** el tipo (running, básquet…) sale de palabras del nombre y la categoría; el material, del nombre o la descripción y, si no aparece, de un valor típico por tipo (marcado como `material_inferido`); la descripción en español sale de una plantilla con los atributos.

**Preguntas probables**
- *¿Los datos son reales?* Las zapatillas, precios, reseñas y usuarios sí. La relación usuario–zapatilla es semisintética (unida por marca), porque ningún dataset público trae ambas cosas juntas.
- *¿Por qué no usaron solo un dataset?* Ninguno trae imágenes + atributos + usuarios + reseñas a la vez. La profesora permitió dos.
- *¿Por qué solo 1 500 productos?* Por las imágenes disponibles y el espacio: el objetivo es demostrar que el método funciona, no tener un catálogo comercial.

---

## 4. Módulos

### 4.1 Visual (ResNet50)
- **Qué hace:** pasa cada foto por ResNet50 entrenada en ImageNet, sin su última capa, y obtiene 2 048 números que describen forma, textura y color. Dos zapatillas se parecen si sus vectores apuntan en la misma dirección (similitud coseno).
- **Por qué preentrenada:** ya sabe reconocer bordes y formas de millones de imágenes; entrenarla desde cero necesitaría muchísimas más fotos. Solo se usa para extraer vectores, una vez.
- *¿Por qué 224×224 y normalizado?* Es el tamaño y la normalización con que se entrenó ResNet50 en ImageNet; si no se respeta, los vectores salen peor.
- *¿Por qué coseno y no distancia euclidiana?* El coseno compara la dirección (qué rasgos tiene), no la magnitud; funciona mejor para vectores de características.

### 4.2 Atributos (one-hot + TF-IDF + precio)
- **Qué hace:** convierte marca, tipo, color y material en columnas 0/1 (one-hot), la descripción en pesos TF-IDF y el precio en un número entre 0 y 1. Cada bloque se normaliza por separado para que ninguno domine, y se compara con coseno.
- **Para qué sirve:** funciona aunque la zapatilla sea nueva y nadie la haya comprado (arranque en frío).
- *¿Qué es TF-IDF?* Da más peso a las palabras que aparecen mucho en un producto pero poco en el resto (p. ej. "Gore-Tex" pesa más que "shoe").

### 4.3 Colaborativo (SVD; ALS como comparación)
- **Qué hace:** aprende, a partir de las calificaciones, un vector de "gustos" por usuario y uno de "rasgos" por zapatilla; la calificación predicha es promedio global + sesgo del usuario + sesgo del producto + producto punto de los dos vectores (r̂ = μ + b_u + b_i + q_i·p_u).
- **Por qué SVD:** es el método clásico (Netflix Prize, Koren et al. 2009) y además predice calificaciones, lo que permite medir RMSE y MAE.
- **ALS:** el informe dice usar ALS si la matriz es muy dispersa. La nuestra lo es, así que también se entrenó y aparece como fila de comparación.
- *¿Por qué da números bajos?* Hay pocos usuarios con varias compras (cientos) y cada uno compró 3–5 productos de 1 500: la matriz está casi vacía. Justamente por eso conviene el híbrido.

### 4.4 Opiniones (TF-IDF + regresión logística)
- **Qué hace:** aprende a clasificar una reseña como positiva (4–5 estrellas) o negativa (1–2). El puntaje de una zapatilla es el promedio de la probabilidad de "positiva" de sus reseñas.
- **Por qué regresión logística y no BERT:** es rápida, interpretable (se pueden ver las palabras más positivas y negativas) y da buenos resultados con TF-IDF. BERT era opcional.
- *¿Qué pasa con las reseñas de 3 estrellas?* No se usan para entrenar (son ambiguas), pero sí reciben una probabilidad al calcular el puntaje del producto.

### 4.5 Híbrido
- score = w1·visual + w2·atributos + w3·colaborativo + w4·opiniones; los pesos suman 1 y todo está entre 0 y 1.
- **Pesos:** se probaron todas las combinaciones con paso 0,1 (búsqueda en rejilla) y se eligió la que daba mejor NDCG@5 en **validación**. Luego se midió en **prueba**, que el modelo nunca vio.
- **Arranque en frío:** si un componente no existe (visitante nuevo sin compras, producto sin reseñas), su peso se reparte entre los demás. Así un visitante nuevo recibe recomendaciones desde su primer clic, solo con lo visual y los atributos.

---

## 5. Evaluación

- **División:** por usuario y por fecha. Sus reseñas más recientes son prueba (20 %), la anterior es validación y el resto es entrenamiento. Se usa la fecha para no "ver el futuro".
- **Cómo se mide el ranking:** para cada usuario se toma su zapatilla de prueba y se mezcla con 99 zapatillas al azar que no compró; el modelo ordena las 100 y miramos si la verdadera queda en el top 5. Es el protocolo estándar de He et al. (2017). Con solo 1–2 compras por usuario frente a 1 500 productos, ordenar el catálogo completo daría casi 0 en todos los modelos y no permitiría comparar.
- **Métricas:**
  - **Precision@5:** de las 5 recomendadas, cuántas eran relevantes.
  - **Recall@5:** de las relevantes, cuántas aparecieron en las 5.
  - **NDCG@5:** como el recall, pero premia que la correcta esté más arriba.
  - **RMSE / MAE:** error al predecir la calificación (solo para el colaborativo y las líneas base).
  - **Accuracy / F1:** solo para el clasificador de opiniones.
- **Líneas base:** aleatoria (el piso) y popularidad (lo que hacen muchas tiendas).
- **ΔNDCG@5 = híbrido completo − híbrido sin visual:** mide cuánto aporta la imagen.

### Resultados (28/11/2026)

**Tabla 3** (83 usuarios; 99 negativos promediados sobre 5 muestras). Archivo: `ml/resultados/tabla3.md`.

| Modelo | RMSE | MAE | P@5 | R@5 | NDCG@5 | Acc | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Aleatoria | 2,045 | 1,727 | 0,009 | 0,041 | 0,027 | — | — |
| Popularidad | 1,564 | 1,383 | 0,092 | 0,427 | **0,311** | — | — |
| Visual | — | — | 0,042 | 0,192 | 0,155 | — | — |
| Atributos | — | — | 0,067 | 0,311 | 0,243 | — | — |
| Colaborativo SVD | **1,218** | **1,058** | 0,006 | 0,028 | 0,016 | — | — |
| Colaborativo ALS | — | — | 0,050 | 0,230 | 0,180 | — | — |
| Opiniones | — | — | 0,003 | 0,014 | 0,008 | 0,907 | 0,921 |
| Híbrido sin visual | — | — | 0,070 | 0,330 | 0,247 | — | — |
| Híbrido completo | — | — | 0,070 | 0,330 | 0,247 | — | — |

Pesos elegidos en validación: atributos 0,6 + colaborativo (ALS) 0,4. ΔNDCG@5 = 0,000.

**Tabla 4: "Zapatillas similares" con etiquetas reales** (¿recupera otras versiones del mismo modelo de StockX?). 652 consultas de prueba; los pesos se eligieron con otros 652 modelos distintos. Archivo: `ml/resultados/tabla4_similares.md`.

| Modelo | P@5 | R@5 | NDCG@5 |
|---|---:|---:|---:|
| Aleatoria | 0,008 | 0,002 | 0,008 |
| Popularidad | 0,000 | 0,000 | 0,000 |
| Visual | 0,318 | 0,203 | 0,399 |
| Atributos | 0,556 | 0,378 | 0,647 |
| Híbrido sin visual | 0,556 | 0,378 | 0,647 |
| **Híbrido completo (0,5 visual + 0,5 atributos)** | **0,584** | **0,409** | **0,699** |

ΔNDCG@5 = **+0,051** a favor de la imagen.

**Análisis de sensibilidad** (`ml/resultados/sensibilidad_uniforme/`): si las reseñas se asignan sin favorecer a las más vendidas, la popularidad baja de 0,311 a 0,216 y queda empatada con atributos (0,219) y el híbrido (0,211).

**Cómo contar el resultado (honesto y defendible):**
1. **Recomendación personalizada (Tabla 3):** con nuestros datos semisintéticos, el híbrido (0,247) **no supera** a la popularidad (0,311). Hay dos razones medidas. Primero, la unión de datasets asignó más reseñas a las zapatillas más vendidas, y eso le da ventaja a la popularidad: con asignación uniforme quedan empatados. Segundo, la "preferencia" de cada usuario solo contiene marca, tipo y público (lo que dice el título de Amazon), así que la imagen no puede aportar información nueva y su peso óptimo es 0.
2. **Zapatillas similares (Tabla 4, etiquetas reales):** el híbrido **sí** mejora. Sumar la imagen a los atributos sube el NDCG@5 de 0,647 a 0,699, y la popularidad no sirve para esta tarea (0,000).
3. **Respuesta a la pregunta de investigación:** el híbrido es claramente mejor que la popularidad para recomendar zapatillas parecidas a la que se mira, y la similitud visual aporta (+0,051). Para la recomendación personalizada, con datos semisintéticos no se pudo demostrar mejora. Para comprobarlo hacen falta interacciones reales de una tienda; el código ya está listo para reentrenar con ellas (tabla `interaccion`).
4. **Otros hallazgos:** ALS ordena mucho mejor que SVD (0,180 frente a 0,016) porque la matriz tiene 0,085 % de densidad, justo el caso que el informe previó para ALS. SVD es el mejor para predecir calificaciones (RMSE 1,218 frente a 1,564 de la popularidad).

**Correcciones hechas durante el desarrollo (sirven para la discusión):**
- **El precio no aportaba nada en atributos:** una sola columna normalizada vale siempre 1. Se pasó a dos columnas, [p, 1−p].
- **Fuga en opiniones:** títulos como "Five Stars" son la nota escrita. Se quitaron; la accuracy bajó de 0,938 a 0,907, que es la cifra real.
- **El SVD se entrenaba solo con 115 reseñas:** se agregaron las de usuarios con 1–2 reseñas, que no se evalúan pero enseñan gustos.

**Preguntas probables**
- *¿Por qué el híbrido no le gana a la popularidad en la Tabla 3?* Ver puntos 1 y 3: es una consecuencia medida de los datos semisintéticos, no un error. Lo mostramos con el análisis de sensibilidad.
- *¿Entonces para qué sirve la imagen?* Para "Zapatillas similares": +0,051 de NDCG@5 con etiquetas reales.
- *¿Por qué ALS y no SVD en el híbrido?* El informe dice "ALS si la matriz es muy dispersa"; la nuestra tiene 0,085 % de densidad. SVD se sigue usando para RMSE y MAE.
- *¿Por qué 99 negativos y no todo el catálogo?* Explicado arriba: con datos tan dispersos, ordenar todo da números casi nulos e incomparables. Es un protocolo publicado y se aplica igual a todos los modelos, incluidas las líneas base.
- *¿No hay fuga de información?* El SVD se entrena solo con train, los pesos se eligen en validación y las reseñas de val/test no se usan para el puntaje de opiniones.
- *¿El híbrido ganó?* (completar con la Tabla 3).

---

## 6. La tienda

- **Al entrar** sin historial se ve "Lo más vendido y mejor valorado", ordenado por las ventas reales de StockX.
- **Al abrir una zapatilla**, la sesión la recuerda (en el navegador y en la tabla `interaccion`) y aparece "Recomendados para ti" en la portada.
- **En la ficha**, "Zapatillas similares" usa el híbrido con esa zapatilla como referencia (visual + atributos + opiniones; sin colaborativo, porque no depende de quién mira).
- **Cada recomendación muestra su motivo:** el componente que más aportó, por ejemplo "Parecido visual · 91 %".
- **Modo demostración:** permite ver la tienda como un cliente real del dataset, con su historial, para mostrar el componente colaborativo.
- **Precio por talla:** es el mismo en todas las tallas, como en cualquier tienda de zapatillas (el precio retail es por modelo). StockX trae un solo precio retail por modelo; inventar precios por talla sería fabricar datos. La ficha lo dice: "Mismo precio en todas las tallas".
- **Pago:** no hay pasarela. El checkout arma el resumen y abre WhatsApp con el pedido.

---

## 7. Limitaciones (decirlas antes de que pregunten)

1. La unión usuario–zapatilla es semisintética (por marca).
2. Las reseñas están en inglés y son de 2015; las zapatillas son de 1985 a 2020.
3. Las fotos se reconstruyeron; Jordan quedó fuera porque sus URLs no bajan.
4. Hay pocos usuarios con 3 o más compras, así que el colaborativo es débil.
5. Algunos atributos (material, tipo) se infirieron por reglas.
6. Las métricas con 99 negativos son más altas que en un ranking completo; sirven para comparar modelos entre sí, no como valor absoluto de una tienda real.
7. **Sesgo de la unión por marca:** como las reseñas se asignaron a zapatillas de la misma marca, la zapatilla de prueba de un usuario siempre es de una marca que ya compró. Eso ayuda al módulo de atributos (la marca está en su one-hot). Y como la asignación prefiere las más vendidas, también ayuda a la popularidad. Por eso el aporte que más interesa medir es el de lo visual (ΔNDCG@5) y el del híbrido frente a la popularidad, no el valor absoluto de atributos.
   - *Si preguntan "¿entonces atributos gana porque ustedes lo armaron así?"*: en parte sí, y lo reconocemos. Es la consecuencia de no tener un dataset público con usuarios e imágenes a la vez. Con datos reales de una tienda se volvería a medir con el mismo código.
