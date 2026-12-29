import type { PlayerDefinition } from '../models/types';
import { text as l } from '../models/localization';

/** 全立ち絵に共通する縦横倍率。画像ごとの配置はcharacterPortraits.tsで設定。 */
export const PLAYER_PORTRAIT = { battleScale: 1 };

export const TURN_START_EP_RECOVERY: number = 1;
export const TURN_START_DRAW_COUNT: number = 5;

export const PLAYER_DEFINITION: PlayerDefinition = {
  id: 'Succubus',
  name: l('Succubus', 'サキュバス'),
  maxHp: 50,
  maxEp: 10,
  maxEnergy: 3,
  initialEpProgress: {
    A: { epDamage: 0, orgasmCount: 0 },
    B: { epDamage: 20, orgasmCount: 0 },
    C: { epDamage: 100, orgasmCount: 20 },
    V: { epDamage: 50, orgasmCount: 5 },
    M: { epDamage: 0, orgasmCount: 0 },
  },
  relics: ['succubusBlood', 'contractSigil'],
  startingDeckIds: [
    'strike',
    'handjob',
    'defend',
    'seduction',
    'crescentSlash',
    'titjob',
    'cowgirlRiding',
    'strike',
    'defend',
    'handjob',
    'blowjob',
    'strike',
    'defend',
    'crescentSlash',
    'seduction',
    'preparation',
    'rubOneOut',
    'meditation',
  ],
};
