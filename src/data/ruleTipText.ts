import { text as l } from '../models/localization';
import type { StatusEffect } from '../models/types';
import type { CARD_SYSTEM_TERMS } from './cardText';

// 条件が集合全体に一致したときだけ短い名称で表示する。
export const TIP_STATUS_GROUPS = [{
  statuses: ['MultipleOrgasms', 'OrgasmsHell', 'MultipleOrgasmsTorture'],
  term: 'multipleOrgasmStates',
}, {
  statuses: ['InsertV', 'InsertA', 'InsertM'],
  term: 'insertion',
}, {
  statuses: ['IntrudedV', 'IntrudedA', 'IntrudedM'],
  term: 'intrusion',
}] satisfies { statuses: StatusEffect[]; term: keyof typeof CARD_SYSTEM_TERMS }[];

// 専用ルールの値がある時に追加するTips。キーは効果定義からのパス。
export const RULE_TIP_TEXT = {
  'comboRules.copyCategory': l(
    'Play a {value:comboRules.copyCategory|category} card to add a 0-cost Temporary copy to your hand. Playing that copy gives you no further copy.',
    '{value:comboRules.copyCategory|category}カードを使うと、同じカードがコスト0の一時カードとして手札に加わる。そのコピーを使っても、新しいコピーは手札に加わらない。',
  ),
  'comboRules.selfOnlyEpDamage': l(
    'On your turn, if only you gain Pleasure from a card, all enemies gain Pleasure +{value:comboRules.selfOnlyEpDamage}. Relic effects do not count.',
    '自分のターン中、カードで自身だけが快感値を受けた時、敵全員に快感値+{value:comboRules.selfOnlyEpDamage}。レリックによる快感値の増加は判定に含めない。',
  ),
  'comboRules.discardAttack': l(
    'For every {value:comboRules.discardAttack.every} cards discarded without being played, a random enemy with an EP gauge gains Pleasure +{value:comboRules.discardAttack.damage}.',
    '使用せずに捨て札へ送ったカード{value:comboRules.discardAttack.every}枚ごとに、EPゲージを持つ敵からランダムに1体選び、快感値+{value:comboRules.discardAttack.damage}。',
  ),
  'comboRules.promotionEnergy': l(
    'Gain {value:comboRules.promotionEnergy.amount} energy whenever your {groupName} rises.',
    '{groupName}が上がるたび、エナジーを{value:comboRules.promotionEnergy.amount}得る。',
  ),
  'comboRules.overhealBlockRatio': l(
    'Gain Block equal to {value:comboRules.overhealBlockRatio|percent}% of excess HP drain healing, rounded up.',
    'HPドレインでHPが満タンになると、余った回復量の{value:comboRules.overhealBlockRatio|percent}%をブロックとして得る（端数切り上げ）。',
  ),
  'comboRules.generatedExhaustDamage': l(
    'Whenever a card effect removes a generated card from this battle, a random enemy with an EP gauge gains Pleasure +{value:comboRules.generatedExhaustDamage}.',
    'この戦闘で生成されたカードをカード効果で除外するたび、EPゲージを持つ敵からランダムに1体選び、快感値+{value:comboRules.generatedExhaustDamage}。',
  ),
  'comboRules.retainAtTurnEnd': l(
    'At turn end, you may retain {value:comboRules.retainAtTurnEnd} non-temporary card instead of discarding it.',
    'ターン終了時、一時カード以外の手札を{value:comboRules.retainAtTurnEnd}枚選び、捨てずに残せる。',
  ),
  'sharesReceivedEp': l(
    'When anyone sharing this sensation gains Pleasure, everyone else linked to them gains the same amount.',
    '感覚を共有している誰かが快感値を受けると、他の全員も同じ量の快感値を受ける。',
  ),
  'copyPlayerSensitivity': l(
    'Pleasure gained uses the succubus’s current multiplier for {value:copyPlayerSensitivity}.',
    '受ける快感値の倍率がサキュバスと同じになる（{value:copyPlayerSensitivity}感度を参照）。',
  ),
  'epRetaliation': l(
    'When you gain Pleasure from an enemy action, that enemy gains Pleasure +{value:epRetaliation.amount}. Recoil gives you Pleasure +{value:epRetaliation.selfAmount}.',
    '敵の行動で快感値を受けるたび、その敵に快感値+{value:epRetaliation.amount}。反動で自身に快感値+{value:epRetaliation.selfAmount}。',
  ),
  'edging.transformChance': l(
    'When RubOneOut enters your hand, it has a {value:edging.transformChance|percent}% chance to become Edging.',
    '手札に自慰カードが追加される時、{value:edging.transformChance|percent}%で寸止め自慰に変化する。',
  ),
  'edging.holdChance': l(
    'When a card would make you orgasm, you have a {value:edging.holdChance|percent}% chance to automatically Hold Back.',
    'カードの効果で快感値を受ける時、{value:edging.holdChance|percent}%の確率で自動的にイキ我慢する。',
  ),
  'epGrowthPerTurn': l(
    'At the start of each player turn, multiply Pleasure gained by {value:epGrowthPerTurn} per stack. Growth lasts for this battle.',
    'プレイヤーのターン開始時、1スタックにつき受ける快感値の倍率が{value:epGrowthPerTurn}倍になる。成長は戦闘中継続する。',
  ),
  'receivedEpDamage': l(
    'Pleasure gained is fixed at +{value:receivedEpDamage}.',
    '受ける快感値が+{value:receivedEpDamage}になる。',
  ),
  'preventEnergyRecovery': l(
    'You cannot recover energy.',
    'エナジーが回復しない。',
  ),
  'turnStartEnergy': l(
    'Recover at most {value:turnStartEnergy} energy at turn start.',
    'ターン開始時に回復するエナジーは最大{value:turnStartEnergy}。',
  ),
  'preventTurnStartDraw': l(
    'You cannot draw cards.',
    'カードをドローできない。',
  ),
  'removeAboveHpRatio': l(
    'Removed when HP exceeds {value:removeAboveHpRatio|percent}% of maximum HP.',
    'HPが最大値の{value:removeAboveHpRatio|percent}%を超えると解除。',
  ),
  'epDamageTakenMultiplierPerOrgasm': l(
    'Each orgasm permanently increases Pleasure gained by {value:epDamageTakenMultiplierPerOrgasm|increasePercent}%, compounding across battles.',
    'イく度に受ける快感値が永続で{value:epDamageTakenMultiplierPerOrgasm|increasePercent}%ずつ増加する。',
  ),
};
