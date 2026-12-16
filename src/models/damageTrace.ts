import { heldEpTotal, type EpHold } from './epHold';
import { bodyPartDefaultName } from '../data/bodyParts';
import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { localizeGameText as local } from './gameText';
import { localize, type Language } from './localization';
import type { EpDamagePart, StatusEffect } from './types';

/** Only requested by detailed previews. The multiplier precedes damage rounding. */
export interface DamageTrace {
  parts?: EpDamagePart[];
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

const times = (factor: number) => '×' + Number(factor.toFixed(3));

function stimulatedAreas(parts: EpDamagePart[], lang: Language): string {
  const names = parts.map(part => localize(bodyPartDefaultName(part), lang));
  return lang === 'ja' ? '刺激部位：' + names.join('、') : 'Stimulated areas: ' + names.join(', ');
}

function sensitivityLine(multiplier: number | undefined, lang: Language): string {
  const ja = lang === 'ja';
  return (ja ? '感度倍率：' : 'Sensitivity multiplier: ') +
    (multiplier === undefined ? (ja ? '無し' : 'None') : times(multiplier));
}

export function epHoldTip(hold: EpHold, lang: Language): string {
  const ja = lang === 'ja';
  const rows = ja ? [
    '我慢',
    '・1度だけ絶頂を我慢し、快感値を保留する。',
    '・溜まった快感値は次の絶頂時にまとめて受ける。',
    '・蓄積がある間は、ターン開始時に快感値を1減らす代わりに、蓄積値を半減する（端数切り捨て）。',
  ] : [
    'Hold Back',
    '• Prevent one orgasm and store excess Pleasure.',
    '• Receive all stored Pleasure at the next orgasm.',
    '• While Pleasure is stored, halve the stored amount at turn start (round down) instead of losing 1 Pleasure.',
  ];
  rows.push('', (ja ? '蓄積した快感値：' : 'Stored Pleasure: ') + heldEpTotal(hold));
  for (const entry of hold.stored) {
    if (hold.stored.length > 1) rows.push((ja ? '快感値+' : 'Pleasure +') + entry.amount);
    rows.push(stimulatedAreas(entry.parts, lang), sensitivityLine(entry.multiplier === 1 ? undefined : entry.multiplier, lang));
  }
  return rows.join('\n');
}

export function damageDetails(trace: DamageTrace, lang: Language, kind: 'EP' | 'HP', base: number[], damage: number[]): string {
  const ja = lang === 'ja';
  const name = (id: StatusEffect) => local(STATUS_DESCRIPTIONS[id].name, lang);
  const label = (value: string, source: string) => ja ? `${value}（${source}）` : `${value} (${source})`;
  if (trace.noEp) return ja ? 'EPを持たないため無効' : 'No EP gauge';
  const rows: string[] = [];
  if (trace.parts?.length) rows.push(stimulatedAreas(trace.parts, lang));
  if (trace.fixedBy) rows.push(label(ja ? damage[0] + '固定' : 'Fixed at ' + damage[0], name(trace.fixedBy)));
  let bonus = 0;
  for (const item of trace.additions ?? []) {
    bonus += item.amount;
    rows.push(label((item.amount >= 0 ? '+' : '') + item.amount, 'status' in item ? name(item.status) : local(RELIC_DEFINITIONS[item.relic].name, lang)));
  }

  // Compare against the same hit without multipliers. A flat bonus alone must not expose a rounded-away factor.
  const round = kind === 'EP' ? Math.floor : Math.ceil;
  const changed = !trace.fixedBy && trace.multiplier !== 1 && damage.some((n, i) =>
    n !== round(base[i]) && n !== round(base[i] + bonus));
  if (kind === 'EP') {
    rows.push(sensitivityLine(changed ? trace.multiplier : undefined, lang));
  }
  if (!changed) return rows.join('\n') || (ja ? '補正なし' : 'No modifiers');
  if (trace.copiedBy) rows.push(name(trace.copiedBy));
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
  return rows.join('\n');
}
