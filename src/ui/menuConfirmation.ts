import type Phaser from 'phaser';
import { localize, text, type LocalizedText } from '../models/localization';
import { GAME_FONT } from './fonts';
import { SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_HEIGHT, SCREEN_WIDTH } from './layout';
import { onBackdropClick, type ButtonSound } from './pointerActions';

type MakeButton = (
  x: number, y: number, width: number, height: number, label: string,
  action: () => void, enabled?: boolean, sound?: Exclude<ButtonSound, 'menu'>,
) => Phaser.GameObjects.Container;

/** Keep the menu and its selected button alive underneath a separate input scope. */
export function createMenuConfirmation(
  menu: Phaser.GameObjects.Container, message: LocalizedText, onConfirm: () => void, button: MakeButton,
): Phaser.GameObjects.Container {
  const scene = menu.scene;
  const dialog = scene.add.container(0, 0);
  const cancel = () => dialog.destroy();
  const shade = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.48)
    .setInteractive();
  onBackdropClick(shade, cancel);
  const panel = scene.add.rectangle(640, 360, 560, 240, 0x242a33, 0.98)
    .setStrokeStyle(3, 0x758195, 0.9).setInteractive();
  const title = scene.add.text(640, 285, localize(text('Confirm', '確認')), {
    fontFamily: GAME_FONT, fontSize: '28px', fontStyle: 'bold', color: '#f8fafc',
  }).setOrigin(0.5);
  const body = scene.add.text(640, 350, localize(message), {
    fontFamily: GAME_FONT, fontSize: '20px', color: '#e5edf7', align: 'center',
    wordWrap: { width: 480, useAdvancedWrap: true },
  }).setOrigin(0.5);
  const yes = button(545, 430, 150, 42, localize(text('Yes', 'はい')), onConfirm);
  const no = button(735, 430, 150, 42, localize(text('No', 'いいえ')), cancel, true, 'back');
  dialog.add([shade, panel, title, body, yes, no]);
  menu.add(dialog);
  return dialog;
}
