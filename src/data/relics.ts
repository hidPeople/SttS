import { EFFECT_TIMINGS, FLAVOR_EVENTS, type RelicDefinition } from '../models/types';
import { text as l } from '../models/localization';
import { condition, defineRelic, defineRelicRegistry, effect } from './effectBuilders';

export const RELIC_DEFINITIONS: Record<string, RelicDefinition> = defineRelicRegistry({
// ===================================================================
  succubusBlood: defineRelic({
    name: l('Succubus\'s Blood', 'サキュバスの血'),
// ===================================================================
    rarity: 'starter',
    // アイコン画像: succubusBlood.png / デザイン案: 赤いしずくの下に波紋が広がる様なエフェクト。
    iconText: l('Su', 'サ血'),
    iconColor: 0x6f4f2d,
    description: l(
      '• When an enemy reaches orgasm, drain HP equal to {value:effect.hpDrain.amount|percent}% of its maximum EP.',
      '・敵をイかせた時、その敵の最大EPの{value:effect.hpDrain.amount|percent}%にあたるHPを吸収する。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.EnemyOrgasm,
        effects: [effect('hpDrain', 'triggerEnemy', 1, { percentOf: 'targetMaxEp', attackAttribute: 'love' })],
      },
    ],
  }),
// ===================================================================
  contractSigil: defineRelic({
    name: l('Contract Sigil', '契約の淫紋'),
// ===================================================================
    rarity: 'event',
    // アイコン画像: contractSigil.png / デザイン案: ピンクのハートの左右にピンクの悪魔の羽（コウモリの羽）のような形のデザイン。
    iconText: l('Co', '淫紋'),
    iconColor: 0x6f4f2d,
    description: l(
      '• Each orgasm permanently increases EP damage taken by {value:epDamageTakenMultiplierPerOrgasm|increasePercent}%, compounding across battles.\n• After {value:idleOrgasmsRule.turns} turns without an orgasm, gain Turned on.',
      '・イく度に受けるEPダメージが永続で{value:epDamageTakenMultiplierPerOrgasm|increasePercent}%ずつ増加する。\n・{value:idleOrgasmsRule.turns}ターンの間イかずにいると、発情状態を付与する。',
    ),
    tipValue: l('Sensitivity: {relicEpDamageMultiplier}×', '感度：{relicEpDamageMultiplier}倍'),
    epDamageTakenMultiplierPerOrgasm: 1.001,
    idleOrgasmsRule: { turns: 3, status: 'TurnedOn', stacks: 1 },
    triggers: [],
  }),
// ===================================================================
  neverSkipPussyDay: defineRelic({
    name: l('Never Skip Pussy Day', '膣圧トレをさぼるな'),
// ===================================================================
    rarity: 'uncommon',
    // アイコン画像: neverSkipPussyDay.png / デザイン案: ダンベルのマークの左右にピンクの波打つエフェクト。
    iconText: l('Ne', '膣圧'),
    iconColor: 0x6f4f2d,
    description: l(
      '• On your orgasm, deal {value:effect.epDamage.amount} EP damage to enemies with InsertV.',
      '・絶頂時、挿入V状態の敵に{value:effect.epDamage.amount}EPダメージ。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        orgasmPhase: 'damage',
        effects: [
          effect('epDamage', 'allEnemies', 1, { attackAttribute: 'love', targetConditions: [condition('status', 'has', { target: 'selectedEnemy', status: 'InsertV' })] }),
        ],
      },
    ],
  }),
// ===================================================================
  extremeYoga: defineRelic({
    name: l('Extreme Yoga', 'エクストリームヨガ'),
// ===================================================================
    rarity: 'common',
    // アイコン画像: extremeYoga.png / デザイン案: ヨガをやっている人のシルエットの様なデザイン。
    iconText: l('Ex', 'ヨガ'),
    iconColor: 0x6f4f2d,
    description: l(
      '• Every {value:trigger.playerOrgasm.orgasmInterval} orgasms, recover {value:effect.hpHeal.amount} HP. Also gain {value:effect.energyGain.amount} energy if it is your turn.',
      '・絶頂{value:trigger.playerOrgasm.orgasmInterval}回ごとにHPが{value:effect.hpHeal.amount}回復。自分のターン中ならエナジーも{value:effect.energyGain.amount}回復。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        orgasmInterval: 10,
        effects: [
          effect('hpHeal', 'player', 5),
          effect('energyGain', 'player', 1, { onlyDuringPlayerTurn: true }),
        ],
      },
    ],
  }),
// ===================================================================
  marathonRunner: defineRelic({
    name: l('Marathon Runner', 'マラソンランナー'),
// ===================================================================
    rarity: 'common',
    // アイコン画像: marathonRunner.png / デザイン案: 走っている人のシルエットの様なデザイン。
    iconText: l('Ma', 'マラ'),
    iconColor: 0x6f4f2d,
    description: l(
      '• At turn start, consume {value:statusConsumptionBonus.Aftershocks} additional Orgasm Aftershocks stack per energy spent.',
      '・ターン開始時の絶頂余韻消費で、1エナジーにつき追加で{value:statusConsumptionBonus.Aftershocks}つ多く消費する。',
    ),
    statusConsumptionBonus: { Aftershocks: 1 },
    triggers: [],
  }),
// ===================================================================
  lilimBlood: defineRelic({
    name: l('Lilim\'s Blood', 'リリムの血'),
// ===================================================================
    rarity: 'uncommon',
    // アイコン画像: lilimBlood.png / デザイン案: 赤いしずくの下に波紋が広がる様なエフェクト。しずくの大きさはサキュバスの血より小さく、波紋の広がり方も小さい。
    iconText: l('Li', 'リ血'),
    iconColor: 0x6f4f2d,
    description: l(
      '• When an enemy reaches orgasm, drain {value:effect.hpDrain.amount} HP.',
      '・敵をイかせた時、{value:effect.hpDrain.amount}HPをドレインする。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.EnemyOrgasm,
        effects: [effect('hpDrain', 'triggerEnemy', 5, { attackAttribute: 'love' })],
      },
    ],
  }),
// ===================================================================
  manualOfBrothel: defineRelic({
    name: l('Manual of the Brothel', '娼館の手引き'),
// ===================================================================
    rarity: 'common',
    // アイコン画像: manualOfBrothel.png / デザイン案: ピンクの本のデザイン。表紙には♀のマーク
    iconText: l('Ma', '娼館'),
    iconColor: 0x6f4f2d,
    description: l(
      '• Enemy EP damage dealt by cards is increased by {value:effect.epDamage.amount}.',
      '・カードで敵に与えるEPダメージが{value:effect.epDamage.amount}増える。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.Passive,
        effects: [effect('epDamage', 'selectedEnemy', 1, { attackAttribute: 'love' })],
      },
    ],
  }),
// ===================================================================
  pheromones: defineRelic({
    name: l('Pheromones', 'フェロモン'),
// ===================================================================
    rarity: 'uncommon',
    // アイコン画像: pheromones.png / デザイン案: ピンクの霧の様なデザイン。
    iconText: l('Ph', 'フェ'),
    iconColor: 0x6f4f2d,
    description: l(
      '• At battle start, apply a {value:effect.status.stacks}-turn Charm to each susceptible enemy.',
      '・戦闘開始時、誘惑が効く敵全員に{value:effect.status.stacks}ターン付与する。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.BattleStart,
        effects: [effect('status', 'allEnemies', 1, {
          status: 'Charm',
          stacks: 1,
          flavors: {
            [FLAVOR_EVENTS.Effect.Trigger]: [
              { kind: 'narration', text: l('{enemy} cannot take their eyes off {player}\'s allure.', '{player}の色香に{enemy}は目を離せない。') },
            ],
          },
        })],
      },
    ],
  }),
// ===================================================================
  alluringBody: defineRelic({
    name: l('Alluring Body', '蠱惑の肉体'),
// ===================================================================
    rarity: 'rare',
    // アイコン画像: alluringBody.png / デザイン案: ピンクのハートの背景の上に、女性のシルエットが描かれているデザイン。
    iconText: l('Al', '蠱惑'),
    iconColor: 0x6f4f2d,
    description: l(
      '• When you reach orgasm, each susceptible enemy has a {value:effect.status.chance|percent}% chance to gain a {value:effect.status.stacks}-turn Charm.',
      '・プレイヤーがイった時、誘惑が効く敵それぞれに{value:effect.status.chance|percent}%の確率で{value:effect.status.stacks}ターン付与する。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.PlayerOrgasm,
        effects: [effect('status', 'allEnemies', 1, {
          status: 'Charm',
          stacks: 1,
          chance: 0.2,
          flavors: {
            [FLAVOR_EVENTS.Effect.ChanceSuccess]: [
              {
                conditions: [condition('enemyHasEIntents', 'eq', { target: 'triggerEnemy', value: true })],
                lines: [
                  { kind: 'narration', text: l('{enemy} is captivated by {player}\'s alluring orgasm.', '艶めかしい絶頂に{enemy}は釘付けになっている。') },
                  { kind: 'narration', text: l('{player}\'s orgasm steals {enemy}\'s gaze.', '{player}の絶頂姿が{enemy}の視線を奪う。') },
                ],
              },
            ],
          },
        })],
      },
    ],
  }),
// ===================================================================
  livingClothes: defineRelic({
    name: l('Living Clothes', '触手服'),
// ===================================================================
    rarity: 'rare',
    // アイコン画像: livingClothes.png / デザイン案: 濃いピンクの触手のデザイン。
    iconText: l('Li', '触服'),
    iconColor: 0x6f4f2d,
    description: l(
      '• At turn start, if you have Block, keep that Block and take {value:effect.epDamage.randomAmount.min}–{value:effect.epDamage.randomAmount.max} EP damage.',
      '・ターン開始時にブロックがあるならブロックを維持し、{value:effect.epDamage.randomAmount.min}〜{value:effect.epDamage.randomAmount.max}EPダメージを受ける。',
    ),
    triggers: [
      {
        timing: EFFECT_TIMINGS.TurnStart,
        conditions: [condition('block', 'gt', { target: 'player', value: 0 })],
        effects: [
          effect('retainBlock', 'player', 1),
          effect('epDamage', 'player', 1, {
            randomAmount: { min: 1, max: 3 },
            attackAttribute: 'love',
            epDamageParts: ['B', 'C', 'V', 'A'],
            flavors: {
              [FLAVOR_EVENTS.Effect.RandomAmountMin]: [
                { kind: 'narration', text: l('The living clothes stroke her whole body teasingly.', '触手服が全身を焦らすように撫でる。') },
              ],
              [FLAVOR_EVENTS.Effect.RandomAmountMax]: [
                { kind: 'narration', text: l('The inner surface of the living clothes fiercely assaults {player}\'s whole body.', '触手服の内面が{player}の全身を激しく責め立てる。') },
              ],
              [FLAVOR_EVENTS.Effect.RandomAmountOther]: [
                { kind: 'narration', text: l('The tentacle clothing clings to her whole body, writhing as if licking her.', '触手服が全身に密着し、舐めるように蠢く。') },
              ],
            },
          }),
        ],
      },
    ],
  }),
// ===================================================================
  professionalism: defineRelic({
    name: l('Professionalism', 'プロ意識'),
// ===================================================================
    rarity: 'rare',
    // アイコン画像: professionalism.png / デザイン案: 金縁の名札とピンクのカード2枚。
    iconText: l('Pr', 'プロ'),
    iconColor: 0x765783,
    description: l(
      '• Play a {value:comboRules.copyCategory|category} card to add a 0-cost Temporary copy to your hand. Playing that copy gives you no further copy.',
      '・{value:comboRules.copyCategory|category}カードを使うと、同じカードがコスト0の一時カードとして手札に加わる。そのコピーを使っても、新しいコピーは手札に加わらない。',
    ),
    comboRules: { copyCategory: 'caress' },
    triggers: [],
    // フレーバー不要: カードコピーという手札操作。元カードの行為とコピー使用時の台詞があり、生成のたびに重ねる必要はない。
  }),
// ===================================================================
  provocateur: defineRelic({
    name: l('Provocateur', '煽り上手'),
// ===================================================================
    rarity: 'uncommon',
    // アイコン画像: provocateur.png / デザイン案: ピンクのメガホンとハートの波紋。
    iconText: l('Pr', '煽り'),
    iconColor: 0x765783,
    description: l(
      '• On your turn, after a card damages only your EP, deal {value:comboRules.selfOnlyEpDamage} EP damage to all enemies. Ignore relic damage.',
      '・自分のターン中、カードで自身だけがEPダメージを受けた時、敵全員に{value:comboRules.selfOnlyEpDamage}EPダメージ。レリック由来のEPダメージは判定に含めない。',
    ),
    comboRules: { selfOnlyEpDamage: 2 },
    triggers: [],
    flavors: {
      [FLAVOR_EVENTS.Relic.Trigger]: [
        {
          lines: [
            { kind: 'narration', text: l('Her flustered state pulls every foe in.', '乱れた様子に、敵全員が釣られる。') },
          ],
        },
      ],
    },
  }),
// ===================================================================
  burusera: defineRelic({
    name: l('Clothing Sale', 'ブルセラ'),
// ===================================================================
    rarity: 'uncommon',
    // アイコン画像: burusera.png / デザイン案: 白いパンツと金色の値札。
    iconText: l('Cl', 'ブル'),
    iconColor: 0x765783,
    description: l(
      '• For every {value:comboRules.discardAttack.every} cards discarded without being played, deal {value:comboRules.discardAttack.damage} EP damage to a random enemy with an EP gauge.',
      '・使用せずに捨て札へ送ったカード{value:comboRules.discardAttack.every}枚ごとに、EPゲージを持つ敵からランダムに1体選び、{value:comboRules.discardAttack.damage}EPダメージ。',
    ),
    comboRules: { discardAttack: { every: 3, damage: 4 } },
    triggers: [],
    flavors: {
      [FLAVOR_EVENTS.Relic.Trigger]: [
        {
          lines: [
            { kind: 'narration', text: l('The scent left on her clothes stirs a foe.', '衣類の残り香が、敵を煽る。') },
          ],
        },
      ],
    },
  }),
// ===================================================================
  heroicAppetite: defineRelic({
    name: l('Heroic Appetite', '英雄色を好む'),
// ===================================================================
    rarity: 'rare',
    // アイコン画像: heroicAppetite.png / デザイン案: 月桂冠の赤いハートと金の稲妻。
    iconText: l('He', '英雄'),
    iconColor: 0x765783,
    description: l(
      '• Gain {value:comboRules.promotionEnergy.amount} energy whenever your Arousal Level rises.',
      '・欲情Lvが上がるたび、エナジーを{value:comboRules.promotionEnergy.amount}得る。',
    ),
    comboRules: { promotionEnergy: { group: 'arousal', amount: 1 } },
    triggers: [],
    // フレーバー不要: 状態の段階上昇に伴うエナジー回復。変化は状態側の通知・フレーバーで表現でき、追加の行為はない。
  }),
// ===================================================================
  reciprocity: defineRelic({
    name: l('Reciprocity', '返礼'),
// ===================================================================
    rarity: 'uncommon',
    // アイコン画像: reciprocity.png / デザイン案: 赤い雫から銀青の盾へつながる曲線。
    iconText: l('Re', '返礼'),
    iconColor: 0x765783,
    description: l(
      '• Gain Block equal to {value:comboRules.overhealBlockRatio|percent}% of excess HP drain healing, rounded up.',
      '・HPドレインでHPが満タンになると、余った回復量の{value:comboRules.overhealBlockRatio|percent}%をブロックとして得る（端数切り上げ）。',
    ),
    comboRules: { overhealBlockRatio: 0.5 },
    triggers: [],
    // フレーバー不要: HPドレインの余剰回復をブロックへ換算する数値処理。ドレインとブロックの既存表示で伝わる。
  }),
// ===================================================================
  todaysTreat: defineRelic({
    name: l('Today’s Treat', '今日のおかず'),
// ===================================================================
    rarity: 'rare',
    // アイコン画像: todaysTreat.png / デザイン案: ハート印のカード束を載せた小皿とフォーク。
    iconText: l('To', '今日'),
    iconColor: 0x765783,
    description: l(
      '• Whenever a card effect removes a generated card from this battle, deal {value:comboRules.generatedExhaustDamage} EP damage to a random enemy with an EP gauge.',
      '・この戦闘で生成されたカードをカード効果で除外するたび、EPゲージを持つ敵からランダムに1体選び、{value:comboRules.generatedExhaustDamage}EPダメージ。',
    ),
    comboRules: { generatedExhaustDamage: 2 },
    triggers: [],
    flavors: {
      [FLAVOR_EVENTS.Relic.Trigger]: [
        {
          lines: [
            { kind: 'narration', text: l('A foe takes up what she cast aside, looking pleased.', '手放したものを、敵がありがたそうに受け取る。') },
          ],
        },
      ],
    },
  }),
// ===================================================================
  secretPocket: defineRelic({
    name: l('Secret Pocket', '秘密のポッケ'),
// ===================================================================
    rarity: 'uncommon',
    // アイコン画像: secretPocket.png / デザイン案: 紫のポケットからカードが1枚のぞく。
    iconText: l('Se', '秘密'),
    iconColor: 0x765783,
    description: l(
      '• At turn end, you may retain {value:comboRules.retainAtTurnEnd} non-temporary card instead of discarding it.',
      '・ターン終了時、一時カード以外の手札を{value:comboRules.retainAtTurnEnd}枚選び、捨てずに残せる。',
    ),
    comboRules: { retainAtTurnEnd: 1 },
    triggers: [],
    // フレーバー不要: ターン終了時の手札保持というシステム操作。実物を身体や衣類へ収納する動作とは限らない。
  }),
});
