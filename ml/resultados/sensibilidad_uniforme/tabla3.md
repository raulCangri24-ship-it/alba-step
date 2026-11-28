# Tabla 3. Evaluación de los modelos

| Modelo | RMSE | MAE | P@5 | R@5 | NDCG@5 | Accuracy | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Línea base aleatoria | 2.045 | 1.727 | 0.009 | 0.041 | 0.027 | — | — |
| Línea base de popularidad | 1.675 | 1.485 | 0.063 | 0.288 | 0.216 | — | — |
| Visual (ResNet50) | — | — | 0.035 | 0.160 | 0.134 | — | — |
| Atributos (TF-IDF y one-hot) | — | — | 0.062 | 0.287 | 0.219 | — | — |
| Colaborativo (SVD) | 1.263 | 1.102 | 0.021 | 0.098 | 0.069 | — | — |
| Colaborativo (ALS) | — | — | 0.040 | 0.189 | 0.145 | — | — |
| Opiniones (TF-IDF y regresión logística) | — | — | 0.003 | 0.017 | 0.007 | 0.907 | 0.921 |
| Híbrido sin módulo visual | — | — | 0.061 | 0.280 | 0.211 | — | — |
| Híbrido completo | — | — | 0.061 | 0.280 | 0.211 | — | — |

ΔNDCG@5 (completo − sin visual): **0.000**.

Pesos (visual, atributos, colaborativo, opiniones), elegidos en validación:

- Híbrido completo: (0.0, 0.7, 0.3, 0.0).
- Híbrido sin módulo visual: (0.0, 0.7, 0.3, 0.0).

Usuarios evaluados en test: 83. K = 5; 99 negativos por usuario, promedio de 5 muestras (semillas 42-46).

RMSE/MAE usan las calificaciones de test. Los guiones indican métricas que no aplican o, para Accuracy/F1, un archivo de métricas de opiniones todavía ausente.
El orden de candidatos se mezcla al azar para desempatar sin favorecer a los relevantes.
Colaborativo (SVD) ordena por la calificación predicha; Colaborativo (ALS) es el componente colaborativo del híbrido.
