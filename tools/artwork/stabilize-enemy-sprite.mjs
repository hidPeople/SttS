import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Adopted idle sheets: sixteen 200 px frames in row-major order.
const SIZE = 200;
const GRID = 4;
const PIXELS = SIZE * SIZE;
const SHEET = GRID * SIZE;
const PATCH_TAPS = [-2, 0, 2].flatMap(y => [-2, 0, 2].map(x => y * SIZE + x));

function smooth(value) {
  const x = Math.max(0, Math.min(1, value));
  return x * x * (3 - 2 * x);
}

function rowOffset(frame, y) {
  return ((Math.floor(frame / GRID) * SIZE + y) * SHEET + (frame % GRID) * SIZE) * 4;
}

function luminance(frame) {
  const plane = new Int16Array(PIXELS);
  for (let p = 0; p < PIXELS; p++) {
    const k = p * 4;
    plane[p] = frame[k + 3] < 200 ? -200 : (frame[k] + 2 * frame[k + 1] + frame[k + 2]) / 4;
  }
  return plane;
}

// Follow small movements before comparing pigment. Prefer a nearby match;
// a highlight on another piece of armor is a poor reference.
function patchShift(source, other, center) {
  let bestScore = Infinity;
  let bestShift = 0;
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const shift = dy * SIZE + dx;
      let score = 6 * (Math.abs(dx) + Math.abs(dy));
      for (const tap of PATCH_TAPS) {
        score += Math.min(64, Math.abs(source[center + tap] - other[center + tap + shift]));
        if (score >= bestScore) break;
      }
      if (score < bestScore) {
        bestScore = score;
        bestShift = shift;
      }
    }
  }
  return bestShift;
}

function stabilizeColor(frames) {
  const output = frames.map(frame => Buffer.from(frame));
  const planes = frames.map(luminance);
  for (const [i, src] of frames.entries()) {
    const plane = planes[i];
    for (let y = 2; y < SIZE - 2; y += 4) {
      for (let x = 2; x < SIZE - 2; x += 4) {
        const center = y * SIZE + x;
        const canTrack = plane[center] >= 0 && x >= 6 && y >= 6 && x < SIZE - 6 && y < SIZE - 6;
        const shifts = planes.map((other, j) => canTrack && i !== j ? patchShift(plane, other, center) : 0);
        for (let by = -2; by < 2; by++) {
          for (let bx = -2; bx < 2; bx++) {
            const p = center + by * SIZE + bx;
            const k = p * 4;
            if (src[k + 3] < 220) continue;
            let r = 0, g = 0, b = 0, total = 0;
            for (const [j, other] of frames.entries()) {
              const q = p + shifts[j];
              const t = q * 4;
              if (other[t + 3] < 220) continue;
              const difference = Math.max(...[0, 1, 2].map(c => Math.abs(src[k + c] - other[t + c])));
              if (difference >= 35) continue;
              const gradient = Math.abs((plane[p + 1] - plane[p - 1]) - (planes[j][q + 1] - planes[j][q - 1]))
                + Math.abs((plane[p + SIZE] - plane[p - SIZE]) - (planes[j][q + SIZE] - planes[j][q - SIZE]));
              const weight = i === j ? 1 : (1 - smooth(difference / 35)) * (1 - smooth(gradient / 110));
              r += weight * other[t];
              g += weight * other[t + 1];
              b += weight * other[t + 2];
              total += weight;
            }
            if (total > 1) {
              output[i][k] = Math.round(r / total);
              output[i][k + 1] = Math.round(g / total);
              output[i][k + 2] = Math.round(b / total);
            }
          }
        }
      }
    }
  }
  // For paint that stays nearly the same over the whole loop, settle on a
  // single color. The smooth cutoff preserves moving folds and reflections.
  for (let k = 0; k < PIXELS * 4; k += 4) {
    if (frames.some(frame => frame[k + 3] < 245)) continue;
    const channels = [0, 1, 2].map(c => frames.map(frame => frame[k + c]));
    const range = Math.max(...channels.map(values => Math.max(...values) - Math.min(...values)));
    const weight = 1 - smooth((range - 7) / 23);
    if (weight === 0) continue;
    for (const [c, values] of channels.entries()) {
      const mean = values.reduce((sum, value) => sum + value, 0) / frames.length;
      for (const frame of output) frame[k + c] = Math.round(weight * mean + (1 - weight) * frame[k + c]);
    }
  }
  return output;
}

function swordMask(frames) {
  const union = new Uint8Array(PIXELS);
  for (const frame of frames) {
    const seed = frame.findIndex((value, k) => k % 4 === 3 && Math.floor(k / 4) >= 194 * SIZE && value > 32);
    if (seed < 0) throw Error('画面下端に剣が見つかりません。');
    const queue = [Math.floor(seed / 4)];
    const visited = new Set(queue);
    for (const p of queue) {
      union[p] = 1;
      for (const q of [p - SIZE, p + SIZE, p - 1, p + 1]) {
        if (q < 0 || q >= PIXELS || visited.has(q) || frame[4 * q + 3] <= 8) continue;
        visited.add(q);
        queue.push(q);
      }
    }
    if (queue.length < 600 || queue.length > 900) throw Error('剣を足から分離できません。素材とマスクを確認してください。');
  }
  // Include the antialiased fringe of every pose, so no old outline remains.
  const mask = union.slice();
  for (let p = 0; p < PIXELS; p++) {
    if (!union[p]) continue;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const q = p + dy * SIZE + dx;
        if (q >= 0 && q < PIXELS) mask[q] = 1;
      }
    }
  }
  return mask;
}

function machineBaseMask() {
  return Float32Array.from({ length: PIXELS }, (_, p) => {
    const x = p % SIZE, y = Math.floor(p / SIZE);
    const outsideShaft = smooth((Math.abs(x - 100) - 12) / 2) * smooth((y - 114) / 3);
    return Math.max(outsideShaft, smooth((y - 122) / 4));
  });
}

function lockToFirstFrame(frames, mask) {
  const [reference, ...rest] = frames;
  for (const frame of rest) {
    for (const [p, weight] of mask.entries()) {
      if (weight === 0) continue;
      const k = 4 * p;
      if (weight === 1) {
        reference.copy(frame, k, k, k + 4);
        continue;
      }
      const a = reference[k + 3] * weight;
      const b = frame[k + 3] * (1 - weight);
      if (a + b > 0) {
        for (let c = 0; c < 3; c++) frame[k + c] = Math.round((a * reference[k + c] + b * frame[k + c]) / (a + b));
      }
      frame[k + 3] = Math.round(a + b);
    }
  }
}

const [input, output, profile = 'color'] = process.argv.slice(2);
if (!input || !output || !['color', 'grunt-sword', 'machine-base'].includes(profile)) {
  console.error('Usage: node tools/artwork/stabilize-enemy-sprite.mjs <source.png> <new-output.png> [color|grunt-sword|machine-base]');
  process.exit(1);
}
const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
if (info.width !== SHEET || info.height !== SHEET || info.channels !== 4) throw Error('800×800の4×4 RGBAシートを指定してください。');
const frames = Array.from({ length: GRID * GRID }, (_, i) => {
  const frame = Buffer.alloc(PIXELS * 4);
  for (let y = 0; y < SIZE; y++) {
    const start = rowOffset(i, y);
    data.copy(frame, y * SIZE * 4, start, start + SIZE * 4);
  }
  return frame;
});
const adjusted = stabilizeColor(frames);
if (profile === 'grunt-sword') {
  // Only this source has a fragment of the preceding cell's sword above the head.
  for (const frame of adjusted) frame.fill(0, 0, SIZE * 4);
  lockToFirstFrame(adjusted, swordMask(frames));
} else if (profile === 'machine-base') {
  lockToFirstFrame(adjusted, machineBaseMask());
}
for (const [i, frame] of adjusted.entries()) {
  for (let y = 0; y < SIZE; y++) frame.copy(data, rowOffset(i, y), y * SIZE * 4, (y + 1) * SIZE * 4);
}
const png = await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toBuffer();
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, png, { flag: 'wx' });
