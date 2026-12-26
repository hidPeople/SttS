import type { BattleEventContext, ConditionDefinition, ConditionTarget, EnemyDefinition, EnemyTrait, EpDamagePart, StatusEffect } from './types';
import { PLAYER_STATE_CONDITIONS, type PlayerState, type PlayerStateDefinition } from '../data/playerStates';
import { STATUS_DESCRIPTIONS } from '../data/statuses';

type StatusHolder = {
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  block: number;
  isDefeated?: boolean;
  statuses: Map<StatusEffect, number>;
};

export function evaluateConditions(
  conditions: readonly ConditionDefinition[] | undefined,
  context: BattleEventContext,
): boolean {
  if (!conditions || conditions.length === 0) {
    return true;
  }

  return conditions.every((condition) => evaluateCondition(condition, context));
}

const stateKeys = Object.keys(PLAYER_STATE_CONDITIONS) as PlayerState[];

export function playerStateValues(context: BattleEventContext): Record<PlayerState, number> {
  const values = {} as Record<PlayerState, number>;
  for (const key of stateKeys) values[key] = playerStateLevel(key, context);
  return values;
}

function playerStateLevel(key: PlayerState, context: BattleEventContext, parents: readonly PlayerState[] = []): number {
  const definition: PlayerStateDefinition = PLAYER_STATE_CONDITIONS[key];
  if (!definition || parents.includes(key)) return 0;
  const path = [...parents, key];
  const matched = definition.anyOf.some(group => group.every(condition => evaluateCondition(condition, context, path)));
  const statuses = context.player.statuses;
  let level = matched ? 1 : 0;
  if (definition.sumStacks) {
    const total = definition.sumStacks.reduce((sum, id) => sum + (statuses.get(id) ?? 0), 0);
    level = Math.max(level, total);
  }
  return definition.rankGroup ? Math.max(level, statusGroupLevel(statuses, definition.rankGroup)) : level;
}

export function statusGroupLevel(statuses: StatusHolder['statuses'], group: string): number {
  let level = 0;
  for (const [id, count] of statuses) {
    const status = STATUS_DESCRIPTIONS[id];
    if (count > 0 && status?.exclusiveGroup === group) level = Math.max(level, status.groupRank ?? 1);
  }
  return level;
}

function evaluateCondition(condition: ConditionDefinition, context: BattleEventContext, parents?: readonly PlayerState[]): boolean {
  if (condition.kind === 'status') {
    return evaluateStatusCondition(condition, context);
  }

  if (condition.kind === 'relic') {
    return evaluateRelicCondition(condition, context);
  }

  if (condition.kind === 'enemyTrait') {
    return evaluateEnemyTraitCondition(condition, context);
  }

  if (condition.kind === 'bodyPartStatus') {
    return evaluateBodyPartStatusCondition(condition, context);
  }

  if (condition.kind === 'activeCardSelfEpPart') {
    const matched = condition.parts?.some(part => context.player.activeCardSelfEpParts?.includes(part));
    return condition.operator === 'notHas' ? !matched : condition.operator === 'has' && Boolean(matched);
  }

  if (condition.kind === 'playerState') {
    if (!condition.playerState) return false;
    const level = playerStateLevel(condition.playerState, context, parents);
    if (condition.operator === 'has') return level > 0;
    if (condition.operator === 'notHas') return level === 0;
    return compareValue(level, condition.operator, condition.value);
  }

  const value = conditionValue(condition, context);
  if (value === undefined) {
    return false;
  }

  return compareValue(value, condition.operator, condition.value);
}

function evaluateBodyPartStatusCondition(condition: ConditionDefinition, context: BattleEventContext): boolean {
  const parts = condition.parts ?? [];
  if (parts.length === 0) {
    return false;
  }

  const statuses = parts.flatMap((part) => bodyPartStatuses(part, condition.bodyPartStatusKinds));
  if (statuses.length === 0) {
    return false;
  }

  const holders = condition.target
    ? [conditionTarget(condition.target, context)].filter((target): target is BattleEventContext['actor'] => Boolean(target))
    : context.enemies.filter((enemy) => !enemy.isDefeated);
  const count = holders.reduce((sum, holder) => (
    sum + statuses.reduce((statusSum, status) => statusSum + ((holder.statuses.get(status) ?? 0) > 0 ? 1 : 0), 0)
  ), 0);
  const hasAny = count > 0;

  if (condition.operator === 'has') {
    return hasAny;
  }

  if (condition.operator === 'notHas') {
    return !hasAny;
  }

  return compareValue(count, condition.operator, condition.value);
}

function evaluateEnemyTraitCondition(condition: ConditionDefinition, context: BattleEventContext): boolean {
  const target = conditionTarget(condition.target ?? 'selectedEnemy', context) as (
    StatusHolder & { definition?: { traits?: EnemyTrait[] } }
  ) | undefined;
  const traits = condition.enemyTraits ?? (condition.enemyTrait ? [condition.enemyTrait] : []);
  if (traits.length === 0) {
    return false;
  }

  const targetTraits = target?.definition?.traits ?? [];
  const count = traits.reduce((sum, trait) => sum + (targetTraits.includes(trait) ? 1 : 0), 0);
  const hasAny = count > 0;
  if (condition.operator === 'has') {
    return hasAny;
  }

  if (condition.operator === 'notHas') {
    return !hasAny;
  }

  return compareValue(count, condition.operator, condition.value);
}

function bodyPartStatuses(
  part: EpDamagePart,
  kinds: ConditionDefinition['bodyPartStatusKinds'] = ['insert', 'intruded'],
): StatusEffect[] {
  const statuses: StatusEffect[] = [];
  if (kinds.includes('insert')) {
    statuses.push(`Insert${part}` as StatusEffect);
  }
  if (kinds.includes('intruded')) {
    statuses.push(`Intruded${part}` as StatusEffect);
  }
  return statuses;
}

function evaluateRelicCondition(condition: ConditionDefinition, context: BattleEventContext): boolean {
  const relicIds = condition.relicIds ?? (condition.relicId ? [condition.relicId] : []);
  if (relicIds.length === 0) {
    return false;
  }

  const ownedCount = relicIds.reduce((count, relicId) => (
    context.player.relicIds.includes(relicId) ? count + 1 : count
  ), 0);
  const hasAny = ownedCount > 0;
  if (condition.operator === 'has') {
    return hasAny;
  }

  if (condition.operator === 'notHas') {
    return !hasAny;
  }

  return compareValue(ownedCount, condition.operator, condition.value);
}

function evaluateStatusCondition(condition: ConditionDefinition, context: BattleEventContext): boolean {
  const target = conditionTarget(condition.target ?? 'actor', context);
  if (!target) {
    return condition.operator === 'notHas';
  }

  const statuses = condition.statuses ?? (condition.status ? [condition.status] : []);
  if (statuses.length === 0) {
    return false;
  }

  const hasAny = statuses.some((status) => (target.statuses.get(status) ?? 0) > 0);
  if (condition.operator === 'has') {
    return hasAny;
  }

  if (condition.operator === 'notHas') {
    return !hasAny;
  }

  const stackCount = statuses.reduce((sum, status) => sum + (target.statuses.get(status) ?? 0), 0);
  return compareValue(stackCount, condition.operator, condition.value);
}

function conditionValue(condition: ConditionDefinition, context: BattleEventContext): number | boolean | undefined {
  if (condition.kind === 'enemyOrgasmAftershocks') {
    const target = conditionTarget(condition.target ?? 'selectedEnemy', context) as (StatusHolder & { inOrgasmAftershocks?: boolean }) | undefined;
    return target?.inOrgasmAftershocks ?? false;
  }
  if (condition.kind === 'playerOrgasmsThisBattle') {
    return context.player.orgasmsThisBattle;
  }
  if (condition.kind === 'enemyHasBindingAction' || condition.kind === 'enemyHasEIntents') {
    const target = conditionTarget(condition.target ?? 'selectedEnemy', context) as (StatusHolder & { definition?: EnemyDefinition }) | undefined;
    const definition = target?.definition;
    if (!definition) return undefined;
    if (condition.kind === 'enemyHasEIntents') return definition.intents_E.length > 0;
    return [...definition.intents, ...definition.intents_E, ...(definition.intents_B ?? []), ...Object.values(definition.additionalIntentPools ?? {}).flat()].some(intent =>
      intent.effects.some(effect => effect.kind === 'status' && effect.target === 'player' && effect.status === 'Bound'));
  }
  if (condition.kind === 'cardsPlayedThisTurn') {
    return context.cardsPlayedThisTurn ?? 0;
  }

  if (condition.kind === 'intentUsageCount') {
    return context.intentUsageCount ?? 0;
  }

  if (condition.kind === 'flavorValue') {
    if (!condition.valueKey) {
      return undefined;
    }
    const value = context.flavorValues?.[condition.valueKey];
    return typeof value === 'number' || typeof value === 'boolean' ? value : undefined;
  }

  if (condition.kind === 'purgeCausedOrgasm') {
    return Boolean(context.purgeCausedOrgasm ?? context.causedOrgasm);
  }

  if (condition.kind === 'purgeWillCauseOrgasm') {
    return Boolean(context.purgeWillCauseOrgasm);
  }

  if (condition.kind === 'isPlayerTurn') {
    return Boolean(context.isPlayerTurn);
  }

  if (condition.kind === 'aliveEnemyCount') {
    return context.enemies.filter((enemy) => !enemy.isDefeated).length;
  }

  const target = conditionTarget(condition.target ?? 'actor', context);
  if (!target) {
    return undefined;
  }

  if (condition.kind === 'hasEp') return target.maxEp > 0;

  if (condition.kind === 'hp') {
    return target.hp;
  }

  if (condition.kind === 'hpPercent') {
    return target.maxHp > 0 ? (target.hp / target.maxHp) * 100 : 0;
  }

  if (condition.kind === 'ep') {
    return target.ep;
  }

  if (condition.kind === 'epPercent') {
    const maxEp = target === context.player ? context.player.effectiveMaxEp : target.maxEp;
    return maxEp > 0 ? (target.ep / maxEp) * 100 : 0;
  }

  if (condition.kind === 'block') {
    return target.block;
  }

  return undefined;
}

export function conditionTarget(target: ConditionTarget, context: BattleEventContext): BattleEventContext['actor'] | undefined {
  if (target === 'player') {
    return context.player;
  }

  if (target === 'actor' || target === 'self') {
    return context.actor;
  }

  if (target === 'selectedEnemy') {
    return context.selectedEnemy;
  }

  if (target === 'triggerEnemy') {
    return context.triggerEnemy;
  }

  if (target === 'statusOwner') {
    return context.statusOwner;
  }

  return undefined;
}

function compareValue(
  actual: number | boolean,
  operator: ConditionDefinition['operator'],
  expected: ConditionDefinition['value'],
): boolean {
  if (operator === 'eq') {
    return actual === expected;
  }

  if (operator === 'notEq') {
    return actual !== expected;
  }

  if (typeof actual !== 'number' || typeof expected !== 'number') {
    return false;
  }

  if (operator === 'gt') {
    return actual > expected;
  }

  if (operator === 'gte') {
    return actual >= expected;
  }

  if (operator === 'lt') {
    return actual < expected;
  }

  if (operator === 'lte') {
    return actual <= expected;
  }

  return false;
}
