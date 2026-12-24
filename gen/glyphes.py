#!/usr/bin/env python3
"""Lettres et chiffres des panneaux, en tracés vectoriels (src/app/glyphes.js).
Un panneau est une image : il ne peut pas charger de police. Les tracés viennent de Barlow (licence OFL), proche des caractères
routiers : « sc » (semi-condensé gras) pour les vitesses, « c » (condensé gras) pour STOP, ZONE et les noms de ville.
Usage : python3 gen/glyphes.py <dossier node_modules contenant @fontsource/barlow-*>"""
import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R = sys.argv[1]
SRC = {'sc': 'barlow-semi-condensed', 'c': 'barlow-condensed'}
CH = {'sc': '0123456789%P ?-', 'c': "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -'’ÉÈÊÀÂÎÔÇŒ.%mhà+"}
out = {}
for k, n in SRC.items():
    f = TTFont(f'{R}/@fontsource/{n}/files/{n}-latin-700-normal.woff2'); gs, cm = f.getGlyphSet(), f.getBestCmap(); t = {}
    for c in CH[k]:
        g = cm.get(ord(c))
        if not g: print('absent', k, c); continue
        p = SVGPathPen(gs, ntos=lambda v: str(int(round(v)))); gs[g].draw(TransformPen(p, (1, 0, 0, -1, 0, 0))); t[c] = [gs[g].width, p.getCommands()]
    out[k] = t
js = '/* Généré par gen/glyphes.py : tracés de Barlow gras (licence OFL). [chasse, tracé], 1000 unités par cadratin, capitales hautes de 700. */\nexport const GLYPHES = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
open('src/app/glyphes.js', 'w').write(js); print(len(js), 'octets')
