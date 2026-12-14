import type { AttackAttribute, BattleEventContext, StatusDefinition, StatusEffect } from '../models/types';
import { statusUsesTurns } from '../models/statusCountUnit';

// D案「厚みのある鼓動」。数字は二拍目までの間隔（ミリ秒）。
const heartbeatFiles = (type: 'sigil' | 'blackLove') =>
  [160, 180, 200].map(gap => `${type}-smooth-${gap}`);
const sigilFiles = heartbeatFiles('sigil');

// assets/se のファイル名（拡張子なし）。重ねる技も同じ素材を共有する。
export const SE_FILES = {
  hover: 'hover-B-soft', confirm: 'ok-A', back: 'back-B', menu: 'open-A', endTurn: 'end-A2', turnStart: 'turnStart-A',
  tip: 'hover-D', log: 'open-B', galleryStep: 'hover-C-soft',
  controlOn: 'hover-C-soft', controlOff: 'hover-D',
  touchHead: 'heal-A', touchBody: 'cleanse-A', gruntSelect: 'fracture-C', machineSelect: 'deny-D',
  hideText: 'back-D', showText: 'ok-D', save: 'ok-C',
  draw: 'draw-A-soft', handHover: 'lift-A-soft', use: 'use-B', discard: 'discard-A-soft',
  vanish: 'vanish-A-soft', deny: 'deny-B',
  buff: 'buff-A', strongDebuff: 'shatter-A', debuff: 'shatter-C', miss: 'debuff-D',
  hpHeal: 'windChime-B', statusClear: 'sandBubble-B', blockGain: 'steelBlend-C',
  blockGuard: 'parry-B', blockBreak: 'fracture-B',
  strike: 'strike-B', crescent: 'use-C', slice: 'use-D',
  overflowA: 'epDrops-A', overflow: 'epDrops-C', overflowD: 'epDrops-D',
  sigil: sigilFiles, orgasmSigil: sigilFiles, blackLove: heartbeatFiles('blackLove'),
  love: 'love-A', loveMany: 'love-B',
  splat: 'mucus-A', body: 'mucus-B', acid: 'mucus-C', impact: 'mucus-D',
  fizz: 'aphrodisiacMucus-A', sweet: 'aphrodisiacMucus-B', thick: 'aphrodisiacMucus-C',
  magic: 'aphrodisiacMucus-D', squeeze: 'epDrops-B',
};

export type SoundEffect = keyof typeof SE_FILES;
type Layer = { sound: SoundEffect; delayMs?: number; gain?: number };
export type SoundCue = SoundEffect | readonly Layer[];

// 表示色だけでは分からないプラス効果。ピンクで表示する脱出・反撃もバフ音にする。
const statusSoundOverrides: Partial<Record<StatusEffect, SoundEffect>> = {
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

const commonSlime: Record<string, SoundCue> = {
  ramming: 'impact', mucus: 'fizz', jiggle: 'body',
  parasiteV: 'squeeze', parasiteA: 'squeeze', intrudedV: 'sweet', intrudedA: 'sweet',
};

// 行動IDで指定。複数の効果を順に処理する技でも、発音は行動ごとに一度。
const intentSounds: Record<string, Record<string, SoundCue>> = {
  slime: { ...commonSlime, acidOoze: 'acid', cling: 'acid' },
  aphrodisiacSlime: { ...commonSlime, aphrodisiacOoze: 'thick', cling: 'thick' },
  slimeColony: {
    ...commonSlime, intrudedM: 'sweet', doubleIntrusion: 'sweet',
    cover: [{ sound: 'impact' }, { sound: 'splat' }],
    doubleParasite: [{ sound: 'squeeze' }, { sound: 'squeeze', delayMs: 95, gain: 0.46 }],
    acidSea: [{ sound: 'fizz' }, { sound: 'acid', delayMs: 75, gain: 0.85 }],
  },
};
// クリックによる選択音。技と共用する場合も操作音の音量で鳴らす。
export const ENEMY_SELECTION_SOUNDS: Partial<Record<string, SoundCue>> = {
  grunt: 'gruntSelect',
  prologueGrunt: 'gruntSelect',
  slime: 'body',
  aphrodisiacSlime: 'sweet',
  slimeColony: intentSounds.slimeColony.acidSea,
  ForcedOrgasmMachine: 'machineSelect',
};

const failedIntentSounds: Record<string, Record<string, SoundCue>> = {
  slimeColony: { cover: 'magic' },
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
type Mix = { orgasmOnly?: boolean; group?: string; gapMs?: number; gain?: number; repeatGain?: number };
const hover: Mix = { group: 'hover', gapMs: 100, repeatGain: 0.75 };
export const SE_MIX: Partial<Record<SoundEffect, Mix>> = {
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
  splat: { gain: 0.74 }, body: { gain: 0.80 }, acid: { gain: 0.80 }, impact: { gain: 0.85 },
  fizz: { gain: 0.78 }, sweet: { gain: 0.85 }, thick: { gain: 0.75 }, magic: { gain: 0.84 }, squeeze: { gain: 0.76 },
  tip: { gapMs: 110, gain: 0.42 }, draw: { gain: 0.83, repeatGain: 0.59 },
  discard: { gain: 0.7, repeatGain: 0.44 }, vanish: { gain: 0.65, repeatGain: 0.38 },
  sigil: { group: 'sigil', gapMs: 180, gain: 1.65 },
  orgasmSigil: { group: 'sigil', gapMs: 420, orgasmOnly: true },
  overflowA: { group: 'drops', orgasmOnly: true, gapMs: 380, gain: 0.50 },
  overflow: { group: 'drops', orgasmOnly: true, gapMs: 380, gain: 0.32 },
  overflowD: { group: 'drops', orgasmOnly: true, gapMs: 380, gain: 0.46 },
  love: { group: 'hearts', gapMs: 110, gain: 0.64 },
  loveMany: { group: 'hearts', gapMs: 110, gain: 0.64 }, blackLove: { gapMs: 150, orgasmOnly: true },
};
