import type { Player } from './Combatants';
import { statusTriggersForTiming } from '../data/statuses';
import { EFFECT_TIMINGS, type EffectDefinition } from './types';

// Registration and the visual prediction must agree even on the promotion itself.
export function chainStatusToApply(player: Player, count: number) {
  if (player.hasStatus('MultipleOrgasmsTorture')) return;
  if (count >= 20) return 'MultipleOrgasmsTorture';
  if (player.hasStatus('OrgasmsHell')) return;
  if (count >= 10) return 'OrgasmsHell';
  if (count >= 5) return 'MultipleOrgasms';
}

export function nextChainStatus(player: Player, count: number) {
  return chainStatusToApply(player, count)
    ?? (['MultipleOrgasmsTorture', 'OrgasmsHell', 'MultipleOrgasms'] as const).find(id => player.hasStatus(id));
}

export function fatalChainPeak(player: Player, count: number, amount: (effect: EffectDefinition) => number) {
  if (player.hp <= 0) return false;
  const status = nextChainStatus(player, count);
  if (!status) return false;
  let damage = 0;
  for (const trigger of statusTriggersForTiming(status, EFFECT_TIMINGS.PlayerOrgasm)) {
    if (trigger.chance !== undefined) continue;
    for (const effect of trigger.effects) {
      if (effect.kind === 'hpDamage' && effect.target === 'player' && effect.chance === undefined
        && !effect.randomAmount && !effect.targetConditions?.length) damage += amount(effect);
    }
  }
  return damage >= player.hp;
}

/** One consecutive burst. Combat effects run immediately; only their presentation is accumulated. */
export class OrgasmPresentation {
  ordinal = 0;
  private amounts = new Map<object, Map<string, { total: number; show: (total: number) => void }>>();
  private shown = new Map<object, Map<unknown, Set<string>>>();

  first(owner: object, key: unknown, source = ''): boolean {
    const seen = this.shown.get(owner) ?? new Map<unknown, Set<string>>();
    const sources = seen.get(key) ?? new Set<string>();
    if (sources.has(source)) return false;
    sources.add(source);
    seen.set(key, sources);
    this.shown.set(owner, seen);
    return true;
  }

  sum(owner: object, key: string, amount: number, show: (total: number) => void): void {
    const amounts = this.amounts.get(owner) ?? new Map();
    const entry = amounts.get(key);
    if (entry) entry.total += amount;
    else amounts.set(key, { total: amount, show });
    this.amounts.set(owner, amounts);
  }

  flush(): void {
    for (const amounts of this.amounts.values()) {
      for (const { total, show } of amounts.values()) show(total);
    }
    this.amounts.clear();
    this.shown.clear();
  }
}
