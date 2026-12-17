// Offline export. Never overwrite the normal-resolution masters.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const proc = spawnSync(process.env.PYTHON || 'python', ['-B', 'tools/icon-design/export_fhd.py'], {encoding: 'utf8'});
if (proc.status !== 0) throw proc.error ?? new Error(proc.stderr);
const generated = new Set(JSON.parse(proc.stdout));
const raster = [], svg = [];
for (const kind of ['Status', 'Relic', 'ui']) {
  const ui = kind === 'ui';
  const source = ui ? 'assets/image/ui' : 'assets/image/icon/' + kind;
  const dest = ui ? source + '/fhd' : 'assets/image/icon/fhd/' + kind;
  mkdirSync(dest, {recursive:true});
  for (const name of readdirSync(source).filter(f => ui ? /^(Click|heart)\d+\.png$/.test(f) : f.endsWith('.png'))) {
    const id = kind + '/' + name;
    if (generated.has(id)) continue;
    const input = source + '/' + name;
    const { width, height } = await sharp(input).metadata();
    const vector = id === 'Status/PleasureReflection.png' && 'assets/image/icon/candidates/pleasure-reflection/C.svg';
    const fromSvg = vector && existsSync(vector);
    const size = kind === 'Relic' ? 84 : Math.round(width * 1.5);
    // libvips handles alpha premultiplication while resampling translucent edges.
    const image = fromSvg ? sharp(vector, {density: 576}) : sharp(input);
    await image.resize(size, Math.round(height / width * size), {kernel: 'lanczos3'}).png().toFile(dest + '/' + name);
    (fromSvg ? svg : raster).push(id);
  }
}
console.log({recipes: generated.size, svg, raster});
