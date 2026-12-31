import type { StatusEffect } from '../models/types';

type Label = { ja: string; en: string };
export interface MapEffect {
  heal?: number;
  ep?: number;
  status?: StatusEffect;
  stacks?: number;
  card?: string;
  relic?: string;
}
export interface MapOption {
  name: Label;
  effect: MapEffect;
  conversation?: string;
  battle?: boolean;
}
export interface MapEvent {
  name: Label;
  conversation?: string;
  choices: MapOption[];
}
export interface MapSide {
  name: Label;
  offset: number;
  trap: number;
  reward: MapEffect;
  decline?: Omit<MapOption, 'battle'>;
}
export interface MapStage {
  name: Label;
  theme: 'cave' | 'gallows' | 'flood';
  boss: string[];
  sideBoss: string[];
  bossRewards: boolean;
  next?: number;
  depth: number;
  width: number;
  forks: number;
  branching: number;
  branchHelp: number;
  minimum: number;
  streak: number;
  battle: number;
  event: number;
  rest: number;
  trap: number;
  low: number;
  high: number;
  spread: number;
  entrances: number;
  mode: 'node' | 'mixed' | 'extra';
  gateFrom: number;
  gap: number;
  together: boolean;
  length: number;
  subBoss: boolean;
  stageEffects: boolean;
  sidePool: string[];
  eventPool: string[];
  trapPool: string[];
  road: number;
  safe: boolean;
  safeFirst: boolean;
  consecutive: boolean;
  layoutSight: number;
  kindSight: number;
  gateSight: number;
  dangerSight: number;
  cueSight: number;
  roadSight: number;
  revealTrap: boolean;
}

// 通常戦だけが危険度を使う。ボスは編成を直接指定。next を省略すると最終階。
export const MAP_STAGES: Record<number, MapStage> = {
  1: {
    name: { ja: '石牢の洞穴', en: 'Cavern Gaol' }, theme: 'cave',
    boss: ['slimeColony'], sideBoss: ['slimeColony'], bossRewards: true,
    depth: 12, width: 4, forks: 3, branching: 47, branchHelp: 80,
    minimum: 4, streak: 3, battle: 50, event: 25, rest: 15, trap: 10,
    low: 1, high: 7, spread: 1,
    entrances: 2, mode: 'node', gateFrom: 2, gap: 3, together: true, length: 4, subBoss: false, stageEffects: true,
    sidePool: ['pit', 'mire'], eventPool: ['altar', 'chest'], trapPool: ['mist', 'needle'],
    road: 15, safe: true, safeFirst: true, consecutive: false,
    layoutSight: -1, kindSight: -1, gateSight: -1, dangerSight: -1, cueSight: -1, roadSight: -1, revealTrap: false,
  },
};

export const MAP_SIDES: Record<string, MapSide> = {
  pit: {
    name: { ja: '地下闘技場', en: 'Underground Arena' }, offset: 1, trap: 0,
    reward: { relic: 'extremeYoga' },
    decline: { name: { ja: '入口の薬草を使う', en: 'Use the herbs at the gate' }, effect: { heal: 4 } },
  },
  mire: {
    name: { ja: '毒霧の回廊', en: 'Poison Corridor' }, offset: 0, trap: 30,
    reward: { card: 'crescentSlash' },
  },
};

export const MAP_TRAPS: Record<string, { name: Label; effect: MapEffect }> = {
  mist: { name: { ja: '媚薬の霧', en: 'Aphrodisiac mist' }, effect: { status: 'Aphrodisiac', stacks: 3 } },
  needle: { name: { ja: '刺激の罠', en: 'Stimulation trap' }, effect: { ep: 6 } },
};

export const MAP_EVENTS: Record<string, MapEvent> = {
  altar: { name: { ja: '古い祭壇', en: 'Ancient Altar' }, choices: [
    { name: { ja: '祈りを捧げる', en: 'Pray' }, effect: { heal: 8 } },
    { name: { ja: '剣技を学ぶ', en: 'Learn a sword technique' }, effect: { card: 'crescentSlash' } },
  ] },
  chest: { name: { ja: '封じられた宝箱', en: 'Sealed Chest' }, choices: [
    { name: { ja: '番人と戦う', en: 'Fight the guards' }, effect: {}, battle: true },
    { name: { ja: '立ち去る', en: 'Walk away' }, effect: {} },
  ] },
};

export const MAP_REST = {
  healPercent: 30, epRetainedPercent: 50, purgeEpPercent: 150, purgeChance: 50, removeCards: 2,
  sleepMessage: { ja: '外の様子を警戒しながら、少しだけ仮眠をとった。', en: 'She took a short nap, keeping an ear out for danger.' },
  calmMessage: { ja: '安全そうな部屋の隅で、火照った身体を慰めた。', en: 'She soothed her flushed body in a safe corner of the room.' },
};

export const MAP_DISPLAY = { walkSpeed: 1, defocus: 3, fadeMs: 350, epRiseMs: 440, flashMs: 115 };
export const MAP_CUES: Record<string, Record<string, number>> = {
  grunt: { sword: 3, banner: 2 }, slime: { aqua: 2, foam: 1 },
  aphrodisiacSlime: { rose: 1, fizz: 2 }, slimeColony: { cluster: 1 },
};
