import { CARD_CATEGORY_NAMES } from '../data/cardCategories';
import { localize, type Language, type LocalizedText } from './localization';
import type { StatusDefinition, RelicDefinition } from './types';

export type DescriptionDefinition = Pick<RelicDefinition | StatusDefinition, 'triggers' | 'enemyIntentOverride' | 'cardRestriction' | 'idleOrgasmsRule'>
  & Partial<Pick<StatusDefinition, 'hpDrainProgress' | 'allowedOwners' | 'spreadRule' | 'name' | 'preventTurnStartEpRecovery' | 'durationTurns' | 'exclusiveGroup' | 'groupRank'>>
  & Partial<Pick<RelicDefinition, 'statusConsumptionBonus'>>;

export function expandDescriptionText(text: string, definition: DescriptionDefinition, language: Language): string {
  return text.replace(/\{epGrowthPerTurn\}/g, '{value:epGrowthPerTurn}').replace(/\{value:([\w.]+)(?:\|(percent|increasePercent|absolute|category))?\}/g, (token, path: string, format?: string) => {
    const keys = path.split('.');
    let value: unknown = definition;
    let triggers = definition.triggers;
    if (keys[0] === 'trigger') {
      keys.shift();
      const timing = keys.shift();
      triggers = triggers.filter(trigger => trigger.timing === timing);
      value = triggers[0];
    }
    if (keys[0] === 'effect' || keys[0] === 'modifier') {
      const collection = keys.shift();
      const kind = keys.shift();
      value = collection === 'effect'
        ? triggers.flatMap(trigger => trigger.effects).find(effect => effect.kind === kind)
        : triggers.flatMap(trigger => 'modifiers' in trigger ? trigger.modifiers ?? [] : []).find(modifier => modifier.kind === kind);
    }
    for (const key of keys) {
      if (!value || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, key)) return token;
      value = (value as Record<string, unknown>)[key];
    }
    if (format === 'category') {
      return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CARD_CATEGORY_NAMES, value)
        ? localize(CARD_CATEGORY_NAMES[value as keyof typeof CARD_CATEGORY_NAMES], language) : token;
    }
    if (!format && typeof value === 'string') return value;
    if (!format && value && typeof value === 'object' && language in value) {
      const localized = (value as Record<string, unknown>)[language];
      if (typeof localized === 'string') return localized;
    }
    if (typeof value !== 'number') return token;
    const number = format === 'increasePercent' ? (value - 1) * 100 : format === 'percent' ? value * 100 : format === 'absolute' ? Math.abs(value) : value;
    return String(Number(number.toFixed(6)));
  });
}

/** Resolve both languages when the data definition is built. */
export function descriptionValues(template: LocalizedText, definition: DescriptionDefinition): LocalizedText {
  const en = expandDescriptionText(typeof template === 'string' ? template : template.en, definition, 'en');
  const ja = expandDescriptionText(typeof template === 'string' ? template : template.ja, definition, 'ja');
  return typeof template === 'string' && en === ja ? en : { en, ja };
}
