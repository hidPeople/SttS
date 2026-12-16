import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import type { Player } from './Combatants';
import { targetOccupancyFailure } from './comboRules';
import { conditionTarget, evaluateConditions } from './conditions';
import type { BattleEventContext, CardCategory, CardCategoryRestriction, CardDefinition, StatusEffect } from './types';

export function activeRestrictions(player: Player) {
  return [...player.statuses].filter(([, count]) => count > 0)
    .map(([status]) => ({ status, definition: STATUS_DESCRIPTIONS[status] }));
}

export function energyRecovery(player: Player, amount: number, turnStart = false): { amount: number; cause?: StatusEffect } {
  if (amount <= 0) return { amount };
  const blocked = activeRestrictions(player).find(entry => entry.definition.preventEnergyRecovery);
  if (blocked) return { amount: 0, cause: blocked.status };
  if (turnStart) {
    const limit = activeRestrictions(player).filter(entry => entry.definition.turnStartEnergy !== undefined)
      .sort((a, b) => a.definition.turnStartEnergy! - b.definition.turnStartEnergy!)[0];
    if (limit && amount > limit.definition.turnStartEnergy!) return { amount: Math.max(0, limit.definition.turnStartEnergy!), cause: limit.status };
  }
  return { amount };
}

export function turnStartDrawAllowed(player: Player): boolean {
  return !activeRestrictions(player).some(entry => entry.definition.preventTurnStartDraw);
}

export function receivedEpDamage(player: Player, amount: number): { amount: number; cause?: StatusEffect } {
  if (amount <= 0) return { amount };
  const entry = activeRestrictions(player).find(entry => entry.definition.receivedEpDamage !== undefined);
  return entry ? { amount: Math.max(0, entry.definition.receivedEpDamage!), cause: entry.status } : { amount };
}

export function removeRecoveredRestrictions(player: Player): void {
  for (const { status, definition } of activeRestrictions(player)) {
    if (definition.removeAboveHpRatio !== undefined && player.hp > player.maxHp * definition.removeAboveHpRatio) {
      player.statuses.delete(status);
      player.statusDrainCounts.delete(status);
    }
  }
}

export function recordHpDrain(player: Player): void {
  // Snapshot the old statuses: one drain cannot also advance the replacement status.
  for (const { status, definition } of activeRestrictions(player)) {
    const rule = definition.hpDrainProgress;
    if (!rule) continue;
    const count = (player.statusDrainCounts.get(status) ?? 0) + 1;
    if (count < rule.count) player.statusDrainCounts.set(status, count);
    else {
      player.statuses.delete(status); player.statusDrainCounts.delete(status);
      if (rule.nextStatus) { player.addStatus(rule.nextStatus, 1); player.statusDrainCounts.delete(rule.nextStatus); }
    }
  }
}

function preventsCard(rule: CardCategoryRestriction, categories: CardCategory[]): boolean {
  const matches = categories.some(category => rule.categories.includes(category));
  return rule.mode === 'forbid' ? matches : !matches;
}

export function blockingCardRestriction(statuses: ReadonlyMap<StatusEffect, number>, relics: readonly string[], categories: CardCategory[]): CardCategoryRestriction | undefined {
  let blocked: CardCategoryRestriction | undefined;
  const consider = (rule?: CardCategoryRestriction) => {
    if (!rule || (blocked && (blocked.priority ?? 0) >= (rule.priority ?? 0))) return;
    if (preventsCard(rule, categories)) blocked = rule;
  };
  for (const [status, count] of statuses) {
    if (count > 0) consider(STATUS_DESCRIPTIONS[status]?.cardRestriction);
  }
  for (const id of relics) consider(RELIC_DEFINITIONS[id]?.cardRestriction);
  return blocked;
}

/** Only collect visible causes on a rejected attempt, never during hand layout. */
export function cardRejectionSources(card: CardDefinition, context: BattleEventContext) {
  const { player, selectedEnemy, enemies } = context;
  const statuses = new Map<BattleEventContext['actor'], Set<StatusEffect>>();
  const mark = (owner: BattleEventContext['actor'], status: StatusEffect) => {
    if (!owner.hasStatus(status)) return;
    if (!statuses.has(owner)) statuses.set(owner, new Set());
    statuses.get(owner)!.add(status);
  };
  for (const [id, count] of player.statuses) {
    const rule = STATUS_DESCRIPTIONS[id]?.cardRestriction;
    if (count > 0 && rule && preventsCard(rule, card.categories)) mark(player, id);
  }
  const relics = player.relicIds.filter(id => {
    const rule = RELIC_DEFINITIONS[id]?.cardRestriction;
    return rule && preventsCard(rule, card.categories);
  });
  const occupied = targetOccupancyFailure(card, selectedEnemy, enemies);
  if (occupied?.kind === 'full') {
    for (const enemy of enemies) if (!enemy.isDefeated) for (const part of occupied.parts) {
      mark(enemy, `Insert${part}`);
      mark(enemy, `Intruded${part}`);
    }
  } else if (occupied) {
    const prefix = occupied.kind === 'occupied' && occupied.occupancy === 'intruded' ? 'Intruded' : 'Insert';
    mark(occupied.enemy, `${prefix}${occupied.part}`);
  }
  for (const condition of [...card.conditions, ...(card.availability?.conditions ?? [])]) {
    if (condition.kind !== 'status' || evaluateConditions([condition], context)) continue;
    const owner = conditionTarget(condition.target ?? 'actor', context);
    if (owner) for (const id of condition.statuses ?? (condition.status ? [condition.status] : [])) mark(owner, id);
  }
  return { statuses, relics, energy: player.energy < card.cost };
}
