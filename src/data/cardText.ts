import { text as l, type LocalizedText } from '../models/localization';
import type { EffectKind, EffectTarget, EffectTiming, EffectPercentOf, EpRatioBase, ConditionKind, ConditionOperator } from '../models/types';

// Longer phrases take precedence over status names embedded in ordinary prose.
export const TIP_PLAIN_PHRASES: string[] = ['集中できない'];

export const CARD_SYSTEM_TERMS = {
  charmActions: { name: l('Charm actions', '誘惑時の行動'), description: l('Actions vary by enemy. Many try to arouse you through penetration or intrusion, or hold you in place.', '敵によって異なる。挿入や侵入で快感を与えたり、こちらの体を拘束したりする敵が多い。') },
  bindingActions: { name: l('Binding actions', '拘束時の行動'), description: l('Actions vary by enemy. Many use powerful moves while holding you in place.', '敵によって異なる。強力な行動をとる敵が多い。') },
  multipleOrgasmStates: { name: l('Multiple-orgasm state', '連続絶頂系'), description: l('Any of the following statuses:\n{groupStatuses}', '次のいずれかの状態。\n{groupStatuses}') },
  mucosalContact: { name: l('Mucosal contact', '粘膜接触'), description: l('1. While the enemy has any of these statuses:\n{contactStatuses}.\n\n2. When a card damages an enemy and then deals EP damage to your {contactParts}.', '① 敵に次のいずれかが付与されている間。\n{contactStatuses}\n\n② カードで敵にダメージを与え、そのカードの反動で自身の{contactParts}のいずれかにEPダメージを受けるとき。') },
  cardCategory: { name: l('Category', '属性'), description: l('Categories are shown at the bottom of the card. Some cards have more than one.', 'カード下部に表示される分類。複数の属性を持つカードもある。') },
  arousalLevel: { name: l('Arousal Level', '欲情Lv'), description: l('Each increase advances you one stage.\nKeeping It Together → Horny → In Heat → Frustrated → Desperate to Cum', '欲情Lvが1段階上がるごとに、次の状態へ進む。\nヤセ我慢 → ムラムラ → 火照り → 快楽焦燥 → 快楽渇望') },
  block: { name: l('Block', 'ブロック'), description: l('Reinforces clothing to prevent HP damage by the indicated amount. Resets at the start of your turn.', '衣類を強化して、HPへの攻撃を数値の分だけ防ぐ。ターン開始時にリセットされる。') },
  noMotion: { name: l('Motionless', '不動'), description: l('Can be played while bound.', '拘束中でも使用できる。') },
  temporary: { name: l('Temporary', '一時カード'), description: l('These cards Vanish after you play or discard them.', '使った後、または手札から捨てた時に消滅する。') },
  vanish: { name: l('Vanish', '消滅'), description: l('The card goes to the Exhausted pile and cannot be drawn again this battle.', 'カードは「除外済」に移り、この戦闘中は引き直せない。') },
};
export const CARD_SYSTEM_TERM_COLOR = '#478dc7';
export const CARD_BLOCK_CARRY_DESCRIPTION = l('Reinforces clothing to prevent HP damage by the indicated amount. Carries over between turns.', '衣類を強化して、HPへの攻撃を数値の分だけ防ぐ。ターンをまたいで持ち越せる。');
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
  playerCurrentEp: l('your current EP', '現在EP'), playerEpReserve: l('your current EP reserve', '現在EPリセット下限'),
};
/** Every effect kind must have an authored rule; adding a kind without one is a type error. */
export const CARD_EFFECT_TEXT: Record<EffectKind, LocalizedText> = {
  repeatSequence: l('Consume {hpCost} HP and {statusCost} {costStatus}.\n{sequence}\nRepeat the above up to {amount} times.', 'HPを{hpCost}、{costStatus}を{statusCost}消費する。\n{sequence}\n上記を最大{amount}回繰り返す。'),
  blockToHpDamage: l('Consume {ratio}% of your Block (rounded up); deal that much HP damage to {target}.', 'ブロックの{ratio}%（切り上げ）を消費し、{target}のHPに消費量と同じダメージ。'),
  epReserveGain: l('Raise EP reserve by {amount}.', 'EPリセット下限を{amount}増やす。'),
  inspectDeck: l('Inspect the top {amount} cards. Take {take} into your hand; discard any of the rest.', '山札上{amount}枚を見て{take}枚を手札へ、好きな枚数を捨て札へ送る。'),
  exhaustHandDraw: l('Remove any cards from your hand for this battle, then draw that many.', '手札から好きな枚数をこの戦闘中除外し、その枚数引く。'),
  removeGeneratedCards: l('Remove all cards generated during this battle from your hand, draw and discard piles.', '手札・山札・捨て札の戦闘中に生成されたカードを全て消滅させる。'),
  transformGeneratedCards: l('Transform all generated cards in your hand into {card}.', '手札にある、この戦闘で生成されたカードを全て{card}に変える。'),
  chooseEffect: l('Choose one: {choices} Unchosen effects improve up to {growth} times.', '{choices}から1つ選ぶ。未選択効果が{growth}回まで強化される。'),
  clearConnections: l('Remove {connections} from {target}.', '{target}の{connections}を解除する。'),
  hpDamage: l('Deal {amount}{repeat} HP damage to {target}.', '{target}のHPに{amount}{repeat}ダメージ。'),
  epDamage: l('Deal {amount}{repeat} EP damage to {target}{each}.', '{target}のEPに{each}{amount}{repeat}ダメージ。'),
  hpHeal: l('Restore {amount}{repeat} HP to {target}.', '{target}のHPを{amount}{repeat}回復。'),
  epHeal: l('Reduce {target}’s EP by {amount}{repeat}.', '{target}のEPを{amount}{repeat}減少。'),
  epReserveHeal: l('Reduce EP reserve by {amount}{repeat}.', 'EPリセット下限を{amount}{repeat}減少。'),
  block: l('Give {target} {amount}{repeat} {block}.', '{target}に{block}を{amount}{repeat}付与。'),
  drawCards: l('Draw {amount} cards.', 'カードを{amount}枚引く。'),
  addCardToHand: l('Add {amount} {card} to your hand.', '手札に{card}を{amount}枚追加。'),
  energyGain: l('Change energy by {amount}{repeat}.', 'エナジーを{amount}{repeat}増減。'),
  status: l('Apply {status}{stackSuffix} to {target}.', '{target}に{status}{stackSuffix}を付与。'),
  removeStatus: l('Remove all {status} from {target}.', '{target}の{status}を全解除。'),
  discardHand: l('Discard your entire hand.', '手札を全て捨てる。'),
  setEp: l('Set EP to {amount}{repeat}.', 'EPを{amount}{repeat}にする。'),
  setEpRatio: l('Set EP to {ratio}% of {base}{repeat}.', 'EPを{base}の{ratio}%にする{repeat}。'),
  setEpReserve: l('Set EP reserve to {amount}{repeat}.', 'EPリセット下限を{amount}{repeat}にする。'),
  setEpReserveRatio: l('Set EP reserve to {ratio}% of {base}{repeat}.', 'EPリセット下限を{base}の{ratio}%にする{repeat}。'),
  retainBlock: l('Carry {block} over to the next turn.', '{block}を次のターンへ持ち越す。'),
  hpDrain: l('Drain {amount}{repeat} HP from {target}.', '{target}からHPを{amount}{repeat}吸収。'),
};
export const CARD_TEXT_PHRASES = {
  sharedStatusTarget: l('yourself and {target}', '自身と{target}'),
  blockToHpDamageAmount: l('Consume {amount} Block and deal {amount} HP damage to {target}.', '{amount}ブロック消費し、{target}のHPに{amount}ダメージ。'),
  noPlayerOrgasm: l('If you did not reach orgasm during this use: ', 'このカードで自身が絶頂しなかった場合、'),
  arousalGain: l('Raise your {arousalLevel} by {levels}.', '自身の{arousalLevel}を{levels}段階上げる。'),
  arousalAtMax: l('Your {arousalLevel} is already at maximum.', '{arousalLevel}はすでに最大。'),
  arousalBlocked: l('Your {arousalLevel} cannot rise right now.', '今は{arousalLevel}を上げられない。'),
  recallFromDiscard: l('Return this card from discard to hand whenever you reach orgasm.', '自身の絶頂時、捨て札にあるこのカードを手札に戻す。'),
  connectionRequired: l('Playable when an enemy has any of: {parts}.', '使用条件：{parts}のいずれか。'),
  connectionFallback: l('Targets inserted enemies ({parts}); otherwise the selected enemy.', '挿入中の敵（{parts}）へ使用。未挿入なら選択した敵へ。'),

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
  upgrade: l('{from} changes to {status}.', '{target}の{from}が{status}に変化する。'),
  unchanged: l('{target} already has {status}.', '{target}の{status}は既に最大段階。'),
  blocked: l('{status} cannot be applied to {target} now.', '現在、{target}に{status}を付与できない。'),
  turnStart: l('Playable when: no cards played this turn.', '使用条件：このターン、カード未使用。'),
  condition: l('Playable when: {value}.', '使用条件：{value}。'),
  energyGain: l('Gain {amount}{repeat} energy.', 'エナジーを{amount}{repeat}得る。'),
  energyLoss: l('Spend {amount}{repeat} energy.', 'エナジーを{amount}{repeat}消費。'),
};
export const CARD_CONDITION_NAMES: Record<ConditionKind, LocalizedText> = {
  activeCardSelfEpPart: l('current card’s self EP damage part', '使用中カードのEP自傷部位'),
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
