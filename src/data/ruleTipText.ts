import { text as l } from '../models/localization';
import type { StatusEffect } from '../models/types';
import type { CARD_SYSTEM_TERMS } from './cardText';

// 条件が集合全体に一致したときだけ短い名称で表示する。
export const TIP_STATUS_GROUPS = [{
  statuses: ['MultipleOrgasms', 'OrgasmsHell', 'MultipleOrgasmsTorture'],
  term: 'multipleOrgasmStates',
}] satisfies { statuses: StatusEffect[]; term: keyof typeof CARD_SYSTEM_TERMS }[];

// 専用ルールの値がある時に追加するTips。キーは効果定義からのパス。
export const RULE_TIP_TEXT = {
  'comboRules.copyCategory': l(
    'Play a {value:comboRules.copyCategory|category} card to add a 0-cost Temporary copy to your hand. Playing that copy gives you no further copy.',
    '{value:comboRules.copyCategory|category}カードを使うと、同じカードがコスト0の一時カードとして手札に加わる。そのコピーを使っても、新しいコピーは手札に加わらない。',
  ),
  'comboRules.selfOnlyEpDamage': l(
    'On your turn, after a card damages only your EP, deal {value:comboRules.selfOnlyEpDamage} EP damage to all enemies. Ignore relic damage.',
    '自分のターン中、カードで自身だけがEPダメージを受けた時、敵全員に{value:comboRules.selfOnlyEpDamage}EPダメージ。レリック由来のEPダメージは判定に含めない。',
  ),
  'comboRules.discardAttack': l(
    'For every {value:comboRules.discardAttack.every} cards discarded without being played, deal {value:comboRules.discardAttack.damage} EP damage to a random enemy with an EP gauge.',
    '使用せずに捨て札へ送ったカード{value:comboRules.discardAttack.every}枚ごとに、EPゲージを持つ敵からランダムに1体選び、{value:comboRules.discardAttack.damage}EPダメージ。',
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
    'Whenever a card effect removes a generated card from this battle, deal {value:comboRules.generatedExhaustDamage} EP damage to a random enemy with an EP gauge.',
    'この戦闘で生成されたカードをカード効果で除外するたび、EPゲージを持つ敵からランダムに1体選び、{value:comboRules.generatedExhaustDamage}EPダメージ。',
  ),
  'comboRules.retainAtTurnEnd': l(
    'At turn end, you may retain {value:comboRules.retainAtTurnEnd} non-temporary card instead of discarding it.',
    'ターン終了時、一時カード以外の手札を{value:comboRules.retainAtTurnEnd}枚選び、捨てずに残せる。',
  ),
  'sharesReceivedEp': l(
    'When anyone sharing this sensation takes EP damage, everyone else linked to them takes the same amount.',
    '感覚を共有している誰かがEPダメージを受けると、他の全員も同じ量のEPダメージを受ける。',
  ),
  'copyPlayerSensitivity': l(
    'EP damage taken uses the succubus’s current EP damage multiplier for {value:copyPlayerSensitivity}.',
    '受けるEPダメージ倍率がサキュバスと同じになる（{value:copyPlayerSensitivity}感度を参照）。',
  ),
  'epRetaliation': l(
    'Whenever an enemy action deals EP damage to you, deal {value:epRetaliation.amount} EP damage to that enemy. You take {value:epRetaliation.selfAmount} additional EP damage from the recoil.',
    '敵の行動でEPダメージを受けるたび、その敵のEPに{value:epRetaliation.amount}ダメージ。反動で自身のEPに追加で{value:epRetaliation.selfAmount}ダメージ。',
  ),
  'epGrowthPerTurn': l(
    'At the start of each player turn, multiply EP damage taken by {value:epGrowthPerTurn} per stack. Growth lasts for this battle.',
    'プレイヤーのターン開始時、1スタックにつき被EPダメージ倍率が{value:epGrowthPerTurn}倍になる。成長は戦闘中継続する。',
  ),
  'receivedEpDamage': l(
    'Incoming EP damage becomes {value:receivedEpDamage}.',
    '受けるEPダメージが{value:receivedEpDamage}になる。',
  ),
  'preventEnergyRecovery': l(
    'You cannot recover energy, even at turn start.',
    'ターン開始時を含めエナジーが回復しない。',
  ),
  'turnStartEnergy': l(
    'Recover at most {value:turnStartEnergy} energy at turn start.',
    'ターン開始時に回復するエナジーは最大{value:turnStartEnergy}。',
  ),
  'preventTurnStartDraw': l(
    'Cannot draw at turn start.',
    'ターン開始時にドローできない。',
  ),
  'removeAboveHpRatio': l(
    'Removed when HP exceeds {value:removeAboveHpRatio|percent}% of maximum HP.',
    'HPが最大値の{value:removeAboveHpRatio|percent}%を超えると解除。',
  ),
  'epDamageTakenMultiplierPerOrgasm': l(
    'Each orgasm permanently increases EP damage taken by {value:epDamageTakenMultiplierPerOrgasm|increasePercent}%, compounding across battles.',
    'イく度に受けるEPダメージが永続で{value:epDamageTakenMultiplierPerOrgasm|increasePercent}%ずつ増加する。',
  ),
};
