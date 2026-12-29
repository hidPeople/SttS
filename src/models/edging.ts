import { STATUS_DESCRIPTIONS, type StatusEffect } from '../data/statuses';

export type EdgingProgress = { holds: number; releases: number; cardHolds: number };
type Statuses = ReadonlyMap<StatusEffect, number>;

const levels = (Object.keys(STATUS_DESCRIPTIONS) as StatusEffect[])
  .filter(id => STATUS_DESCRIPTIONS[id].edging)
  .sort((a,b) => STATUS_DESCRIPTIONS[b].groupRank! - STATUS_DESCRIPTIONS[a].groupRank!);

export function edgingRule(statuses: Statuses) {
  const id = levels.find(key => (statuses.get(key) ?? 0) > 0);
  return id && STATUS_DESCRIPTIONS[id].edging;
}

export function isRubCard(id?: string) {
  return id === 'rubOneOut' || id === 'rubOne';
}

// Check only the counter that advanced. A carried rank is a floor, never a reason to demote.
export function recordEdging(progress: EdgingProgress, statuses: Statuses, event: 'hold' | 'cardHold' | 'release') {
  if (event === 'release') progress.releases++;
  else progress.holds++;
  if (event === 'hold') return;
  if (event === 'cardHold') progress.cardHolds++;
  const key = event === 'release' ? 'releases' : 'cardHolds';
  for (const id of levels) {
    if ((statuses.get(id) ?? 0) > 0) break;
    if (progress[key] >= STATUS_DESCRIPTIONS[id].edging![key]) return id;
  }
}
