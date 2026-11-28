# Tabla 3. Evaluación de los modelos

| Modelo | RMSE | MAE | P@5 | R@5 | NDCG@5 | Accuracy | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Línea base aleatoria | 2.045 | 1.727 | 0.009 | 0.041 | 0.027 | — | — |
| Línea base de popularidad | 1.564 | 1.383 | 0.092 | 0.427 | 0.311 | — | — |
| Visual (ResNet50) | — | — | 0.042 | 0.192 | 0.155 | — | — |
| Atributos (TF-IDF y one-hot) | — | — | 0.067 | 0.311 | 0.243 | — | — |
| Colaborativo (SVD) | 1.218 | 1.058 | 0.006 | 0.028 | 0.016 | — | — |
| Colaborativo (ALS) | — | — | 0.050 | 0.230 | 0.180 | — | — |
| Opiniones (TF-IDF y regresión logística) | — | — | 0.003 | 0.014 | 0.008 | 0.907 | 0.921 |
| Híbrido sin módulo visual | — | — | 0.070 | 0.330 | 0.247 | — | — |
| Híbrido completo | — | — | 0.070 | 0.330 | 0.247 | — | — |

ΔNDCG@5 (completo − sin visual): **0.000**.

Pesos (visual, atributos, colaborativo, opiniones), elegidos en validación:

- Híbrido completo: (0.0, 0.6, 0.4, 0.0).
- Híbrido sin módulo visual: (0.0, 0.6, 0.4, 0.0).

Usuarios evaluados en test: 83. K = 5; 99 negativos por usuario, promedio de 5 muestras (semillas 42-46).

RMSE/MAE usan las calificaciones de test. Los guiones indican métricas que no aplican o, para Accuracy/F1, un archivo de métricas de opiniones todavía ausente.
El orden de candidatos se mezcla al azar para desempatar sin favorecer a los relevantes.
Colaborativo (SVD) ordena por la calificación predicha; Colaborativo (ALS) es el componente colaborativo del híbrido.
