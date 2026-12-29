import { BODY_PART_TOKENS, bodyPartDefaultName } from '../data/bodyParts';
import { RELIC_DEFINITIONS } from '../data/relics';
import { TURN_START_EP_RECOVERY } from '../data/player';
import { expandDescriptionText } from './descriptionValues';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { EFFECT_TIMINGS, type StatusEffect } from './types';
import { statusInitialFreeStacks, statusStacksPerEnergy } from './statusConsumption';
import { localize, SETTINGS_STATE, type Language, type LocalizedText } from './localization';

export type GameTextReplacements = Readonly<Record<string, string>>;

function isSentenceStart(text: string, index: number): boolean {
  const precedingText = text.slice(0, index);
  return /(?:^|[.!?]["'”’\)\]]*[ \t]+|\r?\n)[ \t]*(?:[-*•][ \t]+)?["'“‘\(\[]*$/.test(precedingText);
}

function capitalizeEnglishReplacement(replacement: string, text: string, index: number, language: Language): string {
  if (language !== 'en' || !isSentenceStart(text, index)) {
    return replacement;
  }
  return replacement.replace(/^\p{Ll}/u, (initial) => initial.toLocaleUpperCase('en-US'));
}

function replacePlaceholders(text: string, replacements: GameTextReplacements, language: Language): string {
  return text.replace(/\{([^{}]+)\}/g, (placeholder, key: string, index: number, source: string) => {
    const replacement = replacements[key];
    return replacement === undefined
      ? placeholder
      : capitalizeEnglishReplacement(replacement, source, index, language);
  });
}

export function localizeGameText(
  value: LocalizedText,
  language: Language = SETTINGS_STATE.language,
  contextualReplacements?: GameTextReplacements | (() => GameTextReplacements),
  consumptionBonus?: (status: StatusEffect) => number,
): string {
  const localized = localize(value, language);
  if (!localized.includes('{')) {
    return localized;
  }

  const defaultBodyPartReplacements: Record<string, string> = {};
  if (localized.includes('{aftershocks')) {
    const trigger = STATUS_DESCRIPTIONS.Aftershocks.triggers.find(t => t.timing === EFFECT_TIMINGS.TurnStart && t.consumeRule === 'allWhileEnergy');
    defaultBodyPartReplacements.aftershocksInitialFreeStacks = String(statusInitialFreeStacks(trigger));
    defaultBodyPartReplacements.aftershocksStacksPerEnergy = String(statusStacksPerEnergy(trigger, consumptionBonus?.('Aftershocks')));
  }
  for (const part of BODY_PART_TOKENS) {
    defaultBodyPartReplacements[`default${part}`] = localize(bodyPartDefaultName(part), language);
  }

  const replacements = typeof contextualReplacements === 'function'
    ? contextualReplacements()
    : contextualReplacements;
  const consumption = localized.replace(/\{consumption:(\w+)\.(\d+)\.(free|batch|freeUnit)\}/g, (token, id: StatusEffect, index: string, field: string) => {
    const trigger = STATUS_DESCRIPTIONS[id]?.triggers[Number(index)];
    if (trigger?.consumeRule !== 'allWhileEnergy') return token;
    if (field === 'batch') return String(statusStacksPerEnergy(trigger, consumptionBonus?.(id)));
    const free = statusInitialFreeStacks(trigger);
    return field === 'freeUnit' ? (free === 1 ? 'stack' : 'stacks') : String(free);
  });
  const expanded = consumption.replace(/\{(status|relic):(\w+)\.([\w.|]+)\}/g, (token, kind, id, path) => {
    const definition = kind === 'status' ? STATUS_DESCRIPTIONS[id as StatusEffect] : RELIC_DEFINITIONS[id];
    return definition ? expandDescriptionText('{value:' + path + '}', definition, language) : token;
  });
  return replacePlaceholders(expanded, { ...defaultBodyPartReplacements, turnStartEpRecovery: String(TURN_START_EP_RECOVERY), ...replacements }, language);
}
