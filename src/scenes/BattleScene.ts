import { encounterPool } from '../models/encounter';
import { relicGrid } from '../models/relicLayout.mjs';
import { BattleReactions } from '../ui/battleReactions';
import { AutomaticReactions } from '../ui/automaticReactions';
import { cardX, handCenter as HAND_CENTER_X } from '../models/reactionGuards';
import { chooseReaction, idleReactionPool, headTouchBubble, portraitTouchValues, reactionLine } from '../models/reactions';
import { REACTION_UI, SILENT_REACTION } from '../data/reactions';
import type { ReactionBubble } from '../models/types';
import { logical } from '../models/renderResolution';
import { edgingRule, isRubCard, recordEdging, type EdgingProgress } from '../models/edging';
import { heldEpTotal, resizeHeldEp, holdExcess, releasedEp, HOLD_PULSE_MS, type EpHold, type EpPortion } from '../models/epHold';
import { closeMenuPage, openMenuPage } from '../ui/menuPage';
import { openMenuConfirmation } from '../ui/menuConfirmation';
import { isNavigationInProgress, startScreen } from '../ui/navigation';
import { playTurnRewind, retryWithRewind } from '../ui/turnRewind';
import { PeakPlayback, PresentationSkip } from '../ui/presentationSkip';
import { isControlKeyHeld } from '../ui/gameSpeed';
import { playSe, repeatSe, loopIntentSe, type IntentSoundHistory } from '../platform/soundEffects';
import { BLOCK_SOUND_GAP_MS, SE_MIX, ENEMY_SELECTION_SOUNDS, REPEAT_INTENT_UNTIL_APPLIED, STATUS_TRIGGER_SOUNDS, STATUS_REMOVAL_SOUNDS, impactSound, intentAttackSound, intentSound } from '../data/soundEffects';
import { passiveCardEpBonus } from '../models/passiveEffects';
import { STATUS_TIP_COLOR, TipPanel } from '../ui/tipPanel';
import { BattleLogPaper } from '../ui/battleLogPaper';
import { battleBgm } from '../models/bgm';
import { openAudioSettings } from '../ui/audioSettings';
import { BGM } from '../platform/bgm';
import { ComboRelics, connectedTargets, connectedParts, canRepeatSequence, canCopyCard, targetOccupancyFailure, type ComboEvent, type ComboAction } from '../models/comboRules';
import { CardTacticsOverlay, type InspectionPose } from '../ui/cardTactics';
import { animateCardTransformation } from '../ui/cardTransformation';
import { setTargetAlpha } from '../ui/targetFade';
import { CARD_TACTICS_UI } from '../data/cardTacticsUi';
import { choiceEffects, growUnchosenEffects, cardInstanceDefinition, transformCandidates, tacticSounds } from '../models/cardTactics';
import { reportStorageError } from '../models/storageErrors';
import { statusApplicationVisual } from '../models/statusApplicationVisual';
import { RibbonHud } from '../ui/ribbonHud';
import { EpHeartBudget } from '../models/epHeartMotion';
import { epHeartCountsByOrigin, flyEpHearts, portraitEpOrigin, portraitEpOriginKeys, PortraitSigil, preloadEpEffects, type EpHeartFlight } from '../ui/epHeartEffect';
import { EP_HEART_EFFECT, PORTRAIT_SIGIL_EFFECT, PORTRAIT_OVERLAY_STYLE } from '../data/epPresentation';
import { RIBBON_HUD } from '../data/ui';
import { BATTLE_ACTION_TIMING } from '../data/battlePresentation';
import { BlockEffects } from '../ui/blockEffects';
import { createDataIcon } from '../ui/dataIcon';
import { attachStatusIcon, StatusIconLayout } from '../ui/statusIconMotion';
import { statusTipCount } from '../models/iconImage';
import { playRelicActivation } from '../ui/relicActivation';
import { CardSelectionGlow, EnemySelectionGlow, flashRejectedSource, addTutorialHalo } from '../ui/selectionGlow';
import { blockImpact } from '../models/blockImpact';
import { settingsButton } from '../ui/menuButton';
import { onPrimaryClick, onButtonClick, installPointerBack, emitPrimaryClick } from '../ui/pointerActions';
import { handSmokePipeline } from '../ui/handSmokePipeline';
import { createHandBackground, preloadHandBackground } from '../ui/handBackground';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from '../ui/layout';
import { bindPortraitHover, ignorePortraitHoverOcclusion } from '../ui/portraitHover';
import { bindPortraitTouch, portraitReactionTarget } from '../ui/portraitTouch';
import type { PortraitTouchBOrigin, PortraitTouchHit } from '../models/portraitTouch';
import { PORTRAIT_TOUCH } from '../data/portraitTouch';
import { BATTLE_EFFECT_FONT, GAME_FONT } from '../ui/fonts';
import { StatusLabels, statusLabelAnchor } from '../ui/statusLabels';
import { enemySpriteAssets, commonBattleSprites } from '../models/sceneAssets';
import { characterPortraitAssets, portraitGalleryId } from '../models/portraitAssets';
import { PortraitLoading } from '../models/portraitLoading';
import { portraitEffectPreloadIds } from '../models/portraitPreload';
import { PortraitSelection } from '../models/portraitSelection';
import { PORTRAIT_FACTORS } from '../data/portraitFactors';
import { CHARACTER_PORTRAIT_CARD_ALIASES } from '../data/characterPortraits';
import { preloadBattleBackgrounds, addBattleBackground } from '../ui/battleBackground';
import { playBattleEntrance } from '../ui/battleEntrance';
import { bindPortraitIdleMotion } from '../ui/portraitIdleMotion';
import { PortraitActionMotion } from '../ui/portraitActionMotion';
import { createPortraitMenuStats } from '../ui/portraitMenuStats';
import { TUTORIAL_TIPS } from '../data/tutorialTips';
import { TutorialTips } from '../ui/tutorialTips';
import type { TutorialEnemyState } from '../data/tutorialTips';
import { CrayonPatch, CRAYON_COLORS, paintBehindLabel } from '../ui/crayon';
import { EndTurnPaint } from '../ui/endTurnPaint';
import { preloadCrayonMaterial } from '../ui/crayonMaterial';
import { addPlayerPortrait, PortraitTransition, bringPlayerPortraitForward } from '../ui/playerPortrait';
import { PortraitOverlay } from '../ui/portraitOverlay';
import { overlayRules, statusDamageOrgasmRule, type ActionOverlayHits } from '../models/portraitOverlay';
import { PortraitFlash } from '../ui/portraitFlash';
import { ConversationWindow, preloadConversationAssets } from '../ui/conversation';
import { battleLogColor } from '../ui/battleLogStyle';
import { EVENT_BATTLES } from '../data/eventBattles';
import { effect as makeEffect } from '../data/effectBuilders';
import { energyRecovery, receivedEpDamage, recordHpDrain, turnStartDrawAllowed } from '../models/statusRestrictions';
import { statusChanges, statusNoticeKind } from '../models/statusChanges';
import { ENEMY_INTENT_TEXT, ENEMY_INTENT_COLORS, PLAYER_STATUS_HUD_LAYOUT, RELIC_HUD_LAYOUT, ICON_HUD_LAYOUT, CARD_HOVER } from '../data/ui';
import { USER_SETTINGS } from '../models/userSettings';
import { cardHoverPose, nextCardHoverLevel } from '../models/cardHover';
import { installEndTurnPrompt } from '../ui/endTurnPrompt';
import { CardInspection } from '../ui/cardInspection';
import { StatusRuntime, sharedEpRecipients, sharedStatusTurns, syncSharedStatuses, blocksTurnStartEpRecovery, statusTargetAllowed } from '../models/statusRuntime';
import { KeyboardNavigation, type Direction, type NavigationItem } from '../ui/keyboardNavigation';
import { statusInitialFreeStacks, statusStacksPerEnergy } from '../models/statusConsumption';
import Phaser from 'phaser';
import { cardDescriptionLines, cardTermDescription, statusTipDescription, type CardTerm } from '../models/cardDescription';
import { bindCardTermHover } from '../ui/cardTermHover';
import { renderCardText } from '../ui/cardText';
import { CARD_WIDTH, CARD_HEIGHT, createCardShell, fitCardName } from '../ui/cardPresentation';
import { HAND_REST_Y, handPose, flyCard, cardBurst } from '../ui/cardMotion';
import { populatePileBrowser } from '../ui/pileBrowser';
import { HoverTooltip } from '../ui/hoverTooltip';
import { setPunctuationAwareWordWrap, TOOLTIP_LAYOUT } from '../ui/textLayout';
import { BODY_PART_TOKENS, bodyPartDefaultName, bodyPartName, bodyPartStatPart, isBodyPartToken, type BodyPartNameLevel, type BodyPartToken } from '../data/bodyParts';
import { blockingCardRestriction, cardRejectionSources } from '../models/statusRestrictions';
import type { CardCategoryRestriction } from '../models/types';
import { restrictionText, cardCategoryColor } from '../data/cardCategories';
import { CARD_DEFINITIONS, createDeckDefinitions } from '../data/cards';
// DEBUG_MODE_START
import { installBattleAudioMonitor } from '../debug/battleAudio';
import { appendDebugSettingsButtons, debugEncounterThreat, installDebugTurnRewind } from '../debug/debugMode';
// DEBUG_MODE_END
import { ENCOUNTER_RULES, ENEMY_AFTERSHOCKS_OVERLOAD, ENEMY_DEFINITIONS, ENEMY_ORGASM_AFTERSHOCKS_INTENT } from '../data/enemies';
import { ENEMY_SPRITES } from '../data/enemySprites';
import { DAMAGE_SPRITE_EFFECTS } from '../data/sprites';
import { preloadSprites, ensureSprites, createSpriteAnimations, playSpriteEffect } from '../ui/sprites';
import { peakJoinChance, resolveQuoteReaction, QUOTE_REACTION_EVENT, rankOfHit } from '../models/quoteReaction';
import { actingPool, epQuoteValues, holdApproachPool, holdApproachRole, quoteRole } from '../models/quoteActing';
import { globalFlavorEntries } from '../data/flavorCatalog';
import { PLAYER_DEFINITION, PLAYER_PORTRAIT, TURN_START_DRAW_COUNT, TURN_START_EP_RECOVERY } from '../data/player';
import { RELIC_DEFINITIONS } from '../data/relics';
import { chainStatusToApply, fatalChainPeak, nextChainStatus, OrgasmPresentation } from '../models/orgasmPresentation';
import { idleOrgasmRelicApplications, relicEpDamageTakenMultiplier, relicTextReplacements, isOrgasmIntervalDue, relicStatusConsumptionBonus } from '../models/relicRules';
import { relatedTipCards, relicTipDescription, type InlineTip } from '../models/tipTerms';
import { intentTipDescription, type ChanceRule, type IntentEffectPreview } from '../models/intentTips';
import { epHoldTip, type DamageTrace } from '../models/damageTrace';
import { raisedGroupStatus, sensitivityMultiplier, STATUS_DESCRIPTIONS, sensitivityStatusId, statusTriggersForTiming, type SensitivityLevel } from '../data/statuses';
import { Enemy, Player } from '../models/Combatants';
import { evaluateConditions, playerStateValues } from '../models/conditions';
import { normalDefeatConversation } from '../models/defeatConversation';
import { Deck } from '../models/Deck';
import { enemyBottomLift, enemyDisplayScale, enemyRestLeft, enemySlot } from '../models/enemyLayout';
import { resolveEnemySpriteKey } from '../models/enemySprites';
import { localizeGameText as localize } from '../models/gameText';
import { SETTINGS_STATE, text as l, toggleLanguage, type Language, type LocalizedText } from '../models/localization';
import { RUN_STATE, previousEncounter, currentEncounterThreat, resetRunState, saveRunVitals, setCurrentEncounterEnemyIds, type SavedBattleLogEntry } from '../models/RunState';
import { hasDefeatMark, defeatMarkTip } from '../models/defeat';
import { snapshotRunState, restoreRunState, sensitivityLevelForProgress } from '../models/RunState';
import { retryableBattleAutoSave, RUN_SAVES } from '../models/runSaves';
import { BattleTurnHistory } from '../models/battleTurnHistory';
import type { BattleSceneSaveState, PlayerBattleSnapshot } from '../models/battleSave';
import { BattleVoice } from '../platform/battleVoice';
import {
  ORGASM_BASE_FLASH_COUNT, ORGASM_FLASH_CYCLE_DURATION, ORGASM_FLASH_STEP_DURATION,
  PEAK_RISE_DURATION, extraPeakCycle, peakRiseHead, peakRiseTail,
} from '../models/peakTiming';
import { TURN_START_VOICE_STATUSES, type VoiceEvent } from '../data/voices';
import type { VoiceFacts } from '../models/voiceSelection';
import { saveMenuActions } from './SaveLoadScene';
import { captureSavePreview } from '../ui/savePreview';
import { EFFECT_TIMINGS, EP_DAMAGE_PARTS, FLAVOR_EVENTS } from '../models/types';
import type {
  AttackAttribute,
  BattleFlavorEvent,
  BattleFlavorEntry,
  BattleFlavorLine,
  BattleLogKind,
  BattleEventContext,
  CardDefinition,
  CardInstance,
  ConditionTarget,
  EffectDefinition,
  EffectTiming,
  EnemyDeathCause,
  EnemyDeathNarration,
  EnemyDefinition,
  EnemyIntent,
  EnemyReactionRule,
  EnemySpriteDefinition,
  EpDamagePart,
  RelicDefinition,
  RelicTriggerDefinition,
  StatusDefinition,
  StatusEffect,
  StatusTriggerDefinition,
} from '../models/types';

const IMPORTANT_LOG_PAUSE_MS = 1000;

const STATUS_REMOVAL_TRANSITIONS: Partial<Record<StatusEffect, StatusEffect>> = {
  MultipleOrgasms: 'OrgasmsHell',
  OrgasmsHell: 'MultipleOrgasmsTorture',
};

type BlockImpact = ReturnType<typeof blockImpact>;

type CardView = {
  usabilityEnemy?: Enemy;
  previewTargets: ReadonlySet<Enemy>;
  automaticTargeting: boolean;
  queueBadge?: Phaser.GameObjects.Text;
  selectionGlow: CardSelectionGlow;
  card: CardInstance;
  container: Phaser.GameObjects.Container;
  hitArea: Phaser.GameObjects.Rectangle;
  costText: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
  effectText: Phaser.GameObjects.Container;
  baseX: number;
  baseY: number;
  ready: boolean;
};

type CardEffectSegment = {
  text: string;
  bold?: boolean;
  color?: string;
  term?: CardTerm;
};

type IntentSegment = CardEffectSegment & { sizeKey?: keyof typeof ENEMY_INTENT_TEXT; startsSelf?: boolean };

type CardEffectLine = CardEffectSegment[];

type IndexedRelicTrigger = {
  relic: RelicDefinition;
  trigger: RelicTriggerDefinition;
};

type IndexedStatusTrigger = {
  status: StatusEffect;
  definition: StatusDefinition;
  trigger: StatusTriggerDefinition;
  owner: Player | Enemy;
};

type StatusTriggerRunOptions = {
  skipEffectKinds?: ReadonlySet<EffectDefinition['kind']>;
};

type BattleEventContextInput = Partial<BattleEventContext> & Pick<BattleEventContext, 'source'>;

type OrgasmRelicHit = { enemy: Enemy; effect: EffectDefinition; amount: number; context: BattleEventContext };

type EffectExecutionResult = {
  overlayHits?: ActionOverlayHits;
  // Runtime-only notification after chance/target checks and successful application; never used by previews.
  onApplied?: (context: BattleEventContext) => void;
  messages: string[];
  causedPlayerOrgasm: boolean;
  damagedEnemies: Map<Enemy, number>;
};

type AddCardsToHandResult = {
  count: number;
  cardName?: LocalizedText;
};

type StatusApplicationResult = {
  label: string;
  appliedStatus?: StatusEffect;
  upgradeFrom?: StatusEffect;
  upgradeTo?: StatusEffect;
  changed: boolean;
};

type EnemyDefeatCauseContext = {
  cause: EnemyDeathCause;
  context: BattleEventContext;
  statuses: StatusEffect[];
  intent?: EnemyIntent;
};

type BattleLogEntry = SavedBattleLogEntry;

type HudBars = {
  hpBg: Phaser.GameObjects.Rectangle;
  hpFill: Phaser.GameObjects.Rectangle;
  hpText: Phaser.GameObjects.Text;
  ribbon: RibbonHud;
  epBg: Phaser.GameObjects.Rectangle;
  epFill: Phaser.GameObjects.Rectangle;
  epText: Phaser.GameObjects.Text;
  epMaxText: Phaser.GameObjects.Text;
  epReserveFill: Phaser.GameObjects.Rectangle;
  hasEp: boolean;
  hpX: number;
  hpY: number;
  epX: number;
  epY: number;
};

type EnemyOpaqueBounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
};

type EnemyVisualLayout = {
  areaY: number;
  bodyOffsetY: number;
  bounds: EnemyOpaqueBounds;
  shadowY: number;
  shadowWidth: number;
  shadowHeight: number;
  hitAreaX: number;
  hitAreaY: number;
  hitAreaWidth: number;
  hitAreaHeight: number;
  hudY: number;
  barY: number;
  statusY: number;
  intentY: number;
  effectOffsetX: number;
  effectOffsetY: number;
};


type EnemyView = {
  defeatMotion?: Promise<void>;
  enemy: Enemy;
  displayName: string;
  visual?: EnemySpriteDefinition;
  displayedIntent: EnemyIntent;
  baselineY: number;
  shadow: Phaser.GameObjects.Ellipse;
  idleMotionLayer: Phaser.GameObjects.Container;
  hitArea: Phaser.GameObjects.Rectangle;
  clickArea: Phaser.GameObjects.Rectangle;
  area: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite;
  hudText: Phaser.GameObjects.Text;
  bars: HudBars;
  statusIcons: Phaser.GameObjects.Container;
  intentText: Phaser.GameObjects.Container;
  baseX: number;
  baseY: number;
  effectOffsetX: number;
  effectOffsetY: number;
};

const HAND_Y = HAND_REST_Y;
const MAX_HAND_SIZE = 10;
const BAR_WIDTH = 190;
const BAR_HEIGHT = 16;
const ORGASM_CONTINUOUS_PLAYER_HP_DAMAGE_LIMIT = 10;
const ORGASM_CONTINUOUS_ONE_FLASH_THRESHOLD = 5;
const ORGASM_CONTINUOUS_STEP_DURATION = 200;
const ORGASM_CONTINUOUS_SPEED_MULTIPLIER = 1.1;
const ORGASM_CONTINUOUS_MIN_STEP_DURATION = 24;
const EP_FILL_COLOR = 0xf28ac6;
const EP_RESERVE_COLOR = 0x6f0f3b;
export const PLAYER_VISUAL_X = 145;
export const PLAYER_VISUAL_Y = PLAYER_STATUS_HUD_LAYOUT.y + PLAYER_STATUS_HUD_LAYOUT.iconSize / 2;
export const PLAYER_VISUAL_SCALE = PLAYER_PORTRAIT.battleScale;
const PORTRAIT_SCREEN_REGION = { x: 0, y: PLAYER_VISUAL_Y, width: PLAYER_VISUAL_X * 2, height: SCREEN_HEIGHT - PLAYER_VISUAL_Y };

export function overlayFallbackPoint(point: { x: number; y: number }, visualY = PLAYER_VISUAL_Y) {
  return {
    x: (point.x - 0.5) * PORTRAIT_SCREEN_REGION.width / PLAYER_VISUAL_SCALE,
    y: (PLAYER_VISUAL_Y + point.y * PORTRAIT_SCREEN_REGION.height - visualY) / PLAYER_VISUAL_SCALE,
  };
}
// Screen-space anchor from the original placeholder; independent of portrait placement and pose.
export const PLAYER_EFFECT_X = 145;
export const PLAYER_EFFECT_Y = 456;

export class BattleScene extends Phaser.Scene {
  private resumeState?: BattleSceneSaveState;
  private turnHistory!: BattleTurnHistory;
  private rewinding = false;
  private peakPlayback?: PeakPlayback;
  private peakFromCard = false;
  private quoteHit?: { rank: number; stored: boolean; nextFlash?:number };
  private previousActingQuote?: string;
  private shownDefeatedSilence = false;
  private readonly beginSkip = (voiceWait = false, listen = true) => new PresentationSkip(this,
    () => !this.rewinding && !this.conversation && !this.isModalOpen() && !this.logHistoryMode, voiceWait, listen);
  private retryRewind = false;
  private rngState = 1;
  private readonly battleRandom = (): number => {
    this.rngState = (Math.imul(this.rngState, 1664525) + 1013904223) >>> 0;
    return this.rngState / 0x100000000;
  };
  private conversation?: ConversationWindow;
  private tutorialTips?: TutorialTips;
  private completedTurnEvents = new Map<number, number>();
  private overlayStatusesThisTurn = new Set<StatusEffect>();
  private defeatedEnemyPresented = new Set<Enemy>();
  private comboRelics = new ComboRelics();
  private comboActions: ComboAction[] = [];
  private flushingComboActions = false;
  private cardEpTotals?: { player: number; enemy: number };
  private handSelectionEligible?: (card: CardInstance) => boolean;

  private queueComboEvent(event: ComboEvent): void {
    this.comboActions.push(...this.comboRelics.dispatch(event, this.player.relicIds.map(id => RELIC_DEFINITIONS[id]).filter(Boolean)));
  }

  private async flushComboActions(result: EffectExecutionResult): Promise<void> {
    if (this.flushingComboActions || !this.comboActions.length) return;
    this.flushingComboActions = true;
    try {
      while (this.comboActions.length && !this.player.isDefeated && this.sys.isActive()) {
        const { relic, effect, randomEnemy, flavorBatch } = this.comboActions.shift()!;
        const enemies = this.enemies.filter(enemy => !enemy.isDefeated && enemy.maxEp > 0);
        const selectedEnemy = randomEnemy ? enemies[Math.floor(this.battleRandom() * enemies.length)] : undefined;
        if (randomEnemy && !selectedEnemy) continue;
        const context = this.battleEventContext({
          source: 'relic', damageOrigin: 'relic', sourceName: localize(relic.name), relic, actor: this.player, selectedEnemy,
        });
        let announced = false;
        this.mergeEffectExecutionResult(result, await this.executeEffects([effect], context, appliedContext => {
          if (announced || appliedContext.source !== 'relic' || appliedContext.relic?.id !== relic.id) return;
          announced = true;
          this.pulseRelicIcons([relic.id]);
          if (flavorBatch?.announced) return;
          if (flavorBatch) flavorBatch.announced = true;
          this.addFlavorEvent(relic.flavors, FLAVOR_EVENTS.Relic.Trigger, context);
        }));
      }
    } finally { this.flushingComboActions = false; }
  }

  private epDamageDepth = 0;
  private resolvingCardSelfEpDamage = false;
  private defeatFromCardSelfDamage = false;
  private epDamageResult?: EffectExecutionResult;
  private sharedEpDamageDepth = 0;
  private pendingSharedEpDamage: { target: Player | Enemy; amount: number; context: BattleEventContext; result: EffectExecutionResult }[] = [];
  private orgasmPresentation?: OrgasmPresentation;
  private afterEpReset?: (() => Promise<void>)[];
  private startOrgasmRelicDamage?: () => void;
  private statusRuntime = new StatusRuntime();
  private player!: Player;
  private voice?: BattleVoice;
  private voiceTurn: NonNullable<BattleSceneSaveState['voiceTurn']> = {paid:0, hpDamage:0};
  private voiceConnectionAdded = false;
  private intentAudio?: { stop: () => void; untilApplied: boolean };
  private voiceCardId?: string;
  private victoryVoice?: string;
  private enemy!: Enemy;
  private enemies: Enemy[] = [];
  private enemyViews: EnemyView[] = [];
  private dimmedPreview?: ReadonlySet<Enemy>;
  private enemyHitColorTimers = new WeakMap<EnemyView['body'], Phaser.Time.TimerEvent>();
  private enemyDefeatCauses = new Map<Enemy, EnemyDefeatCauseContext>();
  private narratedEnemyDefeats = new WeakSet<Enemy>();
  private enemyLinkedCards = new WeakMap<CardDefinition, Enemy>();
  private enemyLinkCleanups = new WeakMap<Enemy, Promise<void>>();
  private enemyOrgasmsThisBattle = 0;
  private enemyOrgasmDrains?: { enemy: Enemy; animation: Promise<void> }[];
  private hpDrainLogBatch?: Map<Enemy, number>;
  private selectedEnemyIndex = 0;
  private deck!: Deck;

  private portraitHovered = false;
  private portraitTouchBusy = false;
  private reactions?: BattleReactions;
  private autoReactions?: AutomaticReactions;
  private touchBubble?: ReactionBubble;
  private dormantSigilTouchCount = 0;
  private arousedSigilTouchCount = 0;
  private bodyTouchCount = 0;
  private headTouchCount = 0;
  private playerArea!: Phaser.GameObjects.Container;
  private playerEntranceArea!: Phaser.GameObjects.Container;
  private syncIdleMotion?: () => void;
  private portraitMotion?: PortraitActionMotion;
  private playerBody!: Phaser.GameObjects.Sprite;
  private portraitSigil?: PortraitSigil;
  private playerPortraitFlash!: PortraitFlash;
  private blockEffects!: BlockEffects;
  private playerPortraitTransition!: PortraitTransition;
  private portraitOverlay!: PortraitOverlay;
  private portraitSelection?: PortraitSelection;
  private portraitLoading?: PortraitLoading;
  private currentPortraitId?: string;
  private enemyArea!: Phaser.GameObjects.Container;
  private enemyBody!: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite;
  private reticle!: Phaser.GameObjects.Graphics;
  private enemySelectionGlow?: EnemySelectionGlow;
  private reticlePulse = { offset: 0 };

  private playerHud!: Phaser.GameObjects.Text;
  private enemyHud!: Phaser.GameObjects.Text;
  private playerStatusIcons!: Phaser.GameObjects.Container;
  private enemyStatusIcons!: Phaser.GameObjects.Container;
  private relicIcons!: Phaser.GameObjects.Container;
  private playerBars!: HudBars;
  private enemyBars!: HudBars;
  private energyPanel!: CrayonPatch;
  private energyText!: Phaser.GameObjects.Text;
  private energyMaxText!: Phaser.GameObjects.Text;
  private endTurnButton!: Phaser.GameObjects.Container;
  private endTurnButtonBg!: EndTurnPaint;
  private endTurnButtonLabel!: Phaser.GameObjects.Text;
  private turnOverlay?: ReturnType<typeof createHandBackground>;
  private deckPileText!: Phaser.GameObjects.Text;
  private handPileText!: Phaser.GameObjects.Text;
  private discardPileText!: Phaser.GameObjects.Text;
  private exhaustedPileText!: Phaser.GameObjects.Text;
  private pileOverlay!: Phaser.GameObjects.Container;
  private cardInspection?: CardInspection;
  private hoverRelease?: Phaser.Time.TimerEvent;
  private transferredHoverUid?: string;
  private intentText!: Phaser.GameObjects.Container;
  private logPanel!: Phaser.GameObjects.Container;
  private logPaper!: BattleLogPaper;
  private logHitArea!: Phaser.GameObjects.Rectangle;
  private logResizeHandle!: Phaser.GameObjects.Rectangle;
  private logTextObjects: Phaser.GameObjects.Text[] = [];
  private readonly logLayout = { height: 348, topPadding: 10, bottomMargin: 14, entryGap: 4, lineHeight: 20 };
  private logMeasureText!: Phaser.GameObjects.Text;
  private readonly logMeasurements = new WeakMap<BattleLogEntry, { language: Language; height: number; blank: boolean }>();
  private logScrollbar!: Phaser.GameObjects.Rectangle;
  private battleLogs: BattleLogEntry[] = [];
  private nextBattleLogId = 1;
  private logHistoryMode = false;
  private logScrollOffset = 0;
  private statusTooltip!: TipPanel;
  private tooltipHover!: HoverTooltip;
  private statusTooltipStatus?: StatusEffect;
  private statusTooltipOwner?: Phaser.GameObjects.Container;
  private resultOverlay!: Phaser.GameObjects.Container;
  private modalOverlay!: Phaser.GameObjects.Container;
  private modalBack?: () => void;
  private statusLabels?: StatusLabels<Player | Enemy>;
  private settingsButtonBg?: CrayonPatch;
  private cardTactics?: CardTacticsOverlay;
  private handSelection?: (uid: string) => void;
  private handSelectionUids = new Set<string>();
  private relicsByTiming = new Map<EffectTiming, IndexedRelicTrigger[]>();
  private relicIconViews = new Map<string, Phaser.GameObjects.Container>();
  private statusIconViews = new WeakMap<Phaser.GameObjects.Container, Map<StatusEffect, Phaser.GameObjects.Container>>();
  private enemyAttackAnimationBoostCounts = new WeakMap<Enemy, number>();
  private enemyAttackAnimationOriginalTimeScales = new WeakMap<Enemy, number>();

  private cardViews = new Map<string, CardView>();
  private hoveredCardUid?: string;
  private exitingCardUids = new Set<string>();
  private _handInputLocked = false;
  private get handInputLocked(): boolean { return this._handInputLocked; }
  private set handInputLocked(value: boolean) {
    if (this._handInputLocked === value) return;
    this._handInputLocked = value; this.refreshSaveMenuAvailability();
  }
  private _isAnimating = false;
  private get isAnimating(): boolean { return this._isAnimating; }
  private set isAnimating(value: boolean) {
    if (this._isAnimating === value) return;
    this._isAnimating = value; this.refreshSaveMenuAvailability();
  }
  private _isGameOver = false;
  private get isGameOver(): boolean { return this._isGameOver; }
  private set isGameOver(value: boolean) {
    if (this._isGameOver === value) return;
    this._isGameOver = value; this.refreshSaveMenuAvailability();
  }
  private _isPlayerTurn = false;
  private get isPlayerTurn(): boolean { return this._isPlayerTurn; }
  private set isPlayerTurn(value: boolean) {
    if (this._isPlayerTurn === value) return;
    this._isPlayerTurn = value; this.refreshSaveMenuAvailability();
  }
  private canEndTurn = false;
  private queuedCards: { uid: string; definition: CardDefinition; selected: Enemy; target?: Enemy }[] = [];
  private endTurnQueued = false;
  private hasPlayableHandCard = true;
  private playerOrgasmBarOverride = false;
  private enemyOrgasmBarOverride = false;
  private playerEpFillProtectionCount = 0;
  private enemyEpFillProtectionCount = 0;
  private playerEpReserveOverride = false;
  private epHold?: EpHold;
  private edgingProgress!: EdgingProgress;
  private playerEpReserveValue = 0;
  private retainPlayerBlockThisTurn = false;
  private hasRenderedHud = false;
  private cardsPlayedThisTurn = 0;
  private lastPortraitCardId?: string;
  private lastPlayedCardId?: string;
  private playerOrgasmsThisCycle = 0;
  private playerOrgasmNextFlashCount = ORGASM_BASE_FLASH_COUNT;
  private isResolvingCardEffects = false;
  private deferCardPreviewUpdates = false;
  private deferEnemyIntentPreviewUpdates = false;

  constructor() {
    super('BattleScene');
  }

  private openingConversation?: string;

  init(data: { retryRewind?: boolean; openingConversation?: string; resumeState?: BattleSceneSaveState; turnHistory?: BattleTurnHistory; initialRngState?: number; freshRun?: boolean; bgm?: string | null } = {}): void {
    this.retryRewind = !!data.retryRewind;
    this.rewinding = !!data.turnHistory || this.retryRewind;
    this.initialBgm = data.bgm;
    this.restartBgm = data.bgm !== undefined && !data.turnHistory;
    // A fresh run must not inherit event-battle state restored by a previously loaded save.
    if (data.freshRun) resetRunState();
    const resumeState = data.freshRun ? undefined : data.resumeState;
    this.edgingProgress = { holds: 0, releases: 0, cardHolds: 0, ...RUN_STATE.edgingProgress };
    this.epHold = resumeState?.epHold ? structuredClone(resumeState.epHold) : undefined;
    this.resumeState = resumeState;
    this.turnHistory = data.turnHistory ?? new BattleTurnHistory();
    // A regular load starts a new timeline at the exact saved position.
    if (!data.turnHistory && resumeState) {
      this.turnHistory.record({ run: snapshotRunState(), sceneState: structuredClone(resumeState), bgm: data.bgm });
    }
    this.openingConversation = resumeState ? undefined : data.openingConversation;
    if (!resumeState) RUN_SAVES.invalidateRetry();
    const rngSeed = resumeState?.rngState ?? data.initialRngState ?? ((Math.random() * 0xffffffff) >>> 0);
    this.rngState = rngSeed || 1;
  }

  private initialBgm?: string | null;
  private restartBgm = false;
  private preparedEnemies: Enemy[] = [];

  preload(): void {
    preloadCrayonMaterial(this);
    preloadEpEffects(this);
    preloadHandBackground(this);
    let encounterThreat = currentEncounterThreat();
    // DEBUG_MODE_START
    encounterThreat = debugEncounterThreat(encounterThreat);
    // DEBUG_MODE_END
    void BGM.play(this.initialBgm !== undefined ? this.initialBgm : battleBgm(RUN_STATE.stage, encounterThreat, RUN_STATE.eventBattleId), this.restartBgm);
    this.preparedEnemies = this.createEncounterEnemies(encounterThreat);
    this.enemies = this.preparedEnemies;
    this.restorePlayerForBattle();
    this.restoreSavedCombatants();
    this.playerEpReserveValue = Phaser.Math.Clamp(RUN_STATE.playerEpReserveValue, 0, this.playerEffectiveMaxEp());
    this.lastPortraitCardId = undefined;
    this.lastPlayedCardId = undefined;
    this.portraitHovered = false;
    this.portraitSelection = new PortraitSelection(Object.keys(characterPortraitAssets), PORTRAIT_FACTORS, Math.random, CHARACTER_PORTRAIT_CARD_ALIASES);
    this.currentPortraitId = this.portraitSelection.select(this.playerPortraitContext());
    const event = RUN_STATE.eventBattleId ? EVENT_BATTLES[RUN_STATE.eventBattleId] : undefined;
    preloadConversationAssets(this, [
      ...(this.openingConversation ? [this.openingConversation] : []),
      ...(event?.battleStartConversationId ? [event.battleStartConversationId] : []),
      ...(event?.beforeDrawEvents ?? []).flatMap(entry => entry.conversationId ? [entry.conversationId] : []),
    ]);
    preloadBattleBackgrounds(this, RUN_STATE.stage, RUN_STATE.eventBattleId);
    preloadSprites(this, [
      ...this.portraitSelection.preloadIds(this.playerPortraitContext()).map(id => characterPortraitAssets[id]),
      ...enemySpriteAssets(this.preparedEnemies.map(enemy => enemy.definition)),
      ...commonBattleSprites(),
    ]);
  }

  private restorePlayerForBattle(): void {
    this.player = new Player({ ...PLAYER_DEFINITION, relics: [...RUN_STATE.relicIds] });
    this.player.hp = Phaser.Math.Clamp(RUN_STATE.playerHp, 0, this.player.maxHp);
    this.player.orgasmCount = RUN_STATE.playerOrgasmCount;
    this.player.epDamageByPart = { ...RUN_STATE.playerEpDamageByPart };
    this.player.orgasmByPart = { ...RUN_STATE.playerOrgasmByPart };
    this.player.recentOrgasmByPart = { ...RUN_STATE.playerRecentOrgasmByPart };
    this.statusRuntime = new StatusRuntime();
    this.player.arousalMark = RUN_STATE.playerArousalMark;
    this.player.statusActiveTurns = { ...RUN_STATE.playerStatusActiveTurns };
    for (const status of RUN_STATE.playerStatuses) {
      if (status.stacks > 0) {
        this.player.statuses.set(status.effect, status.stacks);
      }
    }
    this.player.restoreGroupDefaults();
    this.player.ep = Phaser.Math.Clamp(RUN_STATE.playerEp, 0, this.playerEffectiveMaxEp());
    // Restore levels before the first HUD/card preview or battle-start hook.
    for (const part of EP_DAMAGE_PARTS) {
      this.setPlayerSensitivityLevel(part, this.sensitivityLevelForProgress(
        this.player.orgasmByPart[part], this.player.epDamageByPart[part], part,
      ));
    }
  }

  create(): void {
    this.portraitTouchBusy = false;
    // Interrupting an action can skip its normal finally blocks.
    this.isResolvingCardEffects = false;
    this.voiceCardId = undefined;
    this.enemyOrgasmDrains = undefined;
    this.hpDrainLogBatch = undefined;
    this.handSelectionEligible = undefined;
    this.dormantSigilTouchCount = 0;
    this.arousedSigilTouchCount = 0;
    this.bodyTouchCount = 0;
    this.headTouchCount = 0;
    this.comboRelics.restore(); this.comboActions = []; this.flushingComboActions = false; this.cardEpTotals = undefined; this.defeatedEnemyPresented.clear();
    this.epDamageDepth = this.sharedEpDamageDepth = 0;
    this.resolvingCardSelfEpDamage = this.defeatFromCardSelfDamage = false;
    this.epDamageResult = undefined;
    this.pendingSharedEpDamage = [];
    this.orgasmPresentation = undefined;
    this.afterEpReset = undefined;
    this.startOrgasmRelicDamage = undefined;
    this.peakPlayback = undefined;
    this.peakFromCard = false;
    this.previousActingQuote = undefined;
    this.shownDefeatedSilence = false;
    this.blockEffects = new BlockEffects(this);
    this.conversation = undefined;
    this.tutorialTips = undefined;
    this.completedTurnEvents.clear();
    this.overlayStatusesThisTurn.clear();
    this.transferredHoverUid = undefined;
    this.input.on('pointermove', this.releaseTransferredHover, this);
    this.input.on('gameout', this.releaseTransferredHover, this);
    this.events.once('shutdown', () => {
      this.input.off('pointermove', this.releaseTransferredHover, this);
      this.input.off('gameout', this.releaseTransferredHover, this);
    });
    this.modalBack = undefined;
    this.cardTactics = undefined;
    this.handSelection = undefined;
    this.handSelectionUids.clear();
    installPointerBack(this, () => {
      if (this.conversation && !this.modalOverlay?.visible) return false;
      this.goBack(); return true;
    });
    KeyboardNavigation.for(this).configure({
      filter: item => (!this.cardTactics || item.group === 'card-tactic' || Boolean(this.handSelection && item.group === 'hand')) && !this.cardInspection?.active && (this.tutorialTips?.active ? item.group === 'tutorial-tip' : !this.conversation || this.modalOverlay?.visible || ['settings', 'dialogue'].includes(item.group)),
      scope: () => this.cardTactics ? (this.handSelection ? undefined : this.cardTactics.root) : this.tutorialTips?.root ?? (this.modalOverlay?.visible ? this.modalOverlay : this.pileOverlay?.visible ? this.pileOverlay : undefined),
      move: (direction, current, items) => this.cardTactics
        ? items[(Math.max(-1, current ? items.indexOf(current) : -1) + (direction === 'left' || direction === 'up' ? -1 : 1) + items.length) % items.length]
        : this.moveKeyboardSelection(direction, current, items),
      escape: () => this.goBack(),
    });
    this.isAnimating = false;
    this.isGameOver = false;
    this.isPlayerTurn = true;
    this.canEndTurn = false;
    this.queuedCards = [];
    this.endTurnQueued = false;
    this.playerOrgasmBarOverride = false;
    this.enemyOrgasmBarOverride = false;
    this.playerEpFillProtectionCount = 0;
    this.enemyEpFillProtectionCount = 0;
    this.playerEpReserveOverride = false;
    this.retainPlayerBlockThisTurn = false;
    this.playerEpReserveValue = 0;
    this.hasRenderedHud = false;
    this.cardsPlayedThisTurn = 0;
    this.playerOrgasmsThisCycle = 0;
    this.playerOrgasmNextFlashCount = ORGASM_BASE_FLASH_COUNT;
    this.deferCardPreviewUpdates = false;
    this.deferEnemyIntentPreviewUpdates = false;
    this.enemyDefeatCauses.clear();
    this.narratedEnemyDefeats = new WeakSet<Enemy>();
    this.enemyLinkedCards = new WeakMap();
    this.enemyLinkCleanups = new WeakMap();
    this.enemyOrgasmsThisBattle = 0;
    this.cardViews.clear();
    this.battleLogs = RUN_STATE.battleLogs;
    this.nextBattleLogId = RUN_STATE.nextBattleLogId;
    this.logHistoryMode = false;
    this.logScrollOffset = 0;
    this.relicIconViews.clear();
    this.statusIconViews = new WeakMap<Phaser.GameObjects.Container, Map<StatusEffect, Phaser.GameObjects.Container>>();
    this.exitingCardUids.clear();
    this.hoveredCardUid = undefined;
    this.handInputLocked = false;
    this.statusTooltipStatus = undefined;
    this.statusTooltipOwner = undefined;
    this.tooltipHover = new HoverTooltip(this, () => {
      this.clearStatusTooltipSource();
      this.statusTooltip?.hide();
      if (this.transferredHoverUid && this.sys.isActive()) this.releaseTransferredHover();
      this.game.events.emit('battle-tooltip-hide');
    }, () => this.statusTooltip);
    this.enemies = [];
    this.enemyViews = [];
    this.dimmedPreview = undefined;
    this.selectedEnemyIndex = 0;

    this.playerEpReserveValue = Phaser.Math.Clamp(RUN_STATE.playerEpReserveValue, 0, this.playerEffectiveMaxEp());
    this.enemies = this.preparedEnemies;
    this.preparedEnemies = [];
    this.enemy = this.enemies[0];
    this.deck = new Deck(createDeckDefinitions(RUN_STATE.deckIds), this.battleRandom);
    this.deck.onDiscard = cards => this.queueComboEvent({ kind: 'discard', count: cards.length });
    if (this.resumeState) {
      this.rngState = this.resumeState.rngState;
    }
    this.indexPlayerRelics();
    this.createEffectAnimations();

    this.createArena();
    this.createPlayer();
    this.createEnemy();
    this.turnOverlay = createHandBackground(this, handSmokePipeline(this), this.resumeState?.isPlayerTurn === false);
    this.createHud();
    this.touchBubble = undefined;
    this.reactions = new BattleReactions(this, CARD_HEIGHT, this.logPanel.x + this.logHitArea.width, trigger => {
      const card = typeof trigger === 'string' ? undefined : trigger;
      const definition = card?.definition;
      const preview = card && this.cardViews.get(card.uid);
      // A rejected play must report the conflict on the selected enemy, before any automatic redirection.
      const blocked = definition && this.cardPlayBlockReason(definition, card);
      const selectedEnemy = !blocked && preview?.automaticTargeting && !preview.previewTargets.has(this.enemy)
        ? preview.previewTargets.values().next().value ?? this.enemy : this.enemy;
      const ctx = this.battleEventContext(definition ? {
        source: 'card', card: definition, sourceId: definition.id, sourceName: localize(definition.name),
        selectedEnemy, triggerEnemy: selectedEnemy, status: definition.purgeStatus,
      } : { source: 'system' });
      return chooseReaction(ctx, {
        event: typeof trigger === 'string' ? trigger : 'card',
        blocked, previousCardName: this.lastPlayedCardId ? CARD_DEFINITIONS[this.lastPlayedCardId]?.name : undefined,
        heldAmount: heldEpTotal(this.epHold),
        paidAftershocks: this.voiceTurn.lastEnergyAftershocks,
        peakedThisTurn: this.playerOrgasmsThisCycle > 0,
        willPeak: () => !!definition && !this.epHold?.armed && this.cardWillCausePlayerOrgasm(definition, ctx),
        hover: () => this.resolveFlavorLines(definition?.flavors?.[FLAVOR_EVENTS.Card.Hover], ctx),
        display: text => this.localizeDisplayText(text, ctx),
      });
    }, () => {
      const ctx = this.battleEventContext({source:'system'});
      return idleReactionPool(ctx, {
        event:'idle', prologue:RUN_STATE.eventBattleId === 'prologue', turn:this.statusRuntime.turn,
        beforeConversation:this.statusRuntime.turn === 3 && RUN_STATE.eventBattleId === 'prologue' &&
          EVENT_BATTLES.prologue.beforeDrawEvents?.some((e,i) => e.conversationId === 'prologueTurn3' && !this.completedTurnEvents.has(i)),
        heldAmount:heldEpTotal(this.epHold), continuous:this.voiceTurn.continuous,
        intensity:this.voice?.reactionIntensity ?? 0, display:text => this.localizeDisplayText(text, ctx),
      });
    }, () => portraitReactionTarget(this.playerBody,this.currentPortraitId,PORTRAIT_TOUCH.radii),
       () => this.currentPortraitId, () => {
         let left=Infinity;
         for (const view of this.enemyViews) {
           if (!view.enemy.isDefeated) left=Math.min(left,enemyRestLeft(view.baseX,view.hitArea,view.visual?1:.5));
         }
         return Number.isFinite(left)?left:undefined;
       }, () => SETTINGS_STATE.language === 'ja');
    this.autoReactions = new AutomaticReactions(this,characterPortraitAssets,()=>({
      portrait:this.currentPortraitId, vertical:REACTION_UI.verticalJa && SETTINGS_STATE.language==='ja',
      hand:this.deck.hand.length, hover:this.reactions?.hoverBox,
      log:{left:this.logPanel.x,top:this.logPanel.y,right:this.logPanel.x+this.logHitArea.width,
        bottom:this.logPanel.y+this.logHitArea.height},
    }),CARD_WIDTH,CARD_HEIGHT);
    this.events.on(QUOTE_REACTION_EVENT,this.displayQuoteReaction,this);
    this.events.once('shutdown',()=>{
      this.events.off(QUOTE_REACTION_EVENT,this.displayQuoteReaction,this);
      this.autoReactions=undefined;
    });
    this.createSettingsButton();
    this.createEndTurnButton();
    this.createTutorialTips();
    this.statusLabels = new StatusLabels(this, (owner, id) => {
      const definition = STATUS_DESCRIPTIONS[id];
      const log = this.logHitArea.getBounds();
      const portraitRight = Math.min(log.left, PORTRAIT_SCREEN_REGION.x + PORTRAIT_SCREEN_REGION.width);
      if (definition.visuals?.appliedLabel === 'connection') {
        const part = definition.epDamageParts?.[0];
        if (part === 'V' || part === 'M' || part === 'A') {
          const origin = portraitEpOrigin(this.playerBody, this.currentPortraitId, part, PORTRAIT_SCREEN_REGION);
          return { ...origin, direction: part === 'A' ? 1 : -1, left: PORTRAIT_SCREEN_REGION.x, right: portraitRight };
        }
      }
      if (owner instanceof Enemy) {
        const view = this.enemyViewFor(owner);
        if (!view || owner.isDefeated) return undefined;
        return { ...statusLabelAnchor(view.hitArea.getBounds()), left: log.right };
      }
      return { ...statusLabelAnchor(PORTRAIT_SCREEN_REGION), left: PORTRAIT_SCREEN_REGION.x, right: portraitRight };
    });
    this.setPlayerEpReserveValue(this.playerEpReserveValue, this.playerEffectiveMaxEp(), false);

    this.voiceTurn = this.resumeState?.voiceTurn ? { ...this.resumeState.voiceTurn } : {paid:0, hpDamage:0};
    this.voiceConnectionAdded = false;
    this.victoryVoice = undefined;
    // The scene is live behind the rewind mask. Leave all HUD refreshes silent until the reveal ends.
    if (!this.rewinding) this.startBattleVoice();
    // DEBUG_MODE_START
    installDebugTurnRewind(this);
    // DEBUG_MODE_END
    this.events.once('shutdown', () => this.stopBattleAudio());

    const releaseSaveCapture = RUN_SAVES.setCaptureProvider(() => this.captureRunSave());
    this.events.once('shutdown', releaseSaveCapture);
    // Restore the hand and HUD under the clock just like Undo. A seeded replay
    // without a snapshot waits to run its opening effects until the clock clears.
    if (this.resumeState) this.events.once(Phaser.Scenes.Events.CREATE, () => this.resumeSavedBattle());
    const startFresh = !this.resumeState;
    const start = () => {
      const generation = RUN_SAVES.retryGeneration;
      void this.startInitialTurn().then(() => this.saveBattleStartAutoSave(generation));
    };
    if (this.retryRewind) this.events.once('retry-revealed', () => {
      this.rewinding = false;
      this.startBattleVoice();
      if (startFresh) start();
    });
    else if (startFresh) start();
  }

  private startBattleVoice(): void {
    this.voice = new BattleVoice(event => this.voiceFacts(event));
    // DEBUG_MODE_START
    installBattleAudioMonitor(this, this.voice);
    // DEBUG_MODE_END
    this.voice.refreshBase();
  }

  private stopBattleAudio(): void {
    this.intentAudio?.stop();
    this.intentAudio = undefined;
    this.voice?.dispose();
    this.voice = undefined;
  }

  private async saveBattleStartAutoSave(generation: number): Promise<void> {
    if (!this.sys.isActive() || this.isGameOver || generation !== RUN_SAVES.retryGeneration) return;
    try {
      const captured = this.captureRunSave();
      // Thumbnail capture failure does not discard an otherwise valid save.
      const image = await captureSavePreview(this).catch(() => undefined);
      if (!this.sys.isActive() || generation !== RUN_SAVES.retryGeneration) return;
      const save = await RUN_SAVES.saveAuto({ ...captured, preview: { ...captured.preview, image } });
      if (this.sys.isActive() && generation === RUN_SAVES.retryGeneration) {
        RUN_SAVES.enableRetry(save, generation);
        if (this.restartMenuButton?.active) this.restartMenuButton.getData('setEnabled')?.(this.hasBattleAutoSave());
      }
    } catch (error) { reportStorageError(error, 'auto'); }
  }

  private restoreSavedCombatants(): void {
    const saved = this.resumeState;
    if (!saved) return;
    this.restorePlayerSnapshot(saved.player);
    saved.enemies.forEach((snapshot, index) => this.preparedEnemies[index]?.restore(snapshot, ENEMY_ORGASM_AFTERSHOCKS_INTENT));
    this.statusRuntime.restore(saved.statusRuntime ?? { turn: saved.turn, orgasmHistory: saved.orgasmHistory }, [this.player, ...this.preparedEnemies]);
  }

  private restorePlayerSnapshot(saved: PlayerBattleSnapshot): void {
    this.player.hp = saved.hp; this.player.ep = saved.ep; this.player.block = saved.block; this.player.energy = saved.energy;
    this.player.statuses = new Map(saved.statuses);
    this.player.restoreGroupDefaults();
    this.player.orgasmCount = saved.orgasmCount;
    this.player.orgasmsThisBattle = saved.orgasmsThisBattle;
    this.player.epDamageByPart = { ...saved.epDamageByPart };
    this.player.orgasmByPart = { ...saved.orgasmByPart };
    this.player.recentOrgasmByPart = { ...saved.recentOrgasmByPart };
    this.player.statusActiveTurns = { ...saved.statusActiveTurns };
    this.player.statusDrainCounts = new Map(saved.statusDrainCounts ?? []);
    this.player.epDamageRecords = (saved.epDamageRecords ?? []).map(record => ({ ...record, parts: [...record.parts] }));
    this.player.lastEpDamageParts = [...(saved.lastEpDamageParts ?? ['M'])];
  }

  private resumeSavedBattle(): void {
    const saved = this.resumeState;
    if (!saved) return;
    this.deck.restore(saved.deck, CARD_DEFINITIONS, card => {
      if (!card.link) return CARD_DEFINITIONS[card.cardId];
      const enemy = this.enemies[card.link.enemyIndex];
      if (!enemy || enemy.isDefeated) return undefined;
      const definition = card.link.variant === 'wriggleFree' ? this.createResistBindingCardDefinitionForEnemy(enemy)
        : card.link.status ? (card.link.variant === 'pullout'
          ? this.createPulloutCardDefinitionForEnemy(enemy, card.link.status)
          : this.createPurgeCardDefinitionForEnemy(enemy, card.link.status)) : undefined;
      if (definition) this.enemyLinkedCards.set(definition, enemy);
      return definition;
    });
    const savedCards = new Map([...saved.deck.hand, ...saved.deck.drawPile, ...saved.deck.discardPile, ...(saved.deck.exhaustedPile ?? [])].map(card => [card.uid, card]));
    for (const card of [...this.deck.hand, ...this.deck.drawPile, ...this.deck.discardPile, ...this.deck.exhaustedPile]) {
      const link = savedCards.get(card.uid)?.link;
      if (link && this.enemies[link.enemyIndex]) this.enemyLinkedCards.set(card.definition, this.enemies[link.enemyIndex]);
    }
    this.comboRelics.restore(saved.comboCounters);
    this.tutorialTips?.restoreShown(saved.shownTutorialTips ?? []);
    this.completedTurnEvents = new Map(saved.completedTurnEvents);
    this.overlayStatusesThisTurn = new Set(saved.overlayStatusesThisTurn);
    this.cardsPlayedThisTurn = saved.cardsPlayedThisTurn;
    this.lastPlayedCardId = saved.lastPlayedCardId;
    this.playerOrgasmsThisCycle = saved.playerOrgasmsThisCycle;
    this.playerEpReserveValue = saved.playerEpReserveValue;
    // Older saves kept counting dormant touches even after the third touch had triggered.
    this.dormantSigilTouchCount = saved.touchCounts.dormantSigil < 3 ? saved.touchCounts.dormantSigil : 0;
    this.arousedSigilTouchCount = saved.touchCounts.arousedSigil;
    this.bodyTouchCount = saved.touchCounts.body;
    this.headTouchCount = saved.touchCounts.head;
    this.isPlayerTurn = saved.isPlayerTurn;
    this.isAnimating = false;
    this.setTurnOverlayColor(saved.isPlayerTurn ? 'player' : 'enemy');
    this.enemyViews.forEach(view => {
      if (view.enemy.isDefeated) {
        view.area.setVisible(false);
        this.defeatedEnemyPresented.add(view.enemy);
      }
    });
    this.selectEnemy(Math.min(saved.selectedEnemyIndex, Math.max(0, this.enemies.length - 1)));
    this.updateHud();
    this.resumeState = undefined;
    if (!this.canContinueAfterPlayerEffects()) return;
    void this.renderHand();
    this.setEndTurnEnabled(saved.canEndTurn && saved.isPlayerTurn);
  }

  private captureBattleState(): BattleSceneSaveState {
    const player: PlayerBattleSnapshot = {
      hp: this.player.hp, ep: this.player.ep, block: this.player.block, statuses: [...this.player.statuses],
      epResidue: this.playerBars.ribbon.snapshotResidue(),
      energy: this.player.energy, orgasmCount: this.player.orgasmCount, orgasmsThisBattle: this.player.orgasmsThisBattle,
      epDamageByPart: { ...this.player.epDamageByPart }, orgasmByPart: { ...this.player.orgasmByPart },
      recentOrgasmByPart: { ...this.player.recentOrgasmByPart }, statusActiveTurns: { ...this.player.statusActiveTurns },
      statusDrainCounts: [...this.player.statusDrainCounts],
      epDamageRecords: this.player.epDamageRecords.map(record => ({ ...record, parts: [...record.parts] })),
      lastEpDamageParts: [...this.player.lastEpDamageParts],
    };
    return {
      ...(this.epHold ? { epHold: structuredClone(this.epHold) } : {}),
      voiceTurn: {...this.voiceTurn},
      rngState: this.rngState,
      statusRuntime: this.statusRuntime.snapshot([this.player, ...this.enemies]),
      comboCounters: this.comboRelics.snapshot(),
      shownTutorialTips: this.tutorialTips?.snapshot() ?? [],
      turn: this.statusRuntime.turn, orgasmHistory: this.statusRuntime.snapshot().orgasmHistory, isPlayerTurn: this.isPlayerTurn, canEndTurn: this.canEndTurn,
      selectedEnemyIndex: this.selectedEnemyIndex, cardsPlayedThisTurn: this.cardsPlayedThisTurn,
      lastPlayedCardId: this.lastPlayedCardId,
      playerOrgasmsThisCycle: this.playerOrgasmsThisCycle, playerEpReserveValue: this.playerEpReserveValue,
      completedTurnEvents: [...this.completedTurnEvents],
      overlayStatusesThisTurn: [...this.overlayStatusesThisTurn],
      touchCounts: { dormantSigil: this.dormantSigilTouchCount, arousedSigil: this.arousedSigilTouchCount, body: this.bodyTouchCount, head: this.headTouchCount },
      player,
      enemies: this.enemies.map(enemy => ({
        ...enemy.snapshot(),
        epResidue: enemy.maxEp > 0 ? this.enemyViewFor(enemy)?.bars.ribbon.snapshotResidue() : undefined,
      })),
      deck: this.deck.snapshot(definition => {
        const enemy = this.counterCardTargetEnemy(definition);
        if (!enemy || !['pullout', 'purge', 'wriggleFree'].includes(definition.id)) return undefined;
        return { enemyIndex: this.enemies.indexOf(enemy), status: definition.purgeStatus,
          variant: definition.id as 'pullout' | 'purge' | 'wriggleFree' };
      }),
    };
  }

  private rememberTurnStart(): void {
    const run = snapshotRunState();
    this.persistRunVitals(run);
    this.turnHistory.record({ run, sceneState: this.captureBattleState(), bgm: BGM.state.id });
  }

  public rewindTurn(): boolean {
    if (this.rewinding || !this.sys.isActive() || isNavigationInProgress(this.game)) return false;
    const inProgress = !this.isPlayerTurn || !this.canEndTurn || this.isAnimating || this.handInputLocked
      || this.portraitTouchBusy || this.isGameOver || !!this.cardTactics || this.flushingComboActions;
    const start = this.turnHistory.rewind(this.statusRuntime.turn, this.cardsPlayedThisTurn, inProgress);
    if (!start) return false;

    this.rewinding = true;
    this.isAnimating = true;
    this.canEndTurn = false;
    this.stopBattleAudio();
    playTurnRewind(this, () => {
      restoreRunState(start.run);
      this.scene.restart({ resumeState: start.sceneState, bgm: start.bgm, turnHistory: this.turnHistory });
    }, () => {
      this.rewinding = false;
      this.startBattleVoice();
    });
    return true;
  }

  // Some UI promises settle on shutdown (e.g. a destroyed selection or block).
  // As with Phaser timers, discard their continuations when the battle is replaced.
  private waitForBattleUi<T>(task: Promise<T>): Promise<T> {
    const runtime = this.statusRuntime;
    return new Promise((resolve, reject) => {
      task.then(value => {
        if (!this.rewinding && runtime === this.statusRuntime) resolve(value);
      }, reject);
    });
  }

  private captureRunSave() {
    this.persistRunVitals();
    return {
      bgm: BGM.state.id, floor: RUN_STATE.stage, scene: 'battle' as const, run: snapshotRunState(), sceneState: this.captureBattleState(),
      preview: {
        kind: 'battle' as const, hp: this.player.hp, maxHp: this.player.maxHp,
        ep: this.player.ep, maxEp: this.playerEffectiveMaxEp(), turn: this.statusRuntime.turn,
      },
    };
  }

  persistRunVitals(target = RUN_STATE): void {
    target.edgingProgress = { ...this.edgingProgress };
    target.portraitMarks = this.portraitOverlay.snapshot();
    saveRunVitals(
      this.player.hp,
      this.player.ep,
      this.player.orgasmCount,
      this.playerEpReserveValue,
      this.player.epDamageByPart,
      this.player.orgasmByPart,
      this.player.recentOrgasmByPart,
      this.remainingPlayerStatuses(),
      this.player.statusActiveTurns,
      target,
    );
  }

  private remainingPlayerStatuses(): { effect: StatusEffect; stacks: number }[] {
    return Array.from(this.player.statuses.entries())
      .filter(([effect, stacks]) => stacks > 0 && STATUS_DESCRIPTIONS[effect]?.remain === 1)
      .map(([effect, stacks]) => ({ effect, stacks: STATUS_DESCRIPTIONS[effect]?.durationTurns
        ? this.statusRuntime.remainingAtNextTurn(this.player, effect) : stacks }))
      .filter(entry => entry.stacks > 0);
  }

  private async startInitialTurn(): Promise<void> {
    this.isAnimating = true;
    this.updateHud();
    const entranceReticle = this.reticle;
    entranceReticle.setVisible(false);
    // Entrance runs alongside the existing startup sequence; it does not gate hooks or draws.
    void playBattleEntrance(this, this.playerEntranceArea, this.enemyViews).then(completed => {
      if (completed && entranceReticle.active) entranceReticle.setVisible(true);
    });
    this.setTurnOverlayColor('player');
    this.setEndTurnEnabled(false);
    // Event starting statuses are restored before HUD creation; announce them once here.
    const beforeInitialStatuses = new Map(this.player.statuses);
    const event = RUN_STATE.eventBattleId ? EVENT_BATTLES[RUN_STATE.eventBattleId] : undefined;
    for (const { effect } of event?.statuses ?? []) beforeInitialStatuses.delete(effect);
    await this.notifyAutomaticStatusChanges(this.player, beforeInitialStatuses);
    await this.runBattleStartHooks();
    if (!this.canContinueAfterPlayerEffects()) return;
    if (!await this.runBattleConversation(event?.battleStartConversationId ?? this.openingConversation)) return;
    this.addBattleLogSpacing(0.5);
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PlayerTurnStart, { source: 'system', actor: this.player });
    this.resetRecentOrgasmsIfNoAftershocksAtTurnStart();
    await this.startTurnCounters();
    const beforeTurnStatuses = new Map(this.player.statuses);
    const recoveryBlocked = await this.startPlayerTurnRecovery();
    await this.notifyAutomaticStatusChanges(this.player, beforeTurnStatuses);
    this.showEnergyRecoveryBlocked(recoveryBlocked);
    this.syncPlayerEpReserveAfterTurnRecovery();
    this.updateHud();
    await this.runTurnStartHooks();
    await this.finishPlayerTurnStart();
  }

  private async startPlayerTurnRecovery(): Promise<StatusEffect | undefined> {
    const hold = this.epHold;
    const amount = hold && heldEpTotal(hold);
    if (!hold || !amount) return this.player.startTurn(false, !blocksTurnStartEpRecovery(this.player));

    // Repeat the hold presentation only. No new hit, hold charge or peak.
    const maxEp = this.playerEffectiveMaxEp();
    const hit = Symbol();
    const finish = this.voice?.play('peak', this.voiceCause({ source: 'system' }), hit, 'hold');
    try {
      await this.animateEpFillTo(this.playerBars, this.player.ep, maxEp, 'player',
        PEAK_RISE_DURATION, false, undefined, hit, true);
      this.playerBars.ribbon.pulseHold();
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.HeldEpDecay, {
        source: 'system', actor: this.player, flavorValues: { heldAtLeastMax: amount >= maxEp },
      });
      // Even 1 → 0 replaces this turn's EP loss. An unused STOP alone does not.
      resizeHeldEp(hold, Math.floor(amount / 2));
      if (!hold.stored.length && !hold.armed) {
        this.epHold = undefined;
        this.playerBars.ribbon.clearHold();
      } else this.refreshEpHold();
      this.syncIdleMotion?.();
      await this.wait(HOLD_PULSE_MS);
    } finally { finish?.(); }
    return this.player.startTurn(false, false);
  }

  private showEnergyRecoveryBlocked(status?: StatusEffect): void {
    if (!status) return;
    this.addFlavorEvent(STATUS_DESCRIPTIONS[status].flavors, FLAVOR_EVENTS.Status.EnergyRecoveryBlocked,
      this.battleEventContext({ source: 'status', actor: this.player, status, statusOwner: this.player }));
  }

  private async runBattleConversation(conversationId?: string): Promise<boolean> {
    if (this.isGameOver || !this.sys.isActive()) return false;
    if (!conversationId) return true;
    this.hideStatusTooltip();
    const onVoice=(active:boolean)=>this.voice?.setConversationActive(active);
    this.events.on('conversation-voice',onVoice);
    this.conversation = new ConversationWindow(this, conversationId, () => this.modalOverlay.visible, this.playerArea, undefined, 0, { battleTurn: this.statusRuntime.turn });
    this.conversation.onWindowVisibility = visible => this.settingsButtonBg?.parentContainer?.setVisible(visible);
    this.refreshSaveMenuAvailability();
    const completed = await this.waitForBattleUi(this.conversation.finished);
    this.events.off('conversation-voice',onVoice);
    onVoice(false);
    this.conversation = undefined;
    this.refreshSaveMenuAvailability();
    if (completed) USER_SETTINGS.markConversationSeen(conversationId);
    return completed && this.sys.isActive() && !this.isGameOver;
  }

  private async runBeforeDrawEvents(): Promise<boolean> {
    if (this.isGameOver) return false;
    const battle = RUN_STATE.eventBattleId ? EVENT_BATTLES[RUN_STATE.eventBattleId] : undefined;
    for (const [index, event] of (battle?.beforeDrawEvents ?? []).entries()) {
      const turn = this.statusRuntime.turn;
      if (event.repeatWhileStatus) {
        if (turn < event.turn || !this.player.hasStatus(event.repeatWhileStatus) || this.completedTurnEvents.get(index) === turn) continue;
      } else if (event.turn !== turn || this.completedTurnEvents.has(index)) continue;
      this.completedTurnEvents.set(index, turn);
      if (!await this.runBattleConversation(event.conversationId)) return false;
      for (const cardId of event.cardIds ?? []) {
        await this.executeEffects([makeEffect('addCardToHand', 'player', 1, { cardId })], this.battleEventContext({
          source: 'system', actor: this.player,
          statusTrigger: { timing: EFFECT_TIMINGS.TurnStart, effects: [], visuals: ['addCardFromPlayerFadeIn'] },
        }));
      }
    }
    return true;
  }

  private async startTurnCounters(): Promise<void> {
    this.voice?.endAction();
    this.voiceTurn = {paid:0, hpDamage:0, continuous: TURN_START_VOICE_STATUSES
      .find(status => this.player.hasStatus(status))};
    this.overlayStatusesThisTurn = new Set();
    this.lastPortraitCardId = undefined;
    this.refreshPlayerPortrait();
    const snapshots = [this.player, ...this.enemies].map(owner => ({ owner, before: new Map(owner.statuses) }));
    this.statusRuntime.advance(this.player, this.enemies, this.playerOrgasmsThisCycle);
    this.portraitOverlay.advanceTurn();
    this.cardsPlayedThisTurn = 0;
    this.playerOrgasmsThisCycle = 0;
    this.playerOrgasmNextFlashCount = ORGASM_BASE_FLASH_COUNT;
    for (const { owner, before } of snapshots) await this.notifyAutomaticStatusChanges(owner, before);
  }

  private resetRecentOrgasmsIfNoAftershocksAtTurnStart(): void {
    if (!this.player.hasStatus('Aftershocks')) {
      this.player.resetRecentOrgasmByPart();
    }
  }

  private indexPlayerRelics(): void {
    this.relicsByTiming.clear();
    for (const relicId of this.player.relicIds) {
      const relic = RELIC_DEFINITIONS[relicId];
      if (!relic) {
        continue;
      }
      for (const trigger of relic.triggers) {
        const triggers = this.relicsByTiming.get(trigger.timing) ?? [];
        triggers.push({ relic, trigger });
        this.relicsByTiming.set(trigger.timing, triggers);
      }
    }
  }

  private createEffectAnimations(): void {
    createSpriteAnimations(this, [...commonBattleSprites(), ...enemySpriteAssets(this.enemies.map(enemy => enemy.definition))]);
  }

  private createArena(): void {
    addBattleBackground(this, RUN_STATE.stage, RUN_STATE.eventBattleId, SCREEN_WIDTH, SCREEN_HEIGHT);
  }

  private setTurnOverlayColor(turn: 'player' | 'enemy'): void {
    this.turnOverlay?.setTurn(turn);
  }

  private createPlayer(): void {
    this.lastPortraitCardId = undefined;
    this.playerArea = this.add.container(PLAYER_VISUAL_X, this.playerVisualY());
    this.playerArea.setScale(PLAYER_VISUAL_SCALE);

    this.portraitHovered = false;
    this.playerBody = addPlayerPortrait(this, 0, 0, this.currentPortraitId);
    this.playerBody.setVisible(Boolean(this.currentPortraitId));
    this.events.once('shutdown', () => { this.portraitLoading?.dispose(); this.portraitLoading = undefined; this.portraitSelection?.clear(); this.portraitSelection = undefined; });
    this.playerPortraitFlash = new PortraitFlash(this, this.playerBody, EP_HEART_EFFECT.travelDuration);
    // Separate entrance transforms from per-image sizing and the outer damage/status motion.
    const idleLayer = this.add.container(0, 0, [this.playerBody]);
    const actionLayer = this.add.container(0, 0, [idleLayer]);
    this.portraitMotion = new PortraitActionMotion(actionLayer, () => this.playerBars?.ribbon.presentedPeak,
      Math.random, () => this.voice?.peakMotion(), () => this.playerBars?.ribbon.presentedPeakWait ?? 0);
    this.playerEntranceArea = this.add.container(0, 0, [actionLayer]);
    this.playerArea.add(this.playerEntranceArea);
    this.syncIdleMotion = bindPortraitIdleMotion(idleLayer,
      () => {
        if (!this.playerBody.visible || this.isGameOver || this.isModalOpen() || this.conversation
          || this.playerEntranceArea.alpha !== 1) return 'paused';
        if (this.portraitMotion?.inPeak || this.portraitSelection?.hasActiveEvent || this.portraitTouchBusy) return 'reaction';
        return this.isPlayerTurn && !this.isAnimating && !this.handInputLocked ? 'all' : 'aftershocksOnly';
      },
      part => this.enemyViews.find(({ enemy }) => !enemy.isDefeated && enemy.hasStatus(`Insert${part}`))?.idleMotionLayer,
      () => this.player.statuses.get('Aftershocks') ?? 0,
      (part, layer) => {
        const view = this.enemyViews.find(view => view.idleMotionLayer === layer);
        const icon = view && this.statusIconViews.get(view.statusIcons)?.get(`Insert${part}`);
        // An activation already in progress may have battle logic waiting for its completion.
        if (icon && !this.tweens.isTweening(icon)) void this.pulseIconContainer(icon);
      }, {
        ratio: () => heldEpTotal(this.epHold) / Math.max(1, this.playerEffectiveMaxEp()),
        shake: offset => this.playerBars?.ribbon.shakeHold(offset),
      });
    idleLayer.once('destroy', () => { this.syncIdleMotion = undefined; this.portraitMotion = undefined; });
    this.portraitSigil = new PortraitSigil(this, this.playerBody, () => this.currentPortraitId);
    this.portraitOverlay = new PortraitOverlay(this.playerBody, () => this.currentPortraitId, point => overlayFallbackPoint(point, this.playerVisualY()));
    this.portraitOverlay.restore(this.resumeState?.portraitMarks ?? RUN_STATE.portraitMarks);
    this.playerPortraitTransition = new PortraitTransition(this.playerBody, this.portraitOverlay);
    this.portraitLoading = new PortraitLoading(
      id => this.textures.exists(characterPortraitAssets[id].textureKey),
      ids => ensureSprites(this, ids.map(id => characterPortraitAssets[id])),
      id => {
        this.currentPortraitId = id;
        if (id) USER_SETTINGS.markPortraitSeen(portraitGalleryId(id));
        this.playerPortraitTransition.show(id);
      },
      this.currentPortraitId,
    );
    bindPortraitHover(this.playerBody, hovered => {
      this.portraitHovered = hovered;
      this.refreshPlayerPortrait();
    }, () => this.modalOverlay?.visible || isNavigationInProgress(this.game));
    bindPortraitTouch(
      this.playerBody,
      () => this.currentPortraitId,
      () => PORTRAIT_TOUCH.radii,
      () => this.canTouchPlayerPortrait(),
      hit => { void this.touchPlayerPortrait(hit); },
    );
  }

  private canTouchPlayerPortrait(): boolean {
    return this.isPlayerTurn && !this.isAnimating && !this.isGameOver && !this.portraitTouchBusy
      && !this.isModalOpen() && !this.conversation && !this.tutorialTips?.active;
  }

  private touchValues(target: PortraitTouchHit['target'], count: number) {
    return portraitTouchValues(this.battleEventContext({source: 'system'}), target, count,
      RUN_STATE.eventBattleId === 'prologue', this.statusRuntime.turn, heldEpTotal(this.epHold));
  }

  private async touchPlayerPortrait(hit: PortraitTouchHit): Promise<void> {
    if (!this.canTouchPlayerPortrait()) return;
    if (this.tutorialTips?.hasEvent('portraitTouch')) {
      await this.tutorialTips.showEvent('portraitTouch');
      return;
    }
    const epTouch = hit.target !== 'head' && hit.target !== 'sigil' && this.bodyTouchCount >= 2 ? hit.target : undefined;
    if (epTouch) {
      // The EP effect owns the reaction, audio and animation from the third hit.
      this.reactions?.yieldToEp();
    } else {
      this.portraitTouchBusy = true;
      const previous = hit.target === 'sigil' ? this.dormantSigilTouchCount + this.arousedSigilTouchCount : this.bodyTouchCount;
      this.touchBubble = hit.target === 'head' ? headTouchBubble(this.battleEventContext({ source: 'system' }))
        : previous + 1 >= REACTION_UI.touchHeartFrom ? REACTION_UI.repeated : REACTION_UI.body;
      if (this.player.hp <= 0 || this.player.hasStatus('Fainted')) {
        this.touchBubble = undefined;
        this.reactions?.touch(chooseReaction(this.battleEventContext({ source: 'system' }), { event: 'portrait' }));
      }
    }
    this.isAnimating = true;
    if (!epTouch && hit.target !== 'sigil') playSe(hit.target === 'head' ? 'touchHead' : 'touchBody');
    const finishVoice = epTouch ? undefined : this.voice?.play('touch', {['touch:' + hit.target]:1});
    try {
      if (epTouch) {
        this.bodyTouchCount++;
        await this.executeEffects([makeEffect('epDamage', 'player', this.bodyTouchCount - 2, { epDamageParts: [epTouch] })],
          this.battleEventContext({
            source: 'system', sourceName: localize(l('Touch', 'タッチ')), actor: this.player, target: this.player,
            flavorValues: { portraitTouchBOrigin: hit.bOrigin },
          }));
      } else if (hit.target === 'sigil') await this.touchPortraitSigil();
      else if (hit.target === 'head') await this.touchPortraitHead();
      else await this.touchPortraitBody(hit.target, hit.bOrigin);
      if (this.player.isDefeated) this.defeatPlayer();
      else await this.presentDefeatedEnemies();
    } finally {
      finishVoice?.();
      this.touchBubble = undefined;
      this.portraitTouchBusy = false;
      if (!this.isGameOver) this.isAnimating = false;
    }
  }

  private async touchPortraitSigil(): Promise<void> {
    const aroused = this.player.hasStatus('TurnedOn');
    const count = aroused ? ++this.arousedSigilTouchCount : ++this.dormantSigilTouchCount;
    const context = this.battleEventContext({
      source: 'system', sourceName: localize(l('Touch', 'タッチ')), actor: this.player, target: this.player,
      flavorValues: { touchCount: count, sigilAroused: aroused, portraitSigilIntensity: Math.min(count, PORTRAIT_TOUCH.sigilIntensity.maximum) },
    });
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PortraitSigilTouch, context);

    playSe('sigil');
    if (!aroused && count === 3) {
      await this.executeEffects([makeEffect('status', 'player', 1, { status: 'TurnedOn' })], context);
      return;
    }
    this.portraitSigil?.play(Math.min(count, PORTRAIT_TOUCH.sigilIntensity.maximum));
    if (aroused && count >= 3) {
      await this.executeEffects([makeEffect('status', 'player', 1, { statusGroup: 'arousal' })], context);
    }
  }

  private async touchPortraitBody(part: EpDamagePart, bOrigin?: PortraitTouchBOrigin): Promise<void> {
    const count = ++this.bodyTouchCount;
    const context = this.battleEventContext({
      source: 'system', sourceName: localize(l('Touch', 'タッチ')), actor: this.player, target: this.player,
      flavorValues: { ...this.touchValues(part, count), portraitTouchBOrigin: bOrigin },
    });
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PortraitBodyTouch, context);
    const motion = count === 1 ? PORTRAIT_TOUCH.bodyShake.first : PORTRAIT_TOUCH.bodyShake.second;
    await this.playerTrembleMotion(motion.distance, motion.duration, motion.repeat);
  }

  private async touchPortraitHead(): Promise<void> {
    const count = ++this.headTouchCount;
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PortraitHeadTouch, {
      source: 'system', sourceName: localize(l('Touch', 'タッチ')), actor: this.player, target: this.player,
      flavorValues: this.touchValues('head', count),
    });
    await this.playerHeadTouchMotion();
  }

  private playerPortraitContext() {
    return {
      stateLevels: this.portraitSelection?.usesPlayerStates
        ? playerStateValues(this.battleEventContext({source:'system'})) : undefined,
      playerId: this.player.definition.id, category: RUN_STATE.eventBattleId ?? 'normal',
      statuses: new Set([...this.player.statuses].filter(([, count]) => count > 0).map(([status]) => status)),
      statusStacks: this.player.statuses,
      relics: new Set(this.player.relicIds),
      hovered: this.portraitHovered,
      lastCardId: this.lastPortraitCardId,
      hasInserted: (['M', 'V', 'A'] as const).some(part => this.enemyHasBodyPartStatus(part, ['insert'])),
      hasIntruded: (['M', 'V', 'A'] as const).some(part => this.enemyHasBodyPartStatus(part, ['intruded'])),
      hpRatio: this.player.hp / Math.max(1, this.player.maxHp), epRatio: this.player.ep / this.playerEffectiveMaxEp(),
      epReserveRatio: (this.playerEpReserveValue ?? 0) / this.playerEffectiveMaxEp(),
    };
  }

  private displayQuoteReaction(quote:ReturnType<typeof resolveQuoteReaction> & { flash:number|null; amount:number; peak:boolean }) {
    const view=this.autoReactions, selection=this.portraitSelection;
    if (!view || !selection || !quote.bubble || this.player.hp<=0 || this.player.hasStatus('Fainted')
      || this.peakPlayback?.finished || this.rewinding || this.conversation) return;
    // Preview only the current step. Do not change active factors, selection history or RNG.
    const ctx=this.playerPortraitContext(), max=this.playerEffectiveMaxEp();
    const ids=new Set<string>();
    const preview=(events:string[])=>{
      for(const candidate of selection.previewVariants(ctx,events,true)) ids.add(candidate.id);
    };
    if(quote.flash===null){
      ctx.epRatio=Math.min(1,(this.player.ep+quote.amount)/max);
      preview(['EPdamage']);
      preview(quote.peak?['orgasm','EPdamage']:[]);
    }else{
      const recovery=this.playerOrgasmRecoveryValueAfterReserveEffects(this.nextPlayerEpRecoveryValue());
      ctx.epRatio=ctx.epReserveRatio=recovery/max;
      ctx.statuses.add('Aftershocks');
      ctx.statusStacks=new Map(ctx.statusStacks).set('Aftershocks',(ctx.statusStacks.get('Aftershocks')??0)+1);
      preview(['EPdamage']);
      preview([]);
    }
    const first=quote.flash===null;
    const flash=first ? (quote.peak ? this.playerOrgasmNextFlashCount : undefined) : this.quoteHit?.nextFlash;
    const chain=flash ? nextChainStatus(this.player,this.playerOrgasmsThisCycle+1) : undefined;
    const chance=flash && quote.flash!==0 ? peakJoinChance(quote.bubble,{
      first,flash,chain,rank:first ? quote.level : this.quoteHit!.rank,
      stored:first ? heldEpTotal(this.epHold)>0 : this.quoteHit!.stored,
      mayRelease:chain==='MultipleOrgasms' && !this.player.hasStatus('MultipleOrgasms') && this.player.hasStatus('DesperateToCum')
    }) : 'none';
    view.show({...reactionLine(quote.bubble,quote.text),cry:quote.cry},quote.flash,[...ids],quote.event==='初回絶頂',chance);
  }

  private refreshPlayerPortrait(): void {
    this.syncIdleMotion?.();
    if (!this.portraitSelection || !this.playerBody?.active) return;
    const context = this.playerPortraitContext();
    const id = this.portraitSelection.select(context);
    this.portraitLoading?.show(id, this.portraitSelection.preloadIds(context));
  }

  private prefetchPlayerPortraitEffects(effects: readonly EffectDefinition[], actorIsPlayer: boolean): void {
    if (!this.portraitSelection || !this.portraitLoading) return;
    this.portraitLoading.prefetch(portraitEffectPreloadIds(this.portraitSelection, this.playerPortraitContext(), effects, actorIsPlayer));
  }

  private beginPlayerPortraitFactor(tag: string): () => void {
    const selection = this.portraitSelection;
    const release = selection?.begin(tag);
    this.refreshPlayerPortrait();
    return () => { release?.(); if (this.portraitSelection === selection) this.refreshPlayerPortrait(); };
  }

  public createPlayerPortraitOverlay(scene: Phaser.Scene): Phaser.GameObjects.Container {
    if (this.modalOverlay?.visible) this.hideModal();
    return bringPlayerPortraitForward(scene, this.playerArea);
  }

  private playerVisualY(): number {
    return PLAYER_VISUAL_Y + (this.player?.hasStatus('Fainted') ? 38 : 0);
  }

  private playerEffectY(): number {
    return PLAYER_EFFECT_Y;
  }

  private createEnemy(): void {
    const positions = this.enemyPositions(this.enemies);
    const displayNames = this.enemyDisplayNames(this.enemies);
    this.enemyViews = this.enemies.map((enemy, index) =>
      this.createEnemyView(enemy, displayNames[index], positions[index].x, positions[index].y),
    );
    this.selectEnemy(0);
    this.createReticle();
  }

  private enemyDisplayNames(enemies: Enemy[]): string[] {
    return this.enemyDisplayNamesForLanguage(enemies, SETTINGS_STATE.language);
  }

  private enemyDisplayNamesForLanguage(enemies: Enemy[], language: 'en' | 'ja'): string[] {
    const nameCounts = new Map<string, number>();
    enemies.forEach((enemy) => {
      const name = localize(enemy.definition.name, language);
      nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
    });

    const occurrences = new Map<string, number>();
    return enemies.map((enemy) => {
      const name = localize(enemy.definition.name, language);
      const total = nameCounts.get(name) ?? 0;
      if (total <= 1) {
        return name;
      }

      const occurrence = occurrences.get(name) ?? 0;
      occurrences.set(name, occurrence + 1);
      return `${name}${language === 'ja' ? '' : ' '}${this.enemyIdentifier(occurrence)}`;
    });
  }

  private numberedEnemyLabels(): string[] {
    // Plain names may form part of a glossary entry such as 寄生A (スライム).
    return this.enemyViews.filter(view => view.displayName !== localize(view.enemy.definition.name)).map(view => view.displayName);
  }

  private enemyIdentifier(index: number): string {
    let value = index;
    let label = '';

    do {
      label = String.fromCharCode(65 + (value % 26)) + label;
      value = Math.floor(value / 26) - 1;
    } while (value >= 0);

    return label;
  }

  private enemyPositions(enemies: Enemy[]): { x: number; y: number }[] {
    return enemies.map((enemy,index) => enemySlot(enemies.length,index,enemy.definition.isGiant));
  }

  private createEnemyView(enemy: Enemy, displayName: string, x: number, y: number): EnemyView {
    const displayedIntent = enemy.currentIntent(this.player, this.enemies);
    const visual = this.enemySpriteVisual(enemy, displayedIntent);
    const bottomLift = enemy.definition.isGiant ? 0 : this.enemyDenseLayoutBottomLift(enemy);
    const visualScale = visual ? enemyDisplayScale(visual.displayHeight,bottomLift) : 1;
    const layout = visual ? this.enemyVisualLayout(enemy, visual, y, visualScale, bottomLift) : undefined;
    const areaY = layout?.areaY ?? y;
    // Separate pointer target, behind the existing tooltip-bearing HUD objects.
    const clickArea = this.add.rectangle(x, areaY, 1, 1, 0xffffff, 0);
    clickArea.setInteractive({ useHandCursor: true });
    const area = this.add.container(x, areaY);
    const shadow = this.add.ellipse(
      0,
      layout?.shadowY ?? 140,
      layout?.shadowWidth ?? 230,
      layout?.shadowHeight ?? 48,
      0x0c0f12,
      0.6,
    );
    const bodyOffsetY = layout?.bodyOffsetY ?? visual?.bodyOffsetY ?? 0;
    const body: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite = visual
      ? this.add.sprite(0, bodyOffsetY, visual.textureKey, 0)
      : this.add.rectangle(0, 0, 155, 210, 0x8a414d, 1);
    if (body instanceof Phaser.GameObjects.Sprite && visual) {
      body.setDisplaySize(visual.displayWidth * visualScale, visual.displayHeight * visualScale);
      body.play({ key: visual.animationKey, randomFrame: true });
    } else if (body instanceof Phaser.GameObjects.Rectangle) {
      body.setStrokeStyle(4, 0xf0a2a7, 0.75);
    }
    const head = visual ? undefined : this.add.circle(0, -132, 42, 0xb95d68);
    const hitArea = this.add.rectangle(
      layout?.hitAreaX ?? 0,
      layout?.hitAreaY ?? -30,
      layout?.hitAreaWidth ?? 190,
      layout?.hitAreaHeight ?? 270,
      0xffffff,
      0,
    );
    hitArea.setInteractive({ useHandCursor: true });
    onPrimaryClick(hitArea, () => this.selectEnemyByEnemy(enemy, true));
    onPrimaryClick(clickArea, () => this.selectEnemyByEnemy(enemy, true));
    clickArea.on('pointerover', () => hitArea.emit('pointerover'));
    KeyboardNavigation.for(this).register(hitArea, { group: 'enemies', enabled: () => !enemy.isDefeated && !this.isGameOver
      && ((!this.isAnimating && !this.handInputLocked) || this.canRequestBattleAction()), keyboardFocus: () => this.selectEnemyByEnemy(enemy, true) });
    const idleMotionLayer = this.add.container(0, 0, head ? [body, head] : [body]);
    area.add([shadow, idleMotionLayer, hitArea]);
    area.setScale(visual ? 1 : 0.5);

    const hudY = layout?.hudY ?? y + 92;
    const barY = layout?.barY ?? y + 116;
    const hudText = this.add.text(x - BAR_WIDTH / 2, hudY, displayName, this.hudStyle(15));
    hudText.setY(barY - BAR_HEIGHT / 2 - hudText.height - RIBBON_HUD.nameGap);
    paintBehindLabel(hudText, CRAYON_COLORS.enemy, 18, 3, { surface: 'label' });
    const bars = this.createHudBars(x - BAR_WIDTH / 2, barY, 'enemy', enemy);
    // Bars remain on top for their Tips, but clicks also select their owner.
    for (const bar of [bars.hpBg, bars.epBg]) {
      onPrimaryClick(bar, () => this.selectEnemyByEnemy(enemy, true));
      bar.on('pointerover', () => hitArea.emit('pointerover'));
    }
    const statusIcons = this.add.container(x - BAR_WIDTH / 2 + 2, layout?.statusY ?? this.enemyStatusIconY(enemy, y, bottomLift));
    statusIcons.setDepth(BattleReactions.depth + 1);
    const intentText = this.add.container(x, layout?.intentY ?? y - 110);
    intentText.on('pointerout', () => this.tooltipHover.leaveSource(intentText));
    onPrimaryClick(intentText, () => {
      if (this.isGameOver || this.isModalOpen() || this.conversation || enemy.isDefeated) return;
      const view = this.enemyViewFor(enemy);
      if (view) this.tooltipHover.toggle(intentText, () => this.showIntentTip(view));
    });

    return {
      enemy,
      displayName,
      visual,
      displayedIntent,
      baselineY: y,
      shadow,
      idleMotionLayer,
      hitArea,
      clickArea,
      area,
      body,
      hudText,
      bars,
      statusIcons,
      intentText,
      baseX: x,
      baseY: areaY,
      effectOffsetX: layout?.effectOffsetX ?? 0,
      effectOffsetY: layout?.effectOffsetY ?? -20,
    };
  }

  private enemySpriteVisual(enemy: Enemy, intent: EnemyIntent): EnemySpriteDefinition | undefined {
    const key = resolveEnemySpriteKey(enemy.definition, this.battleEventContext({
      source: 'enemyIntent',
      actor: enemy,
      selectedEnemy: enemy,
      triggerEnemy: enemy,
      intent,
      intentKey: intent.intentKey,
    }));
    return ENEMY_SPRITES[key] ?? ENEMY_SPRITES[enemy.definition.sprite ?? enemy.definition.id];
  }

  private updateEnemySprite(view: EnemyView): void {
    if (view.enemy.isDefeated || !(view.body instanceof Phaser.GameObjects.Sprite)) {
      return;
    }
    const visual = this.enemySpriteVisual(view.enemy, view.displayedIntent);
    if (!visual || visual === view.visual) {
      return;
    }
    const bottomLift = view.enemy.definition.isGiant ? 0 : this.enemyDenseLayoutBottomLift(view.enemy);
    const scale = enemyDisplayScale(visual.displayHeight,bottomLift);
    const layout = this.enemyVisualLayout(view.enemy, visual, view.baselineY, scale, bottomLift);
    // Keep the container's motion origin intact while aligning the new sheet
    // to the same baseline. Existing attack/status tweens can keep running.
    const offsetY = layout.areaY - view.baseY;
    view.visual = visual;
    view.body.play({ key: visual.animationKey, randomFrame: true });
    view.body.setDisplaySize(visual.displayWidth * scale, visual.displayHeight * scale);
    view.body.setY(layout.bodyOffsetY + offsetY);
    view.shadow.setPosition(0, layout.shadowY + offsetY);
    view.shadow.setDisplaySize(layout.shadowWidth, layout.shadowHeight);
    view.hitArea.setPosition(layout.hitAreaX, layout.hitAreaY + offsetY);
    view.hitArea.setSize(layout.hitAreaWidth, layout.hitAreaHeight);
    view.hudText.setY(view.bars.hpY - BAR_HEIGHT / 2 - view.hudText.height - RIBBON_HUD.nameGap);
    view.statusIcons.setY(layout.statusY);
    view.intentText.setY(layout.intentY);
    view.effectOffsetX = layout.effectOffsetX;
    view.effectOffsetY = layout.effectOffsetY + offsetY;
    if (view.enemy === this.enemy) {
      this.updateReticlePosition();
    }
  }

  private enemyVisualLayout(
    enemy: Enemy,
    visual: EnemySpriteDefinition,
    baselineY: number,
    visualScale: number,
    bottomLift: number,
  ): EnemyVisualLayout {
    const bodyOffsetY = visual.bodyOffsetY ?? 0;
    const bounds = this.displayedEnemyOpaqueBounds(visual, visualScale, bodyOffsetY);
    const targetBottomY = baselineY - bottomLift;
    const areaY = targetBottomY - bounds.bottom;
    const screenTop = areaY + bounds.top;
    const screenBottom = areaY + bounds.bottom;
    const hasEp = enemy.maxEp > 0;

    return {
      areaY,
      bodyOffsetY,
      bounds,
      shadowY: bounds.bottom,
      shadowWidth: Math.max(46, bounds.width * 1.08),
      shadowHeight: Math.max(10, bounds.height * 0.16),
      hitAreaX: bounds.centerX,
      hitAreaY: bounds.centerY,
      hitAreaWidth: Math.max(40, bounds.width),
      hitAreaHeight: Math.max(40, bounds.height),
      hudY: screenBottom + 8,
      barY: screenBottom + 34,
      statusY: this.enemyStatusIconYForBar(screenBottom + 34, hasEp),
      intentY: screenTop - 32,
      effectOffsetX: bounds.centerX,
      effectOffsetY: bounds.centerY,
    };
  }

  private displayedEnemyOpaqueBounds(
    visual: EnemySpriteDefinition,
    visualScale: number,
    bodyOffsetY: number,
  ): EnemyOpaqueBounds {
    const raw = visual.opaqueBounds;
    const frameWidth = visual.frameWidth;
    const frameHeight = visual.frameHeight;
    const displayWidth = visual.displayWidth * visualScale;
    const displayHeight = visual.displayHeight * visualScale;
    const left = ((raw.left / frameWidth) - 0.5) * displayWidth;
    const right = (((raw.right + 1) / frameWidth) - 0.5) * displayWidth;
    const top = bodyOffsetY + ((raw.top / frameHeight) - 0.5) * displayHeight;
    const bottom = bodyOffsetY + (((raw.bottom + 1) / frameHeight) - 0.5) * displayHeight;

    return {
      left,
      right,
      top,
      bottom,
      width: right - left,
      height: bottom - top,
      centerX: (left + right) / 2,
      centerY: (top + bottom) / 2,
    };
  }

  private enemyDenseLayoutBottomLift(enemy: Enemy): number {
    return ENEMY_SPRITES[enemy.definition.sprite ?? enemy.definition.id]
      ? enemyBottomLift(this.enemies.length)
      : 0;
  }

  private enemyStatusIconY(enemy: Enemy, baseY: number, bottomLift = 0): number {
    return this.enemyStatusIconYForBar(baseY + 116 - bottomLift, enemy.maxEp > 0);
  }

  private enemyStatusIconYForBar(barY: number, hasEp: boolean): number {
    const lastBarY = hasEp ? barY + 27 : barY;
    return lastBarY + BAR_HEIGHT / 2 + 8 + 16;
  }

  private selectEnemyByEnemy(enemy: Enemy, userSelection = false): void {
    if (this.isModalOpen()) return;
    const index = this.enemyViews.findIndex((view) => view.enemy === enemy);
    if (index >= 0 && !enemy.isDefeated) {
      const changed = this.enemy !== enemy;
      this.selectEnemy(index);
      if (userSelection) playSe(ENEMY_SELECTION_SOUNDS[enemy.definition.id], 0.45);
      if (userSelection && changed) this.enemySelectionGlow?.play(this.enemyViews[index].body);
      this.updateHud();
    }
  }

  private selectEnemy(index: number): void {
    if (this.isModalOpen()) {
      return;
    }

    const view = this.enemyViews[index];
    if (!view) {
      return;
    }

    if (this.enemy !== view.enemy) this.enemySelectionGlow?.stop();
    this.selectedEnemyIndex = index;
    this.enemy = view.enemy;
    this.enemyArea = view.area;
    this.enemyBody = view.body;
    this.enemyHud = view.hudText;
    this.enemyBars = view.bars;
    this.enemyStatusIcons = view.statusIcons;
    this.intentText = view.intentText;
    this.updateReticlePosition();
    this.updateCardEffectTexts();
    this.refreshHandCardUsabilities();
  }

  private selectNextAliveEnemy(): boolean {
    const index = this.enemyViews.findIndex((view) => !view.enemy.isDefeated);
    if (index < 0) {
      return false;
    }

    this.selectEnemy(index);
    return true;
  }

  private createReticle(): void {
    this.enemySelectionGlow = new EnemySelectionGlow(this);
    this.reticle = this.add.graphics();
    this.reticle.setDepth(8);
    this.reticlePulse = { offset: 0 };
    this.updateReticlePosition();
    this.tweens.add({
      targets: this.reticlePulse,
      offset: 4,
      duration: 600,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
      onUpdate: () => this.updateReticlePosition(),
    });
  }

  private enemyRestBounds(view: EnemyView): Phaser.Geom.Rectangle {
    // Sprite swaps update the local hitArea; attack/shake tweens only move area.
    const scale = view.visual ? 1 : 0.5;
    const { hitArea } = view;
    return new Phaser.Geom.Rectangle(
      enemyRestLeft(view.baseX,hitArea,scale),
      view.baseY + (hitArea.y - hitArea.height / 2) * scale,
      hitArea.width * scale,
      hitArea.height * scale,
    );
  }

  private updateEnemyClickArea(view: EnemyView): void {
    const bounds = this.enemyRestBounds(view);
    // Compare the opaque-body bounds with the HP bar, excluding sheet padding.
    const hpBounds = view.bars.hpBg.getBounds();
    const horizontalBounds = bounds.width > hpBounds.width ? bounds : hpBounds;
    const top = Math.min(bounds.top, view.intentText.getBounds().top);
    const bottom = Math.max(bounds.bottom, (view.bars.hasEp ? view.bars.epBg : view.bars.hpBg).getBounds().bottom);
    view.clickArea.setPosition(horizontalBounds.centerX, (top + bottom) / 2);
    view.clickArea.setSize(horizontalBounds.width, bottom - top);
    view.clickArea.setVisible(!view.enemy.isDefeated);
  }

  private updateReticlePosition(): void {
    if (!this.reticle) return;
    // The pulse keeps updating after defeat, so clear before checking the target.
    this.reticle.clear();
    const view = this.currentEnemyView();
    const hovered = this.hoveredCardUid && this.cardViews.get(this.hoveredCardUid);
    const preview = this.enemyArea && view && !view.enemy.isDefeated && hovered
      && !this.handSelection && !this.isGameOver && this.isHandCardReady(hovered) ? hovered : undefined;
    const targets = preview?.automaticTargeting && preview.previewTargets.size ? preview.previewTargets : undefined;
    // Only touch the sprite layer when the cached preview changes. Entrance and defeat fade the parent.
    if (targets !== this.dimmedPreview) {
      for (const other of this.enemyViews) {
        const dim = targets && !other.enemy.isDefeated && !targets.has(other.enemy);
        setTargetAlpha(other.idleMotionLayer, dim ? CARD_HOVER.nonTargetAlpha : 1, true);
      }
      this.dimmedPreview = targets;
    }
    if (!this.enemyArea || !view || view.enemy.isDefeated) return;
    if (preview) {
      for (const other of this.enemyViews) {
        if (other !== view && !other.enemy.isDefeated && preview.previewTargets.has(other.enemy)) {
          this.drawEnemyReticle(other, 0xffffff);
        }
      }
      if (!preview.previewTargets.has(view.enemy)) return;
    }
    this.drawEnemyReticle(view, 0xf3c75f);
  }

  private drawEnemyReticle(view: EnemyView, color: number): void {
    // Use the resting layout, independent of damage/attack motion and the
    // expanded pointer target. Only the reticle's own pulse moves its corners.
    const bounds = this.enemyRestBounds(view);
    const inset = 10 - this.reticlePulse.offset;
    const size = 12;
    this.reticle.fillStyle(color, 1);
    this.reticle.lineStyle(1, 0x392c15, 0.9);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const x = sx < 0 ? bounds.left + inset : bounds.right - inset;
        const y = sy < 0 ? bounds.top + inset : bounds.bottom - inset;
        // The right-angle vertex faces the center; the two legs extend out.
        this.reticle.fillTriangle(x, y, x + sx * size, y, x, y + sy * size);
        this.reticle.strokeTriangle(x, y, x + sx * size, y, x, y + sy * size);
      }
    }
  }

  private createHud(): void {
    this.playerBars = this.createHudBars(28, 52, 'player');
    const saved = this.resumeState;
    if (saved?.player.epResidue) {
      this.playerBars.ribbon.restoreResidue(saved.player.epResidue, saved.turn);
    } else if (RUN_STATE.eventBattleId === 'prologue' && (saved?.turn ?? 0) <= 1) {
      this.playerBars.ribbon.seedFullResidue();
    }
    saved?.enemies.forEach(({ epResidue }, index) => {
      if (epResidue) this.enemyViewFor(this.enemies[index])?.bars.ribbon.restoreResidue(epResidue, saved.turn);
    });
    this.playerHud = this.add.text(28, 22, '', this.hudStyle(17));
    this.playerHud.setY(this.playerBars.hpY - BAR_HEIGHT / 2 - this.playerHud.height - RIBBON_HUD.nameGap);
    paintBehindLabel(this.playerHud, CRAYON_COLORS.player, 18, 3, { surface: 'label' });
    this.createEnergyHud();
    this.createStatusIconAreas();
    const lastRelicRowY = this.createRelicHud();

    this.createPileHud();
    this.createBattleLogPanel(lastRelicRowY);

    this.resultOverlay = this.add.container(0, 0);
    this.resultOverlay.setDepth(3000);
    this.resultOverlay.setVisible(false);

    this.modalOverlay = this.add.container(0, 0);
    this.modalOverlay.setDepth(7000);
    this.modalOverlay.setVisible(false);

    this.pileOverlay = this.add.container(0, 0);
    this.pileOverlay.setDepth(6100); // Above Settings, below card Tips.
    this.pileOverlay.setVisible(false);
    this.cardInspection = new CardInspection(this, () => this.hideStatusTooltip(), () => this.restoreHandHoverAfterInspection());

    this.createStatusTooltip();
  }

  private createBattleLogPanel(lastRelicRowY = 0): void {
    const x = 300;
    const y = 150;
    const width = 280;
    const { height } = this.logLayout;
    const bottom = y + height;
    const { topPadding, bottomMargin, lineHeight, entryGap } = this.logLayout;
    const minHeight = topPadding + bottomMargin + 3 * lineHeight + 2 * entryGap;
    const maxHeight = Math.max(minHeight, Math.floor(bottom - RELIC_HUD_LAYOUT.y - lastRelicRowY - RELIC_HUD_LAYOUT.iconSize / 2 - 6));
    const clampHeight = (value: number) => Phaser.Math.Clamp(Math.round(value), minHeight, maxHeight);
    const panelHeight = clampHeight(USER_SETTINGS.value.battleLogHeight ?? height);
    const maxLogLines = Math.ceil(maxHeight / lineHeight);
    const scrollbarThumbHeight = 38;
    const scrollbarTop = topPadding;
    this.logPaper = new BattleLogPaper(this, width, panelHeight, minHeight, maxHeight, () => {
      for (const text of this.logTextObjects) {
        if (text.visible) text.setAlpha(this.logLineAlpha(text.y, topPadding, lineHeight));
      }
    });
    this.logHitArea = this.add.rectangle(0, 0, width, panelHeight, 0xffffff, 0);
    this.logHitArea.setOrigin(0, 0);
    this.logHitArea.setInteractive({ useHandCursor: true });
    onPrimaryClick(this.logHitArea, (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation();
      if (this.logHistoryMode) return;
      this.logHistoryMode = true;
      this.logPanel.setDepth(45);
      playSe('log');
      this.logPaper.setActive(true);
      this.logScrollOffset = 0;
      this.renderBattleLog();
    });

    const createLogText = () => {
      const text = this.add.text(14, 0, '', {
        fontFamily: GAME_FONT,
        fontSize: '14px',
        color: '#dfe8f5',
      });
      setPunctuationAwareWordWrap(text, width - 39, 'character');
      return text;
    };
    this.logTextObjects = Array.from({ length: maxLogLines }, createLogText);
    this.logMeasureText = createLogText().setVisible(false);

    this.logScrollbar = this.add.rectangle(width - 12, scrollbarTop, 5, scrollbarThumbHeight, 0x8fa4c2, 0.8);
    this.logScrollbar.setOrigin(0.5, 0);
    this.logScrollbar.setInteractive({ draggable: true });
    this.input.setDraggable(this.logScrollbar);
    this.logScrollbar.on('drag', (pointer: Phaser.Input.Pointer, _dragX: number, dragY: number) => {
      if (!pointer.leftButtonDown()) return;
      if (!this.logHistoryMode) {
        return;
      }
      const maxOffset = this.maxBattleLogScrollOffset();
      const scrollbarTravel = this.battleLogScrollbarTravel();
      const localY = Phaser.Math.Clamp(dragY, scrollbarTop, scrollbarTop + scrollbarTravel);
      const ratio = (scrollbarTop + scrollbarTravel - localY) / scrollbarTravel;
      this.logScrollOffset = Phaser.Math.Clamp(Math.round(ratio * maxOffset), 0, maxOffset);
      this.renderBattleLog();
    });

    const roll = this.logPaper.topEdge;
    this.logResizeHandle = this.add.rectangle(roll.x, roll.y, roll.displayWidth, roll.displayHeight, 0xffffff, 0);
    this.logResizeHandle.setOrigin(0, 0);
    this.logResizeHandle.setInteractive({ cursor: 'ns-resize', draggable: true });
    const resize = (requested: number) => {
      const next = clampHeight(requested);
      if (next === this.logHitArea.height) return;
      this.logPanel.y = bottom - next;
      this.logPaper.resize(next);
      this.logHitArea.setSize(width, next);
      this.renderBattleLog();
    };
    let grabOffset = 0;
    let moved = false;
    let lastTap: { time: number; x: number; y: number } | undefined;
    this.logResizeHandle.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 0) return;
      grabOffset = logical(pointer.y) - this.logPanel.y;
      moved = false;
    });
    this.logResizeHandle.on('drag', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.leftButtonDown() || !this.logHistoryMode) return;
      if (!moved && Math.abs(logical(pointer.y) - logical(pointer.downY)) < 3) return;
      moved = true;
      lastTap = undefined;
      resize(bottom - logical(pointer.y) + grabOffset);
    });
    this.logResizeHandle.on('dragend', () => {
      if (moved) {
        USER_SETTINGS.update({ battleLogHeight: this.logHitArea.height });
      }
    });
    onPrimaryClick(this.logResizeHandle, pointer => {
      if (moved) return;
      if (lastTap && pointer.upTime - lastTap.time <= 400
        && Math.hypot(logical(pointer.x) - lastTap.x, logical(pointer.y) - lastTap.y) <= 6) {
        resize(height);
        USER_SETTINGS.update({ battleLogHeight: undefined });
        lastTap = undefined;
      } else {
        lastTap = { time: pointer.upTime, x: logical(pointer.x), y: logical(pointer.y) };
      }
    });

    this.logPanel = this.add.container(x, bottom - panelHeight, [this.logPaper.image, this.logPaper.topEdge, this.logHitArea, ...this.logTextObjects, this.logScrollbar, this.logResizeHandle]);
    this.logPanel.setDepth(28);
    this.renderBattleLog();

    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _objects: Phaser.GameObjects.GameObject[], _dx: number, dy: number) => {
      if (!this.logHistoryMode) {
        return;
      }
      const maxOffset = this.maxBattleLogScrollOffset();
      this.logScrollOffset = Phaser.Math.Clamp(this.logScrollOffset + (dy > 0 ? -1 : 1), 0, maxOffset);
      this.renderBattleLog();
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 0) return;
      if (!this.logHistoryMode) {
        return;
      }

      const localX = logical(pointer.x) - this.logPanel.x;
      const localY = logical(pointer.y) - this.logPanel.y;
      const insideLog = localX >= 0 && localX <= width && localY >= 0 && localY <= this.logHitArea.height;
      const onRoll = localY >= roll.y && localY < roll.y + roll.displayHeight && localX >= roll.x && localX <= roll.x + roll.displayWidth;
      if (!insideLog && !onRoll) {
        lastTap = undefined;
        playSe('back');
        this.closeLogHistoryMode();
      }
    });
  }

  private closeLogHistoryMode(): void {
    this.logHistoryMode = false;
    this.logPanel.setDepth(28);
    this.logPaper.setActive(false);
    this.logScrollOffset = 0;
    this.renderBattleLog();
  }

  private createPileHud(): void {
    this.deckPileText = this.add.text(34, 658, '', this.hudStyle(17)).setDepth(35);
    this.handPileText = this.add.text(1055, 660, '', this.hudStyle(14)).setDepth(35);
    paintBehindLabel(this.handPileText, CRAYON_COLORS.hpIntent, 14, 7, { surface: 'label' });
    this.discardPileText = this.add.text(1150, 660, '', this.hudStyle(17)).setDepth(35);
    this.exhaustedPileText = this.add.text(1150, 692, '', this.hudStyle(17)).setDepth(35);
    const bind = (label: Phaser.GameObjects.Text, open: () => void) => {
      const paint = paintBehindLabel(label, CRAYON_COLORS.button, 12, 8, { surface: 'button' });
      label.setInteractive({useHandCursor:true});
      label.on('pointerover', () => { label.setColor('#ffffff'); paint.setHoverColor(CRAYON_COLORS.hover); });
      label.on('pointerout', () => { label.setColor('#f1f5f9'); paint.setHoverColor(); });
      onButtonClick(label, open, 'menu');
      KeyboardNavigation.for(this).register(label, { group: 'piles' });
    };
    bind(this.deckPileText, () => this.showPileOverlay('Deck', this.sortedDrawPileForDisplay()));
    bind(this.discardPileText, () => this.showPileOverlay('Discard', this.deck.discardPile));
    bind(this.exhaustedPileText, () => this.showPileOverlay('Exhausted', this.deck.exhaustedPile));
  }

  private sortedDrawPileForDisplay(): CardInstance[] {
    return [...this.deck.drawPile].sort((a, b) => this.cardUidOrder(a.uid) - this.cardUidOrder(b.uid));
  }

  private cardUidOrder(uid: string): number {
    const value = Number(uid.split('-').pop());
    return Number.isFinite(value) ? value : 0;
  }

  private showPileOverlay(titleText: 'Deck' | 'Discard' | 'Exhausted', cards: CardInstance[]): void {
    if (this.modalOverlay.visible) return;
    this.hidePileOverlay();
    this.hoverRelease?.remove(false);
    this.hoveredCardUid = undefined;
    if (!this.handInputLocked) this.applyHoverLayout(160);
    this.hideStatusTooltip();
    populatePileBrowser(this, this.pileOverlay, cards, {
      title: titleText === 'Deck' ? this.uiText('Draw pile', '山札')
        : titleText === 'Exhausted' ? this.uiText('Exhausted', '除外済') : this.uiText('Discard pile', '捨て札'),
      subtitle: titleText === 'Deck'
        ? this.uiText('Cards remaining · display order is not draw order', '残りのカード一覧・表示順はドロー順とは異なります')
        : titleText === 'Exhausted'
          ? this.uiText('Removed cards · do not return to the draw pile this battle', 'この戦闘で除外・消滅したカード・山札には戻りません')
          : this.uiText('Used cards · shuffled into the draw pile when it runs out', '使用済みカード・山札がなくなるとシャッフルして戻ります'),
      close: () => this.hidePileOverlay(),
      preview: (card, x, y, scale) => this.createCardPreview(cardInstanceDefinition(card), x, y, scale),
      bindTips: (view, hit, pointerInView) => {
        bindCardTermHover(this, view.getData('cardDescription'), this.tooltipHover, {
          enabled: () => this.pileOverlay.visible && !this.modalOverlay.visible && pointerInView()
            && Boolean(hit.input?.enabled) && hit.getBounds().contains(logical(this.input.activePointer.x), logical(this.input.activePointer.y)),
          describe: (term) => this.cardTermDescription(term),
          visible: () => this.statusTooltip.visible && this.statusTooltipOwner === view,
          show: (text, bounds, term) => {
            this.clearStatusTooltipSource();
            this.statusTooltipOwner = view;
            this.showStatusTooltipText(text, bounds.centerX - TOOLTIP_LAYOUT.maxWidth / 2, bounds.top - 4, true, term);
          },
        });
      },
    });
  }

  private hidePileOverlay(): void {
    this.hideStatusTooltip();
    this.tweens.killTweensOf(this.pileOverlay);
    this.pileOverlay.removeAll(true);
    this.pileOverlay.setVisible(false);
  }

  private createCardPreview(definition: CardDefinition, x: number, y: number, scale: number): Phaser.GameObjects.Container {
    const { container, description } = createCardShell(this, definition, this.localizeDisplayText(definition.name));
    container.setPosition(x, y).setScale(scale);
    this.renderCardEffectText(description, cardDescriptionLines(definition));
    return container;
  }

  private createStatusIconAreas(): void {
    this.playerStatusIcons = this.add.container(PLAYER_STATUS_HUD_LAYOUT.x, PLAYER_STATUS_HUD_LAYOUT.y);
    this.playerStatusIcons.setDepth(BattleReactions.depth + 1);

  }

  private createRelicHud(): number {
    this.relicIcons = this.add.container(RELIC_HUD_LAYOUT.x, RELIC_HUD_LAYOUT.y);
    this.relicIcons.setDepth(35);

    const grid = relicGrid(RELIC_HUD_LAYOUT, ICON_HUD_LAYOUT.gap);
    this.player.relicIds.forEach((relicId, index) => {
      const relic = RELIC_DEFINITIONS[relicId];
      if (!relic) {
        return;
      }

      const { x, y } = grid.offset(index);
      const { group: iconGroup, icon, label, getLabelText } = createDataIcon(this, 'Relic', relic.id, relic, RELIC_HUD_LAYOUT.iconSize, { counter: relic.counter });
      iconGroup.setPosition(x, y);
      iconGroup.setData('refreshIconText', () => label.setText(getLabelText()));

      this.tooltipHover.bind(icon, () => {
        this.clearStatusTooltipSource();
        this.showStatusTooltipText(
          relicTipDescription(relic, this.player.orgasmCount, SETTINGS_STATE.language,
            text => this.localizeDisplayText(text, { relic, flavorValues: relicTextReplacements(relic, this.player.orgasmCount) })),
          this.relicIcons.x + x - 8,
          this.relicIcons.y + y + RELIC_HUD_LAYOUT.iconSize / 2 + 11, false, relic.id, undefined, true,
        );
      });

      KeyboardNavigation.for(this).register(icon, { group: 'relics' });
      this.relicIconViews.set(relic.id, iconGroup);
      this.relicIcons.add(iconGroup);
    });
    return grid.offset(Math.max(0, this.player.relicIds.length - 1)).y;
  }

  private relicTriggersForTiming(timing: EffectTiming): IndexedRelicTrigger[] {
    return this.relicsByTiming.get(timing) ?? [];
  }

  private statusHasTiming(status: StatusEffect, timing: EffectTiming): boolean {
    return statusTriggersForTiming(status, timing).length > 0;
  }

  private playerEffectiveMaxEp(): number {
    return this.player.effectiveMaxEp;
  }

  private isPlayerMaxEpModified(): boolean {
    return this.playerEffectiveMaxEp() !== this.player.maxEp;
  }

  private battleEventContext(input: BattleEventContextInput): BattleEventContext {
    const actor = input.actor ?? this.player;
    return {
      sourceName: input.sourceName ?? 'System',
      player: this.player,
      enemies: this.enemies,
      actor,
      selectedEnemy: this.enemy,
      cardsPlayedThisTurn: this.cardsPlayedThisTurn,
      isPlayerTurn: this.isPlayerTurn,
      ...input,
    };
  }

  private sourceDisplayName(context: BattleEventContext): string {
    return this.sourceDisplayNameForLanguage(context, SETTINGS_STATE.language);
  }

  private sourceDisplayNameForLanguage(context: BattleEventContext, language: Language): string {
    return this.sourceDisplayNameFromContext(context, language);
  }

  private sourceDisplayNameFromContext(context: Partial<BattleEventContext> | undefined, language: Language): string {
    if (!context) {
      return '';
    }
    if (context.card) {
      const displayName = context.flavorValues?.cardDisplayName;
      if (displayName) {
        return typeof displayName === 'object'
          ? localize(displayName, language)
          : String(displayName);
      }
      return localize(context.card.name, language);
    }
    if (context.relic) {
      return localize(context.relic.name, language);
    }
    if (context.status) {
      return this.statusDisplayNameForLanguage(context.status, language);
    }
    if (context.intent) {
      return localize(context.intent.label, language);
    }
    if (context.sourceName === 'System') {
      return language === 'ja' ? 'システム' : 'System';
    }
    return context.sourceName ?? '';
  }

  private combatantDisplayName(combatant: Player | Enemy): string {
    return this.combatantDisplayNameForLanguage(combatant, SETTINGS_STATE.language);
  }

  private combatantDisplayNameForLanguage(combatant: Player | Enemy, language: Language): string {
    if (combatant === this.player) {
      return localize(this.player.definition.name, language);
    }
    if (combatant instanceof Enemy) {
      const index = this.enemies.indexOf(combatant);
      if (index >= 0) {
        return this.enemyDisplayNamesForLanguage(this.enemies, language)[index] ?? localize(combatant.definition.name, language);
      }
      return localize(combatant.definition.name, language);
    }
    return combatant.name;
  }

  private combatantDisplayNames(combatant: Player | Enemy): { en: string; ja: string } {
    return {
      en: this.combatantDisplayNameForLanguage(combatant, 'en'),
      ja: this.combatantDisplayNameForLanguage(combatant, 'ja'),
    };
  }

  private relatedIntrusionPartForEnemy(enemy: Enemy): { en: string; ja: string } | undefined {
    if (!enemy.definition.intrusionPart) {
      return undefined;
    }

    return {
      en: this.interpolateIntrusionPartText(enemy.definition.intrusionPart, { triggerEnemy: enemy }, 'en'),
      ja: this.interpolateIntrusionPartText(enemy.definition.intrusionPart, { triggerEnemy: enemy }, 'ja'),
    };
  }

  private statusDisplayName(status: StatusEffect): string {
    return this.statusDisplayNameForLanguage(status, SETTINGS_STATE.language);
  }

  private statusDisplayNameForLanguage(status: StatusEffect, language: Language): string {
    return localize(STATUS_DESCRIPTIONS[status]?.name ?? status, language);
  }

  private addStatusRemovalFlavorEvent(context: BattleEventContext, effect: EffectDefinition, removedStatus: StatusEffect): void {
    const transitionTarget = this.statusTransitionTargetForRemoval(context, effect, removedStatus);
    if (transitionTarget) {
      this.addGlobalFlavorEvent(
        statusNoticeKind(removedStatus, transitionTarget) === 'important'
          ? FLAVOR_EVENTS.Status.ChangeImportant
          : FLAVOR_EVENTS.Status.Change,
        {
          ...context,
          flavorValues: {
            fromStatus: l(
              this.statusDisplayNameForLanguage(removedStatus, 'en'),
              this.statusDisplayNameForLanguage(removedStatus, 'ja'),
            ),
            toStatus: l(
              this.statusDisplayNameForLanguage(transitionTarget, 'en'),
              this.statusDisplayNameForLanguage(transitionTarget, 'ja'),
            ),
          },
        },
      );
      return;
    }

    const sourceEn = this.sourceDisplayNameForLanguage(context, 'en');
    const sourceJa = this.sourceDisplayNameForLanguage(context, 'ja');
    const statusEn = this.statusDisplayNameForLanguage(removedStatus, 'en');
    const statusJa = this.statusDisplayNameForLanguage(removedStatus, 'ja');
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Status.Remove, {
      ...context,
      status: removedStatus,
      flavorValues: {
        status: l(statusEn, statusJa),
        sourceIsStatus: sourceEn === statusEn || sourceJa === statusJa,
        statusIsImportant: statusNoticeKind(removedStatus) === 'important',
      },
    });
  }

  private statusTransitionTargetForRemoval(
    context: BattleEventContext,
    effect: EffectDefinition,
    removedStatus: StatusEffect,
  ): StatusEffect | undefined {
    if (effect.kind !== 'removeStatus' || !context.status) {
      return undefined;
    }

    const transitionTarget = STATUS_REMOVAL_TRANSITIONS[removedStatus];
    return transitionTarget === context.status ? transitionTarget : undefined;
  }

  private statusRemovalLogKind(context: BattleEventContext, effect: EffectDefinition, removedStatus: StatusEffect): BattleLogKind {
    const transitionTarget = this.statusTransitionTargetForRemoval(context, effect, removedStatus);
    return statusNoticeKind(removedStatus, transitionTarget);
  }

  private statusTriggersForTiming(timing: EffectTiming, context: Partial<BattleEventContext> = {}): IndexedStatusTrigger[] {
    const triggers: IndexedStatusTrigger[] = [];

    const addTriggers = (owner: Player | Enemy, ownerType: 'player' | 'enemy') => {
      if (context.statusOwner && context.statusOwner !== owner) {
        return;
      }

      for (const [status, stacks] of owner.statuses.entries()) {
        if (stacks <= 0 || (context.status && context.status !== status)) {
          continue;
        }

        const definition = STATUS_DESCRIPTIONS[status];
        if (!definition || !definition.allowedOwners.includes(ownerType)) {
          continue;
        }

        const candidateTriggers = [
          ...statusTriggersForTiming(status, timing),
          ...(owner instanceof Enemy ? owner.definition.statusTriggers?.[status]?.filter((trigger) => trigger.timing === timing) ?? [] : []),
        ];
        for (const trigger of candidateTriggers) {
          const triggerContext = this.battleEventContext({
            ...context,
            source: 'status',
            sourceName: this.statusDisplayName(status),
            actor: owner,
            statusOwner: owner,
            status,
            statusStacks: stacks,
            statusTrigger: trigger,
            triggerEnemy: context.triggerEnemy ?? context.selectedEnemy ?? (owner instanceof Enemy ? owner : undefined) ?? this.bindingEnemyForContext({ ...context, status }),
          });
          if (evaluateConditions(trigger.conditions, triggerContext)) {
            triggers.push({ status, definition, trigger, owner });
          }
        }
      }
    };

    addTriggers(this.player, 'player');
    for (const view of this.enemyViews) {
      if (!view.enemy.isDefeated) {
        addTriggers(view.enemy, 'enemy');
      }
    }

    return triggers.sort((a, b) => (a.trigger.order ?? 100) - (b.trigger.order ?? 100));
  }

  private async runBattleStartHooks(): Promise<void> {
    await this.applyRelicTriggerBatch(this.relicTriggersForTiming(EFFECT_TIMINGS.BattleStart));
  }

  private runCardDrawnHooks(context: Partial<BattleEventContext>): Promise<string[]> {
    return this.applyRelicTriggerBatch(this.relicTriggersForTiming(EFFECT_TIMINGS.CardDrawn), context);
  }

  private runBlockGainedHooks(context: Partial<BattleEventContext>): void {
    void this.applyRelicTriggerBatch(this.relicTriggersForTiming(EFFECT_TIMINGS.BlockGained), context);
  }

  private runEnemyDamagedHooks(context: Partial<BattleEventContext>): void {
    void this.applyRelicTriggerBatch(this.relicTriggersForTiming(EFFECT_TIMINGS.EnemyDamaged), context);
  }

  private prepareRelicTrigger(entry: IndexedRelicTrigger, context: BattleEventContext): boolean {
    if (!evaluateConditions(entry.trigger.conditions, context)) {
      return false;
    }

    if (entry.trigger.chance !== undefined) {
      const chancePassed = this.battleRandom() < entry.trigger.chance;
      this.addFlavorEvent(entry.trigger.flavors, chancePassed ? FLAVOR_EVENTS.Effect.ChanceSuccess : FLAVOR_EVENTS.Effect.ChanceFailure, context);
      if (!chancePassed) {
        return false;
      }
    }
    return true;
  }

  private async applyRelicTriggerBatch(entries: IndexedRelicTrigger[], context: Partial<BattleEventContext> = {}): Promise<string[]> {
    // Commit conditions and chance once for this event, before applying its effects.
    const prepared = entries.map(entry => ({ entry, context: this.battleEventContext({
      ...context, source: 'relic', damageOrigin: 'relic', sourceName: localize(entry.relic.name), actor: this.player, relic: entry.relic,
    }) })).filter(item => this.prepareRelicTrigger(item.entry, item.context));
    const activated = new Set<string>();
    const messages: string[] = [];
    for (const item of prepared) messages.push(...await this.applyRelicTriggerEffects(item.entry, item.context, true, activated));
    return messages;
  }

  private async applyRelicTriggerEffects(entry: IndexedRelicTrigger, context: BattleEventContext, prepared = false, activated = new Set<string>()): Promise<string[]> {
    if (!prepared && !this.prepareRelicTrigger(entry, context)) return [];

    let announced = false;
    const onApplied = (appliedContext: BattleEventContext) => {
      if (appliedContext.source !== 'relic' || appliedContext.relic?.id !== entry.relic.id || announced) return;
      announced = true;
      if (!activated.has(entry.relic.id)) {
        activated.add(entry.relic.id);
        this.pulseRelicIcons([entry.relic.id]);
      }
      this.addFlavorEvent(entry.relic.flavors, FLAVOR_EVENTS.Relic.Trigger, context);
      this.addFlavorEvent(entry.trigger.flavors, FLAVOR_EVENTS.Relic.Trigger, context);
    };
    const result = await this.executeEffects(entry.trigger.effects, context, onApplied);

    this.updateHud();
    return result.messages;
  }

  private async executeEffects(
    effects: EffectDefinition[],
    context: BattleEventContext,
    onApplied?: (context: BattleEventContext) => void,
    inheritedHits?: ActionOverlayHits,
  ): Promise<EffectExecutionResult> {
    const result: EffectExecutionResult = {
      overlayHits: inheritedHits ?? ((context.source === 'card' || context.source === 'enemyIntent')
        ? this.portraitOverlay?.actionHits() : undefined),
      onApplied,
      messages: [],
      causedPlayerOrgasm: false,
      damagedEnemies: new Map(),
    };

    // Connection states must exist when damage starts, including reaction actions.
    const enemyAction = context.source === 'enemyIntent' && context.actor instanceof Enemy;
    const orderedEffects = enemyAction ? this.effectsByPriority(effects, effect =>
      effect.kind === 'status' && effect.target === 'self' && effect.status && this.isIntrudedStatus(effect.status) ? 0 : 1,
    ) : effects;
    let finishEpResetOnly = false;
    for (const effect of orderedEffects) {
      if (finishEpResetOnly && (effect.kind !== 'epReserveHeal' || effect.target !== 'player')) continue;
      // An orgasm-triggered counter can defeat the actor before its remaining effects.
      if (enemyAction && context.actor.isDefeated) break;
      if (context.skipEffectKinds?.has(effect.kind)) {
        continue;
      }

      if (effect.onlyDuringPlayerTurn && !this.isPlayerTurn) {
        continue;
      }

      await this.executeEffect(effect, context, result);
      await this.flushComboActions(result);

      if (this.player.isDefeated) {
        // Remaining Pleasure gain still resolves after a lethal hit. Finish this
        // peak's floor adjustment with the usual conditions and stack rules.
        if (context.statusTrigger?.timing !== EFFECT_TIMINGS.PlayerOrgasm) break;
        finishEpResetOnly = true;
      }
    }

    if (!inheritedHits) result.overlayHits?.finish();
    this.updateHud();
    return result;
  }

  private async executeEffect(
    effect: EffectDefinition,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): Promise<void> {
    if (effect.unlessPlayerOrgasm && context.cardOrgasmStart !== undefined && this.player.orgasmsThisBattle > context.cardOrgasmStart) return;
    if (effect.kind === 'repeatSequence') {
      for (let cycle = 0; cycle < effect.amount; cycle++) {
        const targets = connectedTargets(context.card, this.enemies);
        if (!canRepeatSequence(effect, this.player, targets)) break;
        // Flavor sees HP before payment on every cycle, including the first.
        this.addFlavorEvent(effect.flavors, FLAVOR_EVENTS.Effect.Trigger, context);
        const plan = { repeats: targets.length, parts: connectedParts(context.card, this.enemies) };
        this.player.hp -= effect.hpCost ?? 0;
        if (effect.statusCost) this.player.consumeStatus(effect.statusCost.status, effect.statusCost.amount);
        this.updateHud();
        result.onApplied?.(context);
        this.mergeEffectExecutionResult(result, await this.executeEffects(effect.sequence ?? [], { ...context, cardSelfEpDamagePlan: plan }));
      }
      return;
    }
    if (effect.kind === 'blockToHpDamage') {
      const targets = this.effectTargets(effect, context);
      if (!targets.length) return;
      const amount = Math.min(this.player.block, Math.ceil(this.player.block * effect.amount));
      this.player.block -= amount;
      this.mergeEffectExecutionResult(result, await this.executeEffects([{ ...effect, kind: 'hpDamage', amount }], context, result.onApplied));
      return;
    }
    if (effect.kind === 'addCardToHand') {
      const added = await this.addEffectCardsToHand(effect, context, this.effectAmountForContext(effect, context.actor));
      if (added.count > 0) {
        result.onApplied?.(context);
        const cardName = added.cardName ?? l('card', 'カード');
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.AddCardToHand, {
          ...context,
          flavorValues: { amount: added.count, card: cardName },
        });
        result.messages.push(`${context.sourceName}: add ${added.count} ${localize(cardName)}`);
      }
      return;
    }

    if (effect.kind === 'drawCards') {
      const drawn = await this.drawCards(this.effectAmountForContext(effect, context.actor), true);
      if (drawn.length > 0) {
        result.onApplied?.(context);
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.DrawCards, {
          ...context,
          flavorValues: { amount: drawn.length },
        });
        result.messages.push(`${context.sourceName}: draw ${drawn.length}`);
      }
      return;
    }

    if (['inspectDeck', 'exhaustHandDraw', 'removeGeneratedCards', 'transformGeneratedCards', 'chooseEffect', 'clearConnections'].includes(effect.kind)) {
      await this.executeCardTactic(effect, context, result); return;
    }

    const targets = this.effectTargets(effect, context);
    if (targets.length === 0) {
      return;
    }

    for (const target of targets) {
      const targetContext = this.battleEventContext({
        ...context,
        target,
        selectedEnemy: target instanceof Enemy ? target : context.selectedEnemy,
        triggerEnemy: target instanceof Enemy ? target : context.triggerEnemy,
      });
      const repeatCount = this.effectRepeatCount(effect, targetContext);
      for (let repeat = 0; repeat < repeatCount; repeat += 1) {
        const repeatContext = this.effectRepeatContext(effect, targetContext, repeat);
        if (effect.chance !== undefined) {
          const chancePassed = this.battleRandom() < this.effectChance(effect, repeatContext);
          this.addFlavorEvent(effect.flavors, chancePassed ? FLAVOR_EVENTS.Effect.ChanceSuccess : FLAVOR_EVENTS.Effect.ChanceFailure, repeatContext);
          if (!chancePassed) {
            continue;
          }
        }

        this.addFlavorEvent(effect.flavors, FLAVOR_EVENTS.Effect.Trigger, repeatContext);

        const rawAmount = this.effectAmountForContext(effect, target, repeatContext);
        this.addRandomAmountFlavors(effect, rawAmount, repeatContext);
        if (effect.kind === 'epDamage' && target === this.player && result.overlayHits) {
          result.overlayHits.hit(this.resolvePlayerEpDamageParts(effect, repeatContext));
        }

        if (effect.kind !== 'status'
          && effect.kind !== 'removeStatus'
          && effect.kind !== 'discardHand'
          && effect.kind !== 'setEpReserveRatio'
          && effect.kind !== 'setEpReserve'
          && effect.kind !== 'setEp'
          && effect.kind !== 'setEpRatio'
          && effect.kind !== 'retainBlock'
          && effect.kind !== 'energyGain'
        && rawAmount <= 0) {
          if (effect.kind === 'epDamage' && target instanceof Enemy) {
            await this.applyEffectEpDamage(effect, target, rawAmount, repeatContext, result);
          }
          continue;
        }

        if (effect.kind === 'epHold' && target === this.player) {
          if (!this.epHold?.armed) {
            this.armEpHold(repeatContext.source === 'card' ? repeatContext.card?.id : undefined);
            result.onApplied?.(repeatContext);
          }
        } else if (effect.kind === 'epReserveGain' && target === this.player) {
          const next = Math.min(Math.floor(this.playerEffectiveMaxEp() * 0.9), this.playerEpReserveValue + rawAmount);
          if (next > this.playerEpReserveValue) result.onApplied?.(repeatContext);
          this.setPlayerEpReserveValue(next, this.playerEffectiveMaxEp(), true);
          if (this.player.ep < next) await this.setPlayerEpByEffect(next);
        } else if (effect.kind === 'energyGain') {
          this.applyEffectEnergyGain(rawAmount, repeatContext, result);
        } else if (effect.kind === 'status' && (effect.status || effect.statusGroup)) {
          await this.applyEffectStatus(effect, target, rawAmount, repeatContext, result);
        } else if (effect.kind === 'removeStatus') {
          const removedStatuses = this.removeStatusByEffect(target, effect, repeatContext.status ?? effect.status ?? 'Aftershocks');
          if (removedStatuses.length > 0) {
            result.onApplied?.(repeatContext);
            if (target === this.player && removedStatuses.includes('Bound')) {
              await this.clearBindingDependents();
            }
            this.syncPlayerFaintedPose(true);
            this.refreshHandCardUsabilities();
            for (const removedStatus of removedStatuses) {
              const kind = this.statusRemovalLogKind(repeatContext, effect, removedStatus);
              this.addStatusRemovalFlavorEvent(repeatContext, effect, removedStatus);
              this.playStatusRemovedMotion(target, removedStatus, repeatContext);
              if (kind === 'important') {
                await this.wait(IMPORTANT_LOG_PAUSE_MS, true);
              }
            }
            result.messages.push(`${repeatContext.sourceName}: removed ${removedStatuses.join(', ')}`);
          }
        } else if (effect.kind === 'discardHand' && target === this.player) {
          if (this.deck.hand.length > 0) result.onApplied?.(repeatContext);
          await this.discardHandWithAnimation();
          this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.DiscardHand, repeatContext);
          result.messages.push(`${repeatContext.sourceName}: discard hand`);
        } else if ((effect.kind === 'setEpReserveRatio' || effect.kind === 'setEpReserve') && target === this.player) {
          const value = effect.kind === 'setEpReserveRatio' ? Math.floor(this.epRatioBase(effect).value * effect.amount) : rawAmount;
          if (value !== this.playerEpReserveValue) result.onApplied?.(repeatContext);
          this.setPlayerEpReserveValue(value, this.playerEffectiveMaxEp(), true);
          if (this.player.ep < this.playerEpReserveValue) {
            await this.setPlayerEpByEffect(this.playerEpReserveValue);
          }
          this.addGlobalFlavorEvent(effect.kind === 'setEpReserveRatio' ? FLAVOR_EVENTS.Effect.SetEpReserveRatio : FLAVOR_EVENTS.Effect.SetEpReserve, {
            ...repeatContext,
            flavorValues: { ...repeatContext.flavorValues, amount: this.playerEpReserveValue },
          });
          result.messages.push(`${repeatContext.sourceName}: Pleasure floor`);
        } else if ((effect.kind === 'setEp' || effect.kind === 'setEpRatio') && target === this.player) {
          const value = effect.kind === 'setEpRatio' ? Math.floor(this.epRatioBase(effect).value * effect.amount) : rawAmount;
          // An explicit reset also empties stored overflow. A newly armed hold is still available.
          const resetHold = effect.kind === 'setEp' && value === 0 && this.epHold?.stored.length ? this.epHold : undefined;
          if (value !== this.player.ep || resetHold) result.onApplied?.(repeatContext);
          if (resetHold) {
            resetHold.stored = [];
            if (!resetHold.armed) {
              this.epHold = undefined;
              this.playerBars.ribbon.clearHold();
            }
          }
          await this.setPlayerEpByEffect(value);
          this.addGlobalFlavorEvent(effect.kind === 'setEpRatio' ? FLAVOR_EVENTS.Effect.SetEpRatio : FLAVOR_EVENTS.Effect.SetEp, {
            ...repeatContext,
            flavorValues: { ...repeatContext.flavorValues, amount: this.player.ep },
          });
          result.messages.push(`${repeatContext.sourceName}: set EP ${this.player.ep}`);
        } else if (effect.kind === 'retainBlock' && target === this.player) {
          if (this.player.block > 0) result.onApplied?.(repeatContext);
          this.retainPlayerBlockThisTurn = true;
          this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.RetainBlock, repeatContext);
          result.messages.push(`${repeatContext.sourceName}: retain block`);
        } else if (effect.kind === 'epReserveHeal' && target === this.player) {
          if (this.playerEpReserveValue > 0) result.onApplied?.(repeatContext);
          const animate = repeatContext.source !== 'status';
          this.setPlayerEpReserveValue(Math.max(0, this.playerEpReserveValue - rawAmount), this.playerEffectiveMaxEp(), animate);
          if (!this.afterEpReset) this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.EpReserveHeal, repeatContext);
          result.messages.push(`${repeatContext.sourceName}: lower Pleasure floor`);
        } else if (effect.kind === 'hpHeal') {
          const before = new Map(target.statuses);
          this.applyEffectHpHeal(target, rawAmount, repeatContext, result);
          await this.notifyAutomaticStatusChanges(target, before);
        } else if (effect.kind === 'epHeal') {
          await this.applyEffectEpHeal(target, rawAmount, repeatContext, result);
        } else if (effect.kind === 'block') {
          result.onApplied?.(repeatContext);
          this.applyEffectBlock(target, rawAmount, repeatContext, result);
        } else if (effect.kind === 'hpDamage') {
          if (target === this.player && this.orgasmPresentation && this.orgasmPresentation.ordinal > ORGASM_CONTINUOUS_PLAYER_HP_DAMAGE_LIMIT) continue;
          result.onApplied?.(repeatContext);
          await this.applyEffectHpDamage(effect, target, rawAmount, repeatContext, result);
        } else if (effect.kind === 'epDamage') {
          await this.applyEffectEpDamage(effect, target, rawAmount, repeatContext, result);
        } else if (effect.kind === 'hpDrain' && target instanceof Enemy) {
          const before = new Map(this.player.statuses);
          this.applyEffectHpDrain(effect, target, rawAmount, repeatContext, result);
          await this.notifyAutomaticStatusChanges(this.player, before);
        }
      }
    }
  }

  private async removeTacticCards(cards: CardInstance[], soundOnRemoval = true): Promise<void> {
    const visible = cards.filter(card => this.cardViews.has(card.uid) && this.deck.hand.includes(card));
    visible.forEach(card => this.markCardExiting(card.uid));
    this.deck.removeCards(cards);
    await Promise.all(visible.map(card => new Promise<void>(resolve => {
      const view = this.cardViews.get(card.uid);
      const done = () => { this.removeExitingCard(card.uid); resolve(); };
      if (view) this.animateCardVanish(view.container, done, soundOnRemoval); else done();
    })));
    await this.renderHand();
  }

  private async clearBindingDependents(): Promise<void> {
    for (const owner of [this.player, ...this.enemies]) {
      const status = owner === this.player ? 'Escaping' : 'Binding';
      if (!owner.hasStatus(status)) continue;
      const before = new Map(owner.statuses);
      owner.statuses.delete(status);
      await this.notifyAutomaticStatusChanges(owner, before);
    }
    const escapeCards = [...this.deck.hand, ...this.deck.drawPile, ...this.deck.discardPile]
      .filter(card => card.definition.id === 'wriggleFree');
    if (escapeCards.length) await this.removeTacticCards(escapeCards);
  }

  private async executeCardTactic(effect: EffectDefinition, context: BattleEventContext, result: EffectExecutionResult): Promise<boolean> {
    if (effect.kind === 'clearConnections') {
      for (const target of this.effectTargets(effect, context)) {
        if (!(target instanceof Enemy)) continue;
        const before = new Map(target.statuses);
        const statuses = (effect.connectionParts ?? []).flatMap(part => [`Insert${part}`, `Intruded${part}`] as StatusEffect[]);
        for (const status of statuses) target.statuses.delete(status);
        if (statuses.some(status => before.has(status))) {
          result.onApplied?.(context);
          const cards = [...this.deck.hand, ...this.deck.drawPile, ...this.deck.discardPile].filter(card =>
            this.counterCardTargetEnemy(card.definition) === target && card.definition.purgeStatus && statuses.includes(card.definition.purgeStatus));
          await this.removeTacticCards(cards);
          await this.notifyAutomaticStatusChanges(target, before);
        }
      }
      return true;
    }
    if (!['inspectDeck', 'exhaustHandDraw', 'removeGeneratedCards', 'transformGeneratedCards', 'chooseEffect'].includes(effect.kind)) return false;
    if (!this.effectTargets(effect, context).includes(this.player)) return true;
    if (effect.kind === 'removeGeneratedCards') {
      const cards = [...this.deck.hand, ...this.deck.drawPile, ...this.deck.discardPile].filter(card => card.generated);
      await this.removeTacticCards(cards);
      this.queueComboEvent({ kind: 'exhaustGenerated', count: cards.length });
    } else if (effect.kind === 'transformGeneratedCards') {
      const definition = effect.cardId ? CARD_DEFINITIONS[effect.cardId] : undefined;
      if (!definition) return true;
      const candidates = transformCandidates(this.deck.hand, definition.id);
      await this.transformHandCards(candidates, definition);
      if (!this.sys.isActive()) return true;
    } else {
      this.hideStatusTooltip();
      const overlay = new CardTacticsOverlay(this);
      this.cardTactics = overlay;
      // Selection overlays sit below settings visually, but cannot open settings.
      // Disable its hit area too, including an already active hover highlight.
      const settings = this.settingsButtonBg;
      settings?.setHoverColor();
      settings?.disableInteractive();
      overlay.root.once('destroy', () => {
        if (settings?.active) settings.setInteractive({ useHandCursor: true });
      });
      try {
        if (effect.kind === 'inspectDeck') {
          const cards = this.deck.drawPile.slice(0, Math.max(0, Math.floor(effect.amount)));
          const { selection, origins } = await this.waitForBattleUi(overlay.inspect(cards, effect.takeCount ?? 1,
            (card, x, y, scale) => this.createCardPreview(cardInstanceDefinition(card), x, y, scale)));
          this.cardTactics = undefined;
          if (!this.sys.isActive()) return true;
          const drawn = this.deck.resolveInspection(cards, selection.hand, selection.discard, 10);
          const drawnIds = new Set(drawn.map(card => card.uid));
          const outgoing = cards.filter(card => origins.has(card.uid) && !drawnIds.has(card.uid));
          await Promise.all([
            this.renderHand(drawnIds, true, origins),
            ...outgoing.map(card => this.animateInspectionExit(card, origins.get(card.uid)!)),
          ]);
          if (drawn.length) this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.DrawCards, { ...context, flavorValues: { amount: drawn.length } });
        } else if (effect.kind === 'exhaustHandDraw') {
          let selected: Set<string>;
          this.handSelectionUids.clear();
          try {
            selected = await this.waitForBattleUi(overlay.selectHand(toggle => {
              this.handSelection = toggle;
              this.refreshHandCardUsabilities(); this.updateHandDepths();
            }, ids => {
              this.handSelectionUids = new Set(ids);
              this.refreshHandCardUsabilities();
            }, { selectSound: 'vanish' }));
          } finally {
            this.handSelectionUids.clear();
            this.handSelection = undefined; this.cardTactics = undefined;
            this.hoveredCardUid = undefined; this.updateHandDepths();
          }
          if (!this.sys.isActive()) return true;
          const cards = this.deck.hand.filter(card => selected.has(card.uid));
          await this.removeTacticCards(cards, false);
          this.queueComboEvent({ kind: 'exhaustGenerated', count: cards.filter(card => card.generated).length });
          if (cards.length) await this.drawCards(cards.length, true);
        } else {
          const choices = choiceEffects(context.cardInstance, effect);
          const describe = (choice: EffectDefinition) => cardDescriptionLines({ ...context.card!, description: undefined,
            effects: [choice], conditions: [], categories: [], temporary: false, vanish: false, textOrder: ['effects'] })
            .map(line => line.map(segment => segment.text).join('')).join('\n');
          const state = context.cardInstance?.choiceGrowth?.[effect.textId ?? 'choice'];
          const canGrow = (state?.uses ?? 0) < (effect.growthUses ?? 0);
          const selected = await this.waitForBattleUi(overlay.choose(choices.map(describe), choices.map((choice, index) => canGrow
            ? localize(CARD_TACTICS_UI.growthNext) + '\n' + describe({ ...choice, amount: choice.amount + effect.choices![index].amount })
            : localize(CARD_TACTICS_UI.growthFixed))));
          this.cardTactics = undefined;
          if (selected < 0 || !this.sys.isActive()) return true;
          this.mergeEffectExecutionResult(result, await this.executeEffects([choices[selected]], context, undefined, result.overlayHits));
          if (context.cardInstance) growUnchosenEffects(context.cardInstance, effect, selected);
        }
      } finally {
        overlay.destroy(); this.cardTactics = undefined; this.handSelection = undefined;
        KeyboardNavigation.for(this).clearSelection();
      }
    }
    result.onApplied?.(context);
    this.updateHud();
    return true;
  }

  private epRatioBase(effect: EffectDefinition): { value: number; name: LocalizedText } {
    switch (effect.ratioBase) {
      case 'playerCurrentEp':
        return { value: this.player.ep, name: l('current Pleasure', '現在の快感値') };
      case 'playerEpReserve':
        return { value: this.playerEpReserveValue, name: l('current Pleasure floor', '現在の快感値下限') };
      default:
        return { value: this.playerEffectiveMaxEp(), name: l('max EP', '最大EP') };
    }
  }

  private effectRepeatCount(effect: EffectDefinition, context?: BattleEventContext): number {
    if (effect.kind === 'status') {
      return 1;
    }
    const baseTimes = Math.max(1, effect.times ?? 1);
    if (
      context?.card?.connection
      && effect.kind === 'epDamage'
      && effect.target === 'player'
    ) {
      return baseTimes * (context.cardSelfEpDamagePlan?.repeats ?? Math.max(1, connectedTargets(context.card, this.enemies).length));
    }
    return baseTimes;
  }

  private effectRepeatContext(effect: EffectDefinition, context: BattleEventContext, repeatIndex: number): BattleEventContext {
    if (
      context.card?.connection
      && effect.kind === 'epDamage'
      && effect.target === 'player'
    ) {
      const parts = context.cardSelfEpDamagePlan?.parts ?? connectedParts(context.card, this.enemies);
      const part = parts[repeatIndex % parts.length];
      if (part) {
        return this.battleEventContext({
          ...context,
          flavorValues: {
            ...context.flavorValues,
            connectionEpDamagePart: part,
          },
        });
      }
    }

    return context;
  }

  private effectTargets(effect: EffectDefinition, context: BattleEventContext): (Player | Enemy)[] {
    const resolve = (): (Player | Enemy)[] => {
      if (effect.target === 'player') {
        return [this.player];
      }

      if (effect.target === 'self') {
        return [context.actor];
      }

      if (effect.target === 'triggerEnemy') {
        const triggerEnemy = context.triggerEnemy ?? this.bindingEnemyForContext(context);
        return triggerEnemy && !triggerEnemy.isDefeated ? [triggerEnemy] : [];
      }

      if (effect.target === 'selectedEnemy') {
        const cowgirlTargets = connectedTargets(context.card, this.enemies);
        if (cowgirlTargets.length > 0) {
          return cowgirlTargets;
        }
        if (context.card?.connection && !context.card.connection.fallbackPart) return [];
        return context.selectedEnemy && !context.selectedEnemy.isDefeated ? [context.selectedEnemy] : [];
      }

      if (effect.target === 'allEnemies') {
        return this.enemies.filter((enemy) => !enemy.isDefeated);
      }

      return [];
    };
    return resolve().filter(target => evaluateConditions(effect.targetConditions, this.battleEventContext({
      ...context, target, selectedEnemy: target instanceof Enemy ? target : context.selectedEnemy,
    })));
  }

  private enemyWithStatus(status: StatusEffect): Enemy | undefined {
    return this.enemies.find((enemy) => !enemy.isDefeated && enemy.hasStatus(status));
  }

  private uniqueEnemies(enemies: Enemy[]): Enemy[] {
    return enemies.filter((enemy, index) => enemies.indexOf(enemy) === index);
  }

  private effectAmountForContext(
    effect: EffectDefinition,
    target: Player | Enemy,
    context?: BattleEventContext,
  ): number {
    const baseAmount = this.effectAmount(effect, target);
    const randomizedAmount = effect.randomAmount
      ? Phaser.Math.Between(Math.ceil(effect.randomAmount.min), Math.ceil(effect.randomAmount.max))
      : baseAmount;
    if (context?.source === 'status' && effect.perStack) {
      return randomizedAmount * (context.statusStacks ?? 1);
    }
    return randomizedAmount;
  }

  private async transformRubCards(added: ReadonlySet<string>): Promise<void> {
    const chance = edgingRule(this.player.statuses)?.transformChance;
    if (!chance) return;
    const cards = this.deck.hand.filter(card => added.has(card.uid) && isRubCard(card.definition.id)
      && this.battleRandom() < chance);
    if (cards.length) await this.transformHandCards(cards, CARD_DEFINITIONS.edging);
  }

  private async transformHandCards(candidates: CardInstance[], definition: CardDefinition): Promise<void> {
    const wasLocked = this.handInputLocked;
    this.setHandInputLocked(true);
    try {
      await this.waitForBattleUi(Promise.all(candidates.map(async card => {
        const old = this.cardViews.get(card.uid);
        if (old) {
          old.ready = false;
          this.refreshHandCardUsability(old);
          this.tweens.killTweensOf(old.container);
          if (!await animateCardTransformation(this, old.container, 0.04, 0.35,
            CARD_TACTICS_UI.transformOutDuration, 'Sine.easeIn')) return;
        }
        if (!this.sys.isActive()) return;
        const x = old?.baseX ?? 640, y = old?.baseY ?? HAND_Y;
        old?.container.destroy(); this.cardViews.delete(card.uid);
        this.deck.transform(card, definition); // Also drops the old enemy-specific definition/link.
        const next = this.createCardView(card, x, y); this.cardViews.set(card.uid, next);
        next.ready = false;
        this.refreshHandCardUsability(next);
        next.container.setScale(0.04, 1).setAlpha(0.35);
        cardBurst(this, x, y, this.cardColor(definition), 100);
        await animateCardTransformation(this, next.container, 1, 1,
          CARD_TACTICS_UI.transformInDuration, 'Back.easeOut');
      })));
      if (this.sys.isActive()) await this.renderHand();
    } finally {
      if (this.sys.isActive()) this.setHandInputLocked(wasLocked);
    }
  }

  private async addEffectCardsToHand(
    effect: EffectDefinition,
    context: BattleEventContext,
    amount: number,
  ): Promise<AddCardsToHandResult> {
    if (!effect.cardId || amount <= 0) {
      return { count: 0 };
    }
    if (effect.cardAddVariant && context.actor instanceof Enemy && context.actor.isDefeated) {
      return { count: 0 };
    }

    const definition = CARD_DEFINITIONS[effect.cardId];
    if (!definition) {
      return { count: 0 };
    }

    const addedUids = new Set<string>();
    let addedCardName: LocalizedText | undefined;
    for (let i = 0; i < amount; i += 1) {
      const cardDefinition =
        effect.cardAddVariant === 'purgeForStatusOwner' && context.actor instanceof Enemy
          ? this.createPurgeCardDefinitionForEnemy(context.actor, context.status ?? effect.status ?? 'IntrudedA')
          : effect.cardAddVariant === 'pulloutForStatusOwner' && context.actor instanceof Enemy
            ? this.createPulloutCardDefinitionForEnemy(context.actor, context.status ?? effect.status ?? 'InsertV')
            : effect.cardAddVariant === 'wriggleFreeForStatusOwner' && context.actor instanceof Enemy
              ? this.createResistBindingCardDefinitionForEnemy(context.actor)
              : definition;
      if (cardDefinition !== definition && context.actor instanceof Enemy) {
        this.enemyLinkedCards.set(cardDefinition, context.actor);
      }
      const card = this.deck.addToHand(cardDefinition, MAX_HAND_SIZE);
      if (this.deck.hand.some((handCard) => handCard.uid === card.uid)) {
        addedUids.add(card.uid);
        addedCardName ??= cardDefinition.name;
      }
    }

    if (addedUids.size <= 0) {
      return { count: 0 };
    }

    void this.renderHand();
    if (context.statusTrigger?.visuals?.includes('addCardFromPlayerFadeIn')) {
      await this.animateCardsAddedFromPlayer(addedUids);
    }
    await this.transformRubCards(addedUids);
    this.updateHud();
    return { count: addedUids.size, cardName: addedCardName };
  }

  private applyEffectEnergyGain(
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): void {
    const recovery = energyRecovery(this.player, amount);
    this.showEnergyRecoveryBlocked(recovery.cause);
    amount = recovery.amount;
    const beforeEnergy = this.player.energy;
    this.player.energy = Math.max(0, this.player.energy + amount);
    const changed = this.player.energy - beforeEnergy;
    if (changed < 0 && this.voiceTurn) this.voiceTurn.lastEnergyAftershocks = context.status === 'Aftershocks';
    if (changed !== 0) {
      result.onApplied?.(context);
      const show = (total: number) => this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.EnergyChange, {
        ...context, flavorValues: { signedAmount: `${total > 0 ? '+' : ''}${total}`, energySpent: Math.max(0, -total) },
      });
      if (this.orgasmPresentation) this.orgasmPresentation.sum(this.player, 'energy', changed, show);
      else show(changed);
      result.messages.push(`${context.sourceName}: ${changed > 0 ? '+' : ''}${changed} energy`);
      this.refreshHandCardUsabilities();
    }
  }

  private async applyEffectStatus(
    effect: EffectDefinition,
    target: Player | Enemy,
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): Promise<void> {
    const status = effect.statusGroup ? raisedGroupStatus(target.statuses, effect.statusGroup, amount) : effect.status;
    if (!status) return;
    const applied = await this.applyStatusToCombatantWithTriggers(target, status, effect.statusGroup ? 1 : effect.stacks ?? amount, context);
    if (applied.changed) result.onApplied?.(context);
    result.messages.push(`${context.sourceName}: ${applied.label}`);
  }

  private shouldLogStatusApplication(applied: StatusApplicationResult): boolean {
    return applied.changed || applied.label.includes('miss');
  }

  private addStatusApplicationFlavorEvent(
    context: BattleEventContext,
    target: Player | Enemy,
    requestedStatus: StatusEffect,
    applied: StatusApplicationResult,
  ): void {
    if (applied.upgradeFrom && applied.upgradeTo) {
      this.addGlobalFlavorEvent(
        statusNoticeKind(applied.upgradeFrom, applied.upgradeTo) === 'important'
          ? FLAVOR_EVENTS.Status.ChangeImportant
          : FLAVOR_EVENTS.Status.Change,
        {
          ...context,
          flavorValues: {
            fromStatus: l(
              this.statusDisplayNameForLanguage(applied.upgradeFrom, 'en'),
              this.statusDisplayNameForLanguage(applied.upgradeFrom, 'ja'),
            ),
            toStatus: l(
              this.statusDisplayNameForLanguage(applied.upgradeTo, 'en'),
              this.statusDisplayNameForLanguage(applied.upgradeTo, 'ja'),
            ),
          },
        },
      );
      return;
    }

    const displayStatus = applied.appliedStatus ?? requestedStatus;
    if (!applied.changed && applied.label.includes('miss')) {
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Status.ApplyMiss, {
        ...context,
        status: displayStatus,
        flavorValues: {
          status: l(
            this.statusDisplayNameForLanguage(displayStatus, 'en'),
            this.statusDisplayNameForLanguage(displayStatus, 'ja'),
          ),
        },
      });
      return;
    }

    const infestedPart = this.infestedSlimePart(displayStatus);
    const sourceEnemy = this.contextEnemyForStatusLog(context);
    if (target === this.player && infestedPart && sourceEnemy) {
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Status.Infest, {
        ...context,
        target,
        selectedEnemy: sourceEnemy,
        triggerEnemy: sourceEnemy,
        flavorValues: { part: infestedPart },
      });
      return;
    }

    this.addGlobalFlavorEvent(
      this.statusApplicationLogKind(displayStatus) === 'important'
        ? FLAVOR_EVENTS.Status.ApplyImportant
        : FLAVOR_EVENTS.Status.Apply,
      {
        ...context,
        target,
        status: displayStatus,
        flavorValues: {
          target: this.combatantDisplayNames(target),
          status: l(
            this.statusDisplayNameForLanguage(displayStatus, 'en'),
            this.statusDisplayNameForLanguage(displayStatus, 'ja'),
          ),
        },
      },
    );
  }

  private infestedSlimePart(status: StatusEffect): 'A' | 'V' | undefined {
    if (status === 'InfestedA_Slime') {
      return 'A';
    }
    if (status === 'InfestedV_Slime') {
      return 'V';
    }
    return undefined;
  }

  private contextEnemyForStatusLog(context: BattleEventContext): Enemy | undefined {
    if (context.actor instanceof Enemy) {
      return context.actor;
    }
    return context.triggerEnemy ?? context.selectedEnemy;
  }

  private applyEffectHpHeal(
    target: Player | Enemy,
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): void {
    const beforeHp = target.hp;
    target.healHp(amount);
    if (target === this.player) this.refreshPlayerPortrait();
    const healed = target.hp - beforeHp;
    if (healed <= 0) {
      return;
    }
    result.onApplied?.(context);

    const show = (amountHealed: number) => {
      playSe('hpHeal');
      if (target === this.player) {
        this.healingEffect();
        this.showHealNumber(amountHealed, PLAYER_EFFECT_X, this.playerEffectY());
      } else {
        this.showHealNumber(amountHealed, this.enemyEffectX(target as Enemy), this.enemyEffectY(target as Enemy));
      }
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.HpHeal, {
        ...context, target, flavorValues: { target: this.combatantDisplayNames(target), amount: amountHealed },
      });
    };
    if (this.orgasmPresentation) this.orgasmPresentation.sum(target, 'heal', healed, show);
    else show(healed);
    result.messages.push(`${context.sourceName}: heal ${healed} HP`);
  }

  private async applyEffectEpHeal(
    target: Player | Enemy,
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): Promise<void> {
    if (target === this.player) {
      if (this.player.ep > 0) result.onApplied?.(context);
      await this.setPlayerEpByEffect(this.player.ep - amount);
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.EpHeal, {
        ...context,
        target,
        flavorValues: { target: this.combatantDisplayNames(target), amount },
      });
      result.messages.push(`${context.sourceName}: Pleasure -${amount}`);
      return;
    }

    if (target instanceof Enemy && target.maxEp > 0) {
      const view = this.enemyViewFor(target);
      if (target.ep > 0) result.onApplied?.(context);
      target.ep = Math.max(0, target.ep - amount);
      this.updateHud();
      if (view) {
        await this.animateEpFillTo(view.bars, target.ep, target.maxEp, 'enemy', 320);
      }
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.EpHeal, {
        ...context,
        target,
        flavorValues: { target: this.combatantDisplayNames(target), amount },
      });
      result.messages.push(`${context.sourceName}: Pleasure -${amount}`);
    }
  }

  private applyEffectBlock(
    target: Player | Enemy,
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): void {
    target.block += amount;
    if (target === this.player) {
      this.blockEffects.gain(this.playerBody, PLAYER_EFFECT_X, this.playerEffectY());
      this.runBlockGainedHooks({ player: this.player, card: context.card, amount });
    } else {
      this.blockEffects.gain(this.enemyViewFor(target as Enemy)?.body, this.enemyEffectX(target as Enemy), this.enemyEffectY(target as Enemy));
      this.runBlockGainedHooks({ actor: target as Enemy, triggerEnemy: target as Enemy, amount });
    }
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.BlockGain, {
      ...context,
      target,
      flavorValues: { target: this.combatantDisplayNames(target), amount },
    });
    result.messages.push(`${context.sourceName}: +${amount} block`);
  }

  private async applyEffectHpDamage(
    effect: EffectDefinition,
    target: Player | Enemy,
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): Promise<void> {
    const burst = this.orgasmPresentation;
    const releasePortrait = !burst && target === this.player && amount > 0 ? this.beginPlayerPortraitFactor('HPdamage') : () => {};
    let finishVoice: (() => void) | undefined;
    try {
      const attribute = effect.attackAttribute ?? (context.intent?.attackAttribute ?? context.card?.attackAttribute ?? 'strike');

      if (target instanceof Enemy) {
        const view = this.enemyViewFor(target);
        if (!view) {
          return;
        }

        const beforeHp = target.hp;
        const beforeBlock = target.block;
        const useBlock = (context.source === 'card' || context.source === 'enemyIntent') && target !== context.actor;
        const damage = useBlock ? target.takeHpDamage(amount) : (target.takeDirectHpDamage(amount), amount);
        const show = (total: number, blocked?: BlockImpact) => {
          this.showHpDamageBarChip(view.bars, beforeHp, target.hp, target.maxHp);
          this.playDamageEffect(attribute, this.enemyEffectX(target), this.enemyEffectY(target), total, context, blocked);
          const dealt = burst ? total : damage;
          this.showDamageNumber(total, this.enemyEffectX(target), this.enemyEffectY(target), dealt > 0 ? 'hp' : 'block');
          if (dealt > 0) this.flashEnemy(target);
          this.addHpDamageBattleLog(target, burst ? total : damage, burst ? total : amount);
        };
        if (burst && !useBlock) burst.sum(target, 'hp:' + attribute, damage, show);
        else {
          const blocked = await this.showBlockResultEffect(target, amount, beforeBlock, damage, useBlock);
          if (!this.sys.isActive()) return;
          show(damage > 0 ? damage : amount, blocked);
        }
        this.addEnemyDamage(result, target, damage);
        this.runEnemyDamagedHooks({ triggerEnemy: target, card: context.card, amount: damage });
        this.recordEnemyDefeatCauseIfNeeded(
          target,
          beforeHp,
          target === context.actor ? 'selfHpDamage' : 'hpDamage',
          context,
        );
        result.messages.push(`${context.sourceName}: ${damage} damage`);
        return;
      }

      const hpDamage = context.source === 'enemyIntent' ? this.modifiedPlayerHpDamage(amount) : amount;
      if (context.source === 'enemyIntent') {
        this.enemyHpAttackMotion();
      }
      const beforeHp = this.player.hp;
      const beforeBlock = this.player.block;
      const useBlock = context.source === 'enemyIntent' && target !== context.actor;
      const damage = useBlock ? this.player.takeHpDamage(hpDamage) : (this.player.takeDirectHpDamage(hpDamage), hpDamage);
      const lostHp = beforeHp - this.player.hp;
      if (lostHp > 0 && this.voice) {
        const isChainOrgasmDamage = context.source === 'status'
          && context.statusTrigger?.timing === EFFECT_TIMINGS.PlayerOrgasm
          && TURN_START_VOICE_STATUSES.some(status => status === context.status);
        if (!isChainOrgasmDamage) {
          this.voiceTurn.hpDamage += lostHp;
          finishVoice = this.voice.play('hp', this.voiceCause(context));
        }
      }
      if (beforeHp > 0 && this.player.isDefeated) {
        this.reactions?.fadeOrdinary();
        this.autoReactions?.fade();
        this.voice?.refreshBase();
        this.defeatFromCardSelfDamage = (context.source === 'card' && context.actor === this.player)
          || (this.resolvingCardSelfEpDamage && (context.source === 'status' || context.source === 'system'));
      }
      this.refreshPlayerPortrait();
      const show = (total: number, blocked?: BlockImpact) => {
        this.showHpDamageBarChip(this.playerBars, beforeHp, this.player.hp, this.player.maxHp);
        const part = effect.damageEffectPart;
        const point = part ? this.damageEffectOrigin(part) : { x: PLAYER_EFFECT_X, y: this.playerEffectY() };
        this.playDamageEffect(attribute, point.x, point.y, total, context, blocked, part ? PORTRAIT_OVERLAY_STYLE.partScale[part] : 1);
        this.startOrgasmRelicDamage?.();
        const dealt = burst ? total : damage;
        this.showDamageNumber(total, point.x, point.y, dealt > 0 ? 'hp' : 'block');
        if (dealt > 0) this.flashPlayer();
        this.addHpDamageBattleLog(target, burst ? total : damage, burst ? total : hpDamage);
      };
      if (burst && !useBlock) burst.sum(target, 'hp:' + attribute + (effect.damageEffectPart ?? ''), damage, show);
      else {
        const blocked = await this.showBlockResultEffect(this.player, hpDamage, beforeBlock, damage, useBlock);
        if (!this.sys.isActive()) return;
        show(damage > 0 ? damage : hpDamage, blocked);
      }
      result.messages.push(`${context.sourceName}: ${damage} damage`);
    } finally { finishVoice?.(); releasePortrait(); }
  }

  private addHpDamageBattleLog(target: Player | Enemy, actualDamage: number, incomingDamage: number): void {
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.HpDamage, {
      source: 'system',
      actor: this.player,
      target,
      flavorValues: {
        target: this.combatantDisplayNames(target),
        actualHpDamage: actualDamage,
        incomingHpDamage: incomingDamage,
      },
    });
  }

  private async showBlockResultEffect(target: Player | Enemy, rawDamage: number, beforeBlock: number, actualDamage: number, usesBlock: boolean): Promise<BlockImpact> {
    const impact = blockImpact(beforeBlock, rawDamage, actualDamage, usesBlock);
    if (!impact) return;
    const enemy = target instanceof Enemy ? target : undefined;
    const bars = enemy ? this.enemyViewFor(enemy)?.bars : this.playerBars;
    bars?.ribbon.impactBlock(beforeBlock, target.block, impact === 'break');
    const body = enemy ? this.enemyViewFor(enemy)?.body : this.playerBody;
    const x = enemy ? this.enemyEffectX(enemy) : PLAYER_EFFECT_X;
    const y = enemy ? this.enemyEffectY(enemy) : this.playerEffectY();
    if (impact === 'break') await this.waitForBattleUi(this.blockEffects.break(body, x, y));
    else this.blockEffects.guard(body, x, y);
    return impact;
  }

  private async applyEffectEpDamage(
    effect: EffectDefinition,
    target: Player | Enemy,
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
    exactAmount?: number,
  ): Promise<void> {
    if (this.afterEpReset && target === this.player) {
      // A hit on a still-full meter would re-enter the same orgasm. Snapshot it now and deliver after reset.
      const numberParts = this.resolvePlayerEpDamageParts(effect, context, []);
      const parts: EpDamagePart[] = numberParts.length ? numberParts : ['M'];
      const override = receivedEpDamage(this.player, amount);
      const resolved = exactAmount ?? (override.cause ? override.amount : this.modifiedPlayerEpDamage(amount, parts));
      const hit = { ...effect, epDamageParts: numberParts, epDamagePartRules: undefined, epDamagePartMode: undefined };
      this.afterEpReset.push(() => this.applyEffectEpDamage(hit, target, amount, context, result, resolved));
      return;
    }
    if (this.epDamageDepth === 0 && !this.epDamageResult) this.epDamageResult = result;
    this.epDamageDepth++;
    const received = { amount: 0 };
    const recipients = amount > 0 && this.sharedEpDamageDepth === 0 ? sharedEpRecipients(target, this.player, this.enemies) : [];
    const releasePortrait = target === this.player && amount > 0 ? this.beginPlayerPortraitFactor('EPdamage') : () => {};
    try {
      const attribute = effect.attackAttribute ?? (context.intent?.attackAttribute ?? context.card?.attackAttribute ?? 'love');

      if (target instanceof Enemy) {
        const modifiedAmount = exactAmount ?? this.modifiedEnemyEpDamage(amount, target, context.source === 'card');
        if (modifiedAmount > 0) {
          result.onApplied?.(context);
          if (context.source === 'card' && exactAmount === undefined && amount > 0) {
            this.pulseRelicIcons(this.relicTriggersForTiming(EFFECT_TIMINGS.Passive)
              .filter(entry => passiveCardEpBonus(entry.trigger) !== 0)
              .map(entry => entry.relic.id));
          }
          const show = (total: number) => {
            if (attribute !== 'love') this.playDamageEffect(attribute, this.enemyEffectX(target), this.enemyEffectY(target), total, context);
            this.showDamageNumber(total, this.enemyEffectX(target), this.enemyEffectY(target), 'ep');
            this.addEpDamageBattleLog(target, total);
          };
          if (this.orgasmPresentation) this.orgasmPresentation.sum(target, 'ep:' + attribute, modifiedAmount, show);
          else show(modifiedAmount);
        }
        const orgasmed = await this.applyEnemyEpDamage(modifiedAmount, target, context, received, result.overlayHits);
        if (modifiedAmount > 0 && !orgasmed && !this.orgasmPresentation) {
          this.enemyEpDamageMotion(target, context);
        }
        this.addEnemyDamage(result, target, modifiedAmount);
        this.runEnemyDamagedHooks({ triggerEnemy: target, card: context.card, amount: modifiedAmount });
        result.messages.push(orgasmed ? `${context.sourceName}: Enemy EP orgasm` : `${context.sourceName}: Pleasure +${modifiedAmount}`);
        return;
      }

      // The calculation defaults to M, but an unassigned hit has no visual anchor.
      const numberParts = this.resolvePlayerEpDamageParts(effect, context, []);
      const epDamageParts: EpDamagePart[] = numberParts.length ? numberParts : ['M'];
      if (exactAmount === undefined && context.source === 'card' && context.actor === this.player && amount > 0) {
        await this.spreadStatusesForCard(epDamageParts, context, result);
      }
      const override = exactAmount === undefined ? receivedEpDamage(this.player, amount) : { amount: exactAmount };
      const modifiedAmount = exactAmount ?? (override.cause ? override.amount : this.modifiedPlayerEpDamage(amount, epDamageParts));
      if (override.cause) this.addFlavorEvent(STATUS_DESCRIPTIONS[override.cause].flavors, FLAVOR_EVENTS.Status.EpDamageOverridden, this.battleEventContext({ ...context, status: override.cause, statusOwner: this.player }));
      if (modifiedAmount <= 0) {
        if (amount > 0) {
          if (['enemyIntent', 'relic', 'status'].includes(context.source)) {
            this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PlayerEpDamageUnfelt, {
              ...context,
              flavorValues: {
                ...context.flavorValues,
                partCount: epDamageParts.length,
                defaultPart: bodyPartDefaultName(epDamageParts[0]),
              },
            });
          }
          // An ineffective positive hit still develops each involved part by 1.
          // Actual EP, damage history amount and orgasm count remain unchanged.
          await this.recordPlayerEpDamage(0, epDamageParts, false, context, 1);
        }
        if (context.source === 'card' && context.card) {
          await this.runEnemyReactionsForPlayerSelfEpDamage(effect, amount, epDamageParts, context, result);
        }
        return;
      }
      result.onApplied?.(context);
      const restoreEnemyAttackAnimationSpeed = context.source === 'enemyIntent'
        ? this.enemyEpAttackMotion()
        : () => undefined;
      const previousSelfDamage = this.resolvingCardSelfEpDamage;
      this.resolvingCardSelfEpDamage = context.source === 'card' && context.actor === this.player;
      try {
        if (context.source === 'enemyIntent' && context.actor instanceof Enemy) {
          for (const rule of overlayRules('enemyHit', context.actor.definition)) {
            this.portraitOverlay.add(epDamageParts.map(part => ({ rule, part })));
          }
        }
        // Resolve both lines against the incoming hit, then present success only at the pulse.
        if (!this.epHold?.armed && context.source === 'card' && context.actor === this.player
          && modifiedAmount > 0 && this.player.ep + modifiedAmount >= this.playerEffectiveMaxEp()) {
          const chance = edgingRule(this.player.statuses)?.holdChance;
          if (chance && this.battleRandom() < chance) this.armEpHold();
        }
        const holding = !!this.epHold?.armed;
        const capacity = holding ? Math.max(0, this.playerEffectiveMaxEp() - this.player.ep) : Infinity;
        // The presentation can aggregate numbers until well after EP and statuses have changed.
        const onHold = modifiedAmount > 0 ? this.addPlayerEpDamageQuote(modifiedAmount, context,
          holding ? this.epHold : undefined, modifiedAmount >= capacity, numberParts) : undefined;
        const show = (total: number) => {
          if (attribute !== 'love') this.playDamageEffect(attribute, PLAYER_EFFECT_X, this.playerEffectY(), total, context);
          const point = this.currentPortraitId && numberParts.length
            ? this.epNumberOrigin(numberParts, context.flavorValues?.portraitTouchBOrigin)
            : { x: PLAYER_EFFECT_X, y: this.playerEffectY() };
          this.showDamageNumber(total, point.x, point.y, 'ep');
          this.addEpDamageBattleLog(target, total);
        };
        const immediate = Math.min(modifiedAmount, capacity);
        if (immediate > 0) {
          if (this.orgasmPresentation) this.orgasmPresentation.sum(target, 'ep:' + attribute, immediate, show);
          else show(immediate);
        }
        const orgasmed = await this.applyPlayerEpDamage(amount, epDamageParts, context, modifiedAmount, received, onHold?.show);
        result.causedPlayerOrgasm = result.causedPlayerOrgasm || orgasmed;
        if (!orgasmed && modifiedAmount < capacity && !this.orgasmPresentation) {
          this.playerEpDamageMotion(context);
        }
        result.messages.push(orgasmed ? `${context.sourceName}: Player EP orgasm` : `${context.sourceName}: Pleasure +${immediate}`);
      } finally {
        this.resolvingCardSelfEpDamage = previousSelfDamage;
        restoreEnemyAttackAnimationSpeed();
      }
      if (context.source === 'card' && context.card) {
        await this.runEnemyReactionsForPlayerSelfEpDamage(effect, amount, epDamageParts, context, result, 'afterPlayerSelfEpDamage');
      }
      if (received.amount > 0 && context.source === 'enemyIntent' && context.actor instanceof Enemy && !this.player.isDefeated) {
        for (const [status, stacks] of [...this.player.statuses]) {
          const counter = STATUS_DESCRIPTIONS[status].epRetaliation;
          if (!counter || context.actor.isDefeated || this.player.isDefeated) continue;
          void this.pulseStatusIcon(this.player, status);
          const counterContext = this.battleEventContext({
            source: 'status', sourceName: this.statusDisplayName(status), actor: this.player, statusOwner: this.player,
            status, selectedEnemy: context.actor, triggerEnemy: context.actor,
          });
          for (let i = 0; i < stacks && !context.actor.isDefeated && !this.player.isDefeated; i++) {
            this.mergeEffectExecutionResult(result, await this.executeEffects([
              makeEffect('epDamage', 'selectedEnemy', counter.amount, { attackAttribute: 'love' }),
              makeEffect('epDamage', 'player', counter.selfAmount, { attackAttribute: 'love', epDamageParts }),
            ], counterContext));
          }
        }
      }
    } finally {
      releasePortrait();
      const origin = context.damageOrigin ?? context.source;
      if (received.amount > 0 && origin !== 'relic' && this.cardEpTotals) {
        if (target !== this.player) this.cardEpTotals.enemy += received.amount;
        else if (context.source === 'card' || context.source === 'system' && origin === 'card') this.cardEpTotals.player += received.amount;
      }
      if (received.amount > 0 && this.sharedEpDamageDepth === 0) {
        for (const recipient of recipients) {
          this.pendingSharedEpDamage.push({ target: recipient, amount: received.amount, context, result });
        }
      }
      this.epDamageDepth--;
      if (this.epDamageDepth === 0) {
        try { await this.flushSharedEpDamage(); }
        finally { if (this.sharedEpDamageDepth === 0) this.epDamageResult = undefined; }
      }
    }
  }

  private async flushSharedEpDamage(): Promise<void> {
    if (this.sharedEpDamageDepth > 0) return;
    this.sharedEpDamageDepth++;
    try {
      while (this.pendingSharedEpDamage.length > 0) {
        const shared = this.pendingSharedEpDamage.shift()!;
        if (shared.target.isDefeated || this.player.isDefeated || !this.sys.isActive()) continue;
        await this.applyEffectEpDamage(makeEffect('epDamage', shared.target === this.player ? 'player' : 'triggerEnemy', shared.amount, { attackAttribute: 'love' }),
          shared.target, shared.amount, this.battleEventContext({
            ...shared.context, damageOrigin: shared.context.damageOrigin ?? shared.context.source, source: 'system', target: shared.target,
            triggerEnemy: shared.target instanceof Enemy ? shared.target : shared.context.triggerEnemy,
          }), shared.result, shared.amount);
      }
    } finally { this.sharedEpDamageDepth--; }
  }

  /** Snapshot each skipped hit separately: target state, random rolls and rounding can change between Orgasms. */
  private queuePlayerOrgasmRelicDamage(hits: OrgasmRelicHit[]): void {
    for (const { relic, trigger } of this.relicTriggersForTiming(EFFECT_TIMINGS.PlayerOrgasm)) {
      if (trigger.orgasmPhase !== 'damage' || !isOrgasmIntervalDue(this.player.orgasmCount, trigger.orgasmInterval)) continue;
      const context = this.battleEventContext({ source: 'relic', sourceName: localize(relic.name), actor: this.player, relic });
      if (!evaluateConditions(trigger.conditions, context) || (trigger.chance !== undefined && this.battleRandom() >= trigger.chance)) continue;
      for (const effect of trigger.effects) {
        if (effect.kind !== 'epDamage' || (effect.onlyDuringPlayerTurn && !this.isPlayerTurn)) continue;
        for (const target of this.effectTargets(effect, context)) {
          if (!(target instanceof Enemy) || target.maxEp <= 0) continue;
          const targetContext = this.battleEventContext({ ...context, target, selectedEnemy: target, triggerEnemy: target });
          for (let repeat = 0; repeat < this.effectRepeatCount(effect, targetContext); repeat++) {
            if (effect.chance !== undefined && this.battleRandom() >= this.effectChance(effect, targetContext)) continue;
            const amount = this.modifiedEnemyEpDamage(this.effectAmountForContext(effect, target, targetContext), target, false);
            if (amount > 0) hits.push({ enemy: target, effect, amount, context: targetContext });
          }
        }
      }
    }
  }

  private async withOrgasmRelicDamage(playerDamage: () => Promise<unknown>, hitsToCombine: OrgasmRelicHit[]): Promise<void> {
    const batch: OrgasmRelicHit[] = [];
    for (const hit of hitsToCombine.splice(0)) {
      const accumulated = batch.find(entry => entry.enemy === hit.enemy && entry.effect === hit.effect);
      if (accumulated) accumulated.amount += hit.amount;
      else batch.push({ ...hit });
    }
    const previousStart = this.startOrgasmRelicDamage;
    let pending: Promise<unknown> | undefined;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      const hits = batch.filter(hit => !hit.enemy.isDefeated && hit.amount > 0);
      // Skipped orgasms queue damage only; animate the relic at the actual combined impact.
      this.pulseRelicIcons([...new Set(hits.flatMap(hit => hit.context.relic ? [hit.context.relic.id] : []))]);
      pending = Promise.all(hits.map(hit => {
        const result = this.epDamageResult ?? { messages: [], causedPlayerOrgasm: false, damagedEnemies: new Map() };
        return this.applyEffectEpDamage(hit.effect, hit.enemy, hit.amount, hit.context, result, hit.amount);
      }));
    };
    this.startOrgasmRelicDamage = start;
    try {
      await playerDamage();
      start(); // Also fire when the player has no orgasm damage effect.
      await pending;
    } finally {
      this.startOrgasmRelicDamage = previousStart;
    }
  }

  private async runEnemyReactionsForPlayerSelfEpDamage(
    effect: EffectDefinition,
    baseAmount: number,
    parts: EpDamagePart[],
    context: BattleEventContext,
    result: EffectExecutionResult,
    timing: EnemyReactionRule['timing'] = 'afterPlayerSelfEpDamage',
  ): Promise<void> {
    if (baseAmount <= 0 || !context.card) {
      return;
    }

    const enemy = context.selectedEnemy ?? this.enemy;
    if (!enemy || enemy.isDefeated || !enemy.reactionRules.length) {
      return;
    }

    const matchingRules = enemy.reactionRules
      .filter((rule) => this.enemyReactionRuleMatches(rule, enemy, context.card!, baseAmount, parts))
      .filter((rule) => (rule.timing ?? 'afterPlayerSelfEpDamage') === timing)
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

    for (const rule of matchingRules) {
      const reactionContext = this.battleEventContext({
        source: 'enemyIntent',
        sourceName: this.combatantDisplayName(enemy),
        sourceId: rule.id,
        damageOrigin: context.damageOrigin ?? context.source,
        actor: enemy,
        selectedEnemy: enemy,
        triggerEnemy: enemy,
        flavorValues: {
          card: context.card.name,
        },
      });

      if (!evaluateConditions(rule.conditions, reactionContext)) {
        continue;
      }

      const variants = (rule.variants ?? []).filter((candidate) => evaluateConditions(candidate.conditions, reactionContext));
      const variant = variants.length > 0
        ? variants[Math.floor(this.battleRandom() * variants.length)]
        : undefined;
      if (rule.variants && rule.variants.length > 0 && !variant) {
        continue;
      }

      const effects = variant?.effects ?? rule.effects ?? [];
      if (effects.length <= 0) {
        return;
      }

      this.addFlavorEvent(rule.flavors, FLAVOR_EVENTS.Enemy.Intent, reactionContext);
      this.addFlavorEvent(variant?.flavors, FLAVOR_EVENTS.Enemy.Intent, reactionContext);
      const reactionResult = await this.executeEffects(effects, reactionContext);
      this.mergeEffectExecutionResult(result, reactionResult);
      return;
    }
  }

  private enemyReactionRuleMatches(
    rule: EnemyReactionRule,
    enemy: Enemy,
    card: CardDefinition,
    baseAmount: number,
    parts: EpDamagePart[],
  ): boolean {
    const trigger = rule.trigger;
    if (trigger.kind !== 'playerSelfEpDamage') {
      return false;
    }

    if (trigger.minBaseAmount !== undefined && baseAmount < trigger.minBaseAmount) {
      return false;
    }

    if (trigger.cardIds && !trigger.cardIds.includes(card.id)) {
      return false;
    }

    if (trigger.categories && !trigger.categories.some((category) => card.categories.includes(category))) {
      return false;
    }

    if (trigger.parts && !trigger.parts.some((part) => parts.includes(part))) {
      return false;
    }

    return Boolean(enemy.definition.traits?.length);
  }

  private mergeEffectExecutionResult(target: EffectExecutionResult, source: EffectExecutionResult): void {
    target.causedPlayerOrgasm = target.causedPlayerOrgasm || source.causedPlayerOrgasm;
    for (const [enemy, damage] of source.damagedEnemies.entries()) {
      target.damagedEnemies.set(enemy, (target.damagedEnemies.get(enemy) ?? 0) + damage);
    }
    target.messages.push(...source.messages);
  }

  private addEpDamageBattleLog(target: Player | Enemy, amount: number, hold?: 'held' | 'released'): void {
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.EpDamage, {
      source: 'system',
      actor: this.player,
      target,
      flavorValues: {
        target: this.combatantDisplayNames(target), amount,
        epHeld: hold === 'held', epReleased: hold === 'released',
      },
    });
  }

  private addPlayerEpDamageQuote(amount: number, context: BattleEventContext, hold?: EpHold, triggered = false,
    parts: EpDamagePart[] = []): { show?: () => void } | undefined {
    const onHold: { show?: () => void } | undefined = triggered && hold?.armed ? {} : undefined;
    const percent = this.playerEpDamagePercentOfRange(amount);
    const peak = !hold?.armed && amount > 0 && this.player.ep + amount >= this.playerEffectiveMaxEp();
    const event = FLAVOR_EVENTS.Battle.PlayerEpDamageQuote;
    const hit = {
      ...context,
      flavorValues: {
        amount,
        epDamagePercentOfRange: percent,
        ...epQuoteValues(context, parts, percent, peak, !!hold?.armed),
        epHoldArmed: !!hold?.armed,
        epHoldTriggered: triggered,
        // Roll once per hit, independently of the number of lines in either pool.
        ...(hold?.armed && hold.sourceCardId ? { [`epHoldCardRoll_${hold.sourceCardId}`]: this.battleRandom() } : {}),
        // Classify the immediate source, not damageOrigin or an inherited card reference.
        epDamageFromCard: context.source === 'card',
        epDamageFromEnemy: context.source === 'enemyIntent',
        epDamageFromRelic: context.source === 'relic',
        epDamageFromStatus: context.source === 'status',
        epDamageFromSystem: context.source === 'system',
      },
    };
    this.addGlobalFlavorEvent(event, hit, onHold);
    if (onHold?.show && this.player.ep < this.playerEffectiveMaxEp()) {
      const status = this.currentPlayerArousalStatus();
      this.addGlobalFlavorEvent(event, { ...hit, flavorValues: {
        ...hit.flavorValues, epHoldApproach: true,
        hasDesireLevel: !!status && (STATUS_DESCRIPTIONS[status].groupRank ?? 0) >= 1,
      } });
    }
    return onHold;
  }

  private playerEpDamagePercentOfRange(amount: number): number {
    const reactionRange = Math.max(0, this.playerEffectiveMaxEp() - this.playerEpReserveValue);
    return reactionRange > 0 ? Math.ceil((amount / reactionRange) * 100) : 999;
  }

  private applyEffectHpDrain(
    effect: EffectDefinition,
    enemy: Enemy,
    amount: number,
    context: BattleEventContext,
    result: EffectExecutionResult,
  ): void {
    const view = this.enemyViewFor(enemy);
    if (!view) {
      return;
    }

    if (amount > 0 && enemy.hp > 0) result.onApplied?.(context);
    const beforeEnemyHp = enemy.hp;
    const beforePlayerHp = this.player.hp;
    this.player.healHp(amount);
    if (amount > 0 && beforeEnemyHp > 0) this.queueComboEvent({ kind: 'overheal', amount: Math.max(0, amount - (this.player.hp - beforePlayerHp)) });
    this.refreshPlayerPortrait();
    const healed = this.player.hp - beforePlayerHp;
    if (healed > 0) {
      const showHeal = (total: number) => {
        this.healingEffect();
        this.showHealNumber(total, PLAYER_EFFECT_X, this.playerEffectY());
      };
      if (this.orgasmPresentation) this.orgasmPresentation.sum(this.player, 'drainHeal', healed, showHeal);
      else showHeal(healed);
    }
    enemy.takeDirectHpDamage(amount);
    if (amount > 0 && beforeEnemyHp > 0) recordHpDrain(this.player);
    const showDrain = (total: number) => {
      const animation = this.hpDrainEffect(this.enemyEffectX(enemy), this.enemyEffectY(enemy), PLAYER_EFFECT_X, this.playerEffectY());
      if (total > 0 && beforeEnemyHp > 0) this.enemyOrgasmDrains?.push({ enemy, animation });
      this.showHpDamageBarChip(view.bars, beforeEnemyHp, enemy.hp, enemy.maxHp);
      this.showDamageNumber(total, this.enemyEffectX(enemy), this.enemyEffectY(enemy), 'hp');
      this.addHpDrainBattleLog(enemy, total);
    };
    if (this.orgasmPresentation && !this.enemyOrgasmDrains) this.orgasmPresentation.sum(enemy, 'drain', amount, showDrain);
    else showDrain(amount);
    this.addEnemyDamage(result, enemy, amount);
    this.runEnemyDamagedHooks({ triggerEnemy: enemy, card: context.card, amount });
    this.recordEnemyDefeatCauseIfNeeded(enemy, beforeEnemyHp, 'hpDrain', context);
    result.messages.push(`${context.sourceName}: drain ${amount} HP`);
  }

  private addHpDrainBattleLog(enemy: Enemy, amount: number): void {
    if (this.hpDrainLogBatch) {
      this.hpDrainLogBatch.set(enemy, (this.hpDrainLogBatch.get(enemy) ?? 0) + amount);
      return;
    }

    this.addHpDrainFlavorEvent(enemy, amount);
  }

  private beginHpDrainLogBatch(): void {
    this.hpDrainLogBatch = new Map();
  }

  private flushHpDrainLogBatch(): void {
    const batch = this.hpDrainLogBatch;
    this.hpDrainLogBatch = undefined;
    if (!batch) {
      return;
    }

    for (const [enemy, amount] of batch.entries()) {
      if (amount > 0) {
        this.addHpDrainFlavorEvent(enemy, amount);
      }
    }
  }

  private addHpDrainFlavorEvent(enemy: Enemy, amount: number): void {
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Effect.HpDrain, {
      source: 'system',
      actor: this.player,
      target: enemy,
      selectedEnemy: enemy,
      triggerEnemy: enemy,
      flavorValues: { amount },
    });
  }

  private recordEnemyDefeatCauseIfNeeded(
    enemy: Enemy,
    beforeHp: number,
    cause: EnemyDeathCause,
    context: BattleEventContext,
  ): void {
    if (beforeHp <= 0 || !enemy.isDefeated || this.enemyDefeatCauses.has(enemy)) {
      return;
    }

    this.enemyDefeatCauses.set(enemy, {
      cause,
      context,
      statuses: Array.from(enemy.statuses.keys()).filter((status) => enemy.hasStatus(status)),
      intent: context.intent,
    });
    // HP attacks, drains and counters all release links at the actual defeat.
    const view = this.enemyViewFor(enemy);
    if (view) void this.playEnemyDefeatMotion(view);
    void this.cleanupDefeatedEnemyLinks(enemy);
  }

  private addEnemyDamage(result: EffectExecutionResult, enemy: Enemy, amount: number): void {
    if (amount <= 0) {
      return;
    }

    result.damagedEnemies.set(enemy, (result.damagedEnemies.get(enemy) ?? 0) + amount);
  }

  private async applyStatusTriggerEffects(
    entry: IndexedStatusTrigger,
    context: Partial<BattleEventContext> = {},
    options: StatusTriggerRunOptions = {},
  ): Promise<string[]> {
    const active = entry.owner === this.player && entry.owner.hasStatus(entry.status)
      && (entry.trigger.consumeRule !== 'allWhileEnergy' || this.player.energy > 0 || statusInitialFreeStacks(entry.trigger) > 0);
    const selection = this.portraitSelection;
    const retainAftershocks = active && entry.status === 'Aftershocks' && entry.trigger.consumeRule === 'allWhileEnergy';
    const releaseStatus = retainAftershocks
      ? selection?.retainStatus(entry.status, this.currentPortraitId, this.playerPortraitContext()) : undefined;
    const release = active && entry.trigger.portraitEvent
      ? this.beginPlayerPortraitFactor(entry.trigger.portraitEvent) : () => {};
    try {
      return await this.executeStatusTriggerEffects(entry, context, options);
    } finally {
      releaseStatus?.();
      release();
      if (retainAftershocks && !entry.trigger.portraitEvent && this.portraitSelection === selection) this.refreshPlayerPortrait();
    }
  }

  private async executeStatusTriggerEffects(
    entry: IndexedStatusTrigger,
    context: Partial<BattleEventContext> = {},
    options: StatusTriggerRunOptions = {},
  ): Promise<string[]> {
    const messages: string[] = [];
    const triggerContext = this.battleEventContext({
      ...context,
      source: 'status',
      sourceName: this.statusDisplayName(entry.status),
      actor: entry.owner,
      statusOwner: entry.owner,
      status: entry.status,
      triggerEnemy: context.triggerEnemy ?? context.selectedEnemy ?? (entry.owner instanceof Enemy ? entry.owner : undefined) ?? this.bindingEnemyForContext({ ...context, status: entry.status }),
    });

    const stacks = entry.owner.statuses.get(entry.status) ?? 0;
    if (stacks <= 0) {
      return messages;
    }

    if (entry.trigger.chance !== undefined) {
      const guaranteed = entry.trigger.guaranteedWhen;
      const chancePassed = (Boolean(guaranteed?.length) && evaluateConditions(guaranteed, triggerContext))
        || this.battleRandom() < entry.trigger.chance;
      this.addFlavorEvent(entry.trigger.flavors, chancePassed ? FLAVOR_EVENTS.Effect.ChanceSuccess : FLAVOR_EVENTS.Effect.ChanceFailure, triggerContext);
      if (!chancePassed) {
        return messages;
      }
    }

    if (entry.trigger.consumeRule === 'allWhileEnergy') {
      const resumeBase = entry.status === 'Aftershocks' ? this.voice?.holdBase() : undefined;
      const skip = entry.status === 'Aftershocks' ? this.beginSkip() : undefined;
      try {
        let consumedStacks = 0;
        const freeStacks = Math.min(statusInitialFreeStacks(entry.trigger), entry.owner.statuses.get(entry.status) ?? 0);
        if (freeStacks > 0) {
          await this.consumeStatusWithNotice(entry.owner, entry.status, freeStacks);
          consumedStacks += freeStacks;
          this.updateHud();
          if (!skip?.skipped) await this.runStatusTriggerVisuals({ visuals: entry.trigger.initialVisuals }, skip);
        }
        const batchSize = statusStacksPerEnergy(entry.trigger, relicStatusConsumptionBonus(this.player, entry.status));
        while (this.player.energy > 0 && entry.owner.hasStatus(entry.status)) {
          const consumed = Math.min(batchSize, entry.owner.statuses.get(entry.status) ?? 0);
          let extra = consumed - Math.min(consumed, statusStacksPerEnergy(entry.trigger));
          const activated: string[] = [];
          for (const id of this.player.relicIds) {
            const bonus = Math.max(0, Math.floor(RELIC_DEFINITIONS[id]?.statusConsumptionBonus?.[entry.status] ?? 0));
            if (extra > 0 && bonus > 0) { activated.push(id); extra -= bonus; }
          }
          if (!skip?.skipped) this.pulseRelicIcons(activated);
          await this.consumeStatusWithNotice(entry.owner, entry.status, consumed);
          consumedStacks += consumed;
          const energyBefore = this.player.energy;
          if (!skip?.skipped) await this.pulseStatusIcon(entry.owner, entry.status, skip);
          const result = await this.executeEffects(this.statusTriggerEffectsForRun(entry.trigger, options), this.battleEventContext({
            source: 'status',
            sourceName: this.statusDisplayName(entry.status),
            actor: entry.owner,
            triggerEnemy: triggerContext.triggerEnemy,
            statusOwner: entry.owner,
            status: entry.status,
            statusStacks: consumed,
            statusTrigger: entry.trigger,
          }));
          this.addFlavorEvent(entry.definition.flavors, FLAVOR_EVENTS.Status.Trigger, triggerContext);
          this.addFlavorEvent(entry.trigger.flavors, FLAVOR_EVENTS.Status.Trigger, triggerContext);
          messages.push(...result.messages);
          this.updateHud();
          let finishBreath: (() => void) | undefined;
          if (this.voice && entry.status === 'Aftershocks' && this.player.energy < energyBefore) {
            this.voiceTurn.paid++;
            if (!skip?.skipped) finishBreath = this.voice.play('breath');
          }
          if (!skip?.skipped) await this.runStatusTriggerVisuals(entry.trigger, skip);
          finishBreath?.();
          if (skip) await skip.wait(90);
          else await this.wait(90);
        }
        if (entry.status === 'Aftershocks' && consumedStacks > 0) {
          this.addAftershocksAfterConsumptionFlavor(entry.owner.statuses.get(entry.status) ?? 0);
        }
        return messages;
      } finally {
        skip?.close();
        resumeBase?.();
      }
    }

    const runnableEffects = this.statusTriggerEffectsForRun(entry.trigger, options);
    if (runnableEffects.length > 0) {
      const sound = STATUS_TRIGGER_SOUNDS[entry.status];
      if (sound) playSe(sound);
      await this.pulseStatusIcon(entry.owner, entry.status);
    }
    this.addFlavorEvent(entry.definition.flavors, FLAVOR_EVENTS.Status.Trigger, triggerContext);
    this.addFlavorEvent(entry.trigger.flavors, FLAVOR_EVENTS.Status.Trigger, triggerContext);

    const result = await this.executeEffects(runnableEffects, this.battleEventContext({
      source: 'status',
      sourceName: this.statusDisplayName(entry.status),
      actor: entry.owner,
      triggerEnemy: triggerContext.triggerEnemy,
      statusOwner: entry.owner,
      status: entry.status,
      statusStacks: stacks,
      statusTrigger: entry.trigger,
      purgeCausedOrgasm: triggerContext.purgeCausedOrgasm,
    }));
    messages.push(...result.messages);

    if (entry.trigger.consumeRule === 'one') {
      const willRemoveStatus = stacks <= 1;
      await this.consumeStatusWithNotice(entry.owner, entry.status);
      if (willRemoveStatus) {
        this.addFlavorEvent(entry.definition.flavors, FLAVOR_EVENTS.Status.Remove, triggerContext);
        this.addFlavorEvent(entry.trigger.flavors, FLAVOR_EVENTS.Status.Remove, triggerContext);
      }
      this.syncPlayerFaintedPose(true);
      this.refreshHandCardUsabilities();
    }

    if (!this.orgasmPresentation || this.orgasmPresentation.first(entry.owner, entry.trigger)) {
      await this.runStatusTriggerVisuals(entry.trigger);
    }
    this.updateHud();
    return messages;
  }

  private statusTriggerEffectsForRun(
    trigger: StatusTriggerDefinition,
    options: StatusTriggerRunOptions,
  ): EffectDefinition[] {
    if (!options.skipEffectKinds || options.skipEffectKinds.size === 0) {
      return trigger.effects;
    }

    return trigger.effects.filter((effect) => !options.skipEffectKinds?.has(effect.kind));
  }

  private addAftershocksAfterConsumptionFlavor(remainingStacks: number): void {
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.AftershocksAfterConsumption, {
      source: 'status',
      sourceName: this.statusDisplayName('Aftershocks'),
      actor: this.player,
      statusOwner: this.player,
      status: 'Aftershocks',
      flavorValues: {
        remainingStacks,
        playerEnergy: this.player.energy,
        playerFainted: this.player.hasStatus('Fainted'),
      },
    });
  }

  private statusEffectAmount(effect: EffectDefinition, owner: Player | Enemy, stacks: number): number {
    const baseAmount = this.effectAmount(effect, owner);
    return effect.perStack ? baseAmount * stacks : baseAmount;
  }

  private removeStatusByEffect(target: Player | Enemy, effect: EffectDefinition, fallbackStatus: StatusEffect): StatusEffect[] {
    if (effect.statusGroup) {
      const removedStatuses: StatusEffect[] = [];
      for (const [status, definition] of Object.entries(STATUS_DESCRIPTIONS) as [StatusEffect, StatusDefinition][]) {
        if (definition.exclusiveGroup === effect.statusGroup && definition.groupRank !== 0 && target.hasStatus(status)) {
          if (target === this.player && this.player.arousalMark && status === 'Horny') continue;
          target.statuses.delete(status);
          removedStatuses.push(status);
        }
      }
      if (removedStatuses.length && target === this.player) this.player.restoreGroupDefaults();
      return removedStatuses;
    }

    const status = effect.status ?? fallbackStatus;
    const definition = STATUS_DESCRIPTIONS[status];
    if (definition?.exclusiveGroup && definition.groupRank === 0) return [];
    if (target === this.player && this.player.arousalMark && status === 'Horny') return [];
    const changed = target.hasStatus(status);
    if (changed) {
      target.statuses.delete(status);
      if (definition?.exclusiveGroup && target === this.player) this.player.restoreGroupDefaults();
    }
    return changed ? [status] : [];
  }

  private async runStatusTriggerVisuals(trigger: Pick<StatusTriggerDefinition, 'visuals'>, skip?: PresentationSkip): Promise<void> {
    if (trigger.visuals?.includes('playerTremble')) {
      await this.playerTrembleMotion(undefined, undefined, undefined, skip);
    }
    if (trigger.visuals?.includes('faintedDrop')) {
      await this.syncPlayerFaintedPose(true);
    }

    if (trigger.visuals?.includes('breathAndEnergyPulse')) {
      await Promise.all([
        this.breathingRecoveryMotion(skip),
        this.pulseEnergyPanel(skip),
      ]);
    }
  }

  private discardHandWithAnimation(keep: ReadonlySet<string> = new Set()): Promise<void> {
    const cardsToDiscard = this.handCardsForDiscardAnimation().filter(entry => !keep.has(entry.uid));
    cardsToDiscard.forEach(({ uid }) => this.markCardExiting(uid));

    return new Promise((resolve) => {
      const finishDiscard = () => {
        this.deck.discardHand(keep);
        cardsToDiscard.forEach(({ uid }) => this.removeExitingCard(uid));
        void this.renderHand().then(async () => {
          const result: EffectExecutionResult = { messages: [], causedPlayerOrgasm: false, damagedEnemies: new Map() };
          await this.flushComboActions(result);
          if (!this.isResolvingCardEffects && !this.epDamageDepth && !this.player.isDefeated) await this.presentDefeatedEnemies();
          resolve();
        });
      };

      if (cardsToDiscard.length === 0) {
        finishDiscard();
        return;
      }

      let completed = 0;
      const completeOne = () => {
        completed += 1;
        if (completed === cardsToDiscard.length) {
          finishDiscard();
        }
      };

      cardsToDiscard.forEach(({ card, container }, index) => {
        container.setAlpha(1);
        if (card.definition.temporary) {
          this.time.delayedCall(index * 35, () => this.animateCardVanish(container, completeOne));
          return;
        }

        this.time.delayedCall(index * 35, () => this.animateCardToDiscard(container, completeOne));
      });
    });
  }

  private handCardsForDiscardAnimation(): { card: CardInstance; uid: string; container: Phaser.GameObjects.Container }[] {
    return this.deck.hand
      .map((card) => ({ card, uid: card.uid, container: this.cardViews.get(card.uid)?.container }))
      .filter((entry): entry is { card: CardInstance; uid: string; container: Phaser.GameObjects.Container } => Boolean(entry.container));
  }

  private effectChance(effect: ChanceRule, context: BattleEventContext): number {
    const chance = Phaser.Math.Clamp((effect.chance ?? 1) + this.chanceBonusFromStatus(
      effect.chanceBonusStatus,
      effect.chanceBonusTarget ?? 'player',
      effect.chanceBonusPerStack ?? 0,
      context,
    ), 0, 1);
    // Equivalent to independent trials, without replaying the effect or its animation.
    const trials = effect.chancePerStack ? Math.max(0, Math.floor(context.statusStacks ?? 1)) : 1;
    return trials === 1 ? chance : 1 - Math.pow(1 - chance, trials);
  }

  private enemyIntentChancePassed(intent: EnemyIntent, context: BattleEventContext): boolean {
    if (intent.chance === undefined) {
      return true;
    }

    return this.battleRandom() < this.effectChance(intent, context);
  }

  private chanceBonusFromStatus(
    status: StatusEffect | undefined,
    target: ConditionTarget,
    perStack: number,
    context: BattleEventContext,
  ): number {
    if (!status || perStack === 0) {
      return 0;
    }

    return (this.chanceBonusTarget(target, context)?.statuses.get(status) ?? 0) * perStack;
  }

  private chanceBonusTarget(target: ConditionTarget, context: BattleEventContext): Player | Enemy | undefined {
    if (target === 'player') {
      return context.player;
    }

    if (target === 'actor' || target === 'self') {
      return context.actor;
    }

    if (target === 'selectedEnemy') {
      return context.selectedEnemy;
    }

    if (target === 'triggerEnemy') {
      return context.triggerEnemy;
    }

    if (target === 'statusOwner') {
      return context.statusOwner;
    }

    return undefined;
  }

  private bindingEnemyForContext(context?: Partial<BattleEventContext>): Enemy | undefined {
    if (context?.status !== 'Escaping' && context?.card?.id !== 'wriggleFree') {
      return undefined;
    }

    return this.enemies.find((enemy) => !enemy.isDefeated && enemy.hasStatus('Binding'));
  }

  private effectAmount(effect: EffectDefinition, target: Player | Enemy): number {
    let basis = 1;
    if ((effect.percentOf === 'targetMaxEp' || effect.percentOf === 'selfMaxEp') && target instanceof Enemy) {
      basis = target.maxEp;
    } else if (effect.percentOf === 'selfCurrentHp' && target instanceof Enemy) {
      basis = target.hp;
    } else if (effect.percentOf === 'playerMaxHp') {
      basis = this.player.maxHp;
    } else if (effect.percentOf === 'playerMaxEp') {
      basis = this.playerEffectiveMaxEp();
    } else if (effect.percentOf === 'playerBaseMaxEp') {
      basis = this.player.maxEp;
    }
    const raw = basis * effect.amount;
    return effect.kind === 'epDamage' ? raw : Math.ceil(raw);
  }

  private createStatusTooltip(): void {
    this.statusTooltip = new TipPanel(this, () => {
      const enemy = this.enemyViews.find(view => view.statusIcons === this.statusTooltipOwner)?.enemy;
      const intentView = this.enemyViews.find(view => view.intentText === this.statusTooltipOwner);
      return {
        enemyLabels: this.numberedEnemyLabels(),
        intent: intentView?.displayedIntent,
        intentTriggers: intentView?.enemy.definition.statusTriggers,
        eventBattleId: RUN_STATE.eventBattleId,
        orgasms: this.player.orgasmCount, carryBlock: this.player.relicIds.includes('livingClothes'),
        consumptionBonus: status => relicStatusConsumptionBonus(this.player, status),
        owner: this.statusTooltipOwner === this.playerStatusIcons ? 'player' : enemy ? 'enemy' : undefined,
        spreadStatus: this.statusTooltipStatus,
        extraTriggers: this.statusTooltipStatus && enemy?.definition.statusTriggers?.[this.statusTooltipStatus],
      };
    });
    this.statusTooltip.setDepth(6500);
    this.statusTooltip.setVisible(false);
  }

  private createHudBars(x: number, y: number, owner: 'player' | 'enemy', enemy?: Enemy): HudBars {
    const hasEp = owner === 'player' || (enemy?.maxEp ?? 0) > 0;
    const initialEp = owner === 'player' ? this.player.ep : (enemy?.ep ?? 0);
    const initialMaxEp = owner === 'player' ? this.playerEffectiveMaxEp() : (enemy?.maxEp ?? 0);
    const initialEpRatio = initialMaxEp > 0 ? Phaser.Math.Clamp(initialEp / initialMaxEp, 0, 1) : 0;
    const initialEpReserveRatio = owner === 'player' && initialMaxEp > 0
      ? Phaser.Math.Clamp(this.playerEpReserveValue / initialMaxEp, 0, 1)
      : 0;
    const hpBg = this.add.rectangle(x, y, BAR_WIDTH, BAR_HEIGHT, 0x17351f, 0);
    hpBg.setOrigin(0, 0.5);
    hpBg.setInteractive({ useHandCursor: true });
    this.tooltipHover.bind(hpBg, () => this.showBarTooltip(owner, 'hp', x, y + 14, enemy));

    const hpFill = new Phaser.GameObjects.Rectangle(this, x, y, BAR_WIDTH, BAR_HEIGHT, 0x39b769, 1);
    hpFill.setOrigin(0, 0.5);
    const hpText = this.add.text(x + BAR_WIDTH / 2, y, '', this.barTextStyle());
    hpText.setOrigin(0.5);
    hpText.setDepth(hpFill.depth + 4);

    const epY = y + 27;
    const epBg = this.add.rectangle(x, epY, BAR_WIDTH, BAR_HEIGHT, 0x3a1730, 0);
    epBg.setOrigin(0, 0.5);
    epBg.setInteractive({ useHandCursor: true });
    this.tooltipHover.bind(epBg, () => this.showBarTooltip(owner, 'ep', x, epY + 14, enemy));

    const epFill = new Phaser.GameObjects.Rectangle(this, x, epY, BAR_WIDTH, BAR_HEIGHT, EP_FILL_COLOR, 1);
    epFill.setOrigin(0, 0.5);
    epFill.displayWidth = BAR_WIDTH * initialEpRatio;
    const epReserveFill = new Phaser.GameObjects.Rectangle(this, x, epY, BAR_WIDTH, BAR_HEIGHT, EP_RESERVE_COLOR, 0.98);
    epReserveFill.setOrigin(0, 0.5);
    epReserveFill.setDepth(epFill.depth + 2);
    epReserveFill.setScale(initialEpReserveRatio, 1);
    const epText = this.add.text(x + BAR_WIDTH / 2, epY, '', this.barTextStyle());
    epText.setOrigin(0, 0.5);
    epText.setDepth(6);
    const epMaxText = this.add.text(x + BAR_WIDTH / 2, epY, '', this.barTextStyle());
    epMaxText.setOrigin(0, 0.5);
    epMaxText.setDepth(epText.depth);

    if (!hasEp) {
      epBg.setVisible(false);
      epFill.setVisible(false);
      epReserveFill.setVisible(false);
      epText.setVisible(false);
      epMaxText.setVisible(false);
    }

    const ribbon = new RibbonHud(this, { hpBg, hpFill, epBg, epFill, epReserveFill }, owner === 'player',
      () => Boolean(this.isModalOpen() || this.conversation), EP_HEART_EFFECT.travelDuration,
      owner === 'player' ? () => this.voice?.baseRhythm : undefined,
      image => {
        image.setInteractive({ useHandCursor: true });
        this.tooltipHover.bind(image, () => {
          if (!this.epHold) return this.tooltipHover.cancelSource(image);
          this.clearStatusTooltipSource();
          this.showStatusTooltipText(epHoldTip(this.epHold, SETTINGS_STATE.language),
            image.x - image.displayWidth / 2, image.y + image.displayHeight / 2 + 4, false, 'epHold');
        });
      });
    return { hpBg, hpFill, hpText, ribbon, epBg, epFill, epText, epMaxText, epReserveFill, hasEp, hpX: x, hpY: y, epX: x, epY };
  }

  private barTextStyle(): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: GAME_FONT,
      fontSize: '15px',
      fontStyle: 'normal',
      color: '#fffafa',
      stroke: '#171522',
      strokeThickness: 2,
    };
  }

  private showBarTooltip(owner: 'player' | 'enemy', bar: 'hp' | 'ep', x: number, y: number, enemy?: Enemy): void {
    const combatant = owner === 'player' ? this.player : enemy ?? this.enemy;
    const isJapanese = SETTINGS_STATE.language === 'ja';
    const ownerName = owner === 'player'
      ? this.uiText('Player', 'プレイヤー')
      : this.combatantDisplayName(combatant);
    const name = `${ownerName} ${bar === 'hp' ? 'HP' : 'EP'}`;
    const maxEp = owner === 'player' ? this.playerEffectiveMaxEp() : combatant.maxEp;
    const value = bar === 'hp' ? `${combatant.hp}/${combatant.maxHp}` : `${combatant.ep}/${maxEp}`;
    const step = Math.max(1, Math.floor(maxEp * 0.1));
    const tips = bar === 'hp'
      ? this.uiText('Health. Damage reduces HP. At 0 HP, you are defeated.', '体力。ダメージを受けると減少し、HPが0になると倒れる。')
      : owner === 'player' ? this.uiText(
        `Pleasure. Stimulation raises EP. Pleasure -${TURN_START_EP_RECOVERY} at turn start. At maximum EP, you reach orgasm. Each orgasm raises the Pleasure floor by ${step}.`,
        `快感値。快感を受けると上昇し、毎ターン開始時に-${TURN_START_EP_RECOVERY}される。上限に達するとイってしまう。イく度に下限が+${step}上昇する。`)
        : this.uiText('Pleasure. Stimulation raises EP. At maximum EP, this enemy reaches orgasm.', '快感値。快感を受けると上昇し、上限に達するとイってしまう。');
    const reserve = owner === 'player' && bar === 'ep'
      ? `\n${isJapanese ? '快感値下限' : 'Pleasure floor'}: ${this.playerEpReserveValue}/${this.playerEffectiveMaxEp()}`
      : '';
    const orgasms = owner === 'player' && bar === 'ep'
      ? `\n${isJapanese ? '絶頂回数' : 'Orgasms'}: ${this.player.orgasmCount}`
      : '';

    this.clearStatusTooltipSource();
    this.showStatusTooltipText(`${name}: ${value}${reserve}${orgasms}\n${tips}`, x, y);
  }

  private createEnergyHud(): void {
    this.energyPanel = new CrayonPatch(this, 90, 600, 132, 96, 0x182230, 0.95);
    this.energyPanel.setStrokeStyle(2, 0xd8a84c, 0.85);
    this.energyPanel.setDepth(35);
    const textX = 64;
    const energyLabel = this.add.text(textX, 566, 'ENERGY', {
      fontFamily: GAME_FONT,
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#d8a84c',
    });
    energyLabel.setDepth(36);
    this.energyText = this.add.text(textX, 590, '', {
      fontFamily: GAME_FONT,
      fontSize: '34px',
      fontStyle: 'bold',
      color: '#ffd36e',
    });
    this.energyText.setDepth(36);
    this.energyMaxText = this.add.text(textX, 590, '', {
      fontFamily: GAME_FONT,
      fontSize: '24px',
//      fontStyle: 'bold',
      color: '#ffd36e',
    }).setOrigin(0, 1).setDepth(36);
  }

  private createPanel(x: number, y: number, width: number, height: number, title: string): void {
    const panel = this.add.rectangle(x, y, width, height, 0x242a33, 0.92);
    panel.setOrigin(0, 0);
    panel.setStrokeStyle(2, 0x4d5665, 0.75);
    this.add.text(x + 16, y + 10, title, {
      fontFamily: GAME_FONT,
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#8fa0b8',
    });
  }

  private hudStyle(fontSize: number): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: GAME_FONT,
      fontSize: `${fontSize}px`,
      color: '#f1f5f9',
      lineSpacing: 7,
    };
  }

  private createSettingsButton(): void {
    const { root, bg } = settingsButton(this, this.uiText('Settings', '設定'),
      () => this.showSettingsMenu(), 'settings', () => !this.cardTactics && !this.pileOverlay?.visible);
    this.settingsButtonBg = bg;
    root.setDepth(6000);
  }

  createMenuShade(opacity: number): Phaser.GameObjects.Rectangle {
    const portrait = this.playerArea;
    const list = this.children;
    list.depthSort();
    const index = list.getIndex(portrait);
    const next = list.getAt(index + 1);
    const oldDepth = portrait.depth;
    const menuDepth = this.modalOverlay.depth;
    const backdrop = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, opacity)
      .setDepth(menuDepth - 2);
    if (index >= 0) portrait.setDepth(menuDepth - 1);

    // Keep the menu's input surface above the portrait even outside the panel.
    const hit = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0, 0).setInteractive();
    hit.once('destroy', (_object: unknown, fromScene: boolean) => {
      backdrop.destroy();
      if (fromScene || index < 0 || portrait.displayList !== list) return;
      portrait.setDepth(oldDepth);
      const nextIndex = next ? list.getIndex(next) : -1;
      const currentIndex = list.getIndex(portrait);
      const restoreIndex = nextIndex >= 0 ? nextIndex - Number(currentIndex < nextIndex) : Math.min(index, list.length - 1);
      list.moveTo(portrait, restoreIndex);
    });
    return hit;
  }

  private showSettingsMenu(): void {
    if (this.cardTactics) return;
    this.modalBack = () => this.hideModal();
    this.hidePileOverlay();
    this.modalOverlay.removeAll(true);
    const shade = this.createMenuShade(0.55);
    onPrimaryClick(shade, () => { playSe('back'); this.hideModal(); });
    const panel = this.add.rectangle(640, 360, 500, 610, 0x242a33, 0.98);
    panel.setStrokeStyle(3, 0x758195, 0.9);
    panel.setInteractive();
    onPrimaryClick(panel, (pointer: Phaser.Input.Pointer) => pointer.event?.stopPropagation());
    const title = this.add.text(640, 86, this.uiText('Settings', '設定'), {
      fontFamily: GAME_FONT,
      fontSize: '30px',
      fontStyle: 'bold',
      color: '#f8fafc',
    });
    title.setOrigin(0.5);

    const language = this.createModalButton(640, 148, 360, 42, this.languageButtonText(), () => {
      toggleLanguage();
      this.refreshLocalizedText();
      this.showSettingsMenu();
    });
    const saveReady = this.canCaptureBattleSave();
    const saves = saveMenuActions(this, () => this.hideModal(), () => this.showSettingsMenu());
    const save = this.createModalButton(640, 198, 360, 42, this.uiText('Save', 'セーブ'), saves.save, saveReady);
    const saveQuit = this.createModalButton(640, 248, 360, 42, this.uiText('Save and Quit', 'セーブして終了'), saves.saveQuit, saveReady);
    this.saveMenuButtons = [save, saveQuit];
    const load = this.createModalButton(640, 298, 360, 42, this.uiText('Load', 'ロード'), saves.load);
    const restart = this.createModalButton(640, 348, 360, 42, this.uiText('Restart Battle', '戦闘をはじめからやり直す'), () => {
      this.showConfirmDialog(
        l('Restart battle from the beginning?', '戦闘をはじめからやり直します。よろしいですか？'),
        () => this.restartBattle(),
      );
    }, this.hasBattleAutoSave());
    this.restartMenuButton = restart;
    const help = this.createModalButton(640, 398, 360, 42, this.uiText('Help', 'ヘルプ'), () => this.showHelpPage());
    const audio = this.createModalButton(640, 448, 360, 42, this.uiText('Audio & Display', '音量・画面設定'), () => openAudioSettings(this.modalOverlay));
    const titleButton = this.createModalButton(640, 498, 360, 42, this.uiText('Return to Title', 'タイトルに戻る'), () => {
      this.showConfirmDialog(
        l('Return to title?', 'タイトルに戻ります。よろしいですか？'),
        () => this.returnToTitle(),
      );
    });
    const close = this.createModalButton(640, 560, 180, 38, this.uiText('Close', '閉じる'), () => this.hideModal(), true, 'back');

    const stats = createPortraitMenuStats(this, this.playerBody, this.playerArea, () => this.currentPortraitId,
      this.player, part => this.currentPlayerSensitivityLevel(part), PORTRAIT_SCREEN_REGION, SETTINGS_STATE.language === 'ja');
    this.modalOverlay.add([shade, stats, panel, title, language, save, saveQuit, load, restart, help, audio, titleButton, close]);
    // DEBUG_MODE_START
    appendDebugSettingsButtons(this, this.modalOverlay);
    // DEBUG_MODE_END
    this.modalOverlay.setVisible(true);
  }

  private languageButtonText(): string {
    return SETTINGS_STATE.language === 'ja' ? 'Language / 表示言語: 日本語' : 'Language / 表示言語: English';
  }

  private uiText(en: string, ja: string): string {
    return SETTINGS_STATE.language === 'ja' ? ja : en;
  }

  private showConfirmDialog(message: LocalizedText, onConfirm: () => void): void {
    openMenuConfirmation(this.modalOverlay, message, onConfirm, this.createModalButton.bind(this));
  }

  private refreshLocalizedText(): void {
    this.conversation?.refresh();
    this.relicIconViews.forEach(icon => icon.getData('refreshIconText')?.());
    const displayNames = this.enemyDisplayNames(this.enemyViews.map((view) => view.enemy));
    this.enemyViews.forEach((view, index) => {
      view.displayName = displayNames[index] ?? view.displayName;
    });
    this.updateHud();
    if (this.deferCardPreviewUpdates) this.updateCardEffectTexts();
    this.renderBattleLog();
  }

  refreshLanguage(): void {
    this.refreshLocalizedText();
  }

  private showHelpPage(): void {
    openMenuPage(this.modalOverlay, (page, close) => {
      const panel = this.add.rectangle(640, 360, 820, 560, 0x242a33, 0.98);
      panel.setStrokeStyle(3, 0x758195, 0.9);
      panel.setInteractive();
      onPrimaryClick(panel, (pointer: Phaser.Input.Pointer) => pointer.event?.stopPropagation());
      const title = this.add.text(640, 115, this.uiText('Help', 'ヘルプ'), {
        fontFamily: GAME_FONT,
        fontSize: '32px',
        fontStyle: 'bold',
        color: '#f8fafc',
      });
      title.setOrigin(0.5);

      const helpText = this.add.text(
        275,
        160,
        SETTINGS_STATE.language === 'ja'
          ? [
              'プレイヤーHP：体力。0になると敗北する。',
              `プレイヤーEP：快感値。通常はターン開始時に-${TURN_START_EP_RECOVERY}。最大値に達すると絶頂し、絶頂余韻が付く。`,
              'エナジー：カード使用に消費する。コスト0のカードはエナジー0でも使用できる。',
              cardTermDescription('block', this.player.relicIds.includes('livingClothes'), 'ja'),
              '',
              '敵HP：敵の体力。全ての敵HPを0にすると勝利。',
              '敵EP：快感値。最大値に達するとイかせることができる。',
              'バフ/デバフ：同じ状態はスタック可能。発動時に1スタック消費されるものがある。',
              cardTermDescription('Charm', false, 'ja'),
              cardTermDescription('Aftershocks', false, 'ja', undefined, status => relicStatusConsumptionBonus(this.player, status)),
              '',
              `山札：通常はターン開始時に${TURN_START_DRAW_COUNT}枚引く。山札が空になると、捨て札をシャッフルして山札に戻す。`,
            ]
          : [
              'Player HP: Your health. If it reaches 0, you lose.',
              `Player EP normally drops by ${TURN_START_EP_RECOVERY} at turn start. Reaching maximum EP causes an orgasm and applies Orgasm Aftershocks.`,
              'Energy: Spent to play cards. Cards with cost 0 can be played with 0 energy.',
              cardTermDescription('block', this.player.relicIds.includes('livingClothes'), 'en'),
              '',
              'Enemy HP: Enemy health. If all enemies reach 0 HP, you win.',
              'Enemy EP: Enemy Pleasure. If it reaches max, orgasm effects trigger.',
              'Buffs/Debuffs: The same status can stack. One stack may be consumed when that status takes effect.',
              cardTermDescription('Charm', false, 'en'),
              cardTermDescription('Aftershocks', false, 'en', undefined, status => relicStatusConsumptionBonus(this.player, status)),
              '',
              `Draw pile: Normally, you draw ${TURN_START_DRAW_COUNT} cards at turn start. When the draw pile runs out, shuffle the discard pile back in.`,
            ],
        {
          fontFamily: GAME_FONT,
          fontSize: '18px',
          color: '#e5edf7',
          wordWrap: { width: 730, useAdvancedWrap: true },
          lineSpacing: 7,
        },
      );

      const back = this.createModalButton(640, 610, 220, 42, this.uiText('Back', '戻る'), close, true, 'back');
      page.add([panel, title, helpText, back]);
    });
  }

  private createModalButton(
    x: number,
    y: number,
    width: number,
    height: number,
    labelText: string,
    onClick: () => void,
    enabled = true,
    sound: 'confirm' | 'back' = 'confirm',
  ): Phaser.GameObjects.Container {
    const button = this.add.container(x, y);
    const bg = new CrayonPatch(this, 0, 0, width, height, enabled ? CRAYON_COLORS.button : 0x383e48, 1, { surface: 'button' });
    bg.setStrokeStyle(2, 0x9ba8ba, enabled ? 0.9 : 0.4);
    const label = this.add.text(0, 0, labelText, {
      fontFamily: GAME_FONT,
      fontSize: '18px',
      fontStyle: 'bold',
      color: enabled ? '#f8fafc' : '#747d89',
    });
    label.setOrigin(0.5);
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => { if (enabled) bg.setHoverColor(CRAYON_COLORS.hover); });
    bg.on('pointerout', () => bg.setHoverColor());
    onButtonClick(bg, (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation();
      onClick();
    }, sound, () => enabled);
    KeyboardNavigation.for(this).register(bg, { group: 'buttons', enabled: () => enabled });
    if (!enabled) bg.disableInteractive();
    button.setData('setEnabled', (next: boolean) => {
      if (enabled === next || !bg.active) return;
      enabled = next;
      bg.setHoverColor();
      bg.setFillStyle(enabled ? CRAYON_COLORS.button : 0x383e48);
      bg.setStrokeStyle(2, 0x9ba8ba, enabled ? 0.9 : 0.4);
      label.setColor(enabled ? '#f8fafc' : '#747d89');
      if (enabled) bg.setInteractive({ useHandCursor: true }); else bg.disableInteractive();
    });
    button.add([bg, label]);
    return button;
  }

  public currentPlayerPortraitId(): string | undefined { return this.currentPortraitId; }

  private saveMenuButtons?: Phaser.GameObjects.Container[];
  private restartMenuButton?: Phaser.GameObjects.Container;
  private refreshSaveMenuAvailability(): void {
    if (!this.saveMenuButtons?.some(button => button.active)) return;
    const enabled = this.canCaptureBattleSave();
    for (const button of this.saveMenuButtons) if (button.active) button.getData('setEnabled')?.(enabled);
  }

  private canCaptureBattleSave(): boolean {
    return this.isPlayerTurn && !this.isAnimating && !this.isGameOver && !this.handInputLocked
      && !this.conversation && !this.tutorialTips?.active && !this.cardTactics
      && !this.endTurnQueued && this.queuedCards.length === 0
      && !this.flushingComboActions && this.comboActions.length === 0;
  }

  public canShowStorageFailure(): boolean { return this.canCaptureBattleSave(); }

  private goBack(): void {
    if (this.cardTactics) return; // Selection is committed only with its confirm button.
    if (!this.isModalOpen()) {
      if (this.settingsButtonBg?.input?.enabled) emitPrimaryClick(this.settingsButtonBg);
      return;
    }
    playSe('back');
    if (closeMenuPage(this.modalOverlay)) return;
    if (this.cardInspection?.active) this.cardInspection.close();
    else if (this.modalOverlay?.visible) (this.modalBack ?? (() => this.hideModal()))();
    else if (this.tutorialTips?.active) this.tutorialTips.dismiss();
    else if (this.pileOverlay?.visible) this.hidePileOverlay();
  }

  private hideModal(): void {
    this.modalBack = undefined;
    this.modalOverlay.removeAll(true);
    this.modalOverlay.setVisible(false);
  }

  private isModalOpen(): boolean {
    return Boolean(this.cardTactics || this.cardInspection?.active || this.modalOverlay?.visible || this.pileOverlay?.visible || this.tutorialTips?.active);
  }

  private showStatusTooltip(
    status: StatusEffect,
    stacks: number,
    x: number,
    y: number,
    owner: Phaser.GameObjects.Container,
  ): void {
    this.statusTooltipStatus = status;
    this.statusTooltipOwner = owner;
    const definition = STATUS_DESCRIPTIONS[status];
    const ownerType = owner === this.playerStatusIcons ? 'player' : 'enemy';
    const enemy = ownerType === 'enemy' ? this.enemyViews.find(view => view.statusIcons === owner)?.enemy : undefined;
    const combatant = ownerType === 'player' ? this.player : enemy;
    const values: string[] = [];
    if (definition.epGrowthPerTurn && combatant) {
      values.push(`${localize(l('Current multiplier', '現在の倍率'))}: ×${Number(this.statusRuntime.growthMultiplier(combatant, status).toFixed(3))}`);
    }
    const countText = statusTipCount(definition, stacks, SETTINGS_STATE.language);
    if (countText) values.push(countText);
    const extraTriggers = enemy?.definition.statusTriggers?.[status];
    this.showStatusTooltipText(statusTipDescription(status, SETTINGS_STATE.language,
      text => this.localizeDisplayText(text), ownerType, values.join('\n'), extraTriggers, RUN_STATE.eventBattleId), x, y, false, status, extraTriggers, true);
  }

  private cardTermDescription(term: CardTerm): string {
    return cardTermDescription(term, this.player.relicIds.includes('livingClothes'), SETTINGS_STATE.language, undefined,
      status => relicStatusConsumptionBonus(this.player, status), undefined, RUN_STATE.eventBattleId);
  }

  private bindCardTermTooltip(view: CardView): void {
    bindCardTermHover(this, view.effectText, this.tooltipHover, {
      enabled: () => this.hoveredCardUid === view.card.uid && this.isHandCardReady(view) && !this.isGameOver && !this.isModalOpen(),
      describe: (term) => this.cardTermDescription(term),
      visible: () => this.statusTooltipOwner === view.container && this.statusTooltip.visible,
      show: (text, bounds, term) => {
        this.clearStatusTooltipSource();
        this.statusTooltipOwner = view.container;
        this.showStatusTooltipText(text, bounds.centerX - TOOLTIP_LAYOUT.maxWidth / 2, bounds.top - 4, true, term);
      },
    });
  }

  private bindInspectedCardTermTooltip(
    preview: Phaser.GameObjects.Container,
    description: Phaser.GameObjects.Container,
  ): void {
    bindCardTermHover(this, description, this.tooltipHover, {
      enabled: () => Boolean(this.cardInspection?.active && preview.active && preview.visible),
      describe: (term) => this.cardTermDescription(term),
      visible: () => this.statusTooltipOwner === preview && this.statusTooltip.visible,
      show: (text, bounds, term) => {
        this.clearStatusTooltipSource();
        this.statusTooltipOwner = preview;
        this.showStatusTooltipText(text, bounds.centerX - TOOLTIP_LAYOUT.maxWidth / 2, bounds.top - 4, true, term);
      },
    });
  }

  private clearStatusTooltipSource(): void {
    this.statusTooltipStatus = undefined;
    this.statusTooltipOwner = undefined;
  }

  private showStatusTooltipText(content: string | { text: string; links: InlineTip[] }, x: number, y: number, above = false, term?: string, extraTriggers?: readonly StatusTriggerDefinition[], fromIcon = false): void {
    const text = typeof content === 'string' ? content : content.text;
    const duringTutorial = Boolean(this.tutorialTips?.active);
    if (duringTutorial && !(this.statusTooltipOwner === this.playerStatusIcons && this.statusTooltipStatus
      && this.tutorialTips?.allowsPlayerStatusTooltip(this.statusTooltipStatus))) return;
    this.statusTooltip.setDepth(duringTutorial ? 10003 : this.cardInspection?.active ? 9600 : 6500);
    const intent = this.statusTooltipOwner && this.enemyViews?.find(view => view.intentText === this.statusTooltipOwner)?.displayedIntent;
    const mark = term && this.statusTooltipOwner === this.playerStatusIcons ? defeatMarkTip(term, RUN_STATE) : undefined;
    this.statusTooltip.show(text, relatedTipCards(term, extraTriggers, intent), typeof content === 'string' ? undefined : content.links, mark, fromIcon ? undefined : term);
    this.statusTooltip.place(intent ? x - this.statusTooltip.width / 2 : x, y, above);
    this.game.events.emit('battle-tooltip-show', { enemyLabels: this.numberedEnemyLabels(), text, x: this.statusTooltip.x, y: this.statusTooltip.y, term, fromIcon, ...(mark ? { mark } : {}) });
  }

  private hideStatusTooltip(): void {
    this.tooltipHover.cancel();
  }

  private renderStatusIcons(
    container: Phaser.GameObjects.Container,
    statuses: Map<StatusEffect, number>,
    hidden = false,
  ): void {
    const entries = this.orderedStatusEntries(statuses);
    const displayedStatuses = new Set(entries.map(([status]) => status));
    // Tutorial highlights can show a copy whose tooltip still belongs to this owner.
    if (this.statusTooltipOwner === container
      && (hidden || !this.statusTooltipStatus || !displayedStatuses.has(this.statusTooltipStatus))) {
      this.hideStatusTooltip();
    }
    const iconMap = this.statusIconViews.get(container) ?? new Map<StatusEffect, Phaser.GameObjects.Container>();
    if (hidden) {
      this.tooltipHover.cancelWithin(container);
      container.removeAll(true);
      container.setData('statusIconLayout', undefined);
      this.statusIconViews.delete(container);
      return;
    }

    this.statusIconViews.set(container, iconMap);
    const iconSize = container === this.playerStatusIcons ? PLAYER_STATUS_HUD_LAYOUT.iconSize : ICON_HUD_LAYOUT.enemyStatusSize;
    let layout = container.getData('statusIconLayout') as StatusIconLayout | undefined;
    if (!layout) {
      layout = new StatusIconLayout(Math.max(1, Math.floor(ICON_HUD_LAYOUT.statusColumns)),
        iconSize + ICON_HUD_LAYOUT.gap, iconSize + ICON_HUD_LAYOUT.statusRowGap,
        (previous, next) => this.statusIconFamily(previous) === this.statusIconFamily(next));
      container.setData('statusIconLayout', layout);
    }
    // Keep hit targets alive across turn/HUD updates so pointerover is not lost.
    for (const [status, group] of iconMap) {
      if (!displayedStatuses.has(status)) {
        this.tooltipHover.cancelWithin(group);
        iconMap.delete(status);
        if (group.visible) playSe(STATUS_REMOVAL_SOUNDS[status] ?? 'statusClear');
        layout.dismiss(this, group);
      }
    }

    layout.update(entries.map(([status, stacks]) => {
      let iconGroup = iconMap.get(status);
      if (!iconGroup) {
        const visual = this.createStatusIconVisual(status, stacks, iconSize);
        iconGroup = visual.group;
        const group = iconGroup;
        group.setData('updateStacks', visual.updateStacks);
        this.tooltipHover.bind(visual.icon, () => {
          const slot = group.parentContainer;
          this.showStatusTooltip(status, group.getData('stacks'), container.x + slot.x - iconSize / 2, container.y + slot.y + iconSize / 2 + 8, container);
        });
        KeyboardNavigation.for(this).register(visual.icon, { group: container === this.playerStatusIcons ? 'player-status' : 'enemy-status' });
        iconMap.set(status, group);
        attachStatusIcon(this, container, group);
      }
      iconGroup.setData('stacks', stacks);
      iconGroup.getData('updateStacks')(stacks);
      return { status, slot: iconGroup.parentContainer };
    }));
  }

  private statusIconFamily(status: StatusEffect): string {
    const definition = STATUS_DESCRIPTIONS[status];
    if (definition.exclusiveGroup) return definition.exclusiveGroup;
    const sensitivity = status.match(/^([ABCMV]Sensitivity)Lv\d+$/);
    if (sensitivity) return sensitivity[1];
    // Use the last stage as the family key, including multi-stage jumps.
    let stage = status;
    const seen = new Set<StatusEffect>();
    while (!seen.has(stage)) {
      seen.add(stage);
      const next = STATUS_REMOVAL_TRANSITIONS[stage] ?? STATUS_DESCRIPTIONS[stage].hpDrainProgress?.nextStatus;
      if (!next) break;
      stage = next;
    }
    return stage;
  }

  private createStatusIconVisual(status: StatusEffect, stacks: number, size: number) {
    return createDataIcon(this, 'Status', status, STATUS_DESCRIPTIONS[status], size, { stacks, defeatMark: hasDefeatMark(status, RUN_STATE) });
  }

  private orderedStatusEntries(statuses: Map<StatusEffect, number>): [StatusEffect, number][] {
    return Array.from(statuses.entries())
      .filter(([, stacks]) => stacks > 0)
      .filter(([status]) => {
        // Applied hooks may animate before removing the previous stage. Show the
        // replacement immediately, without changing effects or removal notices.
        const visited = new Set<StatusEffect>([status]);
        let next = STATUS_REMOVAL_TRANSITIONS[status];
        while (next && !visited.has(next)) {
          if ((statuses.get(next) ?? 0) > 0) return false;
          visited.add(next);
          next = STATUS_REMOVAL_TRANSITIONS[next];
        }
        return true;
      })
      .sort(([statusA], [statusB]) => this.statusDefinitionOrder(statusA) - this.statusDefinitionOrder(statusB));
  }

  private statusDefinitionOrder(status: StatusEffect): number {
    const index = Object.keys(STATUS_DESCRIPTIONS).indexOf(status);
    return index >= 0 ? index : Number.MAX_SAFE_INTEGER;
  }

  private restartBattle(): void {
    const autoSave = retryableBattleAutoSave(RUN_STATE, 'battle');
    if (!autoSave) return;
    restoreRunState(autoSave.run);
    retryWithRewind(this, { resumeState: autoSave.sceneState, bgm: autoSave.bgm });
  }

  private hasBattleAutoSave(): boolean {
    return Boolean(retryableBattleAutoSave(RUN_STATE, 'battle'));
  }

  private returnToTitle(): void {
    resetRunState();
    this.tweens.killAll();
    this.time.removeAllEvents();
    startScreen(this, 'TitleScene', undefined, ['RewardScene']);
  }

  private moveKeyboardSelection(direction: Direction, current: NavigationItem | undefined, items: NavigationItem[]): NavigationItem | undefined {
    if (this.conversation || this.tutorialTips?.active) {
      const index = current ? items.indexOf(current) : -1;
      return items[index < 0 ? 0 : (index + (direction === 'left' || direction === 'up' ? -1 : 1) + items.length) % items.length];
    }
    const group = (name: string) => items.filter(item => item.group === name);
    const hand = this.deck.hand.flatMap(card => group('hand').filter(item => item.object === this.cardViews.get(card.uid)?.hitArea));
    const enemies = this.enemyViews.flatMap(view => group('enemies').filter(item => item.object === view.hitArea));
    const target = enemies.find(item => item.object === this.enemyViews[this.selectedEnemyIndex]?.hitArea) ?? enemies[0];
    const statusItems = (container: Phaser.GameObjects.Container) => items
      .filter(item => item.object.parentContainer?.parentContainer?.parentContainer === container)
      .sort((a, b) => {
        const first = a.object.parentContainer.parentContainer, second = b.object.parentContainer.parentContainer;
        return first.y - second.y || first.x - second.x;
      });
    const info = [...statusItems(this.playerStatusIcons), ...group('relics'), ...this.enemyViews.flatMap(view => statusItems(view.statusIcons))];
    const piles = group('piles'), end = group('end-turn')[0];
    const cycle = (list: NavigationItem[]) => list[(list.indexOf(current!) + (direction === 'left' ? -1 : 1) + list.length) % list.length];
    if (!current) return hand[0] ?? end ?? piles[0];
    if (current.group === 'hand') {
      if (direction === 'up') return target;
      if (direction === 'down') return piles[0];
      return hand[hand.indexOf(current) + (direction === 'left' ? -1 : 1)] ?? end ?? hand[0];
    }
    if (current.group === 'end-turn') {
      if (direction === 'up') return target;
      if (direction === 'down') return piles[0];
      return direction === 'left' ? hand[hand.length - 1] : hand[0];
    }
    if (current.group === 'enemies') {
      if (direction === 'down') return hand[0] ?? end;
      if (direction === 'up') return info[0] ?? current;
      return cycle(enemies);
    }
    if (info.includes(current)) {
      if (direction === 'down') return target;
      if (direction === 'up') return group('settings')[0];
      return cycle(info);
    }
    if (current.group === 'piles') {
      if (direction === 'up') return hand[0] ?? end;
      if (direction === 'down') return current;
      return cycle(piles);
    }
    if (current.group === 'settings') return direction === 'down' ? target : hand[0] ?? end;
    return hand[0] ?? end;
  }

  private createEndTurnButton(): void {
    this.endTurnButton = this.add.container(1110, 622);
    this.endTurnButtonBg = new EndTurnPaint(this);
    this.endTurnButtonLabel = this.add.text(0, 0, 'End Turn', {
      fontFamily: GAME_FONT,
      fontSize: '21px',
      fontStyle: 'bold',
      color: '#1b1510',
    });
    this.endTurnButtonLabel.setOrigin(0.5);
    this.endTurnButton.add([this.endTurnButtonBg, this.endTurnButtonLabel]);
    this.endTurnButton.setDepth(35);
    this.endTurnButtonBg.setInteractive({ useHandCursor: true });
    let endTurnHovered = false;
    this.endTurnButtonBg.on('pointerover', () => {
      if (this.canRequestBattleAction()) playSe('hover');
      endTurnHovered = true;
      this.endTurnButtonBg.clearTint();
      this.endTurnButtonBg.setHovered(true);
    });
    this.endTurnButtonBg.on('pointerout', () => {
      endTurnHovered = false;
      this.endTurnButtonBg.setHovered(false);
    });
    onPrimaryClick(this.endTurnButtonBg, () => this.requestEndTurn());
    KeyboardNavigation.for(this).register(this.endTurnButtonBg, { group: 'end-turn', enabled: () => this.canRequestBattleAction() });
    installEndTurnPrompt(this, this.endTurnButtonBg, () =>
      this.canEndTurn && !this.endTurnQueued && !this.isGameOver && !this.isAnimating && !this.handInputLocked
      && !this.isModalOpen() && !this.conversation && !this.tutorialTips?.active
      && !endTurnHovered && !this.hasPlayableHandCard);
    this.setEndTurnEnabled(false);
  }

  private tutorialBarHighlights(bars: HudBars | undefined, kinds: readonly ('hp' | 'ep')[] = []) {
    if (!bars) return [];
    return [
      ...(kinds.includes('hp') ? [bars.hpBg, bars.ribbon.hp, bars.hpText] : []),
      ...(kinds.includes('ep') && bars.hasEp ? [bars.epBg, bars.ribbon.ep, bars.epText, bars.epMaxText] : []),
    ];
  }

  private createTutorialTips(): void {
    const battleId = RUN_STATE.eventBattleId ?? 'normal';
    const definitions = TUTORIAL_TIPS.filter(tip => tip.battleId === battleId);
    if (!definitions.length) return;
    const handViews = () => this.deck.hand.flatMap(card => {
      const view = this.cardViews.get(card.uid);
      return view && this.isHandCardReady(view) ? [view] : [];
    });
    this.tutorialTips = new TutorialTips(this, definitions, {
      tipContext: () => ({
        eventBattleId: RUN_STATE.eventBattleId,
        orgasms: this.player.orgasmCount, carryBlock: this.player.relicIds.includes('livingClothes'),
        consumptionBonus: status => relicStatusConsumptionBonus(this.player, status),
      }),
      snapshot: () => ({
        battleId, turn: this.statusRuntime.turn,
        eventReady: !this.isGameOver && !this.isModalOpen() && !this.conversation,
        ready: this.isPlayerTurn && !this.isAnimating && !this.handInputLocked && !this.isGameOver
          && !this.isModalOpen() && !this.conversation && this.canEndTurn,
        cards: handViews().map(view => view.card.definition.id),
        enemies: this.enemyViews.flatMap((view, index) => {
          if (view.enemy.isDefeated) return [];
          const states: TutorialEnemyState[] = [];
          if ([...view.enemy.statuses].some(([status, stacks]) => stacks > 0 && this.enemyBodyPartStatus(status)?.kind === 'insert')) states.push('inserted');
          if (view.enemy.hasOrgasmAftershocksIntent()) states.push('orgasmAftershocks');
          return [{ index, states }];
        }),
      }),
      text: page => this.localizeDisplayText(page.text),
      anchor: ({ page, enemyIndex }) => {
        const position = page.position;
        if (position.anchor === 'enemy') {
          const view = enemyIndex === undefined ? undefined : this.enemyViews[enemyIndex];
          if (!view?.area.active) return undefined;
          const bounds = this.enemyRestBounds(view);
          return { x: bounds.right + position.x, y: bounds.top + position.y, centered: false };
        }
        if (position.anchor === 'playerEp') {
          const bounds = this.playerBars.epBg.getBounds();
          return { x: bounds.right + position.x, y: bounds.bottom + position.y, centered: false };
        }
        if (position.anchor === 'screen') return { x: position.x, y: position.y, centered: false };
        const object = position.anchor === 'endTurn' ? this.endTurnButtonBg
          : position.anchor === 'card' ? handViews().find(view => view.card.definition.id === position.cardId)?.hitArea
          : enemyIndex === undefined ? undefined : this.enemyViews[enemyIndex]?.intentText;
        if (!object?.active) return undefined;
        const bounds = object.getBounds();
        return { x: (position.anchor === 'card' ? bounds.right : bounds.centerX) + position.x, y: bounds.top + position.y, centered: position.anchor !== 'card' };
      },
      highlights: ({ page, enemyIndex }) => [
        ...handViews().filter(view => view.card.definition.id === page.highlightCardId).map(view => view.container),
        ...(page.highlightEnemy && enemyIndex !== undefined ? [this.enemyViews[enemyIndex].area] : []),
        ...(page.position.anchor === 'enemyIntent' && enemyIndex !== undefined ? [this.enemyViews[enemyIndex].intentText] : []),
        ...(page.position.anchor === 'endTurn' ? [this.endTurnButton] : []),
        ...this.tutorialBarHighlights(this.playerBars, page.highlightPlayerBars),
        ...this.tutorialBarHighlights(enemyIndex === undefined ? undefined : this.enemyViews[enemyIndex]?.bars, page.highlightEnemyBars),
      ],
      sprites: () => this.enemyViews.flatMap(view => view.body instanceof Phaser.GameObjects.Sprite ? [view.body] : []),
      beforeShow: () => { this.setHoveredCard(undefined); this.hideStatusTooltip(); },
      activeChanged: () => this.refreshSaveMenuAvailability(),
      clearPage: () => { this.hideStatusTooltip(); this.statusTooltip.setDepth(6500); },
      decoratePage: ({ page, enemyIndex }, layer) => {
        const halo = (bounds: Phaser.Geom.Rectangle) => addTutorialHalo(this, layer, bounds);
        const enemy = enemyIndex === undefined ? undefined : this.enemyViews[enemyIndex];
        if (page.position.anchor === 'endTurn') halo(this.endTurnButtonBg.getBounds());
        if (page.position.anchor === 'enemyIntent' && enemy) halo(enemy.intentText.getBounds());
        if (page.highlightEnemy && enemy) halo(this.enemyRestBounds(enemy));
        if (page.highlightCardId) {
          for (const view of handViews()) {
            if (view.card.definition.id === page.highlightCardId) halo(view.hitArea.getBounds());
          }
        }
        const glowBars = (bars: HudBars, kinds?: ('hp' | 'ep')[]) => {
          if (kinds?.includes('hp')) halo(bars.hpBg.getBounds());
          if (bars.hasEp && kinds?.includes('ep')) halo(bars.epBg.getBounds());
        };
        glowBars(this.playerBars, page.highlightPlayerBars);
        if (enemy) glowBars(enemy.bars, page.highlightEnemyBars);
        for (const status of page.highlightPlayerStatuses ?? []) {
          const original = this.statusIconViews.get(this.playerStatusIcons)?.get(status);
          if (!original?.active || !this.player.hasStatus(status)) continue;
          // Counts extend past the icon; anchor the copy to its hit rectangle.
          const bounds = (original.getAt(0) as Phaser.GameObjects.Rectangle).getBounds();
          halo(bounds);
          const stacks = this.player.statuses.get(status)!;
          // Draw an inspection copy above the input shield; leave HUD parents/order intact.
          const { group, icon } = this.createStatusIconVisual(status, stacks, PLAYER_STATUS_HUD_LAYOUT.iconSize);
          group.setPosition(bounds.centerX, bounds.centerY);
          layer.add(group);
          this.tooltipHover.bind(icon, () => {
            if (this.player.hasStatus(status)) this.showStatusTooltip(status, this.player.statuses.get(status)!, bounds.left, bounds.bottom + 8, this.playerStatusIcons);
          });
          icon.on('pointerup', (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => event.stopPropagation());
        }
      },
    });
  }

  private setEndTurnEnabled(available: boolean): void {
    this.canEndTurn = available && !this.isGameOver;
    if (!this.endTurnButtonBg) {
      return;
    }

    const enabled = this.canEndTurn && !this.endTurnQueued;
    this.endTurnButtonBg.setEnabled(enabled);
    this.endTurnButtonLabel.setColor(enabled ? '#1b1510' : '#d4dae3');
    this.endTurnButton.setAlpha(enabled ? 1 : 0.72);
  }

  private async drawCards(count: number, animate: boolean): Promise<CardInstance[]> {
    const drawn = this.deck.draw(count, MAX_HAND_SIZE);
    await this.renderHand(new Set(drawn.map((card) => card.uid)), animate);
    if (drawn.length > 0) {
      await this.runCardDrawnHooks({ player: this.player, amount: drawn.length });
    }
    // Overflow can discard cards outside an effect (the automatic turn-start draw).
    if (!this.isResolvingCardEffects && !this.epDamageDepth && this.comboActions.length) {
      const result: EffectExecutionResult = { messages: [], causedPlayerOrgasm: false, damagedEnemies: new Map() };
      await this.flushComboActions(result);
      if (this.player.isDefeated) this.defeatPlayer();
      else await this.presentDefeatedEnemies();
    }
    return drawn;
  }

  private renderHand(animatedDraws = new Set<string>(), animateDraws = false, origin: 'draw' | 'discard' | 'body' | ReadonlyMap<string, InspectionPose> = 'draw'): Promise<void> {
    const wasInputLocked = this.handInputLocked;
    const handUids = new Set(this.deck.hand.map((card) => card.uid));
    this.cardViews.forEach((view, uid) => {
      if (!handUids.has(uid) && !this.exitingCardUids.has(uid)) {
        view.container.destroy();
        this.cardViews.delete(uid);
      }
    });

    const displayedHand = this.deck.hand.filter((card) => !this.exitingCardUids.has(card.uid));
    const basePositions = this.handBasePositions(displayedHand);
    const locksInputForDraw = animateDraws && displayedHand.some((card) => animatedDraws.has(card.uid));
    if (locksInputForDraw) {
      this.setHandInputLocked(true);
    }

    const drawAnimations: Promise<void>[] = [];

    displayedHand.forEach((card, index) => {
      const targetX = basePositions.get(card.uid) ?? 640;
      let view = this.cardViews.get(card.uid);
      if (!view) {
        view = this.createCardView(card, targetX, HAND_Y);
        this.cardViews.set(card.uid, view);
      }

      view.baseX = targetX;
      view.baseY = handPose(targetX, HAND_CENTER_X).y;

      if (animateDraws && animatedDraws.has(card.uid)) {
        view.ready = false;
        view.hitArea.disableInteractive();
        this.tweens.killTweensOf(view.container);
        const start = typeof origin === 'string' ? undefined : origin.get(card.uid);
        const recall = origin === 'discard' ? CARD_TACTICS_UI.returnFromDiscard : undefined;
        const x = start?.x ?? recall?.x ?? (origin === 'body' ? PLAYER_EFFECT_X : -120);
        const y = start?.y ?? recall?.y ?? (origin === 'body' ? this.playerEffectY() : HAND_Y);
        view.container.setPosition(x, y).setAlpha(1).setScale(start?.scale ?? 0.8)
          .setAngle(start?.angle ?? recall?.angle ?? -12).setDepth(1200 + index);
        const delay = start ? drawAnimations.length * 35 : index * (recall?.stagger ?? 65);
        drawAnimations.push(new Promise((resolve) => {
          flyCard(this, view.container, {x:targetX,y:view.baseY,scale:1,angle:handPose(targetX,HAND_CENTER_X).angle}, {
            onStart: start ? undefined : () => playSe(recall ? tacticSounds.recall : 'draw'),
            duration: recall?.duration ?? 440, delay,
            arc: start ? 30 : recall?.arc ?? 85,
            onComplete:() => {
              view.ready = true;
              this.refreshHandCardUsability(view);
              this.updateHandDepths();
              resolve();
            },
          });
        }));

      } else {
        view.ready = true;
        this.refreshHandCardUsability(view);
        this.moveCardTo(view, targetX, view.baseY, 260);
      }
    });

    if (this.hoveredCardUid && !this.handInputLocked) {
      this.applyHoverLayout(220);
    } else {
      this.updateHandDepths();
    }
    this.updateHud();
    return Promise.all(drawAnimations).then(async () => {
      if (locksInputForDraw && this.sys.isActive()) await this.transformRubCards(animatedDraws);
      if (locksInputForDraw) {
        this.setHandInputLocked(wasInputLocked);
        this.updateHandDepths();
      }
    });
  }

  private handBasePositions(cards: CardInstance[]): Map<string, number> {
    const positions = new Map<string, number>();
    const count = cards.length;
    if (count === 0) {
      return positions;
    }

    cards.forEach((card, index) => {
      positions.set(card.uid, cardX(count,index));
    });

    return positions;
  }

  private moveCardTo(view: CardView, x: number, y: number, duration: number, scale = 1, angle = handPose(view.baseX, HAND_CENTER_X).angle, onComplete?: () => void): void {
    this.tweens.killTweensOf(view.container);
    this.tweens.add({
      targets: view.container,
      x,
      y,
      scale,
      angle,
      duration,
      ease: 'Cubic.easeOut',
      onComplete,
    });
  }

  private setHoveredCard(uid?: string, onRestored?: () => void): void {
    if (this.handInputLocked || (this.isModalOpen() && !this.handSelection)) {
      return;
    }

    this.hoverRelease?.remove(false);
    if (this.hoveredCardUid === uid) return;
    if (uid) playSe('handHover');
    this.hoveredCardUid = uid;
    this.applyHoverLayout(uid ? 190 : 240, onRestored);
  }

  private restoreHandHoverAfterInspection(): void {
    if (this.handInputLocked || (this.isModalOpen() && !this.handSelection)) return;
    this.hoverRelease?.remove(false);
    const previousUid = this.hoveredCardUid;
    const previous = previousUid ? this.cardViews.get(previousUid) : undefined;
    // The inspection shield consumed pointerout. Discard the old enlarged hit area
    // and resolve the topmost real target now that the shield has been removed.
    if (previous?.hitArea.input) (previous.hitArea.input.hitArea as Phaser.Geom.Rectangle).height = CARD_HEIGHT;
    this.transferredHoverUid = undefined;
    const pointer = this.input.activePointer;
    const hits = this.input.manager.isOver && this.input.enabled ? this.input.hitTestPointer(pointer) : [];
    const top = this.input.sortGameObjects(hits, pointer)[0];
    const view = [...this.cardViews.values()].find(view => view.hitArea === top && this.isHandCardReady(view));
    if (view) {
      view.hitArea.emit('pointerover', pointer);
      this.transferredHoverUid = this.hoveredCardUid;
    } else {
      this.setHoveredCard(undefined, previousUid ? () => this.resumeHandHover(previousUid) : undefined);
    }
  }

  private resumeHandHover(excludedUid: string): void {
    const navigation = KeyboardNavigation.for(this);
    if (this.hoveredCardUid || this.handInputLocked || (this.isAnimating && !this.handSelection) || this.isGameOver || !this.isPlayerTurn
      || (this.isModalOpen() && !this.handSelection) || !this.input.manager.isOver || !this.input.enabled
      || this.game.scene.getScenes(true).slice(-1)[0] !== this
      || this.tooltipHover.coversPointer()
      || (navigation.current && navigation.isKeyboardSelected(navigation.current.object))) return;
    const pointer = this.input.activePointer;
    const candidates = this.input.hitTestPointer(pointer).filter(object => {
      const view = [...this.cardViews.values()].find(view => view.hitArea === object);
      return view && view.card.uid !== excludedUid && this.isHandCardReady(view);
    });
    const hit = this.input.sortGameObjects(candidates, pointer)[0];
    if (!hit) return;
    hit.emit('pointerover', pointer);
    this.transferredHoverUid = this.hoveredCardUid;
  }

  private releaseTransferredHover(): void {
    const uid = this.transferredHoverUid;
    if (!uid) return;
    const view = this.cardViews.get(uid);
    if (!view || this.hoveredCardUid !== uid || KeyboardNavigation.for(this).isKeyboardSelected(view.hitArea)) {
      this.transferredHoverUid = undefined;
      return;
    }
    // Phaser no longer tracks the card while its tip is the pointer target.
    const pointer = this.input.activePointer;
    if (this.input.manager.isOver) {
      if (this.pointerOnHandCardTip(view)) return;
      if (this.input.sortGameObjects(this.input.hitTestPointer(pointer), pointer)[0] === view.hitArea) return;
    }
    this.transferredHoverUid = undefined;
    view.hitArea.emit('pointerout', pointer);
  }

  private pointerOnHandCardTip(view: CardView): boolean {
    return this.statusTooltipOwner === view.container && this.tooltipHover.coversPointer();
  }

  private finishHandHoverExit(view: CardView): void {
    const uid = view.card.uid;
    if (this.hoveredCardUid !== uid || KeyboardNavigation.for(this).isKeyboardSelected(view.hitArea)) return;
    if (this.input.manager.isOver && this.pointerOnHandCardTip(view)) {
      this.transferredHoverUid = uid;
      return;
    }
    this.setHoveredCard(undefined, () => this.resumeHandHover(uid));
  }

  private isHandCardReady(view: CardView): boolean {
    return (
      !this.handInputLocked &&
      view.ready &&
      !this.exitingCardUids.has(view.card.uid) &&
      this.deck.hand.some((card) => card.uid === view.card.uid)
    );
  }

  private canPlayCardNow(definition: CardDefinition, instance?: CardInstance): boolean {
    return this.cardPlayBlockReason(definition, instance) === undefined;
  }

  private cardPlayBlockReason(definition: CardDefinition, instance?: CardInstance, selectedEnemy = this.enemy): CardCategoryRestriction | 'condition' | undefined {
    const restriction = blockingCardRestriction(this.player.statuses, this.player.relicIds, definition.categories);
    if (restriction) return restriction;

    if (targetOccupancyFailure(definition, selectedEnemy, this.enemies)) return 'condition';
    if (definition.connection && !definition.connection.fallbackPart && !connectedTargets(definition, this.enemies).length) return 'condition';
    const rule = definition.availability;
    if (rule && ((rule.reserveRoomRatio !== undefined && this.playerEpReserveValue + this.playerEffectiveMaxEp() * rule.reserveRoomRatio > Math.floor(this.playerEffectiveMaxEp() * 0.9) + 1e-8)
      || (rule.epHoldNotArmed && this.epHold?.armed)
      || (rule.drawPileNotEmpty && this.deck.drawPile.length === 0)
      || (rule.generatedHandCard && !transformCandidates(this.deck.hand.filter(card => !this.exitingCardUids.has(card.uid)), definition.effects.find(e => e.kind === 'transformGeneratedCards')?.cardId).some(card => card !== (instance ?? this.deck.hand.find(item => item.definition === definition))))
      || !evaluateConditions(rule.conditions, this.battleEventContext({ source: 'card', actor: this.player, card: definition, selectedEnemy })))) return 'condition';

    if (!evaluateConditions(definition.conditions, this.battleEventContext({
      source: 'card',
      sourceName: localize(definition.name),
      sourceId: definition.id,
      actor: this.player,
      selectedEnemy,
      card: definition,
    }))) {
      return 'condition';
    }

    if (definition.conditions.length === 0 && definition.playCondition === 'noCardsPlayedThisTurn') {
      return this.cardsPlayedThisTurn === 0 ? undefined : 'condition';
    }

    return undefined;
  }


  private refreshHandCardUsability(view: CardView): void {
    if ((this.handInputLocked && !(this.canEndTurn && this.isAnimating)) || !view.ready || this.exitingCardUids.has(view.card.uid)) {
      view.selectionGlow.set(false);
      view.hitArea.disableInteractive();
      return;
    }

    const blockReason = this.cardPlayBlockReason(view.card.definition, view.card);
    const hasEnoughEnergy = this.player.energy >= view.card.definition.cost;
    const ineligible = this.handSelection && this.handSelectionEligible && !this.handSelectionEligible(view.card);
    const enemyChanged = view.usabilityEnemy !== undefined && view.usabilityEnemy !== this.enemy;
    view.usabilityEnemy = this.enemy;
    setTargetAlpha(view.container, (this.handSelection ? ineligible : blockReason) ? 0.45 : 1, enemyChanged, view);
    if (ineligible) {
      view.selectionGlow.set(false); view.hitArea.disableInteractive(); return;
    }
    if (this.handSelection && this.handSelectionUids.has(view.card.uid)) {
      view.selectionGlow.setSteady(CARD_TACTICS_UI.selectedColor, CARD_TACTICS_UI.selectedAlpha);
    } else if (view.queueBadge?.visible) {
      view.selectionGlow.setSteady(CARD_TACTICS_UI.queuedColor, 1);
    } else {
      view.selectionGlow.set(this.hoveredCardUid === view.card.uid, !blockReason && hasEnoughEnergy, Boolean(blockReason));
    }
    // Phaser repaints the text texture even when setColor receives the same value.
    const costColor = !blockReason && !hasEnoughEnergy ? '#ff4d4d' : '#ffffff';
    if (view.costText.style.color !== costColor) view.costText.setColor(costColor);
    view.hitArea.setInteractive({ useHandCursor: true });
  }

  private refreshHandCardUsabilities(): void {
    // Re-evaluate alongside card appearance, not on every animation frame.
    this.hasPlayableHandCard = this.deck.hand.some(card =>
      !this.exitingCardUids.has(card.uid)
      && this.player.energy >= card.definition.cost && this.canPlayCardNow(card.definition, card));
    this.cardViews.forEach((view) => {
      this.refreshHandCardUsability(view);
    });
  }

  private setHandInputLocked(locked: boolean): void {
    this.handInputLocked = locked;
    if (locked) {
      this.hoverRelease?.remove(false);
      this.hoveredCardUid = undefined;
      this.cardViews.forEach(view => this.tooltipHover.cancelWithin(view.container));
    }

    this.refreshHandCardUsabilities();
  }

  private updateHandDepths(): void {
    this.deck.hand
      .filter((card) => !this.exitingCardUids.has(card.uid))
      .forEach((card, index) => {
        const view = this.cardViews.get(card.uid);
        if (view && this.hoveredCardUid !== card.uid) {
          view.container.setDepth((this.handSelection ? CARD_TACTICS_UI.depth + 1 : 30) + index);
        }
      });
  }

  private applyHoverLayout(duration: number, onRestored?: () => void): void {
    this.refreshHandCardUsabilities();
    const displayedHand = this.deck.hand.filter((card) => !this.exitingCardUids.has(card.uid));
    const hoveredView = this.hoveredCardUid ? this.cardViews.get(this.hoveredCardUid) : undefined;
    if (!this.hoveredCardUid || !hoveredView || !this.isHandCardReady(hoveredView)) {
      this.hoveredCardUid = undefined;
      const views = displayedHand.map(card => this.cardViews.get(card.uid)).filter((view): view is CardView => Boolean(view));
      let remaining = views.length;
      views.forEach((view) => {
        this.moveCardTo(view, view.baseX, view.baseY, duration, 1, undefined, () => {
          remaining -= 1;
          if (remaining === 0) onRestored?.();
        });
      });
      this.updateHandDepths();
      return;
    }

    const hoveredIndex = displayedHand.findIndex((card) => card.uid === this.hoveredCardUid);

    displayedHand.forEach((card, index) => {
      const view = this.cardViews.get(card.uid);
      if (!view) {
        return;
      }
      const uid = card.uid;
      if (uid === this.hoveredCardUid) {
        view.container.setDepth(this.handSelection ? CARD_TACTICS_UI.depth + 100 : 1000);
        this.moveHoveredCard(view, displayedHand.length, duration);
        return;
      }

      const distance = Math.abs(index - hoveredIndex);
      const direction = index < hoveredIndex ? -1 : 1;
      const targetX = view.baseX + direction * (distance === 1 ? 40 : distance === 2 ? 24 : 10);
      view.container.setDepth((this.handSelection ? CARD_TACTICS_UI.depth + 1 : 30) + index);
      this.moveCardTo(view, targetX, view.baseY + 5, duration, 0.98);
    });
  }

  private moveHoveredCard(view: CardView, handCount: number, duration: number, bounce = false): void {
    const pose = cardHoverPose(view.baseX, handCount, USER_SETTINGS.value.cardHoverLevel, CARD_HEIGHT);
    const growing = pose.scale > view.container.scaleX;
    // Start from the current tween position. Rapid wheel inputs replace the target
    // instead of queuing a bounce at every intermediate size.
    this.tweens.killTweensOf(view.container);
    this.tweens.add({ targets: view.container, ...pose, angle: 0, duration,
      ease: bounce && growing ? 'Back.easeOut' : 'Cubic.easeOut',
      easeParams: bounce && growing ? [CARD_HOVER.overshoot] : undefined });
  }

  private animateInspectionExit(card: CardInstance, origin: InspectionPose): Promise<void> {
    const view = this.createCardPreview(cardInstanceDefinition(card), origin.x, origin.y, origin.scale);
    view.setAngle(origin.angle);
    return new Promise<void>(resolve => {
      const finish = () => { view.destroy(); resolve(); };
      // Resolve the actual destination first: overflow and temporary cards can differ from the slot.
      if (this.deck.exhaustedPile.includes(card)) this.animateCardVanish(view, finish, false, origin.scale);
      else this.animateCardToDiscard(view, finish, false);
    });
  }

  private animateCardToDiscard(cardView: Phaser.GameObjects.Container, onComplete: () => void, soundOnRemoval = true): void {
    cardView.setDepth(2100);
    flyCard(this, cardView, {x:SCREEN_WIDTH + 130,y:HAND_Y,scale:0.8,angle:12,alpha:1}, {
      duration:360, arc:38, onStart: soundOnRemoval ? () => playSe('discard') : undefined, onComplete,
    });
  }

  private animateCardVanish(cardView: Phaser.GameObjects.Container, onComplete: () => void, soundOnRemoval = true, baseScale = 1): void {
    if (soundOnRemoval) playSe('vanish');
    this.tweens.killTweensOf(cardView);
    cardView.setDepth(2100);
    cardBurst(this, cardView.x, cardView.y - 20, 0xe5beed);
    this.tweens.add({targets:cardView,y:cardView.y-44,alpha:0,scaleX:baseScale*0.65,scaleY:baseScale*1.12,duration:420,ease:'Cubic.easeIn',onComplete});
  }

  private markCardExiting(cardUid: string): void {
    const view = this.cardViews.get(cardUid);
    if (!view) {
      return;
    }

    this.tooltipHover.cancelWithin(view.container);
    view.ready = false;
    view.hitArea.disableInteractive();
    this.exitingCardUids.add(cardUid);
    view.selectionGlow.set(false);
  }

  private removeExitingCard(cardUid: string): void {
    const view = this.cardViews.get(cardUid);
    if (view) {
      view.container.destroy();
      this.cardViews.delete(cardUid);
    }
    this.exitingCardUids.delete(cardUid);
  }

  private animateCardsAddedFromPlayer(cardUids: Set<string>): Promise<void> {
    const views = Array.from(cardUids)
      .map((uid) => this.cardViews.get(uid))
      .filter((view): view is CardView => Boolean(view));

    if (views.length === 0) {
      return Promise.resolve();
    }

    this.setHandInputLocked(true);
    let completed = 0;
    return new Promise((resolve) => {
      views.forEach((view, index) => {
        const targetX = view.baseX;
        const pose = handPose(targetX, HAND_CENTER_X);
        view.ready = false;
        view.hitArea.disableInteractive();
        view.container.setPosition(PLAYER_EFFECT_X, this.playerEffectY()).setAlpha(0.25).setScale(0.45).setAngle(-8).setDepth(1600 + index);
        cardBurst(this, PLAYER_EFFECT_X, this.playerEffectY(), 0xc9aedf, 1500);
        flyCard(this, view.container, {x:targetX,y:pose.y,scale:1,angle:pose.angle}, {
          duration:480,delay:index*65,arc:70, onStart: () => playSe('draw'),
          onComplete:() => {
            view.ready = true;
            this.updateHandDepths();
            completed += 1;
            if (completed === views.length) {
              this.setHandInputLocked(false);
              this.updateHandDepths();
              resolve();
            }
          },
        });
      });
    });
  }

  private createCardView(card: CardInstance, x: number, y: number): CardView {
    const { container, bg, costText, nameText, selectionGlow, description: effectText } = createCardShell(this, card.definition, this.localizeDisplayText(this.cardDisplayName(card.definition)), this.cardDisplayRule(card.definition)?.artworkId);
    container.setPosition(x,y).setDepth(30);
    const { lines, previewTargets, automaticTargeting } = this.cardEffectDisplay(cardInstanceDefinition(card));
    this.renderCardEffectText(effectText, lines);
    bg.setInteractive({useHandCursor:true});
    const view: CardView = {card,previewTargets,automaticTargeting,container,hitArea:bg,costText,nameText,effectText,selectionGlow,baseX:x,baseY:y,ready:true};
    this.bindCardTermTooltip(view);
    onPrimaryClick(bg, () => { this.handSelection?.(card.uid); });
    bg.on('wheel', (_pointer: Phaser.Input.Pointer, _dx: number, dy: number, _dz: number, event: Phaser.Types.Input.EventData) => {
      if (!dy || this.hoveredCardUid !== card.uid || ((this.isModalOpen() || this.isAnimating) && !this.handSelection)
        || this.isGameOver || !this.isPlayerTurn || !this.isHandCardReady(view)) return;
      event.stopPropagation();
      const level = nextCardHoverLevel(USER_SETTINGS.value.cardHoverLevel, dy);
      if (level === USER_SETTINGS.value.cardHoverLevel) return;
      USER_SETTINGS.update({ cardHoverLevel: level });
      const count = this.deck.hand.filter(card => !this.exitingCardUids.has(card.uid)).length;
      this.moveHoveredCard(view, count, CARD_HOVER.resizeDuration, true);
    });
    KeyboardNavigation.for(this).register(bg, { group: 'hand', hideOutline: true, enabled: () => this.handSelection
      ? this.isHandCardReady(view) && (!this.handSelectionEligible || this.handSelectionEligible(card))
      : this.canRequestCard(view) });
    bg.on('pointerover', () => {
      if (this.isGameOver || (this.isModalOpen() && !this.handSelection) || !this.isHandCardReady(view)) return;
      this.setHoveredCard(card.uid);
      // Preserve the original lower hover area while the card lifts away from it.
      if (bg.input) (bg.input.hitArea as Phaser.Geom.Rectangle).height = CARD_HEIGHT + 42;
    });
    bg.on('pointerout', () => {
      if (!this.isHandCardReady(view) || KeyboardNavigation.for(this).isKeyboardSelected(bg)) return;
      if (bg.input) (bg.input.hitArea as Phaser.Geom.Rectangle).height = CARD_HEIGHT;
      this.tooltipHover.cancelWithin(view.container, true);
      if (this.hoveredCardUid === card.uid) {
        this.hoverRelease?.remove(false);
        this.hoverRelease = this.time.delayedCall(65, () => this.finishHandHoverExit(view));
      }
    });
    this.cardInspection!.bind(bg,
      () => this.canRequestCard(view),
      () => this.requestCard(view),
      () => {
        const { container: preview, description: text } = createCardShell(this, card.definition, this.localizeDisplayText(this.cardDisplayName(card.definition)), this.cardDisplayRule(card.definition)?.artworkId);
        this.renderCardEffectText(text, this.cardEffectDisplay(cardInstanceDefinition(card)).lines);
        this.bindInspectedCardTermTooltip(preview, text);
        return preview;
      }, () => !this.isAnimating && !this.handInputLocked);
    return view;
  }



  private cardColor(definition: CardDefinition): number {
    return cardCategoryColor(definition.categories[0]);
  }

  private cardDisplayName(definition: CardDefinition, selectedEnemy = this.enemy): LocalizedText {
    return this.cardDisplayRule(definition, selectedEnemy)?.name ?? definition.name;
  }

  private cardDisplayRule(definition: CardDefinition, selectedEnemy = this.enemy) {
    if (!definition.displayNameRules) return;
    const context = this.battleEventContext({
      source: 'card',
      actor: this.player,
      selectedEnemy,
      card: definition,
      flavorValues: { holdingEp: !!this.epHold?.armed || heldEpTotal(this.epHold) > 0 },
    });
    return definition.displayNameRules.find(rule => evaluateConditions(rule.conditions, context));
  }

  private cardEffectDisplay(definition: CardDefinition): { lines: CardEffectLine[]; previewTargets: ReadonlySet<Enemy>; automaticTargeting: boolean } {
    // Share the resolved hand preview with the reticle pulse; never re-evaluate effects per frame.
    const previewTargets = new Set<Enemy>();
    const connectedCount = definition.connection ? connectedTargets(definition, this.enemies).length : 0;
    const selectedEnemy = this.cardPrimaryTargetEnemy(definition, this.enemy);
    const context = this.battleEventContext({ source: 'card', actor: this.player, card: definition, selectedEnemy, triggerEnemy: selectedEnemy, status: definition.purgeStatus });
    // A linked remedy may act through a status trigger rather than an enemy-targeted effect.
    const linked = this.enemyLinkedCards?.get(definition) ?? (definition.purgeTargetName ? selectedEnemy : undefined);
    if (linked && !linked.isDefeated) previewTargets.add(linked);
    let automaticTargeting = !!linked || connectedCount > 0;
    const lines = cardDescriptionLines(definition, SETTINGS_STATE.language, {
      connectedCount: definition.connection?.fallbackPart ? connectedCount : undefined,
      preview: effect => {
        const targets = this.effectTargets(effect, context);
        if (effect.target === 'allEnemies' && targets.length) automaticTargeting = true;
        const baseAmounts: number[] = [], amounts: number[] = [];
        const traces: DamageTrace[] | undefined = effect.kind === 'epDamage' ? [] : undefined;
        for (const target of targets) {
          // clearConnections visits every enemy, but only matching statuses are affected.
          if (target instanceof Enemy && (effect.kind !== 'clearConnections' || effect.connectionParts?.some(part =>
            target.hasStatus(`Insert${part}`) || target.hasStatus(`Intruded${part}`)))) {
            previewTargets.add(target);
          }
          const rawValues = effect.kind === 'blockToHpDamage' ? [Math.min(this.player.block, Math.ceil(this.player.block * effect.amount))] : effect.randomAmount ? [Math.ceil(effect.randomAmount.min), Math.ceil(effect.randomAmount.max)] : [this.effectAmount(effect, target)];
          const trace: DamageTrace | undefined = traces ? { multiplier: 1, factors: [] } : undefined;
          if (trace && target === this.player) trace.parts = this.resolvePlayerEpDamageParts(effect, context);
          for (const [index, raw] of rawValues.entries()) {
            const record = index === rawValues.length - 1 ? trace : undefined;
            if (trace) traces!.push(trace);
            baseAmounts.push(raw);
            let amount = raw;
            if (effect.kind === 'epDamage' && target instanceof Enemy) amount = this.modifiedEnemyEpDamage(raw, target, true, record);
            else if (trace?.parts) {
              const override = receivedEpDamage(this.player, raw);
              if (override.cause) trace.fixedBy = override.cause;
              amount = override.cause ? override.amount : this.modifiedPlayerEpDamageForCard(definition, raw, trace.parts, effect, context, record);
            } else if (effect.kind === 'epHeal') amount = Math.min(target.ep, raw);
            amounts.push(amount);
          }
        }
        if (!amounts.length) { amounts.push(effect.amount); baseAmounts.push(effect.amount); }
        return { amounts, baseAmounts, traces, targetCount: targets.length, times: this.cardPreviewEffectTimes(definition, effect), chance: this.effectChance(effect, context) };
      },
    });
    return { lines, previewTargets, automaticTargeting };
  }

  private cardPreviewEffectAmount(definition: CardDefinition, effect: EffectDefinition): number {
    const target = effect.target === 'player' || effect.target === 'self' ? this.player : this.cardPrimaryTargetEnemy(definition, this.enemy);
    return target ? this.effectAmount(effect, target) : effect.amount;
  }

  private cardPreviewEffectTimes(definition: CardDefinition, effect: EffectDefinition): number {
    const baseTimes = Math.max(1, effect.times ?? 1);
    if (
      definition.connection
      && effect.kind === 'epDamage'
      && effect.target === 'player'
    ) {
      return baseTimes * Math.max(1, connectedTargets(definition, this.enemies).length);
    }

    return baseTimes;
  }

  private renderCardEffectText(container: Phaser.GameObjects.Container, lines: CardEffectLine[]): void {
    renderCardText(this, container, lines.map((line) => line.map((segment) => ({
      ...segment, text: this.localizeDisplayText(segment.text),
    }))), this.logColor('status'));
  }

  private updateCardEffectTexts(): void {
    this.cardViews.forEach((view) => {
      const display = this.cardDisplayRule(view.card.definition);
      view.container.getData('refreshArtwork')?.(display?.artworkId);
      const name = this.localizeDisplayText(display?.name ?? view.card.definition.name);
      if (name !== view.nameText.text) {
        view.nameText.setText(name);
        fitCardName(view.nameText);
      }
      view.container.getData('refreshCardLabels')?.();
      const renderedEffect = this.cardEffectDisplay(cardInstanceDefinition(view.card));
      view.previewTargets = renderedEffect.previewTargets;
      view.automaticTargeting = renderedEffect.automaticTargeting;
      this.renderCardEffectText(view.effectText, renderedEffect.lines);
    });
  }

  private cardTargetOccupancyMessage(definition: CardDefinition, selectedEnemy = this.enemy): LocalizedText | undefined {
    const failure = targetOccupancyFailure(definition, selectedEnemy, this.enemies);
    if (!failure) return undefined;
    if (failure.kind === 'full') {
      const parts = failure.parts.map(part => `{default${part}}`);
      return this.interpolateFlavorText(l(
        `${parts.join(' and ')} ${parts.length === 1 ? 'is' : 'are'} ${parts.length === 2 ? 'both ' : ''}occupied; insertion is not possible.`,
        `${parts.join('と')}が${parts.length === 2 ? '両方' : 'すべて'}埋まっていて挿入できない。`,
      ));
    }
    if (failure.kind === 'targetInsertedElsewhere') {
      return this.interpolateFlavorText(l(
        `{enemy} is already inserted into {default${failure.part}}.`,
        `すでに{default${failure.part}}に挿入されている。`,
      ), { selectedEnemy: failure.enemy, triggerEnemy: failure.enemy });
    }
    return this.interpolateFlavorText(l(
      `{default${failure.part}} is occupied by {enemy} (${failure.occupancy === 'insert' ? 'inserted' : 'intruded'}).`,
      `{default${failure.part}}は{enemy}に${failure.occupancy === 'insert' ? '挿入' : '侵入'}されている。`,
    ), { selectedEnemy: failure.enemy, triggerEnemy: failure.enemy });
  }

  private highlightCardRejection(definition: CardDefinition, selectedEnemy: Enemy): void {
    const causes = cardRejectionSources(definition, this.battleEventContext({
      source: 'card', actor: this.player, card: definition, selectedEnemy,
    }));
    if (causes.energy) flashRejectedSource(this, this.energyPanel);
    for (const [owner, statuses] of causes.statuses) {
      const enemy = owner instanceof Enemy;
      const row = enemy ? this.enemyViewFor(owner)?.statusIcons : this.playerStatusIcons;
      if (!row) continue;
      for (const status of statuses) {
        const icon = this.statusIconViews.get(row)?.get(status);
        if (!icon) continue;
        flashRejectedSource(this, icon, enemy ? ICON_HUD_LAYOUT.enemyStatusSize : PLAYER_STATUS_HUD_LAYOUT.iconSize);
        void this.pulseIconContainer(icon);
      }
    }
    for (const id of causes.relics) {
      const icon = this.relicIconViews.get(id);
      if (icon) flashRejectedSource(this, icon, RELIC_HUD_LAYOUT.iconSize);
    }
  }

  private rejectCardPlay(container: Phaser.GameObjects.Container, reason: 'energy' | CardCategoryRestriction | 'condition', definition?: CardDefinition, selectedEnemy = this.enemy): void {
    playSe('deny');
    if (definition) this.highlightCardRejection(definition, selectedEnemy);
    const event = reason === 'energy'
      ? FLAVOR_EVENTS.Card.RejectEnergy
      : typeof reason === 'object' && reason.rejectEvent ? reason.rejectEvent : FLAVOR_EVENTS.Card.RejectCondition;
    const occupancyMessage = reason === 'condition' && definition ? this.cardTargetOccupancyMessage(definition, selectedEnemy) : undefined;
    if (typeof reason === 'object' && !reason.rejectEvent) this.addBattleLog('system', restrictionText(reason));
    else if (occupancyMessage) this.addBattleLog('system', occupancyMessage);
    else if (reason === 'condition' && definition?.availability) this.addBattleLog('system', definition.availability.message);
    else this.addGlobalFlavorEvent(event, { source: 'card', actor: this.player });
    this.tweens.add({
      targets: container,
      x: container.x + 8,
      duration: 45,
      yoyo: true,
      repeat: 3,
    });
  }

  private canRequestBattleAction(): boolean {
    return this.canEndTurn && this.isPlayerTurn && !this.isGameOver && !this.conversation && !this.isModalOpen();
  }

  private canRequestCard(view: CardView): boolean {
    return this.canRequestBattleAction() && (!this.endTurnQueued || this.queuedCards.some(entry => entry.uid === view.card.uid)) && view.ready
      && !this.exitingCardUids.has(view.card.uid) && this.deck.hand.includes(view.card);
  }

  private requestCard(view: CardView): void {
    if (!this.canRequestCard(view)) return;
    const index = this.queuedCards.findIndex(entry => entry.uid === view.card.uid);
    if (index >= 0) {
      playSe('unqueueCard');
      this.queuedCards.splice(index, 1);
      this.refreshQueuedCardBadges();
      this.refreshSaveMenuAvailability();
      return;
    }
    if ((!this.enemy || this.enemy.isDefeated) && !this.selectNextAliveEnemy()) return;
    const { card } = view;
    if (!this.isAnimating && !this.handInputLocked && !this.queuedCards.length) {
      this.playCard(card, view.container, view.hitArea);
      return;
    }
    const reason = this.cardPlayBlockReason(card.definition, card)
      ?? (this.player.energy < card.definition.cost ? 'energy' : undefined);
    if (reason) {
      this.rejectCardPlay(view.container, reason, card.definition);
      return;
    }
    const needsTarget = card.definition.connection || card.definition.purgeStatus
      || card.definition.effects.some(effect => effect.target === 'selectedEnemy' || effect.target === 'triggerEnemy');
    const target = needsTarget
      ? this.cardPrimaryTargetEnemy(card.definition, this.enemy) : undefined;
    this.queuedCards.push({ uid: card.uid, definition: card.definition, selected: this.enemy, target });
    playSe('queueCard');
    this.refreshQueuedCardBadges();
    this.refreshSaveMenuAvailability();
  }

  private refreshQueuedCardBadges(): void {
    for (const view of this.cardViews.values()) {
      const index = this.queuedCards.findIndex(entry => entry.uid === view.card.uid);
      if (index < 0) {
        if (view.queueBadge?.visible) {
          view.queueBadge.setVisible(false);
          this.refreshHandCardUsability(view);
        }
        continue;
      }
      if (!view.queueBadge) {
        view.queueBadge = this.add.text(-CARD_WIDTH / 2 + 5, -CARD_HEIGHT / 2, '', {
          fontFamily: GAME_FONT, fontSize: '20px', fontStyle: 'bold',
          color: Phaser.Display.Color.IntegerToColor(CARD_TACTICS_UI.queuedColor).rgba,
          backgroundColor: '#213124', padding: { x: 5, y: 1 },
        }).setOrigin(0, 1);
        view.container.add(view.queueBadge);
      }
      view.queueBadge.setText(String(index + 1)).setVisible(true);
      this.refreshHandCardUsability(view);
    }
  }

  private requestEndTurn(): void {
    if (!this.canRequestBattleAction()) return;
    this.endTurnQueued = !this.endTurnQueued;
    playSe(this.endTurnQueued ? 'endTurn' : 'back');
    this.setEndTurnEnabled(this.canEndTurn);
    this.refreshSaveMenuAvailability();
    if (this.endTurnQueued) this.processRequestedActions();
  }

  update(_time: number, delta: number): void {
    this.turnOverlay?.update(delta);
    if (this.autoReactions) {
      if (this.player.hp<=0 || this.player.hasStatus('Fainted')) this.autoReactions.fade();
      this.autoReactions.update(delta, this.rewinding || !!this.conversation);
    }
    if (this.reactions) {
      const enabled = this.isPlayerTurn && !this.player.isDefeated && !this.isGameOver && !this.conversation && !this.rewinding && !this.autoReactions?.hideHover
        && !this.isModalOpen() && !this.logHistoryMode && !this.handSelection
        && (this.portraitTouchBusy || (!this.isAnimating && !this.handInputLocked));
      const card = this.hoveredCardUid ? this.cardViews.get(this.hoveredCardUid)?.card : undefined;
      this.reactions.update(delta, enabled, card, this.enemy, this.portraitHovered,
        !this.statusTooltip?.visible && !this.portraitTouchBusy && !this.player.hasStatus('Fainted'),
        this.input.activePointer.upTime, !this.rewinding && !this.conversation);
    }
    if (!this.endTurnQueued && !this.queuedCards.length) return;
    this.processRequestedActions();
  }

  private processRequestedActions(): void {
    if (!this.isGameOver && this.isPlayerTurn && this.canEndTurn) {
      if (this.isAnimating || this.handInputLocked || this.conversation || this.isModalOpen()) return;
      const next = this.queuedCards.shift();
      if (!next) {
        this.endTurnQueued = false;
        void this.endTurn();
        return;
      }
      this.refreshQueuedCardBadges();
      const view = this.cardViews.get(next.uid);
      if (view?.card.definition === next.definition && this.isHandCardReady(view)
        && (!next.target || (!next.target.isDefeated && this.enemies.includes(next.target)
          && this.cardPrimaryTargetEnemy(next.definition, next.selected) === next.target))
        && this.playCard(view.card, view.container, view.hitArea, next.selected)) return;
    }
    this.queuedCards.length = 0;
    this.endTurnQueued = false;
    this.refreshQueuedCardBadges();
    this.setEndTurnEnabled(this.canEndTurn);
    this.refreshSaveMenuAvailability();
  }

  private playCard(
    card: CardInstance,
    container: Phaser.GameObjects.Container,
    hitArea: Phaser.GameObjects.Rectangle,
    selectedEnemy = this.enemy,
  ): boolean {
    if (this.isModalOpen() || this.isAnimating || this.isGameOver) return false;

    const view = this.cardViews.get(card.uid);
    if (!view || !this.isHandCardReady(view)) {
      return false;
    }

    const blockReason = this.cardPlayBlockReason(card.definition, card, selectedEnemy);
    if (blockReason) {
      this.rejectCardPlay(container, blockReason, card.definition, selectedEnemy);
      return false;
    }

    if (this.player.energy < card.definition.cost) {
      this.rejectCardPlay(container, 'energy', card.definition, selectedEnemy);
      return false;
    }

    this.isAnimating = true;
    this.deferCardPreviewUpdates = true;
    this.hoveredCardUid = undefined;
    this.markCardExiting(card.uid);
    const playedCard = this.deck.removeFromHand(card.uid);
    if (!playedCard) {
      this.exitingCardUids.delete(card.uid);
      view.ready = true;
      view.hitArea.setInteractive({ useHandCursor: true });
      this.deferCardPreviewUpdates = false;
      this.isAnimating = false;
      this.updateHud();
      return false;
    }
    playSe('use');
    // Track every successful use, including cards with no registered portrait.
    this.lastPortraitCardId = card.definition.id;
    this.lastPlayedCardId = card.definition.id;
    this.portraitMotion?.cardPlayed(card.definition.id);
    this.portraitSelection?.recordCardUse(this.playerPortraitContext());
    this.prefetchPlayerPortraitEffects(this.cardEffectsInExecutionOrder(card.definition), true);
    this.refreshPlayerPortrait();
    void this.renderHand();
    this.player.energy -= card.definition.cost;
    if (card.definition.cost > 0 && this.voiceTurn) this.voiceTurn.lastEnergyAftershocks = false;
    this.cardsPlayedThisTurn += 1;
    this.updateHud();
    hitArea.disableInteractive();
    container.setDepth(2000);

    const targetsEnemy = this.targetsEnemy(card.definition);
    const targetEnemy = targetsEnemy ? this.cardPrimaryTargetEnemy(card.definition, selectedEnemy) : selectedEnemy;
    // Keep the card below the battle log and clear of the enemy during long effects.
    const rest = { x: 640, y: 610, scale: 0.86, angle: 0 };
    const resolveEffect = () => {
      void this.applyCardEffect(card, targetEnemy).then(() => {
        if (this.isGameOver) {
          this.deferCardPreviewUpdates = false;
          this.updateHud();
          return;
        }

        if (card.definition.vanish || card.definition.temporary) {
          this.deck.addToExhausted(playedCard);
          this.animateCardVanish(container, () => {
            this.removeExitingCard(card.uid);
            this.deferCardPreviewUpdates = false;
            this.isAnimating = false;
            this.updateHud();
            this.addPlayerActionReadySpacing();
          });
          return;
        }

        this.deck.addToDiscard(playedCard);
        const discardDelay = targetsEnemy ? 0 : 180;
        this.time.delayedCall(discardDelay, () => this.animateCardToDiscard(container, () => {
          this.removeExitingCard(card.uid);
          this.deferCardPreviewUpdates = false;
          this.isAnimating = false;
          this.updateHud();
          this.addPlayerActionReadySpacing();
        }));
      });
    };
    if (targetsEnemy && targetEnemy) {
      flyCard(this, container, {
        x:this.enemyEffectX(targetEnemy),y:this.enemyEffectY(targetEnemy)+48,scale:0.7,angle:7,
      }, {
        duration:250,arc:45,onComplete:() => {
          cardBurst(this, container.x, container.y, this.cardColor(card.definition), 1990);
          flyCard(this, container, rest, {duration:180,arc:0,onComplete:resolveEffect});
        },
      });
    } else {
      flyCard(this, container, rest, {duration:240,arc:15,onComplete:() => {
        cardBurst(this, container.x, container.y, this.cardColor(card.definition), 1990);
        resolveEffect();
      }});
    }
    return true;
  }

  private targetsEnemy(definition: CardDefinition): boolean {
    return definition.connection !== undefined || definition.effects.some((effect) => this.isEnemyTargetEffect(effect) && (
      effect.kind === 'hpDamage'
      || effect.kind === 'epDamage'
      || effect.kind === 'status'
      || effect.kind === 'hpDrain'
      || effect.kind === 'blockToHpDamage'
    ));
  }

  private isEnemyTargetEffect(effect: EffectDefinition): boolean {
    return effect.target === 'selectedEnemy' || effect.target === 'triggerEnemy' || effect.target === 'allEnemies';
  }

  private async applyCardEffect(card: CardInstance, targetEnemy?: Enemy): Promise<void> {
    const definition = card.definition;
    const orgasmsBeforeCard = this.player.orgasmsThisBattle;
    const enemyOrgasmsBeforeCard = this.enemyOrgasmsThisBattle;
    const enemy = this.counterCardTargetEnemy(definition) ?? targetEnemy ?? this.enemy;
    const cardContext = this.battleEventContext({
      source: 'card',
      sourceName: localize(this.cardDisplayName(definition, enemy)),
      sourceId: definition.id,
      actor: this.player,
      selectedEnemy: enemy,
      triggerEnemy: definition.purgeTargetName ? enemy : undefined,
      card: definition,
      cardInstance: card,
      cardOrgasmStart: orgasmsBeforeCard,
      status: definition.purgeStatus,
      purgeWillCauseOrgasm: definition.purgeStatus ? this.cardWillCausePlayerOrgasm(definition) : undefined,
      flavorValues: {
        cardDisplayName: this.cardDisplayName(definition, enemy),
        holdingEp: !!this.epHold?.armed || heldEpTotal(this.epHold) > 0,
      },
    });
    const result: EffectExecutionResult = {
      messages: [],
      causedPlayerOrgasm: false,
      damagedEnemies: new Map(),
    };
    this.cardEpTotals = { player: 0, enemy: 0 };
    // Start with the pre-card mouth state, before a reaction can establish a new connection.
    this.voiceConnectionAdded = false;
    this.voice?.beginAction();
    this.voiceCardId = definition.id;
    const finishCardVoice = this.voice?.play('card', {['card:' + definition.id]:1});
    const player = this.player;
    const previousParts = player.activeCardSelfEpParts;
    try {
      await this.runEnemyReactionsForCardSelfEpDamageTiming(definition, cardContext, result, 'beforePlayerSelfEpDamage');
      // A pre-effect reaction can connect at A when V is occupied. Freeze the actual connection afterwards.
      if (definition.connection) cardContext.cardSelfEpDamagePlan = {
        repeats: Math.max(1, connectedTargets(definition, this.enemies).length),
        parts: connectedParts(definition, this.enemies),
      };
      const playerSelfEpDamage = this.cardPlayerEpDamagePreview(definition, cardContext);
      cardContext.flavorValues = {
        ...cardContext.flavorValues,
        playerOrgasmsThisTurn: this.playerOrgasmsThisCycle,
        playerSelfEpDamage,
        enemyWillOrgasm: this.cardWillCauseEnemyOrgasm(definition, enemy, cardContext),
        playerWillOrgasm: !this.epHold?.armed && playerSelfEpDamage > 0 && playerSelfEpDamage >= Math.max(0, this.playerEffectiveMaxEp() - this.player.ep),
      };
      this.addFlavorEvent(definition.flavors, FLAVOR_EVENTS.Card.Play, cardContext);
      const effects = this.cardEffectsInExecutionOrder(definition);
      function selfEpEffects(list: EffectDefinition[]): EffectDefinition[] {
        return list.flatMap(effect => {
          if (effect.kind === 'repeatSequence') return selfEpEffects(effect.sequence ?? []);
          const hasSelfDamage = effect.kind === 'epDamage' && effect.target === 'player' && (effect.randomAmount?.max ?? effect.amount) > 0;
          return hasSelfDamage ? [effect] : [];
        });
      }
      const selfHits = selfEpEffects(effects);
      player.activeCardSelfEpParts = [...new Set(selfHits.flatMap(effect => this.resolvePlayerEpDamageParts(effect, cardContext)))];
      this.voiceTurn.lastOralCard = player.activeCardSelfEpParts.includes('M');
      this.voice?.refreshBase();
      if (this.portraitSelection?.usesPlayerStates) this.refreshPlayerPortrait();
      this.isResolvingCardEffects = true;
      try {
        if (selfHits.length && enemy.reactionRules.some(rule => rule.timing === 'afterCardPlay')) {
          await this.runEnemyReactionsForCardSelfEpDamageTiming(definition, cardContext, result, 'afterCardPlay', selfHits);
        }
        this.mergeEffectExecutionResult(result, await this.executeEffects(effects, cardContext));
      } finally {
        this.isResolvingCardEffects = false;
      }

      if (definition.purgeStatus) {
        await this.applyPurgeEffect(definition, result.causedPlayerOrgasm, result.messages);
      }

      const totals = this.cardEpTotals;
      this.cardEpTotals = undefined;
      if (this.isPlayerTurn && totals && totals.player > 0 && totals.enemy === 0) this.queueComboEvent({ kind: 'selfOnlyEp' });
      await this.flushComboActions(result);
      if (!this.player.isDefeated && this.enemies.some(enemy => !enemy.isDefeated)) {
        const copies: CardInstance[] = [];
        for (const id of this.player.relicIds) {
          const relic = RELIC_DEFINITIONS[id];
          if (!relic || !canCopyCard(card, relic)) continue;
          const copy = this.deck.copyToHand(card, id, MAX_HAND_SIZE);
          if (copy) {
            const linked = this.enemyLinkedCards.get(card.definition);
            if (linked) this.enemyLinkedCards.set(copy.definition, linked);
            copies.push(copy); this.pulseRelicIcons([id]);
          }
        }
        if (copies.length) await this.renderHand(new Set(copies.map(copy => copy.uid)), true, 'body');
      }
    } finally {
      player.activeCardSelfEpParts = previousParts;
      if (this.portraitSelection?.usesPlayerStates) this.refreshPlayerPortrait();
      finishCardVoice?.();
      this.voiceCardId = undefined;
      this.voice?.endAction();
      this.voiceConnectionAdded = false;
      this.voice?.refreshBase();
    }
    this.addFlavorEvent(definition.flavors, FLAVOR_EVENTS.Card.Resolved, {
      ...cardContext,
      causedOrgasm: this.player.orgasmsThisBattle > orgasmsBeforeCard,
      flavorValues: {
        ...cardContext.flavorValues,
        playerCummed: this.player.orgasmsThisBattle > orgasmsBeforeCard,
        enemyCummed: this.enemyOrgasmsThisBattle > enemyOrgasmsBeforeCard,
      },
    });
    this.updateHud();

    if (this.player.isDefeated) {
      this.defeatPlayer();
      return;
    }

    await this.presentDefeatedEnemies();
  }

  private counterCardTargetEnemy(definition: CardDefinition): Enemy | undefined {
    const linkedEnemy = this.enemyLinkedCards.get(definition);
    if (linkedEnemy) return linkedEnemy;
    if (!definition.purgeTargetName) {
      return undefined;
    }

    return this.enemyViews.find((view) => view.displayName === definition.purgeTargetName)?.enemy;
  }

  private cardPrimaryTargetEnemy(definition: CardDefinition, fallback?: Enemy): Enemy | undefined {
    if (definition.targetOccupancy) return fallback;
    if (definition.connection) {
      return connectedTargets(definition, this.enemies)[0] ?? fallback;
    }

    return this.counterCardTargetEnemy(definition) ?? fallback;
  }

  private async runEnemyReactionsForCardSelfEpDamageTiming(
    definition: CardDefinition,
    context: BattleEventContext,
    result: EffectExecutionResult,
    timing: EnemyReactionRule['timing'],
    effects = this.cardEffectsInExecutionOrder(definition),
  ): Promise<void> {
    for (const effect of effects) {
      if (effect.kind !== 'epDamage' || effect.target !== 'player') {
        continue;
      }

      const rawAmount = timing === 'afterCardPlay' && effect.randomAmount
        ? effect.randomAmount.max : this.effectAmountForContext(effect, this.player, context);
      const epDamageParts = this.resolvePlayerEpDamageParts(effect, context);
      await this.runEnemyReactionsForPlayerSelfEpDamage(effect, rawAmount, epDamageParts, context, result, timing);
    }
  }

  private cardWillCauseEnemyOrgasm(definition: CardDefinition, enemy: Enemy, context: BattleEventContext): boolean {
    if (enemy.isDefeated || enemy.maxEp <= 0) return false;
    let total = 0;
    for (const effect of this.cardEffectsInExecutionOrder(definition)) {
      if (effect.kind !== 'epDamage' || !this.effectTargets(effect, context).includes(enemy)) continue;
      if (effect.onlyDuringPlayerTurn && !this.isPlayerTurn) continue;
      const targetContext = this.battleEventContext({ ...context, target: enemy, selectedEnemy: enemy, triggerEnemy: enemy });
      for (let repeat = 0; repeat < this.effectRepeatCount(effect, targetContext); repeat += 1) {
        const repeatContext = this.effectRepeatContext(effect, targetContext, repeat);
        // Only promise an orgasm for guaranteed damage; never roll RNG just to select dialogue.
        if (this.effectChance(effect, repeatContext) < 1) continue;
        const raw = effect.randomAmount ? Math.ceil(effect.randomAmount.min) : this.effectAmount(effect, enemy);
        total += Math.max(0, this.modifiedEnemyEpDamage(raw, enemy));
      }
    }
    return total > 0 && enemy.ep + total >= enemy.maxEp;
  }

  private cardWillCausePlayerOrgasm(definition: CardDefinition, cardContext?: BattleEventContext): boolean {
    const totalEpDamage = this.cardPlayerEpDamagePreview(definition, cardContext);
    return totalEpDamage > 0 && totalEpDamage >= Math.max(0, this.playerEffectiveMaxEp() - this.player.ep);
  }

  private cardPlayerEpDamagePreview(definition: CardDefinition, cardContext?: BattleEventContext): number {
    let totalEpDamage = 0;
    const context = cardContext ?? this.battleEventContext({
      source: 'card',
      sourceName: localize(definition.name),
      sourceId: definition.id,
      actor: this.player,
      card: definition,
      status: definition.purgeStatus,
    });

    for (const effect of this.cardEffectsInExecutionOrder(definition)) {
      if (effect.kind !== 'epDamage' || !this.effectTargets(effect, context).includes(this.player)) {
        continue;
      }
      if (effect.onlyDuringPlayerTurn && !this.isPlayerTurn) continue;

      const rawAmount = effect.randomAmount ? Math.ceil(effect.randomAmount.min) : this.cardPreviewEffectAmount(definition, effect);
      const repeatCount = this.effectRepeatCount(effect, context);
      for (let repeat = 0; repeat < repeatCount; repeat += 1) {
        const repeatContext = this.effectRepeatContext(effect, context, repeat);
        const parts = this.resolvePlayerEpDamageParts(effect, repeatContext);
        if (this.effectChance(effect, repeatContext) < 1) continue;
        const override = receivedEpDamage(this.player, rawAmount);
        totalEpDamage += override.cause ? override.amount : this.modifiedPlayerEpDamageForCard(definition, rawAmount, parts, effect, repeatContext);
      }
    }

    return totalEpDamage;
  }

  private cardEffectsInExecutionOrder(definition: CardDefinition): EffectDefinition[] {
    return this.effectsByPriority(definition.effects, (effect) => {
      if (effect.unlessPlayerOrgasm) return 6;
      if (effect.kind === 'removeGeneratedCards') return -1;
      if (effect.kind === 'epHold') return 2;
      if (effect.kind === 'clearConnections') return 5;
      if (effect.kind === 'setEp' || effect.kind === 'setEpRatio') {
        return 0;
      }

      if (effect.kind === 'status') {
        return 1;
      }

      if (this.isEnemyTargetEffect(effect)) {
        return 2;
      }

      if ((effect.kind === 'hpDamage' || effect.kind === 'epDamage') && effect.target === 'player') {
        return 3;
      }

      return 4;
    });
  }

  private enemyIntentEffectsInExecutionOrder(effects: EffectDefinition[]): EffectDefinition[] {
    return this.effectsByPriority(effects, (effect) => {
      if ((effect.kind === 'hpDamage' || effect.kind === 'epDamage') && effect.target === 'player') {
        return 0;
      }

      // Resolve the intent's lasting effects before a self-sacrifice defeats its actor.
      // Counters may still interrupt the action between effects in executeEffects().
      if ((effect.kind === 'hpDamage' || effect.kind === 'epDamage') && effect.target === 'self') return 2;
      return 1;
    });
  }

  private effectsByPriority(
    effects: EffectDefinition[],
    priorityFor: (effect: EffectDefinition) => number,
  ): EffectDefinition[] {
    return effects
      .map((effect, index) => ({ effect, index, priority: priorityFor(effect) }))
      .sort((a, b) => a.priority - b.priority || a.index - b.index)
      .map((entry) => entry.effect);
  }

  private async applyPurgeEffect(definition: CardDefinition, selfEpCummed: boolean, messages: string[]): Promise<void> {
    const timing = definition.statusUseTiming;
    if (!timing || !definition.purgeTargetName || !definition.purgeStatus || !this.statusHasTiming(definition.purgeStatus, timing)) {
      return;
    }

    const targetView = this.enemyViews.find((view) => view.displayName === definition.purgeTargetName);
    if (!targetView || !targetView.enemy.hasStatus(definition.purgeStatus)) {
      messages.push(`${localize(definition.name)}: no target`);
      return;
    }

    if (selfEpCummed) {
      const statusMessages = await this.runStatusTriggersForTiming(timing, {
        triggerEnemy: targetView.enemy,
        statusOwner: targetView.enemy,
        status: definition.purgeStatus,
        purgeCausedOrgasm: true,
      });
      messages.push(...statusMessages);
      this.showMissEffect(this.enemyEffectX(targetView.enemy), this.enemyEffectY(targetView.enemy));
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Card.PurgeFailed, {
        source: 'card',
        sourceName: localize(definition.name),
        actor: this.player,
        selectedEnemy: targetView.enemy,
        triggerEnemy: targetView.enemy,
        card: definition,
        flavorValues: { card: definition.name },
      });
      messages.push(`${localize(definition.name)}: failed`);
      return;
    }

    const statusMessages = await this.runStatusTriggersForTiming(timing, {
      triggerEnemy: targetView.enemy,
      statusOwner: targetView.enemy,
      status: definition.purgeStatus,
      purgeCausedOrgasm: false,
    });
    messages.push(...statusMessages);
  }

  private async resolveEnemyOrgasm(enemy = this.enemy, context?: BattleEventContext): Promise<void> {
    const view = this.enemyViewFor(enemy);
    if (!view) {
      return;
    }

    this.enemyOrgasmsThisBattle += 1;
    const oralCard = context?.source === 'card' && this.player.activeCardSelfEpParts?.includes('M');
    view.bars.ribbon.startEnemyRelease(enemy.hasStatus('InsertM') || oralCard);
    await this.flashOrgasm(view.area, view.body, 0x8a414d);

    this.addEnemyOrgasmLog(enemy, context);
    await this.runEnemyOrgasmHooks({ triggerEnemy: enemy });
    await this.resolveMaleEnemyOrgasmAftershocks(enemy);
    this.enemyOrgasmBarOverride = true;
    enemy.resetEpAfterOrgasm();
    this.updateHud();
    this.setEpFillImmediate(view.bars, enemy.ep, enemy.maxEp);
    this.enemyOrgasmBarOverride = false;
  }

  private addEnemyOrgasmLog(enemy: Enemy, context?: BattleEventContext): void {
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.EnemyOrgasm, {
      source: 'system',
      actor: this.player,
      target: enemy,
      selectedEnemy: enemy,
      triggerEnemy: enemy,
    });
    if (context?.source === 'card' && context.actor === this.player && context.card) {
      this.addFlavorEvent(context.card.flavors, FLAVOR_EVENTS.Battle.EnemyOrgasm, {
        ...context, target: enemy, selectedEnemy: enemy, triggerEnemy: enemy,
      });
    }
  }

  private async resolveMaleEnemyOrgasmAftershocks(enemy: Enemy): Promise<void> {
    if (enemy.isDefeated || !this.isMaleNonSexToyEnemy(enemy)) {
      return;
    }

    enemy.inOrgasmAftershocks = true;
    if (enemy.cancelsOrgasmAftershocks(this.player)) {
      enemy.clearOrgasmAftershocksIntent();
      return;
    }

    const context = this.battleEventContext({
      source: 'enemyIntent',
      sourceName: localize(ENEMY_ORGASM_AFTERSHOCKS_INTENT.label),
      actor: enemy,
      target: enemy,
      selectedEnemy: enemy,
      triggerEnemy: enemy,
      intent: ENEMY_ORGASM_AFTERSHOCKS_INTENT,
    });

    if (enemy.hasOrgasmAftershocksIntent()) {
      enemy.clearOrgasmAftershocksIntent();
      this.addFlavorEvent(
        ENEMY_ORGASM_AFTERSHOCKS_INTENT.flavors,
        FLAVOR_EVENTS.Enemy.OrgasmAftershocksOverload,
        context,
      );
      const { effect, stacks } = ENEMY_AFTERSHOCKS_OVERLOAD;
      await this.applyStatusToCombatantWithTriggers(enemy, effect, stacks, context);
      return;
    }

    enemy.setOrgasmAftershocksIntent(ENEMY_ORGASM_AFTERSHOCKS_INTENT);
  }

  private isMaleNonSexToyEnemy(enemy: Enemy): boolean {
    const traits = enemy.definition.traits ?? [];
    return traits.includes('male') && !traits.includes('sexToy');
  }

  private async runEnemyOrgasmHooks(context: Partial<BattleEventContext>): Promise<string[]> {
    const messages: string[] = [];

    const previousDrains = this.enemyOrgasmDrains;
    const drains: { enemy: Enemy; animation: Promise<void> }[] = [];
    this.enemyOrgasmDrains = this.tutorialTips?.hasEvent('enemyOrgasmDrain') ? drains : undefined;
    this.beginHpDrainLogBatch();
    try {
      messages.push(...await this.applyRelicTriggerBatch(this.relicTriggersForTiming(EFFECT_TIMINGS.EnemyOrgasm), context));
    } finally {
      this.flushHpDrainLogBatch();
      this.enemyOrgasmDrains = previousDrains;
    }
    if (drains.length) {
      await this.waitForBattleUi(Promise.all(drains.map(drain => drain.animation)));
      const index = this.enemyViews.findIndex(view => view.enemy === drains[0].enemy);
      if (index >= 0 && this.sys.isActive() && !this.isGameOver && this.tutorialTips) {
        await this.waitForBattleUi(this.tutorialTips.showEvent('enemyOrgasmDrain', index));
      }
    }

    return messages;
  }

  private async runPlayerOrgasmHooks(): Promise<string[]> {
    const entries = this.relicTriggersForTiming(EFFECT_TIMINGS.PlayerOrgasm).filter(({ trigger }) =>
      trigger.orgasmPhase !== 'damage' && isOrgasmIntervalDue(this.player.orgasmCount, trigger.orgasmInterval));
    const messages = await this.applyRelicTriggerBatch(entries);
    if (!this.player.isDefeated) {
      const recalled = this.deck.recallFromDiscard(MAX_HAND_SIZE);
      if (recalled.length) await this.renderHand(new Set(recalled.map(card => card.uid)), true, 'discard');
    }
    return messages;
  }

  private async applyEnemyEpDamage(amount: number, enemy = this.enemy, context?: BattleEventContext, received?: { amount: number }, overlayHits?: ActionOverlayHits): Promise<boolean> {
    const view = this.enemyViewFor(enemy);
    if (!view) {
      return false;
    }

    if (enemy.maxEp <= 0 || amount <= 0) {
      this.showMissEffect(this.enemyEffectX(enemy), this.enemyEffectY(enemy));
      return false;
    }

    let remaining = amount;
    let orgasmed = false;
    const hearts = new EpHeartBudget(1);

    while (remaining > 0 && !enemy.isDefeated) {
      const damageToMax = Math.min(remaining, enemy.maxEp - enemy.ep);
      if (damageToMax > 0) {
        enemy.takeEpDamage(damageToMax);
        if (received) received.amount += damageToMax;
        remaining -= damageToMax;
        this.updateHud();
        await this.animateEpFillTo(view.bars, enemy.ep, enemy.maxEp, 'enemy', 320, false, {
          damage: damageToMax,
          origins: [{ x: this.enemyEffectX(enemy), y: this.enemyEffectY(enemy) }],
          silent: !!intentAttackSound(context),
          countPerOrigin: hearts.take(damageToMax),
          destination: () => ({ x: view.bars.epX, y: view.bars.epY }),
        });
      }

      if (enemy.ep < enemy.maxEp) {
        return orgasmed;
      }

      orgasmed = true;
      if (overlayHits && (context?.source === 'card' || context?.source === 'enemyIntent' || context?.source === 'system' && context.damageOrigin !== 'relic')) {
        for (const rule of overlayRules('enemyOrgasm', enemy.definition)) {
          const connected = [...enemy.statuses].flatMap(([status, stacks]) => {
            const link = this.enemyBodyPartStatus(status);
            return stacks > 0 && link ? [link.part] : [];
          });
          overlayHits.peak(rule, connected);
        }
      }
      await this.resolveEnemyOrgasm(enemy, context);
      if (remaining > 0) {
        await this.wait(130);
      }
    }

    return orgasmed;
  }

  private resolvePlayerEpDamageParts(effect: EffectDefinition, context: BattleEventContext, fallback?: EpDamagePart[]): EpDamagePart[] {
    const rule = effect.epDamagePartRules?.find(rule => evaluateConditions(rule.conditions, context));
    if (rule) return this.normalizedEpDamageParts(rule.parts, fallback);
    if (context.card?.connection && effect.kind === 'epDamage' && effect.target === 'player') {
      const repeatPart = context.flavorValues?.connectionEpDamagePart;
      if (typeof repeatPart === 'string' && EP_DAMAGE_PARTS.includes(repeatPart as EpDamagePart)) {
        return [repeatPart as EpDamagePart];
      }

      const insertedParts = context.cardSelfEpDamagePlan?.parts ?? connectedParts(context.card, this.enemies);
      if (insertedParts.length > 0) {
        return insertedParts;
      }
      if (context.card.connection.fallbackPart) return [context.card.connection.fallbackPart];
    }

    if (effect.epDamagePartMode === 'lastPlayerEpDamageParts') {
      return [...this.player.lastEpDamageParts];
    }

    if (effect.epDamagePartMode === 'actorIntruded') {
      if (context.actor instanceof Enemy) {
        if (context.actor.hasStatus('IntrudedA') || context.actor.hasStatus('InsertA')) {
          return ['A'];
        }
        if (context.actor.hasStatus('IntrudedV') || context.actor.hasStatus('InsertV')) {
          return ['V'];
        }

        if (context.actor.hasStatus('IntrudedM') || context.actor.hasStatus('InsertM')) {
          return ['M'];
        }
      }
    }

    return this.normalizedEpDamageParts(effect.epDamageParts, fallback);
  }

  private normalizedEpDamageParts(parts?: EpDamagePart[], fallback?: EpDamagePart[]): EpDamagePart[] {
    if (!parts || parts.length <= 0) {
      return fallback ?? ['M'];
    }

    const normalized = parts.filter((part, index) => parts.indexOf(part) === index);
    return normalized.length > 0 ? normalized : ['M'];
  }

  private async recordEdgingEvent(event: 'hold' | 'cardHold' | 'release'): Promise<void> {
    const status = recordEdging(this.edgingProgress, this.player.statuses, event);
    if (event === 'release' && this.edgingProgress.releases === 1) {
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.FirstHoldRelease, { source: 'system', actor: this.player });
    }
    if (status) await this.applyStatusToCombatantWithTriggers(this.player, status, 1, {
      source: 'system', actor: this.player, flavorValues: { edgingByCard: event === 'cardHold' },
    });
  }

  /** Arm one hold. A later grant can preserve excess already waiting for release. */
  armEpHold(sourceCardId?: string): void {
    this.epHold = { armed: true, ...(sourceCardId ? { sourceCardId } : {}), stored: this.epHold?.stored ?? [] };
    this.refreshEpHold();
  }

  private refreshEpHold(): void {
    if (!this.epHold) return;
    this.playerBars.ribbon.setHold(heldEpTotal(this.epHold), this.playerEffectiveMaxEp(), this.epHold.armed);
  }

  private async applyPlayerEpDamage(
    amount: number,
    parts: EpDamagePart[] = ['M'],
    context?: BattleEventContext,
    exactAmount?: number,
    received?: { amount: number },
    onHold?: () => void,
  ): Promise<boolean> {
    const override = receivedEpDamage(this.player, amount);
    let hitParts = [...new Set(parts.length ? parts : ['M'] as EpDamagePart[])];
    let hearts = new EpHeartBudget(hitParts.length);
    let pending: EpPortion[] | undefined;
    let pendingTotal = 0;
    let bHeartsEmitted = 0;
    let remaining = exactAmount ?? (override.cause ? override.amount : this.modifiedPlayerEpDamage(amount, parts));
    let orgasmed = false;
    let flashCount = this.playerOrgasmNextFlashCount;
    let oneFlashOrgasmsInDamage = 0;
    let regularOrgasmsInDamage = 0;
    let loggedOneFlashOrgasmInDamage = false;
    let continuousOrgasmCount = 0;
    let continuousOrgasmSpeed = 1;
    let pendingContinuousStepDuration: number | undefined;
    let burst: OrgasmPresentation | undefined;
    const relicHits: OrgasmRelicHit[] = [];
    let stopContinuousFlash: (() => void) | undefined;
    let voiceHit = Symbol();
    const previousPlayback = this.peakPlayback;
    const previousHit = this.quoteHit;
    this.quoteHit = { rank: rankOfHit(this.playerEpDamagePercentOfRange(remaining)), stored: heldEpTotal(this.epHold)>0 };
    const previousSource = this.peakFromCard;
    this.peakFromCard = context?.source === 'card';
    const playback = new PeakPlayback(this.beginSkip);
    this.peakPlayback = playback;
    let finishEpVoice: (() => void) | undefined;
    try {
      // Keep released portions inside this hit's flash countdown, relic batch and HP cap.
      while (remaining > 0 || pending?.length) {
        if (remaining <= 0 && pending?.length) {
          const next = pending.shift()!;
          remaining = next.amount;
          pendingTotal -= remaining;
          hitParts = next.parts;
          hearts = new EpHeartBudget(hitParts.length);
          bHeartsEmitted = 0;
        }
        const maxEp = this.playerEffectiveMaxEp();
        const damageToMax = Math.min(remaining, Math.max(0, maxEp - this.player.ep));
        const reachesMax = this.player.ep + remaining >= maxEp;
        const hold = reachesMax ? this.epHold : undefined;
        const holding = !!hold?.armed;
        const multiplier = holding ? this.playerEpDamageMultiplier(hitParts) : 1;
        const releasing = !!hold && !holding;
        if (releasing) {
          pending = releasedEp(hold, p => this.playerEpDamageMultiplier(p), (n, ratio) => this.finalEpDamage(n, ratio));
          pendingTotal = pending.reduce((sum, portion) => sum + portion.amount, 0);
        }
        const afterPeak = remaining - damageToMax + pendingTotal;
        // Preview only. The last flash must not reset the real countdown or
        // split the continuous effect/log batch, even when the next hit follows immediately.
        const lastPeak = reachesMax && (holding || afterPeak === 0 || afterPeak <
          maxEp - this.playerOrgasmRecoveryValueAfterReserveEffects(this.nextPlayerEpRecoveryValue()));
        const batch = reachesMax && flashCount <= 1 && oneFlashOrgasmsInDamage >= ORGASM_CONTINUOUS_ONE_FLASH_THRESHOLD;
        const fatal = reachesMax && !holding && (!batch || continuousOrgasmCount < ORGASM_CONTINUOUS_PLAYER_HP_DAMAGE_LIMIT)
          && fatalChainPeak(this.player, this.playerOrgasmsThisCycle + 1, effect => this.effectAmount(effect, this.player));
        if (reachesMax && !holding) playback.enter(batch, fatal);
        // A new voice identity bypasses repeat protection without resetting the combat counters.
        if (fatal) voiceHit = Symbol();
        if ((lastPeak || fatal || playback.finished) && stopContinuousFlash) {
          stopContinuousFlash();
          stopContinuousFlash = undefined;
        }
        if (this.voice && !playback.finished) {
          const cause = this.voiceCause(context, hitParts);
          if (reachesMax) {
            // A repeated peak from this hit can keep the current playback and its release callback.
            const phase = holding ? 'hold' : fatal || !orgasmed ? 'first' : lastPeak ? 'last' : 'repeat';
            finishEpVoice = this.voice.play('peak', cause, voiceHit, phase) ?? finishEpVoice;
          } else if (!orgasmed) {
            finishEpVoice = this.voice.play('ep', cause, voiceHit);
          }
        }
        if (damageToMax > 0) {
          const releaseFill = this.protectEpFillTween(this.playerBars);
          try {
            this.player.ep = Math.min(maxEp, this.player.ep + damageToMax);
            this.refreshPlayerPortrait();
            if (received) received.amount += damageToMax;
            remaining -= damageToMax;
            await this.recordPlayerEpDamage(damageToMax, hitParts, !holding && this.player.ep >= maxEp, context);
            pendingContinuousStepDuration = batch && !lastPeak && !fatal
              ? this.continuousOrgasmStepDuration(continuousOrgasmSpeed)
              : undefined;
            if (stopContinuousFlash) {
              this.playerOrgasmBarOverride = true;
            }
            this.updateHud();
            if (stopContinuousFlash) {
              this.playerOrgasmBarOverride = false;
            }
            const heartLimit = hitParts.length > 1 ? EP_HEART_EFFECT.multiPartMaxCount : EP_HEART_EFFECT.singlePartMaxCount;
            const heartCountPerPart = Math.max(0, Math.min(hearts.take(damageToMax), Math.floor(heartLimit)));
            const touchBOrigin = hitParts.length === 1 && hitParts[0] === 'B'
              && (context?.flavorValues?.portraitTouchBOrigin === 'B1' || context?.flavorValues?.portraitTouchBOrigin === 'B2')
              ? context.flavorValues.portraitTouchBOrigin
              : undefined;
            const countsPerOrigin = touchBOrigin
              ? [heartCountPerPart]
              : epHeartCountsByOrigin(hitParts, heartCountPerPart, heartLimit, bHeartsEmitted);
            if (hitParts.includes('B') && !touchBOrigin) bHeartsEmitted += heartCountPerPart;
            const originKeys = portraitEpOriginKeys(hitParts, touchBOrigin);
            await this.animateEpFillTo(this.playerBars, this.player.ep, maxEp, 'player', pendingContinuousStepDuration ?? PEAK_RISE_DURATION, Boolean(stopContinuousFlash), {
              damage: damageToMax,
              originKeys,
              origins: originKeys.map(part => portraitEpOrigin(this.playerBody, this.currentPortraitId, part, PORTRAIT_SCREEN_REGION)),
              silent: !!intentAttackSound(context),
              countPerOrigin: 0,
              countsPerOrigin,
              partCount: hitParts.length,
              destination: () => ({ x: this.playerBars.ribbon.epEntryX, y: this.playerBars.epY }),
            }, reachesMax && !playback.single && (fatal || lastPeak || flashCount > 1) ? voiceHit : undefined);
          } finally { releaseFill(); }
        }

        if (this.player.ep < this.playerEffectiveMaxEp()) {
          if (pending?.length) continue;
          break;
        }
        if (releasing) this.epHold = undefined;
        if (hold?.armed) {
          holdExcess(hold, remaining, hitParts, multiplier);
          if (remaining > 0) {
            const logHeld = (total: number) => this.addEpDamageBattleLog(this.player, total, 'held');
            if (this.orgasmPresentation) this.orgasmPresentation.sum(this.player, 'epHeld', remaining, logHeld);
            else logHeld(remaining);
          }
          this.refreshEpHold();
          this.syncIdleMotion?.();
          this.playerBars.ribbon.pulseHold();
          onHold?.();
          await this.wait(HOLD_PULSE_MS);
          const byCard = context?.source === 'card' && (context.card?.id === 'edging'
            || (isRubCard(context.card?.id) && !!context.flavorValues?.holdingEp));
          await this.recordEdgingEvent(byCard ? 'cardHold' : 'hold');
          if (this.epHold === hold && !hold.stored.length) {
            this.epHold = undefined;
            this.playerBars.ribbon.clearHold();
          }
          break;
        }
        // A positive hit against a full gauge triggers a peak before it can fill any pixels.
        if (!damageToMax) await this.recordPlayerEpDamage(0, hitParts, true, context);
        orgasmed = true;
        if (context?.source === 'status' && context.status && !this.overlayStatusesThisTurn.has(context.status)) {
          const rule = statusDamageOrgasmRule(context.status);
          if (rule) {
            this.overlayStatusesThisTurn.add(context.status);
            this.portraitOverlay.add([{ rule, part: hitParts[0] }]);
          }
        }
        if (batch) {
          if (continuousOrgasmCount === 0) {
            this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.ContinuousOrgasms, {
              source: 'system',
              actor: this.player,
            });
          }
          if (!lastPeak && !fatal && !playback.finished) stopContinuousFlash ??= this.startContinuousPlayerOrgasmBarFlash();
          continuousOrgasmCount += 1;
          const continuousStepDuration = pendingContinuousStepDuration ?? this.continuousOrgasmStepDuration(continuousOrgasmSpeed);
          pendingContinuousStepDuration = undefined;
          burst ??= new OrgasmPresentation();
          burst.ordinal = continuousOrgasmCount;
          await this.resolveContinuousPlayerOrgasm(continuousStepDuration, burst, relicHits, lastPeak ? voiceHit : undefined);
          if (releasing) await this.recordEdgingEvent('release');
          continuousOrgasmSpeed *= ORGASM_CONTINUOUS_SPEED_MULTIPLIER;
          this.playerOrgasmNextFlashCount = 1;
          if (!playback.finished && (remaining > 0 || pending?.length)) await this.wait(35);
          continue;
        }

        regularOrgasmsInDamage += 1;
        const shouldLogPlayerOrgasm = flashCount > 1 || !loggedOneFlashOrgasmInDamage;
        const shouldLogRepeatQuoteOnly = flashCount <= 1 && loggedOneFlashOrgasmInDamage;
        if (flashCount <= 1) {
          loggedOneFlashOrgasmInDamage = true;
        }
        // The next batch belongs to the rear plane. Visual skips never change this countdown.
        this.quoteHit.nextFlash=lastPeak || fatal || oneFlashOrgasmsInDamage>=ORGASM_CONTINUOUS_ONE_FLASH_THRESHOLD
          ? undefined : Math.max(1,flashCount-1);
        await this.resolveRegularPlayerOrgasm(
          flashCount,
          regularOrgasmsInDamage,
          shouldLogPlayerOrgasm,
          stopContinuousFlash,
          shouldLogRepeatQuoteOnly,
          lastPeak ? voiceHit : undefined,
          releasing ? () => {
            const total = pendingTotal;
            const parts = [...new Set(pending?.flatMap(hit => hit.parts))];
            this.playerBars.ribbon.clearHold(() => {
              if (total <= 0) return;
              const point = this.currentPortraitId && parts.length
                ? this.epNumberOrigin(parts) : { x: PLAYER_EFFECT_X, y: this.playerEffectY() };
              this.showDamageNumber(total, point.x, point.y, 'ep');
            });
            if (total > 0) this.addEpDamageBattleLog(this.player, total, 'released');
          } : undefined,
        );
        if (releasing) await this.recordEdgingEvent('release');
        oneFlashOrgasmsInDamage = flashCount <= 1 ? oneFlashOrgasmsInDamage + 1 : 0;
        this.playerOrgasmNextFlashCount = Math.min(ORGASM_BASE_FLASH_COUNT, flashCount + 1);
        flashCount = Math.max(1, flashCount - 1);
        if (remaining > 0 || pending?.length) {
          await this.wait(130);
        }
      }

      if (burst) {
        const presentation = burst;
        await this.withOrgasmRelicDamage(async () => {
          presentation.flush();
        }, relicHits);
      }
    } finally {
      playback.close();
      if (!previousPlayback) this.autoReactions?.endHit(playback.finished);
      this.peakPlayback = previousPlayback;
      this.quoteHit = previousHit;
      this.peakFromCard = previousSource;
      if (playback.finished) this.playerBars.ribbon.skipEpHistory();
      stopContinuousFlash?.();
      finishEpVoice?.();
    }

    return orgasmed;
  }

  private continuousOrgasmStepDuration(speed: number): number {
    return Math.max(
      ORGASM_CONTINUOUS_MIN_STEP_DURATION,
      Math.round(ORGASM_CONTINUOUS_STEP_DURATION / speed),
    );
  }

  private async flashPlayerPeak(count: number, recovery: number, lastHit?: symbol): Promise<void> {
    const playback = this.peakPlayback;
    const cycles = playback?.single ? 1 : lastHit || playback?.full ? ORGASM_BASE_FLASH_COUNT : count;
    const duration = cycles * ORGASM_FLASH_CYCLE_DURATION;
    const stopOverflow = this.playerBars.ribbon.startOverflow(duration, lastHit ? 'last' : 'once');
    const skip = playback?.phase() ?? this.beginSkip();
    try {
      await Promise.all([
        this.playerPortraitFlash.orgasm(cycles, ORGASM_FLASH_CYCLE_DURATION, skip.signal),
        this.flashEpFill(this.playerBars, cycles, undefined, skip),
        this.animatePlayerEpReserveTo(recovery, this.playerEffectiveMaxEp(), duration, skip),
      ]);
      if (!lastHit || playback?.single || !this.voice || skip.skipped || isControlKeyHeld()) return;
      skip.skipOnControl();
      for (let n = 1; !skip.skipped; n++) {
        const cycle = extraPeakCycle(n, ORGASM_FLASH_CYCLE_DURATION, this.voice.peakTiming(lastHit), EP_HEART_EFFECT.travelDuration);
        if (!cycle) break;
        await Promise.all([
          this.playerPortraitFlash.orgasm(1, cycle, skip.signal),
          this.flashEpFill(this.playerBars, 1, cycle / 2, skip),
        ]);
      }
    } finally {
      skip.close();
      stopOverflow?.();
      if (skip.skipped) this.playerBars.ribbon.skipEpHistory();
    }
  }

  private async resolveRegularPlayerOrgasm(
    flashCount: number,
    orgasmIndexInDamage: number,
    shouldLogPlayerOrgasm: boolean,
    stopContinuousFlash?: () => void,
    shouldLogRepeatQuoteOnly = false,
    lastHit?: symbol,
    onExpansion?: () => void,
  ): Promise<void> {
    const releasePortrait = this.beginPlayerPortraitFactor('orgasm');
    try {
      const waitForRelease = await this.registerPlayerOrgasmInCycle(flashCount);
      const baseRecoveryEp = this.nextPlayerEpRecoveryValue();
      const recoveryEp = this.playerOrgasmRecoveryValueAfterReserveEffects(baseRecoveryEp);

      onExpansion?.();
      const log = () => {
        const released = waitForRelease && !this.player.hasStatus('DesperateToCum');
        if (shouldLogPlayerOrgasm) this.addPlayerOrgasmLog(flashCount, orgasmIndexInDamage, released);
        else if (shouldLogRepeatQuoteOnly) this.addPlayerOrgasmRepeatQuote(flashCount, released);
      };
      // The release quote depends on status resolution. All other peak cues
      // can start with the first flash, including the dedicated fatal line.
      const afterFlash = this.autoReactions?.afterFlash ?? true;
      if (!waitForRelease && !afterFlash) log();
      await this.flashPlayerPeak(flashCount, recoveryEp, lastHit);
      if (!waitForRelease && afterFlash) log();

      await this.resolvePlayerOrgasmEffects(baseRecoveryEp, [], async () => {
        this.setEpFillImmediate(this.playerBars, this.player.ep, this.playerEffectiveMaxEp(), Boolean(stopContinuousFlash));
      }, undefined, waitForRelease ? log : undefined);
    } finally { releasePortrait(); }
  }

  private addPlayerOrgasmLog(flashCount: number, orgasmIndexInDamage: number, cravingReleased = false): void {
    if (orgasmIndexInDamage === 1) {
      if (flashCount < ORGASM_BASE_FLASH_COUNT) {
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PlayerOrgasmAfterglow, {
          source: 'system',
          actor: this.player,
        });
      }
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PlayerOrgasmFirstQuote, { source: 'system', actor: this.player, flavorValues: { cravingReleased, flashCount } });
      this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PlayerOrgasmFirst, { source: 'system', actor: this.player });
      return;
    }

    const repeatContext: Partial<BattleEventContext> = {
      source: 'system',
      actor: this.player,
      flavorValues: { flashCount },
    };
    this.addPlayerOrgasmRepeatQuote(flashCount, cravingReleased);
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PlayerOrgasmRepeat, repeatContext);
  }

  private addPlayerOrgasmRepeatQuote(flashCount: number, cravingReleased = false): void {
    this.addGlobalFlavorEvent(cravingReleased ? FLAVOR_EVENTS.Battle.PlayerOrgasmFirstQuote : FLAVOR_EVENTS.Battle.PlayerOrgasmRepeatQuote, {
      source: 'system',
      actor: this.player,
      flavorValues: { flashCount, cravingReleased },
    });
  }

  private async resolveContinuousPlayerOrgasm(stepDuration: number, burst: OrgasmPresentation, relicHits: OrgasmRelicHit[], lastHit?: symbol): Promise<void> {
    const releasePortrait = this.beginPlayerPortraitFactor('orgasm');
    try {
      const waitForRelease = await this.registerPlayerOrgasmInCycle(0);
      const log = () => {
        this.addPlayerOrgasmRepeatQuote(0, waitForRelease && !this.player.hasStatus('DesperateToCum'));
        // The last and fatal peaks can hold a long animation with no more batch quotes.
        if (lastHit || this.peakPlayback?.fatalPeak) this.autoReactions?.finishBatch();
      };
      if (!waitForRelease) log();
      const baseRecoveryEp = this.nextPlayerEpRecoveryValue();
      const recovery = this.playerOrgasmRecoveryValueAfterReserveEffects(baseRecoveryEp);
      const playback = this.peakPlayback;
      const fullFlash = lastHit || playback?.full;
      if (!playback?.finished) {
        if (fullFlash) await this.flashPlayerPeak(ORGASM_BASE_FLASH_COUNT, recovery, lastHit);
        else await this.animatePlayerEpReserveTo(recovery, this.playerEffectiveMaxEp(), stepDuration, playback?.phase());
      }
      await this.resolvePlayerOrgasmEffects(baseRecoveryEp, relicHits, async () => {
        if (fullFlash || playback?.finished) this.setEpFillImmediate(this.playerBars, this.player.ep, this.playerEffectiveMaxEp());
        else await this.animateEpFillTo(this.playerBars, this.player.ep, this.playerEffectiveMaxEp(), 'player', stepDuration, true);
      }, burst, waitForRelease ? log : undefined);
    } finally { releasePortrait(); }
  }

  private async resolvePlayerOrgasmEffects(baseReserve: number, relicHits: OrgasmRelicHit[],
    showReset: () => Promise<void>, burst?: OrgasmPresentation, afterStatuses?: () => void): Promise<void> {
    const previousPresentation = this.orgasmPresentation;
    const previousQueue = this.afterEpReset;
    const previousSharedDamage = this.pendingSharedEpDamage;
    // Keep shares created by this step with its effects, without draining the enclosing EP attack.
    if (burst) this.pendingSharedEpDamage = [];
    const queued: (() => Promise<void>)[] = [];
    this.orgasmPresentation = burst;
    this.afterEpReset = queued;
    try {
      // The animated floor is a preview. Resolve the real effects (including rolls) once.
      this.playerEpReserveValue = baseReserve;
      this.queuePlayerOrgasmRelicDamage(relicHits);
      const triggerStatuses = () => this.runStatusTriggersForTiming(EFFECT_TIMINGS.PlayerOrgasm, { player: this.player });
      if (burst) await triggerStatuses();
      else await this.withOrgasmRelicDamage(triggerStatuses, relicHits);
      afterStatuses?.();
      await this.runPlayerOrgasmHooks();
      this.playerOrgasmBarOverride = true;
      this.player.recoverFromOrgasm(this.playerEpReserveValue, this.playerEffectiveMaxEp());
      // The sigil follows the actual counter on every step, including the continuous animation.
      this.pulseRelicIcons(this.player.relicIds.filter(id => {
        const multiplier = RELIC_DEFINITIONS[id]?.epDamageTakenMultiplierPerOrgasm ?? 1;
        return multiplier > 0 && multiplier !== 1;
      }), null);
      this.updateHud();
      await showReset();
      this.playerOrgasmBarOverride = false;
      this.afterEpReset = undefined;
      for (const apply of queued) await apply();
      await this.runStatusTriggersForTiming(EFFECT_TIMINGS.PlayerOrgasmRecovered, { player: this.player });
      await this.applyRelicTriggerBatch(this.relicTriggersForTiming(EFFECT_TIMINGS.PlayerOrgasmRecovered));
      if (burst && this.pendingSharedEpDamage.length) await this.flushSharedEpDamage();
    } finally {
      this.pendingSharedEpDamage = previousSharedDamage;
      this.playerOrgasmBarOverride = false;
      this.afterEpReset = previousQueue;
      this.orgasmPresentation = previousPresentation;
    }
  }

  private async recordPlayerEpDamage(
    amount: number,
    parts: EpDamagePart[],
    causedOrgasm: boolean,
    context?: BattleEventContext,
    developmentAmount = amount,
  ): Promise<void> {
    if (developmentAmount <= 0 && !causedOrgasm) {
      return;
    }

    this.player.recordEpDamage({
      amount,
      parts: this.normalizedEpDamageParts(parts),
      causedOrgasm,
      source: context?.source ?? 'system',
      sourceName: context ? this.sourceDisplayName(context) : 'System',
      sourceId: context?.sourceId,
    }, developmentAmount);

    await this.syncPlayerSensitivityStatuses(parts);
  }

  private async syncPlayerSensitivityStatuses(parts: EpDamagePart[]): Promise<void> {
    let changed = false;
    for (const part of this.normalizedEpDamageParts(parts)) {
      const currentLevel = this.currentPlayerSensitivityLevel(part);
      const nextLevel = this.sensitivityLevelForProgress(
        this.player.orgasmByPart[part] ?? 0,
        this.player.epDamageByPart[part] ?? 0, part,
      );
      if (nextLevel === currentLevel) {
        continue;
      }

      this.setPlayerSensitivityLevel(part, nextLevel);
      if (nextLevel > currentLevel) {
        this.statusLabels?.add(this.player, sensitivityStatusId(part, nextLevel as SensitivityLevel));
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.SensitivityLevelUp, {
          source: 'system',
          actor: this.player,
          flavorValues: {
            part,
            sensitivityLevel: nextLevel,
            sensitivityAdverb: nextLevel === 1 ? '少し' : nextLevel === 2 ? '' : nextLevel === 3 ? 'だいぶ' : 'かなり',
          },
        });
        await this.wait(IMPORTANT_LOG_PAUSE_MS, true);
      }
      changed = true;
    }

    if (changed) {
      this.updateHud();
    }
  }

  private clearPlayerSensitivityStatusesForPart(part: EpDamagePart): void {
    for (let level = 1; level <= 6; level += 1) {
      this.player.statuses.delete(sensitivityStatusId(part, level as SensitivityLevel));
    }
  }

  private setPlayerSensitivityLevel(part: EpDamagePart, level: number): void {
    this.clearPlayerSensitivityStatusesForPart(part);
    if (level > 0) {
      this.player.statuses.set(sensitivityStatusId(part, level as SensitivityLevel), 1);
    }
  }

  private sensitivityLevelForProgress(orgasmCount: number, epDamage: number, part?: EpDamagePart): number {
    const earned = sensitivityLevelForProgress(orgasmCount, epDamage, part && RUN_STATE.playerSensitivityBonus[part]);
    // Direct gains persist as ordinary status levels without fabricating damage or orgasm history.
    return part ? Math.max(earned, this.currentPlayerSensitivityLevel(part)) : earned;
  }

  private currentPlayerSensitivityLevel(part: EpDamagePart): number {
    for (let level = 6; level >= 1; level -= 1) {
      if (this.player.hasStatus(sensitivityStatusId(part, level as SensitivityLevel))) {
        return level;
      }
    }

    return 0;
  }

  private playerOrgasmRecoveryValueAfterReserveEffects(baseRecoveryEp: number): number {
    let recoveryEp = baseRecoveryEp;

    for (const entry of this.statusTriggersForTiming(EFFECT_TIMINGS.PlayerOrgasm, { player: this.player })) {
      const stacks = entry.owner.statuses.get(entry.status) ?? 0;
      if (stacks <= 0) {
        continue;
      }

      if (entry.trigger.chance !== undefined) continue;
      for (const effect of entry.trigger.effects) {
        if (effect.chance !== undefined || effect.randomAmount || effect.targetConditions?.length) continue;
        if (effect.kind !== 'epReserveHeal' || effect.target !== 'player') {
          continue;
        }

        if (effect.onlyDuringPlayerTurn && !this.isPlayerTurn) {
          continue;
        }

        recoveryEp = Math.max(0, recoveryEp - this.statusEffectAmount(effect, entry.owner, stacks));
      }
    }

    return Phaser.Math.Clamp(recoveryEp, 0, this.playerEffectiveMaxEp());
  }

  private async setPlayerEpByEffect(value: number): Promise<void> {
    this.player.ep = Phaser.Math.Clamp(value, 0, this.playerEffectiveMaxEp());
    if (this.playerEpReserveValue > this.player.ep) {
      this.setPlayerEpReserveValue(this.player.ep, this.playerEffectiveMaxEp(), true);
    }
    this.updateHud();
    await this.animateEpFillTo(this.playerBars, this.player.ep, this.playerEffectiveMaxEp(), 'player', 320);
  }

  private async registerPlayerOrgasmInCycle(flashCount: number): Promise<boolean> {
    this.autoReactions?.beginPeak();
    this.playerOrgasmsThisCycle += 1;
    // 最終回の点滅延長には影響されず、通常の点滅数が1回になったら音だけ止める。
    if (this.player.relicIds.includes(PORTRAIT_SIGIL_EFFECT.requiredRelic) && this.portraitSigil?.play()) {
      if (flashCount > 1) playSe('orgasmSigil');
    }

    const status = chainStatusToApply(this.player, this.playerOrgasmsThisCycle);
    const mayRelease = status === 'MultipleOrgasms' && !this.player.hasStatus(status)
      && this.player.hasStatus('DesperateToCum') && !this.peakPlayback?.fatalPeak && this.player.hp > 0;
    if (status) await this.applyStatusToCombatantWithTriggers(this.player, status, 1);
    return mayRelease && this.player.hasStatus('MultipleOrgasms');
  }

  private modifiedPlayerEpDamage(amount: number, parts: EpDamagePart[] = ['M'], trace?: DamageTrace): number {
    const multiplier = this.playerEpDamageMultiplier(parts, trace);
    if (trace) trace.multiplier = multiplier;
    return this.finalEpDamage(amount, multiplier);
  }

  private modifiedPlayerHpDamage(amount: number, trace?: DamageTrace): number {
    if (amount <= 0) {
      return amount;
    }

    const multiplier = this.playerHpDamageMultiplier(trace);
    if (trace) trace.multiplier = multiplier;
    return Math.ceil(amount * multiplier);
  }

  private playerHpDamageMultiplier(trace?: DamageTrace): number {
    let multiplier = 1;
    let strongest: StatusEffect | undefined;
    for (const [status, stacks] of this.player.statuses.entries()) {
      if (stacks <= 0) {
        continue;
      }

      for (const trigger of statusTriggersForTiming(status, EFFECT_TIMINGS.Passive)) {
        for (const modifier of trigger.modifiers ?? []) {
          if (modifier.kind === 'hpDamageTakenMultiplier' && ['player', 'statusOwner'].includes(modifier.target)) {
            if (modifier.amount > multiplier) {
              multiplier = modifier.amount;
              strongest = status;
            }
          }
        }
      }
    }

    if (strongest) trace?.factors.push({ status: strongest, multiplier });
    return multiplier;
  }

  private modifiedEnemyEpDamage(amount: number, enemy = this.enemy, cardHit = true, trace?: DamageTrace): number {
    if (amount <= 0) {
      return amount;
    }

    if (enemy.maxEp <= 0) {
      if (trace) trace.noEp = true;
      return 0;
    }

    let passiveBonus = 0;
    if (cardHit) {
      for (const entry of this.relicTriggersForTiming(EFFECT_TIMINGS.Passive)) {
        const bonus = passiveCardEpBonus(entry.trigger);
        if (trace && bonus) (trace.additions ??= []).push({ relic: entry.relic.id, amount: bonus });
        passiveBonus += bonus;
      }
      for (const [status, count] of this.player.statuses) {
        if (count <= 0) continue;
        for (const trigger of STATUS_DESCRIPTIONS[status].triggers) {
          const bonus = passiveCardEpBonus(trigger);
          if (trace && bonus) (trace.additions ??= []).push({ status, amount: bonus });
          passiveBonus += bonus;
        }
      }
    }
    let multiplier = 1;
    let copiedPart: EpDamagePart | undefined;
    for (const [status, stacks] of enemy.statuses) {
      if (stacks <= 0) continue;
      if (!copiedPart && STATUS_DESCRIPTIONS[status].copyPlayerSensitivity) {
        copiedPart = STATUS_DESCRIPTIONS[status].copyPlayerSensitivity;
        if (trace) trace.copiedBy = status;
      }
      for (const trigger of statusTriggersForTiming(status, EFFECT_TIMINGS.DamageCalculation)) {
        for (const modifier of trigger.modifiers ?? []) {
          if (modifier.kind === 'epDamageTakenMultiplier' && ['self', 'statusOwner'].includes(modifier.target)) {
            multiplier *= modifier.amount;
            if (modifier.amount !== 1) trace?.factors.push({ status, multiplier: modifier.amount });
          }
        }
      }
    }
    if (copiedPart) {
      if (trace) trace.factors.length = 0;
      multiplier = this.playerEpDamageMultiplier([copiedPart], trace);
    } else multiplier *= this.statusRuntime.growthMultiplier(enemy, undefined, trace);
    if (trace) trace.multiplier = multiplier;
    const base = amount + passiveBonus;
    return this.finalEpDamage(base, multiplier);
  }

  private modifiedPlayerEpDamageForCard(
    definition: CardDefinition, amount: number, parts: EpDamagePart[], damageEffect: EffectDefinition, context: BattleEventContext, trace?: DamageTrace,
  ): number {
    // Predict only guaranteed arousal applications before this particular hit. In particular,
    // unlessPlayerOrgasm effects run after normal self damage and must not raise its multiplier.
    // Keep a detached status map so successive application/target conditions see prior promotions.
    const projected = Object.create(this.player) as Player;
    projected.statuses = new Map(this.player.statuses);
    const projectedContext = this.battleEventContext({
      ...context, player: projected, actor: context.actor === this.player ? projected : context.actor, target: projected,
    });
    for (const effect of this.cardEffectsInExecutionOrder(definition)) {
      if (effect === damageEffect) break;
      if (effect.kind !== 'status' || (effect.statusGroup !== 'arousal' && (!effect.status || !this.isArousalStatus(effect.status)))) continue;
      if (effect.onlyDuringPlayerTurn && !this.isPlayerTurn) continue;
      if (effect.unlessPlayerOrgasm && context.cardOrgasmStart !== undefined && this.player.orgasmsThisBattle > context.cardOrgasmStart) continue;
      if (!this.effectTargets({ ...effect, targetConditions: undefined }, context).includes(this.player)) continue;
      if (!evaluateConditions(effect.targetConditions, projectedContext)) continue;
      const repeats = this.effectRepeatCount(effect, projectedContext);
      for (let repeat = 0; repeat < repeats; repeat++) {
        const repeatContext = this.effectRepeatContext(effect, projectedContext, repeat);
        if (effect.chance !== undefined && this.effectChance(effect, repeatContext) < 1) continue;
        const amount = effect.randomAmount ? Math.ceil(effect.randomAmount.min) : this.effectAmount(effect, projected);
        const next = effect.statusGroup ? raisedGroupStatus(projected.statuses, effect.statusGroup, amount) : effect.status;
        if (!next || (!effect.statusGroup && (effect.stacks ?? amount) <= 0)) continue;
        const statusDefinition = STATUS_DESCRIPTIONS[next];
        if (!statusDefinition.allowedOwners.includes('player') || !statusTargetAllowed(projected, next)) continue;
        if (statusDefinition.singleStack && projected.hasStatus(next)) continue;
        if (!evaluateConditions(statusDefinition.applyConditions, { ...repeatContext, actor: projected, statusOwner: projected })) continue;
        const current = this.highestStatusInGroup(projected, 'arousal');
        if (current) projected.statuses.delete(current);
        projected.statuses.set(projected.arousalMark && statusDefinition.groupRank === 0 ? 'Horny' : next, 1);
      }
    }

    const multiplier = this.playerEpDamageMultiplier(parts, trace, projected);
    if (trace) trace.multiplier = multiplier;
    return this.finalEpDamage(amount, multiplier);
  }

  private finalEpDamage(baseAmount: number, multiplier: number): number {
    const damage = Math.max(0, baseAmount * multiplier);
    // Decimal multipliers can land one floating-point step below an integer (15 × 1.5 × 1.2 = 27).
    const integerAbove = Math.ceil(damage);
    return integerAbove - damage <= Number.EPSILON * damage ? integerAbove : Math.floor(damage);
  }

  private playerEpDamageMultiplier(parts: EpDamagePart[] = ['M'], trace?: DamageTrace, projected?: Player): number {
    const status = projected ? this.highestStatusInGroup(projected, 'arousal') : this.currentPlayerArousalStatus();
    const arousal = this.epDamageMultiplierForArousal(status);
    if (status && arousal !== 1) trace?.factors.push({ status, multiplier: arousal });
    return arousal * this.playerNonArousalEpDamageMultiplier(trace) * this.playerSensitivityEpDamageMultiplier(parts, trace);
  }

  private playerSensitivityEpDamageMultiplier(parts: EpDamagePart[], trace?: DamageTrace): number {
    const normalizedParts = this.normalizedEpDamageParts(parts);
    const sensitivity: { status: StatusEffect; multiplier: number }[] | undefined = trace ? [] : undefined;
    const totalBonus = normalizedParts.reduce((sum, part) => {
      const level = this.currentPlayerSensitivityLevel(part);
      const multiplier = level > 0 ? sensitivityMultiplier(level as SensitivityLevel) : 1;
      if (multiplier !== 1) sensitivity?.push({ status: sensitivityStatusId(part, level as SensitivityLevel), multiplier });
      return sum + (multiplier - 1);
    }, 0);

    const multiplier = 1 + totalBonus / normalizedParts.length;
    if (sensitivity?.length) trace?.factors.push({ sensitivity, averaged: normalizedParts.length > 1, multiplier });
    return multiplier;
  }

  private playerNonArousalEpDamageMultiplier(trace?: DamageTrace): number {
    let multiplier = relicEpDamageTakenMultiplier(this.player, trace) * this.statusRuntime.growthMultiplier(this.player, undefined, trace);
    for (const [status, stacks] of this.player.statuses.entries()) {
      if (stacks <= 0 || this.isArousalStatus(status)) {
        continue;
      }

      for (const trigger of statusTriggersForTiming(status, EFFECT_TIMINGS.DamageCalculation)) {
        for (const modifier of trigger.modifiers ?? []) {
          if (modifier.kind === 'epDamageTakenMultiplier' && ['player', 'statusOwner'].includes(modifier.target)) {
            multiplier *= modifier.amount;
            if (modifier.amount !== 1) trace?.factors.push({ status, multiplier: modifier.amount });
          }
        }
      }
    }

    return multiplier;
  }

  private currentPlayerArousalStatus(): StatusEffect | undefined {
    return this.highestStatusInGroup(this.player, 'arousal');
  }

  private epDamageMultiplierForArousal(status: StatusEffect | undefined): number {
    if (!status) {
      return 1;
    }

    return statusTriggersForTiming(status, EFFECT_TIMINGS.DamageCalculation)
      .flatMap((trigger) => trigger.modifiers ?? [])
      .filter((modifier) => modifier.kind === 'epDamageTakenMultiplier' && ['player', 'statusOwner'].includes(modifier.target))
      .reduce((multiplier, modifier) => Math.max(multiplier, modifier.amount), 1);
  }

  private applyStatusToCombatant(target: Player | Enemy, status: StatusEffect, stacks: number, context?: Partial<BattleEventContext>): StatusApplicationResult {
    const definition = STATUS_DESCRIPTIONS[status];
    if (stacks <= 0 || !statusTargetAllowed(target, status, target instanceof Enemy ? target : undefined)) {
      if (target instanceof Enemy && ((target.maxEp <= 0 && (definition?.sharesReceivedEp || definition?.copyPlayerSensitivity)) || (stacks > 0 && definition?.enemyIntentOverride?.requirePoolOnEnemy))) {
        this.showMissEffect(this.enemyEffectX(target), this.enemyEffectY(target));
        return { label: status + ' miss', changed: false };
      }
      return { label: `${status} blocked`, appliedStatus: status, changed: false };
    }

    const ownerType = target instanceof Enemy ? 'enemy' : 'player';
    if (!definition?.allowedOwners.includes(ownerType)) {
      return { label: `${status} miss`, changed: false };
    }

    if (target instanceof Enemy && !this.canApplyEnemyBodyPartStatus(target, status)) {
      return { label: `${status} blocked`, appliedStatus: status, changed: false };
    }

    if (definition.applyConditions && !evaluateConditions(definition.applyConditions, this.battleEventContext({
      source: context?.source ?? 'system',
      ...context,
      actor: target,
      target,
      statusOwner: target,
    }))) {
      return { label: `${status} blocked`, appliedStatus: status, changed: false };
    }

    if (definition.durationTurns) {
      this.statusRuntime.applyDuration(target, status, this.isPlayerTurn, stacks);
      if (this.isPlayerTurn) this.statusRuntime.countActive(this.player);
      return { label: status, appliedStatus: status, changed: true };
    }

    if (definition.singleStack && target.hasStatus(status)) {
      return { label: `${status} already active`, appliedStatus: status, changed: false };
    }

    if (definition.exclusiveGroup) {
      return this.applyExclusiveStatus(target, status, definition.exclusiveGroup);
    }

    if (!target.hasStatus(status)) {
      this.statusRuntime.resetGrowth(target, status);
      if (target === this.player && status === 'TurnedOn') {
        this.dormantSigilTouchCount = 0;
        this.arousedSigilTouchCount = 0;
      }
    }
    target.addStatus(status, stacks);
    return { label: stacks > 1 ? `${status} x${stacks}` : status, appliedStatus: status, changed: true };
  }

  private async applyStatusToCombatantWithTriggers(
    target: Player | Enemy,
    status: StatusEffect,
    stacks: number,
    context?: Partial<BattleEventContext>,
  ): Promise<StatusApplicationResult> {
    const beforeStatuses = new Map(target.statuses);
    const applied = this.applyStatusToCombatant(target, status, stacks, context);
    this.refreshPlayerPortrait();
    const appliedStatus = applied.appliedStatus ?? applied.upgradeTo ?? status;
    if (this.intentAudio?.untilApplied && applied.changed && target === this.player &&
      context?.source === 'enemyIntent' && REPEAT_INTENT_UNTIL_APPLIED.includes(appliedStatus)) {
      this.intentAudio.stop();
      this.intentAudio = undefined;
    }
    const showApplication = applied.changed && (!this.orgasmPresentation || this.orgasmPresentation.first(target, 'apply:' + appliedStatus));
    if (showApplication) this.statusLabels?.add(target, appliedStatus, intentAttackSound(context));
    if (applied.changed && target instanceof Enemy && STATUS_DESCRIPTIONS[appliedStatus].sharesReceivedEp) {
      const gain = sharedStatusTurns(this.enemies, appliedStatus) - (this.player.statuses.get(appliedStatus) ?? 0);
      if (gain > 0) await this.applyStatusToCombatantWithTriggers(this.player, appliedStatus, gain, context);
    }
    if (target instanceof Enemy && applied.changed && STATUS_DESCRIPTIONS[appliedStatus].enemyIntentOverride?.cancelAftershocks) {
      target.clearOrgasmAftershocksIntent();
    }
    const beforeStacks = beforeStatuses.get(appliedStatus) ?? 0;
    const afterStacks = target.statuses.get(appliedStatus) ?? 0;
    if (afterStacks <= beforeStacks) {
      return applied;
    }

    if (this.voice && target instanceof Enemy && !beforeStacks && this.enemyBodyPartStatus(appliedStatus))
      this.voiceConnectionAdded = true;
    const finishStatusVoice = this.voice?.play('status', {...this.voiceCause(context), ['applied:' + appliedStatus]:1});

    this.addFlavorEvent(STATUS_DESCRIPTIONS[appliedStatus]?.flavors, FLAVOR_EVENTS.Status.Apply, this.battleEventContext({
      source: context?.source ?? 'system',
      ...context,
      actor: target,
      target,
      selectedEnemy: target instanceof Enemy ? target : context?.selectedEnemy,
      triggerEnemy: target instanceof Enemy ? target : context?.triggerEnemy,
      statusOwner: target,
      status: appliedStatus,
      flavorValues: {
        ...context?.flavorValues,
        statusTargetIsPlayer: target === this.player,
        statusTargetIsEnemy: target instanceof Enemy,
      },
    }));
    await this.runStatusTriggersForTiming(EFFECT_TIMINGS.StatusApplied, {
      triggerEnemy: target instanceof Enemy ? target : undefined,
      statusOwner: target,
      status: appliedStatus,
    });
    if (target instanceof Enemy) {
      for (const [carrier, stacks] of [...this.player.statuses]) {
        if (stacks > 0 && STATUS_DESCRIPTIONS[carrier]?.spreadRule?.appliedStatuses?.includes(appliedStatus)) {
          await this.applyStatusToCombatantWithTriggers(target, carrier, 1, context);
        }
      }
    }
    if (showApplication) {
      await this.addStatusApplicationLog(context, target, status, applied, beforeStatuses);
      this.playStatusAppliedMotion(target, appliedStatus, context, afterStacks - beforeStacks);
    }
    this.syncPlayerFaintedPose(true);
    finishStatusVoice?.();
    return applied;
  }

  private async addStatusApplicationLog(
    context: Partial<BattleEventContext> | undefined,
    target: Player | Enemy,
    requestedStatus: StatusEffect,
    applied: StatusApplicationResult,
    beforeStatuses: ReadonlyMap<StatusEffect, number>,
  ): Promise<void> {
    if (!this.shouldLogStatusApplication(applied)) {
      return;
    }

    const eventContext = this.battleEventContext({
      source: context?.source ?? 'system',
      ...context,
    });
    const displayStatus = applied.appliedStatus ?? applied.upgradeTo ?? requestedStatus;
    if (this.statusApplicationCoveredByRemovalTransition(displayStatus, beforeStatuses)) {
      return;
    }

    const kind = statusNoticeKind(applied.upgradeFrom, displayStatus);
    this.addStatusApplicationFlavorEvent(eventContext, target, requestedStatus, applied);
    if (kind === 'important') {
      await this.wait(IMPORTANT_LOG_PAUSE_MS, true);
    }
  }

  private async consumeStatusWithNotice(target: Player | Enemy, status: StatusEffect, stacks = 1): Promise<void> {
    const before = new Map(target.statuses);
    target.consumeStatus(status, stacks);
    if (statusNoticeKind(status) === 'important') await this.notifyAutomaticStatusChanges(target, before);
  }

  private async notifyAutomaticStatusChanges(target: Player | Enemy, before: ReadonlyMap<StatusEffect, number>): Promise<void> {
    const changes = statusChanges(before, target.statuses);
    if (changes.length === 0) return;
    for (const { to } of changes) if (to) this.statusLabels?.add(target, to);
    this.updateHud();
    this.syncPlayerFaintedPose(true);
    this.refreshHandCardUsabilities();
    for (const { from, to } of changes) {
      const status = from ?? to!;
      const context = this.battleEventContext({
        source: 'status', sourceName: this.statusDisplayName(status),
        actor: target, target, statusOwner: target, status,
      });
      if (to) {
        await this.addStatusApplicationLog(context, target, to, {
          label: to, appliedStatus: to, changed: true,
          upgradeFrom: from, upgradeTo: from ? to : undefined,
        }, before);
        this.playStatusAppliedMotion(target, to, context, (target.statuses.get(to) ?? 0) - (before.get(to) ?? 0));
      } else if (from) {
        this.addStatusRemovalFlavorEvent(context, makeEffect('removeStatus', 'self', 0, { status: from }), from);
        this.playStatusRemovedMotion(target, from, context);
        if (statusNoticeKind(from) === 'important') await this.wait(IMPORTANT_LOG_PAUSE_MS, true);
      }
    }
  }

  private statusApplicationLogKind(status: StatusEffect): BattleLogKind {
    return statusNoticeKind(status);
  }

  private isIntrudedStatus(status: StatusEffect): boolean {
    return status === 'IntrudedA'
      || status === 'IntrudedV'
      || status === 'IntrudedM'
      || status === 'InsertA'
      || status === 'InsertV'
      || status === 'InsertM';
  }

  private isInfestedStatus(status: StatusEffect): boolean {
    return status === 'InfestedA_Slime' || status === 'InfestedV_Slime';
  }

  private canApplyEnemyBodyPartStatus(target: Enemy, status: StatusEffect): boolean {
    const bodyPartStatus = this.enemyBodyPartStatus(status);
    if (!bodyPartStatus) {
      return true;
    }

    if (bodyPartStatus.kind === 'insert') {
      if ((['InsertM', 'InsertV', 'InsertA'] as const).some(existing => target.hasStatus(existing))) return false;
      return !this.enemyHasBodyPartStatus(bodyPartStatus.part, ['insert', 'intruded']);
    }

    return !this.enemyHasBodyPartStatus(bodyPartStatus.part, ['insert']);
  }

  private enemyHasBodyPartStatus(part: EpDamagePart, kinds: ('insert' | 'intruded')[], exceptEnemy?: Enemy): boolean {
    return this.enemies.some((enemy) => (
      enemy !== exceptEnemy
      && !enemy.isDefeated
      && kinds.some((kind) => {
        const status = this.bodyPartStatusForKind(part, kind);
        return Boolean(status && enemy.hasStatus(status));
      })
    ));
  }

  private enemyBodyPartStatus(status: StatusEffect): { part: EpDamagePart; kind: 'insert' | 'intruded' } | undefined {
    if (status === 'InsertA') return { part: 'A', kind: 'insert' };
    if (status === 'InsertV') return { part: 'V', kind: 'insert' };
    if (status === 'InsertM') return { part: 'M', kind: 'insert' };
    if (status === 'IntrudedA') return { part: 'A', kind: 'intruded' };
    if (status === 'IntrudedV') return { part: 'V', kind: 'intruded' };
    if (status === 'IntrudedM') return { part: 'M', kind: 'intruded' };
    return undefined;
  }

  private bodyPartStatusForKind(part: EpDamagePart, kind: 'insert' | 'intruded'): StatusEffect | undefined {
    if (kind === 'insert') {
      if (part === 'A') return 'InsertA';
      if (part === 'V') return 'InsertV';
      if (part === 'M') return 'InsertM';
      return undefined;
    }

    if (part === 'A') return 'IntrudedA';
    if (part === 'V') return 'IntrudedV';
    if (part === 'M') return 'IntrudedM';
    return undefined;
  }

  private statusApplicationCoveredByRemovalTransition(
    appliedStatus: StatusEffect,
    beforeStatuses: ReadonlyMap<StatusEffect, number>,
  ): boolean {
    return Object.entries(STATUS_REMOVAL_TRANSITIONS).some(([fromStatus, toStatus]) => (
      toStatus === appliedStatus && (beforeStatuses.get(fromStatus as StatusEffect) ?? 0) > 0
    ));
  }

  private isArousalStatus(status: StatusEffect): boolean {
    return STATUS_DESCRIPTIONS[status]?.exclusiveGroup === 'arousal';
  }

  private applyExclusiveStatus(target: Player | Enemy, nextStatus: StatusEffect, group: string): StatusApplicationResult {
    if (target === this.player && this.player.arousalMark && group === 'arousal' && STATUS_DESCRIPTIONS[nextStatus].groupRank === 0) {
      nextStatus = 'Horny';
    }
    const currentStatus = this.highestStatusInGroup(target, group);
    if (currentStatus === nextStatus) {
      return {
        label: `${nextStatus} already active`,
        appliedStatus: nextStatus,
        changed: false,
      };
    }

    for (const [candidate, definition] of Object.entries(STATUS_DESCRIPTIONS) as [StatusEffect, StatusDefinition][]) {
      if (definition.exclusiveGroup === group) {
        target.statuses.delete(candidate);
      }
    }
    target.addStatus(nextStatus);
    const previousRank = currentStatus ? STATUS_DESCRIPTIONS[currentStatus].groupRank ?? 0 : 0;
    if (target === this.player && (STATUS_DESCRIPTIONS[nextStatus].groupRank ?? 0) > previousRank) {
      this.queueComboEvent({ kind: 'promotion', group });
    }
    return {
      label: nextStatus,
      appliedStatus: nextStatus,
      upgradeFrom: currentStatus && currentStatus !== nextStatus ? currentStatus : undefined,
      upgradeTo: currentStatus && currentStatus !== nextStatus ? nextStatus : undefined,
      changed: true,
    };
  }

  private highestStatusInGroup(target: Player | Enemy, group: string): StatusEffect | undefined {
    let selected: StatusEffect | undefined;
    let selectedRank = -1;
    for (const [status, stacks] of target.statuses.entries()) {
      const definition = STATUS_DESCRIPTIONS[status];
      if (stacks > 0 && definition?.exclusiveGroup === group && (definition.groupRank ?? 0) > selectedRank) {
        selected = status;
        selectedRank = definition.groupRank ?? 0;
      }
    }
    return selected;
  }

  private async selectRetainedCards(): Promise<Set<string>> {
    const relics = this.player.relicIds.map(id => RELIC_DEFINITIONS[id]).filter(relic => relic?.comboRules?.retainAtTurnEnd);
    const limit = relics.reduce((sum, relic) => sum + (relic.comboRules?.retainAtTurnEnd ?? 0), 0);
    if (!limit || !this.deck.hand.some(card => !card.definition.temporary)) return new Set();
    const overlay = new CardTacticsOverlay(this);
    this.cardTactics = overlay;
    this.settingsButtonBg?.setHoverColor(); this.settingsButtonBg?.disableInteractive();
    this.handSelectionEligible = card => !card.definition.temporary;
    this.hoveredCardUid = undefined;
    try {
      const selected = await this.waitForBattleUi(overlay.selectHand(toggle => {
        this.handSelection = uid => { const card = this.deck.hand.find(card => card.uid === uid); if (card && this.handSelectionEligible?.(card)) toggle(uid); };
        this.refreshHandCardUsabilities(); this.updateHandDepths();
      }, ids => { this.handSelectionUids = new Set(ids); this.refreshHandCardUsabilities(); }, { title: localize(CARD_TACTICS_UI.retain), limit }));
      if (selected.size) this.pulseRelicIcons(relics.map(relic => relic.id));
      return selected;
    } finally {
      overlay.destroy(); this.cardTactics = undefined; this.handSelection = undefined; this.handSelectionEligible = undefined;
      this.handSelectionUids.clear(); this.hoveredCardUid = undefined;
      this.refreshHandCardUsabilities(); this.updateHandDepths();
      if (this.settingsButtonBg?.active) this.settingsButtonBg.setInteractive({ useHandCursor: true });
      KeyboardNavigation.for(this).clearSelection();
    }
  }

  private async endTurn(): Promise<void> {
    if (!this.canEndTurn || this.isAnimating || this.isGameOver || this.tutorialTips?.active) {
      return;
    }

    this.isAnimating = true;
    this.setEndTurnEnabled(false);
    const keep = await this.selectRetainedCards();
    if (!this.sys.isActive()) return;
    this.isPlayerTurn = false;
    this.setTurnOverlayColor('enemy');
    this.setEndTurnEnabled(false);
    this.addBattleLogSpacing(0.5);
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.EnemyTurnStart, { source: 'system', actor: this.player });

    // Read the already displayed intents; preloading must not reroll enemy decisions.
    for (const view of this.enemyViews) {
      if (!view.enemy.isDefeated) this.prefetchPlayerPortraitEffects(this.enemyIntentEffectsInExecutionOrder(view.displayedIntent.effects), false);
    }
    this.discardHandWithAnimation(keep).then(() => {
      if (!this.isGameOver && !this.player.isDefeated && this.enemies.some(enemy => !enemy.isDefeated)) this.time.delayedCall(350, () => this.enemyAction());
      else if (this.player.isDefeated && !this.isGameOver) this.defeatPlayer();
    });
  }

  private async enemyAction(): Promise<void> {
    if (this.isGameOver) return;
    const actingViews = this.enemyViews.filter((view) => !view.enemy.isDefeated);
    if (actingViews.length === 0) {
      this.startNextTurn();
      return;
    }

    let soundHistory: IntentSoundHistory | undefined;
    for (const [index, view] of actingViews.entries()) {
      if (view.enemy.isDefeated) continue;
      const actionStart = this.time.now;
      this.voiceConnectionAdded = false;
      this.voice?.beginAction();
      if (index > 0) {
        this.addBattleLogSpacing(0.5);
      }

      this.selectEnemyByEnemy(view.enemy);
      const intent = this.enemy.currentIntent(this.player, this.enemies);
      view.displayedIntent = intent;
      this.prefetchPlayerPortraitEffects(this.enemyIntentEffectsInExecutionOrder(intent.effects), false);
      this.updateEnemySprite(view);
      this.updateEnemyClickArea(view);
      const actingEnemy = this.enemy;
      // Consume only turns already available for this action. Self-buffs begin with the next one.
      const statusesAtStart = [...actingEnemy.statuses.keys()];
      const intentContext = this.battleEventContext({
        source: 'enemyIntent',
        sourceName: this.combatantDisplayName(actingEnemy),
        sourceId: actingEnemy.definition.id,
        actor: actingEnemy,
        contactAtStart: new Set(actingEnemy.statuses.keys()),
        selectedEnemy: actingEnemy,
        intent,
        intentKey: intent.intentKey,
      });
      const addedFlavorKinds = this.addFlavorEvent(intent.flavors, FLAVOR_EVENTS.Enemy.Intent, intentContext);
      if (!addedFlavorKinds.has('narration')) {
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Enemy.IntentFallback, {
          ...intentContext,
          target: this.player,
          flavorValues: { intent: intent.label },
        });
      }
      this.deferEnemyIntentPreviewUpdates = true;
      const intentChancePassed = this.enemyIntentChancePassed(intent, intentContext);
      const cue = intentSound(actingEnemy.definition.id, intent.id, intentChancePassed);
      const choices = cue && typeof cue === 'object' && 'choices' in cue ? cue.choices : undefined;
      if (soundHistory?.choices !== choices) soundHistory = choices ? { choices } : undefined;
      const repeat = cue && intentChancePassed && intent.effects.some(effect =>
        effect.kind === 'status' && effect.target === 'player' && effect.status &&
        REPEAT_INTENT_UNTIL_APPLIED.includes(effect.status));
      const loop = intentChancePassed && typeof cue === 'string' ? SE_MIX[cue]?.intentLoop : undefined;
      if (!repeat && !loop) playSe(cue, 1, soundHistory);
      if (intent.chance !== undefined) {
        this.addFlavorEvent(intent.flavors, intentChancePassed ? FLAVOR_EVENTS.Effect.ChanceSuccess : FLAVOR_EVENTS.Effect.ChanceFailure, intentContext);
      }
      if (intentChancePassed) {
        // The impact is presented before this intent applies its guaranteed connection.
        if (this.voice) this.voiceConnectionAdded = intent.effects.some(effect =>
          effect.kind === 'status' && effect.target === 'self' && effect.status !== undefined &&
          (effect.chance ?? 1) === 1 && !effect.targetConditions?.length &&
          !!this.enemyBodyPartStatus(effect.status) && !actingEnemy.hasStatus(effect.status) &&
          this.canApplyEnemyBodyPartStatus(actingEnemy, effect.status));
        const stop = loop && typeof cue === 'string' ? loopIntentSe(cue, loop)
          : repeat && cue ? repeatSe(cue, (ms, next) => this.time.delayedCall(ms, next), soundHistory) : undefined;
        this.intentAudio = stop ? { stop, untilApplied: !loop } : undefined;
        try {
          await this.executeEffects(this.enemyIntentEffectsInExecutionOrder(intent.effects), intentContext);
        } finally {
          // Stop the action loop or any unfinished status repeats before the next actor.
          if (stop && this.intentAudio?.stop === stop) {
            stop();
            this.intentAudio = undefined;
          }
        }
      } else {
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Enemy.IntentFailed, {
          ...intentContext,
          target: this.player,
          flavorValues: { intent: intent.label },
        });
      }

      for (const status of statusesAtStart) {
        if (STATUS_DESCRIPTIONS[status].consumeEachTurn && actingEnemy.hasStatus(status)) {
          await this.consumeStatusWithNotice(actingEnemy, status);
        }
      }
      actingEnemy.clearSpecialIntent();

      const actingEnemyDefeated = actingEnemy.isDefeated;
      if (!actingEnemyDefeated) {
        actingEnemy.advanceIntent(intent, this.player, this.enemies);
      }
      this.deferEnemyIntentPreviewUpdates = false;
      this.updateHud();

      if (this.player.isDefeated) {
        this.defeatPlayer();
        return;
      }

      if (await this.presentDefeatedEnemies()) return;
      const anotherEnemyWillAct = actingViews.slice(index + 1).some(next => !next.enemy.isDefeated);
      if (anotherEnemyWillAct) {
        const remaining = BATTLE_ACTION_TIMING.minStartIntervalMs - (this.time.now - actionStart);
        if (remaining > 0) await this.wait(remaining);
      } else if (!actingEnemyDefeated) {
        await this.wait(220);
      }
    }

    this.selectNextAliveEnemy();

    this.time.delayedCall(650, () => this.startNextTurn());
    this.voice?.endAction();
    this.voiceConnectionAdded = false;
  }

  private async startNextTurn(): Promise<void> {
    this.isPlayerTurn = true;
    await this.startTurnCounters();
    this.setTurnOverlayColor('player');
    this.setHandInputLocked(true);
    this.addBattleLogSpacing(0.5);
    this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.PlayerTurnStart, { source: 'system', actor: this.player });
    this.resetRecentOrgasmsIfNoAftershocksAtTurnStart();
    const beforeTurnStatuses = new Map(this.player.statuses);
    const recoveryBlocked = await this.startPlayerTurnRecovery();
    await this.notifyAutomaticStatusChanges(this.player, beforeTurnStatuses);
    this.showEnergyRecoveryBlocked(recoveryBlocked);
    this.syncPlayerEpReserveAfterTurnRecovery();
    this.updateHud();
    await this.runTurnStartHooks();
    await this.finishPlayerTurnStart();
  }

  private canContinueAfterPlayerEffects(): boolean {
    if (this.isGameOver || !this.sys.isActive()) return false;
    if (!this.player.isDefeated) return true;
    this.defeatPlayer();
    return false;
  }

  private async finishPlayerTurnStart(): Promise<void> {
    if (!this.canContinueAfterPlayerEffects() || await this.presentDefeatedEnemies()) return;
    this.clearPlayerBlockAfterTurnStartHooks();
    this.addBindingIntentWarnings();
    if (!await this.runBeforeDrawEvents()) return;
    if (turnStartDrawAllowed(this.player)) await this.drawCards(TURN_START_DRAW_COUNT, true);
    if (!this.canContinueAfterPlayerEffects() || await this.presentDefeatedEnemies()) return;
    await this.runPlayerActionStartHooks();
    if (!this.canContinueAfterPlayerEffects() || await this.presentDefeatedEnemies()) return;
    this.setHandInputLocked(false);
    this.isAnimating = false;
    this.setEndTurnEnabled(true);
    playSe('turnStart');
    this.updateHud();
    this.addPlayerActionReadySpacing();
    this.rememberTurnStart();
  }

  private flashEnemy(enemy = this.enemy): void {
    const view = this.enemyViewFor(enemy);
    if (!view) {
      return;
    }

    const duration = 55;
    const repeat = 2;
    this.cancelEnemyHitColorReset(view.body);
    this.setEnemyBodyHitColor(view.body);
    // Connection/status movement may destroy the shake tween without callbacks.
    // Restore the tint independently, and let a new hit restart its lifetime.
    const timer = this.time.delayedCall(duration * 2 * (repeat + 1), () => {
      if (this.enemyHitColorTimers.get(view.body) !== timer) return;
      this.enemyHitColorTimers.delete(view.body);
      if (view.body.active && !enemy.isDefeated) this.restoreEnemyBodyColor(view.body);
    });
    this.enemyHitColorTimers.set(view.body, timer);
    this.tweens.add({
      targets: view.area,
      x: view.area.x + 12,
      duration,
      yoyo: true,
      repeat,
      onComplete: () => {
        view.area.setX(view.baseX);
        if (view.enemy === this.enemy) {
          this.updateReticlePosition();
        }
      },
    });
  }

  private cancelEnemyHitColorReset(body: EnemyView['body']): void {
    this.enemyHitColorTimers.get(body)?.remove(false);
    this.enemyHitColorTimers.delete(body);
  }

  private setEnemyBodyHitColor(body: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite): void {
    if (body instanceof Phaser.GameObjects.Sprite) {
      body.setTint(0xff4657);
      return;
    }

    body.setFillStyle(0xff4657);
  }

  private restoreEnemyBodyColor(body: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite): void {
    if (body instanceof Phaser.GameObjects.Sprite) {
      body.clearTint();
      return;
    }

    body.setFillStyle(0x8a414d);
  }

  private flashPlayer(): void {
    const release = this.beginPlayerPortraitFactor('HPdamage');
    void Promise.all([this.playerPortraitFlash.damage(), this.wait(550)]).finally(release);
    void this.playerTrembleMotion();
  }

  /** HP-hit movement only: no flash, damage or HPdamage portrait factor. */
  private playerTrembleMotion(distance = 12, duration = 55, repeat = 4, skip?: PresentationSkip): Promise<void> {
    return new Promise(resolve => {
      const tween = this.tweens.add({
        targets: this.playerArea,
        x: this.playerArea.x - distance,
        duration,
        yoyo: true,
        repeat,
        onComplete: () => {
          this.playerArea.setX(PLAYER_VISUAL_X);
          resolve();
        },
        onStop: () => resolve(),
      });
      skip?.track(tween);
    });
  }

  private playerHeadTouchMotion(): Promise<void> {
    const baseY = this.playerEntranceArea.y;
    return new Promise(resolve => {
      this.tweens.add({
        targets: this.playerEntranceArea,
        y: baseY + PORTRAIT_TOUCH.headSink.distance,
        duration: PORTRAIT_TOUCH.headSink.duration,
        ease: 'Sine.easeOut',
        yoyo: true,
        onComplete: () => { this.playerEntranceArea.setY(baseY); resolve(); },
        onStop: () => { this.playerEntranceArea.setY(baseY); resolve(); },
      });
    });
  }

  private playerEpDamageMotion(context: BattleEventContext): void {
    if (this.contextHasPlayerHpDamage(context)) {
      return;
    }

    const release = this.beginPlayerPortraitFactor('EPdamage');
    this.sideSwayMotion(this.playerArea, PLAYER_VISUAL_X, 30, 100);
    this.time.delayedCall(370, release);
  }

  private enemyEpDamageMotion(enemy: Enemy, context: BattleEventContext): void {
    if (this.contextHasEnemyHpDamage(context, enemy)) {
      return;
    }

    const view = this.enemyViewFor(enemy);
    if (!view) {
      return;
    }

    this.sideSwayMotion(view.area, view.baseX, 24, 100);
  }

  private contextHasPlayerHpDamage(context: BattleEventContext): boolean {
    const effects = context.card?.effects ?? context.intent?.effects ?? [];
    return effects.some((effect) => effect.kind === 'hpDamage'
      && effect.amount > 0
      && (effect.target === 'player' || (effect.target === 'self' && context.actor === this.player)));
  }

  private contextHasEnemyHpDamage(context: BattleEventContext, enemy: Enemy): boolean {
    const effects = context.card?.effects ?? context.intent?.effects ?? [];
    return effects.some((effect) => effect.kind === 'hpDamage'
      && effect.amount > 0
      && (
        (effect.target === 'selectedEnemy' && context.selectedEnemy === enemy)
        || effect.target === 'allEnemies'
        || (effect.target === 'self' && context.actor === enemy)
        || (effect.target === 'triggerEnemy' && context.triggerEnemy === enemy)
      ));
  }

  private playStatusAppliedMotion(
    target: Player | Enemy,
    status: StatusEffect,
    context?: Partial<BattleEventContext>,
    addedStacks = 1,
  ): void {
    if (status === 'TurnedOn' && target === this.player) {
      const intensity = context?.flavorValues?.portraitSigilIntensity;
      this.portraitSigil?.play(typeof intensity === 'number' ? intensity : 1);
    }
    const visual = statusApplicationVisual(STATUS_DESCRIPTIONS[status], target instanceof Enemy ? 'enemy' : 'player', addedStacks);
    if (visual) {
      const x = target instanceof Enemy ? this.enemyEffectX(target) : PLAYER_EFFECT_X;
      const y = target instanceof Enemy ? this.enemyEffectY(target) : this.playerEffectY();
      if (visual.effect === 'love') playSe(visual.count >= 4 ? 'loveMany' : 'love');
      if (visual.effect === 'blackLove') playSe('blackLove');
      playSpriteEffect(this, DAMAGE_SPRITE_EFFECTS[visual.effect], x, y, 1, visual.count);
    }
    if (status === 'Charm' && target instanceof Enemy) {
      this.playEnemyStatusSway(target);
      return;
    }

    if (this.isIntrudedStatus(status) || this.isInfestedStatus(status)) {
      this.playPairedStatusSway(target, context);
    }
  }

  private playStatusRemovedMotion(
    target: Player | Enemy,
    status: StatusEffect,
    context?: Partial<BattleEventContext>,
  ): void {
    if (this.isIntrudedStatus(status)) {
      this.playPairedStatusSway(target, context);
    }
  }

  private playPairedStatusSway(target: Player | Enemy, context?: Partial<BattleEventContext>): void {
    this.sideSwayMotion(this.playerArea, PLAYER_VISUAL_X, 20, 120);

    const enemy = target instanceof Enemy
      ? target
      : context?.triggerEnemy ?? (context?.actor instanceof Enemy ? context.actor : undefined) ?? context?.selectedEnemy;
    if (enemy) {
      this.playEnemyStatusSway(enemy);
    }
  }

  private playEnemyStatusSway(enemy: Enemy): void {
    const view = this.enemyViewFor(enemy);
    if (!view) {
      return;
    }

    this.sideSwayMotion(view.area, view.baseX, 20, 120);
  }

  private sideSwayMotion(target: Phaser.GameObjects.Components.Transform, baseX: number, distance: number, duration: number): void {
    this.tweens.killTweensOf(target);
    this.tweens.add({
      targets: target,
      x: baseX + distance,
      duration,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: target,
          x: baseX - distance,
          duration,
          ease: 'Sine.easeInOut',
          onComplete: () => {
            this.tweens.add({
              targets: target,
              x: baseX + distance * 0.55,
              duration: Math.round(duration * 0.85),
              ease: 'Sine.easeInOut',
              onComplete: () => {
                this.tweens.add({
                  targets: target,
                  x: baseX,
                  duration: Math.round(duration * 0.85),
                  ease: 'Sine.easeOut',
                  onComplete: () => {
                    target.setX(baseX);
                    this.updateReticlePosition();
                  },
                });
              },
            });
          },
        });
      },
    });
  }

  private enemyHpAttackMotion(): void {
    const restoreAttackAnimationSpeed = this.boostEnemyAttackAnimationSpeed();
    this.tweens.add({
      targets: this.enemyArea,
      x: this.enemyArea.x - 32,
      duration: 120,
      ease: 'Sine.easeOut',
      yoyo: true,
      onComplete: () => {
        restoreAttackAnimationSpeed();
        this.enemyArea.setX(this.currentEnemyView()?.baseX ?? this.enemyArea.x);
        this.updateReticlePosition();
      },
    });
  }

  private enemyEpAttackMotion(): () => void {
    const restoreAttackAnimationSpeed = this.boostEnemyAttackAnimationSpeed();
    this.tweens.add({
      targets: this.enemyArea,
      y: this.enemyArea.y - 14,
      duration: 70,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        this.enemyArea.setY(this.currentEnemyView()?.baseY ?? this.enemyArea.y);
        this.updateReticlePosition();
      },
    });
    return restoreAttackAnimationSpeed;
  }

  private boostEnemyAttackAnimationSpeed(): () => void {
    const view = this.currentEnemyView();
    const body = view?.body;
    const attackTimeScale = view?.visual?.attackAnimationTimeScale;
    if (!view || !(body instanceof Phaser.GameObjects.Sprite) || attackTimeScale === undefined) {
      return () => undefined;
    }

    const enemy = view.enemy;
    const currentBoostCount = this.enemyAttackAnimationBoostCounts.get(enemy) ?? 0;
    if (currentBoostCount === 0) {
      this.enemyAttackAnimationOriginalTimeScales.set(enemy, body.anims.timeScale);
    }
    this.enemyAttackAnimationBoostCounts.set(enemy, currentBoostCount + 1);
    body.anims.timeScale = attackTimeScale;

    let restored = false;
    return () => {
      if (restored) {
        return;
      }
      restored = true;
      const boostCount = this.enemyAttackAnimationBoostCounts.get(enemy) ?? 0;
      if (boostCount > 1) {
        this.enemyAttackAnimationBoostCounts.set(enemy, boostCount - 1);
        return;
      }

      this.enemyAttackAnimationBoostCounts.delete(enemy);
      body.anims.timeScale = this.enemyAttackAnimationOriginalTimeScales.get(enemy) ?? 1;
      this.enemyAttackAnimationOriginalTimeScales.delete(enemy);
    };
  }

  private currentEnemyView(): EnemyView | undefined {
    return this.enemyViews[this.selectedEnemyIndex];
  }

  private enemyEffectX(enemy = this.enemy): number {
    const view = this.enemyViewFor(enemy) ?? this.currentEnemyView();
    return view ? view.baseX + view.effectOffsetX : 910;
  }

  private enemyEffectY(enemy = this.enemy): number {
    const view = this.enemyViewFor(enemy) ?? this.currentEnemyView();
    return view ? view.baseY + view.effectOffsetY : 300;
  }

  private enemyViewFor(enemy: Enemy): EnemyView | undefined {
    return this.enemyViews.find((view) => view.enemy === enemy);
  }

  private healingEffect(): void {
    for (let i = 0; i < 12; i += 1) {
      const x = PLAYER_EFFECT_X + Phaser.Math.Between(-85, 85);
      const y = this.playerEffectY() + Phaser.Math.Between(-70, 90);
      const cross = this.add.text(x, y, '+', {
        fontFamily: BATTLE_EFFECT_FONT,
        fontSize: `${Phaser.Math.Between(80, 120)}px`,
        fontStyle: 'bold',
        color: '#6df090',
      });
      ignorePortraitHoverOcclusion(cross);
      cross.setOrigin(0.5);
      cross.setDepth(1200);
      this.tweens.add({
        targets: cross,
        y: y - Phaser.Math.Between(82, 140),
        alpha: 0,
        duration: Phaser.Math.Between(720, 1050),
        delay: i * 35,
        ease: 'Sine.easeOut',
        onComplete: () => cross.destroy(),
      });
    }
  }

  private hpDrainEffect(fromX: number, fromY: number, toX: number, toY: number): Promise<void> {
    return Promise.all(Array.from({ length: 7 }, (_, i) => new Promise<void>(resolve => {
      const plus = this.add.text(fromX + Phaser.Math.Between(-34, 34), fromY + Phaser.Math.Between(-34, 34), '+', {
        fontFamily: GAME_FONT,
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#70f29a',
      });
      ignorePortraitHoverOcclusion(plus);
      plus.setOrigin(0.5);
      plus.setDepth(1450);
      const finish = () => { this.events.off('shutdown', finish); plus.destroy(); resolve(); };
      this.events.once('shutdown', finish);
      this.tweens.add({
        targets: plus,
        x: toX + Phaser.Math.Between(-44, 44),
        y: toY + Phaser.Math.Between(-54, 28),
        scale: 1.35,
        alpha: 0,
        duration: 700,
        delay: i * 70,
        ease: 'Sine.easeInOut',
        onComplete: finish,
      });
    }))).then(() => {});
  }

  private legacyHpAbsorbEffect(): void {
    for (let i = 0; i < 7; i += 1) {
      const heart = this.add.text(910 + Phaser.Math.Between(-34, 34), 300 + Phaser.Math.Between(-34, 34), '♥', {
        fontFamily: GAME_FONT,
        fontSize: '44px',
        fontStyle: 'bold',
        color: '#70f29a',
      });
      ignorePortraitHoverOcclusion(heart);
      heart.setOrigin(0.5);
      heart.setDepth(1450);
      this.tweens.add({
        targets: heart,
        x: PLAYER_EFFECT_X + Phaser.Math.Between(-44, 44),
        y: this.playerEffectY() + Phaser.Math.Between(-54, 28),
        scale: 1.35,
        alpha: 0,
        duration: 700,
        delay: i * 70,
        ease: 'Sine.easeInOut',
        onComplete: () => heart.destroy(),
      });
    }
  }

  private flashOrgasm(
    target: Phaser.GameObjects.Container,
    body: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite,
    restoreColor: number,
    flashCount = ORGASM_BASE_FLASH_COUNT,
  ): Promise<void> {
    this.cancelEnemyHitColorReset(body);
    this.setCombatantBodyOrgasmColor(body);
    return new Promise((resolve) => {
      let settled = false;
      const settle = () => {
        if (settled) {
          return;
        }
        settled = true;
        target.setAlpha(1);
        this.restoreCombatantBodyColor(body, restoreColor);
        resolve();
      };

      this.tweens.add({
        targets: target,
        alpha: 0.45,
        duration: ORGASM_FLASH_STEP_DURATION,
        yoyo: true,
        repeat: Math.max(0, flashCount - 1),
        onComplete: settle,
        onStop: settle,
      });
    });
  }

  private setCombatantBodyOrgasmColor(body: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite): void {
    if (body instanceof Phaser.GameObjects.Sprite) {
      body.setTint(0xff73b8);
      return;
    }

    body.setFillStyle(0xff73b8);
  }

  private restoreCombatantBodyColor(body: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Sprite, restoreColor: number): void {
    if (body instanceof Phaser.GameObjects.Sprite) {
      body.clearTint();
      return;
    }

    body.setFillStyle(restoreColor);
  }

  private nextPlayerEpRecoveryValue(): number {
    const maxEp = this.playerEffectiveMaxEp();
    const reserveStep = Math.max(1, Math.floor(maxEp * 0.1));
    const reserveCap = Math.floor(maxEp * 0.9);
    return Math.min(reserveCap, this.playerEpReserveValue + reserveStep);
  }

  private setEpFillImmediate(bars: HudBars, ep: number, maxEp: number, preserveFlash = false): void {
    if (!preserveFlash) {
      this.tweens.killTweensOf(bars.epFill);
      bars.epFill.setFillStyle(EP_FILL_COLOR);
      bars.epFill.setAlpha(1);
    }
    bars.epFill.displayWidth = BAR_WIDTH * Phaser.Math.Clamp(ep / maxEp, 0, 1);
  }

  private protectEpFillTween(bars: HudBars): () => void {
    if (bars === this.playerBars) {
      this.playerEpFillProtectionCount += 1;
      return () => {
        this.playerEpFillProtectionCount = Math.max(0, this.playerEpFillProtectionCount - 1);
      };
    }

    this.enemyEpFillProtectionCount += 1;
    return () => {
      this.enemyEpFillProtectionCount = Math.max(0, this.enemyEpFillProtectionCount - 1);
    };
  }

  private isEpFillTweenProtected(bars: HudBars): boolean {
    return bars === this.playerBars
      ? this.playerOrgasmBarOverride || this.playerEpFillProtectionCount > 0
      : this.enemyOrgasmBarOverride || this.enemyEpFillProtectionCount > 0;
  }

  private flashEpFill(bars: HudBars, flashCount = ORGASM_BASE_FLASH_COUNT, step = ORGASM_FLASH_STEP_DURATION, skip?: PresentationSkip): Promise<void> {
    const releaseProtection = this.protectEpFillTween(bars);
    this.tweens.killTweensOf(bars.epFill);
    bars.epFill.setFillStyle(0xffd1ea);
    bars.epFill.setAlpha(1);
    const pulse = () => bars.ribbon.beginFlash(flashCount === 1 && step === ORGASM_FLASH_STEP_DURATION ? 'single' : 'normal');
    pulse();

    return new Promise((resolve) => {
      let settled = false;
      const settle = () => {
        if (settled) {
          return;
        }
        settled = true;
        bars.epFill.setAlpha(1);
        bars.epFill.setFillStyle(EP_FILL_COLOR);
        releaseProtection();
        resolve();
      };

      const tween = this.tweens.add({
        targets: bars.epFill,
        alpha: 0.35,
        duration: step,
        yoyo: true,
        repeat: Math.max(0, flashCount - 1),
        onRepeat: pulse,
        onComplete: settle,
        onStop: settle,
      });
      skip?.track(tween);
    });
  }

  private setPlayerEpReserveWidth(width: number): void {
    const clampedWidth = Phaser.Math.Clamp(width, 0, BAR_WIDTH);
    this.playerBars.epReserveFill.setScale(clampedWidth / BAR_WIDTH, 1);
  }

  private setPlayerEpReserveValue(value: number, maxEp: number, animate: boolean): void {
    this.playerEpReserveValue = Phaser.Math.Clamp(value, 0, maxEp);
    this.refreshPlayerPortrait();
    const targetWidth = BAR_WIDTH * Phaser.Math.Clamp(this.playerEpReserveValue / maxEp, 0, 1);

    if (!animate) {
      this.setPlayerEpReserveWidth(targetWidth);
      return;
    }

    this.playerEpReserveOverride = true;
    const state = { width: this.playerBars.epReserveFill.scaleX * BAR_WIDTH };
    this.tweens.add({
      targets: state,
      width: targetWidth,
      duration: 500,
      ease: 'Sine.easeOut',
      onUpdate: () => this.setPlayerEpReserveWidth(state.width),
      onComplete: () => {
        this.setPlayerEpReserveWidth(targetWidth);
        this.playerEpReserveOverride = false;
      },
    });
  }

  private animatePlayerEpReserveTo(value: number, maxEp: number, duration: number, skip?: PresentationSkip): Promise<void> {
    this.playerEpReserveOverride = true;
    this.playerEpReserveValue = Phaser.Math.Clamp(value, 0, maxEp);
    this.refreshPlayerPortrait();
    const targetWidth = BAR_WIDTH * Phaser.Math.Clamp(this.playerEpReserveValue / maxEp, 0, 1);
    const state = { width: this.playerBars.epReserveFill.scaleX * BAR_WIDTH };

    return new Promise((resolve) => {
      let settled = false;
      const settle = () => {
        if (settled) {
          return;
        }
        settled = true;
        this.setPlayerEpReserveWidth(targetWidth);
        this.playerEpReserveOverride = false;
        resolve();
      };

      const tween = this.tweens.add({
        targets: state,
        width: targetWidth,
        duration,
        ease: 'Sine.easeInOut',
        onUpdate: () => this.setPlayerEpReserveWidth(state.width),
        onComplete: settle,
        onStop: settle,
      });
      skip?.track(tween);
    });
  }

  private createEncounterEnemies(encounterThreat: number): Enemy[] {
    const savedDefinitions = RUN_STATE.encounterEnemyIds
      .map((id) => ENEMY_DEFINITIONS[id])
      .filter((definition): definition is EnemyDefinition => Boolean(definition));
    const definitions = savedDefinitions.length > 0 ? savedDefinitions : this.chooseEncounterEnemies(encounterThreat);
    setCurrentEncounterEnemyIds(definitions.map((definition) => definition.id),
      savedDefinitions.length ? RUN_STATE.encounterThreat ?? encounterThreat : encounterThreat);
    // Remember the actual formation and seed after rolling the encounter, before battle-start effects.
    if (!this.resumeState && !RUN_STATE.eventBattleId) {
      RUN_SAVES.battleOrigin = { run: snapshotRunState(), seed: this.rngState };
    }
    return definitions.map((definition) => new Enemy(definition, this.battleRandom));
  }

  private chooseEncounterEnemies(totalThreat: number): EnemyDefinition[] {
    const pool = encounterPool(Object.values(ENEMY_DEFINITIONS), RUN_STATE.stage, totalThreat, ENCOUNTER_RULES, previousEncounter());
    const selected = pool.roll(() => this.battleRandom());
    return selected.length ? selected : [ENEMY_DEFINITIONS.grunt];
  }

  private animateEpFillTo(
    bars: HudBars,
    ep: number,
    maxEp: number,
    owner: 'player' | 'enemy',
    duration: number,
    preserveFlash = false,
    hearts?: EpHeartFlight & { damage: number; originKeys?: readonly string[] },
    peakHit?: symbol,
    holdRecovery = false,
  ): Promise<void> {
    const playback = owner === 'player' ? this.peakPlayback : undefined;
    if (playback?.finished) {
      this.setEpFillImmediate(bars, ep, maxEp);
      return Promise.resolve();
    }
    const burst = this.orgasmPresentation;
    if (burst && hearts) {
      const limit = (hearts.partCount ?? 1) > 1 ? EP_HEART_EFFECT.multiPartMaxCount : EP_HEART_EFFECT.singlePartMaxCount;
      hearts.origins.forEach((origin, i) => {
        const count = hearts.countsPerOrigin?.[i] ?? hearts.countPerOrigin;
        const key = hearts.originKeys?.[i] ?? 'enemy';
        const splitBreast = (key === 'B1' || key === 'B2') && hearts.originKeys?.includes(key === 'B1' ? 'B2' : 'B1');
        const maximum = splitBreast ? Math.ceil(limit / 2) : limit;
        if (count > 0) burst.sum(bars, 'hearts:' + key, count, total => {
          void flyEpHearts(this, { origins: [origin], countPerOrigin: Math.min(total, maximum), destination: hearts.destination, silent: hearts.silent });
        });
      });
      this.setEpFillImmediate(bars, ep, maxEp, true);
      return Promise.resolve();
    }
    if (owner === 'enemy') bars.ribbon.cancelEnemyRelease();
    if (owner === 'player') {
      this.playerOrgasmBarOverride = true;
    } else {
      this.enemyOrgasmBarOverride = true;
    }

    if (!preserveFlash) {
      this.tweens.killTweensOf(bars.epFill);
    }
    if (hearts) void flyEpHearts(this, hearts);
    const contract = owner === 'player' && (holdRecovery || ep >= maxEp) && !preserveFlash;
    const hit = ep < maxEp && !preserveFlash ? hearts?.damage ?? 0 : 0;
    return new Promise((resolve) => {
      let settled = false;
      const settle = () => {
        if (settled) {
          return;
        }
        settled = true;
        if (contract) bars.ribbon.peakRise(0);
        if (hit) bars.ribbon.damageRise(0, hit);
        if (owner === 'player') {
          this.playerOrgasmBarOverride = false;
        } else {
          this.enemyOrgasmBarOverride = false;
        }
        resolve();
      };

      const targetWidth = BAR_WIDTH * Phaser.Math.Clamp(ep / maxEp, 0, 1);
      const batchSkip = playback?.inBatch ? playback.phase() : undefined;
      if (peakHit && this.voice) {
        const from = bars.epFill.displayWidth;
        const head = this.tweens.add({
          targets: bars.epFill,
          displayWidth: from + (targetWidth - from) * Math.SQRT1_2,
          duration: duration / 2,
          ease: peakRiseHead,
          onUpdate: (tween: Phaser.Tweens.Tween) => bars.ribbon.peakRise(tween.data[0].progress, 'head'),
          onStop: settle,
          onComplete: () => {
            if (batchSkip?.skipped) {
              bars.epFill.displayWidth = targetWidth;
              settle();
              return;
            }
            const untilCore = isControlKeyHeld() || playback?.single ? 0 : this.voice?.peakTiming(peakHit)?.start ?? 0;
            const tail = peakRiseTail(duration / 2, untilCore, EP_HEART_EFFECT.travelDuration);
            const skip = tail.extra > 0 ? playback?.phase(true) ?? this.beginSkip(true) : batchSkip;
            const tween = this.tweens.add({
              targets: bars.epFill, displayWidth: targetWidth,
              duration: tail.duration, ease: tail.ease,
              onUpdate: (tween: Phaser.Tweens.Tween) => bars.ribbon.peakRise(tween.data[0].progress, tail),
              onComplete: () => {
                bars.epFill.displayWidth = targetWidth;
                if (skip?.skipped) bars.ribbon.skipEpHistory();
                skip?.close();
                settle();
              },
              onStop: () => { skip?.close(); settle(); },
            });
            skip?.track(tween);
          },
        });
        batchSkip?.track(head);
        return;
      }
      const tween = this.tweens.add({
        targets: bars.epFill,
        displayWidth: targetWidth,
        duration,
        ease: 'Sine.easeOut',
        onUpdate: contract ? (tween: Phaser.Tweens.Tween) => bars.ribbon.peakRise(tween.data[0].progress)
          : hit ? (tween: Phaser.Tweens.Tween) => bars.ribbon.damageRise(tween.data[0].progress, hit) : undefined,
        onComplete: () => { bars.epFill.displayWidth = targetWidth; settle(); },
        onStop: settle,
      });
      batchSkip?.track(tween);
    });
  }

  private wait(duration: number, pauseOverflowStarts = false): Promise<void> {
    const resume = pauseOverflowStarts ? this.playerBars?.ribbon.pauseOverflowStarts() : undefined;
    const playback = this.peakPlayback;
    if (playback?.inBatch) return playback.phase().wait(duration).finally(() => resume?.());
    return new Promise<void>((resolve) => {
      this.time.delayedCall(duration, resolve);
    }).finally(() => resume?.());
  }

  private async runTurnStartHooks(): Promise<void> {
    this.retainPlayerBlockThisTurn = false;
    for (const [status, stacks] of [...this.player.statuses]) {
      if (stacks <= 0) continue;
      const { idleOrgasmsRule: rule, spreadRule } = STATUS_DESCRIPTIONS[status];
      if (spreadRule?.checkAtTurnStart) {
        for (const enemy of this.enemies) {
          if (!enemy.isDefeated && !enemy.hasStatus(status) && spreadRule.appliedStatuses?.some(id => enemy.hasStatus(id))) {
            await this.applyStatusToCombatantWithTriggers(enemy, status, 1, { source: 'status', status });
          }
        }
      }
      if (rule && this.statusRuntime.hadNoOrgasms(rule.turns)) {
        const applied = rule.statusGroup ? raisedGroupStatus(this.player.statuses, rule.statusGroup, rule.stacks) : rule.status;
        if (applied) await this.applyStatusToCombatantWithTriggers(this.player, applied, rule.statusGroup ? 1 : rule.stacks, { source: 'status', status });
      }
    }
    await this.applyRelicTriggerBatch(idleOrgasmRelicApplications(this.player, this.statusRuntime).map(({ relic, rule }) => ({
        relic,
        trigger: { timing: EFFECT_TIMINGS.TurnStart, effects: [makeEffect('status', 'player', rule.stacks, { status: rule.status, statusGroup: rule.statusGroup })] },
      })));
    await this.runStatusTriggersForTiming(EFFECT_TIMINGS.TurnStart, { player: this.player });

    await this.applyRelicTriggerBatch(this.relicTriggersForTiming(EFFECT_TIMINGS.TurnStart));
  }

  private clearPlayerBlockAfterTurnStartHooks(): void {
    if (!this.retainPlayerBlockThisTurn) {
      this.player.block = 0;
    }
    this.retainPlayerBlockThisTurn = false;
    this.updateHud();
  }

  private addBindingIntentWarnings(): void {
    if (this.player.hasStatus('Bound')) {
      return;
    }

    for (const view of this.enemyViews) {
      if (view.enemy.isDefeated) {
        continue;
      }

      const intent = view.enemy.currentIntent(this.player, this.enemies);
      if (!this.intentAppliesPlayerStatus(intent, 'Bound')) {
        continue;
      }

      const context = this.battleEventContext({
        source: 'enemyIntent',
        sourceName: this.combatantDisplayName(view.enemy),
        sourceId: view.enemy.definition.id,
        actor: view.enemy,
        selectedEnemy: view.enemy,
        intent,
        intentKey: intent.intentKey,
      });
      const addedKinds = this.addFlavorEvent(intent.flavors, FLAVOR_EVENTS.Enemy.IntentWarning, context);
      if (!addedKinds.has('narration')) {
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Enemy.IntentWarning, context);
      }
    }
  }

  private intentAppliesPlayerStatus(intent: EnemyIntent, status: StatusEffect): boolean {
    return intent.effects.some((effect) => effect.kind === 'status' && effect.target === 'player' && effect.status === status);
  }

  private async runPlayerActionStartHooks(): Promise<void> {
    const context = { player: this.player };
    for (const entry of this.statusTriggersForTiming(EFFECT_TIMINGS.PlayerActionStart, context)) {
      if (entry.owner !== this.player && entry.owner.isDefeated) continue;
      await this.applyStatusTriggerEffects(entry, context);
      if (!this.player.isDefeated && await this.presentDefeatedEnemies()) break;
    }
    this.updateHud();
  }

  private async runStatusTriggersForTiming(
    timing: EffectTiming,
    context: Partial<BattleEventContext> = {},
    options: StatusTriggerRunOptions = {},
  ): Promise<string[]> {
    const messages: string[] = [];
    for (const entry of this.statusTriggersForTiming(timing, context)) {
      messages.push(...await this.applyStatusTriggerEffects(entry, context, options));
    }
    return messages;
  }

  private createPurgeCardDefinitionForEnemy(enemy: Enemy, status: StatusEffect): CardDefinition {
    const view = this.enemyViewFor(enemy);
    const targetName = view?.displayName ?? localize(enemy.definition.name);
    const epDamageParts = this.normalizedEpDamageParts(STATUS_DESCRIPTIONS[status]?.epDamageParts);
    const relatedIntrusionPart = this.relatedIntrusionPartForEnemy(enemy);
    return {
      ...CARD_DEFINITIONS.purge,
      name: this.removalCardNameForParts(CARD_DEFINITIONS.purge, epDamageParts),
      effects: CARD_DEFINITIONS.purge.effects.map((effect) => effect.kind === 'epDamage' && effect.target === 'player'
        ? { ...effect, epDamageParts }
        : effect),
      relatedEnemyName: this.combatantDisplayNames(enemy),
      relatedIntrusionPart,
      purgeTargetName: targetName,
      purgeStatus: status,
      flavors: {
        ...CARD_DEFINITIONS.purge.flavors,
        [FLAVOR_EVENTS.Card.Play]: [
          ...(CARD_DEFINITIONS.purge.flavors?.[FLAVOR_EVENTS.Card.Play] ?? []),
          ...this.purgeCardPlayFlavors(status),
        ],
      },
    };
  }

  private createPulloutCardDefinitionForEnemy(enemy: Enemy, status: StatusEffect): CardDefinition {
    const view = this.enemyViewFor(enemy);
    const targetName = view?.displayName ?? localize(enemy.definition.name);
    const epDamageParts = this.normalizedEpDamageParts(STATUS_DESCRIPTIONS[status]?.epDamageParts);
    const relatedIntrusionPart = this.relatedIntrusionPartForEnemy(enemy);
    return {
      ...CARD_DEFINITIONS.pullout,
      name: this.removalCardNameForParts(CARD_DEFINITIONS.pullout, epDamageParts),
      effects: CARD_DEFINITIONS.pullout.effects.map((effect) => {
        if (effect.kind === 'epDamage' && effect.target === 'player') {
          return { ...effect, epDamageParts };
        }
        return effect;
      }),
      relatedEnemyName: this.combatantDisplayNames(enemy),
      relatedIntrusionPart,
      purgeTargetName: targetName,
      purgeStatus: status,
      flavors: {
        ...CARD_DEFINITIONS.pullout.flavors,
        [FLAVOR_EVENTS.Card.Play]: [
          ...(CARD_DEFINITIONS.pullout.flavors?.[FLAVOR_EVENTS.Card.Play] ?? []),
          ...this.pulloutCardPlayFlavors(status),
        ],
      },
    };
  }

  private removalCardNameForParts(definition: CardDefinition, parts: EpDamagePart[]): LocalizedText {
    const suffix = parts.map(part => {
      const innerPart = `${part}I`;
      return `{default${isBodyPartToken(innerPart) ? innerPart : part}}`;
    }).join('/');
    return l(
      `${localize(definition.name, 'en')}(${suffix})`,
      `${localize(definition.name, 'ja')}(${suffix})`,
    );
  }

  private async spreadStatusesForCard(parts: EpDamagePart[], context: BattleEventContext, result: EffectExecutionResult): Promise<void> {
    for (const [status, stacks] of [...this.player.statuses]) {
      const rule = STATUS_DESCRIPTIONS[status]?.spreadRule;
      if (stacks <= 0 || !rule?.cardSelfEpDamageParts?.some(part => parts.includes(part))) continue;
      const targets = rule.cardTarget === 'allEnemies' ? this.enemies
        : rule.cardTarget === 'connectedEnemies'
          ? this.enemies.filter(enemy => ['InsertA', 'InsertV', 'InsertM', 'IntrudedA', 'IntrudedV', 'IntrudedM'].some(id => enemy.hasStatus(id as StatusEffect)))
          : rule.cardTarget === 'cardDamagedEnemies'
            ? [...result.damagedEnemies.keys()]
          : context.selectedEnemy ? [context.selectedEnemy] : [];
      for (const enemy of targets) {
        if (!enemy.isDefeated) await this.applyStatusToCombatantWithTriggers(enemy, status, 1, context);
      }
    }
  }

  private purgeCardPlayFlavors(status: StatusEffect): BattleFlavorEntry[] {
    if (status === 'IntrudedA' || status === 'IntrudedV') {
      const part = status === 'IntrudedA' ? 'A' : 'V';
      return [
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: false }, { kind: 'playerState', operator: 'has', playerState: 'Gagged' }],
          lines: [
            { kind: 'quote', text: l('"(Do not orgasm... slowly...)"', '「（イっちゃダメ……ゆっくり……）」') },
            { kind: 'quote', text: l('"(Hold it... hold it...)"', '「（我慢……我慢よ……）」') },
          ],
        },
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: false }],
          lines: [
            { kind: 'quote', text: l('"Do not orgasm... slowly..."', '「イっちゃダメ……ゆっくり……」') },
            { kind: 'quote', text: l('"Hold it... hold it..."', '「我慢……我慢よ……」') },
          ],
        },
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: true }, { kind: 'playerState', operator: 'has', playerState: 'Gagged' }],
          lines: [
            { kind: 'quote', text: l('"(There is no way... this will make me orgasm...)"', '「（こんなの絶対無理……イかされちゃう……）」') },
            { kind: 'quote', text: l('"(Hold it♡... I have to hold it somehow♡...)"', '「（我慢♡……なんとか我慢しなきゃ♡……）」') },
            { kind: 'quote', text: l('"(I will not let this make me cum♡...)"', '「（絶対……こんなのにイかされたりしないっ♡……）」') },
          ],
        },
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: true }],
          lines: [
            { kind: 'quote', text: l('"There is no way... this will make me orgasm..."', '「こんなの絶対無理……イかされちゃう……」') },
            { kind: 'quote', text: l('"Hold it♡... I have to hold it somehow♡..."', '「我慢♡……なんとか我慢しなきゃ♡……」') },
            { kind: 'quote', text: l('"I will not let this make me cum♡..."', '「絶対……こんなのにイかされたりしないっ♡……」') },
          ],
        },
        {
          lines: [
            {
              kind: 'narration',
              text: part === 'A'
                ? l('{player} grabs {intrusionPart} inside {A} and tries to pull it out.', '{player}は{A}に入った{intrusionPart}を掴んで引きずり出そうとした。')
                : l('{player} grabs {intrusionPart} inside {V} and tries to pull it out.', '{player}は{V}に入った{intrusionPart}を掴んで引きずり出そうとした。'),
            },
          ],
        },
      ];
    }

    if (status === 'IntrudedM') {
      return [
        {
          lines: [
            { kind: 'quote', text: l('"Glk... (I can\'t breathe much longer... I have to spit it out...)"', '「ごぽっ……(これ以上は息が……早く吐き出さないとっ)」') },
            { kind: 'quote', text: l('"Ugh... urk! ...Get it... out of me..."', '「うっ……オ゛エッ！……ぜんぶ……出さなきゃ……っ」') },
            { kind: 'quote', text: l('"Urgh... I need to... hurrk... get it all out... urk! ...Hah, ah..."', '「っ、ぅおえ……全部……吐き出さないと……っ、うぅ……はぁ、あ……」') },
            { kind: 'narration', text: l('{player} thrusts fingers deep into her throat and tries to vomit out {intrusionPart}.', '{player}は喉の奥に手を突っ込んで{intrusionPart}を吐き出そうとした。') },
          ],
        },
      ];
    }

    return [];
  }

  private pulloutCardPlayFlavors(status: StatusEffect): BattleFlavorEntry[] {
    if (status === 'InsertA' || status === 'InsertV') {
      const part = status === 'InsertA' ? 'A' : 'V';
      return [
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: false }, { kind: 'playerState', operator: 'has', playerState: 'Gagged' }],
          lines: [
            { kind: 'quote', text: l('"(Steady... pull it out...)"', '「（落ち着いて……引き抜く……）」') },
          ],
        },
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: false }],
          lines: [
            { kind: 'quote', text: l('"Steady... pull it out..."', '「落ち着いて……引き抜く……」') },
          ],
        },
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: true }, { kind: 'playerState', operator: 'has', playerState: 'Gagged' }],
          lines: [
            { kind: 'quote', text: l('"(No... I might orgasm before I can pull it out...)"', '「（だめ……引き抜く前にイきそう……）」') },
          ],
        },
        {
          conditions: [{ kind: 'purgeWillCauseOrgasm', operator: 'eq', value: true }],
          lines: [
            { kind: 'quote', text: l('"No... I might orgasm before I can pull it out..."', '「だめ……引き抜く前にイきそう……」') },
          ],
        },
        {
          lines: [
            {
              kind: 'narration',
              text: part === 'A'
                ? l('{player} tries to pull {intrusionPart} out of {A}.', '{player}は{A}から{intrusionPart}を引き抜こうとした。')
                : l('{player} tries to pull {intrusionPart} out of {V}.', '{player}は{V}から{intrusionPart}を引き抜こうとした。'),
            },
          ],
        },
      ];
    }

    if (status === 'InsertM') {
      return [
        {
          conditions: [{ kind: 'playerState', operator: 'has', playerState: 'Gagged' }],
          lines: [
            { kind: 'quote', text: l('"(Out... I have to get it out...)"', '「（抜かないと……早く……）」') },
          ],
        },
        {
          lines: [
            { kind: 'quote', text: l('"Out... I have to get it out..."', '「抜かないと……早く……」') },
            { kind: 'narration', text: l('{player} tries to pull {intrusionPart} out of {M}.', '{player}は{M}から{intrusionPart}を引き抜こうとした。') },
          ],
        },
      ];
    }

    return [];
  }


  private createResistBindingCardDefinitionForEnemy(enemy: Enemy): CardDefinition {
    const names = this.combatantDisplayNames(enemy);
    return {
      ...CARD_DEFINITIONS.wriggleFree,
      relatedEnemyName: names,
    };
  }

  private breathingRecoveryMotion(skip?: PresentationSkip): Promise<void> {
    this.tweens.killTweensOf(this.playerArea);
    const baseY = this.playerVisualY();
    this.playerArea.setY(baseY);

    return new Promise((resolve) => {
      const tween = this.tweens.add({
        targets: this.playerArea,
        y: baseY + 16,
        duration: 300,
        ease: 'Sine.easeInOut',
        yoyo: true,
        onComplete: () => {
          this.playerArea.setY(baseY);
          resolve();
        },
      });
      skip?.track(tween);
    });
  }

  private pulseEnergyPanel(skip?: PresentationSkip): Promise<void> {
    this.tweens.killTweensOf(this.energyPanel);
    this.energyPanel.setScale(logical(1));
    this.energyPanel.setStrokeStyle(4, 0x63e68a, 1);

    return new Promise((resolve) => {
      const tween = this.tweens.add({
        targets: this.energyPanel,
        scale: logical(1.07),
        duration: 170,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: 2,
        onComplete: () => {
          this.energyPanel.setScale(logical(1));
          this.energyPanel.setStrokeStyle(2, 0xd8a84c, 0.85);
          resolve();
        },
      });
      skip?.track(tween);
    });
  }

  private pulseRelicIcons(relicIds: string[], burst: OrgasmPresentation | null | undefined = this.orgasmPresentation): void {
    if (burst) relicIds = relicIds.filter(id => burst.first(this.player, 'relic:' + id));
    playRelicActivation(this, relicIds.flatMap(id => {
      const icon = this.relicIconViews.get(id);
      return icon ? [icon] : [];
    }));
  }

  private async pulseStatusIcon(owner: Player | Enemy, status: StatusEffect, skip?: PresentationSkip): Promise<void> {
    if (this.orgasmPresentation && !this.orgasmPresentation.first(owner, 'pulse:' + status)) return;
    let iconContainer: Phaser.GameObjects.Container | undefined;
    if (owner instanceof Enemy) {
      const view = this.enemyViewFor(owner);
      iconContainer = view ? this.statusIconViews.get(view.statusIcons)?.get(status) : undefined;
    } else {
      iconContainer = this.statusIconViews.get(this.playerStatusIcons)?.get(status);
    }

    if (!iconContainer) {
      this.updateHud();
      if (owner instanceof Enemy) {
        const view = this.enemyViewFor(owner);
        iconContainer = view ? this.statusIconViews.get(view.statusIcons)?.get(status) : undefined;
      } else {
        iconContainer = this.statusIconViews.get(this.playerStatusIcons)?.get(status);
      }
    }

    if (!iconContainer) {
      return;
    }

    await this.pulseIconContainer(iconContainer, skip);
  }

  private pulseIconContainer(icon: Phaser.GameObjects.Container, skip?: PresentationSkip): Promise<void> {
    const activePulse = icon.getData('activePulse') as Promise<void> | undefined;
    if (activePulse) return activePulse;
    const pulse = new Promise<void>(resolve => {
      const tween = this.tweens.add({
        targets: icon,
        scale: 1.22,
        duration: 120,
        ease: 'Sine.easeInOut',
        yoyo: true,
        onComplete: () => {
          icon.off('destroy', cancel);
          icon.setScale(1).setData('activePulse', undefined);
          resolve();
        },
      });
      const cancel = () => { tween.stop(); if (!this.rewinding) resolve(); };
      icon.once('destroy', cancel);
      skip?.track(tween);
    });
    icon.setData('activePulse', pulse);
    return pulse;
  }

  private syncPlayerFaintedPose(animate: boolean): Promise<void> {
    this.refreshPlayerPortrait();
    if (!this.playerArea) {
      return Promise.resolve();
    }

    const targetY = this.playerVisualY();
    this.tweens.killTweensOf(this.playerArea);
    if (!animate) {
      this.playerArea.setY(targetY);
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      this.tweens.add({
        targets: this.playerArea,
        y: targetY,
        duration: 180,
        ease: 'Quad.easeIn',
        onComplete: () => {
          this.playerArea.setY(targetY);
          resolve();
        },
      });
    });
  }

  private showHpDamageBarChip(bars: HudBars, beforeHp: number, afterHp: number, maxHp: number): void {
    const damage = Math.max(0, beforeHp - afterHp);
    if (damage <= 0) {
      return;
    }

    const beforeWidth = BAR_WIDTH * Phaser.Math.Clamp(beforeHp / maxHp, 0, 1);
    const afterWidth = BAR_WIDTH * Phaser.Math.Clamp(afterHp / maxHp, 0, 1);
    const chipWidth = Math.max(2, beforeWidth - afterWidth);
    const chip = this.add.rectangle(bars.hpX + afterWidth, bars.hpY, chipWidth, BAR_HEIGHT, 0xffd166, 0.9);
    chip.setOrigin(0, 0.5);
    chip.setDepth(1400);
    this.tweens.add({
      targets: chip,
      x: chip.x + 14,
      y: chip.y - 12,
      duration: 120,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: chip,
          displayWidth: 0,
          alpha: 0,
          duration: 500,
          ease: 'Sine.easeIn',
          onComplete: () => chip.destroy(),
        });
      },
    });
  }

  /** A single total should appear once, even for simultaneous stimulation. */
  private epNumberOrigin(parts: EpDamagePart[], touch?: unknown) {
    if (parts.length === 1) {
      if (parts[0] === 'B' && (touch === 'B1' || touch === 'B2')) {
        return portraitEpOrigin(this.playerBody, this.currentPortraitId, touch, PORTRAIT_SCREEN_REGION);
      }
      return this.damageEffectOrigin(parts[0]);
    }
    let x = 0, y = 0;
    for (const part of parts) {
      const point = this.damageEffectOrigin(part);
      x += point.x;
      y += point.y;
    }
    return { x: x / parts.length, y: y / parts.length };
  }

  private damageEffectOrigin(part: EpDamagePart) {
    const origin = (key: EpDamagePart | 'B1' | 'B2') => portraitEpOrigin(this.playerBody, this.currentPortraitId, key, PORTRAIT_SCREEN_REGION);
    if (part !== 'B') return origin(part);
    const points = this.currentPortraitId && characterPortraitAssets[this.currentPortraitId]?.epPoints;
    if (!points || (!points.B1 && !points.B2)) return origin('B');
    if (!points.B1 || !points.B2) return origin(points.B1 ? 'B1' : 'B2');
    const a = origin('B1'), b = origin('B2');
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  private playDamageEffect(attribute: AttackAttribute, x: number, y: number, amount = 1, context?: BattleEventContext, blocked?: BlockImpact, scale = 1): void {
    playSpriteEffect(this, DAMAGE_SPRITE_EFFECTS[attribute], x, y, amount, undefined, scale);
    const impact = impactSound(attribute, context);
    if (!impact && !blocked) return;
    // Schedule both sounds together so first-use decoding cannot reverse their order.
    const attack = impact ? [{ sound: impact.sound, gain: impact.gain }] : [];
    const play = () => playSe(blocked
      ? [...attack, { sound: blocked === 'break' ? 'blockBreak' : 'blockGuard', delayMs: BLOCK_SOUND_GAP_MS }]
      : attack);
    if (impact?.delayMs) this.time.delayedCall(impact.delayMs, play);
    else play();
  }

  private showDamageNumber(amount: number, x: number, y: number, type: 'hp' | 'ep' | 'block'): void {
    if (amount <= 0) {
      return;
    }

    const colorByType = {
      hp: '#f04452',
      ep: '#ff73b8',
      block: '#4ea3ff',
    };
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const distance = Phaser.Math.Between(34, 64);
    const text = this.add.text(x, y, type === 'ep' ? `+${amount}` : String(amount), {
      fontFamily: BATTLE_EFFECT_FONT,
      fontSize: '44px',
      fontStyle: 'bold',
      color: colorByType[type],
      stroke: '#ffffff',
      strokeThickness: 7,
    });
    ignorePortraitHoverOcclusion(text);
    text.setOrigin(0.5);
    text.setDepth(2600);

    this.tweens.add({
      targets: text,
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance,
      duration: 2000,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: text,
      alpha: 0,
      duration: 1000,
      delay: 1000,
      ease: 'Sine.easeIn',
      onComplete: () => text.destroy(),
    });
  }

  private showHealNumber(amount: number, x: number, y: number): void {
    if (amount <= 0) {
      return;
    }

    const text = this.add.text(x, y, String(amount), {
      fontFamily: BATTLE_EFFECT_FONT,
      fontSize: '44px',
      fontStyle: 'bold',
      color: '#42e66f',
      stroke: '#ffffff',
      strokeThickness: 7,
    });
    ignorePortraitHoverOcclusion(text);
    text.setOrigin(0.5);
    text.setDepth(2600);
    this.tweens.add({
      targets: text,
      y: y - 76,
      duration: 2000,
      ease: 'Sine.easeOut',
    });
    this.tweens.add({
      targets: text,
      alpha: 0,
      duration: 1000,
      delay: 1000,
      ease: 'Sine.easeIn',
      onComplete: () => text.destroy(),
    });
  }

  private showMissEffect(x: number, y: number): void {
    playSe('miss');
    const text = this.add.text(x, y, 'MISS', {
      fontFamily: BATTLE_EFFECT_FONT,
      fontSize: '34px',
      fontStyle: 'bold',
      color: '#cbd5e1',
      stroke: '#111827',
      strokeThickness: 5,
    });
    ignorePortraitHoverOcclusion(text);
    text.setOrigin(0.5);
    text.setDepth(2600);
    this.tweens.add({
      targets: text,
      y: y - 42,
      alpha: 0,
      duration: 760,
      ease: 'Sine.easeOut',
      onComplete: () => text.destroy(),
    });
  }

  private cleanupDefeatedEnemyLinks(enemy: Enemy): Promise<void> {
    if (!enemy.isDefeated) return Promise.resolve();
    const pending = this.enemyLinkCleanups.get(enemy);
    if (pending) return pending;
    const cleanup = this.removeDefeatedEnemyLinks(enemy);
    this.enemyLinkCleanups.set(enemy, cleanup);
    return cleanup;
  }

  private async removeDefeatedEnemyLinks(enemy: Enemy): Promise<void> {
    const belongsToEnemy = (card: CardInstance) => this.counterCardTargetEnemy(card.definition) === enemy;
    const cards = this.deck.hand.filter(belongsToEnemy);
    for (const card of cards) {
      this.markCardExiting(card.uid);
      this.deck.vanish(card.uid);
      if (this.hoveredCardUid === card.uid) this.hoveredCardUid = undefined;
    }
    // Overflow-generated cards can be in the discard pile, and later the draw pile.
    this.deck.removeCards([...this.deck.drawPile, ...this.deck.discardPile].filter(belongsToEnemy));

    const beforeStatuses = new Map(this.player.statuses);
    if (enemy.hasStatus('Binding')) {
      enemy.statuses.delete('Binding');
      if (!this.enemies.some(other => !other.isDefeated && other.hasStatus('Binding'))) {
        this.player.statuses.delete('Bound');
        this.player.statuses.delete('Escaping');
      }
    }
    const animations = cards.map(card => new Promise<void>(resolve => {
      const view = this.cardViews.get(card.uid);
      const finish = () => { this.removeExitingCard(card.uid); resolve(); };
      if (view) this.animateCardVanish(view.container, finish);
      else finish();
    }));
    if (cards.length) {
      void this.renderHand();
    }
    this.updateHud();
    await Promise.all([...animations, this.notifyAutomaticStatusChanges(this.player, beforeStatuses)]);
  }

  /** Nested effects (e.g. drain on an enemy's EP peak) can kill outside the outer effect's damage list. */
  private async presentDefeatedEnemies(): Promise<boolean> {
    for (const enemy of this.enemies) {
      if (enemy.isDefeated && !this.defeatedEnemyPresented.has(enemy)) await this.defeatEnemy(enemy);
    }
    return this.enemies.length > 0 && this.enemies.every(enemy => enemy.isDefeated);
  }

  private playEnemyDefeatMotion(view: EnemyView): Promise<void> {
    if (view.defeatMotion) return view.defeatMotion;
    view.hudText.setVisible(false);
    view.intentText.setVisible(false);
    view.clickArea.setVisible(false);
    view.hitArea.disableInteractive();
    this.setBarsVisible(view.bars, false);
    this.renderStatusIcons(view.statusIcons, view.enemy.statuses, true);
    this.updateReticlePosition();
    this.tooltipHover.cancelWithin(view.area);
    this.setEnemyBodyHitColor(view.body);
    const startY = view.area.y;
    // A hit or EP sway may cancel tweens on the area. Give the fall its own timeline.
    view.defeatMotion = new Promise<void>(resolve => {
      this.tweens.addCounter({
        from: 0, to: 1, duration: 650, ease: 'Sine.easeIn',
        onUpdate: tween => {
          const t = tween.getValue() ?? 0;
          view.area.setAlpha(1 - t).setAngle(9 * t).setY(startY + 70 * t);
        },
        onComplete: () => {
          view.area.setVisible(false);
          resolve();
        },
      });
    });
    return view.defeatMotion;
  }

  private async defeatEnemy(enemy: Enemy): Promise<void> {
    this.defeatedEnemyPresented.add(enemy);
    const view = this.enemyViewFor(enemy);
    const cleanup = this.cleanupDefeatedEnemyLinks(enemy);
    if (!view) { await cleanup; return; }
    this.updateReticlePosition();
    await Promise.all([this.playEnemyDefeatMotion(view), cleanup]);
    this.addEnemyDeathNarration(enemy);
    const victory = !this.isGameOver && this.enemies.every(candidate => candidate.isDefeated && this.defeatedEnemyPresented.has(candidate));
    if (victory) {
      this.isGameOver = true;
      this.victoryVoice = this.voice?.victory();
      await new Promise<void>(resolve => this.time.delayedCall(1000, () => {
        this.isAnimating = true;
        this.setEndTurnEnabled(false);
        this.reticle.setVisible(false);
        this.addGlobalFlavorEvent(FLAVOR_EVENTS.Battle.Won, {
          source: 'system',
          actor: this.player,
        });
        this.addBattleLog('system', l(' ', ' '));
        this.showResult('VICTORY', 0x1f8f5f);
        this.time.delayedCall(700, () => {
          this.resultOverlay.removeAll(true);
          this.resultOverlay.setVisible(false);
          const eventBattle = RUN_STATE.eventBattleId && EVENT_BATTLES[RUN_STATE.eventBattleId];
          if (eventBattle) {
            if (eventBattle.victoryConversationId) {
              this.scene.start('DefeatEventScene', {
                conversationId: eventBattle.victoryConversationId, eventBattleId: RUN_STATE.eventBattleId, completion: eventBattle.victory,
                conversationContext: { battleTurn: this.statusRuntime.turn },
              });
            } else {
              resetRunState();
              if (eventBattle.victory === 'title') this.scene.start('TitleScene');
              else this.scene.restart({ freshRun: false });
            }
            return;
          }
          if (!this.scene.isActive('RewardScene')) {
            this.scene.launch('RewardScene', {victoryVoice:this.victoryVoice});
          }
        });
        resolve();
      }));
      return;
    }
    this.selectNextAliveEnemy();
    this.updateHud();
  }

  private addEnemyDeathNarration(enemy: Enemy): void {
    if (this.narratedEnemyDefeats.has(enemy)) {
      return;
    }

    this.narratedEnemyDefeats.add(enemy);
    const causeContext = this.enemyDefeatCauses.get(enemy) ?? this.defaultEnemyDefeatCauseContext(enemy);
    const narration = this.enemyDeathNarration(enemy, causeContext);
    const connectionParts = (['M', 'V', 'A'] as const).filter(part =>
      causeContext.statuses.includes(`Intruded${part}`) || causeContext.statuses.includes(`Insert${part}`));
    const context = {
      ...causeContext.context,
      actor: causeContext.context.actor,
      target: enemy,
      selectedEnemy: enemy,
      triggerEnemy: enemy,
      intent: causeContext.intent,
      flavorValues: {
        ...causeContext.context.flavorValues,
        connectionParts: l(
          connectionParts.map(part => localize(bodyPartDefaultName(part), 'en')).join(' and '),
          connectionParts.map(part => localize(bodyPartDefaultName(part), 'ja')).join('と'),
        ),
      },
    };
    if (narration) {
      this.addBattleLog('narration', this.interpolateFlavorText(narration, context));
      return;
    }

    this.addGlobalFlavorEvent(
      causeContext.cause === 'hpDrain'
        ? FLAVOR_EVENTS.Enemy.DeathHpDrain
        : FLAVOR_EVENTS.Enemy.DeathHpDamage,
      context,
    );
  }

  private defaultEnemyDefeatCauseContext(enemy: Enemy): EnemyDefeatCauseContext {
    return {
      cause: 'hpDamage',
      context: this.battleEventContext({
        source: 'system',
        sourceName: 'System',
        actor: this.player,
        target: enemy,
        selectedEnemy: enemy,
        triggerEnemy: enemy,
      }),
      statuses: Array.from(enemy.statuses.keys()).filter((status) => enemy.hasStatus(status)),
    };
  }

  private enemyDeathNarration(enemy: Enemy, causeContext: EnemyDefeatCauseContext): LocalizedText | undefined {
    const definition = this.matchEnemyDeathNarration(enemy.definition.deathNarrations, causeContext);
    if (definition) {
      return definition.text;
    }
    return undefined;
  }

  private matchEnemyDeathNarration(
    narrations: EnemyDeathNarration[] | undefined,
    causeContext: EnemyDefeatCauseContext,
  ): EnemyDeathNarration | undefined {
    return narrations?.find((narration) => (
      narration.cause === causeContext.cause
      && this.enemyDeathNarrationStatusesMatch(narration, causeContext)
      && this.enemyDeathNarrationIntentMatches(narration, causeContext)
    ));
  }

  private enemyDeathNarrationStatusesMatch(
    narration: EnemyDeathNarration,
    causeContext: EnemyDefeatCauseContext,
  ): boolean {
    return (narration.requiredStatuses ?? []).every((status) => causeContext.statuses.includes(status));
  }

  private enemyDeathNarrationIntentMatches(
    narration: EnemyDeathNarration,
    causeContext: EnemyDefeatCauseContext,
  ): boolean {
    if (!narration.intentIds || narration.intentIds.length <= 0) {
      return true;
    }

    return Boolean(causeContext.intent?.id && narration.intentIds.includes(causeContext.intent.id));
  }

  private startContinuousPlayerOrgasmBarFlash(): () => void {
    const stopOverflow = this.playerBars.ribbon.startOverflow(ORGASM_BASE_FLASH_COUNT * ORGASM_FLASH_CYCLE_DURATION, 'continuous');
    const releaseProtection = this.protectEpFillTween(this.playerBars);
    this.tweens.killTweensOf(this.playerBars.epFill);
    this.playerBars.epFill.setFillStyle(0xffd1ea);
    this.playerBars.epFill.setAlpha(1);
    const pulse = () => {
      this.playerBars.ribbon.beginFlash('continuous');
      void this.playerPortraitFlash.orgasm(1, ORGASM_FLASH_CYCLE_DURATION);
    };
    pulse();
    this.tweens.add({
      targets: this.playerBars.epFill,
      alpha: 0.35,
      duration: ORGASM_FLASH_STEP_DURATION,
      yoyo: true,
      repeat: -1,
      onRepeat: pulse,
    });

    return () => {
      stopOverflow();
      this.tweens.killTweensOf(this.playerBars.epFill);
      this.playerBars.epFill.setAlpha(1);
      this.playerBars.epFill.setFillStyle(EP_FILL_COLOR);
      releaseProtection();
    };
  }

  private defeatPlayer(): void {
    if (this.isGameOver) return;
    this.voice?.dispose();
    this.voice = undefined;
    this.persistRunVitals();
    const conversationContext = { battleTurn: this.statusRuntime.turn };
    const eventBattleId = RUN_STATE.eventBattleId;
    const context = this.battleEventContext({ source: 'system', actor: this.player });
    const conversationId = eventBattleId ? EVENT_BATTLES[eventBattleId]?.defeatConversations
      ?.find(rule => evaluateConditions(rule.conditions, context))?.conversationId
      : normalDefeatConversation(context, this.defeatFromCardSelfDamage);
    this.refreshPlayerPortrait();
    this.isGameOver = true;
    this.isAnimating = true;
    this.setEndTurnEnabled(false);
    const showDefeat = () => {
      this.showResult('DEFEAT', 0x9c2d39);
      this.time.delayedCall(850, () => {
        this.scene.start('DefeatEventScene', {
          conversationId,
          eventBattleId: conversationId ? eventBattleId : undefined,
          conversationContext,
          completion: 'title',
        });
      });
    };
    this.tweens.add({
      targets: this.playerArea,
      alpha: 0.25,
      y: this.playerArea.y + 28,
      duration: 550,
      ease: 'Sine.easeIn',
      onComplete: () => {
        const remaining = this.reactions?.peakReadTimeLeft ?? 0;
        if (remaining > 0) this.time.delayedCall(remaining, showDefeat);
        else showDefeat();
      },
    });
  }

  private showResult(title: string, color: number): void {
    this.resultOverlay.removeAll(true);
    const shade = this.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x050607, 0.68);
    const banner = this.add.rectangle(640, 360, 500, 150, color, 0.94);
    banner.setStrokeStyle(4, 0xffffff, 0.75);
    const text = this.add.text(640, 360, title, {
      fontFamily: GAME_FONT,
      fontSize: '58px',
      fontStyle: 'bold',
      color: '#ffffff',
    });
    text.setOrigin(0.5);
    this.resultOverlay.add([shade, banner, text]);
    this.resultOverlay.setVisible(true);
  }

  private voiceFacts(event: VoiceEvent): VoiceFacts {
    const facts: VoiceFacts = Object.fromEntries(this.player.statuses);
    facts.Death = Number(this.player.hp <= 0);
    facts.HP = 100 * this.player.hp / Math.max(1,this.player.maxHp);
    const maxEp = Math.max(1,this.playerEffectiveMaxEp());
    facts.EP = 100 * this.player.ep / maxEp;
    facts.EPReserve = 100 * this.playerEpReserveValue / maxEp;
    facts.paid = this.voiceTurn.paid;
    if (event === 'hp') facts.turnHpDamage = this.voiceTurn.hpDamage;
    if ((event === 'base' || event === 'peak') && this.voiceTurn.continuous) facts[this.voiceTurn.continuous] = 1;
    if (event === 'base' && this.voiceTurn.lastOralCard) facts.lastOralCard = 1;
    const states = playerStateValues(this.battleEventContext({source:'system'}));
    Object.assign(facts, states);
    facts.infested = states.Infestation;
    const inserted = new Set<EpDamagePart>(), intruded = new Set<EpDamagePart>();
    for (const enemy of this.enemies) {
      if (enemy.isDefeated) continue;
      for (const [status,count] of enemy.statuses) {
        const link = this.enemyBodyPartStatus(status);
        if (!link || count <= 0) continue;
        facts[status] = 1;
        (link.kind === 'insert' ? inserted : intruded).add(link.part);
      }
    }
    facts.inserted = inserted.size;
    facts.intruded = intruded.size;
    for (const part of ['M','B','C','V','A'] as const) facts['level:' + part] = this.currentPlayerSensitivityLevel(part);
    return facts;
  }

  private voiceCause(context?: Partial<BattleEventContext>, parts: EpDamagePart[] = []): VoiceFacts {
    const facts: VoiceFacts = {newConnection:Number(this.voiceConnectionAdded && (context?.source === 'card' || context?.source === 'enemyIntent'))};
    const cardId = context?.card?.id ?? this.voiceCardId;
    if (cardId) facts['card:' + cardId] = 1;
    if (context?.status) facts['cause:' + context.status] = 1;
    if (context?.source) facts['source:' + context.source] = 1;
    if (context?.relic) facts['relic:' + context.relic.id] = 1;
    for (const part of parts) facts['part:' + part] = 1;
    return facts;
  }

  private updateHud(): void {
    syncSharedStatuses(this.player, this.enemies);
    this.voice?.refreshBase();
    this.refreshPlayerPortrait();
    if (!this.playerHud || !this.enemyHud) {
      return;
    }

    if (this.epHold) this.refreshEpHold();
    this.playerHud.setText(localize(this.player.definition.name));
    this.playerHud.setY(this.playerBars.hpY - BAR_HEIGHT / 2 - this.playerHud.height - RIBBON_HUD.nameGap);
    const animateBars = this.hasRenderedHud;
    this.updateBars(
      this.playerBars,
      this.player.hp,
      this.player.maxHp,
      this.player.block,
      this.player.ep,
      this.playerEffectiveMaxEp(),
      animateBars,
      this.isPlayerMaxEpModified(),
    );
    this.updateEnemyHuds(animateBars);
    this.hasRenderedHud = true;

    this.energyText.setText(String(this.player.energy));
    this.energyMaxText.setText(`/${this.player.maxEnergy}`);
    this.energyMaxText.setPosition(
      this.energyText.x + this.energyText.width,
      this.energyText.y + this.energyText.height,
    );
    this.deckPileText.setText(`${this.uiText('Draw', '山札')}  ${this.deck.drawPile.length}`);
    this.handPileText.setText(`${this.uiText('Hand', '手札')}  ${this.deck.hand.length} / ${MAX_HAND_SIZE}`);
    this.discardPileText.setText(`${this.uiText('Discard', '捨て札')}  ${this.deck.discardPile.length}`);
    this.exhaustedPileText.setText(`${this.uiText('Exhausted', '除外済')}  ${this.deck.exhaustedPile.length}`);
    this.renderStatusIcons(this.playerStatusIcons, this.player.statuses);
    // Availability follows current battle state even while numerical previews are deferred.
    this.refreshHandCardUsabilities();
    if (!this.deferCardPreviewUpdates) {
      this.updateCardEffectTexts();
    }
    this.tooltipHover.refreshVisible();
  }

  private updateEnemyHuds(animateBars: boolean): void {
    this.enemyViews.forEach((view) => {
      view.hudText.setText(view.displayName);
      view.hudText.setVisible(!view.enemy.isDefeated);
      this.updateBars(view.bars, view.enemy.hp, view.enemy.maxHp, view.enemy.block, view.enemy.ep, view.enemy.maxEp, animateBars);
      this.setBarsVisible(view.bars, !view.enemy.isDefeated);
      if (view.enemy.isDefeated && view.area.visible && !this.resumeState) void this.playEnemyDefeatMotion(view);
      this.renderStatusIcons(view.statusIcons, view.enemy.statuses, view.enemy.isDefeated);

      if (!this.deferEnemyIntentPreviewUpdates) {
        const intent = view.enemy.currentIntent(this.player, this.enemies);
        view.displayedIntent = intent;
        const renderedIntent = this.enemyIntentDisplay(intent, view.enemy);
        const intentColor = intent.effects.some(effect => effect.kind === 'epDamage' && effect.target === 'player')
          ? CRAYON_COLORS.epIntent : CRAYON_COLORS.hpIntent;
        this.renderEnemyIntentText(view, renderedIntent.segments, '#f8fafc', !view.enemy.isDefeated, intentColor, intent.intentKey ?? intent.id ?? '');
      } else {
        view.intentText.setVisible(!view.enemy.isDefeated);
      }
      this.updateEnemySprite(view);
      this.updateEnemyClickArea(view);
    });
  }

  private setBarsVisible(bars: HudBars, visible: boolean): void {
    bars.hpBg.setVisible(visible);
    bars.hpFill.setVisible(visible);
    bars.hpText.setVisible(visible);
    bars.ribbon.hp.setVisible(visible);
    bars.ribbon.ep.setVisible(visible && bars.hasEp);
    bars.epBg.setVisible(visible && bars.hasEp);
    bars.epFill.setVisible(visible && bars.hasEp);
    bars.epText.setVisible(visible && bars.hasEp);
    bars.epMaxText.setVisible(visible && bars.hasEp);
    bars.epReserveFill.setVisible(visible && bars.hasEp);
  }

  private showIntentTip(view: EnemyView): void {
    const { enemy, displayedIntent: intent, intentText } = view;
    if (!intentText.visible || enemy.isDefeated || this.isGameOver || this.isModalOpen() || this.conversation) {
      this.tooltipHover.cancelSource(intentText);
      return;
    }
    const context = this.battleEventContext({
      source: 'enemyIntent', actor: enemy, selectedEnemy: enemy, intent, intentKey: intent.intentKey,
    });
    const effects = this.effectsByPriority(this.enemyIntentEffectsInExecutionOrder(intent.effects), effect =>
      effect.kind === 'status' && effect.target === 'self' && effect.status && this.isIntrudedStatus(effect.status) ? 0 : 1);
    const text = intentTipDescription({ ...intent, effects }, SETTINGS_STATE.language,
      intent.chance === undefined ? undefined : this.effectChance(intent, context),
      effect => this.intentEffectPreview(effect, context, enemy));
    this.clearStatusTooltipSource();
    this.statusTooltipOwner = intentText;
    this.showStatusTooltipText(text, intentText.x, intentText.y + intentText.displayHeight / 2 + 3);
  }

  /** Snapshot each target without rolling random amounts, applying effects or selecting another intent. */
  private intentEffectPreview(effect: EffectDefinition, context: BattleEventContext, actor: Enemy): IntentEffectPreview[] {
    const targets = effect.target === 'allEnemies' ? this.enemies.filter(e => !e.isDefeated)
      : [effect.target === 'player' ? this.player : actor];
    return targets.map(target => {
      const event = target instanceof Enemy ? { ...context, target, selectedEnemy: target, triggerEnemy: target } : { ...context, target };
      const base = effect.randomAmount ? [Math.ceil(effect.randomAmount.min), Math.ceil(effect.randomAmount.max)]
        : [this.effectAmount(effect, target)];
      const result: IntentEffectPreview = {
        base, targetName: targets.length > 1 ? this.combatantDisplayName(target) : undefined,
        chance: effect.chance === undefined ? undefined : this.effectChance(effect, event),
      };
      if (effect.kind !== 'hpDamage' && effect.kind !== 'epDamage') return result;
      const trace: DamageTrace = { multiplier: 1, factors: [] };
      result.trace = trace;
      if (effect.kind === 'epDamage' && target === this.player) trace.parts = this.resolvePlayerEpDamageParts(effect, event);
      result.damage = base.map((n, i) => {
        // A range shares the same modifiers. Trace the upper endpoint once, even if the minimum is zero.
        const record = i === base.length - 1 ? trace : undefined;
        if (effect.kind === 'hpDamage') return target === this.player ? this.modifiedPlayerHpDamage(n, record) : n;
        if (target instanceof Enemy) return this.modifiedEnemyEpDamage(n, target, false, record);
        const fixed = receivedEpDamage(this.player, n);
        if (fixed.cause) {
          trace.fixedBy = fixed.cause;
          return fixed.amount;
        }
        return this.modifiedPlayerEpDamage(n, trace.parts, record);
      });
      return result;
    });
  }

  private enemyIntentDisplay(intent: ReturnType<Enemy['currentIntent']>, enemy = this.enemy): { segments: IntentSegment[] } {
    const segments: IntentSegment[] = [{
      text: localize(intent.label) + ' ',
      color: intent.causedByStatus || intent.causedByRelic ? STATUS_TIP_COLOR : undefined,
    }];

    const rawHpDamage = this.intentEffectTotal(intent, enemy, 'hpDamage', 'player');
    const hpDamage = this.modifiedPlayerHpDamage(rawHpDamage);
    const epDamagePreview = this.intentPlayerEpDamagePreview(intent, enemy);

    if (hpDamage > 0) {
      segments.push({ text: String(hpDamage), sizeKey: 'numberFontSize', bold: hpDamage !== rawHpDamage, color: ENEMY_INTENT_COLORS.hpDamage });
    }

    if (hpDamage > 0 && epDamagePreview.raw > 0) {
      segments.push({ text: ' / ', sizeKey: 'separatorFontSize' });
    }

    if (epDamagePreview.raw > 0) {
      segments.push({ text: `+${epDamagePreview.modified}`, sizeKey: 'epFontSize', bold: epDamagePreview.modified !== epDamagePreview.raw, color: ENEMY_INTENT_COLORS.epDamage });
    }

    const selfHpDamage = this.intentEffectTotal(intent, enemy, 'hpDamage', 'self');
    const selfEpDamage = this.intentEffectTotal(intent, enemy, 'epDamage', 'self');
    if (selfHpDamage > 0 || selfEpDamage > 0) {
      segments.push({ text: segments.length > 1 ? ' (' : '(', startsSelf: true, sizeKey: 'bracketFontSize' }, { text: 'self ', sizeKey: 'selfLabelFontSize' });
      if (selfHpDamage > 0) segments.push({ text: String(selfHpDamage), sizeKey: 'selfHpFontSize', color: ENEMY_INTENT_COLORS.hpDamage });
      if (selfHpDamage > 0 && selfEpDamage > 0) segments.push({ text: ' / ', sizeKey: 'separatorFontSize' });
      if (selfEpDamage > 0) segments.push({ text: `+${selfEpDamage}`, sizeKey: 'selfEpFontSize', color: ENEMY_INTENT_COLORS.epDamage });
      segments.push({ text: ')', sizeKey: 'bracketFontSize' });
    }

    return {
      segments,
    };
  }

  private intentPlayerEpDamagePreview(
    intent: ReturnType<Enemy['currentIntent']>,
    enemy: Enemy,
  ): { raw: number; modified: number } {
    return intent.effects
      .filter((effect) => effect.kind === 'epDamage' && effect.target === 'player')
      .reduce((total, effect) => {
        const rawAmount = this.effectAmount(effect, this.player);
        const parts = this.resolvePlayerEpDamageParts(effect, this.battleEventContext({
          source: 'enemyIntent',
          sourceName: localize(intent.label),
          actor: enemy,
          intent,
        }));
        return {
          raw: total.raw + rawAmount * this.effectRepeatCount(effect),
          modified: total.modified + this.modifiedPlayerEpDamage(rawAmount, parts) * this.effectRepeatCount(effect),
        };
      }, { raw: 0, modified: 0 });
  }

  private intentEffectTotal(
    intent: ReturnType<Enemy['currentIntent']>,
    enemy: Enemy,
    kind: 'hpDamage' | 'epDamage',
    target: 'player' | 'self',
  ): number {
    return intent.effects
      .filter((effect) => effect.kind === kind && effect.target === target)
      .reduce((sum, effect) => {
        const base = this.effectAmount(effect, target === 'self' ? enemy : this.player);
        const amount = kind === 'epDamage' && target === 'self' ? this.modifiedEnemyEpDamage(base, enemy, false) : base;
        return sum + amount * this.effectRepeatCount(effect);
      }, 0);
  }

  private layoutIntentSegments(labels: Phaser.GameObjects.Text[], selfStart: number): number {
    let width = 0;
    let trailing = 0;
    labels.forEach((label, index) => {
      // Count both literal spaces and the margins Phaser adds around each outlined glyph.
      if (selfStart >= 0 && index >= selfStart - 1) {
        const metrics = label.context.measureText(label.text);
        const inset = label.style.strokeThickness / 2;
        if (index >= selfStart) {
          const gap = trailing + inset - metrics.actualBoundingBoxLeft;
          width -= Math.max(0, Math.min(Math.round(gap / 2), Math.floor(gap - 2)));
        }
        trailing = label.width - inset - metrics.actualBoundingBoxRight;
      }
      label.setX(width);
      width += label.width;
    });
    for (const label of labels) label.setX(label.x - width / 2);
    return width;
  }

  private renderEnemyIntentText(
    view: EnemyView,
    segments: IntentSegment[],
    color: string,
    visible = true,
    backgroundColor = CRAYON_COLORS.hpIntent,
    intentKey = '',
  ): void {
    const container = view.intentText;
    container.setVisible(visible);
    if (!visible) {
      return;
    }

    const signature = JSON.stringify([intentKey, segments, color, backgroundColor, ENEMY_INTENT_TEXT]);
    let bg = container.getByName('intent-paint') as CrayonPatch | null;
    if (bg && container.getData('intent-paint-signature') === signature) return;
    container.setData('intent-paint-signature', signature);
    // Retain the painted surface so it can erase the previous intent while drawing the new one.
    for (const child of [...container.list]) {
      if (child !== bg) container.remove(child, true);
    }

    const textObjects = segments.map((segment) => {
      const text = this.add.text(0, 0, segment.text, {
        fontFamily: GAME_FONT,
        fontSize: ENEMY_INTENT_TEXT[segment.sizeKey ?? 'fontSize'],
        fontStyle: segment.bold ? 'bold' : 'normal',
        color: segment.color ?? color,
        stroke: Phaser.Display.Color.IntegerToColor(backgroundColor).rgba,
        strokeThickness: 3,
      });
      text.setOrigin(0, 0.5);
      return text;
    });
    const totalWidth = this.layoutIntentSegments(textObjects, segments.findIndex(segment => segment.startsSelf));
    // Clamp only the lettering; the crayon strokes may extend beyond the screen.
    const scale = totalWidth > SCREEN_WIDTH ? SCREEN_WIDTH / totalWidth : 1;
    const halfWidth = totalWidth * scale / 2;
    container.setScale(scale);
    container.setX(Phaser.Math.Clamp(view.baseX, halfWidth, SCREEN_WIDTH - halfWidth));
    const backgroundHeight = Math.max(38, ...textObjects.map(text => text.height + 12));
    const backgroundWidth = totalWidth + 48; // Keep both ends of the lettering on the staggered strokes.
    container.setSize(backgroundWidth, backgroundHeight);
    if (!container.input) container.setInteractive({ useHandCursor: true });
    else container.input.hitArea.setTo(0, 0, backgroundWidth, backgroundHeight);
    if (bg) {
      bg.regenerate(backgroundWidth, backgroundHeight, backgroundColor);
    } else {
      bg = new CrayonPatch(this, 0, 0, backgroundWidth, backgroundHeight, backgroundColor, 1, { surface: 'label' });
      bg.setName('intent-paint').setOrigin(0.5);
      container.add(bg);
    }

    container.add(textObjects);
  }

  private updateBars(
    bars: HudBars,
    hp: number,
    maxHp: number,
    block: number,
    ep: number,
    maxEp: number,
    animate: boolean,
    epMaxModified = false,
  ): void {
    const hpRatio = Phaser.Math.Clamp(hp / maxHp, 0, 1);
    bars.hpText.setText(`${Math.floor(hp)} / ${Math.floor(maxHp)}`);
    bars.hpText.setPosition(bars.hpX + BAR_WIDTH / 2, bars.hpY + 0.5);
    this.updateEpText(bars, ep, maxEp, epMaxModified);
    this.tweens.killTweensOf(bars.hpFill);
    if (animate) {
      this.tweens.add({
        targets: bars.hpFill,
        displayWidth: BAR_WIDTH * hpRatio,
        duration: 500,
        ease: 'Sine.easeOut',
      });
    } else {
      bars.hpFill.displayWidth = BAR_WIDTH * hpRatio;
    }
    bars.hpFill.setFillStyle(hpRatio < 1 / 3 ? 0xd94a56 : 0x39b769);
    bars.ribbon.setVitals(hp, maxHp, block, bars === this.playerBars && RIBBON_HUD.retainedBlockRelicIds.some(id => this.player.relicIds.includes(id)), animate, this.statusRuntime.turn);
    if (!bars.hasEp || maxEp <= 0) {
      this.tweens.killTweensOf(bars.epFill);
      bars.epBg.setVisible(false);
      bars.epFill.setVisible(false);
      bars.epText.setVisible(false);
      bars.epMaxText.setVisible(false);
      bars.epReserveFill.setVisible(false);
      bars.ribbon.ep.setVisible(false);
      return;
    }

    if (this.isEpFillTweenProtected(bars)) {
      return;
    }
    this.tweens.killTweensOf(bars.epFill);
    bars.epFill.setAlpha(1);
    bars.epFill.setFillStyle(EP_FILL_COLOR);
    if (animate) {
      this.tweens.add({
        targets: bars.epFill,
        displayWidth: BAR_WIDTH * Phaser.Math.Clamp(ep / maxEp, 0, 1),
        duration: 500,
        ease: 'Sine.easeOut',
      });
    } else {
      bars.epFill.displayWidth = BAR_WIDTH * Phaser.Math.Clamp(ep / maxEp, 0, 1);
    }
  }

  private updateEpText(bars: HudBars, ep: number, maxEp: number, maxModified: boolean): void {
    bars.ribbon.setEpText(`${Math.floor(ep)}/${Math.floor(maxEp)}/${maxModified}`, () => {
      bars.epText.setText(`${Math.floor(ep)} / `);
      bars.epText.setFontStyle('normal');
      bars.epMaxText.setText(String(Math.floor(maxEp)));
      bars.epMaxText.setFontStyle(maxModified ? 'bold' : 'normal');

      const totalWidth = bars.epText.width + bars.epMaxText.width;
      const startX = bars.epX + BAR_WIDTH / 2 - totalWidth / 2;
      bars.epText.setPosition(startX, bars.epY + 0.5);
      bars.epMaxText.setPosition(startX + bars.epText.width, bars.epY + 0.5);
    });
  }

  private syncPlayerEpReserveAfterTurnRecovery(): void {
    const nextReserveValue = Math.min(this.playerEpReserveValue, this.player.ep);
    if (nextReserveValue !== this.playerEpReserveValue) {
      this.setPlayerEpReserveValue(nextReserveValue, this.playerEffectiveMaxEp(), true);
    }
  }

  private addBattleLogSpacing(spacing: number): void {
    const lastEntry = this.battleLogs[this.battleLogs.length - 1];
    if (lastEntry?.spacing && lastEntry.spacing > 0) {
      return;
    }

    this.pushBattleLog('system', l('', ''), spacing);
  }

  private addPlayerActionReadySpacing(): void {
    if (!this.isPlayerTurn || this.isGameOver || this.isAnimating || this.handInputLocked || this.isModalOpen()) {
      return;
    }

    this.addBattleLogSpacing(0.5);
    this.tutorialTips?.check();
  }

  private addBattleLog(kind: BattleLogKind, text: LocalizedText): number {
    return this.pushBattleLog(kind, text);
  }

  private pushBattleLog(kind: BattleLogKind, text: LocalizedText, spacing?: number, cry?: BattleFlavorLine['cry'], bubble?: ReactionBubble): number {
    const entryId = this.nextBattleLogId;
    // A text entry also reveals the pending separator immediately before it.
    if (this.logHistoryMode && this.logScrollOffset > 0 && !spacing) {
      this.logScrollOffset += 1 + this.battleLogs.length - this.battleLogEnd();
    }
    this.battleLogs.push({ id: entryId, kind, text, spacing });
    if (kind === 'quote' && this.touchBubble) {
      this.reactions?.touch({ ...reactionLine(bubble ?? this.touchBubble, this.localizeDisplayText(text)), cry });
      this.touchBubble = undefined;
    }
    this.nextBattleLogId += 1;
    RUN_STATE.battleLogs = this.battleLogs;
    RUN_STATE.nextBattleLogId = this.nextBattleLogId;
    if (this.battleLogs.length > 160) {
      this.battleLogs.splice(0, this.battleLogs.length - 160);
    }
    RUN_STATE.nextBattleLogId = this.nextBattleLogId;
    this.renderBattleLog();
    if (kind === 'important') {
      this.pulseBattleLogEntry(entryId);
    }
    return entryId;
  }

  private addBattleLogs(entries?: BattleFlavorEntry[], context?: Partial<BattleEventContext>, peakQuote = false,
    quoteEvent?: BattleFlavorEvent, onHold?: { show?: () => void }): Set<BattleLogKind> {
    const addedKinds = new Set<BattleLogKind>();
    const lines = this.resolveFlavorLines(entries, context);
    if (lines.length <= 0) {
      return addedKinds;
    }

    const availableLines = lines.filter((line) => !this.isBattleLogKindBlockedByPlayerStatus(line.kind));
    if (availableLines.length <= 0) {
      return addedKinds;
    }

    const linesByKind = availableLines.reduce((groups, line) => {
      const group = groups.get(line.kind) ?? [];
      group.push(line);
      groups.set(line.kind, group);
      return groups;
    }, new Map<BattleLogKind, BattleFlavorLine[]>());

    for (const [kind, group] of linesByKind.entries()) {
      addedKinds.add(kind);
      const owner = context?.target ?? context?.selectedEnemy ?? context?.actor ?? this.player;
      if (this.orgasmPresentation && !this.orgasmPresentation.first(owner, group[0], context?.status ?? context?.relic?.id ?? context?.sourceName)) continue;
      const approach = !!context?.flavorValues?.epHoldApproach;
      const acting = approach || group.some(row => row.acting);
      const other = acting && group.length > 1 ? group.filter(row => localize(row.text, 'ja') !== this.previousActingQuote) : group;
      const choices = other.length ? other : group;
      const roll = (approach ? Math.random() : this.battleRandom()) * choices.length;
      const line = choices[Math.floor(roll)];
      if (acting && this.player.hp > 0) this.previousActingQuote = localize(line.text, 'ja');
      // Keep the old RNG draw even for inaudible lines. Combat shares this stream.
      if (kind === 'quote' && this.player.hp <= 0) {
        if (peakQuote && !this.shownDefeatedSilence) {
          this.shownDefeatedSilence = true;
          this.showPeakQuote(SILENT_REACTION.bubble, SILENT_REACTION.quotes[0], SILENT_REACTION.cry);
        }
        continue;
      }
      if (kind === 'quote' && peakQuote && line.bubble) {
        this.showPeakQuote(line.bubble, this.interpolateFlavorText(line.text, context), line.cry);
        continue;
      }
      const text = this.interpolateFlavorText(line.text, context);
      if (kind === 'quote' && quoteEvent && !line.bubble && context && !this.player.hasStatus('Fainted')) {
        const hit = peakQuote ? this.quoteHit : { rank: Number(context.flavorValues?.epRank), stored: heldEpTotal(this.epHold)>0 };
        if (hit) {
          const variant = entries?.find(entry => 'lines' in entry && entry.lines.includes(line));
          const ctx = this.battleEventContext({source: 'system', ...context});
          // The fractional remainder is uniform within the selected line. Don't advance combat RNG.
          const reaction = resolveQuoteReaction(line, variant?.conditions ?? [], localize(text, 'ja'),
            ctx, playerStateValues(ctx), quoteEvent, hit, roll - Math.floor(roll));
          const payload = { ...reaction, text:this.localizeDisplayText(text),
            flash:peakQuote ? Number(context.flavorValues?.flashCount) : null,
            amount:Number(context.flavorValues?.amount ?? 0), peak:!!context.flavorValues?.epWillPeak };
          // A higher-priority hunger/fatigue quote stays a single immediate reaction.
          if (onHold && variant?.conditions?.some(c => c.valueKey === 'epHoldArmed' || c.valueKey === 'epHoldCardRoll_countPrimes')) {
            onHold.show = () => {
              if (this.player.hp <= 0 || this.player.hasStatus('Fainted') || this.isBattleLogKindBlockedByPlayerStatus('quote')) return;
              this.events.emit(QUOTE_REACTION_EVENT, payload);
              this.pushBattleLog(line.kind, text, undefined, line.cry, line.bubble);
            };
            continue;
          }
          this.events.emit(QUOTE_REACTION_EVENT, payload);
        }
      }
      this.pushBattleLog(line.kind, text, undefined, line.cry, line.bubble);
    }
    return addedKinds;
  }

  private resolveFlavorLines(entries?: BattleFlavorEntry[], context?: Partial<BattleEventContext>): BattleFlavorLine[] {
    if (!entries || entries.length <= 0) {
      return [];
    }

    const eventContext = this.battleEventContext({
      source: context?.source ?? 'system',
      ...context,
    });
    const approach = !!eventContext.flavorValues?.epHoldApproach;
    const eligible = (line: BattleFlavorLine) =>
      (approach ? !!line.holdApproach : !line.holdApproach?.only) && evaluateConditions(line.conditions, eventContext);
    const hasVariants = entries.some((entry) => 'lines' in entry);
    if (!hasVariants) {
      return (entries as BattleFlavorLine[]).filter(eligible);
    }
    const selectedByKind = new Map<BattleLogKind, BattleFlavorLine[]>();
    let role: ReturnType<typeof quoteRole> | undefined;

    for (const entry of entries) {
      const lines = 'lines' in entry ? entry.lines : [entry];
      if (selectedByKind.size && lines.every(line => selectedByKind.has(line.kind))
        && (!('lines' in entry) || !entry.suppressKinds?.length)) continue;
      if ('lines' in entry && !evaluateConditions(entry.conditions, eventContext)) {
        continue;
      }

      if ('lines' in entry) for (const kind of entry.suppressKinds ?? []) {
        if (!selectedByKind.has(kind)) selectedByKind.set(kind, []);
      }

      const linesByKind = lines.reduce((groups, line) => {
        if (!eligible(line)) return groups;
        const group = groups.get(line.kind) ?? [];
        group.push(line);
        groups.set(line.kind, group);
        return groups;
      }, new Map<BattleLogKind, BattleFlavorLine[]>());

      for (const [kind, group] of linesByKind.entries()) {
        if (!selectedByKind.has(kind)) {
          if (approach) {
            const values = eventContext.flavorValues!;
            role ??= holdApproachRole(quoteRole(eventContext, playerStateValues(eventContext)),
              Number(values.epRank), !!values.hasDesireLevel);
            const pool = holdApproachPool(group, role);
            if (pool.length) selectedByKind.set(kind, pool);
          } else if (group.some(line => line.acting)) {
            role ??= quoteRole(eventContext, playerStateValues(eventContext));
            const pool = actingPool(group, role, eventContext.flavorValues?.epWillPeak === true);
            if (pool.length) selectedByKind.set(kind, pool);
          } else selectedByKind.set(kind, group);
        }
      }
    }

    return Array.from(selectedByKind.values()).flat();
  }

  private addFlavorEvent(
    flavors: { [key: string]: BattleFlavorEntry[] | undefined } | undefined,
    event: BattleFlavorEvent,
    context?: Partial<BattleEventContext>,
  ): Set<BattleLogKind> {
    return this.addBattleLogs(flavors?.[event], context);
  }

  private addGlobalFlavorEvent(
    event: BattleFlavorEvent,
    context?: Partial<BattleEventContext>,
    onHold?: { show?: () => void },
  ): Set<BattleLogKind> {
    const peakQuote = event === FLAVOR_EVENTS.Battle.PlayerOrgasmFirstQuote
      || event === FLAVOR_EVENTS.Battle.PlayerOrgasmRepeatQuote;
    if (peakQuote && this.player.hp > 0) {
      this.shownDefeatedSilence = false;
      if (this.peakPlayback?.fatalPeak) event = FLAVOR_EVENTS.Battle.PlayerOrgasmFatalQuote;
    }
    if (peakQuote) context = { ...context, flavorValues: { ...context?.flavorValues, epDamageFromCard: this.peakFromCard } };
    return this.addBattleLogs(globalFlavorEntries(event), context, peakQuote,
      peakQuote || event === FLAVOR_EVENTS.Battle.PlayerEpDamageQuote ? event : undefined, onHold);
  }

  private showPeakQuote(bubble: ReactionBubble, text: LocalizedText, cry?: BattleFlavorLine['cry']): void {
    this.touchBubble = undefined;
    this.pushBattleLog('quote', text);
    this.reactions?.peak({ ...reactionLine(bubble, this.localizeDisplayText(text)), cry });
  }

  private isBattleLogKindBlockedByPlayerStatus(kind: BattleLogKind): boolean {
    for (const [status, stacks] of this.player.statuses.entries()) {
      if (stacks > 0 && STATUS_DESCRIPTIONS[status]?.blockedFlavorKinds?.includes(kind)) {
        return true;
      }
    }
    return false;
  }

  private addRandomAmountFlavors(
    effect: EffectDefinition,
    amount: number,
    context?: Partial<BattleEventContext>,
  ): void {
    if (!effect.randomAmount) {
      return;
    }

    const min = Math.ceil(effect.randomAmount.min);
    const max = Math.ceil(effect.randomAmount.max);
    if (amount <= min) {
      this.addFlavorEvent(effect.flavors, FLAVOR_EVENTS.Effect.RandomAmountMin, context);
      return;
    }

    if (amount >= max) {
      this.addFlavorEvent(effect.flavors, FLAVOR_EVENTS.Effect.RandomAmountMax, context);
      return;
    }

    this.addFlavorEvent(effect.flavors, FLAVOR_EVENTS.Effect.RandomAmountOther, context);
  }

  private interpolateFlavorText(text: LocalizedText, context?: Partial<BattleEventContext>): LocalizedText {
    if (typeof text === 'string') {
      return this.localizeDisplayText(text, context);
    }

    return {
      en: this.localizeDisplayText(text, context, 'en'),
      ja: this.localizeDisplayText(text, context, 'ja'),
    };
  }

  private localizeDisplayText(
    text: LocalizedText,
    context?: Partial<BattleEventContext>,
    language: Language = SETTINGS_STATE.language,
  ): string {
    return localize(text, language, () => this.flavorReplacements(context, language),
      status => relicStatusConsumptionBonus(this.player, status));
  }

  private flavorReplacements(context: Partial<BattleEventContext> | undefined, language: Language): Record<string, string> {
    const playerName = this.combatantDisplayNameForLanguage(this.player, language);
    const relatedEnemyName = context?.card?.relatedEnemyName ? localize(context.card.relatedEnemyName, language) : '';
    const enemy = context?.target instanceof Enemy
      ? context.target
      : context?.triggerEnemy ?? (context?.actor instanceof Enemy ? context.actor : undefined) ?? this.bindingEnemyForContext(context) ?? context?.selectedEnemy;
    const enemyName = context?.status === 'Escaping' && relatedEnemyName
      ? relatedEnemyName
      : enemy
        ? this.combatantDisplayNameForLanguage(enemy, language)
        : relatedEnemyName;
    const replacements: Record<string, string> = {
      player: playerName,
      enemy: enemyName,
      intrusionPart: this.intrusionPartDisplayNameForContext(context, language),
      source: this.sourceDisplayNameFromContext(context, language),
      status: context?.status ? this.statusDisplayNameForLanguage(context.status, language) : '',
    };

    for (const part of BODY_PART_TOKENS) {
      const displayName = this.bodyPartDisplayName(part, language);
      replacements[`part${part}`] = displayName;
      replacements[part] = displayName;
    }

    for (const [key, value] of Object.entries(context?.flavorValues ?? {})) {
      if (value === undefined) {
        continue;
      }
      if (key === 'part' && isBodyPartToken(value)) {
        replacements[key] = this.bodyPartDisplayName(value, language);
        if (context?.flavorValues?.defaultPart === undefined) {
          replacements.defaultPart = localize(bodyPartDefaultName(value), language);
        }
        continue;
      }
      replacements[key] = typeof value === 'object'
        ? localize(value, language)
        : String(value);
    }

    return replacements;
  }

  private bodyPartDisplayName(part: BodyPartToken, language: Language): string {
    const statPart = bodyPartStatPart(part);
    const sensitivityLevel = Math.min(5, this.currentPlayerSensitivityLevel(statPart)) as BodyPartNameLevel;
    const name = localize(bodyPartName(part, sensitivityLevel), language);
    const prefixes = this.bodyPartPrefixes(part, language, sensitivityLevel);
    return `${prefixes.join('')}${name}`;
  }

  private bodyPartPrefixes(part: BodyPartToken, language: Language, sensitivityLevel: BodyPartNameLevel): string[] {
    const prefixes: string[] = [];
    const statPart = bodyPartStatPart(part);
    const arousal = this.currentPlayerArousalStatus();
    if (arousal && STATUS_DESCRIPTIONS[arousal].groupRank !== 0) {
      prefixes.push(language === 'ja' ? '発情した、' : 'aroused ');
    }

    const recentOrgasms = this.player.recentOrgasmByPart[statPart] ?? 0;
    if (recentOrgasms >= 10) {
      prefixes.push(language === 'ja' ? 'イきっぱなしの' : 'overstimulated ');
    } else if (recentOrgasms >= 4) {
      prefixes.push(language === 'ja' ? '何度もイかされた' : 'cumming over and over ');
    } else if (recentOrgasms >= 1) {
      prefixes.push(language === 'ja' ? 'イったばかりの' : 'just cummed ');
    }

    if (recentOrgasms === 0) {
      const epPercent = this.playerEffectiveMaxEp() > 0 ? (this.player.ep / this.playerEffectiveMaxEp()) * 100 : 0;
      if (epPercent >= 20) {
        prefixes.push(this.bodyPartEpPrefix(part, language, epPercent));
      }
    }

    if (this.bodyPartHasIntrusionOrInsert(statPart)) {
      prefixes.push(language === 'ja' ? 'ぎちぎちの' : 'tightly filled ');
    }

    if (sensitivityLevel === 0 && prefixes.length === 0) {
      prefixes.push(this.bodyPartDefaultPrefix(part, language));
    }

    return prefixes;
  }

  private bodyPartEpPrefix(part: BodyPartToken, language: Language, epPercent: number): string {
    if (language === 'en') {
      if (epPercent >= 90) {
        return 'on the edge of cumming ';
      }
      if (epPercent >= 80) {
        return 'about to cum ';
      } 
      if (epPercent >= 60) {
        if (part === 'V') {
          return 'soft and melted ';
        }
        if (part === 'N' || part === 'C') {
          return 'erect ';
        }
        return 'throbbing ';
      } 
      if (epPercent >= 40) {
        if (part === 'V') {
          return 'hot and wet ';
        }
        if (part === 'N' || part === 'C') {
          return 'perky ';
        }
        return 'faintly aching ';
      }
      // epPercent >= 20
      if (part === 'V') {
        return 'slightly wet ';
      }
      if (part === 'N' || part === 'C') {
        return 'slightly hard ';
      }
      return 'warm ';
    }

    if (epPercent >= 90) {
      return 'イく寸前の';
    }
    if (epPercent >= 80) {
      return '今にもイきそうな';
    } 
    if (epPercent >= 60) {
      if (part === 'V') {
        return '蕩けきった';
      }
      if (part === 'N' || part === 'C') {
        return 'ピンと勃った';
      }
      return 'ジンジンと疼く';
    }
    if (epPercent >= 40) {
      if (part === 'V') {
        return '熱く濡れた';
      }
      if (part === 'N' || part === 'C') {
        return '半勃ちの';
      }
      return '甘く疼く';
    }
    // epPercent >= 20
    if (part === 'V') {
      return 'ほんのり湿った';
    }
    if (part === 'N' || part === 'C') {
      return '少し芯のある';
    }
    return '熱を帯びた';
  }

  private bodyPartDefaultPrefix(part: BodyPartToken, language: Language): string {
    if (language === 'en') {
      const prefixes: Record<BodyPartToken, string> = {
        A: 'closed ',
        B: 'cute ',
        C: 'hidden ',
        V: 'tightly closed ',
        M: 'narrow ',
        AI: 'healthy ',
        VI: 'tightly closed ',
        N: 'pink ',
        b: 'cute ',
        MI: 'healthy ',
        U: 'undeveloped ',
      };
      return prefixes[part];
    }

    const prefixes: Record<BodyPartToken, string> = {
      A: 'キュッと閉じた',
      B: '可憐な',
      C: '隠れた',
      V: 'びっちりと閉じた',
      M: '狭い',
      AI: '健康な',
      VI: '締まりのいい',
      N: 'ピンクの',
      b: 'かわいい',
      MI: '健康な',
      U: '未開発の',
    };
    return prefixes[part];
  }

  private bodyPartHasIntrusionOrInsert(part: EpDamagePart): boolean {
    const statusByPart: Partial<Record<EpDamagePart, StatusEffect[]>> = {
      A: ['IntrudedA', 'InsertA'],
      V: ['IntrudedV', 'InsertV'],
      M: ['IntrudedM', 'InsertM'],
    };
    const statuses = statusByPart[part];
    if (!statuses) {
      return false;
    }

    return this.enemies.some((enemy) => !enemy.isDefeated && statuses.some((status) => enemy.hasStatus(status)));
  }

  private intrusionPartDisplayNameForContext(
    context: Partial<BattleEventContext> | undefined,
    language: Language,
  ): string {
    if (!context) {
      return '';
    }

    if (context.intrusionPart) {
      return this.interpolateIntrusionPartText(context.intrusionPart, context, language);
    }

    const owner = context.statusOwner instanceof Enemy
      ? context.statusOwner
      : context.triggerEnemy ?? (context.actor instanceof Enemy ? context.actor : undefined) ?? context.selectedEnemy;

    if (owner?.definition.intrusionPart) {
      return this.interpolateIntrusionPartText(owner.definition.intrusionPart, { ...context, actor: owner }, language);
    }

    return '';
  }

  private interpolateIntrusionPartText(
    text: LocalizedText,
    context: Partial<BattleEventContext>,
    language: Language,
  ): string {
    const owner = context.statusOwner instanceof Enemy
      ? context.statusOwner
      : context.triggerEnemy ?? (context.actor instanceof Enemy ? context.actor : undefined) ?? context.selectedEnemy;
    const enemyName = owner ? this.combatantDisplayNameForLanguage(owner, language) : '';
    return localize(text, language)
      .split('{enemy}').join(enemyName)
      .split('{player}').join(this.combatantDisplayNameForLanguage(this.player, language));
  }

  private battleLogEnd(): number {
    let end = this.battleLogs.length;
    while (end > 0 && (this.battleLogs[end - 1].spacing ?? 0) > 0) end--;
    return end;
  }

  private battleLogScrollbarTravel(): number {
    return this.logHitArea.height - 2 * this.logLayout.topPadding - this.logScrollbar.height;
  }

  private maxBattleLogScrollOffset(): number {
    const { topPadding, bottomMargin, entryGap, lineHeight } = this.logLayout;
    const available = this.logHitArea.height - topPadding - bottomMargin;
    const end = this.battleLogEnd();
    const language = SETTINGS_STATE.language;
    let used = 0;
    let texts = 0;
    for (let index = 0; index < end; index++) {
      const entry = this.battleLogs[index];
      if (entry.spacing && entry.spacing > 0) {
        if (texts > 0) used += lineHeight * entry.spacing;
      } else {
        let measure = this.logMeasurements.get(entry);
        if (!measure || measure.language !== language) {
          const value = this.formatBattleLogEntry(entry);
          this.logMeasureText.setFontStyle(entry.kind === 'important' ? 'bold' : 'normal');
          this.logMeasureText.setText(value);
          measure = { language, height: this.logMeasureText.height, blank: !value.trim() };
          this.logMeasurements.set(entry, measure);
        }
        if (!texts && measure.blank) continue;
        used += measure.height + (texts ? entryGap : 0);
        texts++;
        if (texts === 1) continue; // Always include the first message, even if it alone fills the panel.
      }
      if (texts > this.logTextObjects.length || used > available) {
        return end - index;
      }
    }
    return 0;
  }

  private renderBattleLog(): void {
    if (!this.logPanel) {
      return;
    }

    const { topPadding, bottomMargin, entryGap, lineHeight } = this.logLayout;
    const panelHeight = this.logHitArea.height;
    const maxOffset = this.logHistoryMode ? this.maxBattleLogScrollOffset() : 0;
    this.logScrollOffset = Phaser.Math.Clamp(this.logScrollOffset, 0, maxOffset);

    this.logResizeHandle.setVisible(this.logHistoryMode);

    // Preserve the rasterized text for entries that move when appending or scrolling.
    // Match by entry, not by the displayed string (duplicates can have different pulses).
    const endExclusive = this.battleLogEnd() - this.logScrollOffset;
    const slots = new Map<BattleLogEntry, number>();
    let slot = this.logTextObjects.length;
    for (let i = endExclusive - 1; i >= 0 && slot; i--) {
      const entry = this.battleLogs[i];
      if ((entry.spacing ?? 0) <= 0) slots.set(entry, --slot);
    }
    const ordered = new Array<Phaser.GameObjects.Text>(this.logTextObjects.length);
    const free: Phaser.GameObjects.Text[] = [];
    for (const text of this.logTextObjects) {
      const index = slots.get(text.getData('logEntry'));
      if (index === undefined) free.push(text);
      else ordered[index] = text;
      if (text.getData('logPulse')) {
        this.tweens.killTweensOf(text);
        text.setScale(1);
        text.setData('logPulse', false);
      }
    }
    for (let i = 0; i < ordered.length; i++) ordered[i] ??= free.pop()!;
    this.logTextObjects = ordered;

    let cursorY = panelHeight - bottomMargin;
    let textIndex = this.logTextObjects.length - 1;
    const renderedTexts: Phaser.GameObjects.Text[] = [];
    for (let entryIndex = endExclusive - 1; entryIndex >= 0 && textIndex >= 0; entryIndex -= 1) {
      const entry = this.battleLogs[entryIndex];
      if (entry.spacing && entry.spacing > 0) {
        if (renderedTexts.length) cursorY -= lineHeight * entry.spacing;
        continue;
      }

      const text = this.logTextObjects[textIndex];
      const color = this.logColor(entry.kind);
      if (text.style.color !== color) text.setColor(color);
      text.setFontStyle(entry.kind === 'important' ? 'bold' : 'normal');
      text.setText(this.formatBattleLogEntry(entry));
      text.setData('logEntry', entry);
      const nextY = cursorY - text.height;
      if (nextY < topPadding && renderedTexts.length > 0) {
        break;
      }

      if (nextY < topPadding) {
        // A single wrapped entry can be taller than the resized window.
        const cropY = maxOffset > 0 && this.logScrollOffset === maxOffset ? 0 : topPadding - nextY;
        text.setCrop(0, cropY, text.width, cursorY - topPadding);
        text.setY(topPadding - cropY);
      } else {
        text.setCrop();
        text.setY(nextY);
      }
      text.setVisible(true);
      renderedTexts.unshift(text);
      cursorY = text.y - entryGap;
      textIndex -= 1;
    }

    for (let i = 0; i <= textIndex; i++) ordered[i].setVisible(false);

    const oldestVisible = maxOffset > 0 && this.logScrollOffset === maxOffset
      ? renderedTexts.find(text => text.text.trim())
      : undefined;
    const shift = oldestVisible ? oldestVisible.y - topPadding : 0;
    renderedTexts.forEach((text) => {
      if (shift) text.setY(text.y - shift);
      text.setAlpha(this.logLineAlpha(text.y, topPadding, lineHeight));
    });

    this.logScrollbar.setVisible(this.logHistoryMode && maxOffset > 0);
    if (this.logScrollbar.visible) {
      const scrollbarTop = topPadding;
      const scrollbarTravel = this.battleLogScrollbarTravel();
      const y = scrollbarTop + scrollbarTravel - (this.logScrollOffset / Math.max(1, maxOffset)) * scrollbarTravel;
      this.logScrollbar.setY(y);
    }
  }

  private logLineAlpha(textY: number, topPadding: number, lineHeight: number): number {
    const rowFromTop = Math.floor((textY - topPadding) / lineHeight);
    if (rowFromTop >= 3) return 1;
    const inactive = rowFromTop <= 0 ? 0.35 : rowFromTop === 1 ? 0.5 : 0.68;
    return inactive + (1 - inactive) * this.logPaper.focusAt(textY + lineHeight / 2);
  }

  private formatBattleLogEntry(entry: BattleLogEntry): string {
    return localize(entry.text);
  }

  private logColor(kind: BattleLogKind): string {
    return battleLogColor(kind);
  }

  private pulseBattleLogEntry(entryId: number): void {
    const text = this.logTextObjects.find((candidate) => candidate.visible && candidate.getData('logEntry')?.id === entryId);
    if (!text) {
      return;
    }

    this.tweens.killTweensOf(text);
    text.setData('logPulse', true);
    text.setScale(1.1);
    this.tweens.add({
      targets: text,
      scaleX: 1,
      scaleY: 1,
      duration: 260,
      ease: 'Sine.easeOut',
    });
  }
}
