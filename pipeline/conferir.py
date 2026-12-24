"""Reabre cada GLB e USDZ publicado, mede de novo e junta tudo em src/data/medidas.json.

    python pipeline/conferir.py

Falha se algum arquivo divergir mais de 1 mm da medida declarada ou se o prato
não estiver apoiado em altura zero (ele flutuaria ou afundaria na mesa).
"""

import json
from pathlib import Path

import bpy
from mathutils import Vector

PASTA = Path(__file__).parent
PRATOS = PASTA.parent / "public" / "pratos"
TOLERANCIA_CM = 0.1


def medir(arquivo: Path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if arquivo.suffix == ".glb":
        bpy.ops.import_scene.gltf(filepath=str(arquivo))
    else:
        bpy.ops.wm.usd_import(filepath=str(arquivo))
    bpy.context.view_layer.update()
    pontos = [o.matrix_world @ v.co for o in bpy.context.scene.objects if o.type == "MESH" for v in o.data.vertices]
    minimo = Vector(min(p[i] for p in pontos) for i in range(3)) * 100
    maximo = Vector(max(p[i] for p in pontos) for i in range(3)) * 100
    return maximo - minimo, minimo.z


erros, medidas = [], {}
for slug, config in json.loads((PASTA / "pratos.json").read_text()).items():
    declarada = json.loads((PASTA / "medidas" / f"{slug}.json").read_text())
    medidas[slug] = declarada
    esperado = [declarada[k] for k in ("larguraCm", "profundidadeCm", "alturaCm")]
    if abs(max(esperado[:2]) - config["larguraCm"]) > TOLERANCIA_CM:
        erros.append(f"{slug}: reprocesse, pratos.json pede {config['larguraCm']} cm e o modelo tem {max(esperado[:2])} cm")
    for extensao in ("glb", "usdz"):
        tamanho, base = medir(PRATOS / f"{slug}.{extensao}")
        confere = all(abs(a - b) <= TOLERANCIA_CM for a, b in zip(tamanho, esperado)) and abs(base) <= TOLERANCIA_CM
        print(f"{'ok ' if confere else 'ERRO'} {slug}.{extensao}", " x ".join(f"{t:.1f}" for t in tamanho), "cm")
        if not confere:
            erros.append(f"{slug}.{extensao}: esperado {esperado}, medido {[round(t, 2) for t in tamanho]}, base em {base:.2f} cm")

if erros:
    raise SystemExit("\n".join(["Medidas divergentes:", *erros]))
(PASTA.parent / "src" / "data" / "medidas.json").write_text(json.dumps(medidas, indent=2) + "\n")
print("CONFERIDO", len(medidas), "pratos")
