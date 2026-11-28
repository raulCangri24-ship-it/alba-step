# Alba Step

Identidad visual para una tienda online de zapatillas. Proyecto universitario en Perú; comunicación en español.

## Idea de marca

Un alba geométrica sobre un horizonte con remate diagonal que sugiere la suela de un paso.

El símbolo se construye con dos masas planas: un semicírculo abierto y una base con un único corte de 45°. El espacio entre ambas piezas mantiene la lectura a pequeña escala. La geometría transmite inicio, estabilidad y avance. La identidad combina un naranja tostado, negro casi puro y neutros cálidos, con composición despejada y tipografía precisa.

## Criterio de la segunda pasada

Se conservan sin cambios `logo.svg`, `logo-negativo.svg`, `isotipo.svg`, la paleta y las familias Archivo/Inter. El símbolo tiene una silueta propia, dos masas fáciles de reproducir y un espacio central que conserva su lectura a 16 px. Los neutros cálidos y el naranja ya ofrecen combinaciones accesibles; cambiar la firma o los colores no aporta una mejora clara.

La mejora está en el sistema: composición editorial con jerarquías más marcadas, superficies claras y oscuras, ejemplos de tienda en español y reglas de movimiento. El tablero amplía la muestra inicial con escala tipográfica, contrastes explícitos, pruebas de curvas y recomendaciones con un motivo visible. Se mantiene Inter porque forma parte de la identidad definida; el criterio visual de la segunda pasada prioriza esta continuidad.

## Archivos

| Archivo | Uso |
| --- | --- |
| `logo.svg` | Logotipo horizontal para blanco y hueso; símbolo naranja y palabra negra. |
| `logo-negativo.svg` | Misma geometría y proporciones para negro y carbón; símbolo naranja y palabra hueso. |
| `isotipo.svg` | Símbolo cuadrado de 64 × 64 unidades, con fondo transparente; favicon, avatar e interfaces compactas. |
| `isotipo-animado.svg` | Misma geometría final; amanecer autónomo de 1000 ms con CSS interno y movimiento reducido. |
| `marca.css` | Variables de color, tipografía y movimiento, fuentes locales y notas de contraste. |
| `preview.html` | Tablero de marca: abrir directamente con doble clic, sin servidor, instalación ni conexión. |
| `preview.css` | Composición y estilos exclusivos del tablero; no es necesario cargarlo en la tienda. |
| `zapatilla-muestra.svg` | Ilustración original de la tarjeta de ejemplo; no representa inventario real. |
| `README.md` | Inventario breve e integración de los tokens en la web. |
| `fuentes/` | Archivo Semibold e Inter Regular/Bold, con sus licencias SIL OFL 1.1. |

Todos los SVG contienen exclusivamente paths para los elementos visibles. La palabra «Alba Step» está convertida a trazos; los archivos no contienen elementos `<text>`, fuentes incrustadas, imágenes ni recursos externos. `<title>` y `<desc>` son metadatos de accesibilidad, no letras visibles. El isotipo animado añade estilos y recortes definidos también mediante paths.

## Paleta

| Color | Variable CSS | Hex | Uso |
| --- | --- | --- | --- |
| Naranja tostado | `--alba-naranja` | `#BC4B20` | Isotipo, llamadas a la acción y enlaces sobre claro. |
| Naranja oscuro | `--alba-naranja-oscuro` | `#AD3F17` | Botón al pasar el cursor o recibir interacción. |
| Negro | `--alba-negro` | `#0D0D0D` | Wordmark, titulares, texto principal y fondos de marca. |
| Carbón | `--alba-carbon` | `#252321` | Superficies oscuras secundarias o texto sobre claro. |
| Gris cálido | `--alba-gris` | `#68615B` | Descripciones, tallas, leyendas y texto auxiliar sobre claro. |
| Hueso / blanco cálido | `--alba-hueso`, `--alba-blanco-calido` | `#F7F4EF` | Fondo general y texto sobre oscuro. Ambas variables comparten valor. |
| Blanco | `--alba-blanco` | `#FFFFFF` | Fondos de producto y texto de botones naranjas. |
| Arena | `--alba-arena` | `#DDD5CA` | Separadores decorativos y superficies de apoyo; texto auxiliar sobre oscuro. |

Dar predominio a los fondos claros, al negro y al espacio libre. Reservar el naranja para el símbolo y las acciones que deban destacar. Aplicar colores planos, sin degradados, brillos ni sombras sobre el logo.

### Contraste verificado

Ratios calculados con luminancia relativa sRGB: convertir cada canal a su valor lineal; `L = 0,2126 R + 0,7152 G + 0,0722 B`; contraste `(L más clara + 0,05) / (L más oscura + 0,05)`. Se muestran con dos decimales; el dictamen se calcula antes del redondeo.

AA exige **4,5:1 para texto normal** y **3:1 para texto grande**: al menos 24 px regular o 18,67 px en negrita. Los componentes y gráficos necesarios para comprender la interfaz requieren 3:1 frente a sus colores adyacentes. Los logotipos están exentos del requisito de contraste para texto; aun así, el símbolo supera 3:1 en los fondos definidos.

| Texto / fondo | Ratio | Aplicación |
| --- | ---: | --- |
| Negro / hueso | **17,72:1** | AA texto normal: titulares y lectura. |
| Carbón / hueso | **14,27:1** | AA texto normal. |
| Gris / hueso | **5,55:1** | AA texto normal: información secundaria. |
| Naranja / hueso | **4,60:1** | AA texto normal: enlaces, siempre subrayados. |
| Naranja oscuro / hueso | **5,47:1** | AA texto normal: enlaces en hover. |
| Negro / blanco | **19,44:1** | AA texto normal: fichas de producto. |
| Gris / blanco | **6,09:1** | AA texto normal: descripciones. |
| Naranja / blanco | **5,04:1** | AA texto normal: enlaces. |
| Blanco / naranja | **5,04:1** | AA texto normal: botón principal. |
| Blanco / naranja oscuro | **6,00:1** | AA texto normal: botón en hover. |
| Hueso / naranja | **4,60:1** | AA texto normal; se prefiere blanco en botones por su mayor contraste. |
| Hueso / negro | **17,72:1** | AA texto normal: versión negativa y fondos oscuros. |
| Arena / negro | **13,37:1** | AA texto normal: leyendas en oscuro. |
| Hueso / carbón | **14,27:1** | AA texto normal. |
| Arena / carbón | **10,77:1** | AA texto normal. |
| Naranja / negro | **3,86:1** | Gráficos y texto grande; no usar para texto normal. |
| Naranja / carbón | **3,11:1** | Gráficos y texto grande; no usar para texto normal. |
| Arena / hueso | **1,33:1** | Solo decoración; no usar como texto ni como único borde de un control. |

No colocar texto pequeño negro sobre naranja: esa combinación da **3,86:1**. El gris cálido tampoco sirve para texto sobre negro (**3,19:1**). En fondos oscuros, cambiar el texto auxiliar a arena. Los bordes arena de la muestra son decorativos; el botón se reconoce por su relleno naranja, que contrasta **5,04:1** con blanco. El foco es negro sobre claro y hueso sobre oscuro; dejar al menos 3 px de separación con el control.

## Tipografías

| Función | Familia | Pesos | Criterio |
| --- | --- | --- | --- |
| Titulares | [Archivo, en Google Fonts](https://fonts.google.com/specimen/Archivo) | Semibold **600** | Construcción firme y compacta; presencia sobria sin ornamentos. |
| Texto e interfaz | [Inter, en Google Fonts](https://fonts.google.com/specimen/Inter) | Regular **400**, Bold **700** | Legibilidad en español, precios y tallas; jerarquía clara en pantallas pequeñas. |

Ambas familias tienen licencia libre **SIL Open Font License 1.1**, permiten uso web y comercial y se incluyen localmente. `marca.css` también incorpora copias idénticas como data URI para cargar las fuentes al abrir `preview.html` con `file://`. Conservar los avisos de copyright y las licencias al redistribuir los archivos tipográficos o la hoja CSS. Fuentes oficiales de licencia: [Archivo](https://github.com/google/fonts/blob/main/ofl/archivo/OFL.txt) e [Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt). Los archivos locales proceden de copias de estas familias incluidas en la biblioteca HyperFrames disponible en el entorno de trabajo; se conservan sin modificar.

- Titular de portada: Archivo 600, entre 42 y 80 px según el ancho; interlineado 1,1 y espaciado entre letras de −0,035 em. En la portada editorial del tablero se admite 88 px, interlineado 1,02 y espaciado −0,052 em. Las muestras de escala se adaptan al ancho disponible.
- Títulos de sección: Archivo 600, entre 28 y 40 px; producto, entre 24 y 26 px.
- Texto general: Inter 400, 16 px e interlineado 1,6. Usar 14 px en fichas y 12–13 px únicamente en leyendas de apoyo.
- Botones y precios: Inter 700; botones de al menos 48 px de alto. Precios con números tabulares y el prefijo peruano `S/`.
- Usar mayúscula inicial y escritura natural. Evitar párrafos en mayúsculas, cursivas simuladas y pesos que no se hayan cargado.

El wordmark parte de **Archivo Semibold 600**, con espaciado óptico ajustado para «Alba Step» y conversión final a trazos. Usar siempre el SVG como activo de marca; el texto escrito con la fuente no reemplaza al logo.

## Movimiento

### Principios

Movimiento **sobrio, con propósito y finito**. Cada gesto debe responder a una acción, orientar un cambio de estado o explicar la marca. Cuanto más frecuente sea la acción, más breve debe ser la respuesta. Sin rebotes, elasticidad, giros, efectos de seguimiento del cursor ni bucles decorativos. No animar la entrada de cada sección del tablero: el contenido debe estar disponible de inmediato.

### Tokens de duración

| Variable | Valor | Uso |
| --- | ---: | --- |
| `--alba-dur-rapida` | **140 ms** | Color de botones y enlaces; presión sutil con ratón. |
| `--alba-dur-media` | **240 ms** | Apariciones puntuales, cambios de estado y revelado de la base del isotipo. |
| `--alba-dur-lenta` | **1000 ms** | Firma de marca y demostraciones explicativas; nunca una espera impuesta en la interfaz. |

La interacción cotidiana permanece por debajo de 300 ms. La duración lenta es una excepción expresiva para una exposición ocasional, no para menús, filtros, carrito ni botones.

### Curvas

| Variable | Valor | Uso |
| --- | --- | --- |
| `--alba-curva-salida` | `cubic-bezier(0.16, 1, 0.3, 1)` | **Ease-out expo**: arranque inmediato y frenado progresivo. Firma del amanecer y respuesta rápida. «Salida» describe la desaceleración, no una desaparición. |
| `--alba-curva-entrada` | `cubic-bezier(0.23, 1, 0.32, 1)` | Aparición breve de componentes y cambios de color. También desacelera; nunca retrasa la respuesta con una aceleración inicial lenta. |
| `--alba-curva-recorrido` | `cubic-bezier(0.77, 0, 0.175, 1)` | Traslado A → B de un elemento ya visible, reservado a demostraciones explicativas. Acelera y desacelera; no usar en la respuesta de un botón. |

Las tres tarjetas del tablero emparejan rápida/salida, media/entrada y lenta/recorrido. Usan transiciones que pueden interrumpirse desde su posición actual. La tercera curva es un token adicional a los dos principales para hacer explícita la diferencia entre responder y recorrer.

### Qué se anima

- Botones: color en 140 ms; presión máxima `scale(0.98)` y desplazamiento del icono de 1 px con ratón. Limitar el hover a `(hover: hover) and (pointer: fine)`.
- Componentes ocasionales: `opacity` y desplazamientos discretos con duración media. Al cerrar, recorrer el mismo camino de entrada. Nombrar cada propiedad en `transition`; evitar `transition: all`.
- Firma de marca: solo `isotipo-animado.svg`, una vez al abrir o al pulsar «Repetir» en el tablero. En una web se utiliza en una presentación ocasional; cabecera, favicon y navegación habitual conservan `isotipo.svg`.
- Demostraciones: tres cajas que recorren una guía al pasar el cursor. Pulsación alternable en táctil. El foco por teclado es inmediato y visible, sin desplazamiento animado.

### Qué nunca se anima

La palabra del logo, sus proporciones y colores; precios, tallas, porcentajes y texto durante su lectura; el orden de productos sin una acción que lo explique; el foco de teclado. Ningún bucle, destello, parpadeo o aparición que oculte contenido esencial. No animar `width`, `height`, márgenes ni posiciones de layout. Preferir `transform` y `opacity`; el recorte del isotipo es fijo y su ventana de revelado se traslada con `transform`.

### El amanecer

La base se revela de izquierda a derecha entre **0 y 240 ms**, manteniendo su corte diagonal. El arco sube desde detrás del horizonte entre **140 y 1000 ms**, con ease-out expo. Es una orquestación breve con dos fases solapadas; sin bucle, rebote ni cambio de escala. La imagen final conserva exactamente los dos paths y la posición de `isotipo.svg`. Esta secuencia es la única excepción autorizada al movimiento relativo de las piezas del símbolo.

El SVG contiene su propio CSS y una copia de los tokens que necesita: al usarlo mediante `<img>` u `<object>`, no hereda las variables de la página. Si cambia el sistema, actualizar también esa copia. No depende de scripts, fuentes ni red. El botón «Repetir» del tablero vuelve a insertar el documento SVG para iniciar una nueva ejecución.

### Movimiento reducido

Respetar `@media (prefers-reduced-motion: reduce)` desde la primera carga y cuando la preferencia cambie con la página abierta. El isotipo presenta directamente su estado final; las cajas no se desplazan y los botones no se escalan. «Repetir» queda desactivado con una explicación visible. Mantener los mensajes de estado y el foco, aunque no haya animación.

En la web, retirar animaciones y transformaciones decorativas en esa media query; conservar el contenido completo, sin retrasos. Los cambios de color pueden ser inmediatos. No reducir únicamente la duración del amanecer: mostrar su composición final. Las variables no desactivan por sí solas el movimiento; cada componente debe aplicar esta regla. `preview.css` y el SVG ya la incluyen.

## Tono de voz

Formal y cercano, directo y sereno. Hablar de tú con respeto. Priorizar palabras concretas: zapatillas, par, talla, precio, carrito. Frases breves y puntuación contenida. Describir características verificables; la sensación premium surge de la claridad y del cuidado visual.

Evitar emojis, exceso de signos de admiración, anglicismos innecesarios, urgencia artificial y promesas de comodidad, autenticidad o rendimiento que no estén respaldadas.

### Cinco ejemplos para la tienda

| Ubicación | Texto |
| --- | --- |
| Titular de portada | **Tu próximo paso empieza aquí.** |
| Botón de compra | **Añadir al carrito** |
| Bloque de recomendaciones | **Recomendados para ti** — Una selección para encontrar tu próximo par. |
| Bloque de productos similares | **Zapatillas similares** — Más opciones con el estilo que buscas. |
| Carrito vacío | **Tu carrito está vacío. Encuentra el par que te acompañará hoy.** |

## Reglas de uso del logo

### Construcción y proporciones

- Logotipos horizontales: `viewBox="0 0 300.642 64"`, relación aproximada **4,6975:1**. Isotipo: `viewBox="0 0 64 64"`.
- La forma visible del isotipo ocupa `x=8…56`, `y=12…52`. El grosor es **8 unidades**; la separación vertical entre arco y base también es de **8 unidades**. La base termina en un corte de 45°.
- La palabra comienza aproximadamente en `x=80`, con 24 unidades de separación respecto al extremo derecho del símbolo. Las versiones clara y negativa tienen exactamente los mismos trazos y posiciones.
- Todos los fondos de los SVG son transparentes. El panel de fondo se define en la aplicación.

### Tamaño mínimo y área de protección

- Logotipo completo: **32 px de alto**, equivalente a unos **150,3 px de ancho**. Para cabeceras amplias, preferir 40–48 px de alto. Por debajo de 32 px, usar solo el isotipo.
- Isotipo: **24 × 24 px** para uso habitual. A ese tamaño, el grosor y el espacio central son de 3 px. Para favicon se permite **16 × 16 px**, donde ambos conservan 2 px. La muestra incluye 16, 24, 32 y 64 px sobre claro y negro.
- Definir `u` como el grosor del símbolo: **8 unidades** de la cuadrícula original. Mantener al menos **1u de espacio exterior adicional** en los cuatro lados del SVG, separado de texto, imágenes y bordes. A 32 px de alto del logo, `u = 4 px`; a 24 px del isotipo, `u = 3 px`.
- Conservar los márgenes internos del archivo. No recortar el `viewBox`. Insertar los logos con altura automática o dimensiones proporcionales; no estirar ni comprimir.

### Fondos y variantes

- Sobre blanco o hueso: `logo.svg`.
- Sobre negro o carbón: `logo-negativo.svg`.
- El isotipo naranja funciona en los cuatro fondos. Para un avatar, colocar el SVG centrado sobre hueso o negro respetando el área de protección.
- Sobre fotografía o fondos de otros colores, colocar primero un panel plano blanco, hueso o negro con espacio suficiente.
- Si la reproducción exige una sola tinta, unificar todos los paths en negro sobre claro o en hueso sobre negro; mantener intacta la geometría.

No rotar, separar o reordenar las piezas; no reconstruir el wordmark; no añadir contornos, degradados, biseles, sombras, rayos, rayitas de velocidad ni pictogramas de zapatilla al logo. No usar únicamente la palabra «Step» ni cambiar el naranja de una versión a otra.

### Accesibilidad y uso web

Los SVG incluyen título y descripción accesibles. Al usarlos mediante `<img>`, añadir `alt="Alba Step"`. Si el logo es el único contenido del enlace de inicio, usar un nombre accesible como `aria-label="Alba Step, ir al inicio"`. Las repeticiones puramente decorativas pueden llevar `alt=""`.

```html
<link rel="icon" type="image/svg+xml" href="marca/isotipo.svg">
<img src="marca/logo.svg" alt="Alba Step" width="301" height="64"
     style="width:150.321px;height:auto">
```

## Muestra y verificación

Abrir `preview.html` directamente desde el explorador de archivos. Todos sus recursos se encuentran dentro de `marca/`; no hay CDN, peticiones de red ni dependencias de un servidor. La ilustración, el modelo Horizonte y el precio de la tarjeta son ejemplos, no información de inventario. El botón incrementa un contador temporal en la página y no realiza compras ni guarda datos.

Validar los SVG con los siguientes comandos, desde la raíz del proyecto:

```sh
python3 -c "import xml.dom.minidom,sys; xml.dom.minidom.parse('marca/logo.svg')"
python3 -c "import xml.dom.minidom,sys; xml.dom.minidom.parse('marca/logo-negativo.svg')"
python3 -c "import xml.dom.minidom,sys; xml.dom.minidom.parse('marca/isotipo.svg')"
python3 -c "import xml.dom.minidom; xml.dom.minidom.parse('marca/isotipo-animado.svg')"
python3 -c "import xml.dom.minidom; xml.dom.minidom.parse('marca/zapatilla-muestra.svg')"
```

En el navegador, comprobar también «Repetir», las tres curvas, los botones de muestra, la vista móvil y la preferencia de movimiento reducido. Los contrastes impresos se refieren siempre a la pareja de texto y fondo indicada junto a cada muestra; «AA» corresponde a texto normal.
