import type Phaser from 'phaser';
import { localize, text, type LocalizedText } from '../models/localization';
import { GAME_FONT } from './fonts';
import { openMenuPage } from './menuPage';
import type { ButtonSound } from './pointerActions';

export type MakeButton = (
  x: number, y: number, width: number, height: number, label: string,
  action: () => void, enabled?: boolean, sound?: Exclude<ButtonSound, 'menu'>,
) => Phaser.GameObjects.Container;

/** Keep the menu and its selected button alive underneath a separate input scope. */
export function openMenuConfirmation(
  menu: Phaser.GameObjects.Container, message: LocalizedText, onConfirm: () => void, button: MakeButton,
): void {
  const scene = menu.scene;
  openMenuPage(menu, (dialog, cancel) => {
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
    dialog.add([panel, title, body, yes, no]);
  });
}
