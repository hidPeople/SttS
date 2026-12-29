import { bindHoldUnlock } from '../ui/holdUnlock';
import { beginTitleIgnition, playTitleLogo, preloadTitleLogo } from '../ui/titleLogo';
import { isNavigationInProgress, openPanel, startScreen, type EntranceImage } from '../ui/navigation';
import { playInterruptibleSe, playSe } from '../platform/soundEffects';
import { BGM } from '../platform/bgm';
import { desktopQuitAction } from '../platform/desktopStorage';
import { createMenuSettings } from '../ui/menuSettings';
import { emitPrimaryClick, onBackdropClick, onButtonClick, onPrimaryClick, installPointerBack } from '../ui/pointerActions';
import { createTitleBackground, preloadTitleBackground } from '../ui/titleBackground';
import { GAME_FONT } from '../ui/fonts';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../ui/layout';
import { CachedCrayonPatch, CrayonPatch, CRAYON_COLORS } from '../ui/crayon';
import { preloadCrayonMaterial } from '../ui/crayonMaterial';
import { bindMenuHover, settingsButton } from '../ui/menuButton';
import { KeyboardNavigation } from '../ui/keyboardNavigation';
import Phaser from 'phaser';
// DEBUG_MODE_START
import { installTitleDebugSequence } from '../debug/debugMode';
// DEBUG_MODE_END
import { resetRunState, startEventBattle } from '../models/RunState';
import { EVENT_BATTLES } from '../data/eventBattles';
import { USER_SETTINGS } from '../models/userSettings';
import { PROLOGUE_ENDINGS } from '../models/prologueEndings';
import { RUN_SAVES } from '../models/runSaves';
import { SETTINGS_STATE } from '../models/localization';
import { openSaveLoad } from './SaveLoadScene';

const MENU_X = 640, MENU_TOP = 364, ROW_STEP = 66;
const BUTTON_WIDTH = 320, BUTTON_HEIGHT = 52;
const PROLOGUE_X = MENU_X - BUTTON_WIDTH - Math.round(BUTTON_HEIGHT * 0.7);

export class TitleScene extends Phaser.Scene {
  private newGameChoice?: Phaser.GameObjects.Container;
  private settings?: ReturnType<typeof createMenuSettings>;
  private settingsLabel!: Phaser.GameObjects.Text;
  private menu!: Phaser.GameObjects.Container;
  private titleUi!: Phaser.GameObjects.Container;
  private visibilityIcon!: Phaser.GameObjects.Graphics;
  private opening = false;
  private firstVisit = true;
  private ignitionAt?: number;
  private settingsBg!: CrayonPatch;
  private closeChoice(): void { this.newGameChoice?.destroy(true); this.newGameChoice = undefined; this.settings = undefined; }
  constructor() {
    super('TitleScene');
  }

  beginEntrance(source: Phaser.Scene, image: EntranceImage, blackout: () => void) {
    if (this.firstVisit) return;
    blackout();
    const start = performance.now();
    this.ignitionAt = start;
    playSe('titleNeon');
    const stop = beginTitleIgnition(source, image, start);
    return () => {
      stop();
      if (this.ignitionAt === start) this.ignitionAt = undefined;
    };
  }

  preload(): void {
    if (this.firstVisit) this.cameras.main.setBackgroundColor('#000000');
    preloadCrayonMaterial(this);
    preloadTitleLogo(this);
    preloadTitleBackground(this);
  }

  create(data: { newEndingId?: string } = {}): void {
    BGM.enterMenu();
    this.opening = true;
    this.newGameChoice = undefined;
    this.settings = undefined;
    const back = () => {
      if (this.opening) return;
      if (!this.newGameChoice) {
        if (!this.titleUi.visible) this.setUiVisible(true);
        else emitPrimaryClick(this.settingsBg);
        return;
      }
      playSe('back');
      if (this.settings) this.settings.back(); else this.closeChoice();
    };
    KeyboardNavigation.for(this).configure({
      scope: () => this.newGameChoice, escape: back, space: () => this.toggleUi(),
    });
    installPointerBack(this, () => { back(); return true; });
    // DEBUG_MODE_START
    installTitleDebugSequence(this);
    // DEBUG_MODE_END

    if (this.ignitionAt === undefined) playSe('titleNeon');
    const bootStart = this.firstVisit ? performance.now() : undefined;
    this.firstVisit = false;
    const start = bootStart ?? this.ignitionAt;
    this.ignitionAt = undefined;
    createTitleBackground(this, () => !this.opening && !this.newGameChoice, bootStart);

    const newEndingId = data.newEndingId;
    delete data.newEndingId;
    this.titleUi = this.add.container(0, 0);
    this.menu = this.add.container(0, 0);
    playTitleLogo(this, () => {
      const buttons = this.renderButtons();
      // Keep the launcher alive across language changes while settings is open.
      const settings = settingsButton(this, this.ui('Settings', '設定'), () => this.openSettings());
      this.settingsBg = settings.bg;
      this.settingsLabel = settings.text;
      this.titleUi.add([this.menu, settings.root]);
      this.drawMenu([...buttons, settings], newEndingId);
    }, start, this.titleUi);
  }

  private drawMenu(buttons: { bg: CrayonPatch; text: Phaser.GameObjects.Text }[], newEndingId?: string): void {
    const enabled = buttons.filter(({ bg }) => bg.input?.enabled);
    for (const { bg } of enabled) bg.disableInteractive();
    const draw = (progress: number) => {
      for (const { bg, text } of buttons) {
        bg.drawEntrance(progress);
        text.setAlpha(Phaser.Math.Clamp((progress - 0.25) * 1.6, 0, 1));
      }
    };
    draw(0);
    this.tweens.addCounter({
      from: 0, to: 1, duration: 190,
      onUpdate: tween => draw(tween.getValue() ?? 0),
      onComplete: () => {
        for (const { bg } of enabled) bg.setInteractive();
        this.menu.add(this.createPrologueEndStatus(newEndingId));
        this.createVisibilityToggle();
        this.opening = false;
      },
    });
  }

  private setUiVisible(visible: boolean): void {
    if (!visible) KeyboardNavigation.for(this).clearSelection();
    this.titleUi.setVisible(visible);
    this.visibilityIcon.setVisible(visible).setAlpha(0.45);
  }

  private toggleUi(): void {
    if (this.opening || this.newGameChoice || isNavigationInProgress(this.game)) return;
    this.setUiVisible(!this.titleUi.visible);
  }

  private createVisibilityToggle(): void {
    const x = SCREEN_WIDTH - 30, y = SCREEN_HEIGHT - 30;
    const icon = this.visibilityIcon = this.add.graphics({ x, y }).setAlpha(0.45);
    icon.fillStyle(0xffffff);
    for (const left of [-12, 4]) for (const top of [-12, 4]) {
      icon.fillRect(left, top < 0 ? -12 : 10, 8, 2);
      icon.fillRect(left < 0 ? -12 : 10, top, 2, 8);
    }
    // Keep only the hit area active when the rest of the title UI is hidden.
    const zone = this.add.zone(x, y, 60, 60).setInteractive({ useHandCursor: true });
    const reveal = () => icon.setVisible(true).setAlpha(0.85);
    zone.on('pointerover', reveal);
    zone.on('pointermove', reveal);
    zone.on('pointerout', () => icon.setVisible(this.titleUi.visible).setAlpha(0.45));
    let pressedAt: number | undefined;
    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pressedAt = pointer.button === 0 ? pointer.downTime : undefined;
    });
    onPrimaryClick(zone, pointer => {
      if (pressedAt === pointer.downTime) this.toggleUi();
      pressedAt = undefined;
    });
  }

  private renderButtons() {
    const prologue = this.createButton(PROLOGUE_X, MENU_TOP, BUTTON_WIDTH, BUTTON_HEIGHT, this.ui('Prologue', 'プロローグ'), () => {
      startEventBattle('prologue');
      const conversationId = EVENT_BATTLES.prologue.introConversationId;
      startScreen(this, conversationId ? 'DefeatEventScene' : 'BattleScene', {
        conversationId, eventBattleId: 'prologue', completion: 'battle',
      });
    });
    const buttons = [
      prologue,
      this.createNewGameButton(),
      this.createButton(MENU_X, MENU_TOP + ROW_STEP, BUTTON_WIDTH, BUTTON_HEIGHT, this.ui('Load Game', 'セーブデータから続ける'), () => openSaveLoad(this, { mode: 'load' }), RUN_SAVES.list().length > 0),
      this.createButton(MENU_X, MENU_TOP + 2 * ROW_STEP, BUTTON_WIDTH, BUTTON_HEIGHT, this.ui('Extras', 'Extra'), () => startScreen(this, 'ExtraScene')),
    ];
    this.menu.add(buttons.map(button => button.root));
    return buttons;
  }

  private createNewGameButton() {
    const settings = USER_SETTINGS.value;
    const ending = EVENT_BATTLES.prologue.victoryConversationId;
    const enabled = settings.newGameUnlocked || Boolean(ending && settings.gallery.clearedPrologueEndingIds.includes(ending));
    const action = () => this.showNewGameChoice();
    const button = this.createButton(MENU_X, MENU_TOP, BUTTON_WIDTH, BUTTON_HEIGHT, this.ui('New Game', 'ニューゲーム'), action, enabled);
    if (!enabled) {
      const { bg, text, root } = button;
      bg.setInteractive(); // Only a hold target. No button sounds or keyboard navigation yet.
      bindHoldUnlock(this, bg, 2000, () => !this.opening && !this.newGameChoice && this.titleUi.visible,
        () => this.beginUnlockPaint(root, bg, text),
        () => {
          USER_SETTINGS.update({ newGameUnlocked: true });
          playSe('confirm');
        },
        () => this.enableButton(bg, action, 'confirm'));
    }
    return button;
  }

  private beginUnlockPaint(root: Phaser.GameObjects.Container, bg: CrayonPatch, label: Phaser.GameObjects.Text) {
    const lockedAlpha = root.alpha;
    const paint = bg.beginFillSweep(CRAYON_COLORS.button, lockedAlpha);
    // Keep the original text above the paint, as on a normal menu press.
    label.setAlpha(lockedAlpha);
    root.setAlpha(1);
    let stopStroke: (() => void) | undefined;
    const stop = () => stopStroke?.();
    bg.once('destroy', stop);
    return (progress: number) => {
      const advanced = paint(progress);
      if (progress === 0 || progress >= 1) {
        bg.off('destroy', stop);
        stop();
      } else if (advanced) {
        stop();
        stopStroke = playInterruptibleSe('newGameStroke');
      }
      if (progress === 0) {
        root.setAlpha(lockedAlpha);
        label.setAlpha(1);
      } else if (progress >= 1) {
        label.setColor('#f8fafc').setAlpha(1);
      }
    };
  }

  private createPrologueEndStatus(newEndingId?: string): Phaser.GameObjects.Container {
    const seen = new Set(USER_SETTINGS.value.gallery.clearedPrologueEndingIds);
    const entries = PROLOGUE_ENDINGS;
    const status = this.add.container(0, MENU_TOP + 43);
    let x = 0;
    entries.forEach((entry, index) => {
      const label = this.add.text(x, 0, entry.label, {
        fontFamily: GAME_FONT, fontSize: '15px', fontStyle: seen.has(entry.id) ? 'bold' : 'normal',
        color: seen.has(entry.id) ? '#f3d27b' : '#929cad', stroke: '#2d2639', strokeThickness: 2,
      }).setOrigin(0, 0.5);
      if (entry.id === newEndingId && seen.has(entry.id)) {
        const glow = this.add.graphics({ x: x + label.width / 2, y: 0 });
        const layers = 14;
        for (let layer = layers; layer > 0; layer--) {
          const spread = layer / layers;
          glow.fillStyle(0xffbf46, 0.12);
          glow.fillEllipse(0, 0, (label.width + 24) * spread, 34 * spread);
        }
        status.add(glow);
        glow.setScale(0.5);
        this.tweens.add({ targets: glow, scale: 1.6, duration: 1050, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: glow, alpha: 0, delay: 240, duration: 810, ease: 'Sine.easeInOut', onComplete: () => glow.destroy() });
        label.setColor('#fff8df');
        this.tweens.add({
          targets: label.setAlpha(0.75), alpha: 1, duration: 460, ease: 'Sine.easeOut',
          onComplete: () => { if (label.active) label.setColor('#f3d27b'); },
        });
      }
      status.add(label);
      x += label.width;
      if (index < entries.length - 1) {
        x += 10;
        const separator = this.add.text(x, 0, '/', {
          fontFamily: GAME_FONT, fontSize: '15px', fontStyle: 'bold', color: '#f8fafc', stroke: '#2d2639', strokeThickness: 2,
        }).setOrigin(0, 0.5);
        status.add(separator);
        x += separator.width + 10;
      }
    });
    status.x = PROLOGUE_X - x / 2;
    return status;
  }

  private openSettings(): void {
    this.settings = createMenuSettings(this, () => {
      this.settingsLabel.setText(this.ui('Settings', '設定'));
      this.menu.removeAll(true);
      this.renderButtons();
      this.menu.add(this.createPrologueEndStatus());
    }, () => this.closeChoice(), desktopQuitAction());
    this.newGameChoice = this.settings.root;
  }

  private showNewGameChoice(): void {
    openPanel(this, () => {
      this.closeChoice();
      const overlay = this.newGameChoice = this.add.container(0, 0).setDepth(5000);
      const shade = this.add.rectangle(640, 360, 1280, 720, 0x050607, 0.72).setInteractive();
      onBackdropClick(shade, () => this.closeChoice());
      const panel = new CachedCrayonPatch(this, 640, 360, 600, 330, 0x242a33, 1, { menuPaper: true }).setInteractive();
      panel.setStrokeStyle(3, 0x758195, 0.9);
      const title = this.add.text(640, 260, this.ui('How would you like to start?', '開始状態を選択してください'), {
        fontFamily: GAME_FONT, fontSize: '24px', fontStyle: 'bold', color: '#f8fafc',
      }).setOrigin(0.5);
      const fresh = this.createButton(640, 330, 390, 48, this.ui('Start Fresh', '初期状態で開始'), () => {
        resetRunState(); startScreen(this, 'BattleScene', { freshRun: true });
      });
      const body = this.createButton(640, 395, 390, 48, this.ui('Inherit from a Defeat Save', '敗北データから引き継ぐ'), () => {
        openSaveLoad(this, { mode: 'body' });
      }, RUN_SAVES.hasEligibleBodySave());
      const cancel = this.createButton(640, 465, 180, 40, this.ui('Cancel', 'キャンセル'), () => this.closeChoice(), true, 'back');
      overlay.add([shade, panel, title, fresh.root, body.root, cancel.root]);
    });
  }

  private enableButton(bg: CrayonPatch, onClick: () => void, sound: 'confirm' | 'back') {
    bg.setInteractive({ useHandCursor: true });
    bg.input!.cursor = 'pointer';
    bindMenuHover(bg);
    onButtonClick(bg, onClick, sound);
    KeyboardNavigation.for(this).register(bg);
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    height: number,
    labelText: string,
    onClick: () => void,
    enabled = true,
    sound: 'confirm' | 'back' = 'confirm',
  ) {
    const button = this.add.container(x, y);
    const bg = new CrayonPatch(this, 0, 0, width, height, CRAYON_COLORS.button, 1, { surface: 'button' });
    bg.setStrokeStyle(2, 0xaeb8c8, 0.95);
    const label = this.add.text(0, 0, labelText, {
      fontFamily: GAME_FONT,
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#f8fafc',
    });
    label.setOrigin(0.5);
    if (enabled) {
      this.enableButton(bg, onClick, sound);
    } else {
      bg.setFillStyle(0x454b55); label.setColor('#7a828d'); button.setAlpha(0.72);
    }
    button.add([bg, label]);
    return { root: button, bg, text: label };
  }

  private ui(en: string, ja: string): string { return SETTINGS_STATE.language === 'ja' ? ja : en; }
}
