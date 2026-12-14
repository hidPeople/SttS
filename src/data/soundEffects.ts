import type { AttackAttribute, BattleEventContext } from '../models/types';

// assets/se のファイル名（拡張子なし）。重ねる技も同じ素材を共有する。
export const SE_FILES = {
  hover: 'hover-B-soft', confirm: 'ok-A', back: 'back-B', menu: 'open-A', endTurn: 'end-A2',
  tip: 'hover-D', log: 'open-B',
  draw: 'draw-A-soft', handHover: 'lift-A-soft', use: 'use-B', discard: 'discard-A-soft',
  vanish: 'vanish-A-soft', deny: 'deny-B',
  strike: 'strike-B', crescent: 'use-C', slice: 'use-D',
  overflow: 'epDrops-C', sigil: 'sigil-H', love: 'love-A', blackLove: 'blackLove-A',
  splat: 'mucus-A', body: 'mucus-B', acid: 'mucus-C', impact: 'mucus-D',
  fizz: 'aphrodisiacMucus-A', sweet: 'aphrodisiacMucus-B', thick: 'aphrodisiacMucus-C',
  magic: 'aphrodisiacMucus-D', squeeze: 'epDrops-B',
};

export type SoundEffect = keyof typeof SE_FILES;
type Layer = { sound: SoundEffect; delayMs?: number; gain?: number };
export type SoundCue = SoundEffect | readonly Layer[];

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
  slice: { sound: 'slice', delayMs: 241 },
};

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
type Mix = { group?: string; gapMs?: number; gain?: number; repeatGain?: number };
const hover: Mix = { group: 'hover', gapMs: 100, repeatGain: 0.75 };
export const SE_MIX: Partial<Record<SoundEffect, Mix>> = {
  hover, handHover: hover,
  tip: { gapMs: 110 }, draw: { gain: 0.83, repeatGain: 0.59 },
  discard: { gain: 0.7, repeatGain: 0.44 }, vanish: { repeatGain: 0.38 },
  sigil: { gapMs: 420 }, overflow: { gapMs: 380 },
  love: { gapMs: 110 }, blackLove: { gapMs: 150 },
};
