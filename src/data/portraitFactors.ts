import type { PortraitFactorRules } from '../models/types';

/** priority の上から順に比較し、グループ内では左ほど優先。同じ分類を複数の位置に置ける。 */
export const PORTRAIT_FACTORS: PortraitFactorRules = {
  priority: [
    { type: 'states', factors: ['Death'] },
    { type: 'statuses', factors: [
      'Fainted', 'Starvation', 'MultipleOrgasmsTorture', 'OrgasmsHell', 'MultipleOrgasms', 'DesperateToCum',
    ] },
    { type: 'connections', factors: ['hasInserted', 'hasIntruded'] },
    { type: 'statuses', factors: ['Frustrated', 'InHeat', 'Horny', 'Aftershocks', 'Hunger'] },
    { type: 'states', factors: ['Desire'] },
    { type: 'relics', factors: [] },
    { type: 'events', factors: ['orgasm', 'EPdamage', 'HPdamage', 'AftershockBreath'] },
    { type: 'cards', factors: ['seduction', 'rubOneOut', 'rubOne', 'edging'] },
    { type: 'percentComparisons', factors: ['EP', 'HP', 'EPReserve'] },
    { type: 'interactions', factors: ['hover'] },
  ],
  // 閾値はファイル名に指定。例: EPgte50per、Aftershocksgte5、Desiregte3。
  ThresholdOrder: 'stricter',
};
