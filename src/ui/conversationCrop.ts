import type Phaser from 'phaser';
import { SCREEN_HEIGHT as H } from './layout';

// A transition and a page motion can run on different clocks and end in either order.
// Keep just one local frame per image. Never modify the cached crop shared by other pages.
type Image = Phaser.GameObjects.Image;
type Frame = Phaser.Textures.Frame;
const frames = new WeakMap<Image, { original: Frame; moving: Frame; offsets: Set<{ y:number }> }>();

export function movableCrop(image: Image) {
  const original = frames.get(image)?.original ?? image.frame;
  const travel = original.source.height - original.cutHeight;
  if (travel <= 0) return;
  let state = frames.get(image);
  if (!state) {
    const moving = original.clone();
    state = { original, moving, offsets: new Set() };
    frames.set(image, state);
    image.setFrame(moving, false, false);
  }
  const {moving, offsets} = state;
  const part = { y:0 };
  offsets.add(part);
  function move(y:number) {
    part.y = y;
    let offset = 0;
    for (const item of offsets) offset += item.y;
    const top = original.cutY - offset * original.cutHeight / H;
    moving.setSize(original.cutWidth, original.cutHeight, original.cutX, Math.max(0, Math.min(travel, top)));
  }
  return {
    move,
    restore() {
      if (!offsets.delete(part)) return;
      if (offsets.size) { move(0); return; }
      frames.delete(image);
      if (image.active) image.setFrame(original, false, false);
      moving.destroy();
    },
  };
}
