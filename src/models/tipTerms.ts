import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { RELIC_DEFINITIONS } from '../data/relics';
import { CARD_SYSTEM_TERMS } from '../data/cardText';
import { cardTermDescription, type CardTerm } from './cardDescription';
import { localizeGameText } from './gameText';
import { formatNamedDescription, SETTINGS_STATE, type Language, type LocalizedText } from './localization';
import { relicTextReplacements } from './relicRules';
import type { RelicDefinition, StatusOwner } from './types';

const dictionaries = new Map<Language, { names: Map<string, string>; pattern: RegExp }>();
export type TipSpan = { text: string; term?: string; heading?: boolean; secondary?: boolean };

export function tipSpans(body: string, excluded: ReadonlySet<string>, language = SETTINGS_STATE.language): TipSpan[] {
  let dictionary = dictionaries.get(language);
  if (!dictionary) {
    const names = new Map<string, string>();
    for (const definitions of [STATUS_DESCRIPTIONS, RELIC_DEFINITIONS, CARD_SYSTEM_TERMS]) {
      for (const [id, entry] of Object.entries(definitions)) names.set(localizeGameText(entry.name, language).toLowerCase(), id);
    }
    const words = [...names.keys()].sort((a, b) => b.length - a.length)
      .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    dictionary = { names, pattern: new RegExp(`(?<![a-z])(?:${words.join('|')})(?![a-z])`, 'gi') };
    dictionaries.set(language, dictionary);
  }
  const result: TipSpan[] = [];
  let pos = 0;
  for (const match of body.matchAll(dictionary.pattern)) {
    const term = dictionary.names.get(match[0].toLowerCase())!;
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
