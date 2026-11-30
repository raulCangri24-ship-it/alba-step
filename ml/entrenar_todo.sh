#!/usr/bin/env bash
set -e

cd "$(dirname "$0")/.."
.venv/bin/python -B ml/visual.py
.venv/bin/python -B ml/atributos.py
.venv/bin/python -B ml/opiniones.py
.venv/bin/python -B ml/colaborativo.py
.venv/bin/python -B ml/evaluar.py
.venv/bin/python ml/evaluar_similares.py
.venv/bin/python ml/graficos.py
