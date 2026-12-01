import type Phaser from 'phaser';
import dialogueUrl from './assets/conversation-graphite-dialogue.png';
import logUrl from './assets/conversation-graphite-log.png';

// Finished pigment and paper grain. The default theme can use the PNG directly.
// To change dimensions/material, run tools/artwork/bake-conversation-graphite.mjs.
const BAKED_COLOR = 0x202938;
const GRAPHITE_PANELS = [
  { width: 1100, height: 192, key: 'conversation-graphite-dialogue', url: dialogueUrl },
  { width: 1100, height: 610, key: 'conversation-graphite-log', url: logUrl },
] as const;

export function preloadConversationGraphite(scene: Phaser.Scene): void {
  for (const panel of GRAPHITE_PANELS) {
    if (!scene.textures.exists(panel.key)) scene.load.image(panel.key, panel.url);
  }
}

/** No runtime strokes, random numbers or grain generation, even on the first opening. */
export function createConversationGraphite(scene: Phaser.Scene, width: number, height: number, color: number): Phaser.GameObjects.Image {
  const panel = GRAPHITE_PANELS.find(panel => panel.width === width && panel.height === height);
  if (!panel) throw new Error('Bake a graphite conversation panel for ' + width + 'x' + height);
  const key = color === BAKED_COLOR ? panel.key : panel.key + '-color-' + color.toString(16);
  if (!scene.textures.exists(key)) {
    // Recolour once per material/colour and retain it in the game's TextureManager.
    // This also works with CanvasRenderer, where Image.setTint is unsupported.
    const source = scene.textures.get(panel.key).getSourceImage() as HTMLImageElement;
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
  }
  // Destroying a window only destroys its Image; the shared texture survives scene changes.
  return scene.add.image(0, 0, key).setDisplaySize(width + 34, height + 5);
}
