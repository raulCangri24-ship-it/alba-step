# Alba Step · Kit de marca

Abre [preview.html](preview.html) con doble clic. Funciona sin servidor ni conexión. [MARCA.md](MARCA.md) reúne las reglas de uso, contraste, voz y movimiento.

- `logo.svg`, `logo-negativo.svg`, `isotipo.svg`: firma original, trazada y sin fuentes.
- `isotipo-animado.svg`: amanecer de 1000 ms, una vez; estático con movimiento reducido. También abre directamente en el navegador.
- `marca.css`: colores, familias, pesos y tokens de movimiento. Incluye las fuentes para su apertura local; `fuentes/` conserva originales y licencias OFL.
- `preview.css`: estilos exclusivos del tablero. `zapatilla-muestra.svg`: ilustración de ejemplo.

Para usar los tokens en la web, publica la carpeta como recurso estático y ajusta la ruta del enlace:

```html
<link rel="stylesheet" href="/marca/marca.css">
<img src="/marca/logo.svg" alt="Alba Step" width="301" height="64">
```

```css
.accion {
  background: var(--alba-accion);
  color: var(--alba-sobre-accion);
  font: var(--alba-peso-enfasis) 14px var(--alba-fuente-texto);
  transition: background-color var(--alba-dur-rapida) var(--alba-curva-salida);
}
@media (hover: hover) and (pointer: fine) {
  .accion:hover { background: var(--alba-accion-hover); }
}
@media (prefers-reduced-motion: reduce) {
  .accion { transition: none; }
}
```

Duraciones: **140 / 240 / 1000 ms**. Curvas: `--alba-curva-salida`, `--alba-curva-entrada` y `--alba-curva-recorrido`. La lenta se reserva a la firma y a explicaciones. El SVG animado lleva una copia autónoma de los tokens: mantenerla sincronizada si se modifican. Usa el isotipo estático en favicon y navegación habitual.

El tablero y sus productos, precios y porcentajes son demostrativos. No realiza compras ni guarda datos. No se necesitan dependencias ni instalaciones.
