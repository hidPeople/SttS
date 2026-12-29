/** 切り替え先の会話ページに指定。時間はms、位置は画面左上からの0〜1比率。 */
export interface ConversationBackgroundTransition {
  type: 'cut' | 'crossfade' | 'radial' | 'flash' | 'pageTurn' | 'fade' | 'blink' | 'jaggedPan' | 'wake' | 'faint' | 'rewind'; // 即時交換／画像を重ねてフェード／円形ぼかし／連続白フラッシュ／横ページめくり／黒暗転／まばたき／下から走るギザギザ／目覚め／意識消失／時計の逆回転。
  delayMs?: number; // ページ開始から画像交換演出まで。振動の開始時刻には加算しない。
  rewindSound?: boolean; // 時戻しに発動音と時計音を同期。省略時は有効。
  duration?: number; // 背景の切り替え時間。0なら即時切り替え。振動とは独立。
  shakePattern?: 'smooth' | 'horizontal' | 'tremble' | 'bounce'; // 上下振動の軌道。省略時は従来の滑らかな振動。
  shakeStartMs?: number; // 切り替え開始から振動開始まで。省略時0。
  shakeDurationMs?: number; // 振動の長さ。省略または0なら振動なし。
  textDelayMs?: number; // ページ開始から本文を表示するまで。指定時はshowTextより優先。
  showText?: boolean; // 切り替え中も次ページのテキストを表示する。省略時true。
  originX?: number; // radialの中心X。0=左端、1=右端。
  originY?: number; // radialの中心Y。0=上端、1=下端。
  feather?: number; // radialの円半径に対するぼかし幅（0〜0.9）。
}

export const CONVERSATION_TRANSITIONS = {
  durations: { crossfade: 200, radial: 1800, flash: 1800, pageTurn: 700, fade: 650, blink: 800, jaggedPan: 320, wake: 1250, faint: 1600, rewind: 1950 },
  showText: true,
  originX: 0.5,
  originY: 0.5,
  feather: 0.16,
  maskResolution: 512, // 円形ぼかしの一時テクスチャ解像度。画像本体の解像度は変えない。
  pageFoldWidth: 38, // めくる端の影の幅px。
  pageFoldAlpha: 0.28,
  jaggedHeight: 54, // ギザギザの高低差（論理px）
  jaggedTeeth: 19, // 横方向の山の数
  wakeDarkAt: 0.4, // 完全に暗くなって画像を交換する時点（0〜1）
  wakeFeather: 180, // 目覚めの明暗の境界幅（論理px）
  trembleFrames: [
    { at: 0, y: 0 }, { at: 0.18, y: 12 }, { at: 0.32, y: -13 },
    { at: 0.39, y: -9 }, { at: 0.45, y: -13 }, { at: 0.51, y: -10 },
    { at: 0.56, y: -13 }, { at: 0.62, y: -11 }, { at: 0.68, y: -13 },
    { at: 0.87, y: 5 }, { at: 1, y: 0 },
  ],
  bounceFrames: [ // 接地と頂点の交互。接地で急に折り返す。
    { at: 0, y: 0 }, { at: 0.16, y: 13 }, { at: 0.36, y: -11 },
    { at: 0.56, y: 13 }, { at: 0.71, y: -5 }, { at: 0.86, y: 13 }, { at: 1, y: 0 },
  ],
  shakeFrames: [ // 振動時間に対する位置と論理px。下が正。
    { at: 0, y: 0 }, { at: 0.32, y: 12 }, { at: 0.51, y: -9 },
    { at: 0.7, y: 6 }, { at: 0.88, y: -3 }, { at: 1, y: 0 },
  ],
  flashSwitchAt: 0.7, // 長い白フラッシュの頂点で画像を交換。
  flashFrames: [ // 全体時間に対する位置と白さ。短い2回→一拍→長い1回。
    { at: 0, alpha: 0 }, { at: 0.04, alpha: 1 }, { at: 0.12, alpha: 0 },
    { at: 0.18, alpha: 1 }, { at: 0.26, alpha: 0 }, { at: 0.44, alpha: 0 },
    { at: 0.66, alpha: 1 }, { at: 0.76, alpha: 1 }, { at: 1, alpha: 0 },
  ],
};

// Back to front. Offsets use the original title artwork's pixel coordinates.
// Entrance scale factors are relative to each layer's full size.
export const SMOG_LAYERS = [
  { key: 'title-smog3', file: 'overlay/title_smog3.png', x: 52, y: -152, seconds: 150, startScale: 0.95, minScale: 0.90 },
  { key: 'title-smog2', file: 'overlay/title_smog2.png', x: 39, y: -117, seconds: 90, startScale: 0.98, minScale: 0.95 },
  { key: 'title-smog1', file: 'overlay/title_smog1.png', x: 8, y: -92, seconds: 60, startScale: 0.99, minScale: 0.98 },
];

export interface ConversationSmogSettings {
  anchorX?: number; // 3層共通の基準点（1280×720の画面座標）
  anchorY?: number;
  scale?: number; // 標準サイズに対する倍率
  mirrorX?: boolean; // タイトルと左右反対の配置
  delayMs?: number; // 表示開始までの待ち時間
  intervalMs?: number; // 手前から順に表示する間隔
  fadeMs?: number; // 各層が現れる時間
  shrinkMs?: number; // 収縮時間
  expandMs?: number; // 拡大時間
  exitDelayMs?: number; // 消去開始までの待ち時間
  exitIntervalMs?: number; // 奥から順に消す間隔
  exitFadeMs?: number; // 各層が消える時間
}

export const SMOG_DEFAULTS: Required<ConversationSmogSettings> = {
  anchorX: 640, anchorY: 360, scale: 1, mirrorX: true,
  delayMs: 0, intervalMs: 200, fadeMs: 300, shrinkMs: 300, expandMs: 480,
  exitDelayMs: 0, exitIntervalMs: 100, exitFadeMs: 100,
};

/** 切り替えと独立。時刻はすべてページ表示からのms。 */
export interface ConversationHeartbeat {
  tone?: 'sigil' | 'blackLove'; // 鼓動の余韻（既定）または沈む鼓動。
  intervalMs?: 160 | 180 | 200; // 第二拍までの間隔。省略時は周期ごとに抽選。
  sound?: boolean; // 周期ごとに心音を同期。省略時は有効。
  delayMs?: number;
  cycleMs?: number; // 二拍で1周期
  count?: number; // 0ならページ中継続
  zoom?: number; // 第一拍での拡大率（1.06で106%）
  blur?: number; // ピーク時のぼかし幅（px）
  vignette?: 'dark' | 'red' | 'pink' | 'white' | 'none';
}
export interface ConversationMotion {
  pattern: 'breath' | 'tremor' | 'thrust';
  target?: 'portrait' | 'background' | 'both'; // 省略時は立ち絵があれば立ち絵、なければ背景
  delayMs?: number;
  durationMs?: number; // 0ならページ中継続。省略は呼吸600ms、ランダム系は継続
  strength?: number; // 振幅倍率
}
export interface ConversationTint {
  type: 'damage' | 'pleasure';
  target?: 'portrait' | 'background' | 'both';
  delayMs?: number;
  count?: number;
  cycleMs?: number;
}
