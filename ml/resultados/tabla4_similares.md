# Tabla 4. Zapatillas similares: recuperar el mismo modelo (etiquetas reales)

| Modelo | P@5 | R@5 | NDCG@5 |
|---|---:|---:|---:|
| Línea base aleatoria | 0.008 | 0.002 | 0.008 |
| Línea base de popularidad | 0.000 | 0.000 | 0.000 |
| Visual (ResNet50) | 0.318 | 0.203 | 0.399 |
| Atributos (TF-IDF y one-hot) | 0.556 | 0.378 | 0.647 |
| Opiniones (TF-IDF y regresión logística) | 0.016 | 0.005 | 0.023 |
| Híbrido sin módulo visual | 0.556 | 0.378 | 0.647 |
| Híbrido completo | 0.584 | 0.409 | 0.699 |

ΔNDCG@5 (completo − sin visual): **0.051**.

Pesos (visual, atributos, opiniones) elegidos en validación: completo (0.5, 0.5, 0.0), sin visual (0.0, 1.0, 0.0).

Prueba: 652 consultas; validación: 652 (separadas por modelo).
Total: 1304 zapatillas que tienen al menos otra versión del mismo modelo (463 modelos distintos). Se ordena todo el catálogo (1545).
Relevante = otra zapatilla con el mismo `modelo` en StockX (dato real, no sintético).
