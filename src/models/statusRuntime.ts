import { enemyIntentPool } from '../data/intentPools';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import type { Combatant, Enemy, Player } from './Combatants';
import type { StatusEffect } from './types';
import type { DamageTrace } from './damageTrace';

export interface StatusRuntimeSnapshot {
  turn: number;
  orgasmHistory: number[];
  expiries?: [StatusEffect, number][][];
  counted?: [StatusEffect, number][];
  growth?: [StatusEffect, number][][];
}

const sharedStatuses = (Object.keys(STATUS_DESCRIPTIONS) as StatusEffect[]).filter(id => STATUS_DESCRIPTIONS[id].sharesReceivedEp);

export function sharedStatusTurns(enemies: Enemy[], status: StatusEffect): number {
  return enemies.reduce((max, enemy) => enemy.isDefeated ? max : Math.max(max, enemy.statuses.get(status) ?? 0), 0);
}

export function syncSharedStatuses(player: Player, enemies: Enemy[]): void {
  for (const status of sharedStatuses) {
    const turns = sharedStatusTurns(enemies, status);
    if (turns === (player.statuses.get(status) ?? 0)) continue;
    if (turns) player.statuses.set(status, turns);
    else player.statuses.delete(status);
  }
}

export function sharedEpRecipients(source: Player | Enemy, player: Player, enemies: Enemy[]): (Player | Enemy)[] {
  const groups = sharedStatuses.filter(status => source.hasStatus(status));
  if (!groups.length) return [];
  return [player, ...enemies].filter(other => other !== source && !other.isDefeated && other.maxEp > 0
    && groups.some(status => other.hasStatus(status)));
}

/** Timed statuses use the player-round clock, independent of trigger count. */
export class StatusRuntime {
  turn = 0;
  // Only the first tick can be deferred. Remaining turns live on the combatant.
  private firstTick = new WeakMap<Combatant, Map<StatusEffect, number>>();
  private counted = new Map<StatusEffect, number>();
  private orgasmHistory: number[] = [];
  private growth = new WeakMap<Combatant, Map<StatusEffect, number>>();

  resetGrowth(owner: Combatant, status: StatusEffect): void { this.growth.get(owner)?.delete(status); }
  growthMultiplier(owner: Combatant, status?: StatusEffect, trace?: DamageTrace): number {
    let multiplier = 1;
    for (const [id, exponent] of this.growth.get(owner) ?? []) {
      if (!owner.hasStatus(id) || (status && status !== id)) continue;
      const factor = Math.pow(STATUS_DESCRIPTIONS[id]?.epGrowthPerTurn ?? 1, exponent);
      if (trace && factor !== 1) trace.factors.push({ status: id, multiplier: factor });
      multiplier *= factor;
    }
    return Math.min(Number.MAX_SAFE_INTEGER, multiplier);
  }

  applyDuration(owner: Combatant, status: StatusEffect, isPlayerTurn: boolean, stacks = 1): void {
    const duration = STATUS_DESCRIPTIONS[status]?.durationTurns;
    if (!duration) return;
    const additive = duration === 'stacks';
    if (additive) owner.addStatus(status, stacks);
    else owner.statuses.set(status, duration);
    let entries = this.firstTick.get(owner);
    if (!entries) { entries = new Map(); this.firstTick.set(owner, entries); }
    entries.set(status, this.turn + (additive || isPlayerTurn ? 1 : 2));
  }

  advance(player: Player, enemies: Enemy[], previousOrgasms: number): void {
    if (this.turn > 0) this.orgasmHistory.push(previousOrgasms);
    for (const owner of [player, ...enemies]) {
      let growth = this.growth.get(owner);
      if (!growth) { growth = new Map(); this.growth.set(owner, growth); }
      for (const id of growth.keys()) if (!owner.hasStatus(id)) growth.delete(id);
      for (const [status, stacks] of owner.statuses) {
        if (stacks > 0 && STATUS_DESCRIPTIONS[status]?.epGrowthPerTurn && !owner.isDefeated) {
          growth.set(status, (growth.get(status) ?? 0) + stacks);
        }
      }
      for (const status of owner.statuses.keys()) {
        if (!STATUS_DESCRIPTIONS[status]?.durationTurns) continue;
        const remaining = this.remainingAtNextTurn(owner, status);
        if (remaining > 0) owner.statuses.set(status, remaining);
        else owner.statuses.delete(status);
      }
    }
    this.turn++;
    this.firstTick = new WeakMap();
    syncSharedStatuses(player, enemies);
    this.countActive(player);
  }

  countActive(player: Player): void {
    if (this.turn <= 0) return;
    for (const [status, stacks] of player.statuses) {
      if (stacks <= 0 || !STATUS_DESCRIPTIONS[status]?.trackActiveTurns || this.counted.get(status) === this.turn) continue;
      player.statusActiveTurns[status] = (player.statusActiveTurns[status] ?? 0) + 1;
      this.counted.set(status, this.turn);
    }
  }

  remainingAtNextTurn(owner: Combatant, status: StatusEffect): number {
    const stacks = owner.statuses.get(status) ?? 0;
    // A carried fixed duration already accounts for the battle boundary.
    const carried = this.turn === 0 && typeof STATUS_DESCRIPTIONS[status]?.durationTurns === 'number';
    const first = this.firstTick.get(owner)?.get(status) ?? (carried ? 2 : this.turn + 1);
    return Math.max(0, stacks - (this.turn + 1 >= first ? 1 : 0));
  }

  hadNoOrgasms(turns: number): boolean {
    return turns > 0 && this.orgasmHistory.length >= turns && this.orgasmHistory.slice(-turns).every(count => count === 0);
  }

  snapshot(owners: Combatant[] = []): StatusRuntimeSnapshot {
    return { turn: this.turn, orgasmHistory: [...this.orgasmHistory],
      growth: owners.map(owner => [...(this.growth.get(owner) ?? [])]),
      expiries: owners.map(owner => [...owner.statuses.keys()]
        .filter(status => STATUS_DESCRIPTIONS[status]?.durationTurns)
        .map((status): [StatusEffect, number] => [status, this.turn + 1 + this.remainingAtNextTurn(owner, status)])), counted: [...this.counted] };
  }
  restore(snapshot: Partial<StatusRuntimeSnapshot> & { turn: number }, owners: Combatant[] = []): void {
    this.turn = Math.max(0, Math.floor(snapshot.turn));
    this.orgasmHistory = [...(snapshot.orgasmHistory ?? [])];
    this.counted = new Map(snapshot.counted ?? []);
    this.firstTick = new WeakMap();
    this.growth = new WeakMap();
    owners.forEach((owner, index) => {
      this.growth.set(owner, new Map(snapshot.growth?.[index] ?? []));
      const entries = new Map<StatusEffect, number>();
      for (const [status, expiry] of snapshot.expiries?.[index] ?? []) {
        const remaining = owner.statuses.get(status);
        if (remaining && expiry > this.turn + remaining) entries.set(status, this.turn + 2);
      }
      this.firstTick.set(owner, entries);
    });
  }
}

export function blocksTurnStartEpRecovery(player: Player): boolean {
  return [...player.statuses].some(([status, count]) => count > 0 && STATUS_DESCRIPTIONS[status]?.preventTurnStartEpRecovery);
}

export function statusTargetAllowed(target: Combatant, status: StatusEffect, enemy?: Enemy): boolean {
  const definition = STATUS_DESCRIPTIONS[status];
  return Boolean(definition) && (!definition.requiresEp || target.maxEp > 0)
    && (!enemy || !definition.enemyIntentOverride?.requirePoolOnEnemy || enemyIntentPool(enemy.definition, definition.enemyIntentOverride.pool).length > 0)
    && !definition.blockedEnemyTraits?.some(trait => enemy?.definition.traits?.includes(trait));
}
