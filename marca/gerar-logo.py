"""Desenha o logo da Casa Marola em vetor (não depende de a fonte estar instalada).

    python marca/gerar-logo.py <shrikhand-latin-400-normal.woff2>

Gera src/marca/logo.json (usado pelo site, uma peça por letra) e os SVG avulsos em public/marca/.
Precisa de: pip install fonttools brotli
"""

import json
import math
import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

RAIZ = Path(__file__).parent.parent
MAR, ESPUMA, BRASA = "#0f2fb0", "#eef7fa", "#ff6a3d"

fonte = TTFont(sys.argv[1])
glifos, mapa, em = fonte.getGlyphSet(), fonte.getBestCmap(), fonte["head"].unitsPerEm
f = 1000 / em


def letra(c, x, y, escala=1.0, giro=0.0):
    pena = SVGPathPen(glifos, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    cos, sen, k = math.cos(giro), math.sin(giro), f * escala
    glifos[mapa[ord(c)]].draw(TransformPen(pena, (k * cos, k * sen, k * sen, -k * cos, x, y)))
    return pena.getCommands()


def largura(c):
    return glifos[mapa[ord(c)]].width * f


def onda(cx, cy, raio, altura, amplitude, periodo, fase=0.0):
    """Faixa ondulada que atravessa o disco; o recorte circular é feito no SVG."""
    def linha(y0):
        pontos, passo = [], periodo / 2
        x = cx - raio - periodo + fase
        d, sinal = f"{x:.1f} {y0:.1f}", 1
        while x < cx + raio + periodo:
            pontos.append(f"q{passo / 2:.1f} {-amplitude * 2 * sinal:.1f} {passo:.1f} 0")
            x, sinal = x + passo, -sinal
        return d, "".join(pontos), x
    ini, curvas, fim = linha(cy)
    if altura is None:
        return f"M{ini}{curvas}V{cy + raio * 2:.1f}H{cx - raio - periodo + fase:.1f}z"
    volta, sinal, x, passo = "", 1, fim, periodo / 2
    n = curvas.count("q")
    for i in range(n):
        sinal = 1 if (n - 1 - i) % 2 == 0 else -1
        volta += f"q{-passo / 2:.1f} {-amplitude * 2 * sinal:.1f} {-passo:.1f} 0"
    return f"M{ini}{curvas}v{altura:.1f}{volta}z"


def simbolo(cx, cy, raio):
    """Disco: em cima a brasa, embaixo duas marolas."""
    p = raio * 1.0
    return {
        "cx": cx, "cy": cy, "raio": raio,
        "marolas": [onda(cx, cy + raio * 0.18, raio, raio * 0.26, raio * 0.115, p),
                    onda(cx, cy + raio * 0.60, raio, None, raio * 0.115, p)],
        "ceu": onda(cx, cy + raio * 0.02, raio, None, raio * 0.115, p),
    }


# "Marola" numa onda: cada letra sobe e desce e se inclina com a água
palavra, x, pecas, disco = "Marola", 0.0, [], None
total = sum(largura(c) for c in palavra)
for c in palavra:
    w = largura(c)
    t = (x + w / 2) / total * math.tau
    y, giro = -34 * math.sin(t), math.atan(-34 * math.cos(t) * math.tau / total) * 0.9
    if c == "o":
        raio = 268
        x += 40
        disco = simbolo(round(x + raio, 1), round(y - 262, 1), raio)
        x += raio * 2 + 10
        continue
    pecas.append({"letra": c, "d": letra(c, x, y, giro=giro)})
    x += w

casa, cx = [], 330.0
for c in "Casa":
    casa.append(letra(c, cx, -795 - 10 * math.sin(cx / 180), 0.46))
    cx += largura(c) * 0.46

dados = {"viewBox": "-20 -1150 %d 1200" % round(x + 40), "casa": "".join(casa), "letras": pecas, "disco": disco,
         "simbolo": simbolo(50, 50, 46)}
(RAIZ / "src" / "marca").mkdir(exist_ok=True)
(RAIZ / "src" / "marca" / "logo.json").write_text(json.dumps(dados, separators=(",", ":")) + "\n")


def svg_disco(s, onda_cor, ident):
    return (f'<clipPath id="{ident}"><circle cx="{s["cx"]}" cy="{s["cy"]}" r="{s["raio"]}"/></clipPath>'
            f'<mask id="{ident}m"><rect x="-2000" y="-2000" width="9000" height="9000" fill="#fff"/><path d="{s["ceu"]}" fill="#000"/></mask>'
            f'<g clip-path="url(#{ident})"><circle cx="{s["cx"]}" cy="{s["cy"]}" r="{s["raio"]}" fill="{BRASA}" mask="url(#{ident}m)"/>'
            + "".join(f'<path d="{m}" fill="{onda_cor}"/>' for m in s["marolas"]) + "</g>")


def svg_logo(cor):
    letras = "".join(f'<path d="{p["d"]}"/>' for p in pecas)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{dados["viewBox"]}" role="img" aria-label="Casa Marola">'
            f'<g fill="{cor}"><path d="{dados["casa"]}"/>{letras}</g>{svg_disco(disco, cor, "o")}</svg>\n')


marca = RAIZ / "public" / "marca"
(marca / "casa-marola-claro.svg").write_text(svg_logo(ESPUMA))
(marca / "casa-marola-azul.svg").write_text(svg_logo(MAR))
icone = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="{MAR}"/>'
         f'<g transform="translate(8 8) scale(.84)">{svg_disco(dados["simbolo"], ESPUMA, "i")}</g></svg>\n')
(marca / "casa-marola-icone.svg").write_text(icone)
(RAIZ / "src" / "app" / "icon.svg").write_text(icone)
