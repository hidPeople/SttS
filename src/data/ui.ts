/** 敵の行動予告のダメージ数値色。プレイヤーへの攻撃・敵自身への自傷で共通。 */
export const ENEMY_INTENT_COLORS = {
  hpDamage: '#f5715f', // ダメージ（赤）。#RRGGBB形式。
  epDamage: '#ec7af0', // 快感値（ピンク）。#RRGGBB形式。
};

/** 敵の行動予告。対象・表示要素別の文字サイズ（カード等倍と同じ論理px）。 */
export const ENEMY_INTENT_TEXT = {
  fontSize: 18, // 行動名
  numberFontSize: 24, // プレイヤーへのダメージ
  epFontSize: 20, // プレイヤーへの快感値（+を含む）
  selfLabelFontSize: 14, // self
  selfHpFontSize: 24, // 敵自身のダメージ
  selfEpFontSize: 20, // 敵自身の快感値（+を含む）
  separatorFontSize: 18, // ダメージと快感値の区切り
  bracketFontSize: 20, // selfの括弧
};

export interface CrayonAnimationConfig {
  redrawDuration: number; // 描き替え全体の秒数。0で即時切替、0以上。Ctrl早送りの対象。
}

export const CRAYON_ANIMATION: CrayonAnimationConfig = {
  redrawDuration: 0.25,
};

/** 手札の背面で流れるターン表示。速度は論理px/秒。正で右、負で左、0で停止。 */
export const HAND_BACKGROUND = {
  backPlayerColor: '#4e7cc1',
  backEnemyColor: '#ca6873',
  backAlpha: 0.85, // 奥の煙の不透明度（0～1）
  frontPlayerColor: '#173d78',
  frontEnemyColor: '#7b1f2a',
  frontAlpha: 1, // 手前の煙の不透明度（0～1）
  turnFadeMs: 380, // 画面左端から右端までの色の切り替え時間。0で即時。
  backSpeed: -18, // 左右反転した奥の煙
  frontSpeed: 34, // 手前の煙
  backHeight: 210, // 画面下端からの奥の煙の高さ（論理px）
  frontHeight: 180, // 画面下端からの手前の煙の高さ（論理px）
  solidHeight: 0, // 各層の不透明度を掛ける前に、画面下端の透けをなくす高さ（論理px）
};

/** 使用可能な手札がない時のEnd Turn背景。画像再生成なしの乗算Tint。 */
export const END_TURN_PROMPT = {
  cycleDuration: 1500, // 元の色→濃い色→元の色の1周期ms。正の値。Ctrl早送り対象。
  minBrightness: 0.75, // 最も濃い時の明るさ。0～1（1で色変化なし）。文字色は変えない。
};

/** 手札ホバーの3段階拡大。選択中の段階は端末のユーザー設定に保存。 */
export const CARD_HOVER = {
  nonTargetAlpha: 0.6, // 自動で対象が決まる手札のホバー中、対象外の敵本体に掛ける不透明度（0～1）。
  scales: [1.12, 1.24, 1.36], // 小・中・大の3個。正の倍率、昇順。
  bottomY: 695, // 小サイズ時のホバーカード下端座標px。
  bottomYStep: 7, // サイズが1段階上がるごとの下端Y加算px。小:+0、中:+1倍、大:+2倍。
  resizeDuration: 280, // ホイールによるサイズ切替ms。Ctrl早送り対象。
  overshoot: 1, // 拡大時Back easingの戻り具合。0で超過なし。
  crowdingStartCount: 6, // この枚数を超えた分だけホバーカードを左へ寄せる。
  leftShiftPerCard: 5, // 超過1枚ごとの左寄せpx。小では0、中～大で比例。
};

/** 山札・捨て札の詳細と、手札長押しの共通拡大表示。 */
export const CARD_INSPECTION = {
  detailScale: 1.8, // 一覧詳細の通常カードに対する倍率。正の値。
  holdScale: 2.16, // 手札長押し表示の通常カードに対する倍率。正の値。
  detailX: 1070, detailY: 382, // 一覧右側の詳細カード中心座標px。
  progressStartMs: 400, // 円形進捗の表示開始と短押しの上限。実時間ms。
  openMs: 1000, // 拡大までの長押し時間。progressStartMsより大きい実時間ms。Ctrl非対象。
  progressRadius: 22, progressWidth: 8, // マウス周囲の進捗の半径・線幅px。
  progressColor: 0xffffff, progressAlpha: 0.5, // 進捗色0xRRGGBB、不透明度0～1。
  progressShadow: { color: 0x000000, alpha: 0.35, spread: 0, blur: 3, offsetX: 2, offsetY: 2 }, // 進捗背面の影。色0xRRGGBB、不透明度0～1、線の広がり・ぼかし範囲・位置補正px。
  shadeAlpha: 0.55, // 拡大表示の背面暗転。不透明度0～1。
};

/** 表示時だけの軽い平滑化。元画像や配置は変更しない。 */
export const PLAYER_PORTRAIT_RENDERING = {
  transitionDuration: 200, // 立ち絵切替の合計時間ms。前半で新画像をフェードイン、後半で旧画像をフェードアウト。ホバー安定待ち後に開始。0で即時。Ctrl早送り対象。
  smoothingPixels: 0.1, // WebGL表示時の平滑化幅px。0で無効。大きいほどぼける。
};

/** 戦闘待機中の立ち絵。時間は実時間ms、振幅は立ち絵レイヤ内px。 */
export const PORTRAIT_IDLE_MOTION = {
  breathPeriodMs: 4100, breathHeight: 2.2,
  accentMinIntervalMs: 2200, accentMaxIntervalMs: 4700,
  connectionDistance: 5, aftershockDistance: 3,
  aftershockMaxRateStacks: 10, aftershockMaxRate: 3,
  heldMaxRatePercent: 200, // 我慢値が最大EPの何%で余韻の最大頻度になるか
  enemyConnectionDistance: 6, connectionLeadMs: 100,
};

export interface CardTextResolutionPoint {
  cardScale: number; // カードの表示倍率。通常手札の160×232を1とする。
  resolution: number; // HDでの文字の内部描画倍率。1以上、小数可。
  fhdResolution?: number; // フルHD時の倍率。省略するとHDの1.5倍。
}

export interface CardTextRenderingConfig {
  scaleResolutions: CardTextResolutionPoint[]; // 最も近いcardScaleの解像度を使用。配列順は不問。
}

export const CARD_TEXT_RENDERING: CardTextRenderingConfig = {
  scaleResolutions: [
    { cardScale: 0.74, resolution: 1, fhdResolution: 1.5 }, // 山札・捨て札の一覧。
    { cardScale: 1, resolution: 1.4, fhdResolution: 2.1 }, // 通常手札。
    { cardScale: 1.12, resolution: 1.5, fhdResolution: 2.25 }, // ホバー中の手札。
    { cardScale: 1.48, resolution: 3, fhdResolution: 4.5 }, // 一覧右側の拡大表示。
  ],
};

/** 選択時の輪郭の外側への光。時間はms、Ctrl早送り対象。 */
export const SELECTION_GLOW = {
  card: {
    usableColor: 0x65baff, // 使用可能なカード。
    unusableColor: 0xff666f, // エナジー不足・使用条件不成立。
    spread: 14, // カード等倍時の外側への広がりpx。
    maxAlpha: 0.6, // 発光の最も強い時の不透明度（0～1）。
    minAlpha: 0.15, // 脈動の谷の不透明度（0～maxAlpha）。
    dimmedMultiplier: 0.7, // 透過カードの光を追加で弱める倍率（0～1）。カードの透過もそのまま適用。
    pulseDuration: 1400, // 弱まり、再び強まる1周期。正のms。
  },
  enemy: {
    color: 0xffdf91, // レティクルに合わせた淡い金色。
    spread: 6, // 輪郭の外側への広がりpx。正の値。
    strength: 2, // 外側発光の強さ。0で無効。
    riseDuration: 90, // 光が外側へ広がる時間。正のms。
    fadeDuration: 260, // 光が完全に消えるまでの時間。正のms。
  },
};

/** Relic row placement. */
export const RELIC_HUD_LAYOUT: { x: number; y: number; iconSize: number } = {
  x: 386, y: 24, iconSize: 34,
};

/** The player portrait starts at the bottom of this status icon row. */
export const PLAYER_STATUS_HUD_LAYOUT: { x: number; y: number; iconSize: number } = {
  x: 30, y: 118, iconSize: 32,
};

/** Portrait-only tint pulses. Durations are milliseconds; opacity is never changed. */
export const PLAYER_PORTRAIT_FLASH = {
  damageColor: 0xffdddd, // 通常の乗算Tint。白塗りにはしない。
  damageCycleDuration: 160, // 被ダメージの点滅1周期（ms）。
  damageFlashCount: 2, // 被ダメージの点滅回数。
  orgasmColor: 0xffc9e3, // 絶頂時の淡いピンク。
  tintRatio: 0.45, // 1周期のうち色を付ける割合（0より大きく1未満）。残りは元の画像。
  maxTintDuration: 72, // 色を付ける時間の上限（ms）。連続絶頂では周期に比例して短縮。
};

/** マウス操作の安定待ち。Ctrl早送りでは短縮しない。 */
export const PLAYER_PORTRAIT_HOVER = {
  delayMs: 100, // ホバー開始・解除の判定が連続して続く必要がある実時間ms。0で即時。
};

/** 自動Tipsの初回表示。ページ送り時には繰り返さない。 */
export const TUTORIAL_TIP_PRESENTATION = {
  fadeInDuration: 500, // 背景の暗転にかける時間ms。Ctrl早送り対象。0で即時。
  inputLockDuration: 500, // 表示後のページ送り・終了を禁止する実時間ms。Ctrlでは短縮しない。
};

/** 状態異常とレリック共通の横の隙間。状態異常は列数、レリックは設定ボタンまでの空き幅で折り返す。単位px。 */
export const ICON_HUD_LAYOUT = {
  gap: 2,
  statusColumns: 8,
  statusRowGap: 14, // 上にはみ出す個数表示と前の行が重ならない余白。
  enemyStatusSize: 32,
};

/** 状態異常・レリック共通のアイコン描画。個別の文字と背景色は各定義のiconText/iconColorが優先。 */
export const ICON_APPEARANCE = {
  Status: { fallbackColor: 0x526075, borderColor: 0xffffff, borderAlpha: 0.68, fontSize: 15, compactFontSize: 13 },
  Relic: { fallbackColor: 0x6f4f2d, borderColor: 0xf1c27d, borderAlpha: 0.9, fontSize: 13, compactFontSize: 13 },
  borderWidth: 2, // 代替表示の枠線幅px。画像表示時は枠線と背景を隠す。
  textColor: '#ffffff',
  fallbackTextLength: 2, // iconText省略時の文字数。レリックは名称、状態異常はIDから取得。
  compactCountThreshold: 9, // スタック数がこの値を超えるとcompactFontSizeを使用。
  maxDisplayedStacks: 99, // 状態異常のスタック表示上限。
  imageCountStrokeColor: '#000000', imageCountStrokeWidth: 3,
  statusCounter: { offsetX: 0, offsetY: 0, fontSize: 12, stackPrefix: '×', turnPrefix: 'T' }, // 右端をアイコン右端に揃え、上方向に半分はみ出す。補正px。
  relicGlow: { color: 0xffffff, spread: 2, angularSamples: 16, idleStrength: 0.55, activeStrength: 1.2 }, // spreadは通常アイコン表示時のpx（拡大に追従）。angularSamplesはキャッシュ生成時の方向数（8以上、4の倍数へ切上げ）。
  relicActivation: { scale: 1.22, growDuration: 140, glowRiseDuration: 100, glowHoldDuration: 120, glowFadeDuration: 140, shrinkDuration: 140 }, // 拡大→発光→減光→縮小。時間ms、Ctrl早送り対象。
  relicCounter: { offsetX: 12, offsetY: 11, fontSize: 11, textColor: '#ffffff', backgroundColor: '#1f2329' },
  relicRewardSize: 42, relicRewardFontSize: 14, // 報酬候補内のアイコンサイズと代替文字サイズpx。
};

/** 採用済み「流体リボン」HUD。色は#RRGGBB、時間はms、寸法は論理px。 */
export const RIBBON_HUD = {
  resolution: 2, // Canvas内部解像度。1以上。画像は生成済みCanvasを更新して再利用。
  fps: 30, // 液面・雫の描画頻度。正数。ゲーム内時間はCtrl早送りに追従。
  nameGap: 5, // 名前本文の下端からHPゲージ本体上端までの間隔px（外側の筆跡を除く）。
  hpColors: ['#168744', '#52cb78', '#c7f3cb'], // 暗部・基色・ハイライト。
  lowHpColors: ['#9b3048', '#d94a56', '#ffc3cb'],
  epColors: ['#b43b9c', '#e975c0', '#ffc4e9'],
  // EPバー汚れ（内側）。付着した翌ターンまで濃さを維持し、以降2回フェードして戦闘中は残す。
  epResidue: {
    fresh: .18, faded: .11, faint: .06, fadeMs: 1500, dropSpacing: 16, dropFollow: .5,
    flareChance: .2, // 途中から左右に広がって下端まで流れる液跡の割合。
  },
  // EPバー汚れ（黒枠）。中央に寄り切れない雫は次の膨張まで残る。
  epRim: {
    appearMs: 230, fallMs: 300, outward: 3.5, travel: [.14, .32], height: [2.2, 4.1],
  },
  // EP中央の片側の変位px。振幅1での値。両端と数値、入力領域は固定。
  epFlex: {
    frame: 1.4, frameContraction: 1.55, liquid: 3.5,
    idleMin: .07, idleMax: .29, idleSpread: 1.8,
    idleTempo: { slow: 1.4, fast: .9, fastBpm: 170 }, // BPMに応じて指標別の振幅を線形に減衰。170以上は下限で固定。
    idleVariation: .30, // 拍ごとに縦の収縮と右への伸びを同じ割合で最大30%弱める。
    rise: .74, tremor: .22, tremorPeriod: 135, resetDuration: 85,
    flashDip: .38, firstEjection: .72, betweenEjections: .24,
  },
  reserveColors: ['#9476ae', '#423453', '#6a497e'],
  blockColors: ['#d5e5ff', '#779bea', '#415aa0'],
  retainedBlockColors: ['#e5c8ef', '#ad73bb', '#734780'], // EPと快感値下限の中間の紫。
  retainedBlockRelicIds: ['livingClothes'], // 所持中、ゲージ・盾・数値を紫系にするレリックID。
  blockTextColor: '#12293f', retainedBlockTextColor: '#442153',
  blockRowHeight: 6, blockRowGap: 1, blockTopOffset: -1, shieldOffsetX: -8,
  blockDuration: 200, blockBreakDuration: 220, // ブロック値補間とHUD盾の破壊。追加待機はしない。
  enemyReleaseDuration: 1400, // 放出速度の基準ms。先頭待機を省いてMAX到達時開始。
  enemyPulses: [{ start: .13, end: .35, remaining: .48 }, { start: .59, end: .88, remaining: 0 }],
  enemyEjection: { streamCount: 12, streamWidth: 4, dropletCount: 36, dropletRadius: 2, reach: 60, spread: 23 },
  playerDrain: {
    minDuration: 800, // 点滅が短くても溢れ演出を流す最低時間ms。戦闘処理は待たない。
    fallDistance: 65, outletCount: 4, rightBias: 2.5,
    delay: [0, .28], cycle: [.58, .91], radius: [3.2, 4.7], drift: [-1.8, 1.8], // 最小・最大。delay/cycleは溢れ演出全体に対する比率、その他px。
  },
};
