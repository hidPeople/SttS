import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { RELIC_DEFINITIONS } from '../data/relics';
import { CARD_SYSTEM_TERMS } from '../data/cardText';
import { CARD_DEFINITIONS } from '../data/cards';
import { cardTermDescription, type CardTerm } from './cardDescription';
import { localizeGameText } from './gameText';
import { formatNamedDescription, SETTINGS_STATE, type Language, type LocalizedText } from './localization';
import { relicTextReplacements } from './relicRules';
import type { RelicDefinition, StatusEffect, StatusOwner } from './types';

const dictionaries = new Map<Language, { names: Map<string, string>; cardNames: Map<string, string>; pattern: RegExp }>();
export type TipSpan = { text: string; term?: string; heading?: boolean; secondary?: boolean };

export function statusTipCards(id: string): string[] {
  const triggers = STATUS_DESCRIPTIONS[id as StatusEffect]?.triggers ?? [];
  return triggers.flatMap(trigger => trigger.effects.flatMap(effect =>
    effect.kind === 'addCardToHand' && effect.cardId ? [effect.cardId] : []));
}

export function tipSpans(body: string, excluded: ReadonlySet<string>, language = SETTINGS_STATE.language, preferredCards: readonly string[] = []): TipSpan[] {
  let dictionary = dictionaries.get(language);
  if (!dictionary) {
    const cardNames = new Map<string, string>();
    for (const card of Object.values(CARD_DEFINITIONS)) {
      const name = localizeGameText(card.name, language).toLowerCase();
      if (!cardNames.has(name)) cardNames.set(name, 'card:' + card.id);
    }
    const names = new Map(cardNames);
    for (const definitions of [STATUS_DESCRIPTIONS, RELIC_DEFINITIONS, CARD_SYSTEM_TERMS]) {
      for (const [id, entry] of Object.entries(definitions)) names.set(localizeGameText(entry.name, language).toLowerCase(), id);
    }
    const words = [...names.keys()].sort((a, b) => b.length - a.length)
      .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    dictionary = { names, cardNames, pattern: new RegExp(`(?<![a-z])(?:${words.join('|')})(?![a-z])`, 'gi') };
    dictionaries.set(language, dictionary);
  }
  const result: TipSpan[] = [];
  // A status that grants a card identifies the exact card even when names coincide.
  const preferred = new Map<string, string>();
  for (const id of preferredCards) {
    const card = CARD_DEFINITIONS[id];
    if (card) preferred.set(localizeGameText(card.name, language).toLowerCase(), 'card:' + id);
  }
  let pos = 0;
  for (const match of body.matchAll(dictionary.pattern)) {
    const name = match[0].toLowerCase();
    let term = preferred.get(name) ?? dictionary.names.get(name)!;
    const card = dictionary.cardNames.get(name);
    if (card && !term.startsWith('card:')) {
      const after = body.slice(match.index! + match[0].length);
      const before = body.slice(0, match.index!);
      if (/^(?:[」』”"]?カード|["”]?\s+cards?\b)/i.test(after) || /(?:カード[「『]|\bcard\s+["“])$/i.test(before)) term = card;
    }
    if (excluded.has(term)) continue;
    if (match.index! > pos) result.push({ text: body.slice(pos, match.index) });
    result.push({ text: match[0], term });
    pos = match.index! + match[0].length;
  }
  result.push({ text: body.slice(pos) });
  return result;
}

export type TipContext = { orgasms: number; carryBlock: boolean; owner?: StatusOwner; aftershocksBonus?: () => number };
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
  return cardTermDescription(id as CardTerm, context.carryBlock, language, context.owner, context.aftershocksBonus);
}
