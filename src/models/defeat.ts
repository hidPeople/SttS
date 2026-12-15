import { CONVERSATION_EVENTS, DEFEAT_CONVERSATIONS } from '../data/conversations';
import { PLAYER_DEFINITION } from '../data/player';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { RUN_STATE, clearCurrentEncounterEnemyIds, restoreBodyProgress, type RunStateSnapshot, type SavedStatus } from './RunState';
import type { RunSaveSlot } from './runSaves';

export function isNormalDefeat(id: string): boolean {
  const event = CONVERSATION_EVENTS[id];
  return id === DEFEAT_CONVERSATIONS.default || Boolean(event?.defeatEnemyId || event?.defeatWhen);
}

/** Apply once on leaving the last page, never when opening or cancelling the save screen. */
export function applyDefeatStatuses(statuses: readonly SavedStatus[] = []): void {
  for (const { effect, stacks } of statuses) {
    const def = STATUS_DESCRIPTIONS[effect];
    if (!def?.allowedOwners.includes('player') || def.remain !== 1 || !Number.isInteger(stacks) || stacks <= 0) continue;
    const group = def.exclusiveGroup;
    if (group) RUN_STATE.playerStatuses = RUN_STATE.playerStatuses.filter(status => {
      if (status.effect === effect || STATUS_DESCRIPTIONS[status.effect].exclusiveGroup !== group) return true;
      delete RUN_STATE.playerStatusActiveTurns[status.effect];
      return false;
    });
    const current = RUN_STATE.playerStatuses.find(status => status.effect === effect);
    const count = typeof def.durationTurns === 'number' ? def.durationTurns
      : def.singleStack ? 1 : (current?.stacks ?? 0) + stacks;
    if (current) current.stacks = count;
    else RUN_STATE.playerStatuses.push({ effect, stacks: count });
  }
}

export function continueAfterDefeat(): void {
  // TODO: マップ実装後はマップ選択に戻す。復帰HPの50%も仮値のため再調整する。
  RUN_STATE.playerHp = Math.ceil(PLAYER_DEFINITION.maxHp / 2);
  clearCurrentEncounterEnemyIds(); // Keep battleIndex (threat) and stage.
}

export const INHERIT_LIMIT = 2;
export function inheritanceChoices(run: RunStateSnapshot) {
  return {
    cards: run.deckIds,
    relics: [...new Set(run.relicIds)].filter(id => !PLAYER_DEFINITION.relics.includes(id)),
  };
}

/** Indices distinguish individually owned copies of the same card. */
export function inheritDefeat(slot: RunSaveSlot, cards: number[], relics: number[]): boolean {
  if (slot.scene !== 'defeat') return false;
  const choices = inheritanceChoices(slot.run);
  const valid = (indices: number[], pool: string[]) => indices.length <= INHERIT_LIMIT
    && new Set(indices).size === indices.length
    && indices.every(i => Number.isInteger(i) && i >= 0 && i < pool.length);
  if (!valid(cards, choices.cards) || !valid(relics, choices.relics)) return false;
  restoreBodyProgress(slot.run);
  RUN_STATE.deckIds.push(...cards.map(i => choices.cards[i]));
  RUN_STATE.relicIds.push(...relics.map(i => choices.relics[i]));
  return true;
}
