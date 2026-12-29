import type { ValueEffect, ValueKind } from './effectValue';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { RELIC_DEFINITIONS } from '../data/relics';
import { CARD_SYSTEM_TERMS, TIP_PLAIN_PHRASES } from '../data/cardText';
import { CARD_DEFINITIONS } from '../data/cards';
import { partCodeSegments, cardTermDescription, statusTipDescription, type CardTerm } from './cardDescription';
import { localizeGameText } from './gameText';
import { formatNamedDescription, SETTINGS_STATE, type Language, type LocalizedText } from './localization';
import { relicTextReplacements } from './relicRules';
import type { EffectDefinition, EnemyDefinition, EnemyIntent, RelicDefinition, StatusEffect, StatusOwner, StatusTriggerDefinition } from './types';

const dictionaries = new Map<string, { names: Map<string, string>; pattern: RegExp }>();
export type TipSpan = { text: string; term?: string; heading?: boolean; secondary?: boolean; defeatMarkHeading?: boolean };
/** Ordered, non-overlapping ranges in the body. Equal numbers can have different explanations. */
export type InlineTip = { kind?: ValueKind; start: number; end: number; description: string };

export function relatedTipCards(id?: string, extraTriggers: readonly StatusTriggerDefinition[] = [], intent?: EnemyIntent): string[] {
  if (!id && !intent) return [];
  const definition = id ? STATUS_DESCRIPTIONS[id as StatusEffect] ?? RELIC_DEFINITIONS[id] : undefined;
  const cards = new Set<string>();
  const collect = (effects: readonly EffectDefinition[]) => {
    for (const effect of effects) {
      if (effect.cardId) cards.add(effect.cardId);
      if (effect.sequence) collect(effect.sequence);
      if (effect.choices) collect(effect.choices);
    }
  };
  for (const trigger of definition?.triggers ?? []) collect(trigger.effects);
  for (const trigger of extraTriggers) collect(trigger.effects);
  if (intent) collect(intent.effects);
  return [...cards];
}

export function tipSpans(body: string, excluded: ReadonlySet<string>, language = SETTINGS_STATE.language, relatedCards: readonly string[] = [], inline: readonly InlineTip[] = [], enemyLabels: readonly string[] = []): TipSpan[] {
  if (inline.length) {
    const spans: TipSpan[] = [];
    let start = 0;
    for (const [index, link] of inline.entries()) {
      spans.push(...tipSpans(body.slice(start, link.start), excluded, language, relatedCards, [], enemyLabels));
      spans.push({ text: body.slice(link.start, link.end), term: 'inline:' + index });
      start = link.end;
    }
    return spans.concat(tipSpans(body.slice(start), excluded, language, relatedCards, [], enemyLabels));
  }
  // Match the complete display label before the dictionary can split it (e.g. スライム + B).
  // Preserve each inline value's original link index even when a target name precedes it.
  const labels = enemyLabels.filter(name => name && body.includes(name)).sort((a, b) => b.length - a.length);
  if (labels.length) {
    const spans: TipSpan[] = [];
    let cursor = 0;
    while (cursor < body.length) {
      let next = body.length, label = '';
      for (const candidate of labels) {
        const pos = body.indexOf(candidate, cursor);
        if (pos >= 0 && pos < next) { next = pos; label = candidate; }
      }
      if (next > cursor) spans.push(...tipSpans(body.slice(cursor, next), excluded, language, relatedCards));
      if (label) spans.push({ text: label });
      cursor = next + label.length;
    }
    return spans;
  }
  const key = JSON.stringify([language, ...relatedCards]);
  let dictionary = dictionaries.get(key);
  if (!dictionary) {
    const names = new Map<string, string>();
    for (const definitions of [STATUS_DESCRIPTIONS, RELIC_DEFINITIONS, CARD_SYSTEM_TERMS]) {
      for (const [id, entry] of Object.entries(definitions)) names.set(localizeGameText(entry.name, language).toLowerCase(), id);
    }
    // Only a referenced card can take precedence over a homonymous status.
    for (const id of relatedCards) {
      const card = CARD_DEFINITIONS[id];
      if (card) names.set(localizeGameText(card.name, language).toLowerCase(), 'card:' + id);
    }
    const words = [...names.keys(), ...TIP_PLAIN_PHRASES.filter(Boolean)].sort((a, b) => b.length - a.length)
      .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    dictionary = { names, pattern: new RegExp(`(?<![a-z])(?:${words.join('|')})(?![a-z])`, 'gi') };
    dictionaries.set(key, dictionary);
  }
  const result: TipSpan[] = [];
  const plainParts = (text: string) => {
    for (const { text: chunk, term } of partCodeSegments(text, language)) {
      result.push(term && !excluded.has(term) ? { text: chunk, term } : { text: chunk });
    }
  };
  // Match only complete effect units in generated prose. A percentage, stack count,
  // energy recovery or the Pleasure floor is not a direct change to HP or EP.
  const plain = (text: string) => {
    const pattern = language === 'ja'
      ? /快感値[+-]\d+(?:\.\d+)?(?:[～〜]\d+)?|(?<![\d.×])\d+(?:[～〜]\d+)?ダメージ|(?<=HPを)\d+(?:[～〜]\d+)?回復/g
      : /Pleasure [+-]\d+(?:\.\d+)?(?:–\d+)?|(?<![\d.×])\d+(?:–\d+)? damage\b|(?<=restore )\d+(?:–\d+)? HP\b/gi;
    let cursor = 0;
    for (const hit of text.matchAll(pattern)) {
      plainParts(text.slice(cursor, hit.index));
      const value = hit[0];
      const effect: ValueEffect = /^(快感値|pleasure)/i.test(value) ? (value.includes('-') ? 'epHeal' : 'epDamage')
        : /回復$| HP$/i.test(value) ? 'hpHeal' : 'hpDamage';
      const term = 'value:' + effect;
      result.push({ text: value, term: excluded.has(term) ? undefined : term });
      cursor = hit.index! + value.length;
    }
    plainParts(text.slice(cursor));
  };
  let pos = 0;
  for (const match of body.matchAll(dictionary.pattern)) {
    const name = match[0].toLowerCase();
    const term = dictionary.names.get(name);
    if (!term || excluded.has(term)) continue;
    if (match.index! > pos) plain(body.slice(pos, match.index));
    result.push({ text: match[0], term });
    pos = match.index! + match[0].length;
  }
  plain(body.slice(pos));
  return result;
}

export type TipContext = {
  enemyLabels?: readonly string[];
  tutorialStatuses?: readonly string[];
  eventBattleId?: string; orgasms: number; carryBlock: boolean; owner?: StatusOwner;
  consumptionBonus?: (status: StatusEffect) => number; extraTriggers?: readonly StatusTriggerDefinition[];
  spreadStatus?: StatusEffect; intent?: EnemyIntent; intentTriggers?: EnemyDefinition['statusTriggers'];
};
/** An enemy's extra effect can link to a status that actually belongs to the player. */
export function childTipContext(id: string, context: TipContext): TipContext {
  if (STATUS_DESCRIPTIONS[id as StatusEffect]?.spreadRule) context = { ...context, spreadStatus: id as StatusEffect };
  if (context.intent) {
    const { intent, intentTriggers, ...child } = context;
    const application = intent.effects.find(e => e.kind === 'status' && e.status === id);
    const owner = application ? (application.target === 'player' ? 'player' : 'enemy') : STATUS_DESCRIPTIONS[id as StatusEffect]?.allowedOwners[0];
    return { ...child, owner, extraTriggers: owner === 'enemy' ? intentTriggers?.[id as StatusEffect] : undefined };
  }
  if (!context.extraTriggers?.length) return context;
  const application = context.extraTriggers.flatMap(trigger => trigger.effects).find(effect => effect.kind === 'status' && effect.status === id);
  return { ...context, extraTriggers: undefined, owner: application ? (application.target === 'player' ? 'player' : 'enemy') : context.owner };
}
export function relicTipDescription(relic: RelicDefinition, orgasms: number, language = SETTINGS_STATE.language,
  resolve: (text: LocalizedText) => string = text => localizeGameText(text, language, () => relicTextReplacements(relic, orgasms)),
): string {
  return formatNamedDescription(resolve(relic.name), resolve(relic.description), language, {
    flavor: relic.tipFlavor && resolve(relic.tipFlavor),
    values: relic.tipValue && resolve(relic.tipValue),
  });
}

export function relatedTip(id: string, context: TipContext): string {
  const language = SETTINGS_STATE.language;
  const relic = RELIC_DEFINITIONS[id];
  if (relic) return relicTipDescription(relic, context.orgasms, language);
  if (context.extraTriggers?.length && STATUS_DESCRIPTIONS[id as StatusEffect]) {
    return statusTipDescription(id as StatusEffect, language, text => localizeGameText(text, language, undefined, context.consumptionBonus),
      context.owner, undefined, context.extraTriggers, context.eventBattleId);
  }
  return cardTermDescription(id as CardTerm, context.carryBlock, language, context.owner, context.consumptionBonus, context.spreadStatus, context.eventBattleId);
}
