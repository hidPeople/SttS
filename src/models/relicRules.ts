import { RELIC_DEFINITIONS } from '../data/relics';
import type { Player } from './Combatants';
import type { DamageTrace } from './damageTrace';
import type { StatusRuntime } from './statusRuntime';
import type { RelicDefinition } from './types';

/** Recompute from the run total so previews never accumulate the multiplier again. */
export function relicEpDamageTakenMultiplier(player: Pick<Player, 'relicIds' | 'orgasmCount'>, trace?: DamageTrace): number {
  return player.relicIds.reduce((multiplier, id) => {
    const factor = relicOrgasmMultiplier(RELIC_DEFINITIONS[id], player.orgasmCount);
    if (trace && factor !== 1) trace.factors.push({ relic: id, multiplier: factor });
    return multiplier * factor;
  }, 1);
}

function relicOrgasmMultiplier(relic: RelicDefinition | undefined, orgasmCount: number): number {
  return (relic?.epDamageTakenMultiplierPerOrgasm ?? 1) ** orgasmCount;
}

/** Display rounding only; damage calculations retain full precision. */
export function relicTextReplacements(relic: RelicDefinition, orgasmCount: number): Record<string, string> {
  return { relicEpDamageMultiplier: String(Number(relicOrgasmMultiplier(relic, orgasmCount).toFixed(3))) };
}

/** Run before turn-start status triggers so newly applied states act this turn. */
export function idleOrgasmRelicApplications(player: Player, runtime: StatusRuntime) {
  return player.relicIds.flatMap(id => {
    const relic = RELIC_DEFINITIONS[id];
    const rule = relic?.idleOrgasmsRule;
    return rule && (!rule.status || !player.hasStatus(rule.status)) && runtime.hadNoOrgasms(rule.turns)
      ? [{ relic, rule }] : [];
  });
}

/** Called before the current orgasm is added to the run counter. */
export function isOrgasmIntervalDue(before: number, interval?: number): boolean {
  return interval === undefined || (before + 1) % interval === 0;
}

export function relicStatusConsumptionBonus(player: Pick<Player, 'relicIds'>, status: import('./types').StatusEffect): number {
  return player.relicIds.reduce((sum, id) => sum + (RELIC_DEFINITIONS[id]?.statusConsumptionBonus?.[status] ?? 0), 0);
}
