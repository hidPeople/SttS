import { type DefeatStatusApplication, CONVERSATIONS, CONVERSATION_EVENTS, DEFEAT_CONVERSATIONS } from '../data/conversations';
import { PLAYER_DEFINITION } from '../data/player';
import { localizeGameText } from './gameText';
import { formatNamedDescription, text, SETTINGS_STATE } from './localization';
import { EP_DAMAGE_PARTS, type StatusEffect } from './types';
import { raisedGroupStatus, STATUS_DESCRIPTIONS, sensitivityStatusId, type SensitivityLevel } from '../data/statuses';
import { RUN_STATE, sensitivityLevelForProgress, clearCurrentEncounterEnemyIds, restoreBodyProgress, type RunStateSnapshot } from './RunState';
import type { RunSaveSlot } from './runSaves';

export function isNormalDefeat(id: string): boolean {
  const event = CONVERSATION_EVENTS[id];
  return id === DEFEAT_CONVERSATIONS.default || Boolean(event?.defeatEnemyId || event?.defeatWhen);
}

const sensitivityParts = new Map<string, typeof EP_DAMAGE_PARTS[number]>();
for (const part of EP_DAMAGE_PARTS) {
  for (let level = 1; level <= 6; level++) sensitivityParts.set(sensitivityStatusId(part, level as SensitivityLevel), part);
}

export function markedPart(status: string, run: RunStateSnapshot) {
  const part = sensitivityParts.get(status);
  return part && run.playerSensitivityBonus[part] > 0 ? part : undefined;
}

export function hasDefeatMark(status: StatusEffect, run: RunStateSnapshot): boolean {
  return !!markedPart(status, run) || (run.playerArousalMark && STATUS_DESCRIPTIONS[status]?.exclusiveGroup === 'arousal');
}

export type DefeatMarkTip = { text: string; memory?: string };

export function finalEventImage(id: string): string | undefined {
  return CONVERSATIONS[id]?.slice().reverse().find(page => page.background)?.background;
}

export function defeatMarkTip(status: string, run: RunStateSnapshot, language = SETTINGS_STATE.language): DefeatMarkTip | undefined {
  if (run.playerArousalMark && STATUS_DESCRIPTIONS[status as StatusEffect]?.exclusiveGroup === 'arousal') {
    const id = 'defeatForcedOrgasmMachine';
    const tipFlavor = text(
      'The relentless climaxes overwhelmed her mind. Her body constantly craves pleasure.',
      'キャパ越えのアクメ地獄で脳みそが壊れてしまった。身体が常に快感を欲している。',
    );
    const description = formatNamedDescription(
      language === 'ja' ? '敗北刻印（鬼イカせマシン）' : 'Defeat Mark (Forced Orgasm Machine)',
      language === 'ja' ? '・欲情Lv +1' : '• Arousal Lv +1',
      language, { flavor: localizeGameText(tipFlavor, language) },
    );
    return { text: description, memory: finalEventImage(id) };
  }
  const part = markedPart(status, run);
  if (!part) return;
  const name = '{default' + part + '}';
  const tipFlavor = text(
    'After repeated climaxes over a long period, her ' + name + ' has become hypersensitive.',
    '長時間にわたりイかされ続けて' + name + 'がおかしくなってしまった。',
  );
  const description = formatNamedDescription(
    language === 'ja' ? '敗北刻印（下級兵）' : 'Defeat Mark (Grunt)',
    language === 'ja' ? '・感度Lv +1' : '• Sensitivity Lv +1',
    language,
    { flavor: localizeGameText(tipFlavor, language) },
  );
  return { text: description, memory: finalEventImage('defeatGrunt') };
}

/** Apply once on leaving the last page, never when opening or cancelling the save screen. */
export function applyDefeatStatuses(statuses: readonly DefeatStatusApplication[] = []): StatusEffect[] {
  const applied: StatusEffect[] = [];
  for (const { effect: requested, stacks, defeatMark } of statuses) {
    let effect = requested;
    if (defeatMark && requested === 'Horny') {
      if (RUN_STATE.playerArousalMark || stacks !== 1) continue;
      const active = new Map(RUN_STATE.playerStatuses.map(s => [s.effect, s.stacks]));
      effect = raisedGroupStatus(active, 'arousal', 1) ?? requested;
      RUN_STATE.playerArousalMark = true;
    }
    const def = STATUS_DESCRIPTIONS[effect];
    if (!def?.allowedOwners.includes('player') || def.remain !== 1 || !Number.isInteger(stacks) || stacks <= 0) continue;
    const part = sensitivityParts.get(effect);
    if (part) {
      const bonus = RUN_STATE.playerSensitivityBonus;
      if ((defeatMark && bonus[part]) || stacks !== 1 || effect !== sensitivityStatusId(part, 1)) continue;
      const current = RUN_STATE.playerStatuses.find(s => sensitivityParts.get(s.effect) === part);
      const level = Math.max(current ? Number(current.effect.slice(-1)) : 0,
        sensitivityLevelForProgress(RUN_STATE.playerOrgasmByPart[part], RUN_STATE.playerEpDamageByPart[part], bonus[part]));
      if (defeatMark) bonus[part] = 1;
      const next = Math.min(5 + bonus[part], level + 1);
      if (next === level) continue;
      RUN_STATE.playerStatuses = RUN_STATE.playerStatuses.filter(status => {
        if (sensitivityParts.get(status.effect) !== part) return true;
        delete RUN_STATE.playerStatusActiveTurns[status.effect];
        return false;
      });
      const id = sensitivityStatusId(part, next as SensitivityLevel);
      RUN_STATE.playerStatuses.push({ effect: id, stacks: 1 });
      applied.push(id);
      continue;
    }
    const group = def.exclusiveGroup;
    if (group) RUN_STATE.playerStatuses = RUN_STATE.playerStatuses.filter(status => {
      if (status.effect === effect || STATUS_DESCRIPTIONS[status.effect].exclusiveGroup !== group) return true;
      delete RUN_STATE.playerStatusActiveTurns[status.effect];
      return false;
    });
    const current = RUN_STATE.playerStatuses.find(status => status.effect === effect);
    const count = typeof def.durationTurns === 'number' ? def.durationTurns
      : group === 'arousal' || def.singleStack ? 1 : (current?.stacks ?? 0) + stacks;
    if (current) current.stacks = count;
    else RUN_STATE.playerStatuses.push({ effect, stacks: count });
    applied.push(effect);
  }
  return applied;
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

/** Preserve the save's original indices even when the display is grouped and sorted. */
export function groupInheritanceItems(ids: string[]) {
  const groups = new Map<string, number[]>();
  ids.forEach((id, index) => {
    const copies = groups.get(id);
    if (copies) copies.push(index);
    else groups.set(id, [index]);
  });
  return Array.from(groups, ([id, indices]) => ({ id, indices }));
}

/** Saves keep IDs, not per-copy origin. Match only the starting quantity of each ID. */
export function inheritanceCardGroups(ids: string[], starterIds = PLAYER_DEFINITION.startingDeckIds) {
  const quota = new Map(groupInheritanceItems(starterIds).map(group => [group.id, group.indices.length]));
  const starter: ReturnType<typeof groupInheritanceItems> = [], acquired: typeof starter = [];
  for (const { id, indices } of groupInheritanceItems(ids)) {
    const count = quota.get(id) ?? 0;
    if (count) starter.push({ id, indices: indices.slice(0, count) });
    if (indices.length > count) acquired.push({ id, indices: indices.slice(count) });
  }
  return { starter, acquired };
}

export function cycleInheritanceSelection(selected: Set<number>, indices: number[]): void {
  const count = indices.filter(i => selected.has(i)).length;
  if (count < indices.length && selected.size < INHERIT_LIMIT) selected.add(indices[count]);
  else indices.forEach(i => selected.delete(i));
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
