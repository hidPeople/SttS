import { TURN_START_EP_RECOVERY } from '../data/player';
import type { Player, Enemy } from '../models/Combatants';
import { SETTINGS_STATE } from '../models/localization';

export function vitalTip(combatant: Player | Enemy, bar: 'hp' | 'ep', maxEp: number, floor: number, enemyName?: string) {
  const uiText = (en: string, ja: string) => SETTINGS_STATE.language === 'ja' ? ja : en;
  const isJapanese = SETTINGS_STATE.language === 'ja';
  const ownerName = enemyName ?? uiText('Player', 'プレイヤー');
  const name = `${ownerName} ${bar === 'hp' ? 'HP' : 'EP'}`;
  const value = bar === 'hp' ? `${combatant.hp}/${combatant.maxHp}` : `${combatant.ep}/${maxEp}`;
  const step = Math.max(1, Math.floor(maxEp * 0.1));
  const tips = bar === 'hp'
    ? uiText('Health. Damage reduces HP. At 0 HP, you are defeated.', '体力。ダメージを受けると減少し、HPが0になると倒れる。')
    : enemyName === undefined ? uiText(
      `Pleasure. Stimulation raises EP. Pleasure -${TURN_START_EP_RECOVERY} at turn start. At maximum EP, you reach orgasm. Each orgasm raises the Pleasure floor by ${step}.`,
      `快感値。快感を受けると上昇し、毎ターン開始時に-${TURN_START_EP_RECOVERY}される。上限に達するとイってしまう。イく度に下限が+${step}上昇する。`)
      : uiText('Pleasure. Stimulation raises EP. At maximum EP, this enemy reaches orgasm.', '快感値。快感を受けると上昇し、上限に達するとイってしまう。');
  const reserve = enemyName === undefined && bar === 'ep'
    ? `\n${isJapanese ? '快感値下限' : 'Pleasure floor'}: ${floor}/${maxEp}`
    : '';
  const orgasms = 'orgasmCount' in combatant && bar === 'ep'
    ? `\n${isJapanese ? '絶頂回数' : 'Orgasms'}: ${combatant.orgasmCount}`
    : '';
  return `${name}: ${value}${reserve}${orgasms}\n${tips}`;
}
