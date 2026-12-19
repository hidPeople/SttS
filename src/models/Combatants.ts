import { evaluateConditions } from './conditions';
import { enemyIntentPool } from '../data/intentPools';
import { ENEMY_TRAIT_REACTIONS } from '../data/enemies';
import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS, statusTriggersForTiming } from '../data/statuses';
import { TURN_START_EP_RECOVERY } from '../data/player';
import { EFFECT_TIMINGS } from './types';
import { englishText } from './localization';
import { energyRecovery, removeRecoveredRestrictions } from './statusRestrictions';
import { EP_DAMAGE_PARTS, type BattleEventContext, type EnemyDefinition, type EnemyIntentOverride, type EnemyIntent, type EpDamagePart, type PlayerDefinition, type PlayerEpDamageRecord, type StatusEffect } from './types';
import type { EnemySnapshot } from './battleSave';

export class Combatant {
  hp: number;
  ep: number;
  block = 0;
  statuses = new Map<StatusEffect, number>();

  constructor(
    readonly name: string,
    readonly maxHp: number,
    readonly maxEp: number,
  ) {
    this.hp = maxHp;
    this.ep = 0;
  }

  get isDefeated(): boolean {
    return this.hp <= 0;
  }

  healHp(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  takeHpDamage(amount: number): number {
    const blocked = Math.min(this.block, amount);
    this.block -= blocked;
    const damage = amount - blocked;
    this.hp = Math.max(0, this.hp - damage);
    return damage;
  }

  takeDirectHpDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount);
  }

  takeEpDamage(amount: number): void {
    this.ep = Math.min(this.maxEp, this.ep + amount);
  }

  addStatus(status: StatusEffect, stacks = 1): void {
    this.statuses.set(status, (this.statuses.get(status) ?? 0) + stacks);
  }

  hasStatus(status: StatusEffect): boolean {
    return (this.statuses.get(status) ?? 0) > 0;
  }

  consumeStatus(status: StatusEffect, stacks = 1): boolean {
    const current = this.statuses.get(status) ?? 0;
    if (current <= 0 || stacks <= 0) {
      return false;
    }

    if (current <= stacks) {
      this.statuses.delete(status);
    } else {
      this.statuses.set(status, current - stacks);
    }

    return true;
  }

  statusLabel(): string {
    const labels = Array.from(this.statuses.entries()).map(([status, stacks]) =>
      stacks > 1 ? `${status} x${stacks}` : status,
    );
    return labels.join(', ') || 'None';
  }
}

export class Player extends Combatant {
  statusDrainCounts = new Map<StatusEffect, number>();
  readonly maxEnergy: number; // ターン開始時の基準回復量。ターン中の現在値は超過可能。
  readonly relicIds: string[];
  energy: number;
  orgasmCount = 0;
  orgasmsThisBattle = 0;
  epDamageByPart: Record<EpDamagePart, number> = createEpPartRecord();
  orgasmByPart: Record<EpDamagePart, number> = createEpPartRecord();
  recentOrgasmByPart: Record<EpDamagePart, number> = createEpPartRecord();
  epDamageRecords: PlayerEpDamageRecord[] = [];
  lastEpDamageParts: EpDamagePart[] = ['M'];
  activeCardSelfEpParts?: EpDamagePart[]; // Card.Play後からCard.Resolved直前まで。
  statusActiveTurns: Partial<Record<StatusEffect, number>> = {};

  constructor(readonly definition: PlayerDefinition) {
    super(englishText(definition.name), definition.maxHp, definition.maxEp);
    this.maxEnergy = definition.maxEnergy;
    this.relicIds = [...definition.relics];
    this.energy = 0;
    for (const part of EP_DAMAGE_PARTS) {
      this.epDamageByPart[part] = definition.initialEpProgress?.[part].epDamage ?? 0;
      this.orgasmByPart[part] = definition.initialEpProgress?.[part].orgasmCount ?? 0;
    }
  }

  arousalMark = false;

  /** Rank zero represents an empty group. Restoring it is silent, not a status grant. */
  restoreGroupDefaults(): void {
    for (const id of Object.keys(STATUS_DESCRIPTIONS) as StatusEffect[]) {
      const def = STATUS_DESCRIPTIONS[id];
      if (def.groupRank !== 0 || !def.exclusiveGroup || !def.allowedOwners.includes('player')) continue;
      const active = [...this.statuses].some(([other, stacks]) => stacks > 0 && other !== id
        && STATUS_DESCRIPTIONS[other]?.exclusiveGroup === def.exclusiveGroup);
      if (active) this.statuses.delete(id);
      else if (this.arousalMark && def.exclusiveGroup === 'arousal') {
        this.statuses.delete(id);
        this.statuses.set('Horny', 1);
      } else this.statuses.set(id, 1);
    }
  }

  override consumeStatus(status: StatusEffect, stacks = 1): boolean {
    const changed = super.consumeStatus(status, stacks);
    if (changed && STATUS_DESCRIPTIONS[status]?.exclusiveGroup && !this.hasStatus(status)) this.restoreGroupDefaults();
    return changed;
  }

  startTurn(resetBlock = true, recoverEp = true): StatusEffect | undefined {
    if (resetBlock) {
      this.block = 0;
    }
    removeRecoveredRestrictions(this);
    const recovery = energyRecovery(this, this.maxEnergy, true);
    this.energy = recovery.amount;
    if (recoverEp) this.ep = Math.max(0, this.ep - TURN_START_EP_RECOVERY);
    return recovery.cause;
  }

  override healHp(amount: number): void {
    super.healHp(amount);
    removeRecoveredRestrictions(this);
  }

  override addStatus(status: StatusEffect, stacks = 1): void {
    if (!this.hasStatus(status)) this.statusDrainCounts.delete(status);
    super.addStatus(status, stacks);
  }

  takeEcstasyDamage(amount: number): boolean {
    let remaining = amount;
    let orgasmed = false;

    while (remaining > 0) {
      const capacity = this.maxEp - this.ep;
      if (capacity > remaining) {
        this.ep += remaining;
        return orgasmed;
      }

      remaining -= capacity;
      this.ep = this.maxEp;
      this.recoverFromOrgasm(Math.max(1, Math.floor(this.maxEp * 0.1)));
      orgasmed = true;
    }

    return orgasmed;
  }

  recoverFromOrgasm(recoveryEp: number, maxEp = this.maxEp): void {
    this.orgasmCount += 1;
    this.orgasmsThisBattle += 1;
    this.addStatus('Aftershocks');
    this.ep = Math.max(0, Math.min(maxEp, recoveryEp));
  }

  recordEpDamage(record: PlayerEpDamageRecord, developmentAmount = record.amount): void {
    const parts = sanitizeEpDamageParts(record.parts);
    const normalizedRecord = { ...record, parts };
    this.epDamageRecords.push(normalizedRecord);
    this.lastEpDamageParts = [...parts];

    for (const part of parts) {
      this.epDamageByPart[part] += developmentAmount;
      if (record.causedOrgasm) {
        this.orgasmByPart[part] += 1;
        this.recentOrgasmByPart[part] += 1;
      }
    }
  }

  resetRecentOrgasmByPart(): void {
    this.recentOrgasmByPart = createEpPartRecord();
  }

  get effectiveMaxEp(): number {
    let multiplier = 1;
    for (const [status, stacks] of this.statuses) {
      if (stacks <= 0) continue;
      for (const trigger of statusTriggersForTiming(status, EFFECT_TIMINGS.Passive)) {
        for (const modifier of trigger.modifiers ?? []) {
          if (modifier.kind === 'epMaxMultiplier' && ['player', 'statusOwner'].includes(modifier.target)) {
            multiplier = Math.max(multiplier, modifier.amount);
          }
        }
      }
    }
    return Math.max(1, Math.ceil(this.maxEp * multiplier));
  }
}

function createEpPartRecord(): Record<EpDamagePart, number> {
  return EP_DAMAGE_PARTS.reduce((record, part) => {
    record[part] = 0;
    return record;
  }, {} as Record<EpDamagePart, number>);
}

function sanitizeEpDamageParts(parts: EpDamagePart[]): EpDamagePart[] {
  const unique = parts.filter((part, index) => EP_DAMAGE_PARTS.includes(part) && parts.indexOf(part) === index);
  return unique.length > 0 ? unique : ['M'];
}

export class Enemy extends Combatant {
  readonly reactionRules: NonNullable<EnemyDefinition['reactionRules']>;
  // Flavor state survives a Charm intent override, until the enemy completes its next action.
  inOrgasmAftershocks = false;
  private intentIndex = 0;
  private specialIntent?: { pool: string; intent: EnemyIntent };
  private forcedOrgasmAftershocksIntent?: EnemyIntent;
  private intentUsage = new Map<string, number>();

  constructor(readonly definition: EnemyDefinition, private random: () => number = Math.random) {
    super(englishText(definition.name), definition.maxHp, definition.maxEp);
    this.reactionRules = [
      ...(definition.reactionRules ?? []),
      ...(definition.traits ?? []).flatMap(trait => ENEMY_TRAIT_REACTIONS[trait] ?? []),
    ];
  }

  currentIntent(player: Player, enemies: Enemy[] = [this]): EnemyIntent {
    let selected: { rule: EnemyIntentOverride; cause: Pick<EnemyIntent, 'causedByStatus' | 'causedByRelic'>; intents: EnemyIntent[] } | undefined;
    const consider = (rule: EnemyIntentOverride | undefined, status?: StatusEffect, relic?: string) => {
      if (!rule || (selected && selected.rule.priority >= rule.priority)) return;
      const intents = enemyIntentPool(this.definition, rule.pool);
      if (intents.length) selected = { rule, intents, cause: status ? { causedByStatus: status } : { causedByRelic: relic } };
    };
    for (const owner of [this, player]) {
      for (const [status, count] of owner.statuses) {
        if (count > 0) consider(STATUS_DESCRIPTIONS[status].enemyIntentOverride, status);
      }
    }
    for (const id of player.relicIds) consider(RELIC_DEFINITIONS[id]?.enemyIntentOverride, undefined, id);
    if (selected) {
      if (selected.rule.cancelAftershocks) this.clearOrgasmAftershocksIntent();
      return this.specialPoolIntent(selected.intents, selected.rule.pool, selected.cause, player, enemies);
    }

    if (this.forcedOrgasmAftershocksIntent) {
      this.specialIntent = undefined;
      return {
        ...this.forcedOrgasmAftershocksIntent,
        intentKey: 'forced:orgasmAftershocks',
      };
    }

    this.specialIntent = undefined;
    return this.normalIntent(player, enemies);
  }

  private specialPoolIntent(intents: EnemyIntent[], pool: string, cause: Pick<EnemyIntent, 'causedByStatus' | 'causedByRelic'>, player: Player, enemies: Enemy[]): EnemyIntent {
    if (this.specialIntent?.pool === pool) {
      const key = this.intentKeyFor(intents, this.specialIntent.intent, pool);
      if (this.isIntentUsable(this.specialIntent.intent, key, player, enemies)) {
        return {
          ...this.specialIntent.intent,
          ...cause,
          intentKey: key,
        };
      }
    }

    const eligible = this.eligibleIntents(intents, pool, player, enemies);
    if (eligible.length === 0) {
      this.specialIntent = undefined;
      return this.normalIntent(player, enemies);
    }

    const choice = eligible[Math.floor(this.random() * eligible.length)];
    this.specialIntent = { pool, intent: choice.intent };
    return {
      ...choice.intent,
      ...cause,
      intentKey: choice.key,
    };
  }

  advanceIntent(intent: EnemyIntent, player: Player, enemies: Enemy[] = [this]): void {
    this.inOrgasmAftershocks = Boolean(this.forcedOrgasmAftershocksIntent) && intent.intentKey !== 'forced:orgasmAftershocks';
    if (intent.intentKey) {
      this.intentUsage.set(intent.intentKey, (this.intentUsage.get(intent.intentKey) ?? 0) + 1);
    }

    if (intent.intentKey === 'forced:orgasmAftershocks') {
      this.clearOrgasmAftershocksIntent();
      return;
    }

    if (intent.causedByStatus || intent.causedByRelic) {
      return;
    }

    const intents = this.definition.intents;
    if (intents.length === 0) {
      return;
    }

    for (let step = 1; step <= intents.length; step += 1) {
      const nextIndex = (this.intentIndex + step) % intents.length;
      if (this.isIntentUsable(intents[nextIndex], this.intentKey('normal', nextIndex), player, enemies)) {
        this.intentIndex = nextIndex;
        return;
      }
    }
  }

  clearSpecialIntent(): void {
    this.specialIntent = undefined;
  }

  cancelsOrgasmAftershocks(player: Player): boolean {
    const cancels = (rule?: EnemyIntentOverride) => rule?.cancelAftershocks && enemyIntentPool(this.definition, rule.pool).length > 0;
    for (const owner of [this, player]) {
      for (const [status, count] of owner.statuses) if (count > 0 && cancels(STATUS_DESCRIPTIONS[status].enemyIntentOverride)) return true;
    }
    return player.relicIds.some(id => cancels(RELIC_DEFINITIONS[id]?.enemyIntentOverride));
  }

  hasOrgasmAftershocksIntent(): boolean {
    return Boolean(this.forcedOrgasmAftershocksIntent);
  }

  setOrgasmAftershocksIntent(intent: EnemyIntent): void {
    this.inOrgasmAftershocks = true;
    this.forcedOrgasmAftershocksIntent = intent;
  }

  clearOrgasmAftershocksIntent(): void {
    this.forcedOrgasmAftershocksIntent = undefined;
  }

  resetEpAfterOrgasm(): void {
    this.ep = 0;
  }

  private normalIntent(player: Player, enemies: Enemy[]): EnemyIntent {
    const intents = this.definition.intents;
    if (intents.length === 0) {
      return this.definition.intents_E[0];
    }

    for (let step = 0; step < intents.length; step += 1) {
      const index = (this.intentIndex + step) % intents.length;
      const intent = intents[index];
      const key = this.intentKey('normal', index);
      if (this.isIntentUsable(intent, key, player, enemies)) {
        this.intentIndex = index;
        return { ...intent, intentKey: key };
      }
    }

    return { ...intents[this.intentIndex], intentKey: this.intentKey('normal', this.intentIndex) };
  }

  private eligibleIntents(intents: EnemyIntent[], pool: string, player: Player, enemies: Enemy[]): { intent: EnemyIntent; key: string }[] {
    return intents
      .map((intent, index) => ({ intent, key: this.intentKey(pool, index) }))
      .filter(({ intent, key }) => this.isIntentUsable(intent, key, player, enemies));
  }

  private isIntentUsable(intent: EnemyIntent, key: string, player: Player, enemies: Enemy[]): boolean {
    return evaluateConditions(intent.conditions, this.intentContext(player, intent, key, enemies));
  }

  private intentContext(player: Player, intent?: EnemyIntent, key?: string, enemies: Enemy[] = [this]): BattleEventContext {
    return {
      source: 'enemyIntent',
      sourceName: this.name,
      sourceId: this.definition.id,
      player,
      enemies,
      actor: this,
      selectedEnemy: this,
      intent,
      intentKey: key,
      intentUsageCount: key ? (this.intentUsage.get(key) ?? 0) : 0,
    };
  }

  private intentKeyFor(intents: EnemyIntent[], intent: EnemyIntent, pool: string): string {
    const index = intents.indexOf(intent);
    return this.intentKey(pool, Math.max(0, index));
  }

  private intentKey(pool: string, index: number): string {
    return `${pool}:${index}`;
  }

  snapshot(): EnemySnapshot {
    const specialIntents = this.specialIntent ? enemyIntentPool(this.definition, this.specialIntent.pool) : [];
    return {
      enemyId: this.definition.id, hp: this.hp, ep: this.ep, block: this.block,
      statuses: [...this.statuses], intentIndex: this.intentIndex, intentUsage: [...this.intentUsage],
      inOrgasmAftershocks: this.inOrgasmAftershocks,
      hasForcedOrgasmAftershocksIntent: Boolean(this.forcedOrgasmAftershocksIntent),
      specialIntent: this.specialIntent ? { pool: this.specialIntent.pool, index: specialIntents.indexOf(this.specialIntent.intent) } : undefined,
    };
  }

  restore(snapshot: EnemySnapshot, forcedIntent?: EnemyIntent): void {
    this.hp = snapshot.hp; this.ep = snapshot.ep; this.block = snapshot.block;
    this.statuses = new Map(snapshot.statuses);
    this.intentIndex = snapshot.intentIndex;
    this.intentUsage = new Map(snapshot.intentUsage);
    this.inOrgasmAftershocks = snapshot.inOrgasmAftershocks;
    this.forcedOrgasmAftershocksIntent = snapshot.hasForcedOrgasmAftershocksIntent ? forcedIntent : undefined;
    const special = snapshot.specialIntent;
    const intents = special ? enemyIntentPool(this.definition, special.pool) : [];
    this.specialIntent = special && intents[special.index] ? { pool: special.pool, intent: intents[special.index] } : undefined;
  }
}
