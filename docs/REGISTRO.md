# Registro de trabajo (quién hizo qué)

Sirve para el informe. "Revisado" = lo leyó y lo ejecutó el agente principal (Claude) antes de aceptarlo.

| Fecha | Quién | Qué | Revisión |
|---|---|---|---|
| 27/11 | Claude (subagente) | Validación de datasets con muestras: StockX (22 381 filas, imágenes 37,5 % en una muestra de 200) y Amazon (100 000 reseñas, 1 892 usuarios con 3+) | Cifras verificadas en el reporte |
| 27/11 | Claude (subagente) | Análisis de la plantilla Kairos: stack, qué se reutiliza y qué sobra | Usado para decidir el stack |
| 28/11 | Claude | Estructura del repo, `.gitignore` (sin datos ni secretos), contrato de datos, protocolo de evaluación | — |
| 28/11 | Claude | Copia limpia del frontend (solo archivos versionados de `web/`, sin `.env`, sin datos ni marca del cliente); borrado de pagos, combos, cuentas, admin, legales | — |
| 28/11 | Claude | API FastAPI (`api/`), carga a PostgreSQL, `docker-compose.yml`, `ml/hibrido.py` (fórmula compartida) | — |
| 28/11 | Claude | Frontend: cliente de la API, carrito, sesión, cabecera, pie, catálogo, filtros, ficha, portada, "Recomendados para ti", "Zapatillas similares" | `tsc` sin errores en esos archivos |
| 28/11 | Hermes | `ml/etl/descargar_imagenes.py` (descarga y validación de fotos) | Se cortó antes de terminar. Error: mandaba todas las filas antes de revisar la cuota. Claude lo corrigió (lotes de 64) y lo ejecutó: 1 545 fotos válidas de 2 257 intentos, md5 únicos, 14 MB; revisión visual de 24 al azar OK |
| 28/11 | Codex | ETL `ml/etl/preparar_datos.py` | Aceptado: asserts pasan, dos corridas dan archivos idénticos; 1 545 productos, 13 658 reseñas, 83 usuarios 3+. Claude agregó la opción `--asignacion uniforme` (análisis de sensibilidad) |
| 28/11 | Codex | Identidad de marca (`marca/`) | Aceptada tras revisión visual. Claude la integró en la web y cambió el texto de los botones naranjas a blanco (contraste AA) |
| 28/11 | Codex | Módulos visual, atributos y opiniones | Visual: Codex no tenía red para bajar los pesos de ResNet50; Claude lo ejecutó (81 s en MPS). Atributos: Claude corrigió el bloque de precio (valía siempre 1). Opiniones: Claude quitó la fuga "Five Stars" (accuracy 0,938 → 0,907) |
| 28/11 | Codex | Colaborativo (SVD + ALS) y evaluación (Tabla 3) | Revisado el protocolo. Claude: entrenamiento con usuarios 1-2 reseñas, ALS como componente colaborativo (regla del informe), promedio de 5 muestras de negativos, análisis de sensibilidad |
| 28/11 | Claude | `ml/evaluar_similares.py` (Tabla 4, etiquetas reales), pesos de similares en la API, fotos de 640 px verificadas contra las de 224 px, motivos honestos (solo componentes con peso > 0) | Ejecutado de punta a punta |
| 28/11 | Codex | Carrito y checkout por WhatsApp | Aceptado: `tsc` del proyecto completo sin errores; revisado el armado del mensaje (encodeURIComponent, wa.me/51937175126), registro de "pedido" y vaciado del carrito |
| 28/11 | Claude | Paquete de traspaso para Neil (`docs/TRASPASO_NEIL.md` y copia en Descargas); script `ml/etl/descargar_amazon.py` (verificado: archivos idénticos a los usados) | — |
| 28/11 | Codex | Marca, segunda pasada con las skills brand y high-end-visual-design: isotipo animado, tokens de movimiento, tablero de marca (`marca/preview.html`), conservando el logo y la paleta | SVG válidos; logo sin cambios; revisión visual del tablero |
| 28/11 | Agente de diseño (subagente) | Auditoría de la tienda con impeccable, design-taste-frontend, high-end-visual-design, emil-design-eng, animate e improve-animations → `docs/AUDITORIA_DISENO.md` (15 problemas, 8 animaciones) | Usada como especificación |
| 28/11 | Codex | Implementación de V1–V15 y A1–A8 con las skills de GSAP (25 archivos de `web/src`) | `tsc` OK, build Docker OK, recorrido en Chrome (héroe, recomendados, ficha, talla, carrito). Claude agregó una protección: sin animación del héroe si la pestaña carga en segundo plano |
| 28/11 | Codex | Portada al estilo Kairos (héroe fotográfico a sangre, marquee de marcas, mosaico de estilos) y 8 imágenes generadas con image_gen (sin logos ni texto) | Claude revisó cada imagen y la portada en Chrome a 1440 px |
| 28/11 | Claude | Ficha: "Mismo precio en todas las tallas" (el dataset trae un precio retail por modelo; no se inventan precios por talla) | — |
| 29/11 | Neil (con Codex) | N1: reproducción en Windows/CPU (repo propio `carrioneilnacr-art/mch`). Obtuvo 1 548 productos en vez de 1 545 y cifras algo distintas (Tabla 3: popularidad 0,323 y híbrido 0,277; Tabla 4: 0,646 → 0,702); lo detectó y lo informó. N3: `ml/graficos.py` con 5 figuras. Repitió el análisis de sensibilidad | Claude revisó el script y las figuras (bien hechas) e integró `ml/graficos.py` aquí |
| 29/11 | Claude | Causa de la diferencia: el catálogo dependía de la primera corrida de Hermes (450 Nike que no eran las más vendidas). Arreglo: `ml/etl/catalogo.csv` con los 1 545 ids oficiales, que `descargar_imagenes.py` usa si existe | Verificado en una carpeta limpia: baja exactamente las 1 545 (1 544 fotos idénticas byte a byte; 1 con 0,45/255 de diferencia por recompresión) |
