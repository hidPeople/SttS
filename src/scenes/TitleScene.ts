import { playTitleLogo, preloadTitleLogo } from '../ui/titleLogo';
import { openPanel, startScreen } from '../ui/navigation';
import { playSe } from '../platform/soundEffects';
import { BGM } from '../platform/bgm';
import { desktopQuitAction } from '../platform/desktopStorage';
import { createMenuSettings } from '../ui/menuSettings';
import { onBackdropClick, onButtonClick, installPointerBack } from '../ui/pointerActions';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from '../ui/layout';
import { GAME_FONT } from '../ui/fonts';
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

export class TitleScene extends Phaser.Scene {
  private newGameChoice?: Phaser.GameObjects.Container;
  private settings?: ReturnType<typeof createMenuSettings>;
  private settingsLabel!: Phaser.GameObjects.Text;
  private menu!: Phaser.GameObjects.Container;
  private opening = false;
  private closeChoice(): void { this.newGameChoice?.destroy(true); this.newGameChoice = undefined; this.settings = undefined; }
  constructor() {
    super('TitleScene');
  }

  preload(): void {
    preloadCrayonMaterial(this);
    preloadTitleLogo(this);
    if (!this.textures.exists('title-background')) {
      this.load.image('title-background', new URL('../../assets/image/background/title.png', import.meta.url).href);
    }
  }

  create(data: { newEndingId?: string } = {}): void {
    BGM.enterMenu();
    this.opening = true;
    this.newGameChoice = undefined;
    this.settings = undefined;
    const back = () => {
      if (!this.newGameChoice) return;
      playSe('back');
      if (this.settings) this.settings.back(); else this.closeChoice();
    };
    KeyboardNavigation.for(this).configure({ scope: () => this.newGameChoice, escape: back });
    installPointerBack(this, () => {
      if (this.opening) return true;
      if (this.newGameChoice) back();
      else { playSe('menu'); this.openSettings(); }
      return true;
    });
    // DEBUG_MODE_START
    installTitleDebugSequence(this);
    // DEBUG_MODE_END

    this.add.image(SCREEN_CENTER_X, SCREEN_CENTER_Y, 'title-background').setDisplaySize(SCREEN_WIDTH, SCREEN_HEIGHT);

    const newEndingId = data.newEndingId;
    delete data.newEndingId;
    this.menu = this.add.container(0, 0);
    playSe('titleNeon');
    playTitleLogo(this, () => {
      const buttons = this.renderButtons();
      // Keep the launcher alive across language changes while settings is open.
      const settings = settingsButton(this, this.ui('Settings', '設定'), () => this.openSettings());
      this.settingsLabel = settings.text;
      this.drawMenu([...buttons, settings], newEndingId);
    });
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
        for (const { bg } of enabled) bg.setInteractive({ useHandCursor: true });
        this.addCaptions(newEndingId);
        this.opening = false;
      },
    });
  }

  private addCaptions(newEndingId?: string): void {
    const subtitle = this.add.text(640, 286, this.ui('A Roguelike Deckbuilder · Prototype', 'デッキ構築型ローグライク・プロトタイプ'), {
      fontFamily: GAME_FONT,
      fontSize: '22px',
      color: '#a9bad1', stroke: '#303246', strokeThickness: 2,
    });
    subtitle.setOrigin(0.5);

    this.menu.add([subtitle, this.createPrologueEndStatus(newEndingId)]);
  }

  private renderButtons() {
    const prologue = this.createButton(640, 340, 320, 52, this.ui('Prologue', 'プロローグ'), () => {
      startEventBattle('prologue');
      const conversationId = EVENT_BATTLES.prologue.introConversationId;
      startScreen(this, conversationId ? 'DefeatEventScene' : 'BattleScene', {
        conversationId, eventBattleId: 'prologue', completion: 'battle',
      });
    });
    const buttons = [
      prologue,
      this.createButton(640, 430, 320, 52, this.ui('New Game', 'ニューゲーム'), () => this.showNewGameChoice()),
      this.createButton(640, 496, 320, 52, this.ui('Load Game', 'セーブデータから続ける'), () => openSaveLoad(this, { mode: 'load' }), RUN_SAVES.list().length > 0),
      this.createButton(640, 562, 320, 52, this.ui('Extras', 'Extra'), () => startScreen(this, 'ExtraScene')),
    ];
    this.menu.add(buttons.map(button => button.root));
    return buttons;
  }

  private createPrologueEndStatus(newEndingId?: string): Phaser.GameObjects.Container {
    const seen = new Set(USER_SETTINGS.value.gallery.clearedPrologueEndingIds);
    const entries = PROLOGUE_ENDINGS;
    const status = this.add.container(0, 383);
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
      x += label.width + 10;
      if (index < entries.length - 1) {
        const separator = this.add.text(x, 0, '/', {
          fontFamily: GAME_FONT, fontSize: '15px', fontStyle: 'bold', color: '#f8fafc', stroke: '#2d2639', strokeThickness: 2,
        }).setOrigin(0, 0.5);
        status.add(separator);
        x += separator.width + 10;
      }
    });
    status.x = 640 - x / 2;
    return status;
  }

  private openSettings(): void {
    this.settings = createMenuSettings(this, () => {
      this.settingsLabel.setText(this.ui('Settings', '設定'));
      this.menu.removeAll(true);
      this.renderButtons();
      this.addCaptions();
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
      const body = this.createButton(640, 395, 390, 48, this.ui('Use a Saved Body State', 'からだの状態をロードして開始'), () => {
        openSaveLoad(this, { mode: 'body' });
      }, RUN_SAVES.hasEligibleBodySave());
      const cancel = this.createButton(640, 465, 180, 40, this.ui('Cancel', 'キャンセル'), () => this.closeChoice(), true, 'back');
      overlay.add([shade, panel, title, fresh.root, body.root, cancel.root]);
    });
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
      bg.setInteractive({ useHandCursor: true });
      bindMenuHover(bg);
      onButtonClick(bg, onClick, sound);
      KeyboardNavigation.for(this).register(bg);
    } else {
      bg.setFillStyle(0x454b55); label.setColor('#7a828d'); button.setAlpha(0.72);
    }
    button.add([bg, label]);
    return { root: button, bg, text: label };
  }

  private ui(en: string, ja: string): string { return SETTINGS_STATE.language === 'ja' ? ja : en; }
}
