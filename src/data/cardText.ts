import { text as l, type LocalizedText } from '../models/localization';
import type { EffectKind, EffectTarget, EffectTiming, EffectPercentOf, EpRatioBase, ConditionKind, ConditionOperator } from '../models/types';

// Longer phrases take precedence over status names embedded in ordinary prose.
export const TIP_PLAIN_PHRASES: string[] = ['集中できない'];

export const CARD_SYSTEM_TERMS = {
  epHold: {
    name: l('Hold Back', 'イキ我慢'),
    description: l(
      '• Prevent one orgasm and store excess Pleasure.\n• Receive all stored Pleasure at the next orgasm.\n• While Pleasure is stored, halve the stored amount at turn start (round down) instead of losing 1 Pleasure.',
      '・1度だけ絶頂を我慢し、快感値を保留する。\n・溜まった快感値は次の絶頂時にまとめて受ける。\n・蓄積がある間は、ターン開始時に快感値を1減らす代わりに、蓄積値を半減する（端数切り捨て）。',
    ),
  },
  pleasureFloor: { name: l('Pleasure floor', '快感値下限'), description: l('After an orgasm, Pleasure resets to this value.\nAt turn start, the floor drops by 1 if Pleasure is at the floor.', '絶頂後の快感値リセット時、この数値までしか減らない。\nターン開始時、現在快感値が下限値のとき-1される。') },
  charmActions: { name: l('Charm actions', '誘惑時の行動'), description: l('Actions vary by enemy. Many try to arouse you through penetration or intrusion, or hold you in place.', '敵によって異なる。挿入や侵入で快感を与えたり、こちらの体を拘束したりする敵が多い。') },
  bindingActions: { name: l('Binding actions', '拘束時の行動'), description: l('Actions vary by enemy. Many use powerful moves while holding you in place.', '敵によって異なる。強力な行動をとる敵が多い。') },
  multipleOrgasmStates: { name: l('Multiple-orgasm state', '連続絶頂系'), description: l('Any of the following statuses:\n{groupStatuses}', '次のいずれかの状態。\n{groupStatuses}') },
  Aroused: { name: l('Aroused', '興奮状態'), description: l('Any of the following applies:\n{stateConditions}', '次のいずれかを満たしている状態。\n{stateConditions}') },
  insertion: { name: l('Insertion', '挿入中'), description: l('An enemy has one of the following statuses:\n{groupStatuses}', '敵に次のいずれかが付与されている状態。\n{groupStatuses}') },
  intrusion: { name: l('Intrusion', '侵入中'), description: l('An enemy has one of the following statuses:\n{groupStatuses}', '敵に次のいずれかが付与されている状態。\n{groupStatuses}') },
  mucosalContact: { name: l('Mucosal contact', '粘膜接触'), description: l('1. While the enemy has any of these statuses:\n{contactStatuses}.\n\n2. When a card deals damage or gives Pleasure to an enemy and also stimulates your {contactParts}.', '① 敵に次のいずれかが付与されている間。\n{contactStatuses}\n\n② カードで敵にダメージか快感値を与え、その反動で自身の{contactParts}のいずれかに快感値を受けるとき。') },
  cardCategory: { name: l('Category', '属性'), description: l('Categories are shown at the bottom of the card. Some cards have more than one.', 'カード下部に表示される分類。複数の属性を持つカードもある。') },
  arousalLevel: { name: l('Arousal Level', '欲情Lv'), description: l('Each increase advances you one stage.\nKeeping It Together → Horny → In Heat → Frustrated → Desperate to Cum', '欲情Lvが1段階上がるごとに、次の状態へ進む。\nヤセ我慢 → ムラムラ → 火照り → 快楽焦燥 → 快楽渇望') },
  block: { name: l('Block', 'ブロック'), description: l('Reinforces clothing to block the indicated amount of damage. Resets at the start of your turn.', '衣類を強化して、ダメージを数値分防ぐ。ターン開始時に失われる。') },
  noMotion: { name: l('Motionless', '不動'), description: l('Can be played while bound.', '拘束中でも使用できる。') },
  temporary: { name: l('Temporary', '一時カード'), description: l('These cards Vanish after you play or discard them.', '使った後、または手札から捨てた時に消滅する。') },
  vanish: { name: l('Vanish', '消滅'), description: l('The card goes to the Exhausted pile and cannot be drawn again this battle.', 'カードは「除外済」に移り、この戦闘中は引き直せない。') },
};
export const CARD_SYSTEM_TERM_COLOR = '#478dc7';
export const CARD_BLOCK_CARRY_DESCRIPTION = l('Reinforces clothing to block the indicated amount of damage. Carries over between turns.', '衣類を強化して、ダメージを数値分防ぐ。ターンをまたいで持ち越せる。');
export const CARD_TEXT_TARGETS: Record<EffectTarget, LocalizedText> = {
  player: l('yourself', '自身'), self: l('yourself', '自身'), selectedEnemy: l('the target', '対象'), triggerEnemy: l('the triggering enemy', '発動元の敵'), allEnemies: l('all enemies', '敵全体'),
};
export const ENEMY_STATUS_TARGETS: Record<EffectTarget, LocalizedText> = {
  player: l('the player', 'プレイヤー'), self: l('this enemy', 'この敵'),
  selectedEnemy: l('the selected enemy', '対象の敵'), triggerEnemy: l('the triggering enemy', '発動元の敵'),
  allEnemies: l('all enemies', '敵全体'),
};

export const ENEMY_STATUS_TIMINGS: Record<EffectTiming, LocalizedText> = {
  battleStart: l('At battle start', '戦闘開始時'),
  mapStageStart: l('At stage start','ステージ開始時'),
  mapMove: l('On arrival','マップ移動時'),
  mapBattle: l('Before entering battle','戦闘マス突入時'),
  mapEventEnd: l('After an event','イベント終了時'),
  mapRest: l('After resting','休憩終了時'),
  mapSideEnter: l('Entering a side path','脇道進入時'),
  mapSideExit: l('Returning from a side path','脇道帰還時'),
  turnStart: l('At turn start', 'ターン開始時'),
  playerActionStart: l('At the start of your action phase', 'プレイヤー行動開始時'),
  statusApplied: l('When this status is applied', 'この状態の付与時'),
  playerOrgasm: l('When you reach orgasm', 'プレイヤーの絶頂時'),
  playerOrgasmRecovered: l('After you reach orgasm', 'プレイヤーの絶頂後'),
  enemyOrgasm: l('When an enemy reaches orgasm', '敵の絶頂時'),
  enemyDamaged: l('When an enemy takes damage', '敵がダメージを受けた時'),
  purgePlayed: l('When you attempt removal', '解除を試みた時'),
  cardDrawn: l('When a card is drawn', 'ドロー時'),
  blockGained: l('When Block is gained', 'ブロック獲得時'),
  passive: l('While active', 'この状態の間'),
  damageCalculation: l('When damage is calculated', 'ダメージ計算時'),
};

export const CARD_VALUE_BASES: Record<EffectPercentOf | EpRatioBase, LocalizedText> = {
  playerMaxHp: l('your max HP', '自身の最大HP'), playerMaxEp: l('your max EP', '自身の最大EP'), playerBaseMaxEp: l('your base max EP', '自身の基本最大EP'),
  selfCurrentHp: l('the target’s current HP', '対象の現在HP'), selfMaxEp: l('the target’s max EP', '対象の最大EP'), targetMaxEp: l('the target’s max EP', '対象の最大EP'),
  playerCurrentEp: l('your current Pleasure', '現在の快感値'), playerEpReserve: l('your current Pleasure floor', '現在の快感値下限'),
};
/** Every effect kind must have an authored rule; adding a kind without one is a type error. */
export const CARD_EFFECT_TEXT: Record<EffectKind, LocalizedText> = {
  repeatSequence: l('Consume {hpCost} HP and {statusCost} {costStatus}.\n{sequence}\nRepeat the above up to {amount} times.', 'HPを{hpCost}、{costStatus}を{statusCost}消費する。\n{sequence}\n上記を最大{amount}回繰り返す。'),
  blockToHpDamage: l('Consume {ratio}% of your Block (rounded up).\nDeal that much damage to {target}.', 'ブロックの{ratio}%（切り上げ）を消費する。\n{target}に消費量と同じダメージ。'),
  epHold: l('Gain Hold Back.', '自身にイキ我慢を付与する。'),
  epReserveGain: l('Pleasure floor +{amount}{repeat}.', '快感値下限+{amount}{repeat}。'),
  inspectDeck: l('Inspect the top {amount} cards. Take {take} into your hand; discard any of the rest.', '山札上{amount}枚を見て{take}枚を手札へ、好きな枚数を捨て札へ送る。'),
  exhaustHandDraw: l('Remove any cards from your hand for this battle, then draw that many.', '手札から好きな枚数をこの戦闘中除外し、その枚数引く。'),
  removeGeneratedCards: l('Remove all cards generated during this battle from your hand, draw and discard piles.', '手札・山札・捨て札の戦闘中に生成されたカードを全て消滅させる。'),
  transformGeneratedCards: l('Transform all generated cards in your hand into {card}.', '手札にある、この戦闘で生成されたカードを全て{card}に変える。'),
  chooseEffect: l('Choose one: {choices} Unchosen effects improve up to {growth} times.', '{choices}から1つ選ぶ。未選択効果が{growth}回まで強化される。'),
  clearConnections: l('Remove {connections} from {target}.', '{target}の{connections}を解除する。'),
  hpDamage: l('Deal {amount} damage{repeat} to {target}.', '{target}に{amount}ダメージ{repeat}。'),
  epDamage: l('Pleasure +{amount}{repeat} for {target}{each}.', '{target}に{each}快感値+{amount}{repeat}。'),
  hpHeal: l('Restore {amount} HP{repeat} to {target}.', '{target}のHPを{amount}回復{repeat}。'),
  epHeal: l('Pleasure -{amount}{repeat} for {target}.', '{target}に快感値-{amount}{repeat}。'),
  epReserveHeal: l('Pleasure floor -{amount}{repeat}.', '快感値下限-{amount}{repeat}。'),
  block: l('Give {target} {amount}{repeat} {block}.', '{target}に{block}を{amount}{repeat}付与。'),
  drawCards: l('Draw {amount} cards.', 'カードを{amount}枚引く。'),
  addCardToHand: l('Add {amount} {card} to your hand.', '手札に{card}を{amount}枚追加。'),
  energyGain: l('Change energy by {amount}{repeat}.', 'エナジーを{amount}{repeat}増減。'),
  status: l('Apply {status}{stackSuffix} to {target}.', '{target}に{status}{stackSuffix}を付与。'),
  removeStatus: l('Remove all {status} from {target}.', '{target}の{status}を全解除。'),
  discardHand: l('Discard your entire hand.', '手札を全て捨てる。'),
  setEp: l('Set Pleasure to {amount}{repeat}.', '快感値を{amount}{repeat}にする。'),
  setEpRatio: l('Set Pleasure to {ratio}% of {base}{repeat}.', '快感値を{base}の{ratio}%にする{repeat}。'),
  setEpReserve: l('Set the Pleasure floor to {amount}{repeat}.', '快感値下限を{amount}{repeat}にする。'),
  setEpReserveRatio: l('Set the Pleasure floor to {ratio}% of {base}{repeat}.', '快感値下限を{base}の{ratio}%にする{repeat}。'),
  retainBlock: l('Carry {block} over to the next turn.', '{block}を次のターンへ持ち越す。'),
  hpDrain: l('Drain {amount}{repeat} HP from {target}.', '{target}からHPを{amount}{repeat}吸収。'),
};
export const CARD_TEXT_PHRASES = {
  holdIfPeak: l('If you would orgasm, gain Hold Back.', '絶頂する場合、自身にイキ我慢を付与。'),
  pleasurePercent: l('Give {target} Pleasure equal to {amount}{repeat}.', '{target}に{amount}の快感値を与える{repeat}。'),
  connectedTarget: l('each enemy with an Insertion status', '挿入中の相手'),
  sharedStatusTarget: l('yourself and {target}', '自身と{target}'),
  blockToHpDamageAmount: l('Consume {spent} Block.\nDeal {amount} damage to {target}.', '{spent}ブロック消費する。\n{target}に{amount}ダメージ。'),
  noPlayerOrgasm: l('If you did not reach orgasm during this use: ', 'このカードで自身が絶頂しなかった場合、'),
  arousalGain: l('Raise your {arousalLevel} by {levels}.', '自身の{arousalLevel}を{levels}段階上げる。'),
  recallFromDiscard: l('Return this card from discard to hand whenever you reach orgasm.', '自身の絶頂時、捨て札にあるこのカードを手札に戻す。'),
  groupedConnectionRequired: l('Requires: {parts}', '使用条件：{parts}'),
  clearEnemyConnections: l('Remove {connections}.', '{connections}を解除する。'),
  connectionRequired: l('Playable when an enemy has any of: {parts}.', '使用条件：{parts}のいずれか。'),
  connectionFallback: l('If any enemies have an Insertion status, target all of them.', '挿入中の敵がいる場合その全員を対象とする。'),

  allConnections: l('all insertion and intrusion statuses', '全ての挿入・侵入状態'),
  eachTarget: l(' each', 'それぞれ'),
  repeat: l(' ×{value}', '×{value}'),
  fractionalSelfEpDamage: l(' (rounded down)', '(小数点以下切り捨て)'),
  keywordSeparator: l(', ', '、'),
  random: l('a random {value}', 'ランダムに{value}'), percent: l('{value}% of {base}', '{base}の{value}%分'),
  chance: l('{value}% chance: ', '{value}%の確率で：'), turnOnly: l('During your turn: ', '自身のターン中：'),
  probability: l('{value}% chance', '発動率{value}%'),
  repetitions: l('{value} times', '{value}回'),
  supplement: l('{target}: {value}', '{target}：{value}'),
  turnStart: l('Playable when: no cards played this turn.', '使用条件：このターン、カード未使用。'),
  condition: l('Playable when: {value}.', '使用条件：{value}。'),
  energyGain: l('Gain {amount}{repeat} energy.', 'エナジーを{amount}{repeat}得る。'),
  energyLoss: l('Spend {amount}{repeat} energy.', 'エナジーを{amount}{repeat}消費。'),
};
export const CARD_CONDITION_NAMES: Record<ConditionKind, LocalizedText> = {
  activeCardSelfEpPart: l('area stimulated by the current card', '使用中カードで快感を受ける部位'),
  enemyOrgasmAftershocks: l('enemy is in orgasm aftershocks', '敵が絶頂余韻中'),
  flavorValue: l('event value', 'イベント値'),
  status: l('status', '状態'), relic: l('relic', 'レリック'), hp: l('HP', 'HP'), hpPercent: l('HP ratio', 'HP割合'), ep: l('EP', 'EP'), epPercent: l('EP ratio', 'EP割合'),
  block: l('Block', 'ブロック'), cardsPlayedThisTurn: l('cards played this turn', '今ターン使用枚数'), intentUsageCount: l('intent uses', '行動使用回数'),
  hasEp: l('has an EP gauge', 'EPゲージを持つ'),
  playerOrgasmsThisBattle: l('Orgasms this battle', 'この戦闘の絶頂回数'), aliveEnemyCount: l('living enemies', '生存敵数'),
  isPlayerTurn: l('your turn', '自身のターン'), enemyTrait: l('enemy trait', '敵の属性'), bodyPartStatus: l('part status', '部位の状態'),
  playerState: l('player state', 'プレイヤー状態'),
  purgeCausedOrgasm: l('Orgasm during removal', '除去中の絶頂'), purgeWillCauseOrgasm: l('Orgasm predicted during removal', '除去時絶頂予測'),
  enemyHasBindingAction: l('enemy has binding action', '敵が拘束行動を持つ'), enemyHasEIntents: l('enemy has E actions', '敵がE行動を持つ'),
};
export const CARD_CONDITION_OPERATORS: Record<ConditionOperator, LocalizedText> = {
  eq: l('=', '＝'), notEq: l('≠', '≠'), gt: l('>', '超'), gte: l('≥', '以上'), lt: l('<', '未満'), lte: l('≤', '以下'), has: l('has', 'あり'), notHas: l('does not have', 'なし'),
};

/** Boolean conditions are sentences, never implementation values such as '= true'. */
export const CARD_BOOLEAN_CONDITIONS: Partial<Record<ConditionKind, { yes: LocalizedText; no: LocalizedText }>> = {
  hasEp: { yes: l('has an EP gauge', 'EPゲージを持つ'), no: l('has no EP gauge', 'EPゲージを持たない') },
  isPlayerTurn: { yes: l('during your turn', '自身のターン中'), no: l('outside your turn', '自身のターン外') },
  enemyHasBindingAction: { yes: l('has a binding action', '拘束行動を持つ'), no: l('has no binding action', '拘束行動を持たない') },
  enemyHasEIntents: { yes: l('has E actions', 'E行動を持つ'), no: l('has no E actions', 'E行動を持たない') },
  enemyOrgasmAftershocks: { yes: l('is in orgasm aftershocks', '絶頂余韻中'), no: l('is not in orgasm aftershocks', '絶頂余韻中ではない') },
  purgeCausedOrgasm: { yes: l('reached orgasm during removal', '除去中に絶頂した'), no: l('did not reach orgasm during removal', '除去中に絶頂しなかった') },
  purgeWillCauseOrgasm: { yes: l('will reach orgasm during removal', '除去中に絶頂する'), no: l('will not reach orgasm during removal', '除去中に絶頂しない') },
};
