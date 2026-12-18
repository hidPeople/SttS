// This module is also transpiled by the editor. No Phaser or runtime data imports.
export const MAX_ENCOUNTER_ENEMIES = 3;
type Candidate = { id: string; stages: readonly number[]; threat: number; isGiant?: boolean };
type Rules = { threatPower: number; maxEnemies: number };
export type Encounter = { threat: number; ids: string[] };
export const formationKey = (ids: readonly string[]) => JSON.stringify([...ids].sort());

export function encounterPool<T extends Candidate>(enemies: readonly T[], stage: number, threat: number, rules: Rules, previous?: Encounter) {
  const excluded = previous?.threat === threat ? formationKey(previous.ids) : undefined;
  const limit = Math.min(MAX_ENCOUNTER_ENEMIES, Math.max(1, Math.floor(rules.maxEnemies)));
  const candidates = enemies.filter(e => e.stages.includes(stage) && e.threat > 0 && e.threat <= threat)
    .sort((a, b) => b.threat - a.threat)
    .map(enemy => ({ enemy, weight: Math.max(1, enemy.threat ** Math.max(0, Math.min(8, rules.threatPower))) }));

  function choices(team: T[], left: number) {
    if (team.length >= limit || team[0]?.isGiant || left <= 0) return [];
    return candidates.filter(({ enemy }) => enemy.threat <= left && (!team.length || !enemy.isGiant));
  }

  // Enumerate only for the editor and when an initial roll repeats the previous group.
  // Conditioning the original probabilities keeps order-dependent odds and never retries in a loop.
  function outcomes() {
    const all: { team: T[]; key: string; chance: number }[] = [];
    function visit(team: T[], left: number, chance: number) {
      const next = choices(team, left);
      if (!next.length) {
        if (team.length) all.push({ team, key: formationKey(team.map(e => e.id)), chance });
        return;
      }
      const sum = next.reduce((s, e) => s + e.weight, 0);
      for (const { enemy, weight } of next) visit([...team, enemy], left - enemy.threat, chance * weight / sum);
    }
    visit([], threat, 1);
    const other = all.filter(o => o.key !== excluded);
    if (!other.length) return all;
    const sum = other.reduce((s, e) => s + e.chance, 0);
    for (const o of other) o.chance /= sum;
    return other;
  }

  function roll(random: () => number) {
    const team: T[] = [];
    let left = threat;
    for (;;) {
      const next = choices(team, left);
      if (!next.length) break;
      let cursor = random() * next.reduce((s, e) => s + e.weight, 0);
      const { enemy } = next.find(e => (cursor -= e.weight) < 0) ?? next[next.length - 1];
      team.push(enemy);
      left -= enemy.threat;
    }
    if (!excluded || formationKey(team.map(e => e.id)) !== excluded) return team;
    const options = outcomes();
    if (!options.length || options[0].key === excluded) return team;
    let cursor = random();
    return (options.find(o => (cursor -= o.chance) < 0) ?? options[options.length - 1]).team;
  }
  return { candidates, outcomes, roll };
}
