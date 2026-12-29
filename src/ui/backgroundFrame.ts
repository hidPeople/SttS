import type Phaser from 'phaser';
import settings from '../data/backgroundFrames.json';
import { frameSetting, sourceRect } from '../models/backgroundFrame.mjs';

export const backgroundSetting = (file: string, scope?: string) =>
  frameSetting(settings as Parameters<typeof frameSetting>[0], file, scope);

// Give each crop its own texture frame. The original stays intact when the same
// file is used in other events. Page turns and fades operate on the framed image.
export function fitBackground(image: Phaser.GameObjects.Image, file: string, scope: string,
  width: number, height: number) {
  const setting = backgroundSetting(file, scope);
  if (setting.mode === 'crop') {
    const key = 'crop-16x9-' + setting.position;
    const texture = image.texture;
    if (!texture.has(key)) {
      const base = texture.get('__BASE');
      const r = sourceRect(base.width, base.height, setting);
      // Phaser makes the first added subframe the new default. Restore the
      // previous default so an unframed use of the same file stays uncropped.
      const original = texture.firstFrame;
      texture.add(key, base.sourceIndex, r.x, r.y, r.width, r.height);
      texture.firstFrame = original;
    }
    image.setFrame(key);
  } else if (image.frame && image.frame.name !== '__BASE') image.setFrame('__BASE');
  return image.setDisplaySize(width, height);
}
