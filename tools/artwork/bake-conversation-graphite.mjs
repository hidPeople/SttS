// Offline only. The game loads the finished panels, the opening animation and shared crayon strokes.
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { returnStrokes } from './return-strokes.mjs';

const require = createRequire(import.meta.url);
const { createCanvas, loadImage, Path2D } = require(process.env.CANVAS_MODULE || '@napi-rs/canvas');
const output = new URL('../../src/ui/assets/', import.meta.url);
const layout = JSON.parse(await fs.readFile(new URL('conversation-brush.json', output), 'utf8'));
const style = process.argv[2] ?? 'worn';
if (!['worn', 'short'].includes(style)) throw new Error('Choose worn (1案) or short (3案).');
const brush = (w, h, seed, surface = 'panel') => returnStrokes(createCanvas, Path2D, w, h, seed, style === 'worn', surface);

const paperImage = await loadImage(await fs.readFile(new URL('crayon-paper.webp', import.meta.url)));
const paper = createCanvas(paperImage.width, paperImage.height);
const paperContext = paper.getContext('2d');
paperContext.drawImage(paperImage, 0, 0);
const grain = paperContext.getImageData(0, 0, paper.width, paper.height).data;

// Translucent highlights and shadows for a single sheet of paper across a menu panel.
const wash = Buffer.alloc(paper.width * paper.height * 4);
for (let i = 0; i < grain.length; i += 4) {
  const offset = grain[i] / 255 - .69;
  wash.fill(offset > 0 ? 255 : 0, i, i + 3);
  wash[i + 3] = Math.round(Math.abs(offset) * (offset > 0 ? 64 : 110));
}
await fs.writeFile(new URL('menu-paper.webp', output), await sharp(wash, {
  raw: { width: paper.width, height: paper.height, channels: 4 },
}).webp({ lossless: true }).toBuffer());

function pigment(mask, color, seed) {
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
      for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] = channels[channel] + lift;
      pixels.data[i + 3] *= 1 - Math.min(1, Math.max(0, (.78 - value) * 2.6)) * .18;
    }
  }
  output.getContext('2d').putImageData(pixels, 0, 0);
  return output;
}

const { width, height, variants, steps, columns, previewWidth, previewHeight } = layout;
const panels = createCanvas(width, variants * height);
const cellWidth = previewWidth + 2, cellHeight = previewHeight + 2;
const previews = createCanvas(columns * cellWidth, Math.ceil(variants * (steps - 1) / columns) * cellHeight);
const previewContext = previews.getContext('2d');
for (let variant = 0; variant < variants; variant++) {
  const seed = (0x47324101 + Math.imul(variant, 0x9e3779b1)) >>> 0;
  const material = brush(width, height, seed, 'dialogue');
  panels.getContext('2d').drawImage(pigment(material.canvas, 0x202938, seed), 0, variant * height);
  // Only the opening needs intermediate frames. The completed surface stays at native resolution.
  for (let step = 1; step < steps; step++) {
    const frame = variant * (steps - 1) + step - 1;
    const image = pigment(material.trailAt(step / steps), 0x202938, seed);
    previewContext.drawImage(image, (frame % columns) * cellWidth + 1,
      Math.floor(frame / columns) * cellHeight + 1, previewWidth, previewHeight);
  }
}
await fs.writeFile(new URL('conversation-graphite-dialogue.png', output), panels.toBuffer('image/png'));
await fs.writeFile(new URL('conversation-graphite-reveal.webp', output),
  await sharp(previews.toBuffer('image/png')).webp({ quality: 76, alphaQuality: 94 }).toBuffer());
const log = brush(width, 615, 0x47324102, 'log');
await fs.writeFile(new URL('conversation-graphite-log.png', output),
  pigment(log.canvas, 0x202938, 0x47324101).toBuffer('image/png'));

// Variable-sized UI surfaces assemble these small, pre-painted strokes at runtime.
const strips = JSON.parse(await fs.readFile(new URL('crayon-strokes.json', output), 'utf8'));
const sheet = createCanvas(strips.frames * strips.width, strips.variants * strips.height);
const stripContext = sheet.getContext('2d');
const mask = createCanvas(sheet.width, sheet.height);
const maskContext = mask.getContext('2d');
for (let variant = 0; variant < strips.variants; variant++) {
  const seed = 0x43ac501 + 1987 * variant;
  const stroke = brush(strips.width, strips.height, seed, 'strip');
  for (let frame = 0; frame < strips.frames; frame++) {
    const coverage = frame === strips.frames - 1 ? stroke.canvas : stroke.trailAt((frame + 1) / strips.frames);
    maskContext.drawImage(coverage, frame * strips.width, variant * strips.height);
    stripContext.drawImage(pigment(coverage, 0x808080, seed), frame * strips.width, variant * strips.height);
  }
}
// Button strokes carry only wax coverage. Their paper grain is applied to the assembled button.
maskContext.globalCompositeOperation = 'source-in';
maskContext.fillStyle = '#fff';
maskContext.fillRect(0, 0, mask.width, mask.height);
await fs.writeFile(new URL('crayon-coverage.webp', output),
  await sharp(mask.toBuffer('image/png')).webp({ lossless: true }).toBuffer());
await fs.writeFile(new URL('crayon-strokes.webp', output),
  await sharp(sheet.toBuffer('image/png')).webp({ lossless: true }).toBuffer());
console.log('Baked ' + style + ' brush for shared UI, dialogue, log and End Turn.');
