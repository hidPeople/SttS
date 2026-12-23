import type { Rarity, EpDamagePart } from '../models/types';

export interface CardArtwork {
  focusX?: number; // カード中心に合わせる元画像のX座標px。省略時は画像中央。
  focusY?: number; // カード中心に合わせる元画像のY座標px。省略時は画像中央。
  scale?: number; // 元画像1pxをカード等倍時の何pxで描くか。正の値。省略時は領域を覆う倍率。
  offsetX?: number; // カード中心からの位置補正px。省略時0、反転前の右が正。flipX時は描画上の符号を反転。
  offsetY?: number; // カード中心からの位置補正px。省略時0、下が正。
  rotation?: number; // 時計回りの角度（度）。focus位置を回転中心とする。省略時0。
  flipX?: boolean; // 左右反転。省略時false。offsetXは描画時に符号反転。現在の切り抜きを鏡映する操作ではrotationも反転する。
  edgeMode?: 'shrink' | 'diffuse'; // 縮小ぼかし（省略時・shrink）は枠内の背景色へ、拡散ぼかし（diffuse）は周囲に広げた画像の色へなじませる。
  edgeFade?: number; // 画像の端を背景になじませる幅。カード等倍時px。省略時CARD_FRAME.imageEdgeFade、0でも拡散背景は残る。
}

export type CardArtworkSet = Record<string, CardArtwork>; // キーは戦闘ID、または戦闘ID+部位（normalV/prologueA等）。配置省略時は画像中央・自動倍率。
export type CardArtworkEntry = CardArtworkSet | string; // 配置一覧、または画像・全戦闘区分の配置を共有するCARD_ARTWORKの登録キー。

/** 部位別画像を使うカード。配列順は同じ戦闘区分内の代替画像の優先順。 */
export const CARD_ARTWORK_VARIANTS: Record<string, EpDamagePart[]> = {
  pullout: ['V', 'A', 'M'],
  purge: ['V', 'A', 'M'],
};

/** カードID → 戦闘ID → 配置。assets/image/card/カードID_戦闘ID.pngを自動検出。
 * 特殊戦闘用がなければnormal画像とnormal配置へ戻る。画像がなければ黒い背景。
 * プロローグ欄は初期デッキ・会話追加・敵との接続・状態異常による追加カードを含む。
 */
export const CARD_ARTWORK: Record<string, CardArtworkEntry> = {
  feverPiston: { normal: { offsetX: 0, offsetY: -33.5, rotation: 0, scale: 0.151, edgeFade: 40, edgeMode: 'diffuse' } },
  reprisal: { normal: { offsetX: -5, offsetY: -34, rotation: -4.5, scale: 0.163, edgeFade: 4, edgeMode: 'diffuse' } },
  reflexCaress: { normal: { offsetX: 2, offsetY: -23.5, rotation: 28.5, scale: 0.189, edgeFade: 4, edgeMode: 'diffuse' } },
  hazyPiston: { normal: { offsetX: 5.5, offsetY: -32, rotation: 20.2, scale: 0.185, edgeFade: 70 } },
  thornArmor: { normal: { offsetX: 3.5, offsetY: -6.5, rotation: -10.7, scale: 0.172, edgeFade: 3 } },
  countPrimes: { normal: { scale: 0.163, offsetX: 0, offsetY: -32.5, rotation: 0, edgeFade: 4, edgeMode: 'diffuse' } },
  sensitization: { normal: { offsetX: -5.5, offsetY: -10.5, rotation: 7.8, scale: 0.244, edgeFade: 6, edgeMode: 'diffuse' } },

  shrewd: { normal: { offsetX: 0, offsetY: -28.5, rotation: 0, scale: 0.171, edgeFade: 0 } },
  tidyUp: { normal: { offsetX: 0, offsetY: -31, rotation: 0, scale: 0.161, edgeFade: 6, edgeMode: 'diffuse' } },
  dozeOff: { normal: { offsetX: 4.5, offsetY: -21.5, rotation: -15.8, scale: 0.21, edgeMode: 'diffuse', edgeFade: 79 } },
  thrash: { normal: { offsetX: -4.5, offsetY: -23, rotation: 11.4, scale: 0.155, edgeMode: 'diffuse' } },
  bite: { normal: { offsetX: 0, offsetY: -31, rotation: 0, scale: 0.185, edgeMode: 'diffuse' } },
  succubusFluid: { normal: { offsetX: 9, offsetY: 6.5, rotation: 0, scale: 0.253, edgeFade: 0 } },
  adapt: { normal: { offsetX: 3, offsetY: -17, rotation: 0, scale: 0.189, edgeMode: 'diffuse' } },
  throwCards: { normal: { offsetX: -10, offsetY: -15, rotation: 0, scale: 0.202, edgeFade: 6, edgeMode: 'diffuse' } },
  projectileX: { normal: { offsetX: 0, offsetY: -29, rotation: 0, scale: 0.171, edgeMode: 'diffuse' } },

  strike: { normal: { offsetX: -1.5, offsetY: -10, rotation: 12, scale: 0.201, edgeMode: 'diffuse' }, prologue: { offsetX: 1, offsetY: -3.5, rotation: 0, scale: 0.171, edgeMode: 'diffuse' } },
  crescentSlash: { normal: { offsetX: -13, offsetY: 13.5, rotation: -32.9, scale: 0.24, edgeMode: 'diffuse' } },
  defend: { normal: { offsetX: -21, offsetY: -14.5, rotation: -27.8, scale: 0.278, flipX: true, edgeMode: 'diffuse' } },
  seduction: { normal: { offsetX: 1.5, offsetY: -21, rotation: -20.5, scale: 0.18, edgeMode: 'diffuse' }, prologue: { offsetX: -1.5, offsetY: -24.5, rotation: 17, scale: 0.171, edgeMode: 'diffuse' } },
  handjob: { normal: { offsetX: -8, offsetY: -23.5, rotation: -14, scale: 0.18, edgeMode: 'diffuse' }, prologue: { offsetX: -2, offsetY: 21, rotation: 13, scale: 0.251, edgeMode: 'diffuse' } },
  blowjob: { normal: { offsetX: -1.5, offsetY: -17.5, rotation: 10.7, scale: 0.185, edgeMode: 'diffuse' } },
  noHandsDeepthroat: { normal: { offsetX: -15, offsetY: -29.5, rotation: -2.9, scale: 0.142, edgeMode: 'diffuse', edgeFade: 3 } },
  titjob: { normal: { offsetX: 0.5, offsetY: -42.5, rotation: 0, scale: 0.172, edgeMode: 'diffuse' } },
  cowgirlRiding: { normal: { offsetX: 2.5, offsetY: -33.5, rotation: 18.3, scale: 0.151, edgeMode: 'diffuse' }, prologue: { offsetX: 0.5, offsetY: -35, rotation: -4, scale: 0.151, edgeFade: 4, edgeMode: 'diffuse' } },
  preparation: { normal: { offsetX: 0, offsetY: -31, rotation: 0, scale: 0.161, edgeMode: 'diffuse' } },
  rubOneOut: { normal: { offsetX: -2, offsetY: -25, rotation: -32.5, scale: 0.18, edgeMode: 'diffuse' }, prologue: { focusX: 500, focusY: 500, scale: 0.25, offsetX: 0, offsetY: -32.5, rotation: -22, edgeFade: 2 } },
  rubOne: 'rubOneOut',
  edging: { normal: { edgeMode: 'diffuse', scale: 0.18, offsetX: -5, offsetY: -16.5, rotation: 0, edgeFade: 1 } },
  meditation: { normal: { offsetX: -1, offsetY: -29, rotation: 0, scale: 0.171, edgeFade: 8, flipX: false, edgeMode: 'diffuse' } },
  purge: {
    normal: { offsetX: 0, offsetY: 0, rotation: 0 },
    normalV: { offsetX: 4, offsetY: -30, rotation: 24.5, scale: 0.176, edgeMode: 'diffuse' }, normalA: { offsetX: -8.5, offsetY: -28.5, rotation: -17.6, scale: 0.185, edgeMode: 'diffuse' }, normalM: { offsetX: 5, offsetY: 2.5, rotation: 0, scale: 0.197, edgeMode: 'diffuse' },
  },
  pullout: {
    normal: { offsetX: 0, offsetY: 0, rotation: 0 },
    normalV: { offsetX: 2, offsetY: -34, rotation: 6, scale: 0.172 }, normalA: { offsetX: -5, offsetY: -13.5, rotation: 14.7, scale: 0.223, edgeMode: 'diffuse' }, normalM: { offsetX: -15.5, offsetY: 17.5, rotation: -4.9, scale: 0.236, edgeMode: 'diffuse' },
    prologue: { offsetX: 0, offsetY: 0, rotation: 0 },
    prologueV: { offsetX: 0.5, offsetY: -24, rotation: -14, scale: 0.181, edgeMode: 'diffuse' }, prologueA: { offsetX: 0, offsetY: -11, rotation: 3, scale: 0.181, edgeFade: 6, edgeMode: 'diffuse' },
  },
  wriggleFree: { normal: { offsetX: 0.5, offsetY: -28, rotation: 0, scale: 0.159, edgeFade: 5, edgeMode: 'diffuse' } },
  faint: { normal: { offsetX: 2, offsetY: -13.5, rotation: 1.3, scale: 0.168, edgeFade: 62 }, prologue: { offsetX: 38, offsetY: 19, rotation: -7, scale: 0.281, edgeFade: 4 } },
  sharedSensation: { normal: { focusX: 610, focusY: 730, scale: 0.168, offsetX: 18, offsetY: 3, rotation: 0, edgeMode: 'diffuse' } },
  sensitivityTransfer: { normal: { offsetX: -1, offsetY: -27, rotation: 0, scale: 0.176, edgeMode: 'diffuse' } },
};

/** 枠の形状。幅はカード等倍時px。画像と外枠飾りは同じ中心を使う。 */
export const CARD_FRAME = {
  cornerRadius: 7,
  rimWidth: 5,
  decorationWidth: 2,
  background: 0x151923,
  imageEdgeFade: 12,
  textureResolution: 3, // 枠・画像用の内部描画倍率。正の整数。文字の解像度設定とは独立。
};

export interface CardRarityFinish {
  base: number; // 0xRRGGBB。
  shadow: number; // 暗い部分。0xRRGGBB。
  highlight: number; // 光沢部分。0xRRGGBB。同色にすると単色になる。
}

export const CARD_RARITY_FINISH: Record<Rarity, CardRarityFinish> = {
  starter: { base: 0x343840, shadow: 0x252830, highlight: 0x444952 },
  common: { base: 0x343840, shadow: 0x252830, highlight: 0x444952 },
  uncommon: { base: 0x899bb6, shadow: 0x4e617f, highlight: 0xd9e6f7 },
  rare: { base: 0xc39b45, shadow: 0x7d591e, highlight: 0xffeab3 },
  event: { base: 0xd4d5d8, shadow: 0xb0b3b9, highlight: 0xf0f0f1 },
};
