import { logical } from '../models/renderResolution';
import Phaser from 'phaser';
import { makeWarpField, PointerWarp, type WarpField } from '../models/pointerWarp';

const pipelineKey = 'PointerWarp';
// Both halves use the same pixel grid. Upper half = artwork, lower half = weight.
const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uMainSampler;
uniform vec2 pull;
varying vec2 outTexCoord;
varying vec4 outTint;
void main () {
  float w = texture2D(uMainSampler, outTexCoord + vec2(0.0, 0.5)).r;
  gl_FragColor = texture2D(uMainSampler, outTexCoord - pull * w) * (outTint.a * smoothstep(0.0, 0.05, w));
}`;

class WarpPipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
  onBind(object?: Phaser.GameObjects.GameObject): void {
    if (!object) return;
    this.flush();
    const { x, y } = (object as Phaser.GameObjects.Image).pipelineData as { x: number; y: number };
    this.set2f('pull', x, y);
  }
}

export function preloadPointerLayer(scene: Phaser.Scene, key: string, url: string): void {
  if (!scene.textures.exists(key)) scene.load.image(key + '-source', url);
}

type Crop = { x: number; y: number; width: number; height: number };
type Variant = { base: Phaser.GameObjects.Image; key: string };
const fields = new WeakMap<Phaser.Textures.Texture, WarpField>();

function prepare(scene: Phaser.Scene, key: string, crop: Crop, webgl: boolean, shared?: WarpField) {
  const { x, y, width, height } = crop;
  const textures = scene.textures;
  if (textures.exists(key)) return fields.get(textures.get(key));
  const source = key + '-source';
  if (!textures.exists(source)) return;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = webgl ? height * 2 : height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(textures.get(source).getSourceImage() as HTMLImageElement,
    x, y, width, height, 0, 0, width, height);
  // The full-size source belongs only to this layer. Keep just the cropped patch.
  textures.remove(source);
  const field = shared ?? makeWarpField(ctx.getImageData(0, 0, width, height).data, width, height);
  if (!field) return;
  if (webgl) {
    const mask = ctx.createImageData(width, height);
    field.weights.forEach((weight, i) => {
      mask.data[i * 4] = weight;
      // Transparent padding prevents linear filtering from picking up a black
      // line at the seam between the artwork and the weight map.
      mask.data[i * 4 + 3] = weight ? 255 : 0;
    });
    ctx.putImageData(mask, 0, height);
  }
  const texture = textures.addCanvas(key, canvas)!;
  texture.add('patch', 0, 0, 0, width, height);
  fields.set(texture, field);
  return field;
}

// Canvas-only renderers sample the same map, only while the offset is changing.
function canvasPull(texture: Phaser.Textures.CanvasTexture, field: WarpField) {
  const { width, height, weights } = field;
  const output = texture.context.createImageData(width, height);
  const src = texture.imageData.data;
  output.data.set(src);
  weights.forEach((weight, i) => {
    const t = Math.min(1, weight / (255 * 0.05));
    output.data[i * 4 + 3] *= t * t * (3 - 2 * t);
  });
  return (dx: number, dy: number) => {
    for (let i = 0; i < weights.length; i++) {
      if (!weights[i]) continue;
      const x = -dx * weights[i] / 255, y = -dy * weights[i] / 255;
      const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
      const base = (i + ix + iy * width) * 4;
      for (let c = 0; c < 3; c++) {
        const a = base + c, b = a + width * 4;
        output.data[i * 4 + c] = (src[a] * (1 - fx) + src[a + 4] * fx) * (1 - fy)
          + (src[b] * (1 - fx) + src[b + 4] * fx) * fy;
      }
    }
    texture.context.putImageData(output, 0, 0);
  };
}

/** Variants must share a silhouette, scale and position in one translated container. */
export function attachPointerLayer(scene: Phaser.Scene, variants: Variant[], crop: Crop,
  enabled: () => boolean): ((pointer: Phaser.Input.Pointer) => boolean) | undefined {
  const renderer = scene.game.renderer;
  const webgl = 'gl' in renderer;
  const { base: reference, key: firstKey } = variants[0];
  const field = prepare(scene, firstKey, crop, webgl);
  if (!field) return;
  const { width, height } = crop;
  const { parentContainer: parent, scaleX, scaleY } = reference;
  const x = reference.x + (crop.x - reference.displayOriginX) * scaleX;
  const y = reference.y + (crop.y - reference.displayOriginY) * scaleY;
  const pull = { x: 0, y: 0 };
  if (webgl && !renderer.pipelines.has(pipelineKey)) {
    renderer.pipelines.add(pipelineKey, new WarpPipeline({ game: scene.game, fragShader: fragment }));
  }
  const patches = variants.flatMap(({ base, key }) => {
    if (key !== firstKey && !prepare(scene, key, crop, webgl, field)) return [];
    const image = scene.add.image(x, y, key, 'patch').setOrigin(0).setScale(scaleX, scaleY).setVisible(false);
    parent.addAt(image, parent.getIndex(base) + 1);
    if (webgl) image.setPipeline(pipelineKey, pull, false);
    const paint = webgl ? undefined : canvasPull(image.texture as Phaser.Textures.CanvasTexture, field);
    base.once('destroy', () => image.destroy());
    return [{ base, image, paint }];
  });
  const warp = new PointerWarp(field);
  let lastX: number | undefined, lastY = 0;
  const update = (_time: number, delta: number) => {
    const mouse = scene.input.mousePointer;
    const active = mouse?.event && scene.input.isOver && enabled();
    const prevX = warp.x, prevY = warp.y;
    if (active) {
      warp.update((logical(mouse.x) - parent.x - x) / scaleX, (logical(mouse.y) - parent.y - y) / scaleY,
        lastX === undefined ? 0 : (logical(mouse.x) - lastX) / scaleX,
        lastX === undefined ? 0 : (logical(mouse.y) - lastY) / scaleY, delta);
      lastX = logical(mouse.x); lastY = logical(mouse.y);
    } else {
      lastX = undefined;
      warp.update(-1, -1, 0, 0, delta);
    }
    if (!prevX && !prevY && !warp.x && !warp.y) return;
    pull.x = warp.x / width;
    pull.y = warp.y / (2 * height);
    for (const { base, image, paint } of patches) {
      if (!base.active) continue;
      const visible = base.visible && base.alpha > 0 && !!(warp.x || warp.y);
      if (visible) {
        if (!image.visible || prevX !== warp.x || prevY !== warp.y) paint?.(warp.x, warp.y);
        if (image.alpha !== base.alpha) image.setAlpha(base.alpha);
      }
      if (visible !== image.visible) image.setVisible(visible);
    }
  };
  scene.events.on('postupdate', update);
  parent.once('destroy', () => scene.events.off('postupdate', update));
  return pointer => parent.active && enabled() && warp.click(
    (logical(pointer.x) - parent.x - x) / scaleX,
    (logical(pointer.y) - parent.y - y) / scaleY);
}
