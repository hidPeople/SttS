import { valueColors, valueExplanation, type ValueEffect, type ValueKind } from './effectValue';
import { damageDetails, type DamageTrace } from './damageTrace';
import { triggerTipLines } from './triggerTips';
import { PLAYER_STATE_CONDITIONS } from '../data/playerStates';
import { TIP_STATUS_GROUPS } from '../data/ruleTipText';
import { STATUS_DESCRIPTIONS, TIP_CATALOG } from '../data/statuses';
import { CARD_DEFINITIONS } from '../data/cards';
import { bodyPartDefaultName } from '../data/bodyParts';
import { RELIC_DEFINITIONS } from '../data/relics';
import { ENEMY_STATUS_TARGETS, CARD_SYSTEM_TERMS, CARD_SYSTEM_TERM_COLOR, CARD_BLOCK_CARRY_DESCRIPTION, CARD_EFFECT_TEXT, CARD_TEXT_TARGETS, CARD_VALUE_BASES, CARD_TEXT_PHRASES, CARD_CONDITION_NAMES, CARD_CONDITION_OPERATORS, CARD_BOOLEAN_CONDITIONS } from '../data/cardText';
import { localizeGameText } from './gameText';
import { SETTINGS_STATE, formatNamedDescription, type Language, type LocalizedText } from './localization';
import type { EpDamagePart, CardDefinition, StatusEffect, EffectDefinition, CardTextSection, ConditionDefinition, StatusOwner, StatusTriggerDefinition } from './types';

type GlossaryTerm = StatusEffect | keyof typeof CARD_SYSTEM_TERMS;
export type CardTerm = GlossaryTerm | `value:${ValueEffect}` | `damage:${string}` | `baseEp:${string}` | `part:${EpDamagePart}`;
export type CardTextSegment = { text: string; term?: CardTerm; bold?: boolean; color?: string; valueKind?: ValueKind; noWrap?: boolean; };
export interface CardEffectPreview {
  amounts: number[];
  baseAmounts: number[];
  traces?: DamageTrace[];
  times?: number;
  targetCount?: number;
  chance?: number;
}
export interface CardTextContext {
  connectedCount?: number;
  preview?: (effect: EffectDefinition) => CardEffectPreview;
}
export function isCardSystemTerm(term: CardTerm): term is keyof typeof CARD_SYSTEM_TERMS { return Object.prototype.hasOwnProperty.call(CARD_SYSTEM_TERMS, term); }
export function statusTipHeading(status: StatusEffect, language: Language): string {
  const definition = STATUS_DESCRIPTIONS[status];
  const name = localizeGameText(definition.name, language);
  if (definition.exclusiveGroup !== 'arousal') return name;
  const level = definition.groupRank === 4 ? `${definition.groupRank}(MAX)` : definition.groupRank;
  return `${language === 'ja' ? '欲情' : 'Arousal'} Lv.${level} ｜ ${name}`;
}
export function statusTipDescription(status: StatusEffect, language: Language, resolve: (text: LocalizedText) => string, owner?: StatusOwner, values?: string, extraTriggers: readonly StatusTriggerDefinition[] = [], eventBattleId?: string): string {
  const definition = STATUS_DESCRIPTIONS[status];
  const flavor = definition.tipFlavorByBattle?.find(entry => entry.battleId === eventBattleId)?.text ?? definition.tipFlavor;
  const lines = [resolve((owner && definition.descriptionsByOwner?.[owner]) ?? definition.description)];
  for (const line of triggerTipLines(extraTriggers, TIP_CATALOG, language, status)) {
    lines.push((language === 'ja' ? '・' : '• ') + resolve(line.text));
  }
  return formatNamedDescription(statusTipHeading(status, language), lines.join('\n'), language,
    { flavor: flavor && resolve(flavor), values });
}
export function cardTermDescription(term: CardTerm, carryBlock = false, language: Language = SETTINGS_STATE.language, owner?: StatusOwner, consumptionBonus?: (status: StatusEffect) => number, spreadStatus?: StatusEffect, eventBattleId?: string): string {
  if (term.startsWith('value:')) return valueExplanation(term.slice(6) as ValueEffect, language);
  if (term.startsWith('damage:')) return term.slice(7);
  if (term.startsWith('baseEp:')) {
    const parts = term.slice(7).split(',').filter(Boolean) as EpDamagePart[];
    return damageDetails({ multiplier: 1, factors: [], parts }, language, 'EP', [], []);
  }
  if (term.startsWith('part:')) return localizeGameText(bodyPartDefaultName(term.slice(5) as EpDamagePart), language);
  if (!isCardSystemTerm(term)) return statusTipDescription(term as StatusEffect, language, text => localizeGameText(text, language, undefined, consumptionBonus), owner, undefined, undefined, eventBattleId);
  const definition = CARD_SYSTEM_TERMS[term];
  let description = term === 'block' && carryBlock ? CARD_BLOCK_CARRY_DESCRIPTION : definition.description;
  if (term === 'Aroused') {
    const ja = language === 'ja';
    const explain = (c: ConditionDefinition) => {
      if (c.kind === 'status' && c.operator === 'has') {
        const names = (c.statuses ?? (c.status ? [c.status] : [])).map(id => localizeGameText(STATUS_DESCRIPTIONS[id].name, language));
        return ja ? names.join('、') + (names.length > 1 ? 'のいずれか' : '') + 'が付与されている' : names.join(' or ');
      }
      if (c.kind === 'epPercent') {
        const op = localizeGameText(CARD_CONDITION_OPERATORS[c.operator], language);
        return ja ? `快感値が最大EPの${c.value}%${op}` : `EP ${op} ${c.value}% of max EP`;
      }
      if (c.kind === 'playerState' && c.playerState && c.operator === 'notHas') {
        const name = localizeGameText(PLAYER_STATE_CONDITIONS[c.playerState].name, language);
        return ja ? name + 'ではない' : 'not ' + name;
      }
      return conditionText(c, language).map(s => s.text).join('');
    };
    const stateConditions = PLAYER_STATE_CONDITIONS[term].anyOf.map(row =>
      (ja ? '・' : '• ') + row.map(explain).join(ja ? '、かつ' : ' and ')).join('\n');
    description = localizeGameText(description, language, { stateConditions });
  }
  const group = TIP_STATUS_GROUPS.find(group => group.term === term);
  if (group) {
    const bullet = language === 'ja' ? '・' : '• ';
    const groupStatuses = group.statuses.map(id => bullet + localizeGameText(STATUS_DESCRIPTIONS[id].name, language)).join('\n');
    description = localizeGameText(description, language, { groupStatuses });
  }
  const spread = term === 'mucosalContact' ? (spreadStatus && STATUS_DESCRIPTIONS[spreadStatus]?.spreadRule || STATUS_DESCRIPTIONS.Aphrodisiac.spreadRule) : undefined;
  if (spread && (!spread.appliedStatuses?.length || !spread.cardSelfEpDamageParts?.length)) {
    description = localizeGameText(description, language).split('\n\n').filter(section =>
      section.includes('{contactStatuses}') ? spread.appliedStatuses?.length : spread.cardSelfEpDamageParts?.length,
    ).join('\n\n').replace(/^(?:[①②]|[12]\.)\s*/, '');
  }
  const replacements = spread && {
    contactStatuses: (spread.appliedStatuses ?? []).map(id => localizeGameText(STATUS_DESCRIPTIONS[id].name, language)).join(language === 'ja' ? '・' : ', '),
    contactParts: (spread.cardSelfEpDamageParts ?? []).map(part => localizeGameText(bodyPartDefaultName(part), language)).join(language === 'ja' ? '、' : ' or '),
  };
  return formatNamedDescription(localizeGameText(definition.name, language), localizeGameText(description, language, replacements, consumptionBonus), language);
}
const formatNumber = (value: number) => String(Number(value.toFixed(4)));
const segments = (text: string, bold = false): CardTextSegment[] => text ? [{ text, ...(bold ? { bold } : {}) }] : [];
const sections: CardTextSection[] = ['conditions', 'description', 'effects', 'categories', 'vanish', 'temporary'];

let glossary: { aliases: Map<string, GlossaryTerm>; pattern: RegExp; } | undefined;
function cardGlossary() {
  if(glossary) return glossary;
  const aliases = new Map<string, GlossaryTerm>();
  for(const [id, definition] of Object.entries({ ...STATUS_DESCRIPTIONS, ...CARD_SYSTEM_TERMS })) {
    for(const alias of [id, localizeGameText(definition.name, 'en'), localizeGameText(definition.name, 'ja')]) if(alias) aliases.set(alias.toLowerCase(), id as GlossaryTerm);
  }
  const pattern = new RegExp(`(?<![a-z])(?:${[...aliases.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![a-z])`, 'gi');
  return glossary = { aliases, pattern };
}

/** Only isolated, uppercase part codes. Do not split a named status or the English article "A". */
export function partCodeSegments(text: string, language: Language): CardTextSegment[] {
  const result: CardTextSegment[] = [];
  let start = 0;
  for (const match of text.matchAll(/(?<![a-zA-Z])[ABCMV](?![a-zA-Z])/g)) {
    const i = match.index!;
    if (language === 'en' && match[0] === 'A' && !/[(/・（]\s*$/.test(text.slice(0, i)) && !/^\s*[)/・）]/.test(text.slice(i + 1))) continue;
    result.push(...segments(text.slice(start, i)), { text: match[0], term: ('part:' + match[0]) as CardTerm, color: CARD_SYSTEM_TERM_COLOR });
    start = i + 1;
  }
  return result.concat(segments(text.slice(start)));
}

/** One language-aware glossary used for authored and generated sentences in every card view. */
export function cardGlossarySegments(text: string, language: Language): CardTextSegment[] {
  const { aliases, pattern } = cardGlossary();
  const result: CardTextSegment[] = [];
  let cursor = 0;
  for(const match of text.matchAll(pattern)) {
    result.push(...partCodeSegments(text.slice(cursor, match.index), language));
    const term = aliases.get(match[0].toLowerCase())!;
    const definition = isCardSystemTerm(term) ? CARD_SYSTEM_TERMS[term] : STATUS_DESCRIPTIONS[term];
    result.push({ text: localizeGameText(definition.name, language), term, ...(isCardSystemTerm(term) ? { color: CARD_SYSTEM_TERM_COLOR } : {}) });
    cursor = match.index! + match[0].length;
  }
  result.push(...partCodeSegments(text.slice(cursor), language));
  return result;
}
function interpolate(template: string, values: Record<string, CardTextSegment[]>, language: Language): CardTextSegment[] {
  const out: CardTextSegment[] = [];
  let cursor = 0;
  for(const match of template.matchAll(/\{([^{}]+)\}/g)) {
    out.push(...cardGlossarySegments(template.slice(cursor, match.index), language));
    out.push(...(values[match[1]] ?? segments(match[0])));
    cursor = match.index! + match[0].length;
  }
  out.push(...cardGlossarySegments(template.slice(cursor), language));
  // Only extend a computed amount's hit area. Keep its numeric boldness and trace intact.
  return out.flatMap((part, i) => {
    if (part.term) return part;
    const before = out[i - 1], after = out[i + 1];
    const suffix = before?.term && (before.valueKind === 'HP' ? part.text.match(/^(ダメージ| damage\b)/)
      : before.valueKind === 'heal' ? part.text.match(/^(回復| HP\b)/) : null)?.[0] || '';
    const prefix = after?.term && after.valueKind === 'EP' && part.text.match(/(?:快感値|Pleasure )[+-]$/)?.[0] || '';
    if (!suffix && !prefix) return part;
    return [
      ...(suffix ? [{ text: suffix, term: before.term, color: before.color }] : []),
      ...segments(part.text.slice(suffix.length, part.text.length - prefix.length)),
      ...(prefix ? [{ text: prefix, term: after.term, color: after.color }] : []),
    ];
  });
}
function resolveReference(card: CardDefinition, token: string): { effect: EffectDefinition; field: string; } | undefined {
  const parts = token.split('.');
  if(parts.length !== 3) return;
  const [target, kind, field] = parts;
  const matches = card.effects.filter(effect => target === 'effect' ? effect.textId === kind : effect.target === target && effect.kind === kind);
  if(matches.length === 1 && ['amount', 'times', 'status', 'stacks', 'ratio', 'base', 'chance', 'text'].includes(field)) return { effect: matches[0], field };
}
/** Used by editor validation too: ambiguous references never bind to an arbitrary array index. */
export function cardTextIssues(card: CardDefinition): string[] {
  const issues: string[] = [];
  const names = card.effects.map(e => e.textId).filter(Boolean);
  if(new Set(names).size !== names.length) issues.push('textIdはカード内で一意にしてください。');
  if(names.some(name => name && !/^[^\s.{}]+$/.test(name))) issues.push('textIdに空白・ピリオド・波括弧は使えません。');
  for(const section of card.textOrder ?? []) if(section.startsWith('effect.') && card.effects.filter(e => e.textId === section.slice(7)).length !== 1) issues.push(`${section}のtextIdが存在しないか重複しています。`);
  for(const language of ['ja', 'en'] as const) {
    const text = card.description ? localizeGameText(card.description, language) : '';
    for(const [, token] of text.matchAll(/\{([^{}]+)\}/g)) {
      if(token.includes('.') && !resolveReference(card, token)) issues.push(`${language}: {${token}} の対象・効果・値が存在しないか、同種効果が複数あります。textIdで区別してください。`);
      if(token === 'amount') issues.push(`${language}: {amount}は対象が曖昧です。{selectedEnemy.hpDamage.amount}などを指定してください。`);
    }
  }
  return [...new Set(issues)];
}

function describeEffect(effect: EffectDefinition, language: Language, context: CardTextContext, card?: CardDefinition): { values: Record<string, CardTextSegment[]>; line: CardTextSegment[] } {
  const local = (text: LocalizedText) => localizeGameText(text, language);
  const term = (id: CardTerm) => cardGlossarySegments(id, language);
  const fill = (text: LocalizedText, values: Record<string, CardTextSegment[]>) => interpolate(local(text), values, language);
  const preview = context.preview?.(effect);
  const selfEpDamage = effect.kind === 'epDamage' && (effect.target === 'player' || effect.target === 'self');
  const range = (values: number[], base?: number[]) => {
    const min = Math.min(...values), max = Math.max(...values);
    const bold = Boolean(base && (Math.min(...base) !== min || Math.max(...base) !== max));
    return min === max ? segments(formatNumber(min), bold) : [...segments(formatNumber(min), bold), ...segments('～'), ...segments(formatNumber(max), bold)];
  };
  let amount = preview ? range(preview.amounts, preview.baseAmounts) : effect.randomAmount ? range([Math.ceil(effect.randomAmount.min), Math.ceil(effect.randomAmount.max)]) : segments(formatNumber(effect.amount));
  if (effect.kind === 'epHeal' || effect.kind === 'hpHeal') {
    const valueKind = effect.kind === 'hpHeal' ? 'heal' : 'EP';
    amount = amount.map(part => ({ ...part, valueKind, color: valueColors[valueKind].card, term: `value:${effect.kind as ValueEffect}` }));
  } else if (effect.kind === 'epDamage' || effect.kind === 'hpDamage' || (effect.kind === 'blockToHpDamage' && preview)) {
    const valueKind = effect.kind === 'epDamage' ? 'EP' : 'HP';
    for (const segment of amount) {
      if (segment.text === '～') continue;
      // A range may combine targets with different modifiers, including equal rounded values.
      const notes = new Set<string>();
      preview?.traces?.forEach((trace, i) => {
        if (formatNumber(preview.amounts[i]) === segment.text) notes.add(damageDetails(trace, language, effect.kind === 'epDamage' ? 'EP' : 'HP', [preview.baseAmounts[i]], [preview.amounts[i]]));
      });
      if (!notes.size && effect.kind === 'epDamage') {
        // Deck and gallery cards have no battle context. Only name parts that are already known.
        const fixed = selfEpDamage && !card?.connection && !effect.epDamagePartRules?.length
          && (!effect.epDamagePartMode || effect.epDamagePartMode === 'static');
        segment.term = `baseEp:${fixed ? effect.epDamageParts?.join(',') ?? '' : ''}`;
      } else {
        const message = [...notes].join('\n\n') || (language === 'ja' ? '補正なし' : 'No modifiers');
        segment.term = `damage:${message}`;
      }
      segment.valueKind = valueKind;
      segment.color = valueColors[valueKind].card;
    }
  }
  if (amount.length === 3 && amount[0].term && amount[1].text === '～') {
    amount[1] = { text: '～', color: amount[0].color, term: amount[0].term };
  }
  if(effect.randomAmount && !['epDamage', 'epHeal'].includes(effect.kind)) amount = fill(CARD_TEXT_PHRASES.random, { value: amount });
  else if(!preview && effect.percentOf) amount = fill(CARD_TEXT_PHRASES.percent, { value: segments(formatNumber(effect.amount * 100)), base: segments(local(CARD_VALUE_BASES[effect.percentOf])) });
  if (!preview && effect.percentOf === 'playerMaxEp' && effect.target === 'player' && language === 'ja'
    && ['epDamage', 'epReserveGain', 'epReserveHeal'].includes(effect.kind)) {
    amount = segments('最大EP' + formatNumber(effect.amount * 100) + '%分');
  }
  const ignoresTimes = ['status', 'drawCards', 'addCardToHand'].includes(effect.kind);
  const times = ignoresTimes ? 1 : preview?.times ?? effect.times;
  const status = effect.status ? term(effect.status) : effect.kind === 'removeStatus' && effect.statusGroup
    ? Object.entries(STATUS_DESCRIPTIONS).filter(([, value]) => value.exclusiveGroup === effect.statusGroup && value.groupRank !== 0).flatMap(([id], i) => [...segments(i ? '／' : ''), ...term(id as StatusEffect)]) : [];
  const stackAmounts = effect.stacks !== undefined ? [effect.stacks] : preview?.amounts ?? (effect.randomAmount ? [Math.ceil(effect.randomAmount.min), Math.ceil(effect.randomAmount.max)] : [effect.amount]);
  const stackValue = range(stackAmounts, effect.stacks !== undefined ? undefined : preview?.baseAmounts);
  if(effect.kind === 'status' && effect.stacks !== undefined) amount = segments(formatNumber(effect.stacks));
  const values: Record<string, CardTextSegment[]> = {
    hpCost: segments(String(effect.hpCost ?? 0)),
    statusCost: segments(String(effect.statusCost?.amount ?? 0)),
    costStatus: effect.statusCost ? term(effect.statusCost.status) : [],
    sequence: (effect.sequence ?? []).map(child => describeEffect(child, language, context, card).line)
      .filter(line => line.length > 0).flatMap((line, index) => [...segments(index ? '\n' : ''), ...line]),
    take: segments(String(effect.takeCount ?? 1)),
    growth: segments(String(effect.growthUses ?? 0)),
    choices: (effect.choices ?? []).flatMap((choice, i) => {
      const base = card && CARD_DEFINITIONS[card.id]?.effects.find(item => item.kind === 'chooseEffect' && item.textId === effect.textId)?.choices?.[i];
      return [...segments(i ? ' / ' : ''), ...describeEffect(choice, language, {
        preview: item => {
          const actual = item.kind === 'epDamage' || item.kind === 'hpDamage' ? context.preview?.(item) : undefined;
          const original = base?.amount ?? item.amount;
          return { ...actual, amounts: actual?.amounts ?? [item.amount], baseAmounts: actual?.baseAmounts.map(() => original) ?? [original] };
        },
      }, card).line];
    }),
    part: partCodeSegments(effect.connectionParts?.join('・') ?? '', language),
    connections: ['M', 'V', 'A'].every(part => effect.connectionParts?.includes(part as 'M' | 'V' | 'A'))
      ? segments(local(CARD_TEXT_PHRASES.allConnections))
      : (effect.connectionParts ?? []).flatMap(part => [`Insert${part}`, `Intruded${part}`] as StatusEffect[])
        .flatMap((id, i) => [...segments(i ? (language === 'ja' ? '・' : ' and ') : ''), ...term(id)]),
    amount, target: segments(local((card ? CARD_TEXT_TARGETS : ENEMY_STATUS_TARGETS)[effect.target])), status,
    each: (preview?.targetCount ?? 1) > 1 ? segments(local(CARD_TEXT_PHRASES.eachTarget)) : [],
    stacks: stackValue,
    stackSuffix: Math.max(...stackAmounts) !== 1 || Math.min(...stackAmounts) !== 1 ? [...segments('×'), ...(effect.randomAmount && effect.stacks === undefined ? fill(CARD_TEXT_PHRASES.random, { value: stackValue }) : stackValue)] : [],
    times: segments(String(times), times !== (ignoresTimes ? 1 : effect.times)),
    repeat: times > 1 ? fill(CARD_TEXT_PHRASES.repeat, { value: segments(String(times), times !== effect.times) }) : [],
    ratio: segments(formatNumber(effect.amount * 100)),
    base: segments(local(CARD_VALUE_BASES[effect.ratioBase ?? effect.percentOf ?? 'playerMaxEp'])),
    chance: segments(formatNumber((preview?.chance ?? effect.chance ?? 1) * 100), preview?.chance !== undefined && preview.chance !== (effect.chance ?? 1)),
    card: segments(effect.cardId ? local(CARD_DEFINITIONS[effect.cardId]?.name ?? effect.cardId) : ''), block: term('block'),
  };
  let template = effect.kind === 'blockToHpDamage' && preview ? CARD_TEXT_PHRASES.blockToHpDamageAmount : CARD_EFFECT_TEXT[effect.kind];
  if (effect.kind === 'epHold' && effect.targetConditions?.some(c => c.valueKey === 'playerWillOrgasm' && c.value === true)) template = CARD_TEXT_PHRASES.holdIfPeak;
  if (effect.kind === 'clearConnections' && effect.target === 'allEnemies') template = CARD_TEXT_PHRASES.clearEnemyConnections;
  if (effect.kind === 'blockToHpDamage') values.spent = amount.map(({ text, bold }) => ({ text, bold }));
  if (effect.kind === 'epDamage' && effect.percentOf && !preview) template = CARD_TEXT_PHRASES.pleasurePercent;
  if (effect.kind === 'epDamage' && effect.target === 'selectedEnemy' && card?.connection?.fallbackPart && (preview?.targetCount ?? 1) > 1) {
    values.target = fill(CARD_TEXT_PHRASES.connectedTarget, {});
    values.each = [];
  }
  if(effect.kind === 'energyGain' && !effect.randomAmount) {
    template = effect.amount < 0 ? CARD_TEXT_PHRASES.energyLoss : CARD_TEXT_PHRASES.energyGain;
    if(effect.amount < 0) values.amount = preview ? range(preview.amounts.map(Math.abs), preview.baseAmounts.map(Math.abs)) : segments(formatNumber(Math.abs(effect.amount)));
  }
  if(effect.kind === 'status' && effect.status) {
    const definition = STATUS_DESCRIPTIONS[effect.status];
    if (definition?.sharesReceivedEp && effect.target !== 'player' && effect.target !== 'self') {
      values.target = fill(CARD_TEXT_PHRASES.sharedStatusTarget, { target: values.target });
    }
  } else if (effect.kind === 'status' && effect.statusGroup) {
    template = CARD_TEXT_PHRASES.arousalGain;
    values.arousalLevel = effect.statusGroup === 'arousal' ? term('arousalLevel') : segments(effect.statusGroup);
    values.levels = amount;
  }
  const line = fill(template, values);
  if (effect.randomAmount && ['epDamage', 'epHeal'].includes(effect.kind)) line.unshift(...fill(CARD_TEXT_PHRASES.random, { value: [] }));
  if(effect.unlessPlayerOrgasm) line.unshift(...fill(CARD_TEXT_PHRASES.noPlayerOrgasm, {}));
  if(effect.onlyDuringPlayerTurn) line.unshift(...fill(CARD_TEXT_PHRASES.turnOnly, {}));
  if(effect.chance !== undefined && !['drawCards', 'addCardToHand'].includes(effect.kind)) line.unshift(...fill(CARD_TEXT_PHRASES.chance, { value: values.chance }));
  if (selfEpDamage && preview && preview.amounts.length > 0 && preview.amounts.every(value => value === 0)) {
    line.length = 0;
  } else if (selfEpDamage && !preview && !effect.percentOf && !effect.randomAmount && effect.amount > 0 && effect.amount < 1) {
    line.push(...segments(local(CARD_TEXT_PHRASES.fractionalSelfEpDamage)));
  }
  return { values: { ...values, text: line }, line };
}

export function cardDescriptionLines(card: CardDefinition, language: Language = SETTINGS_STATE.language, context: CardTextContext = {}): CardTextSegment[][] {
  const local = (text: LocalizedText) => localizeGameText(text, language);
  const term = (id: CardTerm) => cardGlossarySegments(id, language);
  const fill = (text: LocalizedText, values: Record<string, CardTextSegment[]>) => interpolate(local(text), values, language);
  const effectData = new Map(card.effects.map(effect => [effect, describeEffect(effect, language, context, card)]));
  const used = new Map<EffectDefinition, Set<string>>();
  const customValues: Record<string, CardTextSegment[]> = {};
  const custom = card.description ? local(card.description) : '';
  for(const [, token] of custom.matchAll(/\{([^{}]+)\}/g)) {
    // Enemy labels (including A/B/C suffixes) are display text, not glossary or part codes.
    if (token === 'relatedEnemyName' || token === 'relatedIntrusionPart') {
      const name = card[token] ?? card.relatedEnemyName;
      const fallback = token === 'relatedEnemyName' ? (language === 'ja' ? '敵' : 'the enemy') : (language === 'ja' ? '対象' : 'the target');
      customValues[token] = segments(name ? local(name) : fallback);
      continue;
    }
    const ref = resolveReference(card, token);
    if(ref) {
      if(!used.has(ref.effect)) used.set(ref.effect, new Set());
      used.get(ref.effect)!.add(ref.field);
      customValues[token] = effectData.get(ref.effect)!.values[ref.field];
    }
  }
  // Preserve chance/repeat/turn constraints when custom prose replaces an effect's automatic sentence.
  const supplements: CardTextSegment[][] = [];
  for(const [effect, fields] of used) {
    if(fields.has('text')) continue;
    const { values, line } = effectData.get(effect)!;
    if (!line.length) continue;
    const notes: CardTextSegment[][] = [];
    if(effect.chance !== undefined && !fields.has('chance') && !['drawCards', 'addCardToHand'].includes(effect.kind)) notes.push(fill(CARD_TEXT_PHRASES.probability, { value: values.chance }));
    if(values.repeat.length && !fields.has('times')) notes.push(fill(CARD_TEXT_PHRASES.repetitions, { value: values.times }));
    if(effect.onlyDuringPlayerTurn) notes.push(fill(CARD_TEXT_PHRASES.turnOnly, {}));
    if(notes.length) supplements.push(fill(CARD_TEXT_PHRASES.supplement, { target: values.target, value: notes.flatMap((note, i) => [...segments(i ? ' / ' : ''), ...note]) }));
  }
  const conditionLines = card.conditions.map(condition => {
    if(condition.kind === 'cardsPlayedThisTurn' && condition.operator === 'eq' && condition.value === 0) return fill(CARD_TEXT_PHRASES.turnStart, {});
    if (condition.kind === 'playerState' && condition.operator === 'has' && condition.playerState === 'Aroused') {
      return fill(CARD_TEXT_PHRASES.groupedConnectionRequired, { parts: term(condition.playerState) });
    }
    return fill(CARD_TEXT_PHRASES.condition, { value: conditionText(condition, language) });
  });
  const groups: Record<CardTextSection, CardTextSegment[][]> = {
    description: custom ? [interpolate(custom, customValues, language), ...supplements] : [], conditions: conditionLines,
    effects: card.effects.filter(e => !used.has(e)).map(e => effectData.get(e)!.line),
    // Card behavior labels always form one footer, regardless of input/textOrder order.
    categories: [], vanish: [], temporary: [],
  };
  const order = [...new Set([...(card.textOrder ?? sections), ...sections])];
  const individuallyPlaced = new Set(order.filter(section => section.startsWith('effect.')).map(section => section.slice(7)));
  groups.effects = card.effects.filter(e => !used.has(e) && !individuallyPlaced.has(e.textId ?? '')).map(e => effectData.get(e)!.line);
  const body = order.flatMap(section => {
    if(!section.startsWith('effect.')) return groups[section as CardTextSection];
    const effect = card.effects.find(e => e.textId === section.slice(7));
    return effect && !used.has(effect) ? [effectData.get(effect)!.line] : [];
  });
  if (card.recallFromDiscard) body.push(fill(CARD_TEXT_PHRASES.recallFromDiscard, {}));
  const connectionRequirement = (terms: CardTerm[]) => fill(CARD_TEXT_PHRASES.groupedConnectionRequired, {
    parts: terms.flatMap((id, i) => {
      const separator = language === 'ja' ? '、' : i === terms.length - 1 ? ' or ' : ', ';
      return [...segments(i ? separator : ''), ...term(id)];
    }),
  });
  const groupForParts = (parts: readonly string[], prefix: 'Insert' | 'Intruded') => {
    const ids = parts.map(part => (prefix + part) as StatusEffect);
    return TIP_STATUS_GROUPS.find(g => g.statuses.length === ids.length && g.statuses.every(id => ids.includes(id)))?.term;
  };
  if (card.connection && !card.connection.fallbackPart) {
    const group = groupForParts(card.connection.parts, 'Insert');
    body.unshift(group ? connectionRequirement([group]) : fill(CARD_TEXT_PHRASES.connectionRequired, {
      parts: card.connection.parts.flatMap((part, i) => [...segments(i ? (language === 'ja' ? '・' : ' / ') : ''), ...term(`Insert${part}` as StatusEffect)]),
    }));
  }
  for (const c of card.availability?.conditions ?? []) {
    if (c.operator !== 'has') continue;
    if (c.kind === 'playerState' && c.playerState === 'BoundOrConnected') {
      body.unshift(connectionRequirement(['insertion', 'intrusion', 'Bound']));
    } else if (c.kind === 'bodyPartStatus' && c.target === 'selectedEnemy' && c.parts?.length) {
      const parts = c.parts;
      const groups = (c.bodyPartStatusKinds ?? ['insert', 'intruded']).map(kind =>
        groupForParts(parts, kind === 'insert' ? 'Insert' : 'Intruded'));
      if (groups.length && groups.every(g => g !== undefined)) body.unshift(connectionRequirement(groups));
    }
  }
  if (card.connection?.fallbackPart && (!context.preview || context.connectedCount === 0)) {
    body.push(fill(CARD_TEXT_PHRASES.connectionFallback, {}));
  }
  const footerTerms: CardTerm[] = [];
  if (card.categories.includes('noMotion')) footerTerms.push('noMotion');
  if (card.vanish) footerTerms.push('vanish');
  if (card.temporary) footerTerms.push('temporary');
  const footer = footerTerms.flatMap((id, index) => [...segments(index ? local(CARD_TEXT_PHRASES.keywordSeparator) : ''), ...term(id)])
    .map(segment => ({ ...segment, noWrap: true }));
  const visibleBody = body.filter(line => line.length > 0);
  // Only the hand has a battle preview. Strip value links after formatting so
  // the full colored phrases (including nested choices and ranges) stay intact.
  if (!context.preview) {
    for (const line of visibleBody) for (const part of line) {
      if (part.term && /^(?:damage|baseEp|value):/.test(part.term)) delete part.term;
    }
  }
  return footer.length ? [...visibleBody, footer] : visibleBody;
}
function conditionText(condition: ConditionDefinition, language: Language, targets = CARD_TEXT_TARGETS): CardTextSegment[] {
  const local = (v: LocalizedText) => localizeGameText(v, language);
  const target = condition.target ? String(condition.target) : 'player';
  const name = target in targets ? local(targets[target as keyof typeof targets]) : target;
  if (language === 'ja' && condition.kind === 'block' && condition.operator === 'gte' && condition.value === 1) {
    return cardGlossarySegments(`${name}${local(CARD_CONDITION_NAMES.block)}${local(CARD_CONDITION_OPERATORS.has)}`, language);
  }
  const boolean = CARD_BOOLEAN_CONDITIONS[condition.kind];
  if (boolean && typeof condition.value === 'boolean' && ['eq', 'notEq'].includes(condition.operator)) {
    const positive = condition.operator === 'eq' ? condition.value : !condition.value;
    return cardGlossarySegments(`${name}：${local(positive ? boolean.yes : boolean.no)}`, language);
  }
  const states = condition.statuses ?? (condition.status ? [condition.status] : []);
  const relics = condition.relicIds ?? (condition.relicId ? [condition.relicId] : []);
  const details = states.map(s => local(STATUS_DESCRIPTIONS[s].name)).concat(relics.map(id => local(RELIC_DEFINITIONS[id]?.name ?? id)), condition.enemyTraits ?? (condition.enemyTrait ? [condition.enemyTrait] : []), condition.parts ?? [], condition.bodyPartStatusKinds ?? [], condition.valueKey ? [condition.valueKey] : []);
  const isPercent = ['hpPercent', 'epPercent'].includes(condition.kind);
  const value = typeof condition.value === 'number' && isPercent ? `${condition.value}%` : condition.value === undefined ? '' : String(condition.value);
  const operator = local(CARD_CONDITION_OPERATORS[condition.operator]);
  if (language === 'ja' && condition.kind === 'status') {
    if (condition.operator === 'has') return cardGlossarySegments(`${name}：${details.join('／')}`, language);
    if (condition.operator === 'notHas') return cardGlossarySegments(`${name}：${details.join('／')}なし`, language);
  }
  const comparison = language === 'ja' && typeof condition.value === 'number' && ['gt', 'gte', 'lt', 'lte'].includes(condition.operator)
    ? [value, operator] : [operator, value];
  const kindName = language === 'ja' && condition.kind === 'status' ? '' : local(CARD_CONDITION_NAMES[condition.kind]);
  const parts = [kindName, details.join('／'), ...comparison].filter(Boolean);
  return cardGlossarySegments(`${name}：${parts.join(' ')}`, language);
}
/** Compatibility entry point for base-value galleries and rewards; all routes use the same generator. */
export function cardDescriptionSegments(card: CardDefinition, language: Language = SETTINGS_STATE.language): CardTextSegment[] {
  return cardDescriptionLines(card, language).flatMap((line, index) => [...segments(index ? '\n' : ''), ...line]);
}
