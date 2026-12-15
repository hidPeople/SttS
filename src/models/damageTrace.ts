import type { StatusEffect } from './types';

/** Only requested by detailed previews. The multiplier precedes damage rounding. */
export interface DamageTrace {
  multiplier: number;
  factors: ({ multiplier: number } & (
    | { status: StatusEffect }
    | { relic: string }
    | { sensitivity: { status: StatusEffect; multiplier: number }[]; averaged: boolean }
  ))[];
  copiedBy?: StatusEffect;
  fixedBy?: StatusEffect;
  noEp?: boolean;
}
