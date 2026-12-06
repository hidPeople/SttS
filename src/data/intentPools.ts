import { text as l, type LocalizedText } from '../models/localization';
import type { EnemyDefinition, EnemyIntent } from '../models/types';

export const INTENT_POOL_NAMES: Record<string, LocalizedText> = {
  e: l('Charm', '誘惑時'),
  b: l('binding', '拘束時'),
};

export function enemyIntentPool(enemy: EnemyDefinition, pool: string): EnemyIntent[] {
  if (pool === 'e') return enemy.intents_E;
  if (pool === 'b') return enemy.intents_B ?? [];
  if (pool === 'normal' || pool === 'forced' || pool.includes(':')) return [];
  const pools = enemy.additionalIntentPools;
  if (!pools || !Object.prototype.hasOwnProperty.call(pools, pool)) return [];
  return pools[pool];
}
