import type { AttackAttribute, BattleEventContext, StatusDefinition, StatusEffect } from '../models/types';
import { statusUsesTurns } from '../models/statusCountUnit';

// D案「厚みのある鼓動」。数字は二拍目までの間隔（ミリ秒）。
const heartbeatFiles = (type: 'sigil' | 'blackLove') =>
  [160, 180, 200].map(gap => `${type}-smooth-${gap}`);
const sigilFiles = heartbeatFiles('sigil');

// assets/se のファイル名（拡張子なし）。重ねる技も同じ素材を共有する。
export const SE_FILES = {
  timeAbility: 'se_time_ability01', rewindClock: 'se_clock01_speedy',
  titleNeon: 'titleNeon-B', newGameStroke: 'hover-A-soft',
  hover: 'hover-B-soft', confirm: 'ok-A', back: 'back-B', menu: 'open-A', endTurn: 'end-A2', turnStart: 'turnStart-A',
  tip: 'hover-D', log: 'open-B', galleryStep: 'hover-C-soft',
  controlOn: 'hover-C-soft', controlOff: 'hover-D',
  touchHead: 'heal-A', touchBody: 'cleanse-A', gruntSelect: 'fracture-C',
  machineIdle: 'se_kezuru1', machinePiston: 'se_machine_idle',
  footsteps: 'se_ashioto01', walk: 'se_walk02', cellStep: 'se_step01', tvNoise: 'se_tv_za-za-',
  enemyRelease: ['wobbleWet-D-deep', 'adhereWet-C-deep', 'spitWet-C-deep', 'syrupWet-C-deep'],
  swallow: ['se_gokuri01', 'se_gokuri02'],
  hideText: 'back-D', showText: 'ok-D', save: 'ok-C',
  draw: 'draw-A-soft', handHover: 'lift-A-soft', use: 'use-B', discard: 'discard-A-soft',
  vanish: 'vanish-A-soft', deny: 'deny-B', queueCard: 'queueCard-B', unqueueCard: 'unqueueCard-B',
  buff: 'buff-A', strongDebuff: 'shatter-A', debuff: 'shatter-C', miss: 'debuff-D',
  hpHeal: 'windChime-B', statusClear: 'sandBubble-B', blockGain: 'steelBlend-C',
  blockGuard: 'parry-B', blockBreak: 'fracture-B',
  strike: 'strike-B', crescent: 'use-C', slice: 'use-D',
  overflowA: 'epDrops-A', overflow: 'epDrops-C', overflowD: 'epDrops-D',
  sigil: sigilFiles, orgasmSigil: sigilFiles, blackLove: heartbeatFiles('blackLove'),
  love: 'love-A', loveMany: 'love-B',
  fizz: 'aphrodisiacMucus-A', thick: 'aphrodisiacMucus-C', magic: 'aphrodisiacMucus-D',
  splash: 'pounceWet-A', waterBag: 'pounceWet-B', heavySplash: 'pounceWet-C',
  suction: 'adhereWet-D', spray: 'spitWet-D', acidFoam: 'corrodeWet-C', honey: 'syrupWet-D',
  deepSoak: 'soakWet-C', moltenFilm: 'syrupWet-C', slurp: 'soakWet-A',
  glide: 'slipWet-A', pushThrough: 'slipWet-C', spiral: 'slipWet-D',
  torrent: 'delugeWet-D', slimyRise: 'wobbleWet-D',
  waterWall: 'deluge-A', colonyCall: 'deluge-D', twinVortex: 'twin-B', boilingSea: 'surf-A',
  muffledSpray: 'spitWet-D-soft', muffledSuction: 'adhereWet-D-soft', muffledGurgle: 'gurgleWet-C-soft',
  wetThread: 'adhereWet-C', lowSuction: 'adhereWet-D-low', lowDoubleGulp: 'twinWet-D-low',
  twinSuction: 'twinWet-A', lowTwinSuction: 'twinWet-A-low',
  muffledDoubleGulp: 'twinWet-D-soft', deepDoubleGulp: 'twinWet-D-deep',
  smallPop: 'corrodeWet-A', wetPop: 'spitWet-A', stickyDrop: 'syrupWet-A', bouncingSplash: 'spitWet-B', wetWriggle: 'wobbleWet-C',
  gulpPop: 'gurgleWet-B', stickyFilm: 'adhereWet-A', lowMurmur: 'gurgleWet-A-low', squeak: 'wobbleWet-A',
  deepGurgle: 'gurgleWet-C-deep', risingSwirl: 'twinWet-B', muffledPush: 'slipWet-C-soft',
  slimeIntrusion: 'se_monster_voice03', slimeInfestation: 'se_monster_slime',
  slimeWet: ['se_kucha02', 'se_kucha03', 'se_kucha06', 'se_kucha07', 'se_kucha10', 'se_kucha11'],
};

export type SoundEffect = keyof typeof SE_FILES;
type Layer = { sound: SoundEffect; delayMs?: number; gain?: number; durationMs?: number };
export type SoundTake = SoundEffect | readonly Layer[];
export type SoundCue = SoundTake | { choices: readonly SoundTake[] };

// 4音目の余韻まで。5音目は約2.52秒から。
export const TURN_REWIND_SE: SoundTake = [{ sound: 'timeAbility' }, { sound: 'rewindClock', durationMs: 2250 }];

// 状態名の出現、効果の発動、新たな付着は別々のタイミングで鳴らす。
const slimeInfestations: StatusEffect[] = [
  'InfestedA_Slime', 'InfestedV_Slime', 'InfestedA_AphrodisiacSlime', 'InfestedV_AphrodisiacSlime',
];
// 付与前のダメージ演出中に行動音を繰り返す状態。付与音・発動音は別に設定する。
export const REPEAT_INTENT_UNTIL_APPLIED: readonly StatusEffect[] = slimeInfestations;
export const STATUS_TRIGGER_SOUNDS: Partial<Record<StatusEffect, SoundEffect>> =
  Object.fromEntries(slimeInfestations.map(id => [id, 'slimeWet']));
export const OVERLAY_SOUNDS: Partial<Record<string, SoundEffect>> = {
  slime_blue: 'slimeWet', slime_pink: 'slimeWet',
  slime_blue_tare: 'slimeWet', slime_pink_tare: 'slimeWet',
};

// 表示色だけでは分からないプラス効果と、専用の付与音。
const statusSoundOverrides: Partial<Record<StatusEffect, SoundEffect>> = {
  ...Object.fromEntries(slimeInfestations.map(id => [id, 'slimeInfestation'])),
  InsertV: 'wetThread', InsertA: 'lowSuction', InsertM: 'lowDoubleGulp',
  IntrudedA: 'slimeIntrusion', IntrudedV: 'slimeIntrusion', IntrudedM: 'slimeIntrusion',
  Escaping: 'buff',
  PleasureReflection: 'buff',
};

export function statusApplicationSound(
  id: StatusEffect,
  definition: StatusDefinition,
  tone: 'pink' | 'red' | 'blue',
): SoundEffect {
  const override = statusSoundOverrides[id];
  if (override) return override;
  if (definition.noticeLevel === 'important' || definition.enemyIntentOverride) return 'strongDebuff';
  if (tone === 'blue') return 'buff';
  return statusUsesTurns(definition) ? 'debuff' : 'strongDebuff';
}

const pair = (first: SoundEffect | Layer, second: SoundEffect, delayMs: number, gain = 0.46): SoundTake =>
  [typeof first === 'string' ? { sound: first } : first, { sound: second, delayMs, gain }];

// 解除時は敵の種類に関係なく、消える状態アイコンに合わせて鳴らす。
const intrusionRemoval = pair({ sound: 'muffledPush', gain: 0.62 }, 'splash', 468, 1);
export const STATUS_REMOVAL_SOUNDS: Partial<Record<StatusEffect, SoundCue>> = {
  InsertV: pair({ sound: 'gulpPop', gain: 0.59 }, 'stickyFilm', 260, 1),
  InsertA: pair({ sound: 'lowMurmur', gain: 0.66 }, 'squeak', 113, 1),
  InsertM: pair('deepGurgle', 'risingSwirl', 155, 0.87),
  IntrudedV: intrusionRemoval, IntrudedA: intrusionRemoval,
  IntrudedM: pair({ sound: 'muffledPush', gain: 0.62 }, 'gulpPop', 291, 1),
};

const parasite: SoundCue = { choices: ['twinVortex', 'deepSoak', 'moltenFilm'] };
const intrusion = pair('glide', 'pushThrough', 90);
const commonSlime: Record<string, SoundCue> = {
  ramming: pair('heavySplash', 'heavySplash', 155), mucus: 'fizz', jiggle: 'spray',
  parasiteV: parasite, parasiteA: parasite, intrudedV: intrusion, intrudedA: intrusion,
};

// 一つの技として鳴らす攻撃音。個々の打撃・ハート・同じ付与音は重ねない。
const gruntAttacks: Record<string, SoundCue> = {
  inOut: pair('muffledSpray', 'muffledSuction', 145, 0.50),
  irrumatio: 'muffledGurgle',
  insertV: 'wetThread', insertA: 'lowSuction',
  lustfulThrust: pair('twinSuction', 'lowTwinSuction', 301, 0.74),
  lustfulIrrumatio: pair('muffledDoubleGulp', 'deepDoubleGulp', 82, 1),
  fingering: { choices: [
    pair('smallPop', 'wetPop', 124, 1),
    pair('stickyDrop', 'stickyFilm', 124, 1),
    pair('bouncingSplash', 'stickyDrop', 108, 1),
    pair('wetWriggle', 'wetPop', 0, 1),
    pair('wetPop', 'smallPop', 144, 1),
    pair('stickyFilm', 'stickyDrop', 130, 1),
  ] },
};
const attackSounds: Record<string, Record<string, SoundCue>> = {
  grunt: gruntAttacks, prologueGrunt: gruntAttacks,
};
export function intentAttackSound(context?: Partial<BattleEventContext>): SoundCue | undefined {
  if (context?.source === 'enemyIntent' && context.sourceId && context.intent?.id) {
    return attackSounds[context.sourceId]?.[context.intent.id];
  }
}

// choices は再生ごとに1組を等確率で選び、組内の音は同じ時刻を基準に重ねる。
const intentSounds: Record<string, Record<string, SoundCue>> = {
  ...attackSounds,
  ForcedOrgasmMachine: { idling: 'machineIdle', forcedOrgasm: 'machinePiston' },
  slime: { ...commonSlime, acidOoze: 'acidFoam', cling: 'suction' },
  aphrodisiacSlime: { ...commonSlime, aphrodisiacOoze: 'thick', cling: 'honey' },
  slimeColony: {
    ...commonSlime,
    intrudedV: pair('glide', 'spiral', 95), intrudedA: pair('glide', 'spiral', 90),
    intrudedM: pair('slurp', 'spiral', 90), doubleIntrusion: pair('slurp', 'spiral', 90),
    cover: pair('waterWall', 'torrent', 95),
    doubleParasite: { choices: [
      pair('twinVortex', 'deepSoak', 333),
      pair('deepSoak', 'moltenFilm', 333),
      pair('moltenFilm', 'twinVortex', 333),
    ] },
    acidSea: 'boilingSea',
  },
};
// クリックによる選択音。技と共用する場合も操作音の音量で鳴らす。
export const ENEMY_SELECTION_SOUNDS: Partial<Record<string, SoundCue>> = {
  grunt: 'gruntSelect',
  prologueGrunt: 'gruntSelect',
  slime: 'waterBag',
  aphrodisiacSlime: pair('waterBag', 'splash', 249),
  slimeColony: pair('colonyCall', 'slimyRise', 0),
  ForcedOrgasmMachine: 'machineIdle',
};

const failedIntentSounds: Record<string, Record<string, SoundCue>> = {
  slimeColony: { cover: pair('waterWall', 'magic', 374) },
};
export function intentSound(enemyId: string, intentId: string | undefined, success: boolean): SoundCue | undefined {
  return intentId ? (success ? intentSounds : failedIntentSounds)[enemyId]?.[intentId] : undefined;
}

const CARD_IMPACTS: Record<string, Layer> = {
  strike: { sound: 'strike' },
  crescentSlash: { sound: 'crescent', delayMs: 102 },
};
const ENEMY_IMPACTS: Record<string, Layer> = {
  strike: { sound: 'strike' },
  slice: { sound: 'slice', delayMs: 110 },
};

// 攻撃音の開始から盾が受け止める音まで。攻撃に専用音しかない場合はスプライト開始から。
export const BLOCK_SOUND_GAP_MS: number = 100;

// スライムの粘液など、技の専用音がある場合は汎用のハート音を重ねない。
export function impactSound(attribute: AttackAttribute, context?: BattleEventContext): Layer | undefined {
  if (context?.source === 'enemyIntent') {
    if (context.sourceId && intentSound(context.sourceId, context.intent?.id, true)) return;
    if (ENEMY_IMPACTS[attribute]) return ENEMY_IMPACTS[attribute];
  }
  if (context?.source === 'card' && context.card && CARD_IMPACTS[context.card.id]) return CARD_IMPACTS[context.card.id];
  if (attribute === 'love' || attribute === 'blackLove') return { sound: attribute };
}

// 連打時の音量は直前に鳴った同種の音からの経過時間で決める。
export type IntentLoop = { startMs: number; endMs: number; crossfadeMs: number; fadeOutMs: number };
type Mix = { orgasmOnly?: boolean; group?: string; gapMs?: number; gain?: number; repeatGain?: number; intentLoop?: IntentLoop };
const hover: Mix = { group: 'hover', gapMs: 100, repeatGain: 0.75 };
export const SE_MIX: Partial<Record<SoundEffect, Mix>> = {
  newGameStroke: { gain: 0.83, repeatGain: 0.59, gapMs: 0 },
  hover, handHover: hover, galleryStep: { gapMs: 0, repeatGain: 0.8 },
  confirm: { gain: 0.30 }, back: { gain: 0.48 }, menu: { gain: 0.32 }, log: { gain: 0.40 },
  hideText: { gain: 0.42 }, showText: { gain: 0.48 }, save: { gain: 0.46 },
  controlOn: { repeatGain: 0.8 }, controlOff: { gain: 0.50 },
  touchHead: { gain: 0.74 }, touchBody: { gain: 0.74 },
  hpHeal: { gapMs: 150, repeatGain: 0.6 }, statusClear: { gapMs: 95, repeatGain: 0.65 },
  blockGain: { gapMs: 100, repeatGain: 0.7 },
  endTurn: { gain: 0.49 }, use: { gain: 0.37 }, deny: { gain: 0.55 },
  buff: { gain: 0.85 }, strongDebuff: { gain: 0.77 }, debuff: { gain: 0.77 },
  miss: { gapMs: 85, repeatGain: 0.6 },
  strike: { gain: 0.74 }, crescent: { gain: 0.61 }, slice: { gain: 0.62 },
  fizz: { gain: 0.78 }, thick: { gain: 0.75 }, magic: { gain: 0.84 },
  splash: { gain: 0.8 }, waterBag: { gain: 0.8 }, heavySplash: { gain: 0.8 },
  suction: { gain: 0.8 }, spray: { gain: 0.8 }, acidFoam: { gain: 0.8 }, honey: { gain: 0.8 },
  deepSoak: { gain: 0.8 }, moltenFilm: { gain: 0.8 }, slurp: { gain: 0.8 },
  glide: { gain: 0.8 }, pushThrough: { gain: 0.8 }, spiral: { gain: 0.8 },
  torrent: { gain: 0.8 }, slimyRise: { gain: 0.8 },
  waterWall: { gain: 0.79 }, colonyCall: { gain: 0.95 }, twinVortex: { gain: 0.77 }, boilingSea: { gain: 0.78 },
  // 持ち込み音源は合成音より大きいので、原音を維持して再生側で合わせる。
  timeAbility: { gain: 0.06 }, rewindClock: { gain: 0.11 },
  machineIdle: { gain: 0.86 },
  machinePiston: {
    gain: 0.094,
    // 技の処理中は原音の立ち上がり後、安定した駆動音だけを繰り返す。
    intentLoop: { startMs: 1090, endMs: 3040, crossfadeMs: 140, fadeOutMs: 160 },
  },
  footsteps: { gain: 0.12 }, walk: { gain: 0.22 }, cellStep: { gain: 0.12 }, tvNoise: { gain: 0.095 },
  muffledSpray: { gain: 0.8 }, muffledSuction: { gain: 0.8 }, muffledGurgle: { gain: 0.8 },
  wetThread: { gain: 0.8 }, lowSuction: { gain: 0.8 }, lowDoubleGulp: { gain: 0.8 },
  twinSuction: { gain: 0.8 }, lowTwinSuction: { gain: 0.8 },
  muffledDoubleGulp: { gain: 0.8 }, deepDoubleGulp: { gain: 0.8 },
  smallPop: { gain: 0.8 }, wetPop: { gain: 0.8 },
  stickyDrop: { gain: 0.8 }, bouncingSplash: { gain: 0.8 }, wetWriggle: { gain: 0.8 },
  gulpPop: { gain: 0.8 }, stickyFilm: { gain: 0.8 }, lowMurmur: { gain: 0.8 }, squeak: { gain: 0.8 },
  deepGurgle: { gain: 0.8 }, risingSwirl: { gain: 0.8 }, muffledPush: { gain: 0.8 },
  enemyRelease: { gain: 0.8, orgasmOnly: true },
  swallow: { gain: 0.234, orgasmOnly: true },
  slimeIntrusion: { gain: 0.085 }, slimeInfestation: { gain: 0.23 },
  slimeWet: { gain: 0.18, repeatGain: 0.65 },
  tip: { gapMs: 110, gain: 0.49 }, draw: { gain: 0.83, repeatGain: 0.59 },
  discard: { gain: 0.7, repeatGain: 0.44 }, vanish: { gain: 0.65, repeatGain: 0.38 },
  sigil: { group: 'sigil', gapMs: 180, gain: 1.65 },
  orgasmSigil: { group: 'sigil', gapMs: 420, orgasmOnly: true },
  overflowA: { group: 'drops', orgasmOnly: true, gapMs: 380, gain: 0.50 },
  overflow: { group: 'drops', orgasmOnly: true, gapMs: 380, gain: 0.32 },
  overflowD: { group: 'drops', orgasmOnly: true, gapMs: 380, gain: 0.46 },
  love: { group: 'hearts', gapMs: 110, gain: 0.64 },
  loveMany: { group: 'hearts', gapMs: 110, gain: 0.64 }, blackLove: { gapMs: 150, orgasmOnly: true },
};
