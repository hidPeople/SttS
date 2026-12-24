"""Rebuild higher-density variants from recipes only when they reproduce the HD source.
Use export-fhd.mjs as the entry point for the remaining SVG and raster assets.
"""
import hashlib
import json
import re

from PIL import Image
from build import ROOT, Art, make_art
from revise import badge_icon, contract_emblem
import combo_relics
from burusera_variants import lowrise

ICONS = ROOT / 'assets/image/icon'
adopted = {row['id']: row['variant'] for row in json.loads(
    (ROOT / 'tools/icon-design/adopted-icons.json').read_text(encoding='utf-8-sig'))['icons']}


def recipe(name):
    if re.fullmatch(r'EdgingAddiction[1-3]', name):
        return make_art(name, 0)
    if name == 'SensitivityTransfer':
        name = 'contractSigil'
    if name == 'contractSigil':
        return contract_emblem(adopted[name] == 'B')
    if re.fullmatch(r'[ABCVM]SensitivityLv[1-6]|Intruded[AVM]|Insert[AVM]', name) or name in (
            'KeepingItTogether', 'Horny', 'InHeat', 'Frustrated', 'DesperateToCum'):
        return badge_icon(name, True)
    if name in ('professionalism', 'provocateur', 'burusera', 'heroicAppetite',
                'essenceBarrier', 'todaysTreat', 'secretPocket'):
        a = Art()
        (lowrise if name == 'burusera' else getattr(combo_relics, name))(a)
        return a
    if name in adopted and name != 'PleasureReflection':
        return make_art(name, 'ABC'.index(adopted[name]))


def build():
    done = []
    for kind in ('Status', 'Relic'):
        folder = ICONS / 'fhd' / kind
        folder.mkdir(exist_ok=True, parents=True)
        for source in sorted((ICONS / kind).glob('*.png')):
            art = recipe(source.stem)
            if art is None:
                continue
            master = Image.alpha_composite(art.image, art.text_layer)
            original = Image.open(source).convert('RGBA')
            hd = master.resize(original.size, Image.Resampling.LANCZOS)
            if hashlib.sha256(original.tobytes()).digest() != hashlib.sha256(hd.tobytes()).digest():
                continue
            size = 84 if kind == 'Relic' else original.width * 3 // 2
            master.resize((size, size), Image.Resampling.LANCZOS).save(folder / source.name, optimize=True)
            done.append(kind + '/' + source.name)
    print(json.dumps(done))


if __name__ == '__main__':
    build()
