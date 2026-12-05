import { localize, type LocalizedText, type Language } from './localization';
import { ICON_APPEARANCE } from '../data/ui';
import type { StatusDefinition } from './types';

export type IconKind = 'Status' | 'Relic';
export interface IconDefinition {
  iconImage?: string;
  iconText?: LocalizedText;
  iconColor?: number;
  name?: LocalizedText;
}

/** References remain within their own registry; only the final image is shared. */
export function resolveIconFile(id: string, files: ReadonlySet<string>, definitions: Record<string, IconDefinition>): string | undefined {
  const seen = new Set<string>();
  while (Object.prototype.hasOwnProperty.call(definitions, id)) {
    if (seen.has(id)) return undefined;
    seen.add(id);
    const reference = definitions[id].iconImage;
    if (reference !== undefined) { id = reference; continue; }
    const file = `${id}.png`;
    return files.has(file) ? file : undefined;
  }
  return undefined;
}

export function iconFallbackText(kind: IconKind, id: string, definition: IconDefinition, language?: Language): string {
  if (definition.iconText !== undefined) return localize(definition.iconText, language);
  return (kind === 'Relic' && definition.name !== undefined ? localize(definition.name, language) : id)
    .slice(0, ICON_APPEARANCE.fallbackTextLength);
}

export function iconTextureKey(kind: IconKind, file: string): string { return `icon:${kind}:${file}`; }

type StatusCounterDefinition = Pick<StatusDefinition, 'durationTurns' | 'consumeEachTurn' | 'triggers'>;

/** アイコンとTipsで共通。エナジーに応じて消費する余韻などはスタックとして数える。 */
function visibleStatusCountUnit(definition: StatusCounterDefinition, count: number): 'turns' | 'stacks' | undefined {
  if (count <= 0) return;
  const turns = Boolean(definition.durationTurns) || (definition.consumeEachTurn === 1
    && !definition.triggers.some(trigger => trigger.consumeRule === 'allWhileEnergy'));
  if (turns) return 'turns';
  if (count > 1) return 'stacks';
}

export function statusIconCount(definition: StatusCounterDefinition, count: number): string {
  const unit = visibleStatusCountUnit(definition, count);
  if (!unit) return '';
  const style = ICON_APPEARANCE.statusCounter;
  return `${unit === 'turns' ? style.turnPrefix : style.stackPrefix}${Math.min(count, ICON_APPEARANCE.maxDisplayedStacks)}`;
}

export function statusTipCount(definition: StatusCounterDefinition, count: number, language: Language): string {
  const unit = visibleStatusCountUnit(definition, count);
  if (!unit) return '';
  const label = unit === 'turns' ? { en: 'Turns', ja: '残りターン' } : { en: 'Stacks', ja: 'スタック数' };
  return `${localize(label, language)}: ${count}`;
}
