#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Descarga y valida imágenes de zapatillas desde StockX
Proyecto universitario: sistema recomendador Alba Step
"""

import re
import json
import hashlib
import io
import os
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from collections import defaultdict, Counter

import pandas as pd
import requests
from PIL import Image

# Configuración
DATA_DIR = Path("data")
RAW_CSV = DATA_DIR / "raw" / "df_384_looc.csv"
IMG_DIR = DATA_DIR / "imagenes"
OUT_CSV = DATA_DIR / "imagenes_ok.csv"
OUT_LOG = DATA_DIR / "imagenes_log.json"
# Lista oficial del catálogo (solo ids de StockX, sin fotos). Si existe, se bajan
# EXACTAMENTE esas zapatillas: así todo el equipo obtiene el mismo catálogo y las
# mismas cifras. Sin este archivo se usan las cuotas por marca de abajo.
CATALOGO = Path(__file__).resolve().parent / "catalogo.csv"

# Cuotas por marca (imágenes válidas requeridas)
CUOTAS = {
    "Nike": 450,
    "adidas": 350,
    "New Balance": 150,
    "ASICS": 120,
    "Puma": 100,
    "Reebok": 100,
    "Converse": 100,
    "Vans": 100,
    "Saucony": 60,
    "Timberland": 40
}

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
TIMEOUT = 10
MAX_WORKERS = 16
MIN_SIZE = 200  # lado mínimo en píxeles
TARGET_SIZE = 224  # tamaño cuadrado final
JPEG_QUALITY = 90


def recon(title):
    """Reconstruye URL base desde el título"""
    t = re.sub(r"[^A-Za-z0-9 \-]", "", str(title)).strip()
    t = re.sub(r"\s+", "-", t)
    t = re.sub(r"-+", "-", t)
    return t


def recon_urlkey(urlkey):
    """Reconstruye URL capitalizando palabras desde urlKey"""
    words = str(urlkey).split('-')
    capitalized = '-'.join(w.capitalize() for w in words if w)
    return capitalized


def recon_title_no_year(title):
    """Reconstruye título quitando año al final (ej: 'Shoe 2023' -> 'Shoe')"""
    t = recon(title)
    t = re.sub(r'-\d{4}$', '', t)
    return t


def recon_title_no_colorway(title):
    """Reconstruye título quitando probable colorway (última palabra)"""
    t = recon(title)
    parts = t.rsplit('-', 1)
    if len(parts) > 1:
        return parts[0]
    return t


# Variantes de URL a intentar (orden de prioridad)
def get_url_variants(row):
    """Genera lista de variantes de URL para intentar"""
    title_std = recon(row['title'])
    variants = [
        f"https://images.stockx.com/images/{title_std}-Product.jpg",
        f"https://images.stockx.com/images/{title_std}.jpg",
        f"https://images.stockx.com/images/{title_std}-Product.png",
    ]
    
    if pd.notna(row.get('urlKey')):
        urlkey_cap = recon_urlkey(row['urlKey'])
        variants.extend([
            f"https://images.stockx.com/images/{urlkey_cap}-Product.jpg",
            f"https://images.stockx.com/images/{urlkey_cap}.jpg",
        ])
    
    title_no_year = recon_title_no_year(row['title'])
    if title_no_year != title_std:
        variants.extend([
            f"https://images.stockx.com/images/{title_no_year}-Product.jpg",
            f"https://images.stockx.com/images/{title_no_year}.jpg",
        ])
    
    title_no_cw = recon_title_no_colorway(row['title'])
    if title_no_cw != title_std and title_no_cw != title_no_year:
        variants.extend([
            f"https://images.stockx.com/images/{title_no_cw}-Product.jpg",
        ])
    
    return variants


def descargar_imagen(url):
    """Descarga una imagen y retorna contenido + código de estado"""
    try:
        r = requests.get(url, headers={'User-Agent': UA}, timeout=TIMEOUT)
        if r.status_code == 200:
            ct = r.headers.get('content-type', '')
            if ct.startswith('image'):
                return r.content, 200
            else:
                return None, 'no-image-content-type'
        else:
            return None, r.status_code
    except requests.Timeout:
        return None, 'timeout'
    except Exception as e:
        return None, type(e).__name__


def validar_y_guardar(content, pid):
    """Valida imagen, procesa y guarda en disco. Retorna dict con info o None si falla"""
    try:
        img = Image.open(io.BytesIO(content))
        w, h = img.size
        
        if min(w, h) < MIN_SIZE:
            return None
        
        if img.mode in ('RGBA', 'LA', 'P'):
            rgb_img = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'P':
                img = img.convert('RGBA')
            rgb_img.paste(img, mask=img.split()[-1] if img.mode in ('RGBA', 'LA') else None)
            img = rgb_img
        elif img.mode != 'RGB':
            img = img.convert('RGB')
        
        max_side = max(w, h)
        square_img = Image.new('RGB', (max_side, max_side), (255, 255, 255))
        offset_x = (max_side - w) // 2
        offset_y = (max_side - h) // 2
        square_img.paste(img, (offset_x, offset_y))
        
        final_img = square_img.resize((TARGET_SIZE, TARGET_SIZE), Image.Resampling.LANCZOS)
        
        out_path = IMG_DIR / f"{pid}.jpg"
        final_img.save(out_path, 'JPEG', quality=JPEG_QUALITY, optimize=True)
        
        md5_hash = hashlib.md5(out_path.read_bytes()).hexdigest()
        
        return {
            'pid': pid,
            'ancho_original': w,
            'alto_original': h,
            'md5': md5_hash
        }
    except Exception:
        return None


def procesar_fila(row, md5_vistos):
    """Procesa una fila: intenta descargar imagen, valida y guarda"""
    pid = row['pid']
    out_path = IMG_DIR / f"{pid}.jpg"
    
    if out_path.exists():
        try:
            md5_hash = hashlib.md5(out_path.read_bytes()).hexdigest()
            if md5_hash not in md5_vistos:
                img = Image.open(out_path)
                # Nota: perdimos dimensiones originales, usar 224 como placeholder
                return {
                    'status': 'skip-existe',
                    'info': {
                        'pid': pid,
                        'ancho_original': 224,
                        'alto_original': 224,
                        'md5': md5_hash,
                        'url': 'cached'
                    }
                }
        except Exception:
            pass  # Si falla leer, re-descargar
    
    variants = get_url_variants(row)
    
    last_code = 'unknown'
    for idx, url in enumerate(variants):
        content, code = descargar_imagen(url)
        last_code = code
        
        if content:
            info = validar_y_guardar(content, pid)
            if info:
                if info['md5'] in md5_vistos:
                    out_path.unlink()
                    return {
                        'status': 'duplicado-md5',
                        'code': code,
                        'variant_idx': idx,
                        'url': url
                    }
                else:
                    md5_vistos.add(info['md5'])
                    info['url'] = url
                    return {
                        'status': 'ok',
                        'code': code,
                        'variant_idx': idx,
                        'info': info
                    }
            else:
                continue
    
    return {
        'status': 'fallo',
        'last_code': last_code,
        'variants_tried': len(variants)
    }


def main():
    print("=== Descarga de Imágenes StockX ===\n")
    
    IMG_DIR.mkdir(exist_ok=True)
    
    print(f"Cargando {RAW_CSV}...")
    df = pd.read_csv(RAW_CSV, usecols=lambda c: not c.isdigit(), low_memory=False)
    print(f"Total de filas: {len(df):,}\n")
    
    df['retailPrice'] = pd.to_numeric(df['retailPrice'], errors='coerce')
    df = df[df['retailPrice'] > 0].copy()
    print(f"Filas con retailPrice > 0: {len(df):,}")
    
    df = df.drop_duplicates(subset='title', keep='first')
    print(f"Después de eliminar títulos duplicados: {len(df):,}\n")
    
    if CATALOGO.exists():
        lista = set(pd.read_csv(CATALOGO)["pid"])
        df = df[df["pid"].isin(lista)].copy()
        CUOTAS.clear()
        CUOTAS.update(df["brand"].value_counts().to_dict())
        print(f"Usando el catálogo oficial ({CATALOGO.name}): {len(df):,} zapatillas\n")

    if 'market.deadstockSold' in df.columns:
        df['deadstock_num'] = pd.to_numeric(df['market.deadstockSold'], errors='coerce').fillna(0)
    else:
        df['deadstock_num'] = 0
    
    resultados = []
    stats_por_marca = {}
    md5_vistos = set()
    
    if OUT_CSV.exists():
        try:
            existing = pd.read_csv(OUT_CSV)
            md5_vistos = set(existing['md5'].values)
            print(f"MD5s existentes cargados: {len(md5_vistos)}\n")
        except Exception:
            pass
    
    for marca, cuota in CUOTAS.items():
        print(f"\n--- Procesando {marca} (cuota: {cuota}) ---")
        
        df_marca = df[df['brand'] == marca].copy()
        df_marca = df_marca.sort_values('deadstock_num', ascending=False)
        
        print(f"Filas disponibles: {len(df_marca):,}")
        
        if len(df_marca) == 0:
            print(f"⚠️  No hay datos para {marca}")
            stats_por_marca[marca] = {
                'cuota': cuota,
                'validas': 0,
                'intentos': 0,
                'errores': {},
                'variantes': {}
            }
            continue
        
        validas = 0
        intentos = 0
        errores_http = Counter()
        variantes_ok = Counter()
        
        # Procesar en lotes de 64 filas: así se detiene apenas llega a la cuota
        # (antes mandaba todas las filas de la marca de una vez).
        filas = [row for _, row in df_marca.iterrows()]
        with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
            for inicio in range(0, len(filas), 64):
                if validas >= cuota:
                    break
                lote = filas[inicio:inicio + 64]
                for result in executor.map(lambda r: procesar_fila(r, md5_vistos), lote):
                    if validas >= cuota:
                        break
                    intentos += 1
                    if result['status'] in ('ok', 'skip-existe'):
                        if result['info']['md5'] in {r['md5'] for r in resultados}:
                            errores_http['duplicado-md5'] += 1
                            continue
                        resultados.append(result['info'])
                        validas += 1
                        if result['status'] == 'ok':
                            variantes_ok[result['variant_idx']] += 1
                    elif result['status'] == 'duplicado-md5':
                        errores_http['duplicado-md5'] += 1
                    elif result['status'] == 'fallo':
                        errores_http[str(result['last_code'])] += 1
        
        print(f"✓ {marca}: {validas} válidas de {intentos} intentos")
        
        stats_por_marca[marca] = {
            'cuota': cuota,
            'validas': validas,
            'intentos': intentos,
            'errores': dict(errores_http),
            'variantes': dict(variantes_ok)
        }
    
    print(f"\n=== Guardando resultados ===")
    df_out = pd.DataFrame(resultados)
    df_out.to_csv(OUT_CSV, index=False)
    elegidas = {f"{pid}.jpg" for pid in df_out['pid']}
    for archivo in IMG_DIR.glob("*.jpg"):
        if archivo.name not in elegidas:
            archivo.unlink()
    print(f"✓ Guardado {OUT_CSV} con {len(df_out)} filas")
    
    log_data = {
        'total_imagenes': len(df_out),
        'total_intentos': sum(s['intentos'] for s in stats_por_marca.values()),
        'md5_unicos': len(set(df_out['md5'])),
        'por_marca': stats_por_marca
    }
    
    with open(OUT_LOG, 'w', encoding='utf-8') as f:
        json.dump(log_data, f, indent=2, ensure_ascii=False)
    print(f"✓ Guardado {OUT_LOG}")
    
    print(f"\n=== RESUMEN FINAL ===")
    print(f"\nImágenes por marca:")
    print(f"{'Marca':<15} {'Cuota':>6} {'Válidas':>8} {'Intentos':>9}")
    print("-" * 45)
    
    total_validas = 0
    total_intentos = 0
    
    for marca, stats in stats_por_marca.items():
        print(f"{marca:<15} {stats['cuota']:>6} {stats['validas']:>8} {stats['intentos']:>9}")
        total_validas += stats['validas']
        total_intentos += stats['intentos']
    
    print("-" * 45)
    print(f"{'TOTAL':<15} {sum(CUOTAS.values()):>6} {total_validas:>8} {total_intentos:>9}")
    
    total_mb = sum(f.stat().st_size for f in IMG_DIR.glob('*.jpg')) / (1024 * 1024)
    print(f"\nPeso total en data/imagenes: {total_mb:.2f} MB")
    
    print("\n✓ Proceso completado")


if __name__ == '__main__':
    main()
