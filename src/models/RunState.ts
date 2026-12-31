import { MAX_ENCOUNTER_ENEMIES, type Encounter } from './encounter';
import { PART_SENSITIVITY_LEVELS } from '../data/statuses';
import { PLAYER_DEFINITION } from '../data/player';
import { EVENT_BATTLES } from '../data/eventBattles';
import type { LocalizedText } from './localization';
import type { PortraitMark } from './portraitOverlay';
import { EP_DAMAGE_PARTS, type BattleLogKind, type EpDamagePart, type StatusEffect } from './types';

export type SavedStatus = {
  effect: StatusEffect;
  stacks: number;
};

export type EpPartRecord = Record<EpDamagePart, number>;

export type SavedBattleLogEntry = {
  id: number;
  kind: BattleLogKind;
  text: LocalizedText;
  spacing?: number;
};

export type RunState = {
  map?: import('../map/run').Journey;
  stage: number; // 現在の階層。背景と通常敵の出現ステージで共用。
  eventBattleId?: string;
  deckIds: string[];
  relicIds: string[];
  encounterEnemyIds: string[];
  encounterThreat?: number;
  playerHp: number;
  playerEp: number;
  edgingProgress?: import('./edging').EdgingProgress;
  playerOrgasmCount: number;
  playerEpReserveValue: number;
  playerEpDamageByPart: EpPartRecord;
  playerOrgasmByPart: EpPartRecord;
  playerSensitivityBonus: EpPartRecord;
  playerArousalMark: boolean;
  playerRecentOrgasmByPart: EpPartRecord;
  playerStatuses: SavedStatus[];
  portraitMarks: PortraitMark[];
  playerStatusActiveTurns: Partial<Record<StatusEffect, number>>;
  battleLogs: SavedBattleLogEntry[];
  nextBattleLogId: number;
  battleIndex: number;
};

export type RunStateSnapshot = RunState;
export { MAX_ENCOUNTER_ENEMIES };
// Only spans the transition between clearing the old group and rolling the next.
let previous: Encounter | undefined;
export function previousEncounter() { return previous; }

export function sensitivityLevelForProgress(orgasmCount: number, epDamage: number, bonus = 0): number {
  let level = 0;
  Object.entries(PART_SENSITIVITY_LEVELS).forEach(([key, config]) => {
    const orgasmReached = orgasmCount >= config.requiredOrgasmCount;
    const damageReached = epDamage >= config.requiredEpDamage;
    if (config.conditionMode === 'and' ? orgasmReached && damageReached : orgasmReached || damageReached) {
      level = Math.max(level, Number(key));
    }
  });
  return Math.min(5, level) + (bonus > 0 ? 1 : 0);
}

function createEpPartRecord(initialField?: 'epDamage' | 'orgasmCount'): EpPartRecord {
  return EP_DAMAGE_PARTS.reduce((record, part) => {
    record[part] = initialField ? PLAYER_DEFINITION.initialEpProgress?.[part][initialField] ?? 0 : 0;
    return record;
  }, {} as EpPartRecord);
}

function cloneEpPartRecord(record: EpPartRecord): EpPartRecord {
  return EP_DAMAGE_PARTS.reduce((copy, part) => {
    copy[part] = record[part] ?? 0;
    return copy;
  }, {} as EpPartRecord);
}

export function createInitialRunState(): RunState { return {
  stage: 1,
  deckIds: [...PLAYER_DEFINITION.startingDeckIds],
  relicIds: [...PLAYER_DEFINITION.relics],
  encounterEnemyIds: [],
  playerHp: PLAYER_DEFINITION.maxHp,
  playerEp: 0,
  playerOrgasmCount: 0,
  playerEpReserveValue: 0,
  playerEpDamageByPart: createEpPartRecord('epDamage'),
  playerOrgasmByPart: createEpPartRecord('orgasmCount'),
  playerRecentOrgasmByPart: createEpPartRecord(),
  playerSensitivityBonus: createEpPartRecord(),
  playerArousalMark: false,
  playerStatuses: [],
  portraitMarks: [],
  playerStatusActiveTurns: {},
  battleLogs: [],
  nextBattleLogId: 1,
  battleIndex: 0,
}; }

export const RUN_STATE: RunState = createInitialRunState();

export function resetRunState(): void {
  previous = undefined;
  delete RUN_STATE.encounterThreat;
  delete RUN_STATE.map;
  RUN_STATE.stage = 1;
  RUN_STATE.eventBattleId = undefined;
  RUN_STATE.deckIds = [...PLAYER_DEFINITION.startingDeckIds];
  RUN_STATE.relicIds = [...PLAYER_DEFINITION.relics];
  RUN_STATE.encounterEnemyIds = [];
  RUN_STATE.playerHp = PLAYER_DEFINITION.maxHp;
  RUN_STATE.playerEp = 0;
  delete RUN_STATE.edgingProgress;
  RUN_STATE.playerOrgasmCount = 0;
  RUN_STATE.playerEpReserveValue = 0;
  RUN_STATE.playerEpDamageByPart = createEpPartRecord('epDamage');
  RUN_STATE.playerOrgasmByPart = createEpPartRecord('orgasmCount');
  RUN_STATE.playerRecentOrgasmByPart = createEpPartRecord();
  RUN_STATE.playerSensitivityBonus = createEpPartRecord();
  RUN_STATE.playerArousalMark = false;
  RUN_STATE.playerStatuses = [];
  RUN_STATE.portraitMarks = [];
  RUN_STATE.playerStatusActiveTurns = {};
  RUN_STATE.battleLogs = [];
  RUN_STATE.nextBattleLogId = 1;
  RUN_STATE.battleIndex = 0;
}

export function snapshotRunState(): RunStateSnapshot {
  return JSON.parse(JSON.stringify(RUN_STATE)) as RunStateSnapshot;
}

export function restoreRunState(snapshot: RunStateSnapshot): void {
  resetRunState();
  if (snapshot.map) RUN_STATE.map = structuredClone(snapshot.map);
  RUN_STATE.stage = Math.max(1, Math.floor(snapshot.stage || 1));
  RUN_STATE.eventBattleId = snapshot.eventBattleId && EVENT_BATTLES[snapshot.eventBattleId] ? snapshot.eventBattleId : undefined;
  RUN_STATE.deckIds = [...snapshot.deckIds];
  RUN_STATE.relicIds = [...snapshot.relicIds];
  if (snapshot.edgingProgress) RUN_STATE.edgingProgress = { ...snapshot.edgingProgress };
  RUN_STATE.battleIndex = snapshot.battleIndex;
  setCurrentEncounterEnemyIds(snapshot.encounterEnemyIds, snapshot.encounterThreat);
  RUN_STATE.playerHp = snapshot.playerHp;
  RUN_STATE.playerEp = snapshot.playerEp;
  RUN_STATE.playerOrgasmCount = snapshot.playerOrgasmCount;
  RUN_STATE.playerEpReserveValue = snapshot.playerEpReserveValue;
  RUN_STATE.playerEpDamageByPart = cloneEpPartRecord(snapshot.playerEpDamageByPart);
  RUN_STATE.playerOrgasmByPart = cloneEpPartRecord(snapshot.playerOrgasmByPart);
  RUN_STATE.playerRecentOrgasmByPart = cloneEpPartRecord(snapshot.playerRecentOrgasmByPart);
  RUN_STATE.playerArousalMark = snapshot.playerArousalMark === true;
  RUN_STATE.playerSensitivityBonus = cloneEpPartRecord(snapshot.playerSensitivityBonus ?? createEpPartRecord());
  RUN_STATE.playerStatuses = snapshot.playerStatuses.map(status => ({ ...status }));
  RUN_STATE.portraitMarks = (snapshot.portraitMarks ?? []).map(mark => ({ ...mark }));
  RUN_STATE.playerStatusActiveTurns = { ...snapshot.playerStatusActiveTurns };
  RUN_STATE.battleLogs = snapshot.battleLogs.map(entry => ({
    ...entry,
    text: typeof entry.text === 'string' ? entry.text : { ...entry.text },
  }));
  RUN_STATE.nextBattleLogId = snapshot.nextBattleLogId;
}

/** New Game用。HP/EP/エナジー等の現在戦闘値は持ち込まない。 */
export function restoreBodyProgress(snapshot: RunStateSnapshot): void {
  resetRunState();
  RUN_STATE.playerOrgasmCount = snapshot.playerOrgasmCount;
  RUN_STATE.playerEpDamageByPart = cloneEpPartRecord(snapshot.playerEpDamageByPart);
  RUN_STATE.playerOrgasmByPart = cloneEpPartRecord(snapshot.playerOrgasmByPart);
  RUN_STATE.playerArousalMark = snapshot.playerArousalMark === true;
  RUN_STATE.playerSensitivityBonus = cloneEpPartRecord(snapshot.playerSensitivityBonus ?? createEpPartRecord());
  RUN_STATE.playerStatuses = snapshot.playerStatuses.map(status => ({ ...status }));
  RUN_STATE.playerStatusActiveTurns = { ...snapshot.playerStatusActiveTurns };
}

export function startEventBattle(id: string): void {
  const event = EVENT_BATTLES[id];
  if (!event) throw new Error(`Unknown event battle: ${id}`);
  resetRunState();
  RUN_STATE.eventBattleId = id;
  RUN_STATE.relicIds = RUN_STATE.relicIds.filter(relicId => !event.excludedRelicIds?.includes(relicId));
  RUN_STATE.playerHp = event.initialHp;
  RUN_STATE.playerEp = event.initialEp;
  RUN_STATE.deckIds = [...event.deckIds];
  RUN_STATE.playerStatuses = event.statuses.map(status => ({ ...status }));
  setCurrentEncounterEnemyIds(event.enemyIds);
}

export function addCardToRun(cardId: string): void {
  RUN_STATE.deckIds.push(cardId);
}

export function addRelicToRun(relicId: string): void {
  if (RUN_STATE.relicIds.includes(relicId)) {
    return;
  }

  RUN_STATE.relicIds.push(relicId);
}

export function setCurrentEncounterEnemyIds(enemyIds: string[], threat = RUN_STATE.encounterThreat ?? currentEncounterThreat()): void {
  previous = undefined;
  if (isMapBossBattle()) delete RUN_STATE.encounterThreat;
  else if (enemyIds.length) RUN_STATE.encounterThreat = threat;
  RUN_STATE.encounterEnemyIds = enemyIds.slice(0, MAX_ENCOUNTER_ENEMIES);
}

export function clearCurrentEncounterEnemyIds(): void {
  previous = { ids: RUN_STATE.encounterEnemyIds, threat: RUN_STATE.encounterThreat ?? currentEncounterThreat() };
  delete RUN_STATE.encounterThreat;
  RUN_STATE.encounterEnemyIds = [];
}

export function saveRunVitals(
  playerHp: number,
  playerEp: number,
  playerOrgasmCount: number,
  playerEpReserveValue: number,
  playerEpDamageByPart: EpPartRecord,
  playerOrgasmByPart: EpPartRecord,
  playerRecentOrgasmByPart: EpPartRecord,
  playerStatuses: SavedStatus[] = [],
  playerStatusActiveTurns: Partial<Record<StatusEffect, number>> = {},
  target = RUN_STATE,
): void {
  target.playerHp = playerHp;
  target.playerEp = playerEp;
  target.playerOrgasmCount = playerOrgasmCount;
  target.playerEpReserveValue = playerEpReserveValue;
  target.playerEpDamageByPart = cloneEpPartRecord(playerEpDamageByPart);
  target.playerOrgasmByPart = cloneEpPartRecord(playerOrgasmByPart);
  target.playerRecentOrgasmByPart = cloneEpPartRecord(playerRecentOrgasmByPart);
  target.playerStatuses = [...playerStatuses];
  target.playerStatusActiveTurns = { ...playerStatusActiveTurns };
}

export function isMapBossBattle(): boolean {
  const j=RUN_STATE.map;
  return j?.phase==='battle' && j.graphs[j.key].depth===j.path.length-1;
}

export function currentEncounterThreat(): number {
  if (RUN_STATE.map) return RUN_STATE.encounterThreat ?? 0; // boss music uses the default selection
  return Math.min(5, RUN_STATE.battleIndex + 1);
}

export function advanceRunBattle(): void {
  clearCurrentEncounterEnemyIds();
  RUN_STATE.battleIndex += 1;
}
