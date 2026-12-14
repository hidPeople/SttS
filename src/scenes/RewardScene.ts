import { openPanel, startScreen } from '../ui/navigation';
import { playSe } from '../platform/soundEffects';
import { TipPanel } from '../ui/tipPanel';
import { battleBgm } from '../models/bgm';
import { createAudioSettings } from '../ui/audioSettings';
import { BattleVoice } from '../platform/battleVoice';
import { BGM } from '../platform/bgm';
import { onPrimaryClick, onButtonClick, installPointerBack } from '../ui/pointerActions';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from '../ui/layout';
import { GAME_FONT } from '../ui/fonts';
import { createDataIcon } from '../ui/dataIcon';
import { CrayonPatch, CRAYON_COLORS } from '../ui/crayon';
import { KeyboardNavigation } from '../ui/keyboardNavigation';
import { addPlayerPortrait } from '../ui/playerPortrait';
import { PortraitOverlay } from '../ui/portraitOverlay';
import { preloadSprites } from '../ui/sprites';
import { characterPortraitAssets } from '../models/portraitAssets';
import { RELIC_HUD_LAYOUT, ICON_APPEARANCE, ICON_HUD_LAYOUT } from '../data/ui';
import Phaser from 'phaser';
import { bindCardTermHover } from '../ui/cardTermHover';
import { cardDescriptionLines, cardTermDescription } from '../models/cardDescription';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { renderCardText } from '../ui/cardText';
import { CARD_NAME_FONT_SIZE, CARD_NAME_HEIGHT, createCardShell } from '../ui/cardPresentation';
import type { CardSelectionGlow } from '../ui/selectionGlow';
import { HoverTooltip } from '../ui/hoverTooltip';
import { setPunctuationAwareWordWrap, TOOLTIP_LAYOUT } from '../ui/textLayout';
import { cardCategoryColor } from '../data/cardCategories';
import { CARD_DEFINITIONS } from '../data/cards';
import { RELIC_DEFINITIONS } from '../data/relics';
import { relicStatusConsumptionBonus } from '../models/relicRules';
import { relatedTipCards, relicTipDescription } from '../models/tipTerms';
import { REWARD_RARITY_DROP_RATES } from '../data/rarities';
import { localizeGameText as localize } from '../models/gameText';
import { SETTINGS_STATE, text as l, toggleLanguage, type LocalizedText } from '../models/localization';
import { currentEncounterThreat, addCardToRun, addRelicToRun, advanceRunBattle, resetRunState, RUN_STATE } from '../models/RunState';
import { snapshotRunState, restoreRunState } from '../models/RunState';
import { retryableBattleAutoSave, RUN_SAVES } from '../models/runSaves';
import { saveMenuActions } from './SaveLoadScene';
import type { CardDefinition, Rarity, RelicDefinition } from '../models/types';
import { BattleScene, overlayFallbackPoint, PLAYER_VISUAL_SCALE, PLAYER_VISUAL_X, PLAYER_VISUAL_Y } from './BattleScene';
import { PLAYER_DEFINITION } from '../data/player';


type LocalizedTextBinding = {
  text: Phaser.GameObjects.Text;
  getText: () => string;
  fit?: {
    initialFontSize: number;
    maxHeight: number;
    minFontSize: number;
  };
};

type RewardSceneSaveState = {
  victoryVoice?: string;
  cardIds: string[];
  relicIds: string[];
  selectedCardId?: string;
  selectedRelicId?: string;
  portraitId?: string;
};

export class RewardScene extends Phaser.Scene {
  private victoryVoice?: string;
  private resumeState?: RewardSceneSaveState;
  private selectedCardId?: string;
  private selectedRelicId?: string;
  private portraitId?: string;
  private cardRewardViews: { id: string; container: Phaser.GameObjects.Container; hitArea: Phaser.GameObjects.Rectangle; statusText: Phaser.GameObjects.Text; refreshDescription: () => void; selectionGlow: CardSelectionGlow }[] = [];
  private relicRewardViews: { id: string; container: Phaser.GameObjects.Container; hitArea: Phaser.GameObjects.Rectangle; statusText: Phaser.GameObjects.Text }[] = [];
  private modalOverlay!: Phaser.GameObjects.Container;
  private modalBack?: () => void;
  private tooltip!: TipPanel;
  private relayedTooltip = false;
  private tooltipHover!: HoverTooltip;
  private relicIcons!: Phaser.GameObjects.Container;
  private localizedTextBindings: LocalizedTextBinding[] = [];

  constructor() {
    super('RewardScene');
  }

  init(data: { resumeState?: RewardSceneSaveState; bgm?: string | null; victoryVoice?: string } = {}): void {
    this.victoryVoice = data.resumeState?.victoryVoice ?? data.victoryVoice;
    if (data.bgm !== undefined) void BGM.play(data.bgm, true);
    else if (data.resumeState) void BGM.play(battleBgm(RUN_STATE.stage, currentEncounterThreat(), RUN_STATE.eventBattleId), true);
    this.resumeState = data.resumeState;
    this.portraitId = data.resumeState?.portraitId
      ?? Object.keys(characterPortraitAssets).find(id => /_normal_idle_\d+$/i.test(id));
  }

  preload(): void {
    const portrait = this.portraitId ? characterPortraitAssets[this.portraitId] : undefined;
    if (portrait) preloadSprites(this, [portrait]);
  }

  create(): void {
    if (this.resumeState) {
      const voice = new BattleVoice(() => ({}));
      this.victoryVoice = voice.victory(this.victoryVoice);
      this.events.once('shutdown', () => voice.dispose());
    }
    this.modalBack = undefined;
    installPointerBack(this, () => {

      this.goBack(); return true;
    });
    KeyboardNavigation.for(this).configure({
      scope: () => this.modalOverlay?.visible ? this.modalOverlay : undefined,
      escape: () => this.goBack(),
    });
    this.tooltipHover = new HoverTooltip(this, () => {
      this.relayedTooltip = false;
      this.tooltip?.hide();
    }, () => this.tooltip);
    this.selectedCardId = this.resumeState?.selectedCardId;
    this.selectedRelicId = this.resumeState?.selectedRelicId;
    this.cardRewardViews = [];
    this.relicRewardViews = [];
    this.localizedTextBindings = [];

    this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.62);
    // Keep hover-only HUD Tips available through uncovered areas, but consume pile-button clicks.
    this.add.rectangle(100, 675, 200, 70, 0x000000, 0).setInteractive();
    this.add.rectangle(1160, 675, 240, 70, 0x000000, 0).setInteractive();
    this.createRelicHud();

    const panel = this.add.rectangle(700, 380, 920, 575, 0x242a33, 0.98);
    panel.setStrokeStyle(3, 0x93a4b8, 0.92);
    panel.setInteractive();

    const title = this.createBoundText(700, 116, () => this.uiText('Battle Rewards', '戦闘報酬'), {
      fontFamily: GAME_FONT,
      fontSize: '36px',
      fontStyle: 'bold',
      color: '#f8fafc',
    });
    title.setOrigin(0.5);

    this.createBoundText(365, 152, () => this.uiText('Choose a card', 'カードを選択'), this.sectionStyle());
    this.createBoundText(365, 442, () => this.uiText('Choose a relic', 'レリックを選択'), this.sectionStyle());

    const cardChoices = this.resumeState?.cardIds.flatMap(id => CARD_DEFINITIONS[id] ? [CARD_DEFINITIONS[id]] : []) ?? this.pickRewardCards(3);
    cardChoices.forEach((card, index) => this.createCardReward(card, 480 + index * 210, 292));

    const relicChoices = this.resumeState?.relicIds.flatMap(id => RELIC_DEFINITIONS[id] ? [RELIC_DEFINITIONS[id]] : []) ?? this.pickRewardRelics(2);
    relicChoices.forEach((relic, index) => this.createRelicReward(relic, 585 + index * 260, 540));

    this.createButton(700, 662, 220, 44, () => this.uiText('Next', '次へ'), () => this.nextReward());
    this.createPlayerOverlay();

    this.createSettingsButton();
    this.createTooltip();
    this.game.events.on('battle-tooltip-show', this.showBattleTooltip, this);
    this.game.events.on('battle-tooltip-hide', this.hideRelayedTooltip, this);
    this.input.on('pointermove', this.visitRelayedTooltip, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('battle-tooltip-show', this.showBattleTooltip, this);
      this.game.events.off('battle-tooltip-hide', this.hideRelayedTooltip, this);
      this.input.off('pointermove', this.visitRelayedTooltip, this);
    });
    this.modalOverlay = this.add.container(0, 0);
    this.modalOverlay.setDepth(5000);
    this.modalOverlay.setVisible(false);
    const releaseSaveCapture = RUN_SAVES.setCaptureProvider(() => this.captureRunSave());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, releaseSaveCapture);
    this.updateCardRewardSelection();
    this.updateRelicRewardSelection();
  }

  private captureRunSave() {
    this.persistPreviousBattleVitals();
    const sceneState: RewardSceneSaveState = {
      victoryVoice: this.victoryVoice,
      cardIds: this.cardRewardViews.map(view => view.id), relicIds: this.relicRewardViews.map(view => view.id),
      selectedCardId: this.selectedCardId, selectedRelicId: this.selectedRelicId, portraitId: this.portraitId,
    };
    return {
      bgm: BGM.state.id, floor: RUN_STATE.stage, scene: 'reward' as const, run: snapshotRunState(), sceneState,
      preview: {
        kind: 'reward' as const,
        hp: RUN_STATE.playerHp, maxHp: PLAYER_DEFINITION.maxHp, ep: RUN_STATE.playerEp, maxEp: PLAYER_DEFINITION.maxEp,
      },
    };
  }

  private sectionStyle(): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: GAME_FONT,
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#c9d6e6',
    };
  }

  private pickRewardCards(count: number): CardDefinition[] {
    const rewardable = Object.values(CARD_DEFINITIONS).filter((card) => card.rarity !== 'starter' && card.rarity !== 'event');
    return this.pickWeightedUnique(rewardable, count);
  }

  private pickRewardRelics(count: number): RelicDefinition[] {
    const rewardable = Object.values(RELIC_DEFINITIONS).filter(
      (relic) => relic.rarity !== 'starter' && !RUN_STATE.relicIds.includes(relic.id),
    );
    return this.pickWeightedUnique(rewardable, count);
  }

  private pickWeightedUnique<T extends { rarity: Rarity }>(items: T[], count: number): T[] {
    const results: T[] = [];
    const pool = [...items];

    while (results.length < count && pool.length > 0) {
      const rarity = this.rollRewardRarity();
      let rarityPool = pool.filter((item) => item.rarity === rarity);
      if (rarityPool.length === 0) {
        rarityPool = pool;
      }

      const picked = Phaser.Utils.Array.GetRandom(rarityPool);
      results.push(picked);
      pool.splice(pool.indexOf(picked), 1);
    }

    return results;
  }

  private rollRewardRarity(): Rarity {
    const roll = Math.random();
    let cursor = 0;
    for (const rarity of ['common', 'uncommon', 'rare'] as Rarity[]) {
      cursor += REWARD_RARITY_DROP_RATES[rarity] ?? 0;
      if (roll <= cursor) {
        return rarity;
      }
    }

    return 'common';
  }

  private createCardReward(card: CardDefinition, x: number, y: number): void {
    const {container,bg,nameText:name,selectionGlow,description} = createCardShell(this, card, localize(card.name));
    container.setPosition(x,y);
    bg.setInteractive({useHandCursor:true});
    this.bindLocalizedText(name, () => localize(card.name), {initialFontSize:CARD_NAME_FONT_SIZE,maxHeight:CARD_NAME_HEIGHT,minFontSize:10});
    const refreshDescription = () => renderCardText(this, description, cardDescriptionLines(card));
    refreshDescription();
    this.bindCardTermTips(description, bg);
    const added = this.add.text(0, 131, '', this.centerTextStyle(14, '#97dbb8')).setOrigin(0.5);
    container.add(added);
    this.cardRewardViews.push({ id: card.id, container, hitArea: bg, statusText: added, refreshDescription, selectionGlow });

    KeyboardNavigation.for(this).register(bg, { group: 'rewards', hideOutline: true });
    bg.on('pointerover', () => {
      selectionGlow.set(true);this.tweens.killTweensOf(container);
      this.tweens.add({targets:container,y:y-7,scale:1.04,duration:160,ease:'Cubic.easeOut'});
    });
    bg.on('pointerout', () => {
      selectionGlow.set(this.selectedCardId === card.id);
      this.tweens.killTweensOf(container);this.tweens.add({targets:container,y,scale:1,duration:180,ease:'Cubic.easeOut'});
    });
    onButtonClick(bg, () => {
      this.selectedCardId = this.selectedCardId === card.id ? undefined : card.id;
      this.updateCardRewardSelection();
    });
  }

  private bindCardTermTips(description: Phaser.GameObjects.Container, hitArea: Phaser.GameObjects.Rectangle): void {
    let overCard = false;
    hitArea.on('pointerover', () => { overCard = true; });
    hitArea.on('pointerout', () => { overCard = false; });
    bindCardTermHover(this, description, this.tooltipHover, {
      enabled: () => overCard && !this.modalOverlay?.visible && Boolean(hitArea.input?.enabled),
      describe: (term) => cardTermDescription(term, RUN_STATE.relicIds.includes('livingClothes'), SETTINGS_STATE.language, undefined,
        status => relicStatusConsumptionBonus(RUN_STATE, status), undefined, RUN_STATE.eventBattleId),
      visible: () => this.tooltip.visible,
      show: (text, bounds, term) => this.showTooltip(text, bounds.centerX - TOOLTIP_LAYOUT.maxWidth / 2, bounds.top - 4, true, term),
    });
  }

  private createRelicReward(relic: RelicDefinition, x: number, y: number): void {
    const container = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, 255, 104, 0x2f3744, 1);
    bg.setStrokeStyle(2, 0x8fa0b8, 0.9);
    bg.setInteractive({ useHandCursor: true });
    const { group: iconGroup, label: iconText, getLabelText } = createDataIcon(this, 'Relic', relic.id, relic, ICON_APPEARANCE.relicRewardSize,
      { interactive: false, fontSize: ICON_APPEARANCE.relicRewardFontSize, counter: relic.counter });
    iconGroup.setPosition(-96, 0);
    this.bindLocalizedText(iconText, getLabelText);
    const describe = () => relicTipDescription(relic, RUN_STATE.playerOrgasmCount);
    const description = this.createFittedText(-62, -36, describe(), {
      fontFamily: GAME_FONT,
      fontSize: '13px',
      color: '#c9d6e6',
      wordWrap: { width: 174, useAdvancedWrap: true },
      lineSpacing: 2,
    }, 78, 10);
    description.setOrigin(0, 0);
    this.bindLocalizedText(description, describe, {
      initialFontSize: 13,
      maxHeight: 78,
      minFontSize: 10,
    });
    const added = this.add.text(92, 40, '', this.centerTextStyle(14, '#6df090'));
    added.setOrigin(0.5);
    container.add([bg, iconGroup, description, added]);
    this.relicRewardViews.push({ id: relic.id, container, hitArea: bg, statusText: added });

    KeyboardNavigation.for(this).register(bg, { group: 'rewards' });
    bg.on('pointerover', () => bg.setStrokeStyle(3, 0xfff4bd, 1));
    bg.on('pointerout', () => bg.setStrokeStyle(this.selectedRelicId === relic.id ? 3 : 2, this.selectedRelicId === relic.id ? 0x6df090 : 0x8fa0b8, 0.9));
    onButtonClick(bg, () => {
      this.selectedRelicId = this.selectedRelicId === relic.id ? undefined : relic.id;
      this.updateRelicRewardSelection();
    });
  }

  private updateCardRewardSelection(): void {
    this.cardRewardViews.forEach((view) => {
      view.container.getData('refreshCardLabels')?.();
      if (view.id === this.selectedCardId) {
        view.container.setAlpha(1);
        view.hitArea.setInteractive({ useHandCursor: true });
        view.selectionGlow.set(true);
        view.statusText.setText(this.uiText('Selected', '選択中'));
        return;
      }

      view.container.setAlpha(this.selectedCardId ? 0.35 : 1);
      view.hitArea.setInteractive({ useHandCursor: true });
      view.selectionGlow.set(false);
      view.statusText.setText('');
    });
  }

  private updateRelicRewardSelection(): void {
    this.relicRewardViews.forEach((view) => {
      if (view.id === this.selectedRelicId) {
        view.container.setAlpha(1);
        view.hitArea.setInteractive({ useHandCursor: true });
        view.hitArea.setStrokeStyle(3, 0x6df090, 1);
        view.statusText.setText(this.uiText('Selected', '選択中'));
        return;
      }

      view.container.setAlpha(this.selectedRelicId ? 0.35 : 1);
      view.hitArea.setInteractive({ useHandCursor: true });
      view.hitArea.setStrokeStyle(2, 0x8fa0b8, 0.9);
      view.statusText.setText('');
    });
  }

  private nextReward(): void {
    if (this.hasUnclaimedReward()) {
      this.showSkipRewardConfirm();
      return;
    }

    this.confirmRewardsAndContinue();
  }

  private hasUnclaimedReward(): boolean {
    return (this.cardRewardViews.length > 0 && !this.selectedCardId) || (this.relicRewardViews.length > 0 && !this.selectedRelicId);
  }

  private confirmRewardsAndContinue(): void {
    if (this.selectedCardId) {
      addCardToRun(this.selectedCardId);
    }

    if (this.selectedRelicId) {
      addRelicToRun(this.selectedRelicId);
    }

    this.persistPreviousBattleVitals();
    advanceRunBattle();
    // Phaser reuses the previous Scene data when start() receives no data. Passing an
    // explicit value prevents the first battle's `freshRun: true` from resetting the run.
    startScreen(this, 'BattleScene', { freshRun: false }, ['BattleScene']);
  }

  private showSkipRewardConfirm(): void {
    openPanel(this, () => {
      this.modalBack = () => this.hideModal();
      this.modalOverlay.removeAll(true);
      const shade = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.48);
      const panel = this.add.rectangle(700, 360, 470, 220, 0x242a33, 0.98);
      panel.setStrokeStyle(3, 0x758195, 0.9);
      const text = this.add.text(700, 318, this.uiText('Some rewards are not selected.\nContinue without taking them?', '未選択の報酬があります。\n取得せずに進みますか？'), {
        fontFamily: GAME_FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#f8fafc',
        align: 'center',
        lineSpacing: 6,
      });
      text.setOrigin(0.5);
      const continueButton = this.createButton(600, 405, 160, 42, this.uiText('Continue', '進む'), () => this.confirmRewardsAndContinue());
      const backButton = this.createButton(800, 405, 160, 42, this.uiText('Back', '戻る'), () => this.hideModal(), true, 'back');
      this.modalOverlay.add([shade, panel, text, continueButton, backButton]);
      this.modalOverlay.setVisible(true);
    });
  }

  private createPlayerOverlay(): void {
    const battle = this.scene.get('BattleScene') as BattleScene;
    if (this.scene.isActive('BattleScene') || this.scene.isPaused('BattleScene')) {
      this.portraitId = battle.currentPlayerPortraitId();
      battle.createPlayerPortraitOverlay(this).setDepth(280);
      return;
    }
    const player = this.add.container(PLAYER_VISUAL_X, PLAYER_VISUAL_Y);
    player.setScale(PLAYER_VISUAL_SCALE);
    player.setDepth(280);
    const body = addPlayerPortrait(this, 0, 0, this.portraitId);
    player.add(body);
    if (RUN_STATE.portraitMarks.length) {
      new PortraitOverlay(body, () => this.portraitId, overlayFallbackPoint).restore(RUN_STATE.portraitMarks);
    }
  }

  private cardColor(card: CardDefinition): number {
    return cardCategoryColor(card.categories[0]);
  }

  private centerTextStyle(fontSize: number, color: string): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: GAME_FONT,
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color,
      align: 'center',
    };
  }

  private createFittedText(
    x: number,
    y: number,
    text: string,
    style: Phaser.Types.GameObjects.Text.TextStyle,
    maxHeight: number,
    minFontSize: number,
  ): Phaser.GameObjects.Text {
    const fitted = this.add.text(x, y, text, style);
    const wrapWidth = fitted.style.wordWrapWidth;
    if (wrapWidth !== null && wrapWidth > 0) {
      setPunctuationAwareWordWrap(fitted, wrapWidth);
    }
    const initialFontSize = Number.parseInt(String(style.fontSize ?? '14'), 10);
    this.fitTextToHeight(fitted, Number.isFinite(initialFontSize) ? initialFontSize : 14, maxHeight, minFontSize);

    return fitted;
  }

  private createBoundText(
    x: number,
    y: number,
    getText: () => string,
    style: Phaser.Types.GameObjects.Text.TextStyle,
  ): Phaser.GameObjects.Text {
    const textObject = this.add.text(x, y, getText(), style);
    this.bindLocalizedText(textObject, getText);
    return textObject;
  }

  private bindLocalizedText(
    text: Phaser.GameObjects.Text,
    getText: () => string,
    fit?: LocalizedTextBinding['fit'],
  ): void {
    this.localizedTextBindings.push({ text, getText, fit });
  }

  private refreshLocalizedText(): void {
    this.cardRewardViews.forEach((view) => view.refreshDescription());
    this.localizedTextBindings = this.localizedTextBindings.filter(({ text }) => text.active && text.scene);
    this.localizedTextBindings.forEach(({ text, getText, fit }) => {
      text.setText(getText());
      if (fit) {
        this.fitTextToHeight(text, fit.initialFontSize, fit.maxHeight, fit.minFontSize);
      }
    });

    this.updateCardRewardSelection();
    this.updateRelicRewardSelection();
    this.hideTooltip();
  }

  private refreshLanguageAcrossScenes(): void {
    this.refreshLocalizedText();
    const battleScene = this.scene.get('BattleScene') as Phaser.Scene & { refreshLanguage?: () => void };
    battleScene.refreshLanguage?.();
  }

  private fitTextToHeight(
    text: Phaser.GameObjects.Text,
    initialFontSize: number,
    maxHeight: number,
    minFontSize: number,
  ): void {
    let fontSize = initialFontSize;
    text.setScale(1);
    text.setFontSize(fontSize);
    while (text.height > maxHeight && fontSize > minFontSize) {
      fontSize -= 1;
      text.setFontSize(fontSize);
    }
    const width = text.style.wordWrapWidth || text.width;
    text.setScale(Math.min(1, maxHeight / Math.max(1, text.height), width / Math.max(1, text.width)));
  }

  private uiText(en: string, ja: string): string {
    return SETTINGS_STATE.language === 'ja' ? ja : en;
  }

  private languageButtonText(): string {
    return SETTINGS_STATE.language === 'ja' ? 'Language / 表示言語: 日本語' : 'Language / 表示言語: English';
  }

  private createRelicHud(): void {
    if (this.relicIcons) {
      this.relicIcons.destroy(true);
    }

    this.relicIcons = this.add.container(RELIC_HUD_LAYOUT.x, RELIC_HUD_LAYOUT.y);
    this.relicIcons.setDepth(4500);

    RUN_STATE.relicIds.forEach((relicId, index) => {
      const relic = RELIC_DEFINITIONS[relicId];
      if (!relic) {
        return;
      }

      const x = index * (RELIC_HUD_LAYOUT.iconSize + ICON_HUD_LAYOUT.gap);
      const { group, icon, label, getLabelText } = createDataIcon(this, 'Relic', relic.id, relic, RELIC_HUD_LAYOUT.iconSize, { counter: relic.counter });
      group.setPosition(x, 0);
      this.bindLocalizedText(label, getLabelText);
      this.tooltipHover.bind(icon, () => this.showTooltip(relicTipDescription(relic, RUN_STATE.playerOrgasmCount), this.relicIcons.x + x - 8, this.relicIcons.y + 28, false, relic.id));
      this.relicIcons.add(group);
    });
  }

  private createSettingsButton(): void {
    const button = this.add.container(1220, 28);
    button.setDepth(6000);
    const bg = new CrayonPatch(this, 0, 0, 100, 36, CRAYON_COLORS.button, 1, { surface: 'button' });
    bg.setStrokeStyle(2, 0x7d8ba0, 0.85);
    const label = this.add.text(0, 0, this.uiText('Settings', '設定'), this.centerTextStyle(16, '#f8fafc'));
    label.setOrigin(0.5);
    this.bindLocalizedText(label, () => this.uiText('Settings', '設定'));
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setHoverColor(CRAYON_COLORS.hover));
    bg.on('pointerout', () => bg.setHoverColor());
    onButtonClick(bg, () => this.showSettingsMenu(), 'menu');
    KeyboardNavigation.for(this).register(bg, { group: 'settings' });
    button.add([bg, label]);
  }

  private showSettingsMenu(): void {
    this.modalBack = () => this.hideModal();
    this.modalOverlay.removeAll(true);
    const shade = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.55);
    shade.setInteractive();
    onPrimaryClick(shade, () => { playSe('back'); this.hideModal(); });
    const panel = this.add.rectangle(640, 360, 500, 610, 0x242a33, 0.98);
    panel.setStrokeStyle(3, 0x758195, 0.9);
    panel.setInteractive();
    onPrimaryClick(panel, (pointer: Phaser.Input.Pointer) => pointer.event?.stopPropagation());
    const title = this.add.text(640, 86, this.uiText('Settings', '設定'), this.centerTextStyle(30, '#f8fafc'));
    title.setOrigin(0.5);
    const language = this.createButton(640, 148, 360, 42, this.languageButtonText(), () => {
      toggleLanguage();
      this.refreshLanguageAcrossScenes();
      this.showSettingsMenu();
    });
    const saves = saveMenuActions(this, () => this.hideModal(), () => this.showSettingsMenu());
    const save = this.createButton(640, 198, 360, 42, this.uiText('Save', 'セーブ'), saves.save);
    const saveQuit = this.createButton(640, 248, 360, 42, this.uiText('Save and Quit', 'セーブして終了'), saves.saveQuit);
    const load = this.createButton(640, 298, 360, 42, this.uiText('Load', 'ロード'), saves.load);
    const retry = this.createButton(640, 348, 360, 42, this.uiText('Retry Previous Battle', '直前の戦闘に再挑戦'), () => {
      this.showConfirmDialog(
        l('Retry the previous battle?', '直前の戦闘に再挑戦します。よろしいですか？'),
        () => this.retryBattle(),
      );
    }, this.canRetryAutoSave());
    const help = this.createButton(640, 398, 360, 42, this.uiText('Help', 'ヘルプ'), () => this.showHelpPage());
    const titleButton = this.createButton(640, 448, 360, 42, this.uiText('Return to Title', 'タイトルに戻る'), () => {
      this.showConfirmDialog(
        l('Return to title?', 'タイトルに戻ります。よろしいですか？'),
        () => this.returnToTitle(),
      );
    });
    const audio = this.createButton(640, 498, 360, 42, this.uiText('Audio', '音量設定'), () => openPanel(this, () => {
      this.modalOverlay.removeAll(true);
      this.modalBack = () => this.showSettingsMenu();
      this.modalOverlay.add(createAudioSettings(this, () => this.showSettingsMenu()));
    }));
    const close = this.createButton(640, 560, 180, 38, this.uiText('Close', '閉じる'), () => this.hideModal(), true, 'back');
    this.modalOverlay.add([shade, panel, title, language, save, saveQuit, load, retry, help, titleButton, audio, close]);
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
      const title = this.add.text(640, 135, this.uiText('Help', 'ヘルプ'), this.centerTextStyle(32, '#f8fafc'));
      title.setOrigin(0.5);
      const text = this.add.text(275, 180, SETTINGS_STATE.language === 'ja'
        ? [
            'HPが0になると倒れる。',
            '自分のEPはEPダメージで上昇する。最大値に達すると絶頂し、EPリセット下限まで下がる。',
            'エナジーはカード使用に消費する。コスト0カードはエナジー0でも使用できる。',
            cardTermDescription('block', RUN_STATE.relicIds.includes('livingClothes'), 'ja'),
            '山札が空の時にカードを引くと、捨て札をシャッフルして新しい山札にする。',
            '報酬でカードとレリックを現在のランに追加する。',
          ]
        : [
            'A combatant is defeated when their HP reaches zero.',
            'EP rises from damage. At max, an orgasm effect triggers and EP drops to the reserve value.',
            'Energy is spent to play cards. Cost 0 cards can be played at 0 energy.',
            cardTermDescription('block', RUN_STATE.relicIds.includes('livingClothes'), 'en'),
            'Deck, hand, and discard form the draw loop. If the deck is empty, discard is shuffled back.',
            'Rewards add cards and relics to the current run for later battles.',
          ], {
        fontFamily: GAME_FONT,
        fontSize: '18px',
        color: '#e5edf7',
        wordWrap: { width: 730, useAdvancedWrap: true },
        lineSpacing: 8,
      });
      const back = this.createButton(640, 590, 220, 42, this.uiText('Back', '戻る'), () => this.showSettingsMenu(), true, 'back');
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
    const label = this.add.text(0, 0, getLabelText(), this.centerTextStyle(17, '#f8fafc'));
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
      const title = this.add.text(640, 285, this.uiText('Confirm', '確認'), this.centerTextStyle(28, '#f8fafc'));
      title.setOrigin(0.5);
      const body = this.add.text(640, 350, localize(message), {
        fontFamily: GAME_FONT,
        fontSize: '20px',
        color: '#e5edf7',
        align: 'center',
        wordWrap: { width: 480, useAdvancedWrap: true },
      });
      body.setOrigin(0.5);
      const yes = this.createButton(545, 430, 150, 42, this.uiText('Yes', 'はい'), onConfirm);
      const no = this.createButton(735, 430, 150, 42, this.uiText('No', 'いいえ'), () => this.showSettingsMenu(), true, 'back');
      this.modalOverlay.add([shade, panel, title, body, yes, no]);
      this.modalOverlay.setVisible(true);
    });
  }

  private retryBattle(): void {
    const autoSave = retryableBattleAutoSave(RUN_STATE, 'afterBattle');
    if (!autoSave) return;
    restoreRunState(autoSave.run);
    startScreen(this, 'BattleScene', { resumeState: autoSave.sceneState, bgm: autoSave.bgm }, ['BattleScene']);
  }

  private canRetryAutoSave(): boolean {
    return Boolean(retryableBattleAutoSave(RUN_STATE, 'afterBattle'));
  }

  private persistPreviousBattleVitals(): void {
    if (!this.scene.isActive('BattleScene') && !this.scene.isPaused('BattleScene')) return;
    const battleScene = this.scene.get('BattleScene') as Phaser.Scene & { persistRunVitals?: () => void };
    battleScene.persistRunVitals?.();
  }

  private returnToTitle(): void {
    resetRunState();
    startScreen(this, 'TitleScene', undefined, ['BattleScene']);
  }

  private goBack(): void {
    playSe(this.modalOverlay?.visible ? 'back' : 'menu');
    if (this.modalOverlay?.visible) (this.modalBack ?? (() => this.hideModal()))();
    else this.showSettingsMenu();
  }

  private hideModal(): void {
    this.modalBack = undefined;
    this.modalOverlay.removeAll(true);
    this.modalOverlay.setVisible(false);
  }

  private createTooltip(): void {
    this.tooltip = new TipPanel(this, () => ({
      eventBattleId: RUN_STATE.eventBattleId,
      orgasms: RUN_STATE.playerOrgasmCount, carryBlock: RUN_STATE.relicIds.includes('livingClothes'),
      consumptionBonus: status => relicStatusConsumptionBonus(RUN_STATE, status),
    }));
    this.tooltip.setDepth(6500);
    this.tooltip.setVisible(false);
  }

  private showTooltip(text: string, x: number, y: number, above = false, term?: string): void {
    this.relayedTooltip = false;
    this.tooltip.show(text, relatedTipCards(term));
    this.tooltip.place(x, y, above);
  }

  private showBattleTooltip(payload: { text: string; x: number; y: number; term?: string }): void {
    // BattleScene already applied the hover delay before relaying this Tips.
    this.showTooltip(payload.text, payload.x, payload.y, false, payload.term);
    this.relayedTooltip = true;
  }

  private visitRelayedTooltip(pointer: Phaser.Input.Pointer): void {
    if (this.relayedTooltip) this.tooltip.visit(pointer.x, pointer.y);
  }

  private hideRelayedTooltip(): void {
    if (this.relayedTooltip) this.hideTooltip();
  }

  private hideTooltip(): void {
    this.tooltipHover.cancel();
  }
}
