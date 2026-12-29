import { openPanel } from './navigation';
import { playSe } from '../platform/soundEffects';
import type Phaser from 'phaser';
import { localize, text, toggleLanguage } from '../models/localization';
import { closeMenuPage } from './menuPage';
import { openAudioSettings } from './audioSettings';
import { CachedCrayonPatch, CRAYON_COLORS } from './crayon';
import { GAME_FONT } from './fonts';
import { KeyboardNavigation } from './keyboardNavigation';
import { bindMenuHover } from './menuButton';
import { onPrimaryClick, onButtonClick } from './pointerActions';
// DEBUG_MODE_START
import { appendDebugHistoryButtons } from '../debug/galleryHistory';
// DEBUG_MODE_END

/** Settings available outside a run, shared by the title screen and Extras. */
export function createMenuSettings(scene: Phaser.Scene, refreshScene: () => void, close: () => void, quit?: () => Promise<void>) {
  const root = scene.add.container(0, 0).setDepth(7000);
  let inSubmenu = false;
  let quitting = false;
  const ui = (en: string, ja: string) => localize(text(en, ja));
  const label = (y: number, value: string, size: number) => scene.add.text(640, y, value, {
    fontFamily: GAME_FONT, fontSize: `${size}px`, color: '#f8fafc', fontStyle: 'bold',
  }).setOrigin(0.5);
  const button = (y: number, caption: string, action: () => void, x = 640, width = 330, danger = false, height = 44, sound: 'confirm' | 'back' = 'confirm') => {
    const bg = new CachedCrayonPatch(scene, x, y, width, height, danger ? 0x713943 : CRAYON_COLORS.button, 1, { surface: 'button' }).setInteractive({ useHandCursor: true });
    bindMenuHover(bg, undefined, danger ? CRAYON_COLORS.dangerHover : CRAYON_COLORS.hover);
    onButtonClick(bg, action, sound);
    KeyboardNavigation.for(scene).register(bg, { group: 'settings' });
    root.add([bg, label(y, caption, 20).setX(x)]);
  };
  const openSubmenu = (render: () => void) => openPanel(scene, () => {
    root.removeAll(true);
    inSubmenu = true;
    render();
  });
  const showMenu = () => {
    if (quitting) return;
    root.removeAll(true);
    inSubmenu = false;
    const shade = scene.add.rectangle(640, 360, 1280, 720, 0x050607, 0.7).setInteractive();
    onPrimaryClick(shade, () => { playSe('back'); close(); });
    const panel = new CachedCrayonPatch(scene, 640, quit ? 392 : 360, 500, quit ? 394 : 330, 0x242a33, 1, { menuPaper: true }).setInteractive();
    root.add([shade, panel, label(250, ui('Settings', '設定'), 30)]);
    button(325, ui('Language: English', 'Language / 言語：日本語'), () => {
      toggleLanguage();
      refreshScene();
      showMenu();
    });
    button(388, ui('Audio & Display', '音量・画面設定'), () => openAudioSettings(root));
    if (quit) button(451, ui('Quit Game', 'ゲームを終了'), () => openSubmenu(() => {
      const shade = scene.add.rectangle(640, 360, 1280, 720, 0x050607, 0.7).setInteractive();
      onPrimaryClick(shade, () => { playSe('back'); showMenu(); });
      const panel = new CachedCrayonPatch(scene, 640, 360, 500, 220, 0x242a33, 1, { menuPaper: true }).setInteractive();
      const question = label(320, ui('Quit the game?', '終了しますか？'), 26);
      root.add([shade, panel, question]);
      button(410, ui('Yes', 'はい'), async () => {
        if (quitting) return;
        quitting = true;
        try { await quit(); }
        catch (error) {
          quitting = false;
          console.error('Failed to close the game window', error);
          question.setText(ui('Could not quit. Try again?', '終了できませんでした。再試行しますか？'));
        }
      }, 535, 180, true);
      button(410, ui('No', 'いいえ'), showMenu, 745, 180, false, 44, 'back');
    }), 640, 330, true);
    button(quit ? 523 : 460, ui('Close', '閉じる'), close, 640, 180, false, 38, 'back');
    // DEBUG_MODE_START
    appendDebugHistoryButtons(scene, root, { button, openSubmenu, showMenu, refreshScene });
    // DEBUG_MODE_END
  };
  showMenu();
  const back = () => {
    if (closeMenuPage(root)) return;
    if (inSubmenu) showMenu(); else close();
  };
  return { root, back };
}
