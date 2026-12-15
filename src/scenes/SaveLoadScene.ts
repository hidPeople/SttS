import { deferButtonAction, navigate, openPanel, startScreen } from '../ui/navigation';
import { playSe } from '../platform/soundEffects';
import { reportStorageError } from '../models/storageErrors';
import Phaser from 'phaser';
import { RUN_SAVES, RUN_SAVE_PAGE_SIZE, type RunSaveSlot } from '../models/runSaves';
import { restoreRunState, resetRunState } from '../models/RunState';
import { USER_SETTINGS } from '../models/userSettings';
import { SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_HEIGHT, SCREEN_WIDTH } from '../ui/layout';
import { GAME_FONT } from '../ui/fonts';
import { bindMenuHover, menuButtonLabel, type MenuButtonLabel } from '../ui/menuButton';
import { CachedCrayonPatch as CrayonPatch, CRAYON_COLORS } from '../ui/crayon';
import { onBackdropClick, onButtonClick, installPointerBack, emitPrimaryClick } from '../ui/pointerActions';
import { KeyboardNavigation } from '../ui/keyboardNavigation';
import { localize, SETTINGS_STATE } from '../models/localization';
import { PLAYER_DEFINITION } from '../data/player';
import { eventThumbnail } from '../models/gallery';
import { galleryThumbnailAsset } from '../models/galleryThumbnailAssets';
import { CONVERSATION_EVENTS } from '../data/conversations';
import { CARD_DEFINITIONS } from '../data/cards';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { RELIC_DEFINITIONS } from '../data/relics';
import { inheritanceChoices, inheritDefeat, INHERIT_LIMIT } from '../models/defeat';
import { captureSavePreview, eventSavePreview } from '../ui/savePreview';

export type SaveLoadMode = 'save' | 'load' | 'body';
export interface SaveLoadSceneData {
  mode: SaveLoadMode; sourceScene: string; exitAfterSave?: boolean; previewImage?: string;
  defeatId?: string;
  previewPending?: Promise<string | undefined>; onReturn?: () => void;
}

export function saveMenuActions(scene: Phaser.Scene, hide: () => void, restore: () => void) {
  const open = (mode: SaveLoadMode, exitAfterSave = false) =>
    openSaveLoad(scene, { mode, exitAfterSave, onReturn: restore }, hide);
  return { save: () => open('save'), saveQuit: () => open('save', true), load: () => open('load') };
}

export function openSaveLoad(scene: Phaser.Scene, data: Omit<SaveLoadSceneData, 'sourceScene'>, hideMenu?: () => void): void {
  navigate(scene, () => {
    hideMenu?.();
    launchSaveLoad(scene, data);
  }, 'SaveLoadScene');
}

function launchSaveLoad(scene: Phaser.Scene, data: Omit<SaveLoadSceneData, 'sourceScene'>): void {
  const launch = (previewPending?: Promise<string | undefined>) => {
    if (!scene.sys.isActive()) return;
    scene.scene.launch('SaveLoadScene', { ...data, sourceScene: scene.scene.key, previewPending });
    scene.scene.pause();
  };
  if (data.mode !== 'save') { launch(); return; }
  if (data.defeatId) {
    const source = galleryThumbnailAsset(eventThumbnail(data.defeatId))?.source;
    if (source) { launch(eventSavePreview(source).catch(() => undefined)); return; }
  }
  const previewPending = captureSavePreview(scene).catch(() => undefined);
  // Snapshot pixels come from this frame, before the overlay exists. Opening the
  // UI waits only one render, not the asynchronous image decoding/encoding.
  const afterFrame = () => { scene.events.off('shutdown', cancel); launch(previewPending); };
  const cancel = () => scene.game.events.off('postrender', afterFrame);
  scene.events.once('shutdown', cancel);
  scene.game.events.once('postrender', afterFrame);
}

export class SaveLoadScene extends Phaser.Scene {
  private mode: SaveLoadMode = 'load';
  private sourceScene = 'TitleScene';
  private backButton!: Phaser.GameObjects.GameObject;
  private exitAfterSave = false;
  private defeatSave = false;
  private page = 0;
  private previewImage?: string;
  private previewPending?: Promise<string | undefined>;
  private onReturn?: () => void;
  private previewViews = new Map<number, Phaser.GameObjects.Container>();
  private content!: Phaser.GameObjects.Container;
  private dialog?: Phaser.GameObjects.Container;
  private busy = false;
  private previewRevision = 0;
  private previewKeys = new Map<number, { image?: string; key: string }>();
  private ownedPreviewKeys = new Set<string>();
  private clearPreviewTextures(): void {
    for (const { key } of this.previewKeys.values()) if (this.textures.exists(key)) this.textures.remove(key);
    for (const key of this.ownedPreviewKeys) if (this.textures.exists(key)) this.textures.remove(key);
    this.ownedPreviewKeys.clear();
    this.previewKeys.clear();
  }
  private failedPreviewKeys = new Set<string>();
  private readonly onPreviewLoadError = (file: { key: string }) => {
    if (file.key.startsWith('run-save-preview:')) this.failedPreviewKeys.add(file.key);
  };

  constructor() { super('SaveLoadScene'); }

  init(data: SaveLoadSceneData): void {
    this.mode = data.mode;
    this.sourceScene = data.sourceScene;
    this.defeatSave = Boolean(data.defeatId);
    this.exitAfterSave = Boolean(data.exitAfterSave);
    this.previewImage = data.previewImage;
    this.previewPending = data.previewPending;
    this.onReturn = data.onReturn;
    delete data.onReturn;
    this.previewViews.clear();
    this.page = RUN_SAVES.lastPage;
    this.dialog = undefined; this.busy = false;
    this.clearPreviewTextures();
    this.failedPreviewKeys.clear();
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onPreviewLoadError);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onPreviewLoadError));
  }

  create(): void {
    const back = () => {
      if (this.busy) return;
      if (this.dialog) { playSe('back'); this.close(); }
      else emitPrimaryClick(this.backButton);
    };
    KeyboardNavigation.for(this).configure({ scope: () => this.dialog, filter: () => !this.busy, escape: back });
    this.events.once('shutdown', () => { this.clearPreviewTextures(); this.previewViews.clear(); });
    installPointerBack(this, () => { back(); return true; });
    this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x090c11, 1);
    this.add.text(640, 38, this.heading(), this.textStyle(30, '#f8fafc')).setOrigin(0.5);
    this.backButton = this.createButton(80, 38, 130, 38, this.ui('Back', '戻る'), () => this.close(), true, false, 'back').getAt(0);
    this.content = this.add.container(0, 0);
    this.renderPage();
    // The previous screen is paused. Do not keep drawing it through the background.
    this.scene.setVisible(false, this.sourceScene);
    this.events.once('shutdown', () => {
      if (this.scene.isPaused(this.sourceScene)) this.scene.setVisible(true, this.sourceScene);
      this.onReturn = undefined;
    });
  }

  private heading(): string {
    if (this.defeatSave) return this.ui('Save Defeat Data', '敗北データをセーブ');
    if (this.mode === 'save') return this.ui('Save Run', 'セーブ');
    if (this.mode === 'body') return this.ui('Choose a Defeat Save', '引き継ぐ敗北データを選択');
    return this.ui('Load Run', 'ロード');
  }

  private renderPage(): void {
    this.content.removeAll(true);
    this.previewViews.clear();
    const pageStart = this.page * RUN_SAVE_PAGE_SIZE;
    for (let local = 0; local < RUN_SAVE_PAGE_SIZE; local += 1) {
      const slotIndex = pageStart + local;
      const x = 140 + (local % 5) * 250;
      const y = 218 + Math.floor(local / 5) * 270;
      this.content.add(this.createSlot(slotIndex, x, y));
    }
    this.content.add(this.createButton(480, 680, 100, 36, { arrow: 'left' }, () => this.changePage(-1), this.page > 0));
    this.content.add(this.add.text(640, 680, `${this.page + 1} / 10`, this.textStyle(18, '#dbe5f2')).setOrigin(0.5));
    this.content.add(this.createButton(800, 680, 100, 36, { arrow: 'right' }, () => this.changePage(1), this.page < 9));
    this.content.add(this.createButton(1145, 649, 230, 30, this.ui('Delete All Save Data', 'セーブデータの全削除'), () => this.confirmDeleteAllSaves(), true, true));
    this.content.add(this.createButton(1145, 686, 230, 30, this.ui('Delete All User Data', 'ユーザーデータの全削除'), () => this.confirmDeleteAll(), true, true));
    // Paint the page shell before starting any thumbnail decoding.
    this.events.once(Phaser.Scenes.Events.RENDER, () => this.queuePagePreviewImages());
  }

  private canChoose(slotIndex: number, slot?: RunSaveSlot): boolean {
    if (this.mode === 'save') return slotIndex !== 0;
    if (!slot) return false;
    return this.mode === 'body' ? slot.scene === 'defeat' : slot.scene !== 'defeat';
  }

  private createSlot(slotIndex: number, x: number, y: number): Phaser.GameObjects.Container {
    const slot = RUN_SAVES.get(slotIndex);
    const root = this.add.container(x, y);
    const isAuto = slotIndex === 0;
    const selectable = this.canChoose(slotIndex, slot);
    const bg = new CrayonPatch(this, 0, 0, 230, 242, slot && !selectable ? 0x35373d : isAuto ? 0x173b2d : slot ? 0x26303e : 0x1b2029, selectable ? 1 : 0.62, { menuPaper: true });
    bg.setStrokeStyle(2, isAuto ? 0x63c98e : slot ? 0x7d93ad : 0x4b5665, 0.9);
    const number = this.add.text(-104, -111, isAuto ? '0  AUTO SAVE' : `${slotIndex}`, this.textStyle(14, isAuto ? '#79e4a7' : '#91a4bd'));
    root.add([bg, number]);
    if (slot) {
      const preview = this.add.container(0, 0);
      if (!selectable && this.mode !== 'save') preview.setAlpha(0.38);
      root.add(preview); this.previewViews.set(slotIndex, preview);
      this.addSlotPreview(preview, slot);
    }
    else root.add(this.add.text(0, 0, this.ui('Empty', '空き'), this.textStyle(18, '#667180')).setOrigin(0.5));
    if (selectable) {
      bg.setInteractive({ useHandCursor: true });
      bindMenuHover(bg, () => !this.busy && !this.dialog);
      onButtonClick(bg, () => this.choose(slotIndex, slot), this.mode === 'save' && !slot ? false : 'confirm', () => !this.busy && !this.dialog);
      KeyboardNavigation.for(this).register(bg);
    }
    if (slot) {
      const remove = this.createButton(100, -105, 28, 26, '×', () => this.confirmDelete(slot), true, true);
      root.add(remove);
    }
    return root;
  }

  private addSlotPreview(root: Phaser.GameObjects.Container, slot: RunSaveSlot): void {
    const x = 0, y = -39, width = 210, height = 118;
    const snapshotKey = this.previewTextureKey(slot.slot);
    if (slot.preview.image && this.textures.exists(snapshotKey)) {
      root.add(this.add.image(x, y, snapshotKey).setDisplaySize(width, height));
      root.add(this.add.rectangle(x, y, width, height, 0, 0).setStrokeStyle(2, 0x8da0b7, 0.9));
      this.addSlotMetadata(root, slot);
      return;
    }
    root.add(this.add.rectangle(x, y, width, height, slot.scene === 'battle' ? 0x182332 : 0x10151c, 1));
    root.add(this.add.rectangle(x, y, width, height, 0, 0).setStrokeStyle(2, 0x8da0b7, 0.9));
    this.addSlotMetadata(root, slot);
  }

  private addSlotMetadata(root: Phaser.GameObjects.Container, slot: RunSaveSlot): void {
    const floor = slot.run.eventBattleId === 'prologue' ? this.ui('Prologue', 'プロローグ') : String(slot.floor);
    const hp = slot.preview.hp ?? slot.run.playerHp;
    const ep = slot.preview.ep ?? slot.run.playerEp;
    const maxHp = slot.preview.maxHp ?? PLAYER_DEFINITION.maxHp;
    const maxEp = slot.preview.maxEp ?? PLAYER_DEFINITION.maxEp;
    root.add(this.add.text(-104, 31, this.formatDate(slot.savedAt), this.textStyle(11, '#cbd6e3')));
    if (slot.scene === 'defeat') {
      const id = (slot.sceneState as {conversationId?: string})?.conversationId;
      const event = id && CONVERSATION_EVENTS[id];
      root.add(this.add.text(-104, 50, this.ui('Defeat • Inheritance Only', '敗北データ ／ 引き継ぎ専用'), this.textStyle(14, '#ffabc3')));
      if (event) {
        const name = this.add.text(-104, 74, localize(event.title), this.textStyle(12, '#dbe5f2'));
        if (name.width > 206) name.setScale(206 / name.width);
        root.add(name);
      }
      root.add(this.add.text(-104, 94, this.ui('Cannot load or retry', 'ロード・再挑戦不可'), this.textStyle(11, '#dbe5f2')));
      return;
    }
    root.add(this.add.text(-104, 51, `${this.ui('Floor', '層')} ${floor}`, this.textStyle(11, '#dbe5f2')));
    root.add(this.add.text(-104, 72, `HP ${hp}/${maxHp}　EP ${ep}/${maxEp}`, this.textStyle(11, '#dbe5f2')));
    if (slot.preview.turn !== undefined) root.add(this.add.text(-104, 93, `${this.ui('Turn', 'ターン')} ${slot.preview.turn}`, this.textStyle(11, '#dbe5f2')));
  }

  private previewTextureKey(slot: number): string {
    const image = RUN_SAVES.get(slot)?.preview.image;
    const current = this.previewKeys.get(slot);
    if (current && current.image === image) return current.key;
    if (current && this.textures.exists(current.key)) this.textures.remove(current.key);
    const key = `run-save-preview:${slot}:${++this.previewRevision}`;
    this.previewKeys.set(slot, { image, key });
    return key;
  }

  private queuePagePreviewImages(): void {
    // A page changed while loading: the existing completion callback will queue
    // the new visible page. Never preload neighbouring pages.
    if (this.load.isLoading()) return;
    const start = this.page * RUN_SAVE_PAGE_SIZE;
    let queued = false;
    for (let slot = start; slot < start + RUN_SAVE_PAGE_SIZE; slot += 1) {
      const save = RUN_SAVES.get(slot);
      const key = this.previewTextureKey(slot);
      if (!save?.preview.image || this.textures.exists(key) || this.failedPreviewKeys.has(key)) continue;
      this.ownedPreviewKeys.add(key);
      this.load.image(key, save.preview.image);
      queued = true;
    }
    if (!queued) return;
    const refresh = () => {
      if (this.sys.isPaused()) {
        this.events.once(Phaser.Scenes.Events.RESUME, refresh);
        return;
      }
      cleanup();
      if (!this.sys.isActive()) return;
      for (const [index, preview] of this.previewViews) {
        const slot = RUN_SAVES.get(index);
        if (!slot || !preview.active) continue;
        preview.removeAll(true); this.addSlotPreview(preview, slot);
      }
      this.queuePagePreviewImages();
    };
    const cleanup = () => {
      this.load.off(Phaser.Loader.Events.COMPLETE, refresh);
      this.events.off(Phaser.Scenes.Events.RESUME, refresh);
      this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.load.once(Phaser.Loader.Events.COMPLETE, refresh);
    this.load.start();
  }

  private choose(slotIndex: number, slot?: RunSaveSlot): void {
    if (this.busy || !this.canChoose(slotIndex, slot)) return;
    if (this.mode === 'save') {
      const captured = RUN_SAVES.capture();
      if (!captured || (captured.scene === 'defeat') !== this.defeatSave) return;
      captured.preview.image = this.previewImage;
      const pending = this.previewPending;
      const perform = () => { this.runStorageAction(async () => {
        if (pending) captured.preview.image = await pending;
        await RUN_SAVES.save(slotIndex, captured);
        if (captured.scene === 'defeat') { RUN_SAVES.invalidateRetry(); resetRunState(); }
        playSe('save');
        if (!this.exitAfterSave) this.renderPage();
      }, 'save', this.exitAfterSave); };
      if (slot) this.confirm(this.ui('Overwrite this save?', '上書きしてよろしいですか？'), perform, undefined, false);
      else perform();
      return;
    }
    if (!slot) return;
    if (this.mode === 'body') {
      this.confirmCompatibility(slot, () => this.showInheritance(slot));
      return;
    }
    this.confirm(this.ui('Load this save?', 'ロードしてよろしいですか？'), () => this.confirmCompatibility(slot, () => this.loadSlot(slot)));
  }

  private showInheritance(slot: RunSaveSlot): void {
    openPanel(this, () => {
      this.dialog?.destroy(true);
      const root = this.add.container(0, 0).setDepth(5000);
      this.dialog = root;
      const shade = this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.74).setInteractive();
      onBackdropClick(shade, () => this.close());
      const panel = new CrayonPatch(this, 640, 360, 1080, 648, 0x202733, 1, { menuPaper: true }).setInteractive();
      const label = (x: number, y: number, text: string, size = 16, color = '#dbe5f2', maxWidth = 940) => {
        const view = this.add.text(x, y, text, this.textStyle(size, color)).setOrigin(0.5);
        if (view.width > maxWidth) view.setScale(maxWidth / view.width);
        return view;
      };
      const statuses = slot.run.playerStatuses.map(({ effect, stacks }) =>
        localize(STATUS_DESCRIPTIONS[effect].name) + (stacks > 1 ? ' ×' + stacks : ''));
      root.add([shade, panel, label(640, 83, this.ui('Choose what to keep', '引き継ぐ持ち物を選択'), 26, '#ffffff'),
        label(640, 123, this.ui('Body conditions', '身体の状態異常') + '　' + (statuses.join(' / ') || this.ui('None', 'なし')), 16, '#ffc3da'),
        label(640, 154, this.ui('Add up to two of each to your starting items. You can also start without selecting anything.',
          '初期所持品にカードを2枚、レリックを2つまで追加できます。何も選ばずに開始することもできます。'), 15),
        this.add.rectangle(640, 383, 1, 388, 0x8496ac, 0.45)]);
      const choices = inheritanceChoices(slot.run);
      const column = (x: number, title: string, names: string[]) => {
        const selected = new Set<number>();
        const content = this.add.container(0, 0);
        root.add(content);
        const perPage = 6;
        const pages = Math.max(1, Math.ceil(names.length / perPage));
        let page = 0;
        const refresh = () => {
          content.removeAll(true);
          content.add(label(x, 200, title + '　' + selected.size + ' / ' + INHERIT_LIMIT, 20, '#fff3c2'));
          if (!names.length) content.add(label(x, 350, this.ui('No items to inherit', '引き継げるものがありません'), 16, '#98a7bc'));
          const first = page * perPage;
          names.slice(first, first + perPage).forEach((name, offset) => {
            const index = first + offset;
            const checked = selected.has(index);
            const row = this.createButton(x, 244 + offset * 43, 410, 35, (checked ? '✓　' : '') + name, () => {
              if (checked) selected.delete(index);
              else selected.add(index);
              refresh();
            }, checked || selected.size < INHERIT_LIMIT);
            if (checked) (row.getAt(0) as CrayonPatch).setFillStyle(0x873963);
            content.add(row);
          });
          if (pages > 1) content.add([
            this.createButton(x - 104, 507, 74, 31, { arrow: 'left' }, () => { page--; refresh(); }, page > 0),
            label(x, 507, (page + 1) + ' / ' + pages),
            this.createButton(x + 104, 507, 74, 31, { arrow: 'right' }, () => { page++; refresh(); }, page + 1 < pages),
          ]);
          content.add(label(x, 555, [...selected].map(i => names[i]).join('  /  ') || this.ui('Nothing selected', '選択なし'),
            16, selected.size ? '#ffbbd3' : '#98a7bc', 456));
        };
        refresh();
        return selected;
      };
      const cards = column(388, this.ui('Cards', 'カード'), choices.cards.map(id => localize(CARD_DEFINITIONS[id].name)));
      const relics = column(892, this.ui('Relics', 'レリック'), choices.relics.map(id => localize(RELIC_DEFINITIONS[id].name)));
      root.add([
        this.createButton(479, 615, 218, 44, this.ui('Back', '戻る'), () => this.close(), true, false, 'back'),
        this.createButton(777, 615, 280, 44, this.ui('Start New Game', '引き継いで開始'), () => {
          if (!inheritDefeat(slot, [...cards], [...relics])) return;
          RUN_SAVES.invalidateRetry();
          this.startDestination('battle');
        }),
      ]);
    });
  }

  private loadSlot(slot: RunSaveSlot): void {
    if (slot.scene === 'defeat') return;
    RUN_SAVES.invalidateRetry();
    restoreRunState(slot.run);
    this.startDestination(slot.scene, slot.sceneState, slot.bgm);
  }

  private startDestination(scene: Exclude<RunSaveSlot['scene'], 'defeat'>, state?: unknown, bgm?: string | null): void {
    const stop = [this.sourceScene, 'BattleScene', 'RewardScene', 'DefeatEventScene'];
    if (scene === 'novel') startScreen(this, 'DefeatEventScene', { ...(state as object ?? {}), resume: true, bgm }, stop);
    else startScreen(this, scene === 'reward' ? 'RewardScene' : 'BattleScene', { resumeState: state, bgm }, stop);
  }

  private confirmDelete(slot: RunSaveSlot): void {
    this.confirm(this.ui('Delete this save?', 'このセーブデータを削除しますか？'), () => {
      this.runStorageAction(async () => { await RUN_SAVES.delete(slot.slot); this.renderPage(); }, 'delete');
    }, this.ui('Delete', '削除'));
  }

  private confirmDeleteAllSaves(): void {
    this.confirm(this.ui(
      'All save data will be deleted. Continue?',
      '全セーブデータが削除されます。続けますか？',
    ), () => this.confirm(this.ui(
      'Delete all save data. Are you absolutely sure?',
      '削除します。本当によろしいですか？',
    ), () => {
      this.runStorageAction(async () => { await RUN_SAVES.clear(); this.clearPreviewTextures(); this.page = 0; this.renderPage(); }, 'delete');
    }, this.ui('Delete', '削除')), this.ui('Continue', '続ける'));
  }

  private confirmDeleteAll(): void {
    this.confirm(this.ui(
      'In addition to all save data, settings and all viewed event/portrait history will be deleted. Continue?',
      '全セーブデータに加えて、設定した内容と、表示した立ち絵・イベントの情報も削除されます。続けますか？',
    ), () => this.confirm(this.ui('Delete all user data. Are you absolutely sure?', '削除します。本当によろしいですか？'), () => {
      this.runStorageAction(async () => { await USER_SETTINGS.reset(); await RUN_SAVES.clear(); resetRunState(); }, 'delete', true);
    }, this.ui('Delete', '削除')), this.ui('Continue', '続ける'));
  }

  private confirm(message: string, yesAction: () => void, yesLabel = this.ui('Yes', 'はい'), yesSound: 'confirm' | false = 'confirm'): void {
    openPanel(this, () => {
      this.dialog?.destroy(true);
      const root = this.add.container(0, 0).setDepth(5000);
      const shade = this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.7).setInteractive();
      onBackdropClick(shade, () => this.close());
      const panel = new CrayonPatch(this, 640, 360, 620, 250, 0x242a33, 1, { menuPaper: true }).setInteractive();
      panel.setStrokeStyle(3, 0xb27676, 0.95);
      const text = this.add.text(640, 320, message, { ...this.textStyle(19, '#f8fafc'), align: 'center', wordWrap: { width: 540, useAdvancedWrap: true } }).setOrigin(0.5);
      const yes = this.createButton(545, 420, 160, 42, yesLabel, () => {
        if (this.busy) return;
        // Navigation needs the button bounds before this dialog is disposed.
        yesAction();
        if (this.dialog === root && !this.busy) { root.destroy(true); this.dialog = undefined; }
      }, true, false, yesSound);
      const cancel = this.createButton(735, 420, 160, 42, this.ui('Cancel', 'キャンセル'), () => this.close(), true, false, 'back');
      root.add([shade, panel, text, yes, cancel]);
      this.dialog = root;
    });
  }

  private changePage(delta: number): void {
    this.page = Phaser.Math.Clamp(this.page + delta, 0, 9);
    this.renderPage();
  }

  private confirmCompatibility(slot: RunSaveSlot, action: () => void): void {
    if (!slot.compatibility) { action(); return; }
    const restart = slot.compatibility.restartedBattle ? this.ui('\nThe battle snapshot is incomplete; this battle will restart.', '\n戦闘中の情報が不足しているため、この戦闘は開始時からやり直します。') : '';
    this.confirm(this.ui('This save is from an older version. Some details may not work correctly. Continue?',
      '古いバージョンのセーブデータです。細部に問題が発生する可能性がありますが、よろしいですか？') + restart, action);
  }

  private runStorageAction(action: () => Promise<void>, operation: 'save' | 'delete' = 'save', exit = false): void {
    if (this.busy) return;
    this.busy = true;
    const dialog = this.dialog;
    const leave = exit ? deferButtonAction(() => this.goToTitle()) : undefined;
    const finish = () => {
      this.busy = false;
      if (dialog && this.dialog === dialog) this.close();
    };
    // Keep the confirmation visible under the paint until the scene shuts down.
    void action().then(leave ?? finish, error => {
      finish();
      reportStorageError(error, operation);
    });
  }

  private close(): void {
    if (this.busy) return;
    if (this.dialog) { this.dialog.destroy(true); this.dialog = undefined; return; }
    if (!this.scene.isPaused(this.sourceScene)) { this.scene.stop(); return; }
    navigate(this, () => {
      this.scene.stop();
      if (this.onReturn) this.scene.get(this.sourceScene).events.once('resume', this.onReturn);
      this.scene.resume(this.sourceScene);
    }, this.sourceScene);
  }

  private goToTitle(): void {
    startScreen(this, 'TitleScene', undefined, [this.sourceScene, 'BattleScene', 'RewardScene', 'DefeatEventScene']);
  }

  private createButton(x: number, y: number, width: number, height: number, label: MenuButtonLabel, action: () => void, enabled = true, danger = false, sound: 'confirm' | 'back' | false = 'confirm'): Phaser.GameObjects.Container {
    const root = this.add.container(x, y);
    const bg = new CrayonPatch(this, 0, 0, width, height, enabled ? (danger ? 0x562d34 : CRAYON_COLORS.button) : 0x353b45, 1, { surface: 'button' });
    bg.setStrokeStyle(2, danger ? 0xc36b70 : 0x91a0b2, enabled ? 0.9 : 0.45);
    const text = menuButtonLabel(this, label, width, 16, enabled ? '#f8fafc' : '#737b86');
    if (enabled) {
      bg.setInteractive({ useHandCursor: true });
      bindMenuHover(bg, () => !this.busy, danger ? CRAYON_COLORS.dangerHover : CRAYON_COLORS.hover);
      onButtonClick(bg, action, sound, () => !this.busy);
      KeyboardNavigation.for(this).register(bg);
    }
    root.add([bg, text]); return root;
  }

  private formatDate(value: string): string {
    try { return new Intl.DateTimeFormat(SETTINGS_STATE.language === 'ja' ? 'ja-JP' : 'en-US', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)); }
    catch { return value; }
  }
  private ui(en: string, ja: string): string { return SETTINGS_STATE.language === 'ja' ? ja : en; }
  private textStyle(size: number, color: string): Phaser.Types.GameObjects.Text.TextStyle { return { fontFamily: GAME_FONT, fontSize: `${size}px`, fontStyle: 'bold', color }; }
}
