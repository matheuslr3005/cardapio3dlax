"""Gera os objetos de comparação (lata, talheres, cartão) em tamanho real.

    python pipeline/referencias.py
"""

import math
from pathlib import Path

import bpy

import bmesh
from mathutils import Matrix

SAIDA = Path(__file__).parent.parent / "public" / "referencias"
CM = 0.01


# laranja da marca (#ff6a3d) em RGB linear: contrasta com os três fundos do cardápio
BRASA = (1.0, 0.144, 0.047)


def material(nome, cor, metal, rugosidade):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*cor, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rugosidade
    return m


def novo_objeto(nome, bm, materiais):
    malha = bpy.data.meshes.new(nome)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(malha)
    bm.free()
    for m in materiais:
        malha.materials.append(m)
    o = bpy.data.objects.new(nome, malha)
    bpy.context.scene.collection.objects.link(o)
    return o


def lata():
    """Lata padrão de 350 ml: 6,6 cm de diâmetro por 12,2 cm de altura."""
    perfil = [  # (raio, altura, material) em cm; 0 = alumínio, 1 = rótulo
        (0, 0.5, 0), (2.2, 0.3, 0), (2.45, 0, 0), (2.7, 0.25, 0), (3.2, 1.0, 0), (3.3, 1.35, 0),
        (3.3, 1.45, 1), (3.3, 10.4, 1), (3.3, 10.5, 0), (3.2, 10.95, 0), (2.75, 11.75, 0),
        (2.72, 12.05, 0), (2.6, 12.2, 0), (2.48, 12.05, 0), (2.4, 11.6, 0), (0, 11.65, 0),
    ]
    bm = bmesh.new()
    lados, aneis = 64, []
    for raio, z, _ in perfil:
        if raio == 0:
            aneis.append([bm.verts.new((0, 0, z * CM))])
        else:
            aneis.append([bm.verts.new((raio * CM * math.cos(a), raio * CM * math.sin(a), z * CM))
                          for a in (i / lados * math.tau for i in range(lados))])
    for k, (baixo, cima) in enumerate(zip(aneis, aneis[1:])):
        for i in range(lados):
            j = (i + 1) % lados
            cantos = [baixo[i % len(baixo)], baixo[j % len(baixo)], cima[j % len(cima)], cima[i % len(cima)]]
            f = bm.faces.new(list(dict.fromkeys(cantos)))
            f.smooth = True
            f.material_index = 1 if perfil[k][2] == 1 and perfil[k + 1][2] == 1 else 0
    return [novo_objeto("lata", bm, [material("aluminio", (0.80, 0.82, 0.84), 1, 0.3),
                                      material("rotulo", BRASA, 0.35, 0.35)])]


def cartao():
    """Cartão bancário ISO ID-1: 8,56 x 5,398 cm (0,76 mm de espessura)."""
    bm = bmesh.new()
    l, a, r, e = 8.56 * CM / 2, 5.398 * CM / 2, 0.318 * CM, 0.076 * CM
    contorno = []
    for cx, cy, inicio in [(l - r, a - r, 0), (-l + r, a - r, 90), (-l + r, -a + r, 180), (l - r, -a + r, 270)]:
        for k in range(9):
            ang = math.radians(inicio + k * 90 / 8)
            contorno.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    face = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in contorno])
    topo = bmesh.ops.extrude_face_region(bm, geom=[face])
    bmesh.ops.translate(bm, verts=[v for v in topo["geom"] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, e))
    corpo = novo_objeto("cartao", bm, [material("cartao", BRASA, 0, 0.4)])
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((-2.4 * CM, 0.35 * CM, e)) @ Matrix.Diagonal((1.2 * CM, 0.95 * CM, 0.01 * CM, 1)))
    return [corpo, novo_objeto("chip", bm, [material("chip", (0.83, 0.66, 0.32), 1, 0.35)])]


def talher(nome, contorno, curva, x):
    """Extruda o contorno 2D (cm) e arqueia no eixo do comprimento, como um talher de verdade."""
    c = bpy.data.curves.new(nome, "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution = 0.05 * CM, 0.035 * CM, 2
    s = c.splines.new("POLY")
    s.points.add(len(contorno) - 1)
    s.use_cyclic_u = True
    for p, (px, py) in zip(s.points, contorno):
        p.co = (px * CM, py * CM, 0, 1)
    provisorio = bpy.data.objects.new(nome, c)
    bpy.context.scene.collection.objects.link(provisorio)
    bpy.context.view_layer.update()
    malha = bpy.data.meshes.new_from_object(provisorio.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(provisorio)
    bm = bmesh.new()
    bm.from_mesh(malha)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    for k in range(1, 40):  # cortes transversais para a curvatura ficar lisa
        y = (-10.5 + k * 21 / 40) * CM
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, y, 0), plane_no=(0, 1, 0))
    for v in bm.verts:
        v.co.z += curva(v.co.y / CM) * CM
        v.co.x += x * CM
    piso = min(v.co.z for v in bm.verts)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, -piso))
    o = novo_objeto(nome, bm, [bpy.data.materials.get("inox") or material("inox", (0.78, 0.79, 0.80), 1, 0.25)])
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(40)) if hasattr(bpy.ops.object, "shade_auto_smooth") else None
    return o


def suave(a, b, t):
    t = max(0, min(1, (t - a) / (b - a)))
    return t * t * (3 - 2 * t)


def talheres():
    """Garfo de 20 cm e faca de 21 cm, lado a lado."""
    cabo = [(0.95, -9.7), (1.0, -9.0), (0.75, -6), (0.42, -1), (0.36, 2.6)]
    ombro = [(0.6, 3.5), (1.05, 4.2), (1.25, 5.2), (1.28, 9.8)]
    lado = [(0.55, -10)] + cabo + ombro
    dentes = []  # 4 dentes, 3 vãos arredondados, da direita para a esquerda
    for vao in (0.70, 0.0, -0.70):
        dentes += [(vao + 0.33, 9.95), (vao + 0.19, 9.7), (vao + 0.17, 6.0), (vao, 5.8), (vao - 0.17, 6.0), (vao - 0.19, 9.7), (vao - 0.33, 9.95)]
    contorno = lado + dentes + [(-px, py) for px, py in reversed(lado)]
    garfo = talher("garfo", contorno, lambda y: 1.3 * suave(-1, 4.4, y) - 1.5 * suave(4.0, 8.0, y) + 1.1 * suave(7.4, 10.5, y), -1.7)
    lamina = [(-0.55, -10.5), (0.55, -10.5), (0.8, -10.1), (0.78, -8), (0.55, -1), (0.5, 0.5), (0.95, 1.2), (1.05, 4), (0.95, 7.5), (0.55, 9.6), (-0.1, 10.5), (-0.55, 10.3), (-0.6, 0.5), (-0.55, -1), (-0.78, -8), (-0.8, -10.1)]
    faca = talher("faca", lamina, lambda y: 0, 1.9)
    return [garfo, faca]


SAIDA.mkdir(parents=True, exist_ok=True)
for nome, criar in (("lata", lata), ("cartao", cartao), ("talheres", talheres)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    criar()
    bpy.ops.export_scene.gltf(filepath=str(SAIDA / f"{nome}.glb"), export_format="GLB", export_yup=True, export_apply=True)
