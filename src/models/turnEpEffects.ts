import type { Enemy } from './Combatants';

export interface TurnEpEffectsSnapshot { retaliation?: [number, number, number][] }

/** Retaliation effects expire together at the next player turn. */
export class TurnEpEffects {
  private retaliation = new Map<Enemy, { amount: number; selfAmount: number }[]>();
  retaliate(enemy: Enemy, amount: number, selfAmount: number): boolean {
    if (enemy.isDefeated || enemy.maxEp <= 0) return false;
    const entries = this.retaliation.get(enemy) ?? []; entries.push({ amount, selfAmount }); this.retaliation.set(enemy, entries); return true;
  }
  retaliations(enemy: Enemy) { return this.retaliation.get(enemy) ?? []; }
  snapshot(enemies: Enemy[]): TurnEpEffectsSnapshot {
    return { retaliation: [...this.retaliation].flatMap(([enemy, entries]) => entries.map(e => [enemies.indexOf(enemy), e.amount, e.selfAmount] as [number, number, number])).filter(e => e[0] >= 0) };
  }
  restore(snapshot: TurnEpEffectsSnapshot | undefined, enemies: Enemy[]): void {
    this.clear();
    snapshot?.retaliation?.forEach(([index, amount, selfAmount]) => { if (enemies[index]) this.retaliate(enemies[index], amount, selfAmount); });
  }
  clear(): void { this.retaliation.clear(); }
}
