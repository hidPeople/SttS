import type Phaser from 'phaser';
import { SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_HEIGHT, SCREEN_WIDTH } from './layout';
import { openPanel } from './navigation';
import { onBackdropClick } from './pointerActions';

type Container = Phaser.GameObjects.Container;
const pages = new WeakMap<Container, Container>();

/** A child page owns input until dismissed. Its parent and selected button stay in place. */
export function openMenuPage(menu: Container, populate: (page: Container, back: () => void) => void): void {
  const scene = menu.scene;
  openPanel(scene, () => {
    if (pages.has(menu)) return;
    const page = scene.add.container(0, 0);
    const back = () => page.destroy();
    const shade = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.48)
      .setInteractive();
    onBackdropClick(shade, back);
    page.add(shade);
    menu.add(page);
    pages.set(menu, page);
    page.once('destroy', () => pages.delete(menu));
    populate(page, back);
  });
}

export function menuScope(menu?: Container): Container | undefined {
  return menu && (pages.get(menu) ?? menu);
}

export function closeMenuPage(menu: Container): boolean {
  const page = pages.get(menu);
  if (!page) return false;
  page.destroy();
  return true;
}
