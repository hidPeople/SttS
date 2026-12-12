import type { EpDamagePart, PlayerEpDamageRecord, StatusEffect } from './types';

export interface SavedCardInstance {
  uid: string; cardId: string;
  generated?: boolean;
  copiedByRelic?: string;
  overrides?: import('./types').CardInstance['overrides'];
  choiceGrowth?: import('./types').CardInstance['choiceGrowth'];
  link?: { enemyIndex: number; status?: StatusEffect; variant: 'pullout' | 'purge' | 'wriggleFree' };
}
export interface DeckSnapshot {
  drawPile: SavedCardInstance[];
  hand: SavedCardInstance[];
  discardPile: SavedCardInstance[];
  exhaustedPile?: SavedCardInstance[]; // Older saves have no removed-card history.
  nextUid: number;
}

export interface CombatantSnapshot {
  hp: number;
  ep: number;
  block: number;
  statuses: [StatusEffect, number][];
}

export interface EnemySnapshot extends CombatantSnapshot {
  enemyId: string;
  intentIndex: number;
  intentUsage: [string, number][];
  inOrgasmAftershocks: boolean;
  hasForcedOrgasmAftershocksIntent: boolean;
  specialIntent?: { pool: string; index: number };
}

export interface PlayerBattleSnapshot extends CombatantSnapshot {
  energy: number;
  orgasmCount: number;
  orgasmsThisBattle: number;
  epDamageByPart: Record<EpDamagePart, number>;
  orgasmByPart: Record<EpDamagePart, number>;
  recentOrgasmByPart: Record<EpDamagePart, number>;
  statusActiveTurns: Partial<Record<StatusEffect, number>>;
  statusDrainCounts: [StatusEffect, number][];
  epDamageRecords: PlayerEpDamageRecord[];
  lastEpDamageParts: EpDamagePart[];
}

export interface BattleSceneSaveState {
  voiceTurn?: {paid:number; hpDamage:number; continuous?:StatusEffect; lastOralCard?:boolean};
  portraitMarks?: import('./portraitOverlay').PortraitMark[];
  statusRuntime?: import('./statusRuntime').StatusRuntimeSnapshot;
  shownTutorialTips?: string[];
  comboCounters?: Record<string, number>;
  rngState: number;
  turn: number;
  orgasmHistory: number[];
  isPlayerTurn: boolean;
  canEndTurn: boolean;
  selectedEnemyIndex: number;
  cardsPlayedThisTurn: number;
  playerOrgasmsThisCycle: number;
  playerEpReserveValue: number;
  completedTurnEvents: [number, number][];
  overlayStatusesThisTurn?: StatusEffect[];
  touchCounts: { dormantSigil: number; arousedSigil: number; body: number; head: number };
  player: PlayerBattleSnapshot;
  enemies: EnemySnapshot[];
  deck: DeckSnapshot;
}
