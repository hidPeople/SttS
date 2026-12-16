import { galleryThumbnailAsset } from '../models/galleryThumbnailAssets';

// The border was drawn over a centered, full-size defeatGrunt CG.
const frame = {
  source: new URL('../../assets/image/overlay/Memories.png', import.meta.url).href,
  referenceWidth: 1584,
  referenceHeight: 944,
  maxWidth: 360,
  maxHeight: 270,
};

export function memoryLayout(width: number, height: number, frameWidth: number, frameHeight: number) {
  const w = frameWidth * width / frame.referenceWidth;
  const h = frameHeight * height / frame.referenceHeight;
  const scale = Math.min(frame.maxWidth / w, frame.maxHeight / h);
  return { width: w * scale, height: h * scale, imageWidth: width * scale, imageHeight: height * scale };
}

function loadImage(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = source;
  return image.decode().then(() => image);
}

// Keep only the most recent small composite. Never decode the full event CG for a Tip.
let last: { source: string; resolution: number; result: Promise<HTMLCanvasElement | undefined> } | undefined;

export async function loadMemoryPreview(file: string, resolution: number) {
  const source = galleryThumbnailAsset(file)?.source;
  if (!source) return;
  if (last?.source === source && last.resolution === resolution) return last.result;
  const result = Promise.all([loadImage(source), loadImage(frame.source)]).then(([cg, border]) => {
    const layout = memoryLayout(cg.naturalWidth, cg.naturalHeight, border.naturalWidth, border.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(layout.width * resolution);
    canvas.height = Math.round(layout.height * resolution);
    const ctx = canvas.getContext('2d')!;
    const w = layout.imageWidth * resolution, h = layout.imageHeight * resolution;
    ctx.drawImage(cg, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    ctx.drawImage(border, 0, 0, canvas.width, canvas.height);
    return canvas;
  }).catch(() => {
    if (last?.source === source) last = undefined;
    return undefined;
  });
  last = { source, resolution, result };
  return result;
}
