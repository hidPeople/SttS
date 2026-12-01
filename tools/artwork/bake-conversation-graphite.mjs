// Offline only. The game loads the finished panels and the End Turn brush sheet.
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { returnStrokes } from './return-strokes.mjs';

const require = createRequire(import.meta.url);
const { createCanvas, loadImage, Path2D } = require(process.env.CANVAS_MODULE || '@napi-rs/canvas');
const output = new URL('../../src/ui/assets/', import.meta.url);
const layout = JSON.parse(await fs.readFile(new URL('end-turn-brush.json', output), 'utf8'));
const style = process.argv[2] ?? 'worn';
if (!['worn', 'short'].includes(style)) throw new Error('Choose worn (1案) or short (3案).');
const brush = (w, h, seed, surface = 'panel') => returnStrokes(createCanvas, Path2D, w, h, seed, style === 'worn', surface);

const paperImage = await loadImage(await fs.readFile(new URL('crayon-paper.webp', import.meta.url)));
const paper = createCanvas(paperImage.width, paperImage.height);
const paperContext = paper.getContext('2d');
paperContext.drawImage(paperImage, 0, 0);
const grain = paperContext.getImageData(0, 0, paper.width, paper.height).data;

function pigment(mask, color, seed, textureStrength = 1) {
  const { width, height } = mask;
  const output = createCanvas(width, height);
  const pixels = mask.getContext('2d').getImageData(0, 0, width, height);
  const channels = [16, 8, 0].map(shift => (color >> shift) & 255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (!pixels.data[i + 3]) continue;
      const tx = (x + (seed & 255)) % paper.width;
      const ty = (y + ((seed >>> 12) & 255)) % paper.height;
      const value = grain[(ty * paper.width + tx) * 4] / 255;
      const adjacent = grain[(((ty + 1) % paper.height) * paper.width + (tx + 1) % paper.width) * 4] / 255;
      const lift = (value - .69) * 37 + (adjacent - value) * 13 + (pixels.data[i] - 128) * .38;
      for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] = channels[channel] + lift * textureStrength;
      pixels.data[i + 3] *= 1 - Math.min(1, Math.max(0, (.78 - value) * 2.6)) * .18 * textureStrength;
    }
  }
  output.getContext('2d').putImageData(pixels, 0, 0);
  return output;
}

for (const [name, height, seed] of [['dialogue', 197, 0x47324101], ['log', 615, 0x47324102]]) {
  const material = brush(1134, height, seed, name);
  const image = pigment(material.canvas, 0x202938, 0x47324101);
  await fs.writeFile(new URL('conversation-graphite-' + name + '.png', output), image.toBuffer('image/png'));
}

const { width, height, frames, columns, variants, colors } = layout;
const palette = Object.values(colors);
const rows = Math.ceil(frames / columns);
const atlas = createCanvas(columns * width, variants * palette.length * rows * height);
const ctx = atlas.getContext('2d');
for (let shape = 0; shape < variants; shape++) {
  const material = brush(width, height, 0x47ac501 + 1987 * shape, 'button');
  // Frame zero is blank. The last is the exact finished brush, including paper grain.
  for (let frame = 1; frame < frames; frame++) {
    const coverage = frame === frames - 1 ? material.canvas : material.trailAt(frame / (frames - 1));
    for (const [index, color] of palette.entries()) {
      const row = (shape * palette.length + index) * rows + Math.floor(frame / columns);
      ctx.drawImage(pigment(coverage, parseInt(color, 16), 0x1832, .68), (frame % columns) * width, row * height);
    }
  }
}
const encoded = await sharp(atlas.toBuffer('image/png')).webp({ lossless: true }).toBuffer();
await fs.writeFile(new URL('end-turn-brush.webp', output), encoded);

// Variable-sized UI surfaces assemble these small, pre-painted strokes at runtime.
const strips = JSON.parse(await fs.readFile(new URL('crayon-strokes.json', output), 'utf8'));
const sheet = createCanvas(strips.frames * strips.width, strips.variants * strips.height);
const stripContext = sheet.getContext('2d');
for (let variant = 0; variant < strips.variants; variant++) {
  const seed = 0x43ac501 + 1987 * variant;
  const stroke = brush(strips.width, strips.height, seed, 'strip');
  for (let frame = 0; frame < strips.frames; frame++) {
    const coverage = frame === strips.frames - 1 ? stroke.canvas : stroke.trailAt((frame + 1) / strips.frames);
    stripContext.drawImage(pigment(coverage, 0x808080, seed), frame * strips.width, variant * strips.height);
  }
}
await fs.writeFile(new URL('crayon-strokes.webp', output),
  await sharp(sheet.toBuffer('image/png')).webp({ lossless: true }).toBuffer());
console.log('Baked ' + style + ' brush for shared UI, dialogue, log and End Turn.');
