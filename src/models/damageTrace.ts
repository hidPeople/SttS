import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { localizeGameText as local } from './gameText';
import type { Language } from './localization';
import type { StatusEffect } from './types';

/** Only requested by detailed previews. The multiplier precedes damage rounding. */
export interface DamageTrace {
  multiplier: number;
  factors: ({ multiplier: number } & (
    | { status: StatusEffect }
    | { relic: string }
    | { sensitivity: { status: StatusEffect; multiplier: number }[]; averaged: boolean }
  ))[];
  additions?: ({ amount: number } & ({ status: StatusEffect } | { relic: string }))[];
  copiedBy?: StatusEffect;
  fixedBy?: StatusEffect;
  noEp?: boolean;
}

export const times = (factor: number) => '×' + Number(factor.toFixed(3));

export function damageDetails(trace: DamageTrace, amount: string, lang: Language): string {
  const ja = lang === 'ja';
  const name = (id: StatusEffect) => local(STATUS_DESCRIPTIONS[id].name, lang);
  const label = (value: string, source: string) => ja ? `${value}（${source}）` : `${value} (${source})`;
  if (trace.fixedBy) return label(ja ? amount + '固定' : 'Fixed at ' + amount, name(trace.fixedBy));
  if (trace.noEp) return ja ? 'EPを持たないため無効' : 'No EP gauge';
  const rows = (trace.additions ?? []).map(item => label(
    (item.amount >= 0 ? '+' : '') + item.amount, 'status' in item ? name(item.status) : local(RELIC_DEFINITIONS[item.relic].name, lang),
  ));
  for (const factor of trace.factors) {
    if ('sensitivity' in factor) {
      if (factor.averaged) rows.push(label(times(factor.multiplier), ja ? '部位平均' : 'Part average'));
      for (const part of factor.sensitivity) {
        rows.push((factor.averaged ? '　' : '') + label(times(part.multiplier), name(part.status)));
      }
    } else {
      const source = 'status' in factor ? name(factor.status) : local(RELIC_DEFINITIONS[factor.relic].name, lang);
      rows.push(label(times(factor.multiplier), source));
    }
  }
  if (!rows.length) rows.push(ja ? '補正なし' : 'No modifiers');
  if (trace.copiedBy) rows.unshift(name(trace.copiedBy));
  return rows.join('\n');
}
