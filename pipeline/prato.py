"""Transforma o escaneamento de um prato em arquivos de AR em ESCALA REAL.

    python pipeline/prato.py <slug>

Lê a entrada do prato em pipeline/pratos.json e gera em public/pratos/:
    <slug>.glb        AR no Android e visualizador 3D (1 unidade = 1 metro)
    <slug>.usdz       AR no iPhone/iPad
    <slug>-topo.webp  vista de cima, recortada exatamente na borda do prato
    <slug>-capa.webp  vista de quem está sentado à mesa
e grava as medidas finais em pipeline/medidas/<slug>.json.

A única medida que o restaurante informa é a maior largura do prato, tirada com
uma régua (`larguraCm`). Todo o resto é calculado a partir dela.
"""

import json
import math
import sys
import tempfile
from pathlib import Path

import bpy  # precisa vir antes: é ele que disponibiliza bmesh e mathutils

import bmesh
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

PASTA = Path(__file__).parent
SAIDA = PASTA.parent / "public" / "pratos"
MEDIDAS = PASTA / "medidas"

MAX_TRIANGULOS = 28_000
MAX_TEXTURA = 1024
# Fotogrametria deixa "fiapos" abaixo da mesa. Sem achatá-los, o prato flutua no AR.
PERCENTIL_BASE = 0.4


def limpar_cena():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def importar(arquivo: Path):
    if arquivo.suffix.lower() in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=str(arquivo))
    elif arquivo.suffix.lower() == ".obj":
        bpy.ops.wm.obj_import(filepath=str(arquivo))
    elif arquivo.suffix.lower() in (".usdz", ".usd", ".usdc"):
        bpy.ops.wm.usd_import(filepath=str(arquivo))
    else:
        raise SystemExit(f"Formato não suportado: {arquivo.suffix} (use glb, gltf, obj ou usdz)")

    malhas = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not malhas:
        raise SystemExit(f"{arquivo} não tem nenhuma malha")
    for o in malhas:
        matriz = o.matrix_world.copy()
        o.parent = None
        o.data = o.data.copy()
        o.data.transform(matriz)
        o.matrix_world = Matrix.Identity(4)
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in malhas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = malhas[0]
    if len(malhas) > 1:
        # join() só preserva UVs que têm o mesmo nome em todas as malhas
        for o in malhas:
            if o.data.uv_layers:
                o.data.uv_layers[0].name = "UVMap"
        bpy.ops.object.join()
    prato = bpy.context.view_layer.objects.active
    prato.name = prato.data.name = "prato"
    return prato


def vertices(prato):
    co = np.empty(len(prato.data.vertices) * 3, dtype=np.float64)
    prato.data.vertices.foreach_get("co", co)
    return co.reshape(-1, 3)


def gravar_vertices(prato, co):
    prato.data.vertices.foreach_set("co", co.astype(np.float32).ravel())
    prato.data.update()


def remover_ilhas_soltas(prato, fracao_minima):
    """Apaga pedaços desconectados pequenos (restos da mesa que o escâner pegou)."""
    bm = bmesh.new()
    bm.from_mesh(prato.data)
    extensao = max(prato.dimensions)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=extensao * 1e-5)
    bm.verts.ensure_lookup_table()
    visitados, descartar, total = set(), [], len(bm.faces)
    for v in bm.verts:
        if v.index in visitados:
            continue
        pilha, ilha = [v], []
        visitados.add(v.index)
        while pilha:
            atual = pilha.pop()
            ilha.append(atual)
            for a in atual.link_edges:
                outro = a.other_vert(atual)
                if outro.index not in visitados:
                    visitados.add(outro.index)
                    pilha.append(outro)
        faces = {f for vert in ilha for f in vert.link_faces}
        if len(faces) < total * fracao_minima:
            descartar.extend(ilha)
    bmesh.ops.delete(bm, geom=descartar, context="VERTS")
    bm.to_mesh(prato.data)
    bm.free()


def recortar(prato, recorte):
    """Mantém só o que cai dentro do círculo do prato.

    `centro` e `raio` são frações da largura da imagem -topo.webp, medidas a partir
    do canto superior esquerdo: abra a imagem, meça o círculo do prato e divida.
    """
    co = vertices(prato)
    minimo, maximo = co.min(0), co.max(0)
    lado = (maximo - minimo)[:2].max()
    cx = minimo[0] + recorte["centro"][0] * lado
    cy = maximo[1] - recorte["centro"][1] * lado
    fora = np.hypot(co[:, 0] - cx, co[:, 1] - cy) > recorte["raio"] * lado
    bm = bmesh.new()
    bm.from_mesh(prato.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.flatnonzero(fora)], context="VERTS")
    bm.to_mesh(prato.data)
    bm.free()


def para_escala_real(prato, largura_cm, percentil_base):
    co = vertices(prato)
    co *= (largura_cm / 100) / (co.max(0) - co.min(0))[:2].max()
    base = np.percentile(co[:, 2], percentil_base)
    co[:, 2] = np.maximum(co[:, 2], base) - base
    meio = (co.min(0) + co.max(0)) / 2
    co[:, :2] -= meio[:2]
    gravar_vertices(prato, co)


def simplificar(prato):
    prato.data.calc_loop_triangles()
    triangulos = len(prato.data.loop_triangles)
    if triangulos > MAX_TRIANGULOS:
        mod = prato.modifiers.new("simplificar", "DECIMATE")
        mod.ratio = MAX_TRIANGULOS / triangulos
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if prato.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth()


def textura_ligada(material, *entradas):
    """Imagem que alimenta a primeira das `entradas` do material, mesmo com nós no meio."""
    if not material or not material.node_tree:
        return None
    for no in material.node_tree.nodes:
        for nome in entradas:
            pino = no.inputs.get(nome) if no.type in ("BSDF_PRINCIPLED", "EMISSION") else None
            if not pino or not pino.is_linked:
                continue
            fila = [pino.links[0].from_node]
            while fila:
                n = fila.pop()
                if n.type == "TEX_IMAGE" and n.image:
                    return n.image
                fila += [l.from_node for i in n.inputs for l in i.links]
    return None


def normalizar_materiais(prato, rugosidade, pasta):
    """Um material PBR simples por textura: é o que os dois visualizadores de AR entendem."""
    for i, slot in enumerate(prato.material_slots):
        antigo = slot.material
        cor = textura_ligada(antigo, "Base Color", "Emission Color", "Color")
        relevo = textura_ligada(antigo, "Normal")
        cor_lisa = (0.8, 0.8, 0.8, 1)
        if antigo and antigo.node_tree:
            for no in antigo.node_tree.nodes:
                if no.type == "BSDF_PRINCIPLED":
                    cor_lisa = tuple(no.inputs["Base Color"].default_value)

        novo = bpy.data.materials.new(f"material_{i}")
        novo.use_nodes = True
        nos, elos = novo.node_tree.nodes, novo.node_tree.links
        bsdf = nos["Principled BSDF"]
        bsdf.inputs["Metallic"].default_value = 0
        bsdf.inputs["Roughness"].default_value = rugosidade
        bsdf.inputs["Base Color"].default_value = cor_lisa
        if cor:
            cor = preparar_textura(cor, pasta, f"cor_{i}")
            t = nos.new("ShaderNodeTexImage")
            t.image = cor
            elos.new(t.outputs["Color"], bsdf.inputs["Base Color"])
        if relevo:
            relevo = preparar_textura(relevo, pasta, f"relevo_{i}")
            relevo.colorspace_settings.name = "Non-Color"
            t = nos.new("ShaderNodeTexImage")
            t.image = relevo
            n = nos.new("ShaderNodeNormalMap")
            elos.new(t.outputs["Color"], n.inputs["Color"])
            elos.new(n.outputs["Normal"], bsdf.inputs["Normal"])
        slot.material = novo


def preparar_textura(imagem, pasta, nome):
    """Limita o tamanho e regrava em JPEG (o USDZ guarda o arquivo como está; PNG pesa 5x mais)."""
    l, a = imagem.size
    if max(l, a) > MAX_TEXTURA:
        f = MAX_TEXTURA / max(l, a)
        imagem.scale(round(l * f), round(a * f))
    pixels = np.empty(imagem.size[0] * imagem.size[1] * 4, dtype=np.float32)
    imagem.pixels.foreach_get(pixels)
    quadro = pixels.reshape(imagem.size[1], imagem.size[0], 4)[::-1, :, :3]
    destino = Path(pasta) / f"{nome}.jpg"
    Image.fromarray((quadro.clip(0, 1) * 255).round().astype(np.uint8)).save(destino, quality=88)
    return bpy.data.images.load(str(destino))


def exportar(slug):
    bpy.ops.export_scene.gltf(
        filepath=str(SAIDA / f"{slug}.glb"),
        export_format="GLB",
        export_image_format="JPEG",
        export_jpeg_quality=88,
        export_animations=False,
        export_yup=True,
    )
    bpy.ops.wm.usd_export(
        filepath=str(SAIDA / f"{slug}.usdz"),
        export_animation=False,
        export_materials=True,
        generate_preview_surface=True,
        generate_materialx_network=False,
        convert_orientation=True,
        export_global_forward_selection="NEGATIVE_Z",
        export_global_up_selection="Y",
        export_lights=False,
        export_cameras=False,
        convert_world_material=False,
        root_prim_path="/prato",
    )


def preparar_estudio():
    cena = bpy.context.scene
    cena.render.engine = "CYCLES"
    cena.cycles.samples = 20
    cena.cycles.use_denoising = True
    cena.render.film_transparent = True
    cena.view_settings.view_transform = "Standard"
    cena.render.image_settings.file_format = "PNG"
    cena.render.image_settings.color_mode = "RGBA"

    mundo = bpy.data.worlds.new("estudio")
    cena.world = mundo
    mundo.use_nodes = True
    mundo.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.75
    mundo.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1)
    luz = bpy.data.objects.new("janela", bpy.data.lights.new("janela", "AREA"))
    luz.data.energy, luz.data.size = 7, 0.6
    luz.location = (-0.55, 0.5, 0.8)
    luz.rotation_euler = (-luz.location).to_track_quat("-Z", "Y").to_euler()
    cena.collection.objects.link(luz)
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.data.clip_start = 0.01
    cena.collection.objects.link(camera)
    cena.camera = camera
    return cena, camera


def fotografar(cena, camera, slug, medidas):
    largura, profundidade, altura = medidas
    temporario = MEDIDAS / f".{slug}.png"
    cena.render.filepath = str(temporario)

    # Topo: ortográfica e recortada na borda, então 1 px vale sempre a mesma fração de cm.
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = max(largura, profundidade)
    camera.location = (0, 0, 2)
    camera.rotation_euler = (0, 0, 0)
    maior = 720
    f = maior / max(largura, profundidade)
    cena.render.resolution_x = round(largura * f)
    cena.render.resolution_y = round(profundidade * f)
    bpy.ops.render.render(write_still=True)
    Image.open(temporario).save(SAIDA / f"{slug}-topo.webp", quality=84, method=6)

    # Capa: o ponto de vista de quem está sentado.
    camera.data.type = "PERSP"
    camera.data.lens = 60
    alvo = Vector((0, 0, altura * 0.42))
    direcao = Vector((0, -math.cos(math.radians(38)), math.sin(math.radians(38))))
    camera.location = alvo + direcao * max(largura, profundidade, altura * 1.4) * 2.35
    camera.rotation_euler = (alvo - camera.location).to_track_quat("-Z", "Y").to_euler()
    cena.render.resolution_x = cena.render.resolution_y = 1000
    bpy.ops.render.render(write_still=True)
    capa = Image.open(temporario)
    capa.crop(capa.getbbox()).save(SAIDA / f"{slug}-capa.webp", quality=84, method=6)
    temporario.unlink()


def processar(slug):
    config = json.loads((PASTA / "pratos.json").read_text())[slug]
    entrada = PASTA / "entrada" / config["entrada"]
    if not entrada.exists():
        raise SystemExit(f"Falta o escaneamento {entrada}. (os de demonstração têm o endereço original em `origem`, no pratos.json)")
    SAIDA.mkdir(parents=True, exist_ok=True)
    MEDIDAS.mkdir(parents=True, exist_ok=True)

    limpar_cena()
    prato = importar(entrada)
    prato.data.transform(Matrix.Rotation(math.radians(config.get("girarGraus", 0)), 4, "Z"))
    if "recorte" in config:
        recortar(prato, config["recorte"])
    remover_ilhas_soltas(prato, config.get("ilhaMinima", 0.002))
    simplificar(prato)
    para_escala_real(prato, config["larguraCm"], config.get("basePercentil", PERCENTIL_BASE))

    co = vertices(prato)
    medidas = co.max(0) - co.min(0)
    with tempfile.TemporaryDirectory() as pasta:
        normalizar_materiais(prato, config.get("rugosidade", 0.55), pasta)
        exportar(slug)
        cena, camera = preparar_estudio()
        fotografar(cena, camera, slug, medidas)

    prato.data.calc_loop_triangles()
    resultado = {
        "larguraCm": round(float(medidas[0]) * 100, 1),
        "profundidadeCm": round(float(medidas[1]) * 100, 1),
        "alturaCm": round(float(medidas[2]) * 100, 1),
        "triangulos": len(prato.data.loop_triangles),
    }
    (MEDIDAS / f"{slug}.json").write_text(json.dumps(resultado, indent=2) + "\n")
    print("PRATO", slug, resultado, f"glb {(SAIDA / f'{slug}.glb').stat().st_size // 1024} KB",
          f"usdz {(SAIDA / f'{slug}.usdz').stat().st_size // 1024} KB")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("uso: python pipeline/prato.py <slug> [<slug> ...]")
    for slug in sys.argv[1:]:
        processar(slug)
