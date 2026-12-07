import type Phaser from 'phaser';
import dialogueUrl from '../../assets/ui/conversation-graphite-dialogue.png';
import logUrl from '../../assets/ui/conversation-graphite-log.png';
import openingUrl from '../../assets/ui/conversation-graphite-reveal.webp';
import layout from '../../assets/ui/conversation-brush.json';

const BAKED_COLOR = 0x202938;
const dialogue = 'conversation-graphite-dialogue', log = 'conversation-graphite-log', opening = 'conversation-graphite-reveal';
const textures = [[dialogue, dialogueUrl], [log, logUrl], [opening, openingUrl]] as const;
const rotations = new WeakMap<Phaser.Textures.TextureManager, { remaining: number[]; last: number }>();

export function preloadConversationGraphite(scene: Phaser.Scene): void {
  for (const [key, url] of textures) {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

function nextVariant(manager: Phaser.Textures.TextureManager): number {
  const rotation = rotations.get(manager) ?? { remaining: [], last: -1 };
  rotations.set(manager, rotation);
  if (!rotation.remaining.length) rotation.remaining = Array.from({ length: layout.variants }, (_, i) => i);
  const choices = rotation.remaining.filter(i => i !== rotation.last);
  const variant = choices[crypto.getRandomValues(new Uint32Array(1))[0] % choices.length] ?? rotation.remaining[0];
  rotation.remaining.splice(rotation.remaining.indexOf(variant), 1);
  rotation.last = variant;
  return variant;
}

function colouredTexture(scene: Phaser.Scene, base: string, color: number): Phaser.Textures.Texture {
  if (color === BAKED_COLOR) return scene.textures.get(base);
  const key = base + '-color-' + color.toString(16);
  if (scene.textures.exists(key)) return scene.textures.get(key);
  const source = scene.textures.get(base).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(key, source.width, source.height)!;
  const context = texture.getContext();
  context.drawImage(source, 0, 0);
  const bits = context.getImageData(0, 0, source.width, source.height);
  const offsets = [16, 8, 0].map(shift => ((color >> shift) & 255) - ((BAKED_COLOR >> shift) & 255));
  for (let i = 0; i < bits.data.length; i += 4) {
    bits.data[i] += offsets[0];
    bits.data[i + 1] += offsets[1];
    bits.data[i + 2] += offsets[2];
  }
  context.putImageData(bits, 0, 0);
  texture.refresh();
  return texture;
}

export function createConversationGraphite(scene: Phaser.Scene, width: number, height: number, color: number) {
  if (width === 1100 && height === 610) {
    const image = scene.add.image(0, 0, colouredTexture(scene, log, color).key).setDisplaySize(width + 34, height + 5);
    return { image };
  }
  if (width !== 1100 || height !== 192) throw new Error('Bake a graphite conversation panel for ' + width + 'x' + height);
  const variant = nextVariant(scene.textures);
  const full = colouredTexture(scene, dialogue, color);
  const panelFrame = String(variant);
  if (!full.has(panelFrame)) full.add(panelFrame, 0, 0, variant * layout.height, layout.width, layout.height);
  const image = scene.add.image(0, 0, full.key, panelFrame);
  let current = layout.steps;
  const reveal = (fraction: number) => {
    const step = Math.min(layout.steps, Math.max(0, Math.floor(fraction * layout.steps)));
    if (current === step) return;
    current = step;
    image.setVisible(step > 0);
    if (!step) return;
    if (step === layout.steps) {
      image.setTexture(full.key, panelFrame);
    } else {
      const trail = colouredTexture(scene, opening, color);
      const frame = variant * (layout.steps - 1) + step - 1;
      const frameName = String(frame);
      if (!trail.has(frameName)) trail.add(frameName, 0, frame % layout.columns * (layout.previewWidth + 2) + 1,
        Math.floor(frame / layout.columns) * (layout.previewHeight + 2) + 1, layout.previewWidth, layout.previewHeight);
      image.setTexture(trail.key, frameName);
    }
    image.setDisplaySize(layout.width, layout.height);
  };
  return { image, reveal };
}
