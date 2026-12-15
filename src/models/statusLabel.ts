import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { EFFECT_TIMINGS, type EffectDefinition, type EffectTiming, type StatusDefinition, type StatusEffect } from './types';

type Tone = 'pink' | 'red' | 'blue';
const priority: Tone[] = ['pink', 'red', 'blue'];
type Definitions = Readonly<Partial<Record<StatusEffect, StatusDefinition>>>;

/** Classify gameplay effects, including statuses granted by a trigger. Cyclic grants are neutral. */
export function statusLabelTone(id: StatusEffect, defs: Definitions = STATUS_DESCRIPTIONS, path = new Set<StatusEffect>()): Tone | undefined {
  const def = defs[id];
  if (!def || path.has(id)) return undefined;
  const override = def.visuals?.appliedLabel;
  if (override === 'hidden') return undefined;
  if (override) return override === 'connection' ? 'pink' : override;
  path.add(id);
  const active = new Set<Tone>();
  const removal = new Set<Tone>();
  if (def.epRetaliation || def.sharesReceivedEp || def.copyPlayerSensitivity || def.exclusiveGroup === 'arousal' || (def.epGrowthPerTurn ?? 1) > 1) active.add('pink');
  if (def.preventEnergyRecovery || def.preventTurnStartDraw || def.turnStartEnergy !== undefined) active.add('red');
  if (def.receivedEpDamage !== undefined) active.add('blue');
  if (def.idleOrgasmsRule?.statusGroup === 'arousal') active.add('pink');
  if (def.idleOrgasmsRule?.status) active.add(statusLabelTone(def.idleOrgasmsRule.status, defs, path) ?? 'blue');
  if (def.hpDrainProgress?.nextStatus) removal.add(statusLabelTone(def.hpDrainProgress.nextStatus, defs, path) ?? 'blue');

  function collect(effect: EffectDefinition, timing: EffectTiming, into: Set<Tone>) {
    const orgasm = timing === EFFECT_TIMINGS.PlayerOrgasm || timing === EFFECT_TIMINGS.PlayerOrgasmRecovered || timing === EFFECT_TIMINGS.EnemyOrgasm;
    switch (effect.kind) {
      case 'repeatSequence':
      case 'chooseEffect':
        for (const child of effect.sequence ?? effect.choices ?? []) collect(child, timing, into);
        break;
      case 'status':
        if (effect.statusGroup === 'arousal') into.add('pink');
        if (effect.status) into.add(statusLabelTone(effect.status, defs, path) ?? 'blue');
        break;
      case 'epDamage': case 'epReserveGain':
        into.add('pink'); break;
      case 'hpDamage': case 'blockToHpDamage':
        into.add(orgasm ? 'pink' : 'red'); break;
      case 'energyGain':
        into.add((effect.randomAmount?.min ?? effect.amount) < 0 ? (orgasm ? 'pink' : 'red') : 'blue'); break;
      case 'discardHand':
        into.add(orgasm ? 'pink' : 'red'); break;
      case 'removeStatus':
        if (effect.status !== id && (effect.status || effect.statusGroup)) into.add('blue');
        break;
      default: into.add('blue');
    }
  }
  for (const trigger of def.triggers) {
    const removesSelf = trigger.effects.some(e => e.kind === 'removeStatus' &&
      (e.statusGroup ? e.statusGroup === def.exclusiveGroup : (e.status ?? id) === id));
    const into = removesSelf ? removal : active;
    for (const m of trigger.modifiers ?? []) {
      if (m.amount === 1) continue;
      if (m.kind === 'epDamageTakenMultiplier' && m.amount > 1) into.add('pink');
      else if (m.kind === 'hpDamageTakenMultiplier' && m.amount > 1) into.add('red');
      else into.add('blue');
    }
    for (const effect of trigger.effects) collect(effect, trigger.timing, into);
  }
  path.delete(id);
  return priority.find(tone => active.has(tone)) ?? priority.find(tone => removal.has(tone)) ?? 'blue';
}
