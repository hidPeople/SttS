import type { EpDamagePart, StatusEffect } from '../models/types';

type Label = { ja: string; en: string };
export interface MapEffect {
  heal?: number;
  ep?: number;
  epDamageParts?: EpDamagePart[];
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
    sidePool: ['pit', 'mire'], eventPool: ['altar', 'chest'], trapPool: ['mist', 'pool', 'needle'],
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

export interface MapTrap {
  name: Label;
  effect: MapEffect;
  message?: Label;
  animation: 'mist' | 'pool' | 'vine' | 'none';
  holdMs: number;
  coughDegrees?: number;
  wetMs?: number;
  fallMs?: number;
  sitMs?: number;
  riseMs?: number;
  tremor?: number;
}
export const MAP_TRAPS: Record<string, MapTrap> = {
  mist: { name: { ja: '媚毒の霧', en: 'Bewitching mist' }, effect: { status: 'TurnedOn', stacks: 1 },
    animation: 'mist', holdMs: 1050, coughDegrees: 21,
    message: { ja: '石の隙間から、甘い霧が噴き出した。\n口を覆ったときには、もう指先まで熱い。', en: 'Sweet mist hisses through the cracks. By the time she covers her mouth, even her fingertips are burning.' } },
  pool: { name: { ja: '媚薬の沼', en: 'Aphrodisiac pool' }, effect: { status: 'Aphrodisiac', stacks: 3 },
    animation: 'pool', holdMs: 340, wetMs: 850,
    message: { ja: '浅い水たまりだと思って踏み込んだ途端、腰まで沈み込んだ。\n肌にまとわりつく甘い液が、じわじわと身体を熱くしていく。', en: 'One step into what looked like a puddle sinks her to the waist. The sweet liquid clings to her skin, slowly warming her from head to toe.' } },
  // 旧セーブの道とマスが参照する ID は維持する。
  needle: { name: { ja: '触手の道', en: 'Tentacle path' }, effect: { ep: 6, epDamageParts: ['B', 'C'] },
    animation: 'vine', holdMs: 1150, fallMs: 245, sitMs: 925, riseMs: 770, tremor: 100,
    message: { ja: '石畳の隙間から伸びた触手が、手足に巻きついた。\n床にへたり込んだ今も、肌の上を何かが這う気がする。', en: 'Tendrils lash around her limbs. Even after she collapses on the stones, she can still feel them crawling over her skin.' } },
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
  healPercent: 30, epRetainedPercent: 50, purgeEpPercent: 150, purgePenalty: 10, removeCards: 2,
  stirMessage: { ja: '{part}を掻き回され、体内の{parasite}が激しく抵抗する。', en: 'As she probes her {part}, the {parasite} inside her fights back fiercely.' },
  pullSuccess: { ja: '指先に絡みついた{parasite}を、ひと思いに引き抜いた。\nようやく一匹、床に転がり落ちた。', en: 'With one sharp tug she pulls the {parasite} free. It drops to the floor.' },
  pullFailure: { ja: 'あと少しのところで指が滑った。\n{parasite}はまた身体の奥へと逃げ込んでしまった。', en: 'Her fingers slip just as she almost has it. The {parasite} wriggles back inside.' },
  pullTooDeep: { ja: '身体の奥深くに潜り込んだ{parasite}に、指先が届かない。\nそこでもぞりと身じろぎされるたび、甘い痺れに腰が浮いた。', en: 'The {parasite} has burrowed just beyond her reach. Each little stir sends a sweet shiver through her, lifting her hips.' },
  pullExhausted: { ja: '何度もイかされて、もう指にうまく力が入らない。\nようやく触れた{parasite}が、震える指の間をすり抜けた。', en: 'She’s come so many times she can barely curl her fingers. Just as she touches the {parasite}, it slips through her trembling grasp.' },
  pullLimit: { ja: 'イきすぎてもうこれ以上無理っ！！', en: "I've come too many times! I can't take any more!!" },
  sleepMessage: { ja: '扉の向こうの足音が遠ざかる。\n壁に背を預けたまま、ほんの少しだけ眠った。', en: 'The footsteps beyond the door faded. She dozed for a little while, her back against the wall.' },
  calmMessage: { ja: '物陰に身を寄せ、火照った身体を慰めた。\n息を整えながら、そっと廊下の様子をうかがう。', en: 'She soothed her flushed body in a sheltered corner. Catching her breath, she peers out into the corridor.' },
};

export const MAP_DISPLAY = {
  walkSpeed: 1, defocus: 3, fadeMs: 350, epRiseMs: 440, flashMs: 115,
  rewardHoldMs: 650, rewardFlightMs: 440, changeMs: 900,
  removeHoldMs: 560, removeVanishMs: 420,
  restEnterMs: 1050, restShiftMs: 520, restExitMs: 850, restPeakMs: 1450,
  restStrainPercent: 75, pokeStepPercent: 50, pokeSpeed: 1, weakWalkPercent: 100,
};
export const MAP_CUES: Record<string, Record<string, number>> = {
  grunt: { sword: 3, banner: 2 }, slime: { aqua: 2, foam: 1 },
  aphrodisiacSlime: { rose: 1, fizz: 2 }, slimeColony: { cluster: 1 },
};
