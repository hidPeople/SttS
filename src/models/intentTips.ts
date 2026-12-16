import { ENEMY_STATUS_TARGETS, CARD_VALUE_BASES } from '../data/cardText';
import { ENEMY_AFTERSHOCKS_OVERLOAD, ENEMY_ORGASM_AFTERSHOCKS_INTENT } from '../data/enemies';
import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS, TIP_CATALOG } from '../data/statuses';
import { localizeGameText as local } from './gameText';
import { formatNamedDescription, type Language } from './localization';
import { statusUsesTurns } from './statusCountUnit';
import { groupLevelName, actionText, conditionPhrase } from './triggerTips';
import { valueExplanation, valueKind } from './effectValue';
import { damageDetails, type DamageTrace } from './damageTrace';
import type { InlineTip } from './tipTerms';
import type { EffectDefinition, EnemyIntent, StatusEffect } from './types';

export type ChanceRule = Pick<EffectDefinition, 'chance' | 'chanceBonusStatus' | 'chanceBonusTarget' | 'chanceBonusPerStack' | 'chancePerStack'>;
export interface IntentEffectPreview {
  targetName?: string;
  base: number[];
  damage?: number[];
  chance?: number;
  trace?: DamageTrace;
}

const percent = (n: number) => Number((100 * n).toFixed(4)) + '%';
function range(values: number[], lang: Language): string {
  return [...new Set(values.map(v => Number(v.toFixed(4))))].join(lang === 'ja' ? '～' : '–');
}

/** The roll belongs either to the whole action or to an individual effect, never both. */
function chanceText(rule: ChanceRule, current: number, lang: Language): string {
  const ja = lang === 'ja';
  const { chanceBonusStatus: id, chanceBonusPerStack: bonus, chanceBonusTarget: target } = rule;
  if (!id || !bonus) return percent(current);
  const name = local(STATUS_DESCRIPTIONS[id].name, lang);
  const who = target === 'statusOwner' ? (ja ? '状態の持ち主' : 'the bearer')
    : local(ENEMY_STATUS_TARGETS[target === 'actor' ? 'self' : target ?? 'player'], lang);
  const delta = (bonus > 0 ? '+' : '') + percent(bonus);
  const base = percent(rule.chance ?? 1);
  return ja ? `${percent(current)}（基本${base}、${who}の${name}1スタックにつき${delta}）`
    : `${percent(current)} (base ${base}, ${delta} per stack of ${name} on ${who})`;
}

function effectLine(e: EffectDefinition, p: IntentEffectPreview, lang: Language, offset: number, links: InlineTip[]): string {
  const ja = lang === 'ja';
  const who = p.targetName ?? local(ENEMY_STATUS_TARGETS[e.target], lang);
  const count = range(p.base, lang);
  const repeat = e.times > 1 ? ' × ' + e.times : '';
  const basis = e.percentOf && !e.randomAmount ? local(CARD_VALUE_BASES[e.percentOf], lang).replace(/^自身の/, 'プレイヤーの') : undefined;
  const formula = basis && (ja ? basis + 'の' + percent(e.amount) : percent(e.amount) + ' of ' + basis);
  if (e.kind === 'hpDamage' || e.kind === 'epDamage' || e.kind === 'hpHeal' || e.kind === 'epHeal') {
    const kind = valueKind(e.kind);
    const n = p.damage ? range(p.damage, lang) : count;
    const lead = !ja ? (kind === 'heal' ? 'Restore ' : '') : who + (kind === 'heal' ? 'のHPを' : 'に ');
    const value = kind === 'HP' ? n + (ja ? ' ダメージ' : ' damage')
      : kind === 'heal' ? n + (ja ? '回復' : ' HP')
      : (ja ? '快感値 ' : 'Pleasure ') + (e.kind === 'epHeal' ? '-' : '+') + n;
    const start = offset + lead.length;
    const details = p.trace && p.damage && kind !== 'heal'
      ? damageDetails(p.trace, lang, kind, p.base, p.damage) : valueExplanation(e.kind, lang);
    links.push({ kind, start, end: start + value.length, description: formula ? formula + '\n' + details : details });
    return lead + value + repeat + (ja ? '' : (kind === 'EP' ? ' for ' : ' to ') + who);
  }
  if (e.kind === 'status' && e.statusGroup) {
    const group = groupLevelName(e.statusGroup, lang);
    return ja ? who + 'の' + group + 'が' + count + '段階上がる' : 'Raise ' + who + '’s ' + group + ' by ' + count;
  }
  if (e.kind === 'status' && e.status) {
    const status = STATUS_DESCRIPTIONS[e.status];
    const name = local(status.name, lang);
    const turns = statusUsesTurns(status);
    const n = typeof status.durationTurns === 'number' ? status.durationTurns : status.singleStack ? '1' : e.stacks ?? count;
    const unit = turns ? (ja ? 'ターン' : Number(n) === 1 ? ' turn' : ' turns') : '';
    const suffix = turns ? (ja ? `（${n}${unit}）` : ` for ${n}${unit}`) : Number(n) === 1 ? '' : ' × ' + n;
    return ja ? `${who}に${name}${suffix}を付与` : `Apply ${name}${suffix} to ${who}`;
  }
  // Reuse the exhaustive effect dictionary, including card operations, ratio settings and removal.
  const amount = formula ? (ja ? `${count}（${formula}）` : `${count} (${formula})`) : count;
  const text = actionText({ ...e, chance: undefined, targetConditions: undefined, perStack: false,
    unlessPlayerOrgasm: false, onlyDuringPlayerTurn: false, tipAction: undefined }, TIP_CATALOG, lang,
    undefined, undefined, { target: who, amount });
  return local(text, lang).replace(/^[a-z]/, c => c.toUpperCase());
}

export function intentTipDescription(intent: EnemyIntent, lang: Language, success: number | undefined,
  preview: (effect: EffectDefinition) => IntentEffectPreview[]): { text: string; links: InlineTip[] } {
  const ja = lang === 'ja';
  const lines: string[] = [];
  const name = (id: StatusEffect) => local(STATUS_DESCRIPTIONS[id].name, lang);
  const cause = intent.causedByStatus ? name(intent.causedByStatus) :
    intent.causedByRelic && local(RELIC_DEFINITIONS[intent.causedByRelic].name, lang);
  if (cause) lines.push(ja ? cause + 'による行動' : 'Due to ' + cause);
  if (intent.chance !== undefined) lines.push((ja ? '行動成功率 ' : 'Action success rate ') + chanceText(intent, success ?? intent.chance, lang));
  if (intent.intentKey === 'forced:orgasmAftershocks' || intent.id === ENEMY_ORGASM_AFTERSHOCKS_INTENT.id) {
    const cancels = (Object.keys(STATUS_DESCRIPTIONS) as StatusEffect[])
      .filter(id => STATUS_DESCRIPTIONS[id].enemyIntentOverride?.cancelAftershocks).map(name).join(ja ? '・' : ' or ');
    const { effect, stacks } = ENEMY_AFTERSHOCKS_OVERLOAD;
    const unit = statusUsesTurns(STATUS_DESCRIPTIONS[effect]) ? (ja ? 'ターン' : stacks === 1 ? ' turn' : ' turns')
      : (ja ? 'スタック' : stacks === 1 ? ' stack' : ' stacks');
    lines.push(ja ? 'この敵は次の行動を休む。' : 'This enemy skips its next action.');
    if (cancels) lines.push(ja ? `${cancels}を付与すると余韻が解け、行動できるようになる。` : `Applying ${cancels} ends the aftershocks and lets this enemy act.`);
    lines.push(ja ? `余韻中にもう一度絶頂すると、余韻が解けて${name(effect)}が${stacks}${unit}付く。`
      : `Another orgasm ends the aftershocks and applies ${name(effect)} for ${stacks}${unit}.`);
  } else if (!intent.effects.length) lines.push(ja ? '何もしない。' : 'Does nothing.');
  const bullet = ja ? '・' : '• ';
  let body = lines.map(line => bullet + line).join('\n');
  const links: InlineTip[] = [];
  for (const effect of intent.effects) {
    const conditions = (effect.targetConditions ?? []).map(c => local(conditionPhrase(c, TIP_CATALOG, lang), lang));
    if (effect.onlyDuringPlayerTurn) conditions.push(ja ? 'プレイヤーターンのみ' : 'On the player’s turn only');
    for (const p of preview(effect)) {
      const chance = p.chance === undefined ? '' : chanceText(effect, p.chance, lang);
      const prefix = conditions.length ? conditions.join(ja ? '、' : ', ') + (ja ? '、' : ', ') : '';
      body += (body ? '\n' : '') + bullet + prefix;
      body += effectLine(effect, p, lang, body.length, links);
      if (chance) body += (ja ? '　確率 ' : ' · Chance ') + chance;
    }
  }
  return { text: formatNamedDescription(local(intent.label, lang), body, lang), links };
}
