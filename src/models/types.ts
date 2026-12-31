import type { Enemy, Player } from './Combatants';
import type { LocalizedText } from './localization';
import type { PlayerState } from '../data/playerStates';

export type StatusEffect = import('../data/statuses').StatusEffect;
export type AttackAttribute = 'strike' | 'slash' | 'slice' | 'love' | 'blackLove' | 'mucus' | 'aphrodisiacMucus';
export const EP_DAMAGE_PARTS = ['A', 'B', 'C', 'V', 'M'] as const;
export type EpDamagePart = typeof EP_DAMAGE_PARTS[number];
export type EpDamagePartMode = 'static' | 'actorIntruded' | 'lastPlayerEpDamageParts';
export type EffectTarget = 'player' | 'self' | 'selectedEnemy' | 'triggerEnemy' | 'allEnemies'; // player=プレイヤー / self=実行主体 / selectedEnemy=カード・効果の解決対象敵 / triggerEnemy=発火元の敵 / allEnemies=生存敵全員。
// effect(kind, target, amount, options?) で定義。optionsはEffectDefinitionの任意項目。通常はtimes/chance/flavorsを使用可能（例外は各行参照）。
export type EffectKind =
  | 'repeatSequence' // hpCost/statusCostを各回の前に支払いsequenceを最大amount回。生存接続先・HP余力・スタック不足で停止。times/chance/percentOf/perStackは子効果側で設定。
  | 'blockToHpDamage' // playerのblock×amountを切上げて消費し、対象へ同量のダメージ。0<amount<=1。
  | 'epHold' // player専用。amount=1。次の絶頂を1回だけ我慢する。既存の蓄積分を保ち、待機回数は重複しない。
  | 'epReserveGain' // player専用。amount×percentOf等の分だけ快感値下限を増加。上限は有効最大EP×快感値下限の上限率。
  | 'inspectDeck' // 山札上amount枚を閲覧。takeCount枚を手札へ、残りを任意に捨てる。player専用。
  | 'exhaustHandDraw' // 手札から任意枚数を戦闘中除外し、同枚数ドロー。player専用、amount=0。
  | 'removeGeneratedCards' // 手札・山札・捨て札の生成由来カードを全消去。player専用、amount=0。
  | 'transformGeneratedCards' // 手札の生成由来カードをcardIdへ変換。player専用、amount=0。
  | 'chooseEffect' // choicesから1つ実行。growthUses回まで、未選択効果の倍率を1段増やす。player専用、amount=0。
  | 'clearConnections' // 対象敵のconnectionPartsにある挿入・侵入を解除。amount=0。
  | 'hpDamage' // ダメージ: target=対象, amount>=0; options: attackAttribute, damageEffectPart, percentOf, randomAmount, perStack。
  | 'epDamage' // 快感値付与: target=対象, amount>=0（小数可、全倍率適用後に切捨て）; options: epDamageParts/epDamagePartMode, attackAttribute, percentOf, randomAmount, perStack。
  | 'hpHeal' // HP回復: target=対象, amount>=0; options: percentOf, randomAmount, perStack。最大HPまで回復。
  | 'epHeal' // 快感値減少: target=対象, amount>=0; options: percentOf, randomAmount, perStack。下限0。プレイヤーEPがEPReserveを下回るとReserveも同値へ減少。
  | 'epReserveHeal' // EPReserve減少: target=player, amount>=0; options: percentOf, randomAmount, perStack。下限0。
  | 'block' // ブロック追加: target=対象, amount>=0; options: percentOf, randomAmount, perStack。
  | 'drawCards' // ドロー: target=player, amount=枚数（0以上の整数）; options: randomAmount, onlyDuringPlayerTurn。times/chance/perStack/効果固有flavorsは非対応。
  | 'addCardToHand' // 手札追加: target=player, amount=枚数（0以上の整数）, options.cardId必須; options: cardAddVariant, status, randomAmount, onlyDuringPlayerTurn。times/chance/perStack/効果固有flavorsは非対応。
  | 'energyGain' // プレイヤーのエナジー増減: target=player, amount=整数（負数で消費）; options: percentOf, randomAmount, perStack。
  | 'status' // 状態付与: target=対象, amount=スタック数（正の整数）, options.status（指定状態にする）または statusGroup（amount段階上昇）; options: stacks（amountより優先）, perStack。timesは無視。
  | 'removeStatus' // 状態解除: target=対象, amount=0; options.status または statusGroupを指定（状態trigger内は発火元状態を省略時に使用）。
  | 'discardHand' // 手札を全て捨てる: target=player, amount=0。枚数指定なし。
  | 'setEpReserve' // EPReserve固定設定: target=player, amount>=0（端数切上げ、有効最大EPまで）; options: percentOf, randomAmount, perStack。現在EPを超えたらEPも同値へ上昇（絶頂処理なし）。
  | 'setEpReserveRatio' // 現在EPを超えたらEPも同値へ上昇（絶頂処理なし）。EPReserve割合設定: target=player, amount=0～1（1=基準値の100%、端数切捨て）; options.ratioBaseで基準選択（既定は有効最大EP）。percentOf/randomAmount/perStackは使用しない。
  | 'setEp' // EP固定設定: target=player, amount>=0（端数切上げ、有効最大EPまで）; options: percentOf, randomAmount, perStack。Reserveを下回ればReserveも同値へ減少、絶頂処理なし。
  | 'setEpRatio' // EP割合設定: target=player, amount=0～1（1=基準値の100%、端数切捨て）; options.ratioBaseで基準選択（既定は有効最大EP）。percentOf/randomAmount/perStackは使用しない。Reserveを下回ればReserveも同値へ減少、絶頂処理なし。
  | 'retainBlock' // 今ターンのブロック持越しを有効化: target=player, amount=0。
  | 'hpDrain'; // 敵HPを吸収してプレイヤーHP回復: target=敵, amount>=0; options: percentOf, randomAmount, perStack。
export type StatusOwner = 'player' | 'enemy';
export type StatusConsumeRule = 'none' | 'one' | 'allWhileEnergy';
export type StatusVisualKey = 'breathAndEnergyPulse' | 'playerTremble' | 'addCardFromPlayerFadeIn' | 'faintedDrop';
export type StatusModifierKind = 'epDamageTakenMultiplier' | 'hpDamageTakenMultiplier' | 'epMaxMultiplier';
export type CardPlayCondition = 'none' | 'noCardsPlayedThisTurn';
export type CardCategory = 'attack' | 'utility' | 'caress' | 'lust' | 'physiology' | 'remedy' | 'noMotion';
export type EnemyTrait = 'male' | 'softBody' | 'sexToy';
export type Rarity = 'starter' | 'common' | 'uncommon' | 'rare' | 'event';
export type BattleEventSource = 'card' | 'enemyIntent' | 'relic' | 'status' | 'system';
export type BattleLogKind = 'system' | 'status' | 'important' | 'narration' | 'quote';
export type StatusNoticeLevel = 'normal' | 'important';
export type EnemyDeathCause = 'hpDamage' | 'hpDrain' | 'selfHpDamage';
export type BodyPartStatusKind = 'insert' | 'intruded';
export const FLAVOR_EVENTS = {
  Battle: {
    Won: 'battle.won',
    PlayerTurnStart: 'battle.playerTurnStart',
    EnemyTurnStart: 'battle.enemyTurnStart',
    ContinuousOrgasms: 'battle.continuousOrgasms',
    PlayerEpDamageQuote: 'battle.playerEpDamageQuote',
    PlayerEpDamageUnfelt: 'battle.playerEpDamageUnfelt',
    PlayerOrgasmAfterglow: 'battle.playerOrgasmAfterglow',
    PlayerOrgasmFirstQuote: 'battle.playerOrgasmFirstQuote',
    FirstHoldRelease: 'battle.firstHoldRelease',
    PlayerOrgasmFatalQuote: 'battle.playerOrgasmFatalQuote',
    PlayerOrgasmFirst: 'battle.playerOrgasmFirst',
    PlayerOrgasmRepeatQuote: 'battle.playerOrgasmRepeatQuote',
    PlayerOrgasmRepeat: 'battle.playerOrgasmRepeat',
    EnemyOrgasm: 'battle.enemyOrgasm',
    HeldEpDecay: 'battle.heldEpDecay',
    AftershocksAfterConsumption: 'battle.aftershocksAfterConsumption',
    SensitivityLevelUp: 'battle.sensitivityLevelUp',
    PortraitSigilTouch: 'battle.portraitSigilTouch',
    PortraitBodyTouch: 'battle.portraitBodyTouch',
    PortraitHeadTouch: 'battle.portraitHeadTouch',
  },
  Card: {
    Hover: 'card.hover',
    Play: 'card.play',
    Resolved: 'card.resolved', // カード本体・派生効果・絶頂・除去処理の完了後。flavorValueのplayerCummed / enemyCummedは今回の実績（真偽値）。
    PurgeFailed: 'card.purgeFailed',
    RejectEnergy: 'card.rejectEnergy',
    RejectBound: 'card.rejectBound',
    RejectCraving: 'card.rejectCraving',
    RejectCondition: 'card.rejectCondition',
  },
  Effect: {
    Trigger: 'effect.trigger',
    ChanceSuccess: 'effect.chanceSuccess',
    ChanceFailure: 'effect.chanceFailure',
    RandomAmountMin: 'effect.randomAmountMin',
    RandomAmountMax: 'effect.randomAmountMax',
    RandomAmountOther: 'effect.randomAmountOther',
    AddCardToHand: 'effect.addCardToHand',
    DrawCards: 'effect.drawCards',
    DiscardHand: 'effect.discardHand',
    SetEpReserveRatio: 'effect.setEpReserveRatio',
    SetEpReserve: 'effect.setEpReserve',
    SetEp: 'effect.setEp',
    SetEpRatio: 'effect.setEpRatio',
    RetainBlock: 'effect.retainBlock',
    EpReserveHeal: 'effect.epReserveHeal',
    EnergyChange: 'effect.energyChange',
    HpHeal: 'effect.hpHeal',
    EpHeal: 'effect.epHeal',
    BlockGain: 'effect.blockGain',
    HpDamage: 'effect.hpDamage',
    EpDamage: 'effect.epDamage',
    HpDrain: 'effect.hpDrain',
  },
  Status: {
    Trigger: 'status.trigger',
    Apply: 'status.apply',
    ApplyImportant: 'status.applyImportant',
    Infest: 'status.infest',
    ApplyMiss: 'status.applyMiss',
    Change: 'status.change',
    ChangeImportant: 'status.changeImportant',
    Remove: 'status.remove',
    EnergyRecoveryBlocked: 'status.energyRecoveryBlocked',
    EpDamageOverridden: 'status.epDamageOverridden',
  },
  Relic: {
    Trigger: 'relic.trigger',
  },
  Enemy: {
    Intent: 'enemy.intent',
    IntentWarning: 'enemy.intentWarning',
    IntentFallback: 'enemy.intentFallback',
    IntentFailed: 'enemy.intentFailed',
    OrgasmAftershocksOverload: 'enemy.orgasmAftershocksOverload',
    DeathHpDamage: 'enemy.deathHpDamage',
    DeathHpDrain: 'enemy.deathHpDrain',
  },
} as const;
type DeepValueOf<T> = T extends object ? DeepValueOf<T[keyof T]> : T;
export type BattleFlavorEvent = DeepValueOf<typeof FLAVOR_EVENTS>;
export type ConditionTarget = 'player' | 'actor' | 'self' | 'selectedEnemy' | 'triggerEnemy' | 'statusOwner';
export type ConditionKind =
  | 'status'
  | 'relic'
  | 'enemyTrait'
  | 'enemyHasBindingAction' // targetの敵がBound付与行動を持つか。eq/notEqとvalue: booleanで判定。
  | 'enemyOrgasmAftershocks' // 対象敵が絶頂余韻中か（Charmによる行動上書きも含む）。eq/notEqとvalue: boolean。
  | 'hasEp' // targetの最大EPが正か。eq/notEqとvalue:booleanで判定。
  | 'enemyHasEIntents' // targetの敵のintents_Eが空でないか。eq/notEqとvalue: booleanで判定。
  | 'bodyPartStatus'
  | 'activeCardSelfEpPart' // カード効果処理中の自身が快感を受ける部位。partsとhas/notHasで指定。
  | 'playerState'
  | 'cardsPlayedThisTurn'
  | 'intentUsageCount'
  | 'playerOrgasmsThisBattle' // プレイヤーのこの戦闘中の絶頂回数。valueに0以上の整数を指定して比較。
  | 'flavorValue'
  | 'purgeCausedOrgasm'
  | 'purgeWillCauseOrgasm'
  | 'isPlayerTurn'
  | 'hp'
  | 'hpPercent'
  | 'ep'
  | 'epPercent'
  | 'block'
  | 'aliveEnemyCount';
export type ConditionOperator = 'eq' | 'notEq' | 'gt' | 'gte' | 'lt' | 'lte' | 'has' | 'notHas';
export const EFFECT_TIMINGS = {
  Passive: 'passive',
  BattleStart: 'battleStart',
  MapStageStart: 'mapStageStart',
  MapMove: 'mapMove',
  MapBattle: 'mapBattle',
  MapEventEnd: 'mapEventEnd',
  MapRest: 'mapRest',
  MapSideEnter: 'mapSideEnter',
  MapSideExit: 'mapSideExit',
  TurnStart: 'turnStart',
  EnemyOrgasm: 'enemyOrgasm',
  PlayerOrgasm: 'playerOrgasm',
  PlayerOrgasmRecovered: 'playerOrgasmRecovered',
  DamageCalculation: 'damageCalculation',
  EnemyDamaged: 'enemyDamaged',
  CardDrawn: 'cardDrawn',
  BlockGained: 'blockGained',
  PurgePlayed: 'purgePlayed',
  StatusApplied: 'statusApplied',
  PlayerActionStart: 'playerActionStart',
} as const;
export type EffectTiming = typeof EFFECT_TIMINGS[keyof typeof EFFECT_TIMINGS];

export type HpDrainValue = number | 'targetMaxEp';
export type EpRatioBase = 'playerMaxEp' | 'playerCurrentEp' | 'playerEpReserve'; // 割合設定の基準: 有効最大EP / 実行直前の現在EP / 実行直前の快感値下限。
export type EffectPercentOf = 'playerMaxHp' | 'playerMaxEp' | 'playerBaseMaxEp' | 'selfCurrentHp' | 'selfMaxEp' | 'targetMaxEp'; // 基準値×amount。epDamageは端数を保持し、他は切上げ。playerMaxEp=補正後、playerBaseMaxEp=補正前。self*/targetMaxEpは効果対象の敵を参照。
export type CardAddVariant = 'default' | 'purgeForStatusOwner' | 'pulloutForStatusOwner' | 'wriggleFreeForStatusOwner';

export interface StatusApplication {
  effect: StatusEffect;
  stacks: number;
}

export type QuoteActing = 'torture' | 'hell' | 'craving' | 'breathless' | 'battered' | 'aroused' | 'general' | 'common';

export interface BattleFlavorLine {
  acting?: QuoteActing[];
  epOutcome?: 'peak' | 'below'; // 未指定は両方で使う
  // 発動前に流用する役。only は発動前専用、fallback は同ランクの中立候補。
  holdApproach?: { acting: QuoteActing[]; only?: boolean; fallback?: boolean };
  bubble?: ReactionBubble; // カードホバー・立ち絵タッチの枠。引用符は台詞、丸括弧は思考。
  cry?: ReactionCry;
  link?: LocalizedText;
  kind: BattleLogKind;
  text: LocalizedText;
  conditions?: ConditionDefinition[]; // 個々の抽選候補を絞るAND条件。省略時は候補に残す。
}

export interface BattleFlavorVariant {
  conditions?: ConditionDefinition[];
  suppressKinds?: BattleLogKind[]; // 条件成立時、この種類の後続候補を抑止。既に先行候補が選ばれた種類は維持。
  lines: BattleFlavorLine[];
}

export type BattleFlavorEntry = BattleFlavorLine | BattleFlavorVariant;
export type BattleFlavorSet = Partial<Record<BattleFlavorEvent, BattleFlavorEntry[]>>;

export type ReactionBubble = 'cloud' | 'wing' | 'milk' | 'heart' | 'honey' | 'memo' | 'pant' | 'dizzy' | 'pulse'
  | 'splash' | 'avalanche' | 'breach' | 'overload' | 'rupture' | 'bleed' | 'nectar' | 'burst' | 'gasp';
export type ReactionCry = 'sharp' | 'twitch' | 'double' | 'loose' | 'lean' | 'waist';
export type ReactionFlag = PlayerState | EnemyTrait | CardCategory | 'DesperateToCum' | 'Frustrated' | 'MultipleOrgasmsTorture'
  | 'sameCardName' | 'selfOnly' | 'orgasmCrisis'
  | 'prologue' | 'Starvation' | 'OrgasmsHell' | 'InHeat' | 'Horny' | 'mildDesire'
  | 'vaConnected' | 'vaInserted' | 'maleInsert' | 'defensiveInsert' | 'intrusion' | 'slimeIntrusion' | 'defensiveConnection'
  | 'edgingAddiction' | 'arousalLevel' | 'heldFull' | 'held' | 'willPeak' | 'enemyHp' | 'enemyEp' | 'selfEp' | 'hold' | 'escape' | 'charm'
  | 'energy' | 'paidAftershocks' | 'peakedThisTurn' | 'cravingLock' | 'boundLock' | 'mouthLock' | 'connectionLock' | 'arousalLock';
export type ReactionTable = 'heldSelf' | 'idle' | 'portrait' | 'blocked' | 'exhaustion' | 'craving' | 'remedy' | 'escape' | 'focus'
  | 'damage' | 'enemyEp' | 'bothEp' | 'selfEp' | 'hold' | 'utility' | 'physiology' | 'charm';
export type ReactionQuote = string | { en: string; ja: string; bubble?: ReactionBubble; cry?: ReactionCry | 'normal' };
export interface ReactionRule {
  idleFor?: string[]; // 待機時、このうちいずれかの基本グループが選ばれた場合だけ追加抽選
  pool?: string; // 同じ抽選グループの一致行をまとめる
  cry?: ReactionCry; // しっぽを付けない輪郭
  link?: LocalizedText; // 同じ枠を連結する続きの台詞
  when?: ReactionFlag[];
  conditions?: ConditionDefinition[];
  bubble: ReactionBubble;
  quotes: ReactionQuote[];
  gagged?: ReactionQuote[];
}
export interface ReactionRoute {
  when: ReactionFlag[];
  tables: ReactionTable[];
}

export interface ConditionDefinition {
  kind: ConditionKind;
  operator: ConditionOperator;
  target?: ConditionTarget;
  status?: StatusEffect;
  statuses?: StatusEffect[];
  enemyTrait?: EnemyTrait;
  enemyTraits?: EnemyTrait[];
  parts?: EpDamagePart[];
  bodyPartStatusKinds?: BodyPartStatusKind[];
  playerState?: PlayerState;
  relicId?: string;
  relicIds?: string[];
  value?: number | boolean;
  valueKey?: string;
}

export interface CardDisplayNameRule {
  artworkId?: string;
  conditions: ConditionDefinition[];
  name: LocalizedText;
}

export interface BattleEventContext {
  source: BattleEventSource;
  sourceName: string;
  sourceId?: string;
  player: Player;
  enemies: Enemy[];
  actor: Player | Enemy;
  target?: Player | Enemy;
  selectedEnemy?: Enemy;
  triggerEnemy?: Enemy;
  statusOwner?: Player | Enemy;
  card?: CardDefinition;
  cardInstance?: CardInstance;
  damageOrigin?: BattleEventSource; // 派生・共有ダメージでも起点を保持。レリック由来の判定除外用。
  cardOrgasmStart?: number; // 今回使用開始時の実績。条件付き後段効果で参照。
  cardSelfEpDamagePlan?: { repeats: number; parts: EpDamagePart[] }; // 使用開始時の接続由来の自傷回数・部位。途中の敵撃破で減らさない。
  intent?: EnemyIntent;
  intentKey?: string;
  intentUsageCount?: number;
  relic?: RelicDefinition;
  status?: StatusEffect;
  statusStacks?: number;
  statusTrigger?: StatusTriggerDefinition;
  intrusionPart?: LocalizedText;
  amount?: number;
  rawAmount?: number;
  modifiedAmount?: number;
  actualHpDamage?: number;
  blockedAmount?: number;
  causedOrgasm?: boolean;
  purgeCausedOrgasm?: boolean;
  purgeWillCauseOrgasm?: boolean;
  cardsPlayedThisTurn?: number;
  isPlayerTurn?: boolean;
  skipEffectKinds?: ReadonlySet<EffectKind>;
  contactAtStart?: ReadonlySet<StatusEffect>; // 敵行動中に新たに付いた接続は次回から
  flavorValues?: Record<string, LocalizedText | string | number | boolean | undefined>;
}

export interface EffectDefinition {
  tipAction?: LocalizedText | false; // 状態・レリックTipsでこの効果の動作部分を意訳。falseはこの効果だけ非表示。
  sequence?: EffectDefinition[]; // repeatSequenceの1巡分。記載順に実行。
  hpCost?: number; // repeatSequenceの各回に支払うHP。ブロックを無視し、支払後HP1以上を必要とする。
  statusCost?: { status: StatusEffect; amount: number }; // repeatSequenceの各回に消費する状態。
  unlessPlayerOrgasm?: boolean; // 今回のカード使用で一度でも絶頂した場合は実行しない。

  takeCount?: number; // inspectDeck: 手札へ取る枚数（1以上）。候補不足なら存在枚数まで。
  choices?: EffectDefinition[]; // chooseEffect: 選択肢。textIdとgrowthUsesで個体別の成長を設定。
  growthUses?: number; // chooseEffect: 成長が起こる使用回数。省略時0、非負整数。
  connectionParts?: ('M' | 'V' | 'A')[]; // clearConnections: 解除する部位。1件以上。
  targetConditions?: ConditionDefinition[]; // 対象ごとに判定する追加条件。selectedEnemyは現在解決する敵。
  textId?: string; // 同一対象・効果が複数ある時の説明参照名。カード内で一意。{effect.名前.amount}等で使用。
  kind: EffectKind; // 必須: 効果の種類。専用オプション・例外はEffectKindの各行を参照。
  target: EffectTarget; // 必須: 効果対象。プレイヤー専用効果にはplayerを指定。
  amount: number; // 必須: 基本量（通常0以上）。割合設定は0～1、energyGainは負数可。未使用の効果は0。
  times: number; // 1以上の整数。effect()では省略時1。status/drawCards/addCardToHandは繰返し対象外。
  percentOf?: EffectPercentOf; // 基準値×amount。epDamageは端数を保持し、他は切上げ。直接割合設定の2種には使用しない。
  ratioBase?: EpRatioBase; // setEpRatio/setEpReserveRatio専用。省略時playerMaxEp。選択した基準値×amountを切捨て、繰返し時は毎回再取得。
  status?: StatusEffect; // status時必須。removeStatusの解除対象、部位別追加カードの原因状態にも使用。
  statusGroup?: string; // exclusiveGroup名。status は amount 段階上げ、removeStatus はグループを解除。status と排他。
  stacks?: number; // status用: 正の整数。省略時は計算済みamountを付与数とする。
  attackAttribute?: AttackAttribute; // 攻撃演出の属性。strike/slash/slice/love/blackLove/mucus/aphrodisiacMucus。
  damageEffectPart?: EpDamagePart; // プレイヤーへのhpDamageの攻撃演出位置。省略時は従来の中央。快感値や感度計算には影響しない。
  epDamageParts?: EpDamagePart[]; // 快感値付与の部位: A/B/C/V/M。複数指定可。
  epDamagePartRules?: { conditions: ConditionDefinition[]; parts: EpDamagePart[] }[]; // 最初に条件が一致した部位を使用。未一致なら通常の部位設定を使用。
  epDamagePartMode?: EpDamagePartMode; // static=指定部位 / actorIntruded=実行主体の侵入部位 / lastPlayerEpDamageParts=プレイヤーが直前に快感を受けた部位。
  cardId?: string; // addCardToHand時必須: CARD_DEFINITIONSの登録キー。
  cardAddVariant?: CardAddVariant; // addCardToHand用: default=通常 / *ForStatusOwner=原因状態に合わせて除去カードを生成。
  perStack?: boolean; // 状態triggerからの実行時、計算済み効果量×statusStacks。直接割合設定・ドロー・手札追加には使用しない。
  onlyDuringPlayerTurn?: boolean; // trueならプレイヤーターン中のみ実行。省略時は制限なし。
  chance?: number; // 0～1（1=100%）。省略時は必ず実行。ドロー・手札追加には使用しない。
  chancePerStack?: boolean; // trueなら発動元状態の各スタックで独立抽選した「1回以上成功」の確率を使用。chance必須、効果は1回だけ実行。
  chanceBonusStatus?: StatusEffect; // chance指定時、確率にスタック補正を加える状態。
  chanceBonusTarget?: ConditionTarget; // 補正スタックを読む対象。省略時player。
  chanceBonusPerStack?: number; // chanceへの1スタック当たり加算（負数可）。最終確率は0～1に制限。
  randomAmount?: { // 基本量/percentOfの代わりに整数を抽選。直接割合設定には使用しない。
    min: number; // 最小値を含む（切上げ）。通常0以上、energyGainは負数可。
    max: number; // 最大値を含む（切上げ）。min以上。
  };
  flavors?: BattleFlavorSet; // effect.trigger/chanceSuccess/chanceFailure/randomAmount*等の文章。ドロー・手札追加は共通フレーバーを使用。
}

export interface PlayerEpDamageRecord {
  amount: number;
  parts: EpDamagePart[];
  causedOrgasm: boolean;
  source: BattleEventSource;
  sourceName: string;
  sourceId?: string;
}

export interface RelicTriggerDefinition {
  tipTiming?: LocalizedText; // Tips内で発動タイミングの表現だけ差し替える。
  tipAction?: LocalizedText; // 一組の効果を一つの動作として意訳。条件・確率は別途自動表示。
  orgasmInterval?: number; // playerOrgasm用。ラン累計絶頂回数がこの正整数の倍数を通過するごとに発動。
  orgasmPhase?: 'damage'; // playerOrgasmの敵に快感値を与える効果用。自分の絶頂時のダメージと同時、連続省略分は各回の補正後の量を合算。
  timing: EffectTiming;
  effects: EffectDefinition[];
  conditions?: ConditionDefinition[];
  chance?: number;
  flavors?: BattleFlavorSet;
}

export interface EnemyReactionRule {
  id: string;
  trigger: EnemyReactionTrigger;
  effects?: EffectDefinition[];
  variants?: EnemyReactionVariant[];
  conditions?: ConditionDefinition[];
  priority?: number;
  timing?: EnemyReactionTiming;
  flavors?: BattleFlavorSet;
}

export interface EnemyReactionVariant {
  id: string;
  effects: EffectDefinition[];
  conditions?: ConditionDefinition[];
  flavors?: BattleFlavorSet;
}

export interface EnemyReactionTrigger {
  kind: 'playerSelfEpDamage';
  parts?: EpDamagePart[];
  minBaseAmount?: number;
  cardIds?: string[];
  categories?: CardCategory[];
}

export type EnemyReactionTiming = 'beforePlayerSelfEpDamage' | 'afterCardPlay' | 'afterPlayerSelfEpDamage';

export interface StatusModifierDefinition {
  kind: StatusModifierKind;
  amount: number;
  target: EffectTarget | 'statusOwner'; // statusOwnerなら状態を所持する側へ適用。受ける快感値の倍率はプレイヤー・敵共通の1値で設定。
}

export interface StatusTriggerDefinition {
  tipTiming?: LocalizedText; // Tips内で発動タイミングの表現だけ差し替える。
  tipAction?: LocalizedText; // 一組の効果を一つの動作として意訳。条件・確率は別途自動表示。
  timing: EffectTiming;
  effects: EffectDefinition[];
  modifiers?: StatusModifierDefinition[];
  visuals?: StatusVisualKey[];
  portraitEvent?: PortraitEvent; // プレイヤーのトリガー処理開始から消費・全反復演出の完了まで有効な立ち絵要因。
  consumeRule?: StatusConsumeRule; // none=消費なし / one=1消費 / allWhileEnergy=エナジーが残る間、まとめて消費しeffectsを反復。
  stacksPerEnergy?: number; // allWhileEnergy用: 1回に消費するスタック数（1以上の整数、既定1）。端数も消費して1回実行。
  initialFreeStacks?: number; // allWhileEnergy用: 反復前にエナジー・effects消費なしで減らす数（非負整数、既定0）。エナジー0でも実行。
  initialVisuals?: StatusVisualKey[]; // initialFreeStacksを実際に消費した時だけ再生する演出。省略時なし。
  conditions?: ConditionDefinition[]; // 全条件が成立した場合のみ実行（AND）。省略/空配列は無条件。
  chance?: number;
  guaranteedWhen?: ConditionDefinition[]; // chanceの抽選を省き成功にする条件（全条件成立時）。省略・空配列は通常抽選。
  order?: number;
  flavors?: BattleFlavorSet;
}

export interface EnemyIntentOverride {
  tipExceptStatus?: StatusEffect; // Tipsに明示する、別の行動テーブルを優先させる敵側の状態。
  pool: string; // e=誘惑、b=拘束。その他は敵のadditionalIntentPoolsのキー。
  priority: number; // 大きいほど優先。同値なら敵の状態、プレイヤーの状態、レリックの順。
  requirePoolOnEnemy?: boolean; // 対象敵に候補がなければ状態付与がMISS。
  cancelAftershocks?: boolean; // 余韻の強制行動を取り消す。
}
export interface CardCategoryRestriction {
  mode: 'allowOnly' | 'forbid';
  categories: CardCategory[]; // いずれかの属性を持つカードを許可または禁止。
  priority?: number; // 複数の制限が同時に拒否する場合のログ優先度。既定0。
  rejectEvent?: BattleFlavorEvent; // 使用不可時の口上。省略時は制限文。
}

export interface StatusDefinition {
  enemyIntentOverride?: EnemyIntentOverride;
  cardRestriction?: CardCategoryRestriction;
  epRetaliation?: { amount: number; selfAmount: number }; // 敵の行動でプレイヤーが実際の快感値を受けるたび、スタックごとに攻撃元と自身へ与えるEP基本量。
  sharesReceivedEp?: boolean; // 同じ状態の全員で実際に受けた快感値を共有。プレイヤーの残り数は生存する敵の最大値。
  copyPlayerSensitivity?: EpDamagePart; // 敵の受ける快感値の倍率をプレイヤーの指定部位の現在倍率で置き換える。
  edging?: { releases: number; cardHolds: number; transformChance: number; holdChance: number };
  epGrowthPerTurn?: number; // 所持中、プレイヤーのターン開始ごとに受ける快感値の倍率へこの値^スタック数を乗算。省略時なし、1以上。
  visuals?: {
    applied?: { effect: AttackAttribute; count: number | 'addedStacks' | 'groupRank'; owners?: StatusOwner[] };
    appliedLabel?: 'pink' | 'red' | 'blue' | 'connection' | 'hidden'; // 省略時は効果から色を自動判定。connectionはepDamagePartsの部位から濃いピンクで表示。
  }; // 実際の付与・昇格時の演出。applied.countは個数/追加スタック数/昇格先groupRank。owners省略は両者。
  preventEnergyRecovery?: boolean; // 正のエナジー回復を全て阻止する。
  turnStartEnergy?: number; // ターン開始時の回復先エナジーの上限。
  preventTurnStartDraw?: boolean; // ターン開始時の通常ドローのみ阻止（カード追加・効果ドローは対象外）。
  receivedEpDamage?: number; // 受ける快感値が正なら最終値を固定。手札や敵行動詳細の計算にも使用。
  removeAboveHpRatio?: number; // HP/最大HPがこの値を超えた時に解除。
  hpDrainProgress?: { count: number; nextStatus?: StatusEffect }; // 正のHPドレインの実行回数で変化・解除。回復量が0でも吸収成功なら数える。
  name: LocalizedText;
  description: LocalizedText;
  tipFlavor?: LocalizedText; // Tipsで効果説明の前に表示する導入文。
  tipFlavorByBattle?: { battleId: string; text: LocalizedText }[]; // イベント戦闘別の導入文。該当しなければtipFlavorを使用。
  descriptionsByOwner?: Partial<Record<StatusOwner, LocalizedText>>; // 所有者別のTips本文。player/enemyを指定し、省略側はdescriptionを使用。
  remain: 0 | 1;
  consumeEachTurn: 0 | 1;
  allowedOwners: StatusOwner[];
  applyConditions?: ConditionDefinition[];
  epDamageParts?: EpDamagePart[];
  triggers: StatusTriggerDefinition[];
  iconImage?: StatusEffect; // 任意。画像を共有する状態異常ID（拡張子不要）。省略時は自身のID.png。参照の連鎖可、循環不可。
  iconText?: LocalizedText; // 画像未配置・読込失敗時の代替文字。文字列または日英テキスト。
  iconColor?: number; // 画像未配置・読込失敗時の代替背景色。
  exclusiveGroup?: string;
  groupRank?: number;
  singleStack?: boolean;
  durationTurns?: number | 'stacks'; // 正の整数＝指定ターン数に更新。stacks＝付与スタック数だけ残りターンを延長。
  requiresEp?: boolean; // trueなら最大EPが0以下の対象に付与不可。
  blockedEnemyTraits?: EnemyTrait[]; // いずれかの性質を持つ敵には付与不可。プレイヤーには適用しない。
  preventTurnStartEpRecovery?: boolean; // プレイヤーのターン開始時のEP自然減少を止める。
  trackActiveTurns?: boolean; // 有効だったプレイヤーターン数をラン全体で記録する。
  idleOrgasmsRule?: { turns: number; status?: StatusEffect; statusGroup?: string; stacks: number }; // 直前の指定ターン数に絶頂がない場合、開始時に状態を付与。
  spreadRule?: {
    appliedStatuses?: StatusEffect[]; // プレイヤー所持中、この状態が敵へ付与されたら同じ状態を伝播。
    checkAtTurnStart?: boolean; // ターン開始時にもappliedStatusesを持つ敵へ伝播。既に伝播済みの敵の残り時間は更新しない。
    cardSelfEpDamageParts?: EpDamagePart[]; // カードが自身のこの部位に快感値を与えると伝播。補正後0でも対象。
    cardTarget?: 'selectedEnemy' | 'cardDamagedEnemies' | 'allEnemies' | 'connectedEnemies'; // カードによる伝播先。省略時はカード解決対象の敵。
  };
  blockedFlavorKinds?: BattleLogKind[];
  noticeLevel?: StatusNoticeLevel;
  flavors?: BattleFlavorSet;
}

export type CardTextSection = 'description' | 'conditions' | 'effects' | 'categories' | 'vanish' | 'temporary';
export type CardTextOrder = CardTextSection | `effect.${string}`;
export interface CardConnectionRule {
  parts: ('M' | 'V' | 'A')[]; // 優先順。該当Insert状態の生存敵全員を対象にし、接続部位へ自傷。
  fallbackPart?: 'M' | 'V' | 'A'; // 未接続時の自傷部位。省略時は接続済みのみ。
}
export interface CardDefinition {
  connection?: CardConnectionRule;
  targetOccupancy?: {
    parts: ('M' | 'V' | 'A')[]; // 確認する部位。1件以上、ログの優先順。
    kinds: ('insert' | 'intruded')[]; // この占有状態の敵がいれば、その敵だけ選択可能。
    requireFreePart?: boolean; // 該当する占有敵がいない時、全partsが挿入・侵入で埋まっていたら使用不可。
    allowOtherInsertedParts?: boolean; // 噛みつく等、挿入先を増やさない行動だけtrue。省略時はparts外に挿入中の選択敵も拒否。
  }; // 選択対象の使用前制限。指定時はconnectionによる主対象の自動変更を行わない。
  recallFromDiscard?: 'playerOrgasm'; // 捨て札にある時のみ手札へ戻る。満杯時は移動しない。

  availability?: { conditions?: ConditionDefinition[]; drawPileNotEmpty?: boolean; generatedHandCard?: boolean; epHoldNotArmed?: boolean; reserveRoomRatio?: number; message: LocalizedText }; // 使用前ガード。生成カード判定は変換先と同じカードを除外。失敗ログはmessage。
  id: string;
  name: LocalizedText;
  rarity: Rarity;
  categories: CardCategory[];
  cost: number;
  description?: LocalizedText; // 任意文。{selectedEnemy.hpDamage.amount} / {effect.識別名.amount}で効果の表示値を参照。参照した効果の自動文は置換される。
  textOrder?: CardTextOrder[]; // 説明だけの順序。省略時はdefineCard入力の項目順。effect.参照名で個別効果も並べられる。実行順には影響しない。
  playCondition: CardPlayCondition;
  hpDamage: number;
  hpDrain: number;
  hpDamageTimes: number;
  epDamage: number;
  epDamageTimes: number;
  selfHpDamage: number;
  selfHpDamageTimes: number;
  selfHpDamagePercent: number;
  selfEpDamage: number;
  selfEpDamageTimes: number;
  selfEpDamagePercent: number;
  hpHeal: number;
  epHeal: number;
  epReserveHeal: number;
  drawCards: number;
  energyGain: number;
  vanish: boolean;
  temporary: boolean;
  conditions: ConditionDefinition[];
  attackAttribute: AttackAttribute;
  effects: EffectDefinition[];
  block: number;
  playerStatuses: StatusApplication[];
  enemyStatuses: StatusApplication[];
  relatedEnemyName?: LocalizedText;
  relatedIntrusionPart?: LocalizedText;
  statusUseTiming?: Extract<EffectTiming, 'purgePlayed'>; // 所有者に結び付けて配られたカードが使用時に呼ぶ状態trigger。
  purgeTargetName?: string;
  purgeStatus?: StatusEffect;
  displayNameRules?: CardDisplayNameRule[];
  flavors?: BattleFlavorSet;
}

export interface RelicComboRules {
  copyCategory?: CardCategory; // 使用後に同じレリック由来でないカードを0コスト一時コピー。
  selfOnlyEpDamage?: number; // 自ターンのカード解決時、レリック以外で快感値を受けたのが自身だけなら全敵に快感値を与える。
  discardAttack?: { every: number; damage: number }; // 使用以外の捨て札送りを計数。端数は戦闘中保持。
  promotionEnergy?: { group: string; amount: number }; // 排他グループの段階上昇でエナジー。初回付与は段階0からの上昇。
  overhealBlockRatio?: number; // HPドレインの余剰回復×比率を毎回切上げてブロック化。
  generatedExhaustDamage?: number; // カード効果で生成カードを1枚除外するたびにランダムな敵に与える快感値。
  retainAtTurnEnd?: number; // ターン終了に選べる保留枚数。一時カードは選択不可。
}
export interface RelicDefinition {
  enemyIntentOverride?: EnemyIntentOverride;
  cardRestriction?: CardCategoryRestriction;
  comboRules?: RelicComboRules;

  id: string;
  iconImage?: string; // 同じRelicフォルダ内で画像を共有するレリックID。拡張子不要。省略時は自身のid.png。
  iconText?: LocalizedText; // 画像未配置・読込失敗時の代替文字。省略時は名称の先頭文字。
  iconColor?: number; // 画像未配置・読込失敗時の代替背景色（0xRRGGBB）。省略時はICON_APPEARANCE.Relic.fallbackColor。
  name: LocalizedText;
  rarity: Rarity;
  description: LocalizedText;
  tipFlavor?: LocalizedText; // Tipsで効果説明の前に表示する導入文。
  tipValue?: LocalizedText; // Tips末尾の現在値。表示時にランの値を埋め込む。
  triggers: RelicTriggerDefinition[];
  statusConsumptionBonus?: Partial<Record<StatusEffect, number>>; // allWhileEnergyの1エナジー当たり追加消費。状態別の非負整数。
  epDamageTakenMultiplierPerOrgasm?: number; // ラン累計のプレイヤー絶頂回数を指数にする受ける快感値の倍率。省略時1。
  idleOrgasmsRule?: StatusDefinition['idleOrgasmsRule']; // 直前の指定ターン数に絶頂がない場合、開始時に状態を付与。
  counter?: number;
  flavors?: BattleFlavorSet;
}

export interface CardInstance {
  copiedByRelic?: string; // 同一レリックからの再コピーを防止。
  overrides?: { cost: number; temporary: boolean }; // コピー個体の上書き。セーブ対象。

  uid: string;
  definition: CardDefinition;
  generated?: boolean; // 戦闘中生成された個体。元デッキと同IDでも区別し、変換後も維持。
  choiceGrowth?: Record<string, { uses: number; levels: number[] }>; // 効果textId単位、戦闘中・個体ごとの選択効果成長。
}

export interface EnemyIntent {
  id?: string;
  label: LocalizedText;
  amount: number;
  damageType: 'hp' | 'ep';
  hpDamage: number;
  epDamage: number;
  selfHpDamage: number;
  selfHpDamagePercent: number;
  selfEpDamage: number;
  selfEpDamagePercent: number;
  hpHeal: number;
  epHeal: number;
  block: number;
  effects: EffectDefinition[];
  playerStatuses: StatusApplication[];
  enemyStatuses: StatusApplication[];
  conditions: ConditionDefinition[];
  timesLimit: number;
  enemyStatusLimit: StatusEffect[];
  enemyStatusLimitN: StatusEffect[];
  attackAttribute: AttackAttribute;
  chance?: number;
  chanceBonusStatus?: StatusEffect;
  chanceBonusTarget?: ConditionTarget;
  chanceBonusPerStack?: number;
  causedByStatus?: StatusEffect;
  causedByRelic?: string;
  intentKey?: string;
  flavors?: BattleFlavorSet;
}

export interface EnemyDeathNarration {
  cause: EnemyDeathCause;
  text: LocalizedText;
  requiredStatuses?: StatusEffect[];
  intentIds?: string[];
}

export interface EnemySpriteRule {
  sprite: string;
  conditions?: ConditionDefinition[];
  intentIds?: string[];
}

/** Whole-image portraits with automatic aspect ratio and per-image placement. */
export interface PortraitPoint {
  x: number; // 画像左端0、右端1。画像の実寸や表示倍率に依存しない座標。
  y: number; // 画像上端0、下端1。
}
export type PortraitEpPointKey = EpDamagePart | 'B1' | 'B2';
export interface CharacterPortraitPlacement {
  displayHeight: number; // 倍率1での高さ。幅は画像の比率から計算。
  offsetX?: number;
  offsetY?: number;
  epPoints?: Partial<Record<PortraitEpPointKey, PortraitPoint>>; // 部位別EP演出位置。B1/B2はBの2点。省略した部位はDEFAULT_PORTRAIT_EP_POINTS。
  sigilPoint?: PortraitPoint; // 淫紋演出位置。省略時は演出なし（チュートリアルなど）。
}
export type PortraitEvent = 'HPdamage' | 'EPdamage' | 'orgasm' | 'AftershockBreath';
export type PortraitInteraction = 'hover'; // 立ち絵の不透明部分へのマウスホバー。前面UI越しには反応しない。
export type PortraitPercentStat = 'HP' | 'EP' | 'EPReserve'; // EPReserveは快感値下限/有効最大EP。比較演算子・閾値はファイル名に指定。perは省略可能で、数値は常に%。
export type PortraitState = 'Death' | PlayerState; // DeathはHPが0以下。他はplayerStates.tsの共通条件。
export type PortraitConnection = 'hasInserted' | 'hasIntruded'; // 生存中の敵の誰かから挿入・侵入を受けている間。
export interface PortraitFactorLists {
  states: PortraitState[]; // 基本状態。前ほど優先。
  statuses: StatusEffect[]; // 前ほど優先。ファイル名で個数/残りターン数の閾値を指定可能。
  connections: PortraitConnection[]; // 敵全体の接続状態。前ほど優先。
  relics: string[]; // relics.tsのID。前ほど優先。
  events: PortraitEvent[]; // 前ほど優先。既定では絶頂をEPdamageより前に置く。
  cards: string[]; // cards.tsのID。そのターン最後に使ったカード。他カード使用または次ターン開始まで有効。
  percentComparisons: PortraitPercentStat[]; // 有効な割合比較対象。前ほど優先。
  interactions: PortraitInteraction[]; // マウス操作の要因。
}

export type PortraitPriorityGroup = {
  [K in keyof PortraitFactorLists]: { type: K; factors: PortraitFactorLists[K] }
}[keyof PortraitFactorLists];

export interface PortraitFactorRules {
  priority: PortraitPriorityGroup[]; // 上のグループほど優先。同じ分類を複数の位置に分けられる。
  ThresholdOrder: 'stricter' | 'looser'; // 同じ要因・同方向の閾値が競合する場合の優先順。
}

export interface CharacterPortraitDefinition extends CharacterPortraitPlacement {
  textureKey: string; // 全素材で一意のテクスチャID。
  source: string; // 任意サイズの画像。幅・高さは読み込み時に自動取得。
  displayHeight: number; // 倍率1での基準表示高さ。幅は画像の縦横比から自動計算。
  offsetX?: number; // 画像ごとの中心X補正。省略時0、表示倍率を掛ける前の座標。
  offsetY?: number; // 画像ごとの上端Y補正。省略時0、表示倍率を掛ける前の座標。
}

/** Shared sheet/animation settings for enemies, effects and animated UI. */
export interface SpriteDefinition {
  textureKey: string;
  animationKey: string;
  source: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  frameRate: number;
  /** Additional plays; -1 loops forever. Omitted means play once. */
  repeat?: number;
  displayWidth: number;
  displayHeight: number;
}

export interface EnemySpriteDefinition extends SpriteDefinition {
  bodyOffsetY?: number;
  attackAnimationTimeScale?: number;
  opaqueBounds: { left: number; right: number; top: number; bottom: number };
}

/** A finite sprite effect. Movement and fade are relative to its display size. */
export interface SpriteEffectDefinition {
  spriteIds: string[];
  uniqueSprites?: boolean; // 同時に同じ素材を選ばない。省略時false。個数は候補の種類数が上限。
  depth: number;
  alpha: number;
  finish: { duration: number; scaleMultiplier: number; alpha: number; ease: string };
  count?: { amountPerSprite: number; max: number };
  scatter?: { x: number; y: number };
  motion?: { distanceRatio: number; verticalRatio: number; duration: number; ease: string };
}

export interface EnemyDefinition {
  id: string;
  name: LocalizedText;
  maxHp: number;
  maxEp: number;
  stages: number[];
  threat: number;
  isGiant?: boolean;
  sprite?: string;
  spriteRules?: EnemySpriteRule[];
  traits?: EnemyTrait[];
  intrusionPart?: LocalizedText;
  statusTriggers?: Partial<Record<StatusEffect, StatusTriggerDefinition[]>>;
  reactionRules?: EnemyReactionRule[];
  additionalIntentPools?: Record<string, EnemyIntent[]>; // e/b以外の行動候補。状態・レリックからキーで指定。
  intents: EnemyIntent[];
  intents_E: EnemyIntent[];
  intents_B?: EnemyIntent[];
  deathNarrations?: EnemyDeathNarration[];
}

export interface PlayerDefinition {
  initialEpProgress?: Record<EpDamagePart, { epDamage: number; orgasmCount: number }>;
  id: string;
  name: LocalizedText;
  maxHp: number;
  maxEp: number;
  maxEnergy: number;
  relics: string[];
  startingDeckIds: string[];
}
