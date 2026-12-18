import type { TipCatalog } from '../models/triggerTips';
import { descriptionValues, ruleDescription } from '../models/descriptionValues';
import type {
  AttackAttribute,
  BattleFlavorSet,
  CardCategory,
  CardDefinition,
  CardDisplayNameRule,
  ConditionDefinition,
  EffectDefinition,
  EnemyIntent,
  RelicDefinition,
  RelicTriggerDefinition,
  StatusApplication,
  StatusEffect,
} from '../models/types';

type ColoredCardCategory = Exclude<CardCategory, 'noMotion'>;
type CardCategories = readonly [ColoredCardCategory, ...CardCategory[]];

type CardDefinitionInput = {
  connection?: CardDefinition['connection'];
  targetOccupancy?: CardDefinition['targetOccupancy'];
  statusUseTiming?: CardDefinition['statusUseTiming'];
  recallFromDiscard?: CardDefinition['recallFromDiscard'];
  name: CardDefinition['name'];
  rarity: CardDefinition['rarity'];
  categories: CardCategories;
  cost: number;
  description?: CardDefinition['description'];
  textOrder?: CardDefinition['textOrder'];
  effects: EffectDefinition[];
  conditions?: ConditionDefinition[];
  playCondition?: CardDefinition['playCondition'];
  vanish?: boolean;
  temporary?: boolean;
  attackAttribute?: AttackAttribute;
  relatedEnemyName?: CardDefinition['relatedEnemyName'];
  relatedIntrusionPart?: CardDefinition['relatedIntrusionPart'];
  purgeTargetName?: string;
  purgeStatus?: StatusEffect;
  displayNameRules?: CardDisplayNameRule[];
  availability?: CardDefinition['availability'];
  flavors?: BattleFlavorSet;
};

type EnemyIntentInput = {
  id?: string;
  label: EnemyIntent['label'];
  effects: EffectDefinition[];
  conditions?: ConditionDefinition[];
  timesLimit?: number;
  enemyStatusLimit?: StatusEffect[];
  enemyStatusLimitN?: StatusEffect[];
  attackAttribute?: AttackAttribute;
  chance?: number;
  chanceBonusStatus?: StatusEffect;
  chanceBonusTarget?: EnemyIntent['chanceBonusTarget'];
  chanceBonusPerStack?: number;
  flavors?: BattleFlavorSet;
};

export type RelicDefinitionInput = {
  enemyIntentOverride?: RelicDefinition['enemyIntentOverride'];
  cardRestriction?: RelicDefinition['cardRestriction'];
  comboRules?: RelicDefinition['comboRules'];
  iconImage?: RelicDefinition['iconImage'];
  iconText?: RelicDefinition['iconText'];
  iconColor?: RelicDefinition['iconColor'];
  name: RelicDefinition['name'];
  rarity: RelicDefinition['rarity'];
  description?: RelicDefinition['description'];
  tipFlavor?: RelicDefinition['tipFlavor'];
  tipValue?: RelicDefinition['tipValue'];
  triggers: RelicTriggerDefinition[];
  statusConsumptionBonus?: RelicDefinition['statusConsumptionBonus'];
  epDamageTakenMultiplierPerOrgasm?: RelicDefinition['epDamageTakenMultiplierPerOrgasm'];
  idleOrgasmsRule?: RelicDefinition['idleOrgasmsRule'];
  counter?: number;
  flavors?: BattleFlavorSet;
};

type DerivedEffects = {
  hpDamage: number;
  hpDamageTimes: number;
  epDamage: number;
  epDamageTimes: number;
  selfHpDamage: number;
  selfHpDamageTimes: number;
  selfHpDamagePercent: number;
  selfEpDamage: number;
  selfEpDamageTimes: number;
  selfEpDamagePercent: number;
  hpHeal: number;
  epHeal: number;
  epReserveHeal: number;
  drawCards: number;
  energyGain: number;
  block: number;
  playerStatuses: StatusApplication[];
  enemyStatuses: StatusApplication[];
  attackAttribute: AttackAttribute;
};

export function defineCard(input: CardDefinitionInput): CardDefinition {
  const derived = deriveCardEffects(input.effects, input.attackAttribute ?? 'strike');

  return {
    id: '__fromRegistryKey__',
    name: input.name,
    rarity: input.rarity,
    categories: [...input.categories],
    connection: input.connection,
    targetOccupancy: input.targetOccupancy,
    statusUseTiming: input.statusUseTiming,
    recallFromDiscard: input.recallFromDiscard,
    cost: input.cost,
    description: input.description,
    textOrder: input.textOrder ?? Object.keys(input).flatMap(key => key === 'playCondition' ? ['conditions' as const] :
      ['description', 'conditions', 'effects', 'categories', 'vanish', 'temporary'].includes(key) ? [key as import('../models/types').CardTextSection] : []),
    playCondition: input.playCondition ?? 'none',
    hpDamage: derived.hpDamage,
    hpDrain: 0,
    hpDamageTimes: derived.hpDamageTimes,
    epDamage: derived.epDamage,
    epDamageTimes: derived.epDamageTimes,
    selfHpDamage: derived.selfHpDamage,
    selfHpDamageTimes: derived.selfHpDamageTimes,
    selfHpDamagePercent: derived.selfHpDamagePercent,
    selfEpDamage: derived.selfEpDamage,
    selfEpDamageTimes: derived.selfEpDamageTimes,
    selfEpDamagePercent: derived.selfEpDamagePercent,
    hpHeal: derived.hpHeal,
    epHeal: derived.epHeal,
    epReserveHeal: derived.epReserveHeal,
    drawCards: derived.drawCards,
    energyGain: derived.energyGain,
    vanish: input.vanish ?? false,
    temporary: input.temporary ?? false,
    conditions: input.conditions ?? cardPlayConditionToConditions(input.playCondition ?? 'none'),
    attackAttribute: derived.attackAttribute,
    effects: input.effects,
    block: derived.block,
    playerStatuses: derived.playerStatuses,
    enemyStatuses: derived.enemyStatuses,
    relatedEnemyName: input.relatedEnemyName,
    relatedIntrusionPart: input.relatedIntrusionPart,
    purgeTargetName: input.purgeTargetName,
    purgeStatus: input.purgeStatus,
    displayNameRules: input.displayNameRules,
    availability: input.availability,
    flavors: input.flavors,
  };
}

/** Keep the source ID in one place while retaining CardDefinition.id at runtime. */
export function defineCardRegistry<T extends Record<string, CardDefinition>>(definitions: T): T {
  return Object.fromEntries(Object.entries(definitions).map(([id, definition]) => [id, { ...definition, id }])) as T;
}

export function defineEnemyIntent(input: EnemyIntentInput): EnemyIntent {
  const derived = deriveEnemyIntentEffects(input.effects, input.attackAttribute ?? 'strike');
  const damageType = derived.hpDamage > 0 ? 'hp' : 'ep';
  const amount = damageType === 'hp' ? derived.hpDamage : derived.epDamage;

  return {
    id: input.id,
    label: input.label,
    amount,
    damageType,
    hpDamage: derived.hpDamage,
    epDamage: derived.epDamage,
    selfHpDamage: derived.selfHpDamage,
    selfHpDamagePercent: derived.selfHpDamagePercent,
    selfEpDamage: derived.selfEpDamage,
    selfEpDamagePercent: derived.selfEpDamagePercent,
    hpHeal: derived.hpHeal,
    epHeal: derived.epHeal,
    block: derived.block,
    effects: input.effects,
    playerStatuses: derived.playerStatuses,
    enemyStatuses: derived.enemyStatuses,
    conditions: [
      ...(input.conditions ?? []),
      ...enemyStatusConditions(input.enemyStatusLimit ?? [], 'has'),
      ...enemyStatusConditions(input.enemyStatusLimitN ?? [], 'notHas'),
      ...(input.timesLimit && input.timesLimit > 0
        ? [condition('intentUsageCount', 'lt', { value: input.timesLimit })]
        : []),
    ],
    timesLimit: input.timesLimit ?? 0,
    enemyStatusLimit: input.enemyStatusLimit ?? [],
    enemyStatusLimitN: input.enemyStatusLimitN ?? [],
    attackAttribute: derived.attackAttribute,
    chance: input.chance,
    chanceBonusStatus: input.chanceBonusStatus,
    chanceBonusTarget: input.chanceBonusTarget,
    chanceBonusPerStack: input.chanceBonusPerStack,
    flavors: input.flavors,
  };
}

export function defineRelic(input: RelicDefinitionInput, catalog?: TipCatalog): RelicDefinition {
  return {
    id: '__fromRegistryKey__',
    comboRules: input.comboRules,
    enemyIntentOverride: input.enemyIntentOverride,
    cardRestriction: input.cardRestriction,
    iconImage: input.iconImage,
    iconText: input.iconText,
    iconColor: input.iconColor,
    name: input.name,
    rarity: input.rarity,
    description: ruleDescription(input.description, input, undefined, catalog),
    tipFlavor: input.tipFlavor && descriptionValues(input.tipFlavor, input),
    tipValue: input.tipValue && descriptionValues(input.tipValue, input),
    triggers: input.triggers,
    statusConsumptionBonus: input.statusConsumptionBonus,
    epDamageTakenMultiplierPerOrgasm: input.epDamageTakenMultiplierPerOrgasm,
    idleOrgasmsRule: input.idleOrgasmsRule,
    counter: input.counter,
    flavors: input.flavors,
  };
}

/** Keep the source ID in one place while retaining RelicDefinition.id at runtime. */
export function defineRelicRegistry<T extends Record<string, RelicDefinition>>(definitions: T): T {
  return Object.fromEntries(Object.entries(definitions).map(([id, definition]) => [id, { ...definition, id }])) as T;
}

export function effect(
  kind: EffectDefinition['kind'],
  target: EffectDefinition['target'],
  amount: number,
  options: Partial<Omit<EffectDefinition, 'kind' | 'target' | 'amount'>> = {},
): EffectDefinition {
  return {
    kind,
    target,
    amount,
    times: options.times ?? 1,
    tipAction: options.tipAction,
    sequence: options.sequence,
    hpCost: options.hpCost,
    statusCost: options.statusCost,
    unlessPlayerOrgasm: options.unlessPlayerOrgasm,
    targetConditions: options.targetConditions,
    textId: options.textId,
    takeCount: options.takeCount,
    choices: options.choices,
    growthUses: options.growthUses,
    connectionParts: options.connectionParts,
    percentOf: options.percentOf,
    ratioBase: options.ratioBase,
    status: options.status,
    statusGroup: options.statusGroup,
    stacks: options.stacks,
    attackAttribute: options.attackAttribute,
    damageEffectPart: options.damageEffectPart,
    epDamageParts: options.epDamageParts,
    epDamagePartRules: options.epDamagePartRules,
    epDamagePartMode: options.epDamagePartMode,
    cardId: options.cardId,
    cardAddVariant: options.cardAddVariant,
    perStack: options.perStack,
    onlyDuringPlayerTurn: options.onlyDuringPlayerTurn,
    chance: options.chance,
    chancePerStack: options.chancePerStack,
    chanceBonusStatus: options.chanceBonusStatus,
    chanceBonusTarget: options.chanceBonusTarget,
    chanceBonusPerStack: options.chanceBonusPerStack,
    randomAmount: options.randomAmount,
    flavors: options.flavors,
  };
}

export function condition(
  kind: ConditionDefinition['kind'],
  operator: ConditionDefinition['operator'],
  options: Omit<ConditionDefinition, 'kind' | 'operator'> = {},
): ConditionDefinition {
  return {
    kind,
    operator,
    target: options.target,
    status: options.status,
    statuses: options.statuses,
    enemyTrait: options.enemyTrait,
    enemyTraits: options.enemyTraits,
    parts: options.parts,
    bodyPartStatusKinds: options.bodyPartStatusKinds,
    playerState: options.playerState,
    relicId: options.relicId,
    relicIds: options.relicIds,
    value: options.value,
    valueKey: options.valueKey,
  };
}

function cardPlayConditionToConditions(playCondition: CardDefinition['playCondition']): ConditionDefinition[] {
  if (playCondition === 'noCardsPlayedThisTurn') {
    return [condition('cardsPlayedThisTurn', 'eq', { value: 0 })];
  }

  return [];
}

function enemyStatusConditions(
  statuses: StatusEffect[],
  operator: Extract<ConditionDefinition['operator'], 'has' | 'notHas'>,
): ConditionDefinition[] {
  if (statuses.length === 0) {
    return [];
  }

  return [condition('status', operator, { target: 'self', statuses })];
}

function deriveCardEffects(effects: EffectDefinition[], fallbackAttribute: AttackAttribute): DerivedEffects {
  return deriveEffects(effects, fallbackAttribute, {
    ownTarget: 'player',
    opponentTargets: ['selectedEnemy', 'triggerEnemy', 'allEnemies'],
    ownStatusBucket: 'player',
    opponentStatusBucket: 'enemy',
  });
}

function deriveEnemyIntentEffects(effects: EffectDefinition[], fallbackAttribute: AttackAttribute): DerivedEffects {
  return deriveEffects(effects, fallbackAttribute, {
    ownTarget: 'self',
    opponentTargets: ['player'],
    ownStatusBucket: 'enemy',
    opponentStatusBucket: 'player',
  });
}

function deriveEffects(
  effects: EffectDefinition[],
  fallbackAttribute: AttackAttribute,
  targets: {
    ownTarget: EffectDefinition['target'];
    opponentTargets: EffectDefinition['target'][];
    ownStatusBucket: 'player' | 'enemy';
    opponentStatusBucket: 'player' | 'enemy';
  },
): DerivedEffects {
  const derived: DerivedEffects = {
    hpDamage: 0,
    hpDamageTimes: 0,
    epDamage: 0,
    epDamageTimes: 0,
    selfHpDamage: 0,
    selfHpDamageTimes: 0,
    selfHpDamagePercent: 0,
    selfEpDamage: 0,
    selfEpDamageTimes: 0,
    selfEpDamagePercent: 0,
    hpHeal: 0,
    epHeal: 0,
    epReserveHeal: 0,
    drawCards: 0,
    energyGain: 0,
    block: 0,
    playerStatuses: [],
    enemyStatuses: [],
    attackAttribute: fallbackAttribute,
  };

  for (const item of effects.flatMap(effect => effect.kind === 'repeatSequence' ? effect.sequence ?? [] : [effect])) {
    const times = item.times ?? 1;
    if (item.attackAttribute) {
      derived.attackAttribute = item.attackAttribute;
    }

    if (targets.opponentTargets.includes(item.target)) {
      applyOpponentEffect(derived, item, times, targets.opponentStatusBucket);
      continue;
    }

    if (item.target === targets.ownTarget) {
      applyOwnEffect(derived, item, times, targets.ownStatusBucket);
      continue;
    }

    if (item.target === 'player') {
      applyPlayerEffect(derived, item);
    }
  }

  return derived;
}

function applyOpponentEffect(
  derived: DerivedEffects,
  item: EffectDefinition,
  times: number,
  statusBucket: 'player' | 'enemy',
): void {
  if (item.kind === 'hpDamage') {
    derived.hpDamage += item.amount;
    derived.hpDamageTimes = Math.max(derived.hpDamageTimes, times);
  } else if (item.kind === 'epDamage') {
    derived.epDamage += item.amount;
    derived.epDamageTimes = Math.max(derived.epDamageTimes, times);
  } else if (item.kind === 'status' && item.status) {
    pushStatus(derived, statusBucket, item);
  } else if (item.kind === 'addCardToHand') {
    derived.drawCards += 0;
  }
}

function applyOwnEffect(
  derived: DerivedEffects,
  item: EffectDefinition,
  times: number,
  statusBucket: 'player' | 'enemy',
): void {
  if (item.kind === 'hpDamage') {
    if (item.percentOf) {
      derived.selfHpDamagePercent += item.amount;
    } else {
      derived.selfHpDamage += item.amount;
    }
    derived.selfHpDamageTimes = Math.max(derived.selfHpDamageTimes, times);
  } else if (item.kind === 'epDamage') {
    if (item.percentOf) {
      derived.selfEpDamagePercent += item.amount;
    } else {
      derived.selfEpDamage += item.amount;
    }
    derived.selfEpDamageTimes = Math.max(derived.selfEpDamageTimes, times);
  } else if (item.kind === 'hpHeal') {
    derived.hpHeal += item.amount;
  } else if (item.kind === 'epHeal') {
    derived.epHeal += item.amount;
  } else if (item.kind === 'epReserveHeal') {
    derived.epReserveHeal += item.amount;
  } else if (item.kind === 'block') {
    derived.block += item.amount;
  } else if (item.kind === 'drawCards') {
    derived.drawCards += item.amount;
  } else if (item.kind === 'energyGain') {
    derived.energyGain += item.amount;
  } else if (item.kind === 'setEp' || item.kind === 'setEpRatio' || item.kind === 'setEpReserve' || item.kind === 'setEpReserveRatio' || item.kind === 'retainBlock') {
    // Utility-only effects are executed by the common Effect runner.
  } else if (item.kind === 'status' && item.status) {
    pushStatus(derived, statusBucket, item);
  }
}

function applyPlayerEffect(derived: DerivedEffects, item: EffectDefinition): void {
  if (item.kind === 'status' && item.status) {
    pushStatus(derived, 'player', item);
  }
}

function pushStatus(derived: DerivedEffects, bucket: 'player' | 'enemy', item: EffectDefinition): void {
  if (!item.status) {
    return;
  }

  const status = { effect: item.status, stacks: item.stacks ?? item.amount };
  if (bucket === 'player') {
    derived.playerStatuses.push(status);
  } else {
    derived.enemyStatuses.push(status);
  }
}
