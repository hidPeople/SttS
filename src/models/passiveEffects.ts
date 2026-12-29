import { EFFECT_TIMINGS, type EffectDefinition } from './types';

/** Passive EP effects on the card target add to each card hit, before its multiplier. */
export function passiveCardEpBonus(trigger: { timing: string; effects: EffectDefinition[] }): number {
  if (trigger.timing !== EFFECT_TIMINGS.Passive) return 0;
  return trigger.effects.reduce((sum, effect) => effect.kind === 'epDamage' && effect.target === 'selectedEnemy' ? sum + effect.amount : sum, 0);
}
