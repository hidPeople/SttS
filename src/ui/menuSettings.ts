import type Phaser from 'phaser';
import { localize, text, toggleLanguage } from '../models/localization';
import { createAudioSettings } from './audioSettings';
import { CachedCrayonPatch, CRAYON_COLORS } from './crayon';
import { GAME_FONT } from './fonts';
import { KeyboardNavigation } from './keyboardNavigation';
import { bindMenuHover } from './menuButton';
import { onPrimaryClick } from './pointerActions';
// DEBUG_MODE_START
import { appendDebugHistoryButtons } from '../debug/galleryHistory';
// DEBUG_MODE_END

/** Settings available outside a run, shared by the title screen and Extras. */
export function createMenuSettings(scene: Phaser.Scene, refreshScene: () => void, close: () => void) {
  const root = scene.add.container(0, 0).setDepth(7000);
  let inSubmenu = false;
  const ui = (en: string, ja: string) => localize(text(en, ja));
  const label = (y: number, value: string, size: number) => scene.add.text(640, y, value, {
    fontFamily: GAME_FONT, fontSize: `${size}px`, color: '#f8fafc', fontStyle: 'bold',
  }).setOrigin(0.5);
  const button = (y: number, caption: string, action: () => void, x = 640, width = 330, danger = false) => {
    const bg = new CachedCrayonPatch(scene, x, y, width, 44, danger ? 0x713943 : CRAYON_COLORS.button, 1, { staggeredEdges: true }).setInteractive({ useHandCursor: true });
    bindMenuHover(bg, undefined, danger ? CRAYON_COLORS.dangerHover : CRAYON_COLORS.hover);
    onPrimaryClick(bg, action);
    KeyboardNavigation.for(scene).register(bg, { group: 'settings', activate: action });
    root.add([bg, label(y, caption, 20).setX(x)]);
  };
  const openSubmenu = () => {
    root.removeAll(true);
    inSubmenu = true;
  };
  const showMenu = () => {
    root.removeAll(true);
    inSubmenu = false;
    const shade = scene.add.rectangle(640, 360, 1280, 720, 0x050607, 0.7).setInteractive();
    onPrimaryClick(shade, close);
    const panel = new CachedCrayonPatch(scene, 640, 360, 500, 330, 0x242a33, 1, { menuPaper: true }).setInteractive();
    root.add([shade, panel, label(250, ui('Settings', '設定'), 30)]);
    button(325, ui('Language: English', 'Language / 言語：日本語'), () => {
      toggleLanguage();
      refreshScene();
      showMenu();
    });
    button(388, ui('Audio', '音量設定'), () => {
      openSubmenu();
      root.add(createAudioSettings(scene, showMenu));
    });
    button(460, ui('Close', '閉じる'), close);
    // DEBUG_MODE_START
    appendDebugHistoryButtons(scene, root, { button, openSubmenu, showMenu, refreshScene });
    // DEBUG_MODE_END
  };
  showMenu();
  return { root, back: () => inSubmenu ? showMenu() : close() };
}
