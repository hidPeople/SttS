import type { BattleEventContext, EpDamagePart, QuoteActing } from './types';

export const CONTACT_QUOTE_CHANCE = 0.25;
export const EP_QUOTE_LIMITS = [11, 44, 88, 143, 242, 484] as const;

export function quoteRole(ctx: BattleEventContext, states: Record<string, number>): QuoteActing {
  const p = ctx.player;
  if (p.hasStatus('MultipleOrgasmsTorture')) return 'torture';
  if (p.hasStatus('OrgasmsHell')) return 'hell';
  if (p.hasStatus('DesperateToCum')) return 'craving';
  if (states.Breathless) return 'breathless';
  if (states.Battered) return 'battered';
  return states.Aroused ? 'aroused' : 'general';
}

// Near a full gauge, EP alone would select Aroused for almost every small hit.
export function holdApproachRole(role: QuoteActing, rank: number, hasDesireLevel: boolean): QuoteActing {
  if (rank !== 1 || (role !== 'general' && role !== 'aroused')) return role;
  return hasDesireLevel ? 'aroused' : role === 'aroused' ? 'common' : role;
}

// Only the pre-approved lines may cross the usual peak/below boundary.
export function holdApproachPool<T extends {holdApproach?: {acting: QuoteActing[]; fallback?: boolean}}>(
  lines: T[], role: QuoteActing,
): T[] {
  const choices = lines.flatMap(line => line.holdApproach ? [{line, acting: line.holdApproach.acting}] : []);
  const pool = actingPool(choices, role, false);
  return pool.length ? pool.map(row => row.line) : lines.filter(line => line.holdApproach?.fallback);
}

// Filter the mouth, source and outcome first. Never dilute a more specific pool.
export function actingPool<T extends { acting?: QuoteActing[]; epOutcome?: 'peak' | 'below' }>(
  lines: T[], role: QuoteActing, peak: boolean,
): T[] {
  const eligible = lines.filter(line => !line.epOutcome || line.epOutcome === (peak ? 'peak' : 'below'));
  const order: QuoteActing[] = role === 'torture' ? ['torture', 'hell', 'breathless']
    : role === 'hell' ? ['hell', 'breathless'] : role === 'craving' ? ['craving', 'aroused'] : [role];
  for (const key of order) {
    const matches = eligible.filter(line => line.acting?.includes(key)
      || (key === 'general' && (!line.acting?.length || line.acting.includes('common'))));
    if (matches.length) return matches;
  }
  return eligible.filter(line => line.acting?.includes('common'));
}

export function epQuoteValues(ctx: BattleEventContext, parts: readonly EpDamagePart[], percent: number,
  peak: boolean, armed: boolean, random = Math.random) {
  const rank = 1 + EP_QUOTE_LIMITS.filter(max => percent > max).length;
  const special = (rank <= 3 && peak) || (rank === 4 && !peak);
  const active = (status: 'InsertV' | 'InsertA' | 'IntrudedV' | 'IntrudedA') =>
    ctx.actor.hasStatus(status) && (ctx.contactAtStart?.has(status) ?? true);
  let insert = false, intruded = false;
  if (ctx.source === 'enemyIntent' && !armed && !(rank <= 3 && peak)) {
    for (const part of parts) {
      if (part !== 'V' && part !== 'A') continue;
      insert ||= active(part === 'V' ? 'InsertV' : 'InsertA');
      intruded ||= active(part === 'V' ? 'IntrudedV' : 'IntrudedA');
    }
  }
  // One presentation-only roll per hit, independent of the run's combat random stream.
  const contact = insert !== intruded && random() < CONTACT_QUOTE_CHANCE;
  return {
    epRank: rank, epWillPeak: peak, epSpecialRank: special ? rank : 0,
    epInsert: contact && insert, epIntruded: contact && intruded,
  };
}
