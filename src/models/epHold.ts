import type { EpDamagePart } from './types';

export interface EpPortion { amount: number; parts: EpDamagePart[] }
export interface EpHold {
  armed: boolean;
  sourceCardId?: string;
  stored: (EpPortion & { multiplier: number })[];
}

export function heldEpTotal(hold?: EpHold): number {
  return hold?.stored.reduce((sum, entry) => sum + entry.amount, 0) ?? 0;
}

// Round the total only once. Keep each original hit's parts and multiplier together.
export function resizeHeldEp(hold: EpHold, amount: number): void {
  const total = heldEpTotal(hold);
  if (!total || amount === total) return;
  let before = 0;
  let assigned = 0;
  hold.stored = hold.stored.map(entry => {
    before += entry.amount;
    const next = Math.round(amount * (before / total));
    const portion = { ...entry, amount: next - assigned };
    assigned = next;
    return portion;
  }).filter(entry => entry.amount > 0);
}

export function holdExcess(hold: EpHold, amount: number, parts: EpDamagePart[], multiplier: number): void {
  hold.armed = false;
  delete hold.sourceCardId;
  if (amount > 0) hold.stored.push({ amount, parts: [...parts], multiplier });
}

export function releasedEp(hold: EpHold, current: (parts: EpDamagePart[]) => number,
  round: (amount: number, ratio: number) => number): EpPortion[] {
  return hold.stored.map(({ amount, parts, multiplier }) => ({
    parts, amount: round(amount, multiplier > 0 ? current(parts) / multiplier : 1),
  })).filter(hit => hit.amount > 0);
}

// Only the paint saturates. The stored amounts remain independent of the meter size.
export function epHoldFill(amount: number, maxEp: number): number {
  const units = Math.max(0, amount) / Math.max(1, maxEp);
  return units <= 1 ? units / 2 : Math.min(1, (1 + Math.log10(units)) / 2);
}

export const HOLD_PULSE_MS = 440;
export function holdBend(progress: number): number {
  if (progress < 0 || progress >= 1) return 0;
  return (progress < .5 ? .54 : .38) * Math.sin(progress * 2 * Math.PI) ** 2;
}
