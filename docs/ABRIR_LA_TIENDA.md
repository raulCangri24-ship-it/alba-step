# Cómo abrir la tienda Alba Step en tu computadora

Para ver el sistema funcionando, sin programar ni entrenar nada. Toma unos 15 minutos la primera vez y funciona en **Windows y Mac**.

Necesitas 3 cosas:
1. **Docker Desktop** instalado.
2. **El código** (se descarga de GitHub).
3. **El paquete de datos** `AlbaStep_datos_listos.zip` (67 MB), que te pasa Raúl por Drive o WhatsApp. No está en GitHub porque contiene las fotos de StockX, que tienen derechos.

---

## Paso 1: instalar Docker Desktop (solo una vez)

Descárgalo de https://www.docker.com/products/docker-desktop e instálalo.

- **Windows:** si te pide activar WSL 2 o la virtualización, acepta y reinicia la computadora.
- Ábrelo y espera a que abajo a la izquierda diga **"Engine running"** (o que el ícono de la ballena esté fijo).

## Paso 2: descargar el código

Sin saber de Git: entra a https://github.com/raulCangri24-ship-it/alba-step, pulsa el botón verde **Code** → **Download ZIP**, y descomprímelo. Te queda una carpeta `alba-step-main`.

(Si ya usas Git: `git clone https://github.com/raulCangri24-ship-it/alba-step.git`.)

## Paso 3: agregar el paquete de datos

1. Descomprime `AlbaStep_datos_listos.zip`. Adentro hay dos carpetas: **`data`** y **`ml`**.
2. Cópialas **dentro de la carpeta del proyecto** (`alba-step-main`), junto a `README.md` y `docker-compose.yml`.
3. Si te pregunta si quieres combinar o reemplazar carpetas, di que **sí**.

Al terminar, la carpeta del proyecto debe tener: `api`, `data`, `docs`, `marca`, `ml`, `web`, `docker-compose.yml`, `README.md`.

## Paso 4: abrir la tienda

Abre una terminal **dentro de la carpeta del proyecto**:
- **Windows:** abre la carpeta en el Explorador, haz clic en la barra de dirección, escribe `cmd` y pulsa Enter.
- **Mac:** clic derecho en la carpeta → "Nuevo terminal en la carpeta".

Escribe:

```
docker compose up --build -d
```

La primera vez tarda **entre 3 y 8 minutos** (descarga y construye todo). Las siguientes veces, segundos.

Cuando termine, abre en el navegador: **http://localhost:3000**

## Paso 5: qué probar

1. En la portada verás lo más vendido y mejor valorado.
2. Abre 2 o 3 zapatillas y vuelve a la portada: aparece **"Recomendados para ti"**.
3. Dentro de una zapatilla, baja hasta **"Zapatillas similares"**.
4. En **Modo demostración** (portada) elige un cliente del dataset para ver recomendaciones con historial de compras.
5. Agrega una zapatilla al carrito y llega al checkout: el pedido se abre en WhatsApp.

## Apagarla

```
docker compose stop
```

Para volver a abrirla después: `docker compose up -d`.

---

## Si algo falla

| Problema | Solución |
|---|---|
| `Cannot connect to the Docker daemon` o `docker API` | Docker Desktop no está abierto. Ábrelo y espera a que diga "Engine running". |
| `port is already allocated` (puerto 3000, 8000 o 5432) | Otro programa usa ese puerto. Ciérralo, o cierra otro Docker que tengas encendido, y repite el comando. |
| La tienda abre pero sin zapatillas o sin fotos | Faltan las carpetas `data` y `ml` del paquete (Paso 3), o quedaron dentro de otra carpeta. Deben estar junto a `docker-compose.yml`. Luego: `docker compose down` y `docker compose up --build -d`. |
| "Recomendados para ti" no aparece | Es normal al inicio: abre al menos una zapatilla y vuelve a la portada. |
| Tarda mucho la primera vez | Es normal (descarga ~1 GB). Revisa el avance con `docker compose logs -f`. |
| Quieres empezar de cero | `docker compose down -v` y luego `docker compose up --build -d`. |

## Qué corre por dentro

Docker levanta tres "cajas": la **base de datos** (PostgreSQL, con zapatillas y reseñas), la **API** (FastAPI, que carga los modelos de ML y calcula las recomendaciones) y la **web** (Next.js, la tienda que ves). `localhost` significa "en esta misma computadora": no necesita internet para funcionar.
