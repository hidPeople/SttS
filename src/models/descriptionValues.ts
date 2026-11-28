import type { LocalizedText } from './localization';
import type { RelicDefinition, StatusDefinition } from './types';

/** Expand definition-local numbers at initialization. Run-dependent tokens are resolved at display time. */
export function descriptionValues(template: LocalizedText, definition: Pick<RelicDefinition | StatusDefinition, 'triggers'>): LocalizedText {
  const expand = (text: string) => text.replace(/\{epGrowthPerTurn\}/g, '{value:epGrowthPerTurn}').replace(/\{value:([\w.]+)(?:\|(percent|increasePercent))?\}/g, (token, path: string, format?: string) => {
    const keys = path.split('.');
    let value: unknown = definition;
    if (keys[0] === 'effect' || keys[0] === 'modifier') {
      const collection = keys.shift();
      const kind = keys.shift();
      value = collection === 'effect'
        ? definition.triggers.flatMap(trigger => trigger.effects).find(effect => effect.kind === kind)
        : definition.triggers.flatMap(trigger => 'modifiers' in trigger ? trigger.modifiers ?? [] : []).find(modifier => modifier.kind === kind);
    }
    for (const key of keys) {
      if (!value || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, key)) return token;
      value = (value as Record<string, unknown>)[key];
    }
    if (typeof value !== 'number') return token;
    const number = format === 'increasePercent' ? (value - 1) * 100 : format === 'percent' ? value * 100 : value;
    return String(Number(number.toFixed(6)));
  });
  return typeof template === 'string' ? expand(template) : { en: expand(template.en), ja: expand(template.ja) };
}
