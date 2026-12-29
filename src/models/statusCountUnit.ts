import type { StatusDefinition } from './types';

export function statusUsesTurns(definition: Pick<StatusDefinition, 'durationTurns' | 'consumeEachTurn' | 'triggers'>): boolean {
  return Boolean(definition.durationTurns) || (definition.consumeEachTurn === 1
    && !definition.triggers.some(trigger => trigger.consumeRule === 'allWhileEnergy'));
}
