import { mainBoss } from '../map/run';
import { retryWithRewind } from '../ui/turnRewind';
import { createSmog, preloadSmog } from '../ui/smog';
import { closeMenuPage, openMenuPage } from '../ui/menuPage';
import { openMenuConfirmation } from '../ui/menuConfirmation';
import { startScreen } from '../ui/navigation';
import { playSe } from '../platform/soundEffects';
import { openAudioSettings } from '../ui/audioSettings';
import { BGM } from '../platform/bgm';
import { onPrimaryClick, onButtonClick, installPointerBack, emitPrimaryClick } from '../ui/pointerActions';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from '../ui/layout';
import { GAME_FONT } from '../ui/fonts';
import { CachedCrayonPatch, CrayonPatch, CRAYON_COLORS } from '../ui/crayon';
import { KeyboardNavigation } from '../ui/keyboardNavigation';
import { StatusLabels } from '../ui/statusLabels';
import { ConversationWindow, preloadConversationAssets } from '../ui/conversation';
import { type DefeatStatusApplication, CONVERSATIONS, CONVERSATION_EVENTS, DEFEAT_CONVERSATIONS, NOVEL_PRESENTATION } from '../data/conversations';
import { EVENT_BATTLES } from '../data/eventBattles';
import Phaser from 'phaser';
import { SETTINGS_STATE, text as l, toggleLanguage, type LocalizedText } from '../models/localization';
import { resetRunState, startEventBattle } from '../models/RunState';
import { snapshotRunState, restoreRunState, RUN_STATE } from '../models/RunState';
import { retryableBattleAutoSave, RUN_SAVES } from '../models/runSaves';
import { USER_SETTINGS } from '../models/userSettings';
import { applyDefeatStatuses, continueAfterDefeat, isNormalDefeat } from '../models/defeat';
import { openSaveLoad, saveMenuActions } from './SaveLoadScene';
import { PLAYER_DEFINITION } from '../data/player';
import type { ConversationContext } from '../models/conversationPages';

interface DefeatEventSceneData {
  bgm?: string | null;
  cause?: string;
  conversationId?: string;
  eventBattleId?: string;
  nextAction?: 'newGame';
  completion?: 'map' | 'battle' | 'newGame' | 'title' | 'extra';
  pageIndex?: number;
  defeatChoices?: boolean;
  conversationContext?: ConversationContext;
}

type LocalizedTextBinding = { text: Phaser.GameObjects.Text; getText: () => string };

export class DefeatEventScene extends Phaser.Scene {
  private modalOverlay!: Phaser.GameObjects.Container;
  private modalBack?: () => void;
  private settingsButtonBg!: CrayonPatch;
  private conversation?: ConversationWindow;
  private localizedTextBindings: LocalizedTextBinding[] = [];
  private eventBattleId?: string;
  private nextAction?: 'newGame';
  private completion?: 'map' | 'battle' | 'newGame' | 'title' | 'extra';
  private initialPage = 0;
  private conversationContext?: ConversationContext;

  constructor() { super('DefeatEventScene'); }

  private conversationId = '';
  private normalDefeat = false;
  private choosingAction = false;
  private choices?: Phaser.GameObjects.Container;

  public canShowStorageFailure(): boolean { return !this.conversation?.transitioning; }

  init(data: DefeatEventSceneData = {}): void {
    this.conversationId = data.conversationId ?? DEFEAT_CONVERSATIONS[data.cause ?? 'default'] ?? DEFEAT_CONVERSATIONS.default;
    this.choosingAction = false;
    this.choices = undefined;
    this.conversation = undefined;
    this.initialPage = data.pageIndex ?? 0;
    this.conversationContext = data.completion === 'extra' ? undefined : data.conversationContext;
  }

  preload(): void {
    preloadConversationAssets(this, [this.conversationId]);
    if (isNormalDefeat(this.conversationId) && !CONVERSATIONS[this.conversationId]?.some(page => page.smog)) preloadSmog(this);
  }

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
      if (!this.modalOverlay?.visible && !this.choices) return false;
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
    this.normalDefeat = this.completion === 'title' && !this.eventBattleId && isNormalDefeat(id);
    const releaseSaveCapture = RUN_SAVES.setCaptureProvider(defeat => this.captureRunSave(defeat));
    this.events.once('shutdown', releaseSaveCapture);
    if (this.normalDefeat && data.defeatChoices) {
      // This ordinary save already includes all consequences. Do not replay the final page or apply them again.
      this.choosingAction = true;
      if (data.bgm !== undefined) void BGM.play(data.bgm, true);
      ConversationWindow.restoreBackdrop(this, id, this.conversationContext);
      this.showDefeatChoices();
      return;
    }
    this.conversation = new ConversationWindow(this, id, () => this.modalOverlay.visible, undefined, (this.eventBattleId || this.nextAction) ? NOVEL_PRESENTATION : undefined, this.initialPage, this.conversationContext, data.bgm, this.normalDefeat);
    this.conversation.onWindowVisibility = visible => this.settingsButtonBg.parentContainer?.setVisible(visible);
    void this.conversation.finished.then(completed => {
      if (!completed || !this.sys.isActive()) return;
      this.finishConversation();
    });
  }

  private finishConversation(): void {
    if (this.choosingAction) return;
    const firstEnding = USER_SETTINGS.markConversationSeen(this.conversationId, this.completion === 'title');
    if (this.normalDefeat) {
      this.choosingAction = true;
      const event = CONVERSATION_EVENTS[this.conversationId];
      if (event?.defeatStatuses?.length) {
        this.showDefeatEffects(event.defeatFlavor, event.defeatStatuses);
      } else this.showDefeatChoices();
    } else if (this.completion === 'battle' || this.completion === 'newGame') this.startBattle();
    else if (this.completion === 'map') startScreen(this, 'MapScene', {});
    else if (this.completion === 'extra') this.returnToEventList();
    else this.returnToTitle(firstEnding ? this.conversationId : undefined);
  }

  private showDefeatEffects(flavor: LocalizedText | undefined, statuses: readonly DefeatStatusApplication[]): void {
    this.settingsButtonBg.parentContainer.setVisible(false);
    const apply = (done: () => void) => {
      const labels = new StatusLabels<void>(this, () => ({ x: SCREEN_CENTER_X, y: SCREEN_CENTER_Y }),
        { size: 1.5, depth: 5600, onIdle: done });
      const applied = applyDefeatStatuses(statuses);
      let showing = false;
      for (const id of applied) if (labels.add(undefined, id)) showing = true;
      if (!showing) done();
    };
    if (!flavor) {
      apply(() => this.showDefeatChoices());
      return;
    }
    // Keep the last illustration. Block page advance through the final application sound and label.
    let playing = true;
    this.conversation = new ConversationWindow(this, this.conversationId, () => playing || this.modalOverlay.visible,
      undefined, undefined, 0, undefined, undefined, false, {
        text: flavor, opened: () => apply(() => { playing = false; }),
      });
    void this.conversation.finished.then(completed => {
      if (completed && this.sys.isActive()) this.showDefeatChoices();
    });
  }

  private showDefeatChoices(): void {
    this.conversation = undefined;
    this.settingsButtonBg.parentContainer.setVisible(true);
    // Keep choices and smoke alive under settings and the save browser.
    const choices = this.choices = this.add.container(0, 0).setDepth(5800);
    const shade = this.add.rectangle(640, 360, 1280, 720, 0x030406, 0.52).setInteractive();
    const panel = new CachedCrayonPatch(this, 640, 360, 760, 460, 0x242a33, 0.98, { menuPaper: true });
    choices.add([shade, panel]);
    createSmog(this, choices, true, undefined, true);
    const caption = (y: number, en: string, ja: string, size = 16) => {
      const label = this.add.text(640, y, this.uiText(en, ja), { ...this.centerStyle(size), lineSpacing: 5,
        color: size > 20 ? '#f8fafc' : '#c4cfe1' }).setOrigin(0.5);
      this.bindLocalizedText(label, () => this.uiText(en, ja));
      return label;
    };
    const save = this.createButton(640, 239, 420, 46, () => this.uiText("I'll Come Back for You", 'また今度助けに来る'), () => {
      openSaveLoad(this, { mode: 'save', exitAfterSave: true, defeatId: this.conversationId });
    });
    const retry = this.createButton(640, 399, 420, 46, () => this.uiText('Retry Previous Battle', '直前の戦闘をやりなおす'),
      () => this.retryBattle(), this.canRetryAutoSave());
    const side = RUN_STATE.map && RUN_STATE.map.key !== 'main';
    const boss = mainBoss(RUN_STATE.map);
    const accept = this.createButton(640, 473, 420, 46, () => side ? this.uiText('Wake up at the side path entrance','脇道の入口で目を覚ます') : this.uiText('Help Her Escape and Continue', '脱出させて続ける'), () => {
      if (boss) return;
      continueAfterDefeat();
      startScreen(this, 'MapScene', { result: 'defeat' });
    }, !boss);
    choices.add([caption(174, 'What will you do?', 'どうする？', 28), save,
      caption(316, 'End this run with a special defeat save.\nIn a new game, carry over your physical condition to choose\nup to 2 cards and 2 relics to keep.',
        '特殊な敗北データをセーブして終わります。\nニューゲーム開始時、身体の状態を引き継ぐ代わりに、カードを2枚、レリックを2つまで選んで持ち越せます。', 14),
      retry, accept, boss ? caption(533, 'You cannot escape the boss.', 'ボス戦からは脱出できません。') : caption(533, 'Continue this run with your current physical conditions.',
        '身体の状態異常を残したまま、このランを継続します。')]);
  }

  private captureRunSave(defeat = false) {
    if (this.choosingAction && defeat) return {
      floor: RUN_STATE.stage, scene: 'defeat' as const, run: snapshotRunState(),
      sceneState: { conversationId: this.conversationId },
      preview: { kind: 'defeat' as const, hp: RUN_STATE.playerHp, ep: RUN_STATE.playerEp },
    };
    const snapshot = this.conversation?.snapshot();
    return {
      bgm: BGM.state.id, floor: RUN_STATE.stage, scene: 'novel' as const, run: snapshotRunState(),
      sceneState: {
        conversationId: this.conversationId, pageIndex: snapshot?.pageIndex ?? 0,
        ...(this.choices ? { defeatChoices: true } : {}),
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
    this.settingsButtonBg = bg;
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
      : this.createButton(640, 348, 360, 42, () => this.uiText('Retry Previous Battle', '直前の戦闘をやりなおす'), () => {
          this.showConfirmDialog(l('Retry the previous battle?', '直前の戦闘をやりなおします。よろしいですか？'), () => this.retryBattle());
        }, this.canRetryAutoSave());
    const help = this.createButton(640, 398, 360, 42, () => this.uiText('Help', 'ヘルプ'), () => this.showHelpPage());
    const titleButton = this.createButton(640, 448, 360, 42, () => this.uiText('Return to Title', 'タイトルに戻る'), () => {
      this.showConfirmDialog(l('Return to title?', 'タイトルに戻ります。よろしいですか？'), () => this.returnToTitle());
    });
    const audio = this.createButton(640, 498, 360, 42, () => this.uiText('Audio & Display', '音量・画面設定'), () => openAudioSettings(this.modalOverlay));
    const close = this.createButton(640, 560, 180, 38, () => this.uiText('Close', '閉じる'), () => this.hideModal(), true, 'back');
    this.modalOverlay.add([shade, panel, title, language, save, saveQuit, load, returnButton, help, titleButton, audio, close]);
    this.modalOverlay.setVisible(true);
  }

  private showHelpPage(): void {
    openMenuPage(this.modalOverlay, (page, close) => {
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
            this.completion === 'extra' ? '「イベント一覧に戻る」で再生を終了します。' : '「直前の戦闘をやりなおす」で同じ戦闘をもう一度開始します。',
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
      const back = this.createButton(640, 590, 220, 42, () => this.uiText('Back', '戻る'), close, true, 'back');
      page.add([panel, title, text, back]);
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
    openMenuConfirmation(this.modalOverlay, message, onConfirm, this.createButton.bind(this));
  }

  private goBack(): void {
    if (this.choosingAction && !this.choices) return;
    if (this.conversation?.transitioning || !this.settingsButtonBg.parentContainer.visible) return;
    if (!this.modalOverlay?.visible) { emitPrimaryClick(this.settingsButtonBg); return; }
    playSe('back');
    if (closeMenuPage(this.modalOverlay)) return;
    (this.modalBack ?? (() => this.hideModal()))();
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
    startScreen(this, this.completion === 'newGame' ? 'MapScene' : 'BattleScene', { freshRun: false });
  }

  private retryBattle(): void {
    const autoSave = retryableBattleAutoSave(RUN_STATE, 'afterBattle');
    if (!autoSave) {
      const origin = this.normalDefeat && RUN_SAVES.battleOrigin;
      if (!origin) return;
      restoreRunState(origin.run);
      retryWithRewind(this, { initialRngState: origin.seed });
      return;
    }
    restoreRunState(autoSave.run);
    retryWithRewind(this, { resumeState: autoSave.sceneState, bgm: autoSave.bgm });
  }

  private canRetryAutoSave(): boolean {
    return Boolean(retryableBattleAutoSave(RUN_STATE, 'afterBattle') || (this.normalDefeat && RUN_SAVES.battleOrigin));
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
