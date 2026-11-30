# Guion de la demostración (compartiendo pantalla)

## 15 minutos antes

1. Abrir **Docker Desktop** y esperar a que diga que está corriendo.
2. En la terminal, desde la carpeta del proyecto: `docker compose up -d`.
3. Abrir http://localhost:3000 en Chrome y comprobar que carga.
4. En la portada, en **Modo demostración**, pulsar **Reiniciar sesión**. Así empieza sin historial.
5. Dejar abiertas en otras pestañas: `ml/resultados/tabla3.md`, `ml/resultados/tabla4_similares.md` y las figuras de `ml/resultados/figuras/`.
6. **Respaldo:** grabar antes un video del recorrido (QuickTime → Nueva grabación de pantalla). Si algo falla en vivo, se muestra el video.

## Recorrido (unos 5 minutos)

| Paso | Qué hacer | Qué decir |
|---|---|---|
| 1 | Mostrar la portada | "Quien entra por primera vez no tiene historial: ve lo más vendido y mejor valorado (ventas reales de StockX)." |
| 2 | Abrir una zapatilla (por ejemplo, una Nike blanca) | "La ficha tiene precio, tallas y reseñas reales de Amazon. Abajo, **Zapatillas similares** usa el híbrido: 50 % imagen (ResNet50) y 50 % atributos. Cada recomendación dice su motivo." |
| 3 | Volver a la portada | "Con una sola zapatilla vista ya aparece **Recomendados para ti**. Es el arranque en frío: sin compras, el sistema recomienda por atributos." |
| 4 | En **Modo demostración**, elegir un cliente del dataset | "Este es un cliente real de Amazon con historial. Ahora también entra el filtrado colaborativo (ALS): las recomendaciones cambian según sus compras." |
| 5 | Elegir talla, agregar al carrito, ir al checkout y llenar datos de prueba | "No hay pasarela de pago: el pedido se envía por WhatsApp con el resumen. La talla no cambia el precio, porque el retail es por modelo." |
| 6 | Mostrar la Tabla 3, la Tabla 4 y las figuras | Explicar los resultados como en `NOTAS_DEFENSA.md` §5: la imagen mejora "similares" (+0,051) y en la recomendación personalizada gana la popularidad, por cómo se unieron los datos. |

## Si algo falla

- **La tienda no carga:** revisar que Docker Desktop esté abierto y correr `docker compose up -d` otra vez.
- **"Recomendados para ti" no aparece:** abrir al menos una zapatilla y volver a la portada.
- **Nada funciona:** pasar al video de respaldo.
