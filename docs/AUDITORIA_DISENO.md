# Auditoría de diseño y plan de animación (28/11/2026)

Hecha por un agente de diseño con las skills impeccable, design-taste-frontend, high-end-visual-design, emil-design-eng, animate e improve-animations, revisando la tienda en el navegador a 1440 px (390 px con el HTML del servidor).

Datos medidos: solo se cargan Archivo 600 e Inter 400/700, y toda la interfaz usa `font-medium` (500), que el navegador muestra como 400. La aparición al hacer scroll dura 0,9 s, así que se ven tarjetas a medio aparecer.

## 1. Problemas visuales

| # | Prio | Archivo | Problema | Arreglo |
|---|---|---|---|---|
| V1 | P1 | `font-medium` en tarjeta-zapatilla, ficha-zapatilla, carrito/page, checkout, resumen-pedido, zapatillas/page | Jerarquía plana: Inter 500 no existe. Títulos de catálogo, carrito y checkout en medium; los de la portada en semibold | Precios y botones `font-bold` (Inter 700, como dice MARCA.md). Todo título Archivo `font-semibold`. Etiquetas en mayúscula en 400. No cargar Inter 500 |
| V2 | P1 | tarjeta-zapatilla (h3 `line-clamp-2`) | Nombres cortados a 390 px ("…Black (Non-…") | Quitar `line-clamp-2`; `text-[14px] sm:text-[15px]` + `min-h-[2lh]` para alinear filas |
| V3 | P1 | zapatillas/page (placeholder del buscador) | Cortado a 390 px | Placeholder corto "Modelo, marca o color" en celular; el largo desde `sm` |
| V4 | P1 | resenas-ficha + `.sello` (globals.css) | "Reseñas" en negro sobre naranja, 3,86:1 (MARCA.md lo prohíbe) | `.sello` con texto #FFFFFF (5,04:1) o etiqueta naranja sobre blanco; borrar el comentario "dorado" |
| V5 | P1 | (tienda)/page.tsx `Heroe` | Fotos en cajas `bg-white` puras sobre negro, parecen pegadas; en celular las 3 suman ~700 px | Usar `<FotoZapatilla>` (`.estudio`, hueso con multiply); en <lg solo la destacada en `aspect-[4/3]`, las otras `hidden lg:block` |
| V6 | P1 | (tienda)/page.tsx, botones del héroe | En celular tienen anchos distintos | `w-full sm:w-auto justify-center` |
| V7 | P1 | recomendados-para-ti.tsx | Sin historial, lo primero bajo el héroe es la barra punteada "Modo demostración" (parece de depuración). Con historial, la fila aparece de golpe y empuja el resto | (a) Mover la barra debajo de "Lo más vendido" como franja `bg-(--color-nube)` con borde sólido `--color-linea`. (b) Estado `cargando`: 5 tarjetas esqueleto (foto cuadrada + 3 líneas) con la clase `.esqueleto`, que ya existe |
| V8 | P2 | globals.css `@theme` | Grises fríos (#707072, #4B4B4D, #E5E5E5, #CACACB, #FAFAFA; #BDBDBD/#E8E8E8 sobre negro; #F5F5F5 en el vuelo) que no son de la marca | `--color-gris #68615B`, `--color-gris-fuerte #252321`, `--color-linea #DDD5CA`, `--color-nube-suave #F7F4EF`. Texto auxiliar sobre negro `#DDD5CA` (héroe, cabecera, pie). `--color-linea-fuerte` cálido sin bajar su contraste. vuelo-al-carrito con fondo #F7F4EF |
| V9 | P2 | ficha-zapatilla | En celular la talla y la compra quedan bajo el pliegue; la descripción en inglés es un bloque largo | (a) Barra fija abajo (<lg) con precio y "Agregar", visible cuando el botón principal sale de pantalla (IntersectionObserver), `pb-[env(safe-area-inset-bottom)]`, fondo blanco con borde superior. (b) Texto en inglés dentro de `<details>` "Descripción original (inglés)", cerrado |
| V10 | P2 | carrito/page + resumen-pedido | Los resúmenes de carrito y checkout no se parecen | Una sola caja: `bg-(--color-nube) p-6 sm:p-8`, título Archivo semibold 24 px |
| V11 | P2 | checkout.tsx | Hueco grande a 1440 px | `lg:grid-cols-[minmax(0,640px)_400px] lg:justify-between`, sin `max-w-2xl` en la sección |
| V12 | P2 | zapatillas/ (no hay loading.tsx) | Sin respuesta visible al filtrar o abrir una ficha | `zapatillas/loading.tsx` (8 esqueletos) y `zapatillas/[slug]/loading.tsx` (foto cuadrada + bloques), con `.esqueleto` |
| V13 | P2 | tarjeta-zapatilla | La barra negra "Ver zapatilla" tapa la suela; patrón genérico | Quitar el `<span>`; lo reemplaza A4 |
| V14 | P3 | globals.css | ~700 líneas sin uso heredadas de otro proyecto (combo-*, pago-*, carrusel-coverflow, marquee, vitrina, boton-combo, nosotros, aviso-envio, grano) y comentarios de morado, dorado, Cormorant, Jost | Borrar tras verificar con grep que ningún .tsx las usa. Conservar `.esqueleto`, `.filtro-grupo`, `.coincide`, `.campo`, `.estudio`, `.cifra` y `.sello` |
| V15 | P3 | estado-vacio.tsx | Borde punteado sobre #FAFAFA | Fondo `--color-nube`, borde sólido `--color-linea`, título semibold; isotipo de 32 px en gris arriba |

## 2. Animaciones

Reglas comunes:
- **Curvas:** variables `--ease-out: cubic-bezier(0.23,1,0.32,1)` y `--ease-in-out: cubic-bezier(0.77,0,0.175,1)`; en GSAP, `expo.out` y `power3.out`.
- **Propiedades:** solo `transform` y `opacity`.
- **Reduced-motion:** con `prefers-reduced-motion: reduce`, el JS hace `return` temprano y el CSS usa `@media (prefers-reduced-motion: reduce){transition:none;animation:none}`.

**A1 (P1): entrada del héroe y "sol que sale"**
- **Dónde:** nuevo `components/heroe-entrada.tsx` (cliente) envolviendo el texto y la rejilla del `Heroe`.
- **Isotipo:** SVG de 20 px en línea, a la izquierda de "Nueva temporada", con los 2 paths de `marca/isotipo.svg`.
- **Línea de tiempo (gsap.timeline):**
  1. Horizonte: `scaleX` 0→1 desde la izquierda, 0,35 s, `expo.out`.
  2. Sol: `y` 10→0 dentro de un clipPath que corta en y=36, 0,5 s, `expo.out`, con −0,15 s de solape.
  3. Líneas del h1: cada una envuelta en un `span` con `overflow:hidden`, `yPercent` 100→0, 0,6 s, `stagger` 0,08.
  4. Párrafo y botones: `autoAlpha` con `y` 12→0, 0,4 s, `stagger` 0,05.
  5. Fotos: `autoAlpha` con `scale` 0,98→1, 0,5 s, `stagger` 0,06.
- **Duración total:** 1,1 s como máximo.
- **Frecuencia:** una vez por sesión (`sessionStorage` "alba-heroe-visto").
- **Reduced-motion:** no corre.
- **Sin parpadeo:** ocultar antes de hidratar con `[data-heroe-oculto]{opacity:0}`, aplicado solo si `matchMedia` lo permite; usar `useLayoutEffect`.

**A2 (P1): "Recomendados para ti" al actualizarse**
- **Dónde:** `recomendados-para-ti.tsx`, con un ref en la rejilla.
- **Cuando cambia `clave` y llegan recomendaciones nuevas:**
  1. Las tarjetas viejas: `autoAlpha` →0 en 0,12 s.
  2. Se cambian los datos.
  3. Las nuevas: `autoAlpha` 0→1 con `y` 10→0, 0,32 s, `expo.out`, `stagger` 0,04.
  4. La bajada ("Según…"): fundido cruzado de 0,2 s.
- **Primera vez:** el esqueleto de V7 se reemplaza por las tarjetas con esa misma entrada.
- **Detalles:** no animar la altura; quitar `data-revela` de estas tarjetas (prop `revela={false}` en `TarjetaZapatilla`) para que no se animen dos veces.
- **Reduced-motion:** cambio instantáneo.

**A3 (P1): entrada a la ficha**
- **Dónde:** `ficha-zapatilla.tsx`, al montar.
- **Foto:** `clipPath` de `inset(6%)` a `inset(0%)` y la img con `scale` 1,04→1, 0,55 s, `expo.out`.
- **Columna de datos** (marca, h1, meta, precio, tallas, botones): `autoAlpha` con `y` 12→0, 0,4 s, `stagger` 0,04 y 0,1 s de retardo.
- **Opcional, solo con `hover: hover`:** zoom de la foto siguiendo el cursor (`scale` 1,6 con `transformOrigin` en el cursor, `gsap.quickTo` 0,25 s, `power3.out`); al salir vuelve a 1.
- **Reduced-motion:** nada.

**A4 (P1): tarjeta**
- **Imagen:** `scale` 1,04 con `transition: transform 450ms var(--ease-out)`, solo dentro de `@media (hover:hover)`.
- **Nombre:** subrayado que crece (`background-size` de 0 a 100 % en 250 ms).
- **Al presionar el enlace:** `:active` con `scale` 0,985 en 120 ms.
- **Foco:** `focus-visible:outline-2 outline-offset-4 outline-(--color-tinta)`.
- **Reduced-motion:** sin escalas, solo el subrayado.

**A5 (P1): botones**
- **Clases:** `.boton-primario` y `.boton-secundario` en globals.css, aplicadas en héroe, ficha, carrito, checkout, aviso del vuelo y estado vacío.
- **Transición:** `background-color` 160 ms con `ease`, y `transform` 120 ms con `var(--ease-out)`.
- **Al presionar:** `:active` con `scale(0.97)`.
- **Flecha:** `[data-flecha]` se desplaza 3 px a la derecha al pasar el cursor, 200 ms.
- **Deshabilitado:** sin `transform`.
- **Reduced-motion:** solo cambia el color.

**A6 (P1): talla elegida**
- **Cambio de estado:** fondo, borde y color en 150 ms.
- **Al hacer clic:** `scale` 0,96→1, 160 ms, `expo.out`.
- **Leyenda:** muestra la talla elegida ("Elige tu talla (EU) · 42") con un fundido de 150 ms.
- **Si se intenta agregar sin talla:**
  - el `fieldset` se sacude en `x` [0,−6,6,−3,0] durante 300 ms;
  - los bordes se ponen en `--color-peligro` por 1,2 s;
  - en <lg, `scrollIntoView` centrado y suave.
- **Reduced-motion:** sin sacudida ni escala; scroll `auto`.

**A7 (P1): agregar al carrito**
- **Botón:** mantiene el ancho. El texto "Agregar al carrito →" hace fundido cruzado con "✓ Agregado" (`y` 0→−8 y 8→0, 180 ms). El fondo pasa a `--color-tinta` durante 1,8 s.
- **Vuelo:** 0,7→0,55 s; curva `back.in(1.1)` reemplazada por `power2.in`; escala final 0,25; fondo #F7F4EF sin borde.
- **Contador:** `scale` 1→1,25→1 en 260 ms, `expo.out`, en lugar del yoyo en y.
- **Aviso:** retardo de 0,45 a 0,3 s; el título con `line-clamp-2` en lugar de `truncate`.
- **Reduced-motion:** sin vuelo ni salto.

**A8 (P1): aparición al hacer scroll** (`movimiento.tsx`)
- **Parámetros:** `duration` 0,9→0,5; `y` 28→14; `ease` `expo.out`; `start` "top 96%"; elementos tardíos 0,3 s.
- **Escalonado:** `stagger: { each: 0.04, amount: 0.2 }`.
- **Limpieza:** borrar `data-paralaje`, que no se usa.

## 3. Orden sugerido

V1 → V2/V3/V4 → A8 → A5/A4 (quitando V13) → V5/V6 + A1 → V7 + A2 → A6/A7 → A3 → P2 → P3.
