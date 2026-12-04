import { descriptionValues } from '../models/descriptionValues';
import { BODY_PART_MENU_NAMES } from './bodyParts';
import {
  EFFECT_TIMINGS,
  EP_DAMAGE_PARTS,
  FLAVOR_EVENTS,
  type EffectTiming,
  type EpDamagePart,
  type StatusDefinition,
  type StatusEffect,
  type StatusModifierDefinition,
} from '../models/types';
import { localize, text as l } from '../models/localization';
import { condition, effect } from './effectBuilders';

function defineStatus(input: StatusDefinition): StatusDefinition {
  const descriptionsByOwner = input.descriptionsByOwner && Object.fromEntries(
    Object.entries(input.descriptionsByOwner).map(([owner, body]) => [owner, descriptionValues(body, input)]),
  );
  return { ...input, description: descriptionValues(input.description, input), tipFlavor: input.tipFlavor && descriptionValues(input.tipFlavor, input), descriptionsByOwner };
}

export type SensitivityLevel = 1 | 2 | 3 | 4 | 5;
export type SensitivityLevelConfig = {
  requiredOrgasmCount: number;
  requiredEpDamage: number;
  conditionMode: 'or' | 'and';
  epDamageMultiplier: number;
};

/** Shared by all parts. Both totals accumulate per part throughout the run. */
export const PART_SENSITIVITY_LEVELS: Record<SensitivityLevel, SensitivityLevelConfig> = {
  1: { requiredOrgasmCount: 20, requiredEpDamage: 100, conditionMode: 'or', epDamageMultiplier: 1.2 },
  2: { requiredOrgasmCount: 90, requiredEpDamage: 450, conditionMode: 'or', epDamageMultiplier: 1.5 },
  3: { requiredOrgasmCount: 320, requiredEpDamage: 1600, conditionMode: 'or', epDamageMultiplier: 2 },
  4: { requiredOrgasmCount: 600, requiredEpDamage: 3000, conditionMode: 'or', epDamageMultiplier: 3 },
  5: { requiredOrgasmCount: 1000, requiredEpDamage: 5000, conditionMode: 'or', epDamageMultiplier: 5 },
};

export type SensitivityStatusEffect = Extract<StatusEffect, `${EpDamagePart}SensitivityLv${SensitivityLevel}`>;

export function sensitivityStatusId(part: EpDamagePart, level: SensitivityLevel): SensitivityStatusEffect {
  return `${part}SensitivityLv${level}` as SensitivityStatusEffect;
}

function defineSensitivityStatuses(): Record<SensitivityStatusEffect, StatusDefinition> {
  return EP_DAMAGE_PARTS.reduce((definitions, part) => {
    for (let level = 1; level <= 5; level += 1) {
      const sensitivityLevel = level as SensitivityLevel;
// ===================================================================
      definitions[sensitivityStatusId(part, sensitivityLevel)] = defineStatus({
        visuals: { appliedLabel: PART_SENSITIVITY_LEVELS[sensitivityLevel].epDamageMultiplier > 1 ? 'pink' : 'blue' },
        name: l(`${localize(BODY_PART_MENU_NAMES[part], 'en')} Sensitivity Lv.${sensitivityLevel}`, `${localize(BODY_PART_MENU_NAMES[part], 'ja')}の感度 Lv.${sensitivityLevel}`),
// ===================================================================
        description: l(
          `• EP damage to this part is multiplied by ${PART_SENSITIVITY_LEVELS[sensitivityLevel].epDamageMultiplier}.`,
          `・この部位に受けるEPダメージが${PART_SENSITIVITY_LEVELS[sensitivityLevel].epDamageMultiplier}倍になる。`,
        ),
        remain: 1,
        consumeEachTurn: 0,
        allowedOwners: ['player'],
        noticeLevel: 'important',
        // 開発レベルの画像IDは「部位SensitivityLvレベル」。SensitivityLevel.pngではありません。
        // 以下は生成される全25種類の画像名とデザイン案の記入欄です（image/icon/Status/配下）。
        // アイコン画像: ASensitivityLv1.png / デザイン案: ピンク背景の角丸四角に白よりの淡いピンク文字で「A感」、右下に小さくLv1を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
        // アイコン画像: ASensitivityLv2.png / デザイン案: Lv1の色を少し濃くして、右下の数値をLv2に。
        // アイコン画像: ASensitivityLv3.png / デザイン案: Lv2の色を少し濃くして、右下の数値をLv3に。
        // アイコン画像: ASensitivityLv4.png / デザイン案: Lv3の色を少し濃くして、右下の数値をLv4に。
        // アイコン画像: ASensitivityLv5.png / デザイン案: Lv4の色を少し濃くして、右下の数値をLv5に。
        // アイコン画像: BSensitivityLv1.png / デザイン案: ピンク背景の角丸四角に白よりの淡いピンク文字で「B感」、右下に小さくLv1を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
        // アイコン画像: BSensitivityLv2.png / デザイン案: Lv1の色を少し濃くして、右下の数値をLv2に。
        // アイコン画像: BSensitivityLv3.png / デザイン案: Lv2の色を少し濃くして、右下の数値をLv3に。
        // アイコン画像: BSensitivityLv4.png / デザイン案: Lv3の色を少し濃くして、右下の数値をLv4に。
        // アイコン画像: BSensitivityLv5.png / デザイン案: Lv4の色を少し濃くして、右下の数値をLv5に。
        // アイコン画像: CSensitivityLv1.png / デザイン案: ピンク背景の角丸四角に白よりの淡いピンク文字で「C感」、右下に小さくLv1を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
        // アイコン画像: CSensitivityLv2.png / デザイン案: Lv1の色を少し濃くして、右下の数値をLv2に。
        // アイコン画像: CSensitivityLv3.png / デザイン案: Lv2の色を少し濃くして、右下の数値をLv3に。
        // アイコン画像: CSensitivityLv4.png / デザイン案: Lv3の色を少し濃くして、右下の数値をLv4に。
        // アイコン画像: CSensitivityLv5.png / デザイン案: Lv4の色を少し濃くして、右下の数値をLv5に。
        // アイコン画像: VSensitivityLv1.png / デザイン案: ピンク背景の角丸四角に白よりの淡いピンク文字で「V感」、右下に小さくLv1を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
        // アイコン画像: VSensitivityLv2.png / デザイン案: Lv1の色を少し濃くして、右下の数値をLv2に。
        // アイコン画像: VSensitivityLv3.png / デザイン案: Lv2の色を少し濃くして、右下の数値をLv3に。
        // アイコン画像: VSensitivityLv4.png / デザイン案: Lv3の色を少し濃くして、右下の数値をLv4に。
        // アイコン画像: VSensitivityLv5.png / デザイン案: Lv4の色を少し濃くして、右下の数値をLv5に。
        // アイコン画像: MSensitivityLv1.png / デザイン案: ピンク背景の角丸四角に白よりの淡いピンク文字で「M感」、右下に小さくLv1を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
        // アイコン画像: MSensitivityLv2.png / デザイン案: Lv1の色を少し濃くして、右下の数値をLv2に。
        // アイコン画像: MSensitivityLv3.png / デザイン案: Lv2の色を少し濃くして、右下の数値をLv3に。
        // アイコン画像: MSensitivityLv4.png / デザイン案: Lv3の色を少し濃くして、右下の数値をLv4に。
        // アイコン画像: MSensitivityLv5.png / デザイン案: Lv4の色を少し濃くして、右下の数値をLv5に。
        iconText: `${part}${sensitivityLevel}`,
        iconColor: 0xc24c8a,
        triggers: [],
      });
    }

    return definitions;
  }, {} as Record<SensitivityStatusEffect, StatusDefinition>);
}

function epDamageTakenMultiplier(amount: number): StatusModifierDefinition {
  return {
    kind: 'epDamageTakenMultiplier',
    amount,
    target: 'player',
  };
}

function hpDamageTakenMultiplier(amount: number): StatusModifierDefinition {
  return {
    kind: 'hpDamageTakenMultiplier',
    amount,
    target: 'player',
  };
}

function epMaxMultiplier(amount: number): StatusModifierDefinition {
  return {
    kind: 'epMaxMultiplier',
    amount,
    target: 'player',
  };
}

export const STATUS_DESCRIPTIONS: Record<StatusEffect, StatusDefinition> = {
// ===================================================================
  Starvation: defineStatus({
    name: l('Starvation', '飢餓'),
// ===================================================================
    tipFlavor: l('Severe hunger and thirst leave you unable to move.', '強烈な飢えと渇きで身体が動かない。'),
    description: l(
      '• You cannot recover energy, even at turn start.\n• Incoming EP damage becomes {value:receivedEpDamage}.\n• Take {value:effect.hpDamage.amount} HP damage on orgasm.\n• After {value:hpDrainProgress.count} HP drains, becomes Hunger.',
      '・ターン開始時を含めエナジーが回復しない。\n・受けるEPダメージが{value:receivedEpDamage}になる。\n・絶頂時HPに{value:effect.hpDamage.amount}ダメージ。\n・HPドレインを{value:hpDrainProgress.count}回行うと空腹に変化。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    singleStack: true,
    // アイコン画像: Starvation.png / デザイン案: 胃の形をした薄ピンクの背景に赤文字で「餓」と書く。
    iconText: '餓',
    iconColor: 0x85643b,
    receivedEpDamage: 1,
    preventEnergyRecovery: true,
    hpDrainProgress: { count: 2, nextStatus: 'Hunger' },
    triggers: [
      { timing: EFFECT_TIMINGS.PlayerOrgasm, 
        effects: [effect('hpDamage', 'player', 1, { attackAttribute: 'love' })],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { conditions: [ condition('status', 'has', { target: 'player', status: 'ExtremeFatigue' }) ],
              lines: [
                { kind: 'narration', text: l('{player} looks pained as she is forcibly made to cum at the limit of her endurance.', '{player}は体力が限界の中、無理やりイかされ、苦しそうだ。') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('{player} looks pained as she is forcibly brought to climax amid thirst and hunger.', '{player}は渇きと飢えの中、無理やりイかされ、苦しそうだ。') },
              ]
            }
          ],
        },
      }
    ],
    flavors: {
      [FLAVOR_EVENTS.Status.EnergyRecoveryBlocked]: [
        {
          conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
          lines: [
            { kind: 'quote', text: l('"(...Ugh... w... water...)"', '「（……ぅ……み、……みず…………）」') },
          ],
        },
        {
          lines: [
            { kind: 'quote', text: l('"...Ugh... w... water..."', '「……ぅ……み、……みず…………」') },
            { kind: 'narration', text: l('{player} cannot move from severe hunger and thirst.', '{player}は強烈な飢えと渇きで身体が動かない。') },
          ],
        },
      ],
      [FLAVOR_EVENTS.Status.EpDamageOverridden]: [
        { kind: 'narration', text: l('{player} is starving and can barely feel any sexual pleasure.', '{player}は飢餓状態で、性感をほとんど感じない。') }
      ] 
    },
  }),
// ===================================================================
  Hunger: defineStatus({
    name: l('Hunger', '空腹'),
// ===================================================================
    tipFlavor: l('Too hungry to regain strength.', 'お腹が空いて力が出ない。'),
    description: l(
      '• Start each turn with {value:turnStartEnergy} energy.\n• Removed after {value:hpDrainProgress.count} HP drains.',
      '・ターン開始時のエナジー回復量が{value:turnStartEnergy}になる。\n・HPドレインを{value:hpDrainProgress.count}回行うと解除。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    singleStack: true,
    // アイコン画像: Hunger.png / デザイン案: 胃の形をした薄ピンクの背景に濃いオレンジ文字で「空」と書く。
    iconText: '空',
    iconColor: 0xac8652,
    turnStartEnergy: 1,
    hpDrainProgress: { count: 2 },
    triggers: [],
    flavors: {
      [FLAVOR_EVENTS.Status.EnergyRecoveryBlocked]: [
        {
          conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
          lines: [
            { kind: 'quote', text: l('"(...Ugh... I am hungry... still not enough...)"', '「（……うぅ……お腹空いた……足りない……）」') },
          ],
        },
        {
          lines: [
            { kind: 'quote', text: l('"...Ugh... I am hungry... still not enough..."', '「……うぅ……お腹空いた……足りない……」') },
            { kind: 'narration', text: l('{player} feels faint from hunger.', '{player}はお腹が減ってフラフラだ。') },
          ],
        },
      ],
    },
  }),
// ===================================================================
  ExtremeFatigue: defineStatus({
    name: l('Extreme Fatigue', '極限疲労'),
// ===================================================================
    tipFlavor: l('Too exhausted to move.', '体力が限界を迎えて身体が動かない。'),
    description: l(
      '• Cannot draw at turn start.\n• Incoming EP damage becomes {value:receivedEpDamage}.\n• Removed when HP exceeds {value:removeAboveHpRatio|percent}% of maximum HP.',
      '・ターン開始時にドローできない。\n・受けるEPダメージが{value:receivedEpDamage}になる。\n・HPが最大値の{value:removeAboveHpRatio|percent}%を超えると解除。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    singleStack: true,
    // アイコン画像: ExtremeFatigue.png / 疲労のスタンプのような丸いデザイン。目がバツ、口が波線になり、体調が悪そうな青色フェードを目のあたりまで降ろす。
    iconText: '疲',
    iconColor: 0x65717d,
    preventTurnStartDraw: true,
    receivedEpDamage: 1,
    removeAboveHpRatio: 0.25,
    triggers: [],
    flavors: {
       [FLAVOR_EVENTS.Status.EpDamageOverridden]: [
        { kind: 'narration', text: l('{player} is completely exhausted and can barely feel any sexual pleasure.', '{player}は疲労困憊し、性感をほとんど感じない。') }
      ] 
    },
  }),
  ...defineSensitivityStatuses(),
// ===================================================================
  Charm: defineStatus({
    visuals: { appliedLabel: 'pink', applied: { effect: 'love', count: 'addedStacks', owners: ['enemy'] } },
    name: l('Charm', '誘惑'),
// ===================================================================
    description: l(
      '• The enemy switches to a Charm action. Each such action consumes {value:consumeEachTurn} stack.',
      '・敵の次の行動が誘惑された時の行動に変わる。その行動を終えると{value:consumeEachTurn}スタック消費する。',
    ),
    remain: 0,
    consumeEachTurn: 1,
    allowedOwners: ['enemy'],
    // アイコン画像: Charm.png / デザイン案: 薄いピンク背景のハートに、濃いピンク文字で「誘」と書く。ハートは躍動感があると良い。
    iconText: 'Ch',
    iconColor: 0xe14f9d,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        effects: [],
      },
    ],
  }),
// ===================================================================
  Aftershocks: defineStatus({
    visuals: { appliedLabel: 'hidden' },
    name: l('Orgasm Aftershocks', '絶頂余韻'),
// ===================================================================
    tipFlavor: l('It’s hard to move until the aftershocks subside.', '絶頂の余韻が治まるまでうまく動けない。'),
    description: l(
      '• At turn start, clear {aftershocksInitialFreeStacks} stack for free. Then, while you have energy and stacks left, spend {value:effect.energyGain.amount|absolute} energy to clear up to {aftershocksStacksPerEnergy} stacks at a time.',
      '・ターン開始時、まず{aftershocksInitialFreeStacks}スタックを消費する。その後、余韻とエナジーが残っている間はエナジーを{value:effect.energyGain.amount|absolute}ずつ失い、そのたびに最大{aftershocksStacksPerEnergy}スタックを消費する。',
    ),
    remain: 0,
    consumeEachTurn: 1,
    allowedOwners: ['player'],
    // アイコン画像: Aftershocks.png / デザイン案: 紫色の背景に、白文字で「余韻」と書く。背景には痙攣を表す、波打つようなエフェクトを加える。
    iconText: 'Li',
    iconColor: 0x9b6ef3,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        consumeRule: 'allWhileEnergy',
        initialFreeStacks: 1,
        initialVisuals: ['playerTremble'],
        stacksPerEnergy: 2,
        order: 10,
        effects: [
          effect('energyGain', 'player', -1),
        ],
        visuals: ['breathAndEnergyPulse'],
        portraitEvent: 'AftershockBreath',
      },
    ],
  }),
// ===================================================================
  TurnedOn: defineStatus({
    visuals: { applied: { effect: 'love', count: 1, owners: ['player'] } },
    name: l('Turned on', '発情状態'),
// ===================================================================
    description: l(
      '• At the start of each turn, your Arousal Level rises by {status:Horny.groupRank}.\n• This status clears when you reach orgasm.',
      '・毎ターン開始時、欲情Lvが{status:Horny.groupRank}段階上がる。\n・自身が絶頂すると発情は収まる。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    singleStack: true,
    // アイコン画像: TurnedOn.png / デザイン案: 赤いハートが脈動するように多重になった背景に白文字で「発情」と書く。
    iconText: '発',
    iconColor: 0xc45c94,
    triggers: [
      { timing: EFFECT_TIMINGS.TurnStart, effects: [effect('status', 'player', 1, { status: 'Horny' })] },
      { timing: EFFECT_TIMINGS.PlayerOrgasm, effects: [effect('removeStatus', 'player', 0, { status: 'TurnedOn' })] },
    ],
  }),
// ===================================================================
  Aphrodisiac: defineStatus({
    name: l('Aphrodisiac', '媚薬状態'),
// ===================================================================
    descriptionsByOwner: {
      enemy: l(
        '• Take {value:modifier.epDamageTakenMultiplier.amount}× EP damage for {value:durationTurns} turns. Reapplication refreshes the duration without stacking.',
        '・{value:durationTurns}ターン、受けるEPダメージが{value:modifier.epDamageTakenMultiplier.amount}倍になる。再付与で持続時間を更新し、重ね掛けでは効果量が増えない。',
      ),
    },
    description: l(
      '• Take {value:modifier.epDamageTakenMultiplier.amount}× EP damage for {value:durationTurns} turns. Duration refreshes on reapplication.\n• You do not recover EP at turn start.\n• Mucosal contact spreads Aphrodisiac to your partner.\n• At turn start, if you went the last {value:idleOrgasmsRule.turns} turns without an orgasm, your Arousal Level rises by {status:Horny.groupRank}.',
      '・{value:durationTurns}ターン、被EPダメージが{value:modifier.epDamageTakenMultiplier.amount}倍。再付与で持続時間を更新。\n・プレイヤーはターン開始時のEP自然回復を停止する。\n・粘膜接触した相手も媚薬状態にする。\n・ターン開始時、直前の{value:idleOrgasmsRule.turns}ターンに一度も絶頂していなければ、欲情Lvが{status:Horny.groupRank}段階上がる。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player', 'enemy'],
    durationTurns: 3,
    requiresEp: true,
    blockedEnemyTraits: ['sexToy', 'softBody'],
    preventTurnStartEpRecovery: true,
    trackActiveTurns: true,
    idleOrgasmsRule: { turns: 2, status: 'Horny', stacks: 1 },
    spreadRule: {
      appliedStatuses: ['InsertV', 'InsertA', 'InsertM', 'IntrudedV', 'IntrudedA', 'IntrudedM'],
      checkAtTurnStart: true,
      cardSelfEpDamageParts: ['M', 'V', 'A'],
      cardTarget: 'cardDamagedEnemies',
    },
    // アイコン画像: Aphrodisiac.png / デザイン案: フラスコの様なアイコンの後ろに、複数の小さなハートが飛び散るようなデザイン。フラスコの中の液体はピンク色
    iconText: 'Ap',
    iconColor: 0xb85fd6,
    flavors: {
      [FLAVOR_EVENTS.Status.Apply]: [
        {
          conditions: [condition('flavorValue', 'eq', { valueKey: 'statusTargetIsPlayer', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
          lines: [
            { kind: 'quote', text: l('"(Stop...♡ That will make me feel strange!♡♡)"', '「（やめっ……♡ それ、変になるからっ！♡♡）」') },
            { kind: 'quote', conditions: [condition('bodyPartStatus', 'has', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l('"(Again!? Deep inside♡ ...You\'re making me feel strange♡♡)"', '「（また！？これ奥っ♡ ……変にされちゃう♡♡）」') },
            { kind: 'quote', conditions: [condition('bodyPartStatus', 'notHas', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l('"(Ah♡ ...Something\'s happening to me♡♡)"', '「（あっ♡ ……なんか、変になっちゃう♡♡）」') },
          ],
        },
        {
          conditions: [condition('flavorValue', 'eq', { valueKey: 'statusTargetIsPlayer', value: true })],
          lines: [
            { kind: 'quote', text: l("\"Stop...♡ That will make me feel strange!♡♡\"", '「やめっ……♡ それ、変になるからっ！♡♡」') },
            { kind: 'quote', conditions: [condition('bodyPartStatus', 'has', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l('"Again!? Deep inside♡ ...You\'re making me feel strange♡♡"', '「また！？これ奥っ♡ ……変にされちゃう♡♡」') },
            { kind: 'quote', conditions: [condition('bodyPartStatus', 'notHas', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l('"Ah♡ ...Something\'s happening to me♡♡"', '「あっ♡ ……なんか、変になっちゃう♡♡」') },
          ],
        },
        {
          conditions: [condition('flavorValue', 'eq', { valueKey: 'statusTargetIsEnemy', value: true })],
          lines: [
            { kind: 'narration', text: l("The aphrodisiac is rubbed into {enemy} at the point of contact.", "接触したところから、媚薬が{enemy}へ擦り込まれる。") },
          ],
        },
      ],
    },
    triggers: [{
      timing: EFFECT_TIMINGS.DamageCalculation,
      effects: [],
      modifiers: [
        { kind: 'epDamageTakenMultiplier', target: 'statusOwner', amount: 1.5 },
      ],
    }],
  }),
// ===================================================================
  Horny: defineStatus({
    visuals: { applied: { effect: 'love', count: 'groupRank', owners: ['player'] } },
    name: l('Horny', 'ムラムラ'),
// ===================================================================
    description: l(
      '• EP damage received is multiplied by {value:modifier.epDamageTakenMultiplier.amount}.\n• Clears at orgasm. On your turn, also gain {value:effect.energyGain.amount} energy.\n• At turn start, add {value:effect.addCardToHand.amount} RubOneOut card to your hand.\n• When your Arousal Level rises, this changes to In Heat.',
      '・受けるEPダメージが{value:modifier.epDamageTakenMultiplier.amount}倍。\n・絶頂時に解除され、自分のターンならエナジーを{value:effect.energyGain.amount}得る。\n・ターン開始時、自慰を{value:effect.addCardToHand.amount}枚手札に加える。\n・欲情Lvが上がると、火照りに変化する。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    applyConditions: [condition('status', 'notHas', { target: 'player', status: 'Fainted' })],
    // アイコン画像: Horny.png / デザイン案: ピンク背景の角丸四角に白文字で「欲情」、右下に小さくLv1を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
    iconText: 'Ho',
    iconColor: 0xef5da8,
    exclusiveGroup: 'arousal',
    groupRank: 1,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 30,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'rubOne' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.DamageCalculation,
        effects: [],
        modifiers: [epDamageTakenMultiplier(1.5)],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('energyGain', 'player', 1, { onlyDuringPlayerTurn: true }),
          effect('removeStatus', 'player', 1, { status: 'Horny' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('The desire is satisfied.', '欲求が満たされ満足した。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  InHeat: defineStatus({
    visuals: { applied: { effect: 'love', count: 'groupRank', owners: ['player'] } },
    name: l('In Heat', '火照り'),
// ===================================================================
    description: l(
      '• EP damage received is multiplied by {value:modifier.epDamageTakenMultiplier.amount}.\n• Clears at orgasm. On your turn, also gain {value:effect.energyGain.amount} energy.\n• At turn start, add {value:effect.addCardToHand.amount} RubOneOut cards to your hand.\n• When your Arousal Level rises, this changes to Frustrated.',
      '・受けるEPダメージが{value:modifier.epDamageTakenMultiplier.amount}倍。\n・絶頂時に解除され、自分のターンならエナジーを{value:effect.energyGain.amount}得る。\n・ターン開始時、自慰を{value:effect.addCardToHand.amount}枚手札に加える。\n・欲情Lvが上がると、快楽焦燥に変化する。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    // アイコン画像: InHeat.png / デザイン案: ピンク背景の角丸四角に白文字で「欲情」、右下に小さくLv2を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
    iconText: 'Ht',
    iconColor: 0xf26b4f,
    exclusiveGroup: 'arousal',
    groupRank: 2,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 30,
        effects: [
          effect('addCardToHand', 'player', 2, { cardId: 'rubOne' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.DamageCalculation,
        effects: [],
        modifiers: [epDamageTakenMultiplier(2)],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('energyGain', 'player', 1, { onlyDuringPlayerTurn: true }),
          effect('removeStatus', 'player', 1, { status: 'InHeat' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('The desire is satisfied.', '欲求が満たされ満足した。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  Frustrated: defineStatus({
    visuals: { applied: { effect: 'love', count: 'groupRank', owners: ['player'] } },
    name: l('Frustrated', '快楽焦燥'),
// ===================================================================
    description: l(
      '• EP damage received is multiplied by {value:modifier.epDamageTakenMultiplier.amount}.\n• Clears at orgasm. On your turn, also gain {value:effect.energyGain.amount} energy.\n• At turn start, add {value:effect.addCardToHand.amount} RubOneOut cards to your hand.\n• When your Arousal Level rises, this changes to Desperate to Cum.',
      '・受けるEPダメージが{value:modifier.epDamageTakenMultiplier.amount}倍。\n・絶頂時に解除され、自分のターンならエナジーを{value:effect.energyGain.amount}得る。\n・ターン開始時、自慰を{value:effect.addCardToHand.amount}枚手札に加える。\n・欲情Lvが上がると、快楽渇望に変化する。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    // アイコン画像: Frustrated.png / デザイン案: ピンク背景の角丸四角に白文字で「欲情」、右下に小さくLv3を付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
    iconText: 'Fr',
    iconColor: 0xd9466f,
    exclusiveGroup: 'arousal',
    groupRank: 3,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 30,
        effects: [
          effect('addCardToHand', 'player', 3, { cardId: 'rubOne' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('She can think of nothing but orgasm.', 'イく事以外考えられない。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.DamageCalculation,
        effects: [],
        modifiers: [epDamageTakenMultiplier(3)],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('energyGain', 'player', 1, { onlyDuringPlayerTurn: true }),
          effect('removeStatus', 'player', 1, { status: 'Frustrated' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('The desire is satisfied.', '欲求が満たされ満足した。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  DesperateToCum: defineStatus({
    visuals: { applied: { effect: 'love', count: 'groupRank', owners: ['player'] } },
    name: l('Desperate to Cum', '快楽渇望'),
// ===================================================================
    description: l(
      '• EP damage received is multiplied by {value:modifier.epDamageTakenMultiplier.amount}.\n• You cannot play a card unless it has the {cravingCategories} category.\n• At orgasm, has a {value:trigger.playerOrgasm.effect.removeStatus.chance|percent}% chance to clear. On your turn, also gain {value:effect.energyGain.amount} energy.\n• At turn start, add {value:effect.addCardToHand.amount} RubOneOut.',
      '・受けるEPダメージが{value:modifier.epDamageTakenMultiplier.amount}倍。\n・属性：{cravingCategories}のカード以外は使用できない。\n・絶頂時、{value:trigger.playerOrgasm.effect.removeStatus.chance|percent}%の確率で解除され、自分のターンならエナジーを{value:effect.energyGain.amount}得る。\n・ターン開始時、自慰を{value:effect.addCardToHand.amount}枚手札に加える。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    // アイコン画像: DesperateToCum.png / デザイン案: ピンク背景の角丸四角に白文字で「欲情」、右下に小さくLvMAXを付ける。Lv表示は小さくても見える様直線のみで構成された様な字体にする。Lv表示とアイコンの文字は少し重なって良い。
    iconText: 'CP',
    iconColor: 0xbe185d,
    exclusiveGroup: 'arousal',
    groupRank: 4,
    triggers: [
      {
        timing: EFFECT_TIMINGS.StatusApplied,
        conditions: [condition('status', 'has', { target: 'player', statuses: ['MultipleOrgasms', 'OrgasmsHell', 'MultipleOrgasmsTorture'] })],
        effects: [
          effect('removeStatus', 'player', 0, { status: 'DesperateToCum' }),
        ],
      },
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 30,
        effects: [
          effect('addCardToHand', 'player', 4, { cardId: 'rubOne' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('She can think of nothing but orgasm.', 'イく事以外考えられない。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.DamageCalculation,
        effects: [],
        modifiers: [epDamageTakenMultiplier(3)],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('energyGain', 'player', 1, { onlyDuringPlayerTurn: true }),
          effect('removeStatus', 'player', 1, {
            status: 'DesperateToCum',
            chance: 0.1,
            flavors: {
              [FLAVOR_EVENTS.Effect.ChanceSuccess]: [
                { kind: 'narration', text: l('The desire is satisfied.', '欲求が満たされ満足した。') },
              ],
              [FLAVOR_EVENTS.Effect.ChanceFailure]: [
                { kind: 'narration', text: l('The craving for orgasms is not satisfied.', '絶頂への渇望は満たされない。') },
              ],
            },
          }),
        ],
      },
    ],
  }),
// ===================================================================
  IntrudedA: defineStatus({
    visuals: { appliedLabel: 'connection' },
    name: l('IntrudedA', '侵入A'),
// ===================================================================
    tipFlavor: l('The enemy has entered your {defaultA}.', '{defaultA}に侵入された状態。'),
    description: l(
      '• At turn start, add {value:effect.addCardToHand.amount} Purge card to your hand.\n• Purge removes this if it does not cause orgasm, then you take {value:effect.epDamage.amount} EP damage.',
      '・ターン開始時、排出を{value:effect.addCardToHand.amount}枚手札に加える。\n・排出時に絶頂しなければ解除され、その後{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    epDamageParts: ['A'],
    // アイコン画像: IntrudedA.png / デザイン案: 黒い「侵」の文字の左上が少しピンクの穴に入っている様なデザイン。右下に小さくAを付ける。穴の中のピンクは少し濃いめで、穴の縁は薄いピンク。
    iconText: 'IA',
    iconColor: 0x86c75f,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 40,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'purge', cardAddVariant: 'purgeForStatusOwner' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: false })],
        effects: [
          effect('removeStatus', 'triggerEnemy', 1, { status: 'IntrudedA' }),
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{intrusionPart} lodged deep in {A} is pulled out at once, turning the entrance outward.', '{A}に深くまで侵入していた{intrusionPart}が一気に引き抜かれ、{A}の入口がめくれ上がる。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: true })],
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{enemy} fiercely resists and forces an orgasm, leaving {player} unable to muster strength.', '{enemy}の激しい抵抗でイかされ、力が入らない。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  IntrudedV: defineStatus({
    visuals: { appliedLabel: 'connection' },
    name: l('IntrudedV', '侵入V'),
// ===================================================================
    tipFlavor: l('The enemy has entered your {defaultV}.', '{defaultV}に侵入された状態。'),
    description: l(
      '• At turn start, add {value:effect.addCardToHand.amount} Purge card to your hand.\n• Purge removes this if it does not cause orgasm, then you take {value:effect.epDamage.amount} EP damage.',
      '・ターン開始時、排出を{value:effect.addCardToHand.amount}枚手札に加える。\n・排出時に絶頂しなければ解除され、その後{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    epDamageParts: ['V'],
    // アイコン画像: IntrudedV.png / デザイン案: 黒い「侵」の文字の左上が少しピンクの穴に入っている様なデザイン。右下に小さくVを付ける。穴の中のピンクは少し濃いめで、穴の縁は薄いピンク。
    iconText: 'IV',
    iconColor: 0x6fbf73,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 40,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'purge', cardAddVariant: 'purgeForStatusOwner' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: false })],
        effects: [
          effect('removeStatus', 'triggerEnemy', 1, { status: 'IntrudedV' }),
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{intrusionPart} filling {V} pulls free with force, stretching the entrance as it leaves.', '{V}を一杯に満たしていた{intrusionPart}が入口を押し広げながら勢いよく抜けた。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: true })],
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{enemy} fiercely resists and forces an orgasm, leaving {player} unable to muster strength.', '{enemy}の激しい抵抗でイかされ、力が入らない。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  IntrudedM: defineStatus({
    visuals: { appliedLabel: 'connection' },
    name: l('IntrudedM', '侵入M'),
// ===================================================================
    tipFlavor: l('The enemy has entered your {defaultM}.', '{defaultM}に侵入された状態。'),
    description: l(
      '• At turn start, add {value:effect.addCardToHand.amount} Purge card to your hand and take {value:effect.hpDamage.amount} HP damage.\n• Purge removes this if it does not cause orgasm, then you take {value:effect.epDamage.amount} EP damage.',
      '・ターン開始時、排出を{value:effect.addCardToHand.amount}枚手札に加え、HPに{value:effect.hpDamage.amount}ダメージを受ける。\n・排出時に絶頂しなければ解除され、その後{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    epDamageParts: ['M'],
    // アイコン画像: IntrudedM.png / デザイン案: 黒い「侵」の文字の左上が少しピンクの穴に入っている様なデザイン。右下に小さくMを付ける。穴の中のピンクは少し濃いめで、穴の縁は薄いピンク。
    iconText: 'IM',
    iconColor: 0x4d7c0f,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 40,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'purge', cardAddVariant: 'purgeForStatusOwner' }),
          effect('hpDamage', 'player', 2, { attackAttribute: 'mucus' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'quote', text: l('"Ugh... gurgle... hrrk..."', '「ぅ……ごぼっ……ぐぅおぇ……」') },
            { kind: 'quote', text: l('"G-gulp... gurgle... (I can\'t... breathe...)"', '「ごぽぽっ……ごぼ……(もう…息が……)」') },
            { kind: 'narration', text: l('{intrusionPart} blocks the airway, making it hard to breathe.', '{intrusionPart}で気道がふさがれ呼吸が苦しい。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: false })],
        effects: [
          effect('removeStatus', 'triggerEnemy', 1, { status: 'IntrudedM' }),
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['M'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{intrusionPart} forced into the back of the throat is expelled with a violent urge to vomit.', '喉奥に突っ込まれていた{intrusionPart}を強烈な嘔吐感とともに吐き出した。') },
            { kind: 'quote', text: l('"Ah... cough! ...Hah, hah... wheeze... I can... breathe... cough!..."', '「ぉあ゛ぁ……ゴホッ！……はぁ、はぁ……ヒュー……息が……できる……ゴホッ！……」') },
            { kind: 'quote', text: l('"Cough! Cough! ...Hah... wheeze... ugh, hack!"', '「ゴホッ、ゴホッ！……はぁ゛……ヒュー……ぅえ゛ぇっ、ゲホッ！」') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: true })],
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{enemy} fiercely resists and forces an orgasm, leaving {player} breathing ragged.', '{enemy}の激しい抵抗でイかされ、呼吸が乱れてしまった。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  InsertA: defineStatus({
    visuals: { appliedLabel: 'connection' },
    name: l('InsertA', '挿入A'),
// ===================================================================
    tipFlavor: l('The enemy has penetrated your {defaultA}.', '{defaultA}に挿入された状態。'),
    description: l(
      '• At turn start, add {value:effect.addCardToHand.amount} Pullout card to your hand.\n• Pullout removes this if it does not cause orgasm, then you take {value:effect.epDamage.amount} EP damage.',
      '・ターン開始時、引き抜くを{value:effect.addCardToHand.amount}枚手札に加える。\n・引き抜く時に絶頂しなければ解除され、その後{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    epDamageParts: ['A'],
    // アイコン画像: InsertA.png / デザイン案: 白い「挿」の文字の左上が少しピンクの穴に入っている様なデザイン。右下に小さくAを付ける。穴の中のピンクは少し濃いめで、穴の縁は薄いピンク。
    iconText: 'SA',
    iconColor: 0x60a5fa,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 40,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'pullout', cardAddVariant: 'pulloutForStatusOwner' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: false })],
        effects: [
          effect('removeStatus', 'triggerEnemy', 1, { status: 'InsertA' }),
          effect('epDamage', 'player', 5, { attackAttribute: 'love', epDamageParts: ['A'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{intrusionPart} inserted into {A} is pulled free.', '{defaultA}に挿入されていた{intrusionPart}を引き抜いた。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: true })],
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{enemy} forces an orgasm during the attempt, leaving {player} unable to pull free.', '{enemy}にイかされてしまい、{player}はうまく動けない。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  InsertV: defineStatus({
    visuals: { appliedLabel: 'connection' },
    name: l('InsertV', '挿入V'),
// ===================================================================
    tipFlavor: l('The enemy has penetrated your {defaultV}.', '{defaultV}に挿入された状態。'),
    description: l(
      '• At turn start, add {value:effect.addCardToHand.amount} Pullout card to your hand.\n• Pullout removes this if it does not cause orgasm, then you take {value:effect.epDamage.amount} EP damage.',
      '・ターン開始時、引き抜くを{value:effect.addCardToHand.amount}枚手札に加える。\n・引き抜く時に絶頂しなければ解除され、その後{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    epDamageParts: ['V'],
    // アイコン画像: InsertV.png / デザイン案: 白い「挿」の文字の左上が少しピンクの穴に入っている様なデザイン。右下に小さくVを付ける。穴の中のピンクは少し濃いめで、穴の縁は薄いピンク。
    iconText: 'SV',
    iconColor: 0x3b82f6,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 40,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'pullout', cardAddVariant: 'pulloutForStatusOwner' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: false })],
        effects: [
          effect('removeStatus', 'triggerEnemy', 1, { status: 'InsertV' }),
          effect('epDamage', 'player', 5, { attackAttribute: 'love', epDamageParts: ['V'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{intrusionPart} inserted into {V} is pulled free.', '{defaultV}に挿入されていた{intrusionPart}を引き抜いた。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: true })],
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{enemy} forces an orgasm during the attempt, leaving {player} unable to pull free.', '{enemy}にイかされてしまい、{player}はうまく動けない。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  InsertM: defineStatus({
    visuals: { appliedLabel: 'connection' },
    name: l('InsertM', '挿入M'),
// ===================================================================
    tipFlavor: l('The enemy has penetrated your {defaultM}.', '{defaultM}に挿入された状態。'),
    description: l(
      '• At turn start, add {value:effect.addCardToHand.amount} Pullout card to your hand.\n• Pullout removes this if it does not cause orgasm, then you take {value:effect.epDamage.amount} EP damage.',
      '・ターン開始時、引き抜くを{value:effect.addCardToHand.amount}枚手札に加える。\n・引き抜く時に絶頂しなければ解除され、その後{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    epDamageParts: ['M'],
    // アイコン画像: InsertM.png / デザイン案: 白い「挿」の文字の左上が少しピンクの穴に入っている様なデザイン。右下に小さくMを付ける。穴の中のピンクは少し濃いめで、穴の縁は薄いピンク。
    iconText: 'SM',
    iconColor: 0x2563eb,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 40,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'pullout', cardAddVariant: 'pulloutForStatusOwner' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: false })],
        effects: [
          effect('removeStatus', 'triggerEnemy', 1, { status: 'InsertM' }),
          effect('epDamage', 'player', 5, { attackAttribute: 'love', epDamageParts: ['M'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{intrusionPart} inserted into {M} is pulled free.', '{defaultM}に挿入されていた{intrusionPart}を引き抜いた。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PurgePlayed,
        conditions: [condition('purgeCausedOrgasm', 'eq', { value: true })],
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{enemy} forces an orgasm during the attempt, leaving {player} unable to pull free.', '{enemy}にイかされてしまい、{player}はうまく吐き出せない。') },
          ],
        },
      },
    ],
  }),
// ===================================================================
  InfestedA_Slime: defineStatus({
    name: l('InfestedA (Slime)', '寄生A (スライム)'),
// ===================================================================
    description: l(
      '• At player action start, take {value:effect.epDamage.amount} EP damage per stack.',
      '・プレイヤー行動開始時、1スタックにつき{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    epDamageParts: ['A'],
    // アイコン画像: InfestedA_Slime.png / デザイン案: 水色の「寄生」の文字が、震えている様なエフェクト。右下に小さくAを付ける。
    iconText: 'FA',
    iconColor: 0xb7791f,
    triggers: [
      {
        timing: EFFECT_TIMINGS.PlayerActionStart,
        order: 20,
        effects: [
          effect('epDamage', 'player', 1, { attackAttribute: 'love', perStack: true, epDamageParts: ['A'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l("The slime wriggles deep inside {player}'s {A}.", "{player}の{A}の奥でスライムが蠢いている。") },
            { kind: 'narration', text: l("The slime secretes mucus deep inside {player}'s {A}.", "{player}の{A}の奥でスライムが粘液を分泌している。") },
            { kind: 'narration', text: l("The slime in {player}'s {A} tries to burrow even deeper.", "{player}の{A}のスライムが更に奥へと潜り込もうとしている。") },
          ],
        },
      },
    ],
  }),
// ===================================================================
  InfestedV_Slime: defineStatus({
    name: l('InfestedV (Slime)', '寄生V (スライム)'),
// ===================================================================
    description: l(
      '• At player action start, take {value:effect.epDamage.amount} EP damage per stack.',
      '・プレイヤー行動開始時、1スタックにつき{value:effect.epDamage.amount}EPダメージを受ける。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    epDamageParts: ['V'],
    // アイコン画像: InfestedV_Slime.png / デザイン案: 水色の「寄生」の文字が、震えている様なエフェクト。右下に小さくVを付ける。
    iconText: 'FV',
    iconColor: 0xb45309,
    triggers: [
      {
        timing: EFFECT_TIMINGS.PlayerActionStart,
        order: 20,
        effects: [
          effect('epDamage', 'player', 1, { attackAttribute: 'love', perStack: true, epDamageParts: ['V'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l("The slime wriggles deep inside {player}'s {V}.", "{player}の{V}の奥でスライムが蠢いている。") },
            { kind: 'narration', text: l("The slime secretes mucus deep inside {player}'s {V}.", "{player}の{V}の奥でスライムが粘液を分泌している。") },
            { kind: 'narration', text: l("The slime in {player}'s {V} tries to burrow even deeper.", "{player}の{V}のスライムが更に奥へと潜り込もうとしている。") },
          ],
        },
      },
    ],
  }),
// ===================================================================
  InfestedA_AphrodisiacSlime: defineStatus({
    name: l('InfestedA (Aphrodisiac Slime)', '寄生A (媚毒スライム)'),
// ===================================================================
    description: l(
      '• At player action start: {value:effect.epDamage.amount} EP damage per stack to A.\n• Each stack independently has a {value:effect.status.chance|percent}% chance to apply Aphrodisiac; any success applies it once.',
      '・プレイヤー行動開始時、スタックごとにAへ{value:effect.epDamage.amount}EPダメージ。\n・各スタックが独立して{value:effect.status.chance|percent}%で抽選し、1回以上成功すると媚薬状態を付与。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    epDamageParts: ['A'],
    // アイコン画像: InfestedA_AphrodisiacSlime.png / デザイン案: ピンク色の「寄生」の文字が、震えている様なエフェクト。右下に小さくAを付ける。
    iconText: 'PA',
    iconColor: 0xa45bc4,
    noticeLevel: 'important',
    triggers: [
      {
        timing: EFFECT_TIMINGS.PlayerActionStart,
        order: 20,
        effects: [
          effect('epDamage', 'player', 1, { attackAttribute: 'aphrodisiacMucus', perStack: true, epDamageParts: ['A'] }),
          effect('status', 'player', 1, {
            status: 'Aphrodisiac',
            chance: 0.15,
            chancePerStack: true,
            flavors: {
              [FLAVOR_EVENTS.Effect.ChanceSuccess]: [
                { kind: 'narration', text: l('The parasitic aphrodisiac slime injects an aphrodisiac into {AI}.', '寄生した媚毒スライムが、{AI}に媚薬を注入してきた。') },
                { kind: 'narration', text: l('The aphrodisiac slime parasitizing {defaultA} smears aphrodisiac through her body.', '{defaultA}に寄生した媚毒スライムが、体内に媚薬を塗りたくる。') },
              ],
            },
          }),
        ],
      },
    ],
  }),
// ===================================================================
  InfestedV_AphrodisiacSlime: defineStatus({
    name: l('InfestedV (Aphrodisiac Slime)', '寄生V (媚毒スライム)'),
// ===================================================================
    description: l(
      '• At player action start: {value:effect.epDamage.amount} EP damage per stack to V.\n• Each stack independently has a {value:effect.status.chance|percent}% chance to apply Aphrodisiac; any success applies it once.',
      '・プレイヤー行動開始時、スタックごとにVへ{value:effect.epDamage.amount}EPダメージ。\n・各スタックが独立して{value:effect.status.chance|percent}%で抽選し、1回以上成功すると媚薬状態を付与。',
    ),
    remain: 1,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    epDamageParts: ['V'],
    // アイコン画像: InfestedV_AphrodisiacSlime.png / デザイン案: ピンク色の「寄生」の文字が、震えている様なエフェクト。右下に小さくVを付ける。
    iconText: 'PV',
    iconColor: 0xb85fd6,
    noticeLevel: 'important',
    triggers: [
      {
        timing: EFFECT_TIMINGS.PlayerActionStart,
        order: 20,
        effects: [
          effect('epDamage', 'player', 1, { attackAttribute: 'aphrodisiacMucus', perStack: true, epDamageParts: ['V'] }),
          effect('status', 'player', 1, {
            status: 'Aphrodisiac',
            chance: 0.15,
            chancePerStack: true,
            flavors: {
              [FLAVOR_EVENTS.Effect.ChanceSuccess]: [
                { kind: 'narration', text: l('The parasitic aphrodisiac slime injects an aphrodisiac into {VI}.', '寄生した媚毒スライムが、{VI}に媚薬を注入してきた。') },
                { kind: 'narration', text: l('The aphrodisiac slime parasitizing {defaultV} smears aphrodisiac through her body.', '{defaultV}に寄生した媚毒スライムが、体内に媚薬を塗りたくる。') },
              ],
            },
          }),
        ],
      },
    ],
  }),
// ===================================================================
  MultipleOrgasms: defineStatus({
    name: l('Multiple orgasms', '連続絶頂'),
// ===================================================================
    tipFlavor: l('Orgasms keep coming in waves, and it starts to hurt.', '絶頂が続いて苦しくなってきた。'),
    description: l(
      '• Each orgasm deals {value:effect.hpDamage.amount} HP damage and lowers EP reset floor by {value:effect.epReserveHeal.amount}.\n• At turn start, add {value:effect.addCardToHand.amount} Faint card to your hand.',
      '・イくごとに{value:effect.hpDamage.amount}HPダメージを受け、EPリセット下限を{value:effect.epReserveHeal.amount}下げる。\n・ターン開始時、失神を{value:effect.addCardToHand.amount}枚手札に加える。',
    ),
    remain: 0,
    consumeEachTurn: 1,
    allowedOwners: ['player'],
    singleStack: true,
    // アイコン画像: MultipleOrgasms.png / デザイン案: 赤い2つのハートの左右に不揃いな震えのエフェクト。ハートのサイズは不揃いで、ハート同士は自然に重ねる。
    iconText: 'MP',
    iconColor: 0xbd4ed8,
    triggers: [
      {
        timing: EFFECT_TIMINGS.StatusApplied,
        effects: [
          effect('removeStatus', 'player', 0, { status: 'DesperateToCum' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(But I\'m already cumming...! Ah, not again♡...!)"', '「（もうイってるのに……！あっ♡、またっ♡……！）」') },
                { kind: 'quote', text: l('"(I just came♡...! stop♡, another wave is...!)"', '「（今イったのにっ♡……！やめてっ♡、またイく……！）」') },
                { kind: 'quote', text: l('"(This is too much♡...! I can\'t take it♡...!)"', '「（イきすぎてっっ♡……！もう耐えられっ♡ないっ♡……！）」') },
                { kind: 'quote', text: l('"(I can\'t♡... I\'m already♡ at my limit♡...! Why♡ is it starting again♡...?)"', '「（無理ぃ♡ ……もう限界っなのにっ♡……！なんで、またっ♡）」') },
                { kind: 'quote', text: l('"(You\'re too fast... I haven\'t even caught my breath yet...!)"', '「（早すぎるよ……まだ息も整ってないのに……っ！♡）」') },
                { kind: 'quote', text: l('"(Wait, let me rest♡... It\'s already starting again...?)"', '「（待って、休ませて♡ ……もうまたイかされちゃうの……？♡）」') },
                { kind: 'quote', text: l('"(I can\'t... the feeling hasn\'t gone away yet... ah...!)"', '「（無理……まだ前のが残ってるっ♡ のに♡♡ ……っあ♡♡……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('Orgasm keeps coming in waves, and breathing starts to hurt.', '連続でイき続け、苦しくなってきた。') },
                { kind: 'quote', text: l("\"But I'm already cumming...! Ah, not again♡...!\"", "「もうイってるのに……！あっ♡、またっ♡……！」") },
                { kind: 'quote', text: l("\"I just came♡...! stop♡, another wave is...!\"", "「今イったのにっ♡……！やめてっ♡、またイく……！」") },
                { kind: 'quote', text: l("\"This is too much♡...! I can't take it♡...!\"", "「イきすぎてっっ♡……！もう耐えられっ♡ないっ♡……！」") },
                { kind: 'quote', text: l("\"I can't♡... I'm already♡ at my limit♡...! Why♡ is it starting again♡...?\"", "「無理ぃ♡ ……もう限界っなのにっ♡……！なんで、またっ♡」") },
                { kind: 'quote', text: l("\"You're too fast... I haven't even caught my breath yet...!\"", "「早すぎるよ……まだ息も整ってないのに……っ！♡」") },
                { kind: 'quote', text: l("\"Wait, let me rest♡... It's already starting again...?\"", "「待って、休ませて♡ ……もうまたイかされちゃうの……？♡」") },
                { kind: 'quote', text: l("\"I can't... the feeling hasn't gone away yet... ah...!\"", "「無理……まだ前のが残ってるっ♡ のに♡♡ ……っあ♡♡……！」") },
              ],
            },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 25,
        consumeRule: 'one',
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'faint' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('hpDamage', 'player', 1, { attackAttribute: 'blackLove' }),
          effect('epReserveHeal', 'player', 1),
        ],
      },
    ],
  }),
// ===================================================================
  OrgasmsHell: defineStatus({
    name: l('Orgasms Hell', 'イキ地獄'),
// ===================================================================
    tipFlavor: l('The orgasms won\'t stop, and breathing becomes painful.', '絶頂から逃げられず、呼吸が苦しい。'),
    description: l(
      '• Each orgasm deals {value:effect.hpDamage.amount} HP damage and lowers EP reset floor by {value:effect.epReserveHeal.amount}.\n• At turn start, add {value:effect.addCardToHand.amount} Faint card to your hand.',
      '・イくごとに{value:effect.hpDamage.amount}HPダメージを受け、EPリセット下限を{value:effect.epReserveHeal.amount}下げる。\n・ターン開始時、失神を{value:effect.addCardToHand.amount}枚手札に加える。',
    ),
    remain: 0,
    consumeEachTurn: 1,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    singleStack: true,
    // アイコン画像: OrgasmsHell.png / デザイン案: 赤黒い3つのハートの左右に大きめで不揃いな震えのエフェクト。ハートのサイズは不揃いで、ハート同士は自然に重ねる。
    iconText: 'PH',
    iconColor: 0x9f1239,
    triggers: [
      {
        timing: EFFECT_TIMINGS.StatusApplied,
        effects: [
          effect('removeStatus', 'player', 0, { status: 'MultipleOrgasms' }),
          effect('removeStatus', 'player', 0, { status: 'DesperateToCum' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(I can\'t......take it anymore...! This is too much♡...!♡hah...!)"', '「（もぉ♡……これ以上……無理っ！…イきすぎてっ♡ ……息が……）」') },
                { kind: 'quote', text: l('"(I♡—I\'m♡ still coming... ah♡♡! It won\'t stop♡♡... another one is coming♡♡...!)"', '「（まっ♡、まだイき続けてるのに……あっ♡♡ だめっ♡♡ ……またイくっ♡♡……！）」') },
                { kind: 'quote', text: l('"(Too fast... it\'s too fast♡♡♡! I haven\'t even recovered yet♡... ah♡♡♡)"', '「（早っ……早いぃ♡♡♡！まだ戻って来てないのにっ♡ ……ぁあっ♡♡♡）」') },
                { kind: 'quote', text: l('"(No♡!, please♡...! I can\'t keep cumming like this...♡ it\'s too much♡♡♡!)"', '「（嫌♡！！、お願い♡！！……連続でイくの無理っ♡ ……強すぎっ♡♡）」') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('She cannot escape the repeated orgasms, and she struggles to breathe.', '度重なる絶頂から逃げられず、うまく呼吸ができない。') },
                { kind: 'quote', text: l("\"I can't......take it anymore...! This is too much♡...!♡hah...!\"", "「もぉ♡……これ以上……無理っ！…イきすぎてっ♡ ……息が……」") },
                { kind: 'quote', text: l("\"I♡—I'm♡ still coming... ah♡♡! It won't stop♡♡... another one is coming♡♡...!\"", "「まっ♡、まだイき続けてるのに……あっ♡♡ だめっ♡♡ ……またイくっ♡♡……！」") },
                { kind: 'quote', text: l("\"Too fast... it's too fast♡♡♡! I haven't even recovered yet♡... ah♡♡♡\"", "「早っ……早いぃ♡♡♡！まだ戻って来てないのにっ♡ ……ぁあっ♡♡♡」") },
                { kind: 'quote', text: l("\"No♡!, please♡...! I can't keep cumming like this...♡ it's too much♡♡♡!\"", "「嫌♡！！、お願い♡！！……連続でイくの無理っ♡ ……強すぎっ♡♡」") },
              ],
            },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 25,
        consumeRule: 'one',
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'faint' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('hpDamage', 'player', 2, { attackAttribute: 'blackLove' }),
          effect('epReserveHeal', 'player', 1),
        ],
      },
    ],
  }),
// ===================================================================
  MultipleOrgasmsTorture: defineStatus({
    name: l('Multiple orgasms torture', '連続アクメ拷問'),
// ===================================================================
    tipFlavor: l('Too many orgasms have pushed body and mind to the limit.', 'イき過ぎて、精神と肉体が限界だ。'),
    description: l(
      '• Each orgasm deals {value:effect.hpDamage.amount} HP damage and lowers EP reset floor by {value:effect.epReserveHeal.amount}.\n• At turn start, add {value:effect.addCardToHand.amount} Faint card to your hand.',
      '・イくごとに{value:effect.hpDamage.amount}HPダメージを受け、EPリセット下限を{value:effect.epReserveHeal.amount}下げる。\n・ターン開始時、失神を{value:effect.addCardToHand.amount}枚手札に加える。',
    ),
    remain: 0,
    consumeEachTurn: 1,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    singleStack: true,
    // アイコン画像: MultipleOrgasmsTorture.png / デザイン案: 黒い4つのハートの左右に大きめで不揃いな震えのエフェクト。ハートのサイズは不揃いで、ハート同士は自然に重ねる。
    iconText: 'PT',
    iconColor: 0x701a75,
    triggers: [
      {
        timing: EFFECT_TIMINGS.StatusApplied,
        effects: [
          effect('removeStatus', 'player', 0, { status: 'OrgasmsHell' }),
          effect('removeStatus', 'player', 0, { status: 'MultipleOrgasms' }),
          effect('removeStatus', 'player', 0, { status: 'DesperateToCum' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(A-Again?! No, stop—I\'m already... ah, AHH!)"', '「（ま、また？！嫌゛ぁ――、やめて──もう、あたし……あ、あ゛あ゛あっ！）」') },
                { kind: 'quote', text: l('"(N-Not♡ another one♡♡...! My body is... going crazy♡♡♡... ah!)"', '「（ま♡、またイく゛っ♡♡……！からだが、おかしくなっちゃう♡♡♡♡ ……ぁああああっ！）」') },
                { kind: 'quote', conditions: [condition('bodyPartStatus', 'has', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l('"(Mercy... please... I\'m—ah♡♡♡, it\'s hitting♡♡♡ again♡♡♡...!)"', '「（許してっ……お願いしますっ！！……あたし──あっ♡♡、まだおぐっ♡♡ 当たって♡♡……っ！）」') },
                { kind: 'quote', conditions: [condition('bodyPartStatus', 'notHas', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l('"(Mercy... please... I\'m—ah♡♡♡, it\'s overwhelming♡♡♡ me♡♡♡...!)"', "「（許してっ……お願いしますっ！！……あたし──あっ♡♡、まだっ♡♡ 押し寄せて♡♡……っ！）」") },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('After too many orgasms, {player}\'s mind and body are at their limit.', 'イき過ぎて{player}の精神と肉体は限界だ。') },
                { kind: 'quote', text: l("\"A-Again?! No, stop—I'm already... ah, AHH!\"", "「ま、また？！嫌゛ぁ――、やめて──もう、あたし……あ、あ゛あ゛あっ！」") },
                { kind: 'quote', text: l("\"N-Not♡ another one♡♡...! My body is... going crazy♡♡♡... ah!\"", "「ま♡、またイく゛っ♡♡……！からだが、おかしくなっちゃう♡♡♡♡ ……ぁああああっ！」") },
                { kind: 'quote', conditions: [condition('bodyPartStatus', 'has', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l("\"Mercy... please... I'm—ah♡♡♡, it's hitting♡♡♡ again♡♡♡...!\"", "「許してっ……お願いしますっ！！……あたし──あっ♡♡、まだおぐっ♡♡ 当たって♡♡……っ！」") },
                { kind: 'quote', conditions: [condition('bodyPartStatus', 'notHas', { parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] })], text: l("\"Mercy... please... I'm—ah♡♡♡, it's overwhelming♡♡♡ me♡♡♡...!\"", "「許してっ……お願いしますっ！！……あたし──あっ♡♡、まだっ♡♡ 押し寄せて♡♡……っ！」") },
              ],
            },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 25,
        consumeRule: 'one',
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'faint' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('hpDamage', 'player', 2, { attackAttribute: 'blackLove' }),
          effect('epReserveHeal', 'player', 2),
        ],
      },
    ],
  }),
// ===================================================================
  Bound: defineStatus({
    visuals: { appliedLabel: 'pink' },
    name: l('Bound', '拘束'),
// ===================================================================
    tipFlavor: l('Limbs and body are restrained.', '手足と体が拘束され動かせない。'),
    description: l(
      '• You cannot play a card unless it has the Motionless category.',
      '・属性：不動のカード以外は使用できない。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    // アイコン画像: Bound.png / デザイン案: 巻かれて結ばれた縄のデザイン。
    iconText: 'Bd',
    iconColor: 0x64748b,
    triggers: [],
  }),
// ===================================================================
  Escaping: defineStatus({
    visuals: { appliedLabel: 'pink' },
    name: l('Escaping', '脱出中'),
// ===================================================================
    description: l(
      '• Escape at turn start unless you have Frustrated or Desperate to Cum.\n• Each orgasm has a {value:trigger.playerOrgasm.effect.removeStatus.chance|percent}% chance to interrupt the attempt.',
      '・ターン開始時、快楽焦燥・快楽渇望でなければ拘束が解ける。\n・脱出中に絶頂すると、{value:trigger.playerOrgasm.effect.removeStatus.chance|percent}%の確率で脱出に失敗する。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    // アイコン画像: Escaping.png / デザイン案: 脱出しようと藻掻く手のデザイン。
    iconText: 'Es',
    iconColor: 0x22c55e,
    flavors: {
      [FLAVOR_EVENTS.Status.Apply]: [
        {
          conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
          lines: [
            { kind: 'quote', text: l('"(If this keeps up, I can get free!)"', '「（このままいけば抜け出せそう！！）」') },
          ],
        },
        {
          lines: [
            { kind: 'narration', text: l('{player} struggles to escape {enemy}\'s binding.', '{player}は{enemy}の拘束から抜け出そうと藻掻いた。') },
            { kind: 'quote', text: l('"If this keeps up, I can get free!"', '「このままいけば抜け出せそう！！」') },
          ],
        },
      ],
    },
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 4,
        conditions: [condition('status', 'notHas', { target: 'player', statuses: ['Frustrated', 'DesperateToCum'] })],
        effects: [
          effect('removeStatus', 'player', 0, { status: 'Bound' }),
          effect('removeStatus', 'triggerEnemy', 0, { status: 'Binding' }),
          effect('removeStatus', 'player', 0, { status: 'Escaping' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('{player} escapes {enemy}\'s binding.', '{player}は{enemy}の拘束から抜け出した。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 4,
        conditions: [condition('status', 'has', { target: 'player', statuses: ['Frustrated', 'DesperateToCum'] })],
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Please... please make me orgasm...♡♡)"', '「（ぉね、お願いします……♡ イかせてください……♡♡）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l('"Please... please make me orgasm...♡♡"', '「ぉね、お願いします……♡ イかせてください……♡♡」') },
                { kind: 'narration', text: l('{player} is entranced by the stimulation {enemy} promises.', '{player}は{enemy}から与えられる刺激への期待にうっとりしている。') },
              ],
            },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [
          effect('removeStatus', 'player', 1, {
            status: 'Escaping',
            chance: 0.5,
            flavors: {
              [FLAVOR_EVENTS.Effect.ChanceSuccess]: [
                {
                  conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
                  lines: [
                    { kind: 'quote', text: l('"(Ahh... I have no strength left...)"', '「（ぁあっ……もう、力が……）」') },
                  ],
                },
                {
                  lines: [
                    { kind: 'quote', text: l('"Ahh... I have no strength left..."', '「ぁあっ……もう、力が……」') },
                    { kind: 'narration', text: l('After orgasm, her strength leaves her. {player} is bound tightly again.', 'イってしまって力が入らない。{player}は再びしっかりと拘束されてしまった。') },
                  ],
                },
              ],
              [FLAVOR_EVENTS.Effect.ChanceFailure]: [
                {
                  conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
                  lines: [
                    { kind: 'quote', text: l('"(No... I can\'t be cumming now!)"', '「（ダメっ……イってる場合じゃないのにっ！）」') },
                  ],
                },
                {
                  lines: [
                    { kind: 'quote', text: l('"No... I can\'t be cumming now!"', '「ダメっ……イってる場合じゃないのにっ！」') },
                    { kind: 'narration', text: l('{player} desperately suppresses the pleasure of orgasm and keeps struggling.', '{player}は絶頂の快感を必死に押し殺し、藻掻き続けた。') },
                  ],
                },
              ],
            },
          }),
        ],
      },
    ],
  }),
// ===================================================================
  Binding: defineStatus({
    visuals: { appliedLabel: 'pink' },
    name: l('Binding', '拘束中'),
// ===================================================================
    tipFlavor: l('This enemy is restraining you.', 'この敵がプレイヤーを拘束している。'),
    description: l(
      '• At turn start, add {value:effect.addCardToHand.amount} Wriggle Free card to your hand.',
      '・ターン開始時、拘束抵抗を{value:effect.addCardToHand.amount}枚手札に加える。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    // アイコン画像: Binding.png / デザイン案: 先端が輪になった縄のデザイン。
    iconText: 'Bi',
    iconColor: 0x475569,
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 40,
        effects: [
          effect('addCardToHand', 'player', 1, { cardId: 'wriggleFree', cardAddVariant: 'wriggleFreeForStatusOwner' }),
        ],
        visuals: ['addCardFromPlayerFadeIn'],
      },
    ],
  }),
// ===================================================================
  PleasureReflection: defineStatus({
    name: l('Pleasure Reflection', '快感反射'),
// ===================================================================
    tipFlavor: l('Tease me and I’ll tease you right back!', '責められたら責め返す！'),
    description: l(
      '• Whenever an enemy deals EP damage to you, deal {value:epRetaliation.amount} EP damage to that enemy. You take {value:epRetaliation.selfAmount} additional EP damage from the recoil.',
      '・相手からEPダメージを受けるたび、相手のEPに{value:epRetaliation.amount}ダメージ。反動で自身のEPに追加で{value:epRetaliation.selfAmount}ダメージ。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    epRetaliation: { amount: 5, selfAmount: 2 },
    // アイコン画像: PleasureReflection.png / 上は左向き、下は右向きのピンクの矢印と小さなハート。
    iconText: '⇄',
    iconColor: 0xc15183,
    triggers: [],
  }),
// ===================================================================
  SharedSensation: defineStatus({
    name: l('Shared Sensation', '感覚共有'),
// ===================================================================
    description: l(
      '• When anyone sharing this sensation takes EP damage, everyone else linked to them takes the same amount.',
      '・感覚を共有している誰かがEPダメージを受けると、他の全員も同じ量のEPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player', 'enemy'],
    requiresEp: true,
    durationTurns: 'stacks',
    sharesReceivedEp: true,
    // アイコン画像: SharedSensation.png / 斜めにつながった2つの鎖の輪。
    iconText: '∞',
    iconColor: 0x665787,
    triggers: [],
  }),
// ===================================================================
  SensitivityTransfer: defineStatus({
    name: l('Sensitivity Transfer', '感度転写'),
// ===================================================================
    description: l(
      '• EP damage taken uses the succubus’s current EP damage multiplier for {value:copyPlayerSensitivity}.',
      '・受けるEPダメージ倍率がサキュバスと同じになる（{value:copyPlayerSensitivity}感度を参照）。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    requiresEp: true,
    durationTurns: 'stacks',
    copyPlayerSensitivity: 'C',
    // アイコン画像: SensitivityTransfer.png / 契約の淫紋と同じ紋章。
    iconText: '紋',
    iconColor: 0xa64d84,
    triggers: [],
  }),
// ===================================================================
  SuccubusFluid: defineStatus({
    name: l('Succubus Fluid', '淫魔の体液'),
// ===================================================================
    tipFlavor: l('Special saliva matured within a succubus\'s body.', 'サキュバスの体内で熟成された特殊な唾液。'),
    description: l(
      '• At the start of each player turn, multiply EP damage taken by {value:epGrowthPerTurn} per stack. Growth lasts for this battle.',
      '・プレイヤーのターン開始時、1スタックにつき被EPダメージ倍率が{value:epGrowthPerTurn}倍になる。成長は戦闘中継続する。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['enemy'],
    requiresEp: true,
    epGrowthPerTurn: 1.1,
    // アイコン画像: SuccubusFluid.png / デザイン案: フラスコの様なアイコンの後ろに、複数の小さなハートが飛び散るようなデザイン。フラスコの中の液体は紫色
    iconText: '液',
    iconColor: 0xb87ace,
    triggers: [],
  }),
// ===================================================================
  Fainted: defineStatus({
    name: l('Fainted', '失神'),
// ===================================================================
    description: l(
      '• Discard all cards when applied and while active at player action start.\n• Enemy HP attacks deal {value:modifier.hpDamageTakenMultiplier.amount}× damage.',
      '・付与時と有効中のプレイヤー行動開始時、手札を全て捨てる。\n・敵のHP攻撃が{value:modifier.hpDamageTakenMultiplier.amount}倍になる。',
    ),
    remain: 0,
    consumeEachTurn: 1,
    allowedOwners: ['player'],
    noticeLevel: 'important',
    blockedFlavorKinds: ['quote'],
    // アイコン画像: Fainted.png / デザイン案: spiral_eyesのスタンプのような丸いデザイン。目が渦巻き、口が波線になっている
    iconText: 'Ft',
    iconColor: 0x596579,
    triggers: [
      {
        timing: EFFECT_TIMINGS.StatusApplied,
        effects: [
          effect('discardHand', 'player', 1),
        ],
        visuals: ['faintedDrop'],
      },
      {
        timing: EFFECT_TIMINGS.TurnStart,
        order: 5,
        consumeRule: 'one',
        effects: [],
        flavors: {
          [FLAVOR_EVENTS.Status.Remove]: [
            { kind: 'narration', text: l('{player} wakes up.', '{player}は目を覚ました。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.PlayerActionStart,
        effects: [
          effect('discardHand', 'player', 1),
        ],
        flavors: {
          [FLAVOR_EVENTS.Status.Trigger]: [
            { kind: 'narration', text: l('She is unconscious and cannot act.', '意識を失って行動できない。') },
          ],
        },
      },
      {
        timing: EFFECT_TIMINGS.Passive,
        effects: [],
        modifiers: [hpDamageTakenMultiplier(1.5)],
      },
    ],
  }),
// ===================================================================
  Focused: defineStatus({
    name: l('Focused', '集中'),
// ===================================================================
    description: l(
      '• Max EP is multiplied by {value:modifier.epMaxMultiplier.amount}.\n• Take {value:modifier.epDamageTakenMultiplier.amount}× EP damage.\n• After EP returns from orgasm, there is a {value:trigger.playerOrgasmRecovered.chance|percent}% chance it fades and causes EP damage equal to {value:effect.epDamage.amount|percent}% of your base maximum EP.',
      '・最大EPが{value:modifier.epMaxMultiplier.amount}倍になる。\n・受けるEPダメージが{value:modifier.epDamageTakenMultiplier.amount}倍になる。\n・イってしまうと{value:trigger.playerOrgasmRecovered.chance|percent}%の確率で解除され、基本最大EPの{value:effect.epDamage.amount|percent}%にあたるEPダメージを受ける。',
    ),
    remain: 0,
    consumeEachTurn: 0,
    allowedOwners: ['player'],
    singleStack: true,
    // アイコン画像: Focused.png / デザイン案: 青い上向き矢印のデザイン。軸部分は上に行くほど細い。
    iconText: 'Fo',
    iconColor: 0x3b82f6,
    triggers: [
      {
        timing: EFFECT_TIMINGS.Passive,
        effects: [],
        modifiers: [epMaxMultiplier(2)],
      },
      {
        timing: EFFECT_TIMINGS.DamageCalculation,
        effects: [],
        modifiers: [epDamageTakenMultiplier(0.5)],
      },
      {
        timing: EFFECT_TIMINGS.PlayerOrgasmRecovered,
        chance: 0.5,
        effects: [
          effect('removeStatus', 'player', 1, { status: 'Focused' }),
          effect('epDamage', 'player', 1, { percentOf: 'playerBaseMaxEp', attackAttribute: 'love', epDamagePartMode: 'lastPlayerEpDamageParts' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Effect.ChanceSuccess]: [
            { kind: 'narration', text: l('Orgasm breaks her focus. The pleasure she held back rushes over her.', '絶頂により集中が切れてしまった。我慢していた快感が襲い掛かる。') },
          ],
          [FLAVOR_EVENTS.Effect.ChanceFailure]: [
            { kind: 'narration', text: l('{player} resists the pleasure of orgasm and desperately keeps focus.', '{player}は絶頂の快感に抗い、必死に集中を保った。') },
          ],
        },
      },
    ],
  }),
};

export function statusTriggersForTiming(status: StatusEffect, timing: EffectTiming) {
  return STATUS_DESCRIPTIONS[status]?.triggers.filter((trigger) => trigger.timing === timing) ?? [];
}


