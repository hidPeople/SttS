import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { CARD_DEFINITIONS } from '../data/cards';
import { bodyPartDefaultName } from '../data/bodyParts';
import { RELIC_DEFINITIONS } from '../data/relics';
import { ENEMY_STATUS_TIMINGS, ENEMY_STATUS_TARGETS, CARD_SYSTEM_TERMS, CARD_SYSTEM_TERM_COLOR, CARD_BLOCK_CARRY_DESCRIPTION, CARD_EFFECT_TEXT, CARD_TEXT_TARGETS, CARD_VALUE_BASES, CARD_TEXT_PHRASES, CARD_CONDITION_NAMES, CARD_CONDITION_OPERATORS, CARD_BOOLEAN_CONDITIONS } from '../data/cardText';
import { localizeGameText } from './gameText';
import { SETTINGS_STATE, formatNamedDescription, type Language, type LocalizedText } from './localization';
import type { CardDefinition, StatusEffect, EffectDefinition, CardTextSection, ConditionDefinition, StatusOwner, StatusTriggerDefinition } from './types';

export type CardTerm = StatusEffect | keyof typeof CARD_SYSTEM_TERMS;
export type CardTextSegment = { text: string; term?: CardTerm; bold?: boolean; color?: string; noWrap?: boolean; };
export interface CardEffectPreview {
  amounts: number[];
  baseAmounts: number[];
  times?: number;
  targetCount?: number;
  chance?: number;
  fromStatus?: StatusEffect;
  status?: StatusEffect;
  statusBlocked?: boolean;
}
export interface CardTextContext {
  preview?: (effect: EffectDefinition) => CardEffectPreview;
}
export function isCardSystemTerm(term: CardTerm): term is keyof typeof CARD_SYSTEM_TERMS { return Object.prototype.hasOwnProperty.call(CARD_SYSTEM_TERMS, term); }
export function statusTipHeading(status: StatusEffect, language: Language): string {
  const definition = STATUS_DESCRIPTIONS[status];
  const name = localizeGameText(definition.name, language);
  if (definition.exclusiveGroup !== 'arousal') return name;
  const level = definition.groupRank === 4 ? 'MAX' : definition.groupRank;
  return `${language === 'ja' ? '欲情' : 'Arousal'} Lv.${level} ｜ ${name}`;
}
export function statusTipDescription(status: StatusEffect, language: Language, resolve: (text: LocalizedText) => string, owner?: StatusOwner, values?: string, extraTriggers: readonly StatusTriggerDefinition[] = []): string {
  const definition = STATUS_DESCRIPTIONS[status];
  const lines = [resolve((owner && definition.descriptionsByOwner?.[owner]) ?? definition.description)];
  for (const trigger of extraTriggers) {
    const timing = resolve(ENEMY_STATUS_TIMINGS[trigger.timing]);
    const clauses = (trigger.conditions ?? []).map(condition => conditionText(condition, language, ENEMY_STATUS_TARGETS).map(segment => segment.text).join(''));
    if (trigger.chance !== undefined) clauses.push(language === 'ja' ? `${formatNumber(trigger.chance * 100)}%の確率で` : `with a ${formatNumber(trigger.chance * 100)}% chance`);
    for (const effect of trigger.effects) {
      const parts = describeEffect(effect, language, {}).line;
      const action = parts.map(segment => segment.text).join('');
      const prefix = [timing, ...clauses].join(language === 'ja' ? '、' : ', ');
      lines.push(language === 'ja' ? `・${prefix}、${action}` : `• ${prefix}, ${action.charAt(0).toLowerCase()}${action.slice(1)}`);
    }
  }
  return formatNamedDescription(statusTipHeading(status, language), lines.join('\n'), language,
    { flavor: definition.tipFlavor && resolve(definition.tipFlavor), values });
}
export function cardTermDescription(term: CardTerm, carryBlock = false, language: Language = SETTINGS_STATE.language, owner?: StatusOwner, aftershocksBonus?: () => number, spreadStatus?: StatusEffect): string {
  if (!isCardSystemTerm(term)) return statusTipDescription(term, language, text => localizeGameText(text, language, undefined, aftershocksBonus), owner);
  const definition = CARD_SYSTEM_TERMS[term];
  let description = term === 'block' && carryBlock ? CARD_BLOCK_CARRY_DESCRIPTION : definition.description;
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
  return formatNamedDescription(localizeGameText(definition.name, language), localizeGameText(description, language, replacements, aftershocksBonus), language);
}
const formatNumber = (value: number) => String(Number(value.toFixed(4)));
const segments = (text: string, bold = false): CardTextSegment[] => text ? [{ text, ...(bold ? { bold } : {}) }] : [];
const sections: CardTextSection[] = ['conditions', 'description', 'effects', 'categories', 'vanish', 'temporary'];

let glossary: { aliases: Map<string, CardTerm>; pattern: RegExp; } | undefined;
function cardGlossary() {
  if(glossary) return glossary;
  const aliases = new Map<string, CardTerm>();
  for(const [id, definition] of Object.entries({ ...STATUS_DESCRIPTIONS, ...CARD_SYSTEM_TERMS })) {
    for(const alias of [id, localizeGameText(definition.name, 'en'), localizeGameText(definition.name, 'ja')]) if(alias) aliases.set(alias.toLowerCase(), id as CardTerm);
  }
  const pattern = new RegExp(`(?<![a-z])(?:${[...aliases.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![a-z])`, 'gi');
  return glossary = { aliases, pattern };
}

/** One language-aware glossary used for authored and generated sentences in every card view. */
export function cardGlossarySegments(text: string, language: Language): CardTextSegment[] {
  const { aliases, pattern } = cardGlossary();
  const result: CardTextSegment[] = [];
  let cursor = 0;
  for(const match of text.matchAll(pattern)) {
    result.push(...segments(text.slice(cursor, match.index)));
    const term = aliases.get(match[0].toLowerCase())!;
    const definition = isCardSystemTerm(term) ? CARD_SYSTEM_TERMS[term] : STATUS_DESCRIPTIONS[term];
    result.push({ text: localizeGameText(definition.name, language), term, ...(isCardSystemTerm(term) ? { color: CARD_SYSTEM_TERM_COLOR } : {}) });
    cursor = match.index! + match[0].length;
  }
  result.push(...segments(text.slice(cursor)));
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
  return out;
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
  const range = (values: number[], base?: number[]) => {
    const min = Math.min(...values), max = Math.max(...values);
    const bold = Boolean(base && (Math.min(...base) !== min || Math.max(...base) !== max));
    return min === max ? segments(formatNumber(min), bold) : [...segments(formatNumber(min), bold), ...segments('～'), ...segments(formatNumber(max), bold)];
  };
  let amount = preview ? range(preview.amounts, preview.baseAmounts) : effect.randomAmount ? range([Math.ceil(effect.randomAmount.min), Math.ceil(effect.randomAmount.max)]) : segments(formatNumber(effect.amount));
  if(effect.randomAmount) amount = fill(CARD_TEXT_PHRASES.random, { value: amount });
  else if(!preview && effect.percentOf) amount = fill(CARD_TEXT_PHRASES.percent, { value: segments(formatNumber(effect.amount * 100)), base: segments(local(CARD_VALUE_BASES[effect.percentOf])) });
  const ignoresTimes = ['status', 'drawCards', 'addCardToHand'].includes(effect.kind);
  const times = ignoresTimes ? 1 : preview?.times ?? effect.times;
  const effectiveStatus = preview?.status ?? effect.status;
  const status = effectiveStatus ? term(effectiveStatus) : effect.statusGroup
    ? Object.entries(STATUS_DESCRIPTIONS).filter(([, value]) => value.exclusiveGroup === effect.statusGroup).flatMap(([id], i) => [...segments(i ? '／' : ''), ...term(id as StatusEffect)]) : [];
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
        preview: item => ({ amounts: [item.amount], baseAmounts: [base?.amount ?? item.amount] }),
      }, card).line];
    }),
    part: segments(effect.connectionParts?.join('・') ?? ''),
    connections: ['M', 'V', 'A'].every(part => effect.connectionParts?.includes(part as 'M' | 'V' | 'A'))
      ? segments(local(CARD_TEXT_PHRASES.allConnections))
      : (effect.connectionParts ?? []).flatMap(part => [`Insert${part}`, `Intruded${part}`] as StatusEffect[])
        .flatMap((id, i) => [...segments(i ? '・' : ''), ...term(id)]),
    amount, target: segments(local((card ? CARD_TEXT_TARGETS : ENEMY_STATUS_TARGETS)[effect.target])), status,
    each: (preview?.targetCount ?? 1) > 1 ? segments(local(CARD_TEXT_PHRASES.eachTarget)) : [],
    from: preview?.fromStatus ? term(preview.fromStatus) : [],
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
  if(effect.kind === 'energyGain' && !effect.randomAmount) {
    template = effect.amount < 0 ? CARD_TEXT_PHRASES.energyLoss : CARD_TEXT_PHRASES.energyGain;
    if(effect.amount < 0) values.amount = preview ? range(preview.amounts.map(Math.abs), preview.baseAmounts.map(Math.abs)) : segments(formatNumber(Math.abs(effect.amount)));
  }
  if(effect.kind === 'status' && effect.status) {
    const definition = STATUS_DESCRIPTIONS[effect.status];
    if (definition?.sharesReceivedEp && effect.target !== 'player' && effect.target !== 'self') {
      values.target = fill(CARD_TEXT_PHRASES.sharedStatusTarget, { target: values.target });
    }
    const raisesArousal = definition?.exclusiveGroup === 'arousal';
    if(raisesArousal) values.arousalLevel = term('arousalLevel');
    if(preview?.statusBlocked) template = raisesArousal ? CARD_TEXT_PHRASES.arousalBlocked : CARD_TEXT_PHRASES.blocked;
    else if(raisesArousal && !preview?.status) {
      template = CARD_TEXT_PHRASES.arousalGain;
      values.levels = segments(String(definition.groupRank ?? 1));
    } else if(preview?.fromStatus && preview.status) {
      if(preview.fromStatus !== preview.status) template = CARD_TEXT_PHRASES.upgrade;
      else template = raisesArousal ? CARD_TEXT_PHRASES.arousalAtMax : CARD_TEXT_PHRASES.unchanged;
    }
  }
  const line = fill(template, values);
  if(effect.unlessPlayerOrgasm) line.unshift(...fill(CARD_TEXT_PHRASES.noPlayerOrgasm, {}));
  if(effect.onlyDuringPlayerTurn) line.unshift(...fill(CARD_TEXT_PHRASES.turnOnly, {}));
  if(effect.chance !== undefined && !['drawCards', 'addCardToHand'].includes(effect.kind)) line.unshift(...fill(CARD_TEXT_PHRASES.chance, { value: values.chance }));
  const selfEpDamage = effect.kind === 'epDamage' && (effect.target === 'player' || effect.target === 'self');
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
  const custom = card.description ? localizeGameText(card.description, language, {
    relatedEnemyName: card.relatedEnemyName ? local(card.relatedEnemyName) : language === 'ja' ? '敵' : 'the enemy',
    relatedIntrusionPart: card.relatedIntrusionPart ? local(card.relatedIntrusionPart) : card.relatedEnemyName ? local(card.relatedEnemyName) : language === 'ja' ? '対象' : 'the target',
  }) : '';
  for(const [, token] of custom.matchAll(/\{([^{}]+)\}/g)) {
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
  if (card.connection && !card.connection.fallbackPart) body.unshift(fill(CARD_TEXT_PHRASES.connectionRequired, {
    parts: card.connection.parts.flatMap((part, index) => [...segments(index ? (language === 'ja' ? '・' : ' / ') : ''), ...term(`Insert${part}` as StatusEffect)]),
  }));
  const footerTerms: CardTerm[] = [];
  if (card.categories.includes('noMotion')) footerTerms.push('noMotion');
  if (card.vanish) footerTerms.push('vanish');
  if (card.temporary) footerTerms.push('temporary');
  const footer = footerTerms.flatMap((id, index) => [...segments(index ? local(CARD_TEXT_PHRASES.keywordSeparator) : ''), ...term(id)])
    .map(segment => ({ ...segment, noWrap: true }));
  const visibleBody = body.filter(line => line.length > 0);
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
