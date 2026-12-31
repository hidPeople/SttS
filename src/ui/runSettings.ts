import type Phaser from 'phaser';
import { SETTINGS_STATE, toggleLanguage } from '../models/localization';
import { GAME_FONT } from './fonts';
import { openAudioSettings } from './audioSettings';
import { onBackdropClick, onButtonClick } from './pointerActions';
import { CrayonPatch, CRAYON_COLORS } from './crayon';
import { bindMenuHover } from './menuButton';
import { KeyboardNavigation } from './keyboardNavigation';

export function runMenuButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  labelText: string,
  onClick: () => void,
  enabled = true,
  sound: 'confirm' | 'back' = 'confirm',
): Phaser.GameObjects.Container {
  const button = scene.add.container(x, y);
  const bg = new CrayonPatch(scene, 0, 0, width, height, enabled ? CRAYON_COLORS.button : 0x383e48, 1, { surface: 'button' });
  bg.setStrokeStyle(2, 0x9ba8ba, enabled ? 0.9 : 0.4);
  const label = scene.add.text(0, 0, labelText, {
    fontFamily: GAME_FONT,
    fontSize: '18px',
    fontStyle: 'bold',
    color: enabled ? '#f8fafc' : '#747d89',
  });
  label.setOrigin(0.5);
  bg.setInteractive({ useHandCursor: true });
  bindMenuHover(bg, () => enabled);
  onButtonClick(bg, (pointer: Phaser.Input.Pointer) => {
    pointer.event?.stopPropagation();
    onClick();
  }, sound, () => enabled);
  KeyboardNavigation.for(scene).register(bg, { group: 'buttons', enabled: () => enabled });
  if (!enabled) bg.disableInteractive();
  button.setData('setEnabled', (next: boolean) => {
    if (enabled === next || !bg.active) return;
    enabled = next;
    bg.setHoverColor();
    bg.setFillStyle(enabled ? CRAYON_COLORS.button : 0x383e48);
    bg.setStrokeStyle(2, 0x9ba8ba, enabled ? 0.9 : 0.4);
    label.setColor(enabled ? '#f8fafc' : '#747d89');
    if (enabled) bg.setInteractive({ useHandCursor: true }); else bg.disableInteractive();
  });
  button.add([bg, label]);
  return button;
}

type Action = () => void;
type Container = Phaser.GameObjects.Container;

/** In-run menu. A battle can lift the portrait above its shade and add a restart row. */
export function populateRunSettings(menu: Container, options: {
  shade?: Phaser.GameObjects.Rectangle;
  stats?: Container;
  close: Action;
  refreshLanguage: Action;
  saves: { save: Action; saveQuit: Action; load: Action };
  saveReady?: boolean;
  restart?: { enabled: boolean; action: Action };
  help: Action;
  returnToTitle: Action;
}) {
  const scene = menu.scene;
  const ja = SETTINGS_STATE.language === 'ja';
  const ui = (en: string, jp: string) => ja ? jp : en;
  const inset = options.restart ? 0 : 25;
  const shade = options.shade ?? scene.add.rectangle(640, 360, 1280, 720, 0x050607, .55).setInteractive();
  onBackdropClick(shade, options.close);
  const panel = scene.add.rectangle(640, 360, 500, 610 - 2 * inset, 0x242a33, .98)
    .setStrokeStyle(3, 0x758195, .9).setInteractive();
  const title = scene.add.text(640, 86 + inset, ui('Settings', '設定'), {
    fontFamily: GAME_FONT, fontSize: '30px', fontStyle: 'bold', color: '#f8fafc',
  }).setOrigin(.5);
  menu.add(shade);
  if (options.stats) menu.add(options.stats);
  menu.add([panel, title]);
  let y = 148 + inset;
  const row = (label: string, action: Action, enabled = true) => {
    const button = runMenuButton(scene, 640, y, 360, 42, label, action, enabled);
    menu.add(button);
    y += 50;
    return button;
  };
  row('Language / 表示言語: ' + ui('English', '日本語'), () => {
    toggleLanguage();
    options.refreshLanguage();
  });
  const save = row(ui('Save', 'セーブ'), options.saves.save, options.saveReady);
  const saveQuit = row(ui('Save and Quit', 'セーブして終了'), options.saves.saveQuit, options.saveReady);
  row(ui('Load', 'ロード'), options.saves.load);
  const restart = options.restart && row(ui('Restart Battle', '戦闘をはじめからやり直す'), options.restart.action, options.restart.enabled);
  row(ui('Help', 'ヘルプ'), options.help);
  row(ui('Audio & Display', '音量・画面設定'), () => openAudioSettings(menu));
  row(ui('Return to Title', 'タイトルに戻る'), options.returnToTitle);
  menu.add(runMenuButton(scene, 640, y + 12, 180, 38, ui('Close', '閉じる'), options.close, true, 'back'));
  menu.setVisible(true);
  return { saves: [save, saveQuit], restart };
}
