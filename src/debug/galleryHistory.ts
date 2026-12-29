import type Phaser from 'phaser';
import { USER_SETTINGS } from '../models/userSettings';
import { localize, text } from '../models/localization';
import { CachedCrayonPatch } from '../ui/crayon';
import { GAME_FONT } from '../ui/fonts';
import { onBackdropClick } from '../ui/pointerActions';
import { isDebugMode } from './debugMode';

// DEBUG_MODE_START
const historyActions = {
  prologue: {
    label: text('Clear Prologue Endings', 'プロローグクリア情報削除'),
    question: text('Clear all END and BAD END marks and lock New Game again?', 'END・BAD ENDのクリア情報をすべて削除し、ニューゲームを未解放に戻しますか？'),
  },
  portraits: {
    label: text('Clear Portrait History', '立ち絵表示履歴削除'),
    question: text('Clear all portrait viewing history and lock the portraits again?', '立ち絵の表示履歴をすべて削除し、立ち絵一覧を未解放に戻しますか？'),
  },
  events: {
    label: text('Clear Event History', 'イベント通過情報削除'),
    question: text('Clear all event history and lock the events again?', 'イベントの通過情報をすべて削除し、イベント一覧を未解放に戻しますか？'),
  },
};

function clearHistory(kind: keyof typeof historyActions): void {
  if (!isDebugMode()) return;
  const gallery = USER_SETTINGS.value.gallery;
  switch (kind) {
    case 'prologue':
      USER_SETTINGS.update({ newGameUnlocked: undefined, gallery: { ...gallery, clearedPrologueEndingIds: [] } });
      break;
    case 'portraits':
      USER_SETTINGS.update({ gallery: { ...gallery, seenPortraitIds: [], forcedPortraitsUnlocked: false } });
      break;
    case 'events':
      USER_SETTINGS.update({ gallery: { ...gallery, seenConversationIds: [], forcedEventsUnlocked: false } });
      break;
  }
}

export function appendDebugHistoryButtons(scene: Phaser.Scene, root: Phaser.GameObjects.Container, menu: {
  button: (y: number, caption: string, action: () => void, x: number, width: number, danger?: boolean, height?: number, sound?: 'confirm' | 'back') => void;
  openSubmenu: (render: () => void) => void;
  showMenu: () => void;
  refreshScene: () => void;
}): void {
  if (!isDebugMode()) return;
  const label = (x: number, y: number, caption: string, size: number, color: string) => scene.add.text(x, y, caption, {
    fontFamily: GAME_FONT, fontSize: `${size}px`, fontStyle: 'bold', color, align: 'center',
    wordWrap: { width: 640, useAdvancedWrap: true },
  }).setOrigin(0.5);
  root.add(label(1070, 265, 'DEBUG', 18, '#facc15'));
  const keys = Object.keys(historyActions) as (keyof typeof historyActions)[];
  keys.forEach((kind, index) => {
    const action = historyActions[kind];
    menu.button(325 + index * 63, localize(action.label), () => menu.openSubmenu(() => {
      const shade = scene.add.rectangle(640, 360, 1280, 720, 0x050607, 0.75).setInteractive();
      onBackdropClick(shade, menu.showMenu);
      const panel = new CachedCrayonPatch(scene, 640, 360, 720, 230, 0x242a33).setInteractive();
      root.add([shade, panel, label(640, 322, localize(action.question), 21, '#f8fafc')]);
      menu.button(415, localize(text('Cancel', 'キャンセル')), menu.showMenu, 535, 180, false, 44, 'back');
      menu.button(415, localize(text('Delete', '削除する')), () => {
        clearHistory(kind);
        menu.refreshScene();
        menu.showMenu();
      }, 745, 180, true);
    }), 1070, 320, true);
  });
}
// DEBUG_MODE_END
