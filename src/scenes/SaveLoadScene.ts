import { MEMORY_FRAME, addMemoryFrame } from '../ui/memoryFrame';
import { backgroundSetting, fitBackground } from '../ui/backgroundFrame';
import { logical } from '../models/renderResolution';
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
import { CrayonPatch as AnimatedPatch, CachedCrayonPatch as CrayonPatch, CRAYON_COLORS } from '../ui/crayon';
import { onBackdropClick, onButtonClick, installPointerBack, emitPrimaryClick } from '../ui/pointerActions';
import { KeyboardNavigation } from '../ui/keyboardNavigation';
import { localize, SETTINGS_STATE } from '../models/localization';
import { PLAYER_DEFINITION } from '../data/player';
import { eventThumbnail } from '../models/gallery';
import { galleryThumbnailAsset } from '../models/galleryThumbnailAssets';
import { CONVERSATION_EVENTS } from '../data/conversations';
import { inheritDefeat } from '../models/defeat';
import { populateInheritance } from '../ui/inheritance';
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

// Prefer the current gallery cover for defeat saves, including existing slots.
function defeatCover(id?: string) {
  const file = id && eventThumbnail(id);
  const source = file && galleryThumbnailAsset(file)?.source;
  if (file && source) return { file, source, scope: 'conversation:' + id };
}
function slotCover(slot?: RunSaveSlot) {
  if (slot?.scene === 'defeat') return defeatCover((slot.sceneState as { conversationId?: string })?.conversationId);
}
function launchSaveLoad(scene: Phaser.Scene, data: Omit<SaveLoadSceneData, 'sourceScene'>): void {
  const launch = (previewPending?: Promise<string | undefined>) => {
    if (!scene.sys.isActive()) return;
    scene.scene.launch('SaveLoadScene', { ...data, sourceScene: scene.scene.key, previewPending });
    scene.scene.pause();
  };
  if (data.mode !== 'save') { launch(); return; }
  if (data.defeatId) {
    const cover = defeatCover(data.defeatId);
    if (cover) { launch(eventSavePreview(cover.source, backgroundSetting(cover.file, cover.scope)).catch(() => undefined)); return; }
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
  private backButton!: AnimatedPatch;
  private backLabel!: Phaser.GameObjects.Text;
  private savedForExit = false;
  private defeatList = false;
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
    this.savedForExit = false;
    this.defeatList = this.defeatSave || this.mode === 'body';
    this.page = this.defeatList ? RUN_SAVES.defeatLastPage : RUN_SAVES.lastPage;
    this.dialog = undefined; this.busy = false;
    this.clearPreviewTextures();
    this.failedPreviewKeys.clear();
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onPreviewLoadError);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onPreviewLoadError));
  }

  preload(): void {
    if (!this.textures.exists(MEMORY_FRAME.textureKey)) this.load.image(MEMORY_FRAME.textureKey, MEMORY_FRAME.source);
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
    const backRoot = this.add.container(109, 38);
    this.backButton = new AnimatedPatch(this, 0, 0, 182, 38, CRAYON_COLORS.button, 1, { surface: 'button' });
    this.backLabel = this.add.text(0, 0, this.ui('Back', '戻る'), this.textStyle(16, '#f8fafc')).setOrigin(0.5);
    backRoot.add([this.backButton, this.backLabel]);
    this.backButton.setInteractive({ useHandCursor: true });
    bindMenuHover(this.backButton, () => !this.busy && !this.dialog);
    onButtonClick(this.backButton, () => this.close(), 'back', () => !this.busy && !this.dialog);
    KeyboardNavigation.for(this).register(this.backButton);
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
    const pageStart = this.page * RUN_SAVE_PAGE_SIZE + (this.defeatList ? 1 : 0);
    for (let local = 0; local < RUN_SAVE_PAGE_SIZE; local += 1) {
      const slotIndex = pageStart + local;
      const x = 140 + (local % 5) * 250;
      const y = 218 + Math.floor(local / 5) * 270;
      this.content.add(this.createSlot(slotIndex, x, y));
    }
    this.content.add(this.createButton(480, 680, 100, 36, { arrow: 'left' }, () => this.changePage(-1), this.page > 0));
    this.content.add(this.add.text(640, 680, `${this.page + 1} / 10`, this.textStyle(18, '#dbe5f2')).setOrigin(0.5));
    this.content.add(this.createButton(800, 680, 100, 36, { arrow: 'right' }, () => this.changePage(1), this.page < 9));
    this.content.add(this.createButton(1145, 649, 230, 30, this.ui('Delete Unlocked Saves', '未ロックのデータを全削除'), () => this.confirmDeleteAllSaves(), true, true));
    this.content.add(this.createButton(1145, 686, 230, 30, this.ui('Delete All User Data', 'ユーザーデータの全削除'), () => this.confirmDeleteAll(), !RUN_SAVES.hasLocks(), true));
    if (RUN_SAVES.hasLocks()) this.content.add(this.add.text(1014, 686,
      this.ui('Unlock all slots first', '全枠のロック解除が必要です'), this.textStyle(12, '#e6c887')).setOrigin(1, 0.5));
    // Paint the page shell before starting any thumbnail decoding.
    this.events.once(Phaser.Scenes.Events.RENDER, () => this.queuePagePreviewImages());
  }

  private canChoose(slotIndex: number, slot?: RunSaveSlot): boolean {
    if (this.mode === 'save') return slotIndex !== 0 && !slot?.locked;
    return Boolean(slot);
  }

  private createSlot(slotIndex: number, x: number, y: number): Phaser.GameObjects.Container {
    const slot = RUN_SAVES.get(slotIndex, this.defeatList);
    const root = this.add.container(x, y);
    const isAuto = slotIndex === 0;
    const selectable = this.canChoose(slotIndex, slot);
    const bg = new CrayonPatch(this, 0, 0, 230, 242, isAuto ? 0x173b2d : slot ? 0x26303e : 0x1b2029, this.mode === 'save' && isAuto ? 0.62 : 1, { menuPaper: true });
    bg.setStrokeStyle(2, isAuto ? 0x63c98e : slot ? 0x7d93ad : 0x4b5665, 0.9);
    const number = this.add.text(slot && !isAuto ? -75 : -104, -111, isAuto ? '0  AUTO SAVE' : `${slotIndex}`, this.textStyle(14, isAuto ? '#79e4a7' : '#91a4bd'));
    root.add([bg, number]);
    if (slot) {
      const preview = this.add.container(0, 0);
      bg.setData('selectionPreview', preview);
      root.add(preview); this.previewViews.set(slotIndex, preview);
      this.addSlotPreview(preview, slot);
    }
    else root.add(this.add.text(0, 0, this.ui('Empty', '空き'), this.textStyle(18, '#667180')).setOrigin(0.5));
    if (slot || selectable) bg.setInteractive({ useHandCursor: selectable });
    if (selectable) {
      bindMenuHover(bg, () => !this.busy && !this.dialog);
      onButtonClick(bg, () => this.choose(slotIndex, slot), this.mode === 'save' && !slot ? false : 'confirm', () => !this.busy && !this.dialog);
      KeyboardNavigation.for(this).register(bg);
    }
    if (slot) {
      const remove = slot.locked ? undefined : this.createButton(100, -105, 28, 26, '×', () => this.confirmDelete(slot), true, true);
      if (remove) root.add(remove);
      if (!isAuto) this.addSlotLock(root, bg, slot, remove?.getAt(0));
    }
    return root;
  }

  private addSlotLock(root: Phaser.GameObjects.Container, bg: CrayonPatch, slot: RunSaveSlot, remove?: Phaser.GameObjects.GameObject): void {
    const locked = Boolean(slot.locked);
    const button = this.add.zone(-94, -105, 30, 28).setInteractive({ useHandCursor: true });
    const icon = this.add.graphics({ x: button.x, y: button.y });
    const draw = (hover: boolean) => {
      const color = hover ? 0xffffff : locked ? 0xffd084 : 0xd0dfef;
      icon.clear().fillStyle(hover ? 0x475a74 : 0x151c27, 0.96).fillRoundedRect(-13, -12, 26, 24, 6);
      icon.lineStyle(2, color).strokeRoundedRect(-7, -1, 14, 10, 2);
      icon.beginPath().moveTo(-4.5, -1).lineTo(-4.5, -5);
      icon.arc(0, -5, 4.5, Math.PI, Math.PI * 2).lineTo(4.5, locked ? -1 : -4).strokePath();
      icon.fillStyle(color).fillCircle(0, 3, 1.5).fillRect(-0.8, 3, 1.6, 3);
    };
    // A rebuild under a stationary pointer doesn't necessarily emit pointerover.
    const selectable = this.canChoose(slot.slot, slot);
    const sync = () => {
      const pointer = this.input.activePointer;
      const dx = logical(pointer.x) - root.x, dy = logical(pointer.y) - root.y;
      const overSlot = !this.dialog && Math.abs(dx) <= bg.displayWidth / 2 && Math.abs(dy) <= bg.displayHeight / 2;
      const overLock = overSlot && Math.abs(dx - button.x) <= button.width / 2 && Math.abs(dy - button.y) <= button.height / 2;
      draw(overLock);
      icon.setVisible(locked || overSlot);
      if (selectable) bg.setHoverColor(overSlot ? CRAYON_COLORS.hover : undefined);
      return overSlot;
    };
    // If the pointer exits before Phaser tracks the new objects there is no pointerout either.
    if (sync()) {
      this.input.once('pointermove', sync);
      root.once('destroy', () => this.input.off('pointermove', sync));
    }
    for (const target of [button, remove]) {
      target?.on('pointerover', sync);
      target?.on('pointerout', sync);
    }
    bg.on('pointerover', () => icon.setVisible(true));
    bg.on('pointerout', sync);
    onButtonClick(button, () => this.runStorageAction(async () => {
      await RUN_SAVES.toggleLock(slot.slot, this.defeatList);
      this.renderPage();
    }), 'confirm', () => !this.busy && !this.dialog);
    root.add([button, icon]);
  }

  private addSlotPreview(root: Phaser.GameObjects.Container, slot: RunSaveSlot): void {
    const x = 0, y = -39, width = 210, height = 118;
    const snapshotKey = this.previewTextureKey(slot.slot);
    if (this.textures.exists(snapshotKey)) {
      const image = this.add.image(x, y, snapshotKey);
      const cover = slotCover(slot);
      root.add(cover ? fitBackground(image, cover.file, cover.scope, width, height) : image.setDisplaySize(width, height));
    } else {
      root.add(this.add.rectangle(x, y, width, height, slot.scene === 'battle' ? 0x182332 : 0x10151c, 1));
    }
    addMemoryFrame(root, MEMORY_FRAME.textureKey, x, y, width, this.defeatList);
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
    if (slot.scene === 'map' && slot.run.map) root.add(this.add.text(-104,93,
      (slot.run.map.key==='main'?this.ui('Map','マップ'):this.ui('Side path','脇道'))+'  '+(slot.run.map.path.length-1)+' / '+slot.run.map.graphs[slot.run.map.key].depth,
      this.textStyle(11,'#ffd6a9')));
    if (slot.preview.turn !== undefined) root.add(this.add.text(-104, 93, `${this.ui('Turn', 'ターン')} ${slot.preview.turn}`, this.textStyle(11, '#dbe5f2')));
  }

  private previewTextureKey(slot: number): string {
    const save = RUN_SAVES.get(slot, this.defeatList);
    const image = slotCover(save)?.source ?? save?.preview.image;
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
    const start = this.page * RUN_SAVE_PAGE_SIZE + (this.defeatList ? 1 : 0);
    let queued = false;
    for (let slot = start; slot < start + RUN_SAVE_PAGE_SIZE; slot += 1) {
      const save = RUN_SAVES.get(slot, this.defeatList);
      const key = this.previewTextureKey(slot);
      const image = slotCover(save)?.source ?? save?.preview.image;
      if (!image || this.textures.exists(key) || this.failedPreviewKeys.has(key)) continue;
      this.ownedPreviewKeys.add(key);
      this.load.image(key, image);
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
        const slot = RUN_SAVES.get(index, this.defeatList);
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
      const captured = RUN_SAVES.capture(this.defeatSave);
      if (!captured || (captured.scene === 'defeat') !== this.defeatSave) return;
      captured.preview.image = this.previewImage;
      const pending = this.previewPending;
      const perform = () => { this.runStorageAction(async () => {
        if (pending) captured.preview.image = await pending;
        await RUN_SAVES.save(slotIndex, captured);
        playSe('save');
        this.renderPage();
        if (this.exitAfterSave && !this.savedForExit) {
          this.savedForExit = true;
          this.backButton.regenerate(182, 38, 0x803659);
          this.backLabel.setText(this.ui('Return to Title', 'タイトルに戻る'));
        }
      }); };
      if (slot) this.confirm(this.ui('Overwrite this save?', '上書きしてよろしいですか？'), perform, undefined, false);
      else perform();
      return;
    }
    if (!slot) return;
    if (this.mode === 'body') {
      if (slot.scene === 'defeat') this.confirmCompatibility(slot, () => this.showInheritance(slot));
      return;
    }
    if (slot.scene === 'defeat') return;
    this.confirm(this.ui('Load this save?', 'ロードしてよろしいですか？'), () => this.confirmCompatibility(slot, () => this.loadSlot(slot)));
  }

  private showInheritance(slot: RunSaveSlot): void {
    openPanel(this, () => {
      this.dialog?.destroy(true);
      const root = this.add.container(0, 0).setDepth(5000);
      this.dialog = root;
      const { cards, relics } = populateInheritance(this, root, slot.run, this.previewTextureKey(slot.slot), slotCover(slot));
      root.add([
        this.createButton(150, 668, 218, 44, this.ui('Back', '戻る'), () => this.close(), true, false, 'back'),
        this.createButton(1100, 668, 280, 44, this.ui('Start New Game', '引き継いで開始'), () => {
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
    RUN_SAVES.battleOrigin = slot.battleOrigin;
    if (slot.slot === 0 && slot.scene === 'battle' && !slot.run.eventBattleId && !slot.compatibility?.restartedBattle)
      RUN_SAVES.enableRetry(slot, RUN_SAVES.retryGeneration);
    restoreRunState(slot.run);
    this.startDestination(slot.scene, slot.sceneState, slot.bgm);
  }

  private startDestination(scene: Exclude<RunSaveSlot['scene'], 'defeat'>, state?: unknown, bgm?: string | null): void {
    const stop = [this.sourceScene, 'MapScene', 'BattleScene', 'RewardScene', 'DefeatEventScene'];
    if (scene === 'novel') startScreen(this, 'DefeatEventScene', { ...(state as object ?? {}), resume: true, bgm }, stop);
    else if (this.mode === 'body' || scene === 'map') startScreen(this, 'MapScene', this.mode === 'body' ? { inheritance:true } : { bgm, loaded:true }, stop);
    else startScreen(this, scene === 'reward' ? 'RewardScene' : 'BattleScene', { resumeState: state, bgm }, stop);
  }

  private confirmDelete(slot: RunSaveSlot): void {
    this.confirm(this.ui('Delete this save?', 'このセーブデータを削除しますか？'), () => {
      this.runStorageAction(async () => { await RUN_SAVES.delete(slot.slot, this.defeatList); this.renderPage(); }, 'delete');
    }, this.ui('Delete', '削除'));
  }

  private confirmDeleteAllSaves(): void {
    this.confirm(this.ui(
      this.defeatList ? 'Delete all unlocked defeat saves?' : 'Delete all unlocked regular saves, including autosave?',
      this.defeatList ? 'ロックしていない敗北データをすべて削除しますか？' : 'オートセーブを含む未ロックの通常セーブをすべて削除しますか？',
    ), () => this.confirm(this.ui(
      'Delete these unlocked saves. Are you sure?',
      '削除します。本当によろしいですか？',
    ), () => {
      this.runStorageAction(async () => { await RUN_SAVES.deleteUnlocked(this.defeatList); this.clearPreviewTextures(); this.page = 0; this.renderPage(); }, 'delete');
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
    if (this.savedForExit) {
      RUN_SAVES.invalidateRetry();
      resetRunState();
      this.goToTitle();
      return;
    }
    if (!this.scene.isPaused(this.sourceScene)) { this.scene.stop(); return; }
    navigate(this, () => {
      this.scene.stop();
      if (this.onReturn) this.scene.get(this.sourceScene).events.once('resume', this.onReturn);
      this.scene.resume(this.sourceScene);
    }, this.sourceScene);
  }

  private goToTitle(): void {
    startScreen(this, 'TitleScene', undefined, [this.sourceScene, 'MapScene', 'BattleScene', 'RewardScene', 'DefeatEventScene']);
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
