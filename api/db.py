"""Conexión a PostgreSQL y creación de tablas."""
import os

import psycopg
from psycopg.rows import dict_row

URL = os.getenv("DATABASE_URL", "postgresql://alba:alba@localhost:5432/alba")

ESQUEMA = """
CREATE TABLE IF NOT EXISTS zapatilla (
    id INT PRIMARY KEY,
    pid TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    marca TEXT NOT NULL,
    modelo TEXT,
    colorway TEXT,
    color TEXT,
    tipo TEXT,
    material TEXT,
    publico TEXT,
    descripcion TEXT,
    descripcion_es TEXT,
    precio_usd NUMERIC(10, 2),
    precio_soles NUMERIC(10, 2) NOT NULL,
    fecha_lanzamiento DATE,
    ventas_stockx INT DEFAULT 0,
    tallas TEXT,
    imagen TEXT,
    -- calculados al cargar, para no agregar en cada consulta
    calificacion NUMERIC(3, 2),
    n_resenas INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS resena (
    resena_id TEXT PRIMARY KEY,
    usuario_id TEXT NOT NULL,
    zapatilla_id INT REFERENCES zapatilla(id),
    calificacion SMALLINT NOT NULL,
    sentimiento SMALLINT,
    texto TEXT,
    fecha DATE,
    split TEXT
);

-- Lo que hace cada visitante en la tienda (vistas, carrito, pedido por WhatsApp)
CREATE TABLE IF NOT EXISTS interaccion (
    id SERIAL PRIMARY KEY,
    sesion TEXT NOT NULL,
    zapatilla_id INT REFERENCES zapatilla(id),
    tipo TEXT NOT NULL CHECK (tipo IN ('vista', 'carrito', 'pedido')),
    fecha TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS resena_zapatilla ON resena(zapatilla_id);
CREATE INDEX IF NOT EXISTS resena_usuario ON resena(usuario_id);
"""


def conectar():
    return psycopg.connect(URL, row_factory=dict_row, autocommit=True)
