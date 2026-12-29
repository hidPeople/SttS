import type Phaser from 'phaser';

// Preserve the ink outside the central artwork at every thumbnail size.
export const MEMORY_FRAME = {
  textureKey: 'ExtraMemories',
  source: new URL('../../assets/image/overlay/ExtraMemories.png', import.meta.url).href,
};
const referenceWidth = 1584;
const pinkKey = 'save-memory-pink';

export function addMemoryFrame(root: Phaser.GameObjects.Container, key: string, x: number, y: number, width: number, pink = false): void {
  const scene = root.scene;
  if (!scene.textures.exists(key)) return;
  if (pink && !scene.textures.exists(pinkKey)) {
    // Multiplicative tint leaves black ink black. Recolour the alpha mask once, including soft edges.
    const image = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    // A quarter-size copy still covers a 210px thumbnail at FHD.
    const w = Math.ceil(image.width / 4), h = Math.ceil(image.height / 4);
    const frame = scene.textures.createCanvas(pinkKey, w, h);
    if (!frame) return;
    const ctx = frame.context;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, w, h);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#a51b5e';
    ctx.fillRect(0, 0, w, h);
    frame.refresh();
  }
  root.add(scene.add.image(x, y, pink ? pinkKey : key).setOrigin(0.5).setScale(width / referenceWidth * (pink ? 4 : 1)));
}
