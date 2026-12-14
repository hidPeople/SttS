import { openPanel, startScreen } from '../ui/navigation';
import { playSe } from '../platform/soundEffects';
import { createAudioSettings } from '../ui/audioSettings';
import { BGM } from '../platform/bgm';
import { onPrimaryClick, onButtonClick, installPointerBack } from '../ui/pointerActions';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from '../ui/layout';
import { GAME_FONT } from '../ui/fonts';
import { CrayonPatch, CRAYON_COLORS } from '../ui/crayon';
import { KeyboardNavigation } from '../ui/keyboardNavigation';
import { ConversationWindow, preloadConversationAssets } from '../ui/conversation';
import { DEFEAT_CONVERSATIONS, NOVEL_PRESENTATION } from '../data/conversations';
import { EVENT_BATTLES } from '../data/eventBattles';
import Phaser from 'phaser';
import { localizeGameText as localize } from '../models/gameText';
import { SETTINGS_STATE, text as l, toggleLanguage, type LocalizedText } from '../models/localization';
import { resetRunState, startEventBattle } from '../models/RunState';
import { snapshotRunState, restoreRunState, RUN_STATE } from '../models/RunState';
import { retryableBattleAutoSave, RUN_SAVES } from '../models/runSaves';
import { USER_SETTINGS } from '../models/userSettings';
import { saveMenuActions } from './SaveLoadScene';
import { PLAYER_DEFINITION } from '../data/player';
import type { ConversationContext } from '../models/conversationPages';

interface DefeatEventSceneData {
  bgm?: string | null;
  cause?: string;
  conversationId?: string;
  eventBattleId?: string;
  nextAction?: 'newGame';
  completion?: 'battle' | 'newGame' | 'title' | 'extra';
  pageIndex?: number;
  conversationContext?: ConversationContext;
}

type LocalizedTextBinding = { text: Phaser.GameObjects.Text; getText: () => string };

export class DefeatEventScene extends Phaser.Scene {
  private modalOverlay!: Phaser.GameObjects.Container;
  private modalBack?: () => void;
  private conversation?: ConversationWindow;
  private localizedTextBindings: LocalizedTextBinding[] = [];
  private eventBattleId?: string;
  private nextAction?: 'newGame';
  private completion?: 'battle' | 'newGame' | 'title' | 'extra';
  private initialPage = 0;
  private conversationContext?: ConversationContext;

  constructor() { super('DefeatEventScene'); }

  private conversationId = '';

  public canShowStorageFailure(): boolean { return !this.conversation?.transitioning; }

  init(data: DefeatEventSceneData = {}): void {
    this.conversationId = data.conversationId ?? DEFEAT_CONVERSATIONS[data.cause ?? 'default'] ?? DEFEAT_CONVERSATIONS.default;
    this.initialPage = data.pageIndex ?? 0;
    this.conversationContext = data.completion === 'extra' ? undefined : data.conversationContext;
  }

  preload(): void { preloadConversationAssets(this, [this.conversationId]); }

  create(data: DefeatEventSceneData = {}): void {
    this.eventBattleId = data.eventBattleId;
    this.nextAction = data.nextAction;
    this.completion = data.completion ?? (data.nextAction === 'newGame' ? 'newGame' : data.eventBattleId ? 'battle' : 'title');
    // A save made during a victory conversation may still name an older destination.
    const battle = data.eventBattleId && EVENT_BATTLES[data.eventBattleId];
    if (battle && this.completion !== 'extra' && battle.victoryConversationId === this.conversationId) {
      this.completion = battle.victory;
    }
    this.modalBack = undefined;
    installPointerBack(this, () => {
      if (!this.modalOverlay?.visible) return false;
      this.goBack(); return true;
    });
    KeyboardNavigation.for(this).configure({
      filter: () => !this.conversation?.transitioning && !this.conversation?.logActive,
      scope: () => this.modalOverlay?.visible ? this.modalOverlay : undefined,
      escape: () => this.goBack(),
    });
    this.localizedTextBindings = [];
    this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x030406);
    this.createSettingsButton();
    this.createModalOverlay();
    const id = this.conversationId;
    this.conversation = new ConversationWindow(this, id, () => this.modalOverlay.visible, undefined, (this.eventBattleId || this.nextAction) ? NOVEL_PRESENTATION : undefined, this.initialPage, this.conversationContext, data.bgm);
    const releaseSaveCapture = RUN_SAVES.setCaptureProvider(() => this.captureRunSave());
    this.events.once('shutdown', releaseSaveCapture);
    void this.conversation.finished.then(completed => {
      if (!completed || !this.sys.isActive()) return;
      this.finishConversation();
    });
  }

  private finishConversation(): void {
    const firstEnding = USER_SETTINGS.markConversationSeen(this.conversationId, this.completion === 'title');
    if (this.completion === 'battle' || this.completion === 'newGame') this.startBattle();
    else if (this.completion === 'extra') this.returnToEventList();
    else this.returnToTitle(firstEnding ? this.conversationId : undefined);
  }

  private captureRunSave() {
    const snapshot = this.conversation?.snapshot();
    return {
      bgm: BGM.state.id, floor: RUN_STATE.stage, scene: 'novel' as const, run: snapshotRunState(),
      sceneState: {
        conversationId: this.conversationId, pageIndex: snapshot?.pageIndex ?? 0,
        eventBattleId: this.eventBattleId, nextAction: this.nextAction, completion: this.completion,
        conversationContext: this.conversationContext,
      },
      preview: {
        kind: 'novel' as const, hp: RUN_STATE.playerHp, maxHp: PLAYER_DEFINITION.maxHp,
        ep: RUN_STATE.playerEp, maxEp: PLAYER_DEFINITION.maxEp,
      },
    };
  }

  private createSettingsButton(): void {
    const button = this.add.container(1220, 28);
    button.setDepth(6000);
    const bg = new CrayonPatch(this, 0, 0, 100, 36, CRAYON_COLORS.button, 1, { surface: 'button' });
    bg.setStrokeStyle(2, 0x7d8ba0, 0.85);
    const label = this.add.text(0, 0, this.uiText('Settings', '設定'), this.centerStyle(16));
    label.setOrigin(0.5);
    this.bindLocalizedText(label, () => this.uiText('Settings', '設定'));
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setHoverColor(CRAYON_COLORS.hover));
    bg.on('pointerout', () => bg.setHoverColor());
    onButtonClick(bg, () => this.showSettingsMenu(), 'menu');
    KeyboardNavigation.for(this).register(bg, { group: 'settings' });
    button.add([bg, label]);
  }

  private createModalOverlay(): void {
    this.modalOverlay = this.add.container(0, 0);
    this.modalOverlay.setDepth(7000);
    this.modalOverlay.setVisible(false);
  }

  private showSettingsMenu(): void {
    this.modalBack = () => this.hideModal();
    if (this.conversation?.transitioning) return;
    this.modalOverlay.removeAll(true);
    const shade = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.55);
    shade.setInteractive();
    onPrimaryClick(shade, () => { playSe('back'); this.hideModal(); });
    const panel = this.add.rectangle(640, 360, 500, 610, 0x242a33, 0.98);
    panel.setStrokeStyle(3, 0x758195, 0.9);
    panel.setInteractive();
    onPrimaryClick(panel, (pointer: Phaser.Input.Pointer) => pointer.event?.stopPropagation());
    const title = this.add.text(640, 86, this.uiText('Settings', '設定'), this.centerStyle(30));
    title.setOrigin(0.5);
    const language = this.createButton(640, 148, 360, 42, () => this.languageButtonText(), () => {
      toggleLanguage();
      this.refreshLocalizedText();
      this.showSettingsMenu();
    });
    const isGalleryReplay = this.completion === 'extra';
    const saves = saveMenuActions(this, () => this.hideModal(), () => this.showSettingsMenu());
    const save = this.createButton(640, 198, 360, 42, () => this.uiText('Save', 'セーブ'), saves.save, !isGalleryReplay);
    const saveQuit = this.createButton(640, 248, 360, 42, () => this.uiText('Save and Quit', 'セーブして終了'), saves.saveQuit, !isGalleryReplay);
    const load = this.createButton(640, 298, 360, 42, () => this.uiText('Load', 'ロード'), saves.load, !isGalleryReplay);
    const returnButton = isGalleryReplay
      ? this.createButton(640, 348, 360, 42, () => this.uiText('Back to Event List', 'イベント一覧に戻る'), () => this.returnToEventList())
      : this.createButton(640, 348, 360, 42, () => this.uiText('Retry Previous Battle', '直前の戦闘に再挑戦'), () => {
          this.showConfirmDialog(l('Retry the previous battle?', '直前の戦闘に再挑戦します。よろしいですか？'), () => this.retryBattle());
        }, this.canRetryAutoSave());
    const help = this.createButton(640, 398, 360, 42, () => this.uiText('Help', 'ヘルプ'), () => this.showHelpPage());
    const titleButton = this.createButton(640, 448, 360, 42, () => this.uiText('Return to Title', 'タイトルに戻る'), () => {
      this.showConfirmDialog(l('Return to title?', 'タイトルに戻ります。よろしいですか？'), () => this.returnToTitle());
    });
    const audio = this.createButton(640, 498, 360, 42, () => this.uiText('Audio', '音量設定'), () => openPanel(this, () => {
      this.modalOverlay.removeAll(true);
      this.modalBack = () => this.showSettingsMenu();
      this.modalOverlay.add(createAudioSettings(this, () => this.showSettingsMenu()));
    }));
    const close = this.createButton(640, 560, 180, 38, () => this.uiText('Close', '閉じる'), () => this.hideModal(), true, 'back');
    this.modalOverlay.add([shade, panel, title, language, save, saveQuit, load, returnButton, help, titleButton, audio, close]);
    this.modalOverlay.setVisible(true);
  }

  private showHelpPage(): void {
    openPanel(this, () => {
      this.modalBack = () => this.showSettingsMenu();
      this.modalOverlay.removeAll(true);
      const shade = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.58);
      shade.setInteractive();
      onPrimaryClick(shade, () => { playSe('back'); this.showSettingsMenu(); });
      const panel = this.add.rectangle(640, 360, 820, 520, 0x242a33, 0.98);
      panel.setStrokeStyle(3, 0x758195, 0.9);
      panel.setInteractive();
      onPrimaryClick(panel, (pointer: Phaser.Input.Pointer) => pointer.event?.stopPropagation());
      const title = this.add.text(640, 135, this.uiText('Help', 'ヘルプ'), this.centerStyle(32));
      title.setOrigin(0.5);
      const text = this.add.text(275, 180, SETTINGS_STATE.language === 'ja'
        ? [
            '会話の操作方法',
            '左クリック・ホイール下・進むボタン・Z・Enterで次へ。',
            'Ctrlを押している間はスキップします。',
            'ホイール上・戻るボタン・Lでログ。右上の×で閉じます。',
            '右クリック・Space・Xで窓を隠す／戻す（ログ中はログを閉じる）。',
            this.completion === 'extra' ? '「イベント一覧に戻る」で再生を終了します。' : '直前の戦闘に再挑戦すると、同じ戦闘をもう一度開始します。',
          ]
        : [
            'Conversation controls',
            'Advance: left click, wheel down, forward mouse button, Z or Enter.',
            'Hold Ctrl to skip.',
            'Log: wheel up, back mouse button or L. Close with the top-right X.',
            'Hide/restore window (or close log): right click, Space or X.',
            this.completion === 'extra' ? 'Back to Event List ends the replay.' : 'Retry Previous Battle starts the same battle again.',
          ], {
        fontFamily: GAME_FONT,
        fontSize: '18px',
        color: '#e5edf7',
        wordWrap: { width: 730, useAdvancedWrap: true },
        lineSpacing: 8,
      });
      const back = this.createButton(640, 590, 220, 42, () => this.uiText('Back', '戻る'), () => this.showSettingsMenu(), true, 'back');
      this.modalOverlay.add([shade, panel, title, text, back]);
      this.modalOverlay.setVisible(true);
    });
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    height: number,
    labelText: string | (() => string),
    onClick: () => void,
    enabled = true,
    sound: 'confirm' | 'back' = 'confirm',
  ): Phaser.GameObjects.Container {
    const button = this.add.container(x, y);
    const bg = new CrayonPatch(this, 0, 0, width, height, CRAYON_COLORS.button, 1, { surface: 'button' });
    bg.setStrokeStyle(2, 0x9ba8ba, enabled ? 0.9 : 0.4);
    const getLabelText = typeof labelText === 'function' ? labelText : () => labelText;
    const label = this.add.text(0, 0, getLabelText(), this.centerStyle(17));
    label.setOrigin(0.5);
    if (typeof labelText === 'function') {
      this.bindLocalizedText(label, getLabelText);
    }
    if (enabled) {
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setHoverColor(CRAYON_COLORS.hover));
      bg.on('pointerout', () => bg.setHoverColor());
      onButtonClick(bg, (pointer: Phaser.Input.Pointer) => {
        pointer.event?.stopPropagation();
        onClick();
      }, sound, () => enabled);
      KeyboardNavigation.for(this).register(bg);
    } else {
      bg.setFillStyle(0x454b55);
      label.setColor('#7a828d');
      button.setAlpha(0.72);
    }
    button.add([bg, label]);
    return button;
  }

  private showConfirmDialog(message: LocalizedText, onConfirm: () => void): void {
    openPanel(this, () => {
      this.modalBack = () => this.showSettingsMenu();
      this.modalOverlay.removeAll(true);
      const shade = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.58);
      shade.setInteractive();
      const panel = this.add.rectangle(640, 360, 560, 240, 0x242a33, 0.98);
      panel.setStrokeStyle(3, 0x758195, 0.9);
      panel.setInteractive();
      onPrimaryClick(panel, (pointer: Phaser.Input.Pointer) => pointer.event?.stopPropagation());
      const title = this.add.text(640, 285, this.uiText('Confirm', '確認'), this.centerStyle(28));
      title.setOrigin(0.5);
      const body = this.add.text(640, 350, localize(message), {
        fontFamily: GAME_FONT,
        fontSize: '20px',
        color: '#e5edf7',
        align: 'center',
        wordWrap: { width: 480, useAdvancedWrap: true },
      });
      body.setOrigin(0.5);
      const yes = this.createButton(545, 430, 150, 42, () => this.uiText('Yes', 'はい'), onConfirm);
      const no = this.createButton(735, 430, 150, 42, () => this.uiText('No', 'いいえ'), () => this.showSettingsMenu(), true, 'back');
      this.modalOverlay.add([shade, panel, title, body, yes, no]);
      this.modalOverlay.setVisible(true);
    });
  }

  private goBack(): void {
    if (this.conversation?.transitioning) return;
    playSe(this.modalOverlay?.visible ? 'back' : 'menu');
    if (this.modalOverlay?.visible) (this.modalBack ?? (() => this.hideModal()))();
    else this.showSettingsMenu();
  }

  private hideModal(): void {
    this.modalBack = undefined;
    this.modalOverlay.removeAll(true);
    this.modalOverlay.setVisible(false);
  }

  private returnToEventList(): void {
    startScreen(this, 'ExtraScene', { tab: 'events', conversationId: this.conversationId });
  }

  private returnToTitle(newEndingId?: string): void {
    resetRunState();
    startScreen(this, 'TitleScene', { newEndingId });
  }

  private startBattle(): void {
    if (this.completion === 'newGame' || this.nextAction === 'newGame') resetRunState();
    else if (this.eventBattleId) startEventBattle(this.eventBattleId);
    startScreen(this, 'BattleScene', { freshRun: false });
  }

  private retryBattle(): void {
    const autoSave = retryableBattleAutoSave(RUN_STATE, 'afterBattle');
    if (!autoSave) return;
    restoreRunState(autoSave.run);
    startScreen(this, 'BattleScene', { resumeState: autoSave.sceneState, bgm: autoSave.bgm });
  }

  private canRetryAutoSave(): boolean {
    return Boolean(retryableBattleAutoSave(RUN_STATE, 'afterBattle'));
  }

  private centerStyle(fontSize: number): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: GAME_FONT,
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color: '#f8fafc',
      align: 'center',
    };
  }

  private uiText(en: string, ja: string): string {
    return SETTINGS_STATE.language === 'ja' ? ja : en;
  }

  private languageButtonText(): string {
    return SETTINGS_STATE.language === 'ja' ? 'Language / 表示言語: 日本語' : 'Language / 表示言語: English';
  }

  private bindLocalizedText(text: Phaser.GameObjects.Text, getText: () => string): void {
    this.localizedTextBindings.push({ text, getText });
  }

  private refreshLocalizedText(): void {
    this.localizedTextBindings = this.localizedTextBindings.filter(({ text }) => text.active && text.scene);
    this.localizedTextBindings.forEach(({ text, getText }) => text.setText(getText()));
    this.conversation?.refresh();
  }
}
