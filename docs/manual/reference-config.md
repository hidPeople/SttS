# 設定定数リファレンス

[マニュアル目次](README.md) / [入力型](reference-types.md)

src/dataの公開設定を列挙します。登録データの本文・現在値は掲載せず、キーと値の契約を記載します。値を変更するときはリンク先のソースを編集してください。必須は設定オブジェクト自体に対する型の要求です。

## types.ts

[src/models/types.ts](../../src/models/types.ts) ／ [意味・単位・手順](effects.md)

### EP_DAMAGE_PARTS

識別子の契約（現在のバランス設定ではありません）:

~~~ts
['A', 'B', 'C', 'V', 'M'] as const
~~~

### FLAVOR_EVENTS

識別子の契約（現在のバランス設定ではありません）:

~~~ts
{
  Battle: {
    Won: 'battle.won',
    PlayerTurnStart: 'battle.playerTurnStart',
    EnemyTurnStart: 'battle.enemyTurnStart',
    ContinuousOrgasms: 'battle.continuousOrgasms',
    PlayerEpDamageQuote: 'battle.playerEpDamageQuote',
    PlayerEpDamageUnfelt: 'battle.playerEpDamageUnfelt',
    PlayerOrgasmAfterglow: 'battle.playerOrgasmAfterglow',
    PlayerOrgasmFirstQuote: 'battle.playerOrgasmFirstQuote',
    FirstHoldRelease: 'battle.firstHoldRelease',
    PlayerOrgasmFatalQuote: 'battle.playerOrgasmFatalQuote',
    PlayerOrgasmFirst: 'battle.playerOrgasmFirst',
    PlayerOrgasmRepeatQuote: 'battle.playerOrgasmRepeatQuote',
    PlayerOrgasmRepeat: 'battle.playerOrgasmRepeat',
    EnemyOrgasm: 'battle.enemyOrgasm',
    HeldEpDecay: 'battle.heldEpDecay',
    AftershocksAfterConsumption: 'battle.aftershocksAfterConsumption',
    SensitivityLevelUp: 'battle.sensitivityLevelUp',
    PortraitSigilTouch: 'battle.portraitSigilTouch',
    PortraitBodyTouch: 'battle.portraitBodyTouch',
    PortraitHeadTouch: 'battle.portraitHeadTouch',
  },
  Card: {
    Hover: 'card.hover',
    Play: 'card.play',
    Resolved: 'card.resolved', // カード本体・派生効果・絶頂・除去処理の完了後。flavorValueのplayerCummed / enemyCummedは今回の実績（真偽値）。
    PurgeFailed: 'card.purgeFailed',
    RejectEnergy: 'card.rejectEnergy',
    RejectBound: 'card.rejectBound',
    RejectCraving: 'card.rejectCraving',
    RejectCondition: 'card.rejectCondition',
  },
  Effect: {
    Trigger: 'effect.trigger',
    ChanceSuccess: 'effect.chanceSuccess',
    ChanceFailure: 'effect.chanceFailure',
    RandomAmountMin: 'effect.randomAmountMin',
    RandomAmountMax: 'effect.randomAmountMax',
    RandomAmountOther: 'effect.randomAmountOther',
    AddCardToHand: 'effect.addCardToHand',
    DrawCards: 'effect.drawCards',
    DiscardHand: 'effect.discardHand',
    SetEpReserveRatio: 'effect.setEpReserveRatio',
    SetEpReserve: 'effect.setEpReserve',
    SetEp: 'effect.setEp',
    SetEpRatio: 'effect.setEpRatio',
    RetainBlock: 'effect.retainBlock',
    EpReserveHeal: 'effect.epReserveHeal',
    EnergyChange: 'effect.energyChange',
    HpHeal: 'effect.hpHeal',
    EpHeal: 'effect.epHeal',
    BlockGain: 'effect.blockGain',
    HpDamage: 'effect.hpDamage',
    EpDamage: 'effect.epDamage',
    HpDrain: 'effect.hpDrain',
  },
  Status: {
    Trigger: 'status.trigger',
    Apply: 'status.apply',
    ApplyImportant: 'status.applyImportant',
    Infest: 'status.infest',
    ApplyMiss: 'status.applyMiss',
    Change: 'status.change',
    ChangeImportant: 'status.changeImportant',
    Remove: 'status.remove',
    EnergyRecoveryBlocked: 'status.energyRecoveryBlocked',
    EpDamageOverridden: 'status.epDamageOverridden',
  },
  Relic: {
    Trigger: 'relic.trigger',
  },
  Enemy: {
    Intent: 'enemy.intent',
    IntentWarning: 'enemy.intentWarning',
    IntentFallback: 'enemy.intentFallback',
    IntentFailed: 'enemy.intentFailed',
    OrgasmAftershocksOverload: 'enemy.orgasmAftershocksOverload',
    DeathHpDamage: 'enemy.deathHpDamage',
    DeathHpDrain: 'enemy.deathHpDrain',
  },
} as const
~~~

### EFFECT_TIMINGS

識別子の契約（現在のバランス設定ではありません）:

~~~ts
{
  Passive: 'passive',
  BattleStart: 'battleStart',
  MapStageStart: 'mapStageStart',
  MapMove: 'mapMove',
  MapBattle: 'mapBattle',
  MapEventEnd: 'mapEventEnd',
  MapRest: 'mapRest',
  MapSideEnter: 'mapSideEnter',
  MapSideExit: 'mapSideExit',
  TurnStart: 'turnStart',
  EnemyOrgasm: 'enemyOrgasm',
  PlayerOrgasm: 'playerOrgasm',
  PlayerOrgasmRecovered: 'playerOrgasmRecovered',
  DamageCalculation: 'damageCalculation',
  EnemyDamaged: 'enemyDamaged',
  CardDrawn: 'cardDrawn',
  BlockGained: 'blockGained',
  PurgePlayed: 'purgePlayed',
  StatusApplied: 'statusApplied',
  PlayerActionStart: 'playerActionStart',
} as const
~~~

## baseVoice.ts

[src/data/baseVoice.ts](../../src/data/baseVoice.ts) ／ [意味・単位・手順](audio.md)

### FAINTED_BASE_VOICE

型: <code>string</code>

### BASE_VOICE_PROFILES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### weights

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>desire</code> | 必須 | <code>number[]</code> |  |
| <code>turnedOn</code> | 必須 | <code>number</code> |  |
| <code>blendGain</code> | 必須 | <code>number</code> |  |
| <code>blendLimit</code> | 必須 | <code>number</code> |  |
| <code>desireLoudness</code> | 必須 | <code>number</code> |  |
| <code>epBreath</code> | 必須 | <code>number</code> |  |
| <code>epBonus</code> | 必須 | <code>number[]</code> |  |
| <code>floorBonus</code> | 必須 | <code>number[]</code> |  |
| <code>after</code> | 必須 | <code>number[]</code> |  |
| <code>chain</code> | 必須 | <code>number[]</code> |  |
| <code>chainMotion</code> | 必須 | <code>number[]</code> |  |
| <code>chainSecond</code> | 必須 | <code>number[]</code> |  |
| <code>chainResidual</code> | 必須 | <code>number[]</code> |  |
| <code>insertion</code> | 必須 | <code>number</code> |  |
| <code>intrusion</code> | 必須 | <code>number</code> |  |
| <code>parasiteCap</code> | 必須 | <code>number</code> |  |
| <code>parasiteHalf</code> | 必須 | <code>number</code> |  |
| <code>starvation</code> | 必須 | <code>{ base: number[]; desireGain: number; afterBonus: number; max: number; bpm: number[]; }</code> |  |
| <code>starvation.base</code> | 親を設定時必須 | <code>number[]</code> |  |
| <code>starvation.desireGain</code> | 親を設定時必須 | <code>number</code> |  |
| <code>starvation.afterBonus</code> | 親を設定時必須 | <code>number</code> |  |
| <code>starvation.max</code> | 親を設定時必須 | <code>number</code> |  |
| <code>starvation.bpm</code> | 親を設定時必須 | <code>number[]</code> |  |

### oralProfiles

型: <code>number[][]</code>

### afters

型: <code>number[]</code>

### epThresholds

型: <code>number[]</code>

### reserves

型: <code>number[]</code>

## battlePresentation.ts

[src/data/battlePresentation.ts](../../src/data/battlePresentation.ts) ／ [意味・単位・手順](presentation.md)

### BATTLE_BACKGROUNDS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>fallback</code> | 必須 | <code>string</code> | assets/image/background内のファイル名。未設定のステージで使用。 |
| <code>stages</code> | 必須 | <code>Record&lt;number, string&gt;</code> | ステージ番号 → 背景ファイル名。 |
| <code>events</code> | 必須 | <code>Record&lt;string, string&gt;</code> | イベント戦闘ID → 背景ファイル名。ステージ設定より優先。 |

### BATTLE_ENTRANCE

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>playerDuration</code> | 必須 | <code>number</code> | 横方向に1回転しながらフェードインする時間ms。0で即時。 |
| <code>enemyDuration</code> | 必須 | <code>number</code> | 敵1体を下から描画する時間ms。0で即時。 |
| <code>nextEnemyProgress</code> | 必須 | <code>number</code> | 前の敵がこの割合まで現れたら次を開始。0〜1。 |
| <code>enemyOrder</code> | 必須 | <code>Record&lt;number, number[]&gt;</code> | 敵数 → 左から数えた0始まりの登場順。未設定は左から順。 |

### BATTLE_ACTION_TIMING

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>minStartIntervalMs</code> | 必須 | <code>number</code> | 敵の行動開始から次の敵の行動開始までの最低間隔（ms）。全行動共通。0で追加待機なし。 |

## bgm.ts

[src/data/bgm.ts](../../src/data/bgm.ts) ／ [意味・単位・手順](audio.md)

### BGM_TRACKS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### BGM_BINDINGS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>title</code> | 必須 | <code>string &#124; null</code> |  |
| <code>battleDefault</code> | 必須 | <code>string &#124; null</code> |  |
| <code>battleThreats</code> | 必須 | <code>Record&lt;number, string &#124; null&gt;</code> |  |
| <code>stageBattles</code> | 必須 | <code>Record&lt;number, Record&lt;number, string &#124; null&gt;&gt;</code> | ステージ別の脅威度指定。共通設定より優先。 |
| <code>stageRoutes</code> | 必須 | <code>Record&lt;number, string &#124; null&gt;</code> | 道中画面用。未指定時は現在曲を継続。 |
| <code>eventBattles</code> | 必須 | <code>Record&lt;string, string &#124; null&gt;</code> |  |
| <code>conversations</code> | 必須 | <code>Record&lt;string, string &#124; null&gt;</code> | 会話開始時の曲。ページのbgm指定が優先。 |

### AUDIO_SETTINGS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>defaultMaster</code> | 必須 | <code>number</code> |  |
| <code>defaultBgmBaseVolume</code> | 必須 | <code>number</code> | 1/9。ユーザー音量を掛ける前の基準。 |
| <code>defaultBgm</code> | 必須 | <code>number</code> |  |
| <code>defaultVoice</code> | 必須 | <code>number</code> |  |
| <code>defaultSe</code> | 必須 | <code>number</code> |  |
| <code>pauseOnBlur</code> | 必須 | <code>boolean</code> |  |
| <code>maxVolume</code> | 必須 | <code>number</code> |  |
| <code>fadeOutSeconds</code> | 必須 | <code>number</code> |  |
| <code>retryCount</code> | 必須 | <code>number</code> | 初回とは別の再試行回数。 |
| <code>retryDelayMs</code> | 必須 | <code>number</code> |  |
| <code>loadTimeoutMs</code> | 必須 | <code>number</code> |  |

## blockPresentation.ts

[src/data/blockPresentation.ts](../../src/data/blockPresentation.ts) ／ [意味・単位・手順](presentation.md)

### BLOCK_PRESENTATION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>gainDuration</code> | 必須 | <code>number</code> | 付与時の金属化と2回の反射の合計。 |
| <code>guardDuration</code> | 必須 | <code>number</code> | 完全防御時の1回の反射。 |
| <code>guardShieldDuration</code> | 必須 | <code>number</code> | 完全防御時の盾・衝撃リング・火花が消えるまでの時間。 |
| <code>breakLeadDuration</code> | 必須 | <code>number</code> | 盾に亀裂が入ってからダメージ演出へ移るまで。 |
| <code>fragmentDuration</code> | 必須 | <code>number</code> | 破片が散って消える時間。ダメージ演出と並行。 |
| <code>gainSilver</code> | 必須 | <code>number</code> | 元画像を銀色に寄せる強さ（0～1）。 |
| <code>guardSilver</code> | 必須 | <code>number</code> |  |
| <code>reflectionStrength</code> | 必須 | <code>number</code> | 反射光の強さ（0～1）。 |
| <code>reflectionWidth</code> | 必須 | <code>number</code> | 表示範囲に対する反射帯の幅。 |
| <code>reflectionSlant</code> | 必須 | <code>number</code> | 反射帯の傾き。 |
| <code>shieldSize</code> | 必須 | <code>number</code> | 盾の半幅px。立ち絵の配置・大きさに依存しない。 |
| <code>shieldFill</code> | 必須 | <code>number</code> |  |
| <code>shieldEdge</code> | 必須 | <code>number</code> |  |
| <code>highlight</code> | 必須 | <code>number</code> |  |
| <code>shieldFillAlpha</code> | 必須 | <code>number</code> |  |
| <code>edgeWidth</code> | 必須 | <code>number</code> |  |
| <code>riseCount</code> | 必須 | <code>number</code> | 付与時の細い上昇光の本数。 |
| <code>riseDistance</code> | 必須 | <code>number</code> |  |
| <code>depth</code> | 必須 | <code>number</code> |  |

## bodyParts.ts

[src/data/bodyParts.ts](../../src/data/bodyParts.ts) ／ [意味・単位・手順](effects.md)

### BODY_PART_ALIASES

型: <code>readonly ["AI", "VI", "N", "b", "MI", "U"]</code>

### BODY_PART_TOKENS

型: <code>readonly ["A", "B", "C", "V", "M", "AI", "VI", "N", "b", "MI", "U"]</code>

### BODY_PART_STAT_PART

構造: <code>Record&lt;BodyPartToken, EpDamagePart&gt;</code>

値の詳細: [BodyPartToken](reference-types.md#bodyparttoken) / [EpDamagePart](reference-types.md#epdamagepart)

### BODY_PART_NAMES

構造: <code>BodyPartNameConfig[]</code>

値の詳細: [BodyPartNameConfig](reference-types.md#bodypartnameconfig)

### BODY_PART_DEFAULT_NAMES

構造: <code>BodyPartDefaultNameConfig[]</code>

値の詳細: [BodyPartDefaultNameConfig](reference-types.md#bodypartdefaultnameconfig)

### BODY_PART_MENU_NAMES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>M</code> | 必須 | <code>LocalizedText</code> |  |
| <code>V</code> | 必須 | <code>LocalizedText</code> |  |
| <code>A</code> | 必須 | <code>LocalizedText</code> |  |
| <code>B</code> | 必須 | <code>LocalizedText</code> |  |
| <code>C</code> | 必須 | <code>LocalizedText</code> |  |

## cardAppearance.ts

[src/data/cardAppearance.ts](../../src/data/cardAppearance.ts) ／ [意味・単位・手順](assets.md)

### CARD_ARTWORK_VARIANTS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### CARD_ARTWORK

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### CARD_FRAME

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>cornerRadius</code> | 必須 | <code>number</code> |  |
| <code>rimWidth</code> | 必須 | <code>number</code> |  |
| <code>decorationWidth</code> | 必須 | <code>number</code> |  |
| <code>background</code> | 必須 | <code>number</code> |  |
| <code>imageEdgeFade</code> | 必須 | <code>number</code> |  |
| <code>textureResolution</code> | 必須 | <code>number</code> | 枠・画像用の内部描画倍率。正の整数。文字の解像度設定とは独立。 |

### CARD_RARITY_FINISH

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>starter</code> | 必須 | <code>CardRarityFinish</code> |  |
| <code>common</code> | 必須 | <code>CardRarityFinish</code> |  |
| <code>uncommon</code> | 必須 | <code>CardRarityFinish</code> |  |
| <code>rare</code> | 必須 | <code>CardRarityFinish</code> |  |
| <code>event</code> | 必須 | <code>CardRarityFinish</code> |  |

## cardCategories.ts

[src/data/cardCategories.ts](../../src/data/cardCategories.ts) ／ [意味・単位・手順](cards.md)

### CARD_CATEGORY_COLORS

構造: <code>Record&lt;ColoredCardCategory, number&gt;</code>

値の詳細: [ColoredCardCategory](reference-types.md#coloredcardcategory)

### CARD_CATEGORY_NAMES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>attack</code> | 必須 | <code>LocalizedText</code> |  |
| <code>utility</code> | 必須 | <code>LocalizedText</code> |  |
| <code>caress</code> | 必須 | <code>LocalizedText</code> |  |
| <code>lust</code> | 必須 | <code>LocalizedText</code> |  |
| <code>physiology</code> | 必須 | <code>LocalizedText</code> |  |
| <code>remedy</code> | 必須 | <code>LocalizedText</code> |  |
| <code>noMotion</code> | 必須 | <code>LocalizedText</code> |  |

## cardTacticsUi.ts

[src/data/cardTacticsUi.ts](../../src/data/cardTacticsUi.ts) ／ [意味・単位・手順](cards.md)

### CARD_TACTICS_UI

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>returnFromDiscard</code> | 必須 | <code>{ x: number; y: number; duration: number; stagger: number; arc: number; angle: number; }</code> | 捨て札からの回収。座標px・時間ms。 |
| <code>returnFromDiscard.x</code> | 親を設定時必須 | <code>number</code> |  |
| <code>returnFromDiscard.y</code> | 親を設定時必須 | <code>number</code> |  |
| <code>returnFromDiscard.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>returnFromDiscard.stagger</code> | 親を設定時必須 | <code>number</code> |  |
| <code>returnFromDiscard.arc</code> | 親を設定時必須 | <code>number</code> |  |
| <code>returnFromDiscard.angle</code> | 親を設定時必須 | <code>number</code> |  |
| <code>depth</code> | 必須 | <code>number</code> |  |
| <code>shadeAlpha</code> | 必須 | <code>number</code> |  |
| <code>revealDuration</code> | 必須 | <code>number</code> |  |
| <code>revealStagger</code> | 必須 | <code>number</code> |  |
| <code>transformOutDuration</code> | 必須 | <code>number</code> |  |
| <code>transformInDuration</code> | 必須 | <code>number</code> |  |
| <code>inspectScale</code> | 必須 | <code>number</code> |  |
| <code>slotScale</code> | 必須 | <code>number</code> |  |
| <code>inspectGroupGap</code> | 必須 | <code>number</code> | 手札取得枠と捨て札枠の追加間隔px。 |
| <code>takeColor</code> | 必須 | <code>number</code> |  |
| <code>discardColor</code> | 必須 | <code>number</code> |  |
| <code>selectedColor</code> | 必須 | <code>number</code> |  |
| <code>selectedAlpha</code> | 必須 | <code>number</code> | 手札除外選択中の常時点灯。 |
| <code>queuedColor</code> | 必須 | <code>number</code> | 使用予約中のカードの発光と順番の文字色。 |
| <code>confirm</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>inspect</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>take</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>discard</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>retain</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>exhaust</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>choose</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>growthNext</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>growthFixed</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |

## cardText.ts

[src/data/cardText.ts](../../src/data/cardText.ts) ／ [意味・単位・手順](cards.md)

### TIP_PLAIN_PHRASES

型: <code>string[]</code>

### CARD_SYSTEM_TERMS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>epHold</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>epHold.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>epHold.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>pleasureFloor</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>pleasureFloor.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>pleasureFloor.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>charmActions</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>charmActions.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>charmActions.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>bindingActions</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>bindingActions.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>bindingActions.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>multipleOrgasmStates</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>multipleOrgasmStates.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>multipleOrgasmStates.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>Aroused</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>Aroused.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>Aroused.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>insertion</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>insertion.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>insertion.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>intrusion</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>intrusion.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>intrusion.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>mucosalContact</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>mucosalContact.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>mucosalContact.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>cardCategory</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>cardCategory.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>cardCategory.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>arousalLevel</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>arousalLevel.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>arousalLevel.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>block</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>block.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>block.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>noMotion</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>noMotion.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>noMotion.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>temporary</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>temporary.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>temporary.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>vanish</code> | 必須 | <code>{ name: LocalizedText; description: LocalizedText; }</code> |  |
| <code>vanish.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>vanish.description</code> | 親を設定時必須 | <code>LocalizedText</code> |  |

### CARD_SYSTEM_TERM_COLOR

型: <code>string</code>

### CARD_BLOCK_CARRY_DESCRIPTION

型: <code>LocalizedText</code>

### CARD_TEXT_TARGETS

構造: <code>Record&lt;EffectTarget, LocalizedText&gt;</code>

値の詳細: [EffectTarget](reference-types.md#effecttarget) / [LocalizedText](reference-types.md#localizedtext)

### ENEMY_STATUS_TARGETS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>player</code> | 必須 | <code>LocalizedText</code> |  |
| <code>self</code> | 必須 | <code>LocalizedText</code> |  |
| <code>selectedEnemy</code> | 必須 | <code>LocalizedText</code> |  |
| <code>triggerEnemy</code> | 必須 | <code>LocalizedText</code> |  |
| <code>allEnemies</code> | 必須 | <code>LocalizedText</code> |  |

### ENEMY_STATUS_TIMINGS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>passive</code> | 必須 | <code>LocalizedText</code> |  |
| <code>battleStart</code> | 必須 | <code>LocalizedText</code> |  |
| <code>mapStageStart</code> | 必須 | <code>LocalizedText</code> |  |
| <code>mapMove</code> | 必須 | <code>LocalizedText</code> |  |
| <code>mapBattle</code> | 必須 | <code>LocalizedText</code> |  |
| <code>mapEventEnd</code> | 必須 | <code>LocalizedText</code> |  |
| <code>mapRest</code> | 必須 | <code>LocalizedText</code> |  |
| <code>mapSideEnter</code> | 必須 | <code>LocalizedText</code> |  |
| <code>mapSideExit</code> | 必須 | <code>LocalizedText</code> |  |
| <code>turnStart</code> | 必須 | <code>LocalizedText</code> |  |
| <code>enemyOrgasm</code> | 必須 | <code>LocalizedText</code> |  |
| <code>playerOrgasm</code> | 必須 | <code>LocalizedText</code> |  |
| <code>playerOrgasmRecovered</code> | 必須 | <code>LocalizedText</code> |  |
| <code>damageCalculation</code> | 必須 | <code>LocalizedText</code> |  |
| <code>enemyDamaged</code> | 必須 | <code>LocalizedText</code> |  |
| <code>cardDrawn</code> | 必須 | <code>LocalizedText</code> |  |
| <code>blockGained</code> | 必須 | <code>LocalizedText</code> |  |
| <code>purgePlayed</code> | 必須 | <code>LocalizedText</code> |  |
| <code>statusApplied</code> | 必須 | <code>LocalizedText</code> |  |
| <code>playerActionStart</code> | 必須 | <code>LocalizedText</code> |  |

### CARD_VALUE_BASES

構造: <code>Record&lt;EffectPercentOf &#124; EpRatioBase, LocalizedText&gt;</code>

値の詳細: [EffectPercentOf](reference-types.md#effectpercentof) / [EpRatioBase](reference-types.md#epratiobase) / [LocalizedText](reference-types.md#localizedtext)

### CARD_EFFECT_TEXT

構造: <code>Record&lt;EffectKind, LocalizedText&gt;</code>

値の詳細: [EffectKind](reference-types.md#effectkind) / [LocalizedText](reference-types.md#localizedtext)

### CARD_TEXT_PHRASES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>holdIfPeak</code> | 必須 | <code>LocalizedText</code> |  |
| <code>pleasurePercent</code> | 必須 | <code>LocalizedText</code> |  |
| <code>connectedTarget</code> | 必須 | <code>LocalizedText</code> |  |
| <code>sharedStatusTarget</code> | 必須 | <code>LocalizedText</code> |  |
| <code>blockToHpDamageAmount</code> | 必須 | <code>LocalizedText</code> |  |
| <code>noPlayerOrgasm</code> | 必須 | <code>LocalizedText</code> |  |
| <code>arousalGain</code> | 必須 | <code>LocalizedText</code> |  |
| <code>recallFromDiscard</code> | 必須 | <code>LocalizedText</code> |  |
| <code>groupedConnectionRequired</code> | 必須 | <code>LocalizedText</code> |  |
| <code>clearEnemyConnections</code> | 必須 | <code>LocalizedText</code> |  |
| <code>connectionRequired</code> | 必須 | <code>LocalizedText</code> |  |
| <code>connectionFallback</code> | 必須 | <code>LocalizedText</code> |  |
| <code>allConnections</code> | 必須 | <code>LocalizedText</code> |  |
| <code>eachTarget</code> | 必須 | <code>LocalizedText</code> |  |
| <code>repeat</code> | 必須 | <code>LocalizedText</code> |  |
| <code>fractionalSelfEpDamage</code> | 必須 | <code>LocalizedText</code> |  |
| <code>keywordSeparator</code> | 必須 | <code>LocalizedText</code> |  |
| <code>random</code> | 必須 | <code>LocalizedText</code> |  |
| <code>percent</code> | 必須 | <code>LocalizedText</code> |  |
| <code>chance</code> | 必須 | <code>LocalizedText</code> |  |
| <code>turnOnly</code> | 必須 | <code>LocalizedText</code> |  |
| <code>probability</code> | 必須 | <code>LocalizedText</code> |  |
| <code>repetitions</code> | 必須 | <code>LocalizedText</code> |  |
| <code>supplement</code> | 必須 | <code>LocalizedText</code> |  |
| <code>turnStart</code> | 必須 | <code>LocalizedText</code> |  |
| <code>condition</code> | 必須 | <code>LocalizedText</code> |  |
| <code>energyGain</code> | 必須 | <code>LocalizedText</code> |  |
| <code>energyLoss</code> | 必須 | <code>LocalizedText</code> |  |

### CARD_CONDITION_NAMES

構造: <code>Record&lt;ConditionKind, LocalizedText&gt;</code>

値の詳細: [ConditionKind](reference-types.md#conditionkind) / [LocalizedText](reference-types.md#localizedtext)

### CARD_CONDITION_OPERATORS

構造: <code>Record&lt;ConditionOperator, LocalizedText&gt;</code>

値の詳細: [ConditionOperator](reference-types.md#conditionoperator) / [LocalizedText](reference-types.md#localizedtext)

### CARD_BOOLEAN_CONDITIONS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>block</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>status</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>relic</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>enemyTrait</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>enemyHasBindingAction</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>enemyOrgasmAftershocks</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>hasEp</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>enemyHasEIntents</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>bodyPartStatus</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>activeCardSelfEpPart</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>playerState</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>cardsPlayedThisTurn</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>intentUsageCount</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>playerOrgasmsThisBattle</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>flavorValue</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>purgeCausedOrgasm</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>purgeWillCauseOrgasm</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>isPlayerTurn</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>hp</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>hpPercent</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>ep</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>epPercent</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |
| <code>aliveEnemyCount</code> | 任意 | <code>{ yes: LocalizedText; no: LocalizedText; } &#124; undefined</code> |  |

## cards.ts

[src/data/cards.ts](../../src/data/cards.ts) ／ [意味・単位・手順](cards.md)

### CARD_DEFINITIONS

構造: <code>Record&lt;string, CardDefinition&gt;</code>

追加する1件は [CardDefinitionInput](reference-types.md#carddefinitioninput)。内部CardDefinitionの集計値は入力しません。

## characterPortraits.ts

[src/data/characterPortraits.ts](../../src/data/characterPortraits.ts) ／ [意味・単位・手順](assets.md)

### DEFAULT_PORTRAIT_EP_POINTS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>M</code> | 必須 | <code>PortraitPoint</code> |  |
| <code>M.x</code> | 親を設定時必須 | <code>number</code> | 画像左端0、右端1。画像の実寸や表示倍率に依存しない座標。 |
| <code>M.y</code> | 親を設定時必須 | <code>number</code> | 画像上端0、下端1。 |
| <code>V</code> | 必須 | <code>PortraitPoint</code> |  |
| <code>V.x</code> | 親を設定時必須 | <code>number</code> | 画像左端0、右端1。画像の実寸や表示倍率に依存しない座標。 |
| <code>V.y</code> | 親を設定時必須 | <code>number</code> | 画像上端0、下端1。 |
| <code>A</code> | 必須 | <code>PortraitPoint</code> |  |
| <code>A.x</code> | 親を設定時必須 | <code>number</code> | 画像左端0、右端1。画像の実寸や表示倍率に依存しない座標。 |
| <code>A.y</code> | 親を設定時必須 | <code>number</code> | 画像上端0、下端1。 |
| <code>B</code> | 必須 | <code>PortraitPoint</code> |  |
| <code>B.x</code> | 親を設定時必須 | <code>number</code> | 画像左端0、右端1。画像の実寸や表示倍率に依存しない座標。 |
| <code>B.y</code> | 親を設定時必須 | <code>number</code> | 画像上端0、下端1。 |
| <code>C</code> | 必須 | <code>PortraitPoint</code> |  |
| <code>C.x</code> | 親を設定時必須 | <code>number</code> | 画像左端0、右端1。画像の実寸や表示倍率に依存しない座標。 |
| <code>C.y</code> | 親を設定時必須 | <code>number</code> | 画像上端0、下端1。 |

### CHARACTER_IMAGE_DIRECTORY

型: <code>string</code>

### CHARACTER_IMAGE_EXTENSION

型: <code>string</code>

### DEFAULT_CHARACTER_PLACEMENT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>displayHeight</code> | 必須 | <code>number</code> | 倍率1での高さ。幅は画像の比率から計算。 |
| <code>offsetX</code> | 任意 | <code>number &#124; undefined</code> |  |
| <code>offsetY</code> | 任意 | <code>number &#124; undefined</code> |  |
| <code>epPoints</code> | 任意 | <code>Partial&lt;Record&lt;PortraitEpPointKey, PortraitPoint&gt;&gt; &#124; undefined</code> | 部位別EP演出位置。B1/B2はBの2点。省略した部位はDEFAULT_PORTRAIT_EP_POINTS。 |
| <code>sigilPoint</code> | 任意 | <code>PortraitPoint &#124; undefined</code> | 淫紋演出位置。省略時は演出なし（チュートリアルなど）。 |

### CHARACTER_PORTRAIT_CARD_ALIASES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### CHARACTER_PORTRAITS

構造: <code>Record&lt;string, CharacterPortraitPlacement &#124; string&gt;</code>

値の詳細: [CharacterPortraitPlacement](reference-types.md#characterportraitplacement)

## conversationAppearance.ts

[src/data/conversationAppearance.ts](../../src/data/conversationAppearance.ts) ／ [意味・単位・手順](presentation.md)

### CONVERSATION_THEMES

構造: <code>Record&lt;ConversationDesign, ConversationTheme&gt;</code>

値の詳細: [ConversationDesign](reference-types.md#conversationdesign) / [ConversationTheme](reference-types.md#conversationtheme)

### CONVERSATION_APPEARANCE

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>design</code> | 必須 | <code>ConversationDesign</code> |  |
| <code>backgroundOpacity</code> | 必須 | <code>number</code> |  |
| <code>showDesignSelector</code> | 必須 | <code>boolean</code> |  |

### NOVEL_AUTO

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>baseMs</code> | 必須 | <code>number</code> |  |
| <code>perCharacterMs</code> | 必須 | <code>number</code> | 重み付き1文字あたりの追加待ち時間。 |
| <code>latinWeight</code> | 必須 | <code>number</code> |  |
| <code>japaneseWeight</code> | 必須 | <code>number</code> |  |

## conversationTransitions.ts

[src/data/conversationTransitions.ts](../../src/data/conversationTransitions.ts) ／ [意味・単位・手順](events.md)

### CONVERSATION_TRANSITIONS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>durations</code> | 必須 | <code>{ crossfade: number; radial: number; flash: number; pageTurn: number; fade: number; blink: number; jaggedPan: number; wake: number; faint: number; rewind: number; }</code> |  |
| <code>durations.crossfade</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.radial</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.flash</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.pageTurn</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.fade</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.blink</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.jaggedPan</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.wake</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.faint</code> | 親を設定時必須 | <code>number</code> |  |
| <code>durations.rewind</code> | 親を設定時必須 | <code>number</code> |  |
| <code>showText</code> | 必須 | <code>boolean</code> |  |
| <code>originX</code> | 必須 | <code>number</code> |  |
| <code>originY</code> | 必須 | <code>number</code> |  |
| <code>feather</code> | 必須 | <code>number</code> |  |
| <code>maskResolution</code> | 必須 | <code>number</code> | 円形ぼかしの一時テクスチャ解像度。画像本体の解像度は変えない。 |
| <code>pageFoldWidth</code> | 必須 | <code>number</code> | めくる端の影の幅px。 |
| <code>pageFoldAlpha</code> | 必須 | <code>number</code> |  |
| <code>jaggedHeight</code> | 必須 | <code>number</code> | ギザギザの高低差（論理px） |
| <code>jaggedTeeth</code> | 必須 | <code>number</code> | 横方向の山の数 |
| <code>wakeDarkAt</code> | 必須 | <code>number</code> | 完全に暗くなって画像を交換する時点（0〜1） |
| <code>wakeFeather</code> | 必須 | <code>number</code> | 目覚めの明暗の境界幅（論理px） |
| <code>trembleFrames</code> | 必須 | <code>{ at: number; y: number; }[]</code> |  |
| <code>trembleFrames[].at</code> | 親を設定時必須 | <code>number</code> |  |
| <code>trembleFrames[].y</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bounceFrames</code> | 必須 | <code>{ at: number; y: number; }[]</code> |  |
| <code>bounceFrames[].at</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bounceFrames[].y</code> | 親を設定時必須 | <code>number</code> |  |
| <code>shakeFrames</code> | 必須 | <code>{ at: number; y: number; }[]</code> |  |
| <code>shakeFrames[].at</code> | 親を設定時必須 | <code>number</code> |  |
| <code>shakeFrames[].y</code> | 親を設定時必須 | <code>number</code> |  |
| <code>flashSwitchAt</code> | 必須 | <code>number</code> | 長い白フラッシュの頂点で画像を交換。 |
| <code>flashFrames</code> | 必須 | <code>{ at: number; alpha: number; }[]</code> |  |
| <code>flashFrames[].at</code> | 親を設定時必須 | <code>number</code> |  |
| <code>flashFrames[].alpha</code> | 親を設定時必須 | <code>number</code> |  |

### SMOG_LAYERS

型: <code>{ key: string; file: string; x: number; y: number; seconds: number; startScale: number; minScale: number; }[]</code>

### SMOG_DEFAULTS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>anchorX</code> | 必須 | <code>number</code> | 3層共通の基準点（1280×720の画面座標） |
| <code>anchorY</code> | 必須 | <code>number</code> |  |
| <code>scale</code> | 必須 | <code>number</code> | 標準サイズに対する倍率 |
| <code>mirrorX</code> | 必須 | <code>boolean</code> | タイトルと左右反対の配置 |
| <code>delayMs</code> | 必須 | <code>number</code> | 表示開始までの待ち時間 |
| <code>intervalMs</code> | 必須 | <code>number</code> | 手前から順に表示する間隔 |
| <code>fadeMs</code> | 必須 | <code>number</code> | 各層が現れる時間 |
| <code>shrinkMs</code> | 必須 | <code>number</code> | 収縮時間 |
| <code>expandMs</code> | 必須 | <code>number</code> | 拡大時間 |
| <code>exitDelayMs</code> | 必須 | <code>number</code> | 消去開始までの待ち時間 |
| <code>exitIntervalMs</code> | 必須 | <code>number</code> | 奥から順に消す間隔 |
| <code>exitFadeMs</code> | 必須 | <code>number</code> | 各層が消える時間 |

## conversations.ts

[src/data/conversations.ts](../../src/data/conversations.ts) ／ [意味・単位・手順](events.md)

### CONVERSATIONS

構造: <code>Record&lt;string, ConversationPage[]&gt;</code>

値の詳細: [ConversationPage](reference-types.md#conversationpage)

### CONVERSATION_EVENTS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### DEFEAT_CONVERSATIONS

構造: <code>Record&lt;string, string&gt;</code>

### CONVERSATION_WINDOW

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>openDuration</code> | 必須 | <code>number</code> |  |
| <code>closeDuration</code> | 必須 | <code>number</code> |  |
| <code>backgroundDimDuration</code> | 必須 | <code>number</code> |  |

### NOVEL_PRESENTATION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>fadeInDuration</code> | 必須 | <code>number</code> |  |
| <code>fadeOutDuration</code> | 必須 | <code>number</code> |  |

### NOVEL_CONTROLS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>advance</code> | 必須 | <code>NovelInputBinding</code> |  |
| <code>log</code> | 必須 | <code>NovelInputBinding</code> |  |
| <code>hide</code> | 必須 | <code>NovelInputBinding</code> |  |
| <code>skip</code> | 必須 | <code>{ keys: string[]; intervalMs: number; }</code> |  |
| <code>skip.keys</code> | 親を設定時必須 | <code>string[]</code> |  |
| <code>skip.intervalMs</code> | 親を設定時必須 | <code>number</code> |  |

## enemies.ts

[src/data/enemies.ts](../../src/data/enemies.ts) ／ [意味・単位・手順](combatants.md)

### ENEMY_AFTERSHOCKS_OVERLOAD

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>effect</code> | 必須 | <code>import("C:/Git/repos/SttS/src/data/statuses").StatusEffect</code> |  |
| <code>stacks</code> | 必須 | <code>number</code> |  |

### ENEMY_ORGASM_AFTERSHOCKS_INTENT

構造: <code>import("C:/Git/repos/SttS/src/models/types").EnemyIntent</code>

共通の強制行動。入力は [EnemyIntentInput](reference-types.md#enemyintentinput)。内部ダメージ集計値は入力しません。

### ENEMY_TRAIT_REACTIONS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>male</code> | 任意 | <code>EnemyReactionRule[] &#124; undefined</code> |  |
| <code>softBody</code> | 任意 | <code>EnemyReactionRule[] &#124; undefined</code> |  |
| <code>sexToy</code> | 任意 | <code>EnemyReactionRule[] &#124; undefined</code> |  |

### ENCOUNTER_RULES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>threatPower</code> | 必須 | <code>number</code> | 抽選の重み = 各敵の危険度の累乗。0で均等、1で比例、2で2乗。0～8。 |
| <code>maxEnemies</code> | 必須 | <code>number</code> | 通常戦闘の最大出現数。1～3。イベント・再挑戦は固定編成。 |

### ENEMY_DEFINITIONS

構造: <code>Record&lt;string, EnemyDefinition&gt;</code>

各行動は [EnemyIntentInput](reference-types.md#enemyintentinput) をdefineEnemyIntentへ渡します。

値の詳細: [EnemyDefinition](reference-types.md#enemydefinition)

## enemySprites.ts

[src/data/enemySprites.ts](../../src/data/enemySprites.ts) ／ [意味・単位・手順](assets.md)

### ENEMY_SPRITES

構造: <code>Record&lt;string, EnemySpriteDefinition&gt;</code>

値の詳細: [EnemySpriteDefinition](reference-types.md#enemyspritedefinition)

## epPresentation.ts

[src/data/epPresentation.ts](../../src/data/epPresentation.ts) ／ [意味・単位・手順](presentation.md)

### PORTRAIT_OVERLAY_RULES

型: <code>PortraitOverlayRule[]</code>

### PORTRAIT_OVERLAY_STYLE

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>turns</code> | 必須 | <code>number</code> |  |
| <code>maxMarks</code> | 必須 | <code>number</code> |  |
| <code>fadeMs</code> | 必須 | <code>number</code> |  |
| <code>opacity</code> | 必須 | <code>number</code> |  |
| <code>partScale</code> | 必須 | <code>{ M: number; B: number; C: number; V: number; A: number; }</code> | 素材別の高さに掛ける部位倍率。縦横比は維持。 |
| <code>partScale.M</code> | 親を設定時必須 | <code>number</code> |  |
| <code>partScale.B</code> | 親を設定時必須 | <code>number</code> |  |
| <code>partScale.C</code> | 親を設定時必須 | <code>number</code> |  |
| <code>partScale.V</code> | 親を設定時必須 | <code>number</code> |  |
| <code>partScale.A</code> | 親を設定時必須 | <code>number</code> |  |
| <code>spreadRatio</code> | 必須 | <code>number</code> | M以外の部位中心からの最大ずれ（立ち絵表示高比）。 |
| <code>anchorY</code> | 必須 | <code>number</code> | M・A・V・Cに重ねる素材内の高さ。上端0～下端1。 |
| <code>bAnchorY</code> | 必須 | <code>number</code> | B1・B2の間に重ねる素材内の高さ。 |

### EP_HEART_EFFECT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>imageSources</code> | 必須 | <code>string[]</code> | 1粒ごとにランダム選択する静止画像URL。 |
| <code>size</code> | 必須 | <code>number</code> | 表示幅px。 |
| <code>singlePartMaxCount</code> | 必須 | <code>number</code> | 1部位から一度に出すハートの上限個数。0以上の整数。敵への快感値付与にも適用。 |
| <code>multiPartMaxCount</code> | 必須 | <code>number</code> | 2部位以上から同時に出す場合の各部位の上限個数。0以上の整数。 |
| <code>burstRadius</code> | 必須 | <code>number</code> | 放射距離px。 |
| <code>fanAngle</code> | 必須 | <code>number</code> | 真上を中心とした扇の開き角度（度）。0～180。 |
| <code>curveHeight</code> | 必須 | <code>number</code> | 吸収軌道の膨らみpx。0以上。 |
| <code>burstEndVariation</code> | 必須 | <code>number</code> | 粒ごとの放射終了時点のばらつき。0以上、burstEnd未満。 |
| <code>burstEnd</code> | 必須 | <code>number</code> | 放射終了時点。移動時間に対する割合（0より大きく0.8以下）。 |
| <code>travelDuration</code> | 必須 | <code>number</code> | 移動時間ms。EP表示全体をこの時間だけ遅らせ、ダメージ間隔は変えない。 |
| <code>depth</code> | 必須 | <code>number</code> | 描画順。 |

### PORTRAIT_SIGIL_EFFECT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>requiredRelic</code> | 必須 | <code>string</code> |  |
| <code>source</code> | 必須 | <code>string</code> |  |
| <code>widthRatio</code> | 必須 | <code>number</code> | 立ち絵の横幅に対する淫紋の横幅。 |
| <code>duration</code> | 必須 | <code>number</code> | ms。Ctrl早送りに追従。 |
| <code>expansion</code> | 必須 | <code>number</code> |  |
| <code>alpha</code> | 必須 | <code>number</code> |  |

## eventBattles.ts

[src/data/eventBattles.ts](../../src/data/eventBattles.ts) ／ [意味・単位・手順](events.md)

### EVENT_BATTLES

構造: <code>Record&lt;string, EventBattleDefinition&gt;</code>

値の詳細: [EventBattleDefinition](reference-types.md#eventbattledefinition)

## flavorCatalog.ts

[src/data/flavorCatalog.ts](../../src/data/flavorCatalog.ts) ／ [意味・単位・手順](effects.md)

### GLOBAL_FLAVORS

構造: <code>BattleFlavorSet</code>

値の詳細: [BattleFlavorSet](reference-types.md#battleflavorset)

## intentPools.ts

[src/data/intentPools.ts](../../src/data/intentPools.ts) ／ [意味・単位・手順](combatants.md)

### INTENT_POOL_NAMES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

## map.ts

[src/data/map.ts](../../src/data/map.ts) ／ [意味・単位・手順](map.md)

### MAP_STAGES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### MAP_SIDES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### MAP_TRAPS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### MAP_EVENTS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### MAP_REST

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>healPercent</code> | 必須 | <code>number</code> |  |
| <code>epRetainedPercent</code> | 必須 | <code>number</code> |  |
| <code>purgeEpPercent</code> | 必須 | <code>number</code> |  |
| <code>purgePenalty</code> | 必須 | <code>number</code> |  |
| <code>removeCards</code> | 必須 | <code>number</code> |  |
| <code>stirMessage</code> | 必須 | <code>{ ja: string; en: string; }</code> |  |
| <code>stirMessage.ja</code> | 親を設定時必須 | <code>string</code> |  |
| <code>stirMessage.en</code> | 親を設定時必須 | <code>string</code> |  |
| <code>pullSuccess</code> | 必須 | <code>{ ja: string; en: string; }</code> |  |
| <code>pullSuccess.ja</code> | 親を設定時必須 | <code>string</code> |  |
| <code>pullSuccess.en</code> | 親を設定時必須 | <code>string</code> |  |
| <code>pullFailure</code> | 必須 | <code>{ ja: string; en: string; }</code> |  |
| <code>pullFailure.ja</code> | 親を設定時必須 | <code>string</code> |  |
| <code>pullFailure.en</code> | 親を設定時必須 | <code>string</code> |  |
| <code>pullLimit</code> | 必須 | <code>{ ja: string; en: string; }</code> |  |
| <code>pullLimit.ja</code> | 親を設定時必須 | <code>string</code> |  |
| <code>pullLimit.en</code> | 親を設定時必須 | <code>string</code> |  |
| <code>sleepMessage</code> | 必須 | <code>{ ja: string; en: string; }</code> |  |
| <code>sleepMessage.ja</code> | 親を設定時必須 | <code>string</code> |  |
| <code>sleepMessage.en</code> | 親を設定時必須 | <code>string</code> |  |
| <code>calmMessage</code> | 必須 | <code>{ ja: string; en: string; }</code> |  |
| <code>calmMessage.ja</code> | 親を設定時必須 | <code>string</code> |  |
| <code>calmMessage.en</code> | 親を設定時必須 | <code>string</code> |  |

### MAP_DISPLAY

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>walkSpeed</code> | 必須 | <code>number</code> |  |
| <code>defocus</code> | 必須 | <code>number</code> |  |
| <code>fadeMs</code> | 必須 | <code>number</code> |  |
| <code>epRiseMs</code> | 必須 | <code>number</code> |  |
| <code>flashMs</code> | 必須 | <code>number</code> |  |
| <code>rewardHoldMs</code> | 必須 | <code>number</code> |  |
| <code>rewardFlightMs</code> | 必須 | <code>number</code> |  |
| <code>changeMs</code> | 必須 | <code>number</code> |  |
| <code>removeHoldMs</code> | 必須 | <code>number</code> |  |
| <code>removeVanishMs</code> | 必須 | <code>number</code> |  |

### MAP_CUES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

## player.ts

[src/data/player.ts](../../src/data/player.ts) ／ [意味・単位・手順](combatants.md)

### PLAYER_PORTRAIT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>battleScale</code> | 必須 | <code>number</code> |  |

### TURN_START_EP_RECOVERY

型: <code>number</code>

### TURN_START_DRAW_COUNT

型: <code>number</code>

### PLAYER_DEFINITION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>initialEpProgress</code> | 任意 | <code>Record&lt;"M" &#124; "V" &#124; "A" &#124; "B" &#124; "C", { epDamage: number; orgasmCount: number; }&gt; &#124; undefined</code> |  |
| <code>id</code> | 必須 | <code>string</code> |  |
| <code>name</code> | 必須 | <code>LocalizedText</code> |  |
| <code>maxHp</code> | 必須 | <code>number</code> |  |
| <code>maxEp</code> | 必須 | <code>number</code> |  |
| <code>maxEnergy</code> | 必須 | <code>number</code> |  |
| <code>relics</code> | 必須 | <code>string[]</code> |  |
| <code>startingDeckIds</code> | 必須 | <code>string[]</code> |  |

## playerStates.ts

[src/data/playerStates.ts](../../src/data/playerStates.ts) ／ [意味・単位・手順](effects.md)

### PLAYER_STATE_CONDITIONS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>Infestation</code> | 必須 | <code>PlayerStateDefinition</code> |  |
| <code>Invasion</code> | 必須 | <code>{ name: LocalizedText; anyOf: (ConditionDefinition[] &#124; { readonly kind: "playerState"; readonly operator: "has"; readonly playerState: "Infestation"; }[])[]; }</code> |  |
| <code>Invasion.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>Invasion.anyOf</code> | 親を設定時必須 | <code>(ConditionDefinition[] &#124; { readonly kind: "playerState"; readonly operator: "has"; readonly playerState: "Infestation"; }[])[]</code> |  |
| <code>Battered</code> | 必須 | <code>PlayerStateDefinition</code> |  |
| <code>Desire</code> | 必須 | <code>PlayerStateDefinition</code> |  |
| <code>Breathless</code> | 必須 | <code>PlayerStateDefinition</code> |  |
| <code>Aroused</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Aroused.name</code> | 親を設定時必須 | <code>LocalizedText</code> |  |
| <code>Aroused.anyOf</code> | 親を設定時必須 | <code>配列（下位項目参照）</code> |  |
| <code>Gagged</code> | 必須 | <code>PlayerStateDefinition</code> |  |
| <code>BoundOrConnected</code> | 必須 | <code>PlayerStateDefinition</code> |  |

## portraitFactors.ts

[src/data/portraitFactors.ts](../../src/data/portraitFactors.ts) ／ [意味・単位・手順](assets.md)

### PORTRAIT_FACTORS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>priority</code> | 必須 | <code>PortraitPriorityGroup[]</code> | 上のグループほど優先。同じ分類を複数の位置に分けられる。 |
| <code>ThresholdOrder</code> | 必須 | <code>"stricter" &#124; "looser"</code> | 同じ要因・同方向の閾値が競合する場合の優先順。 |

## portraitTouch.ts

[src/data/portraitTouch.ts](../../src/data/portraitTouch.ts) ／ [意味・単位・手順](presentation.md)

### PORTRAIT_TOUCH

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>radii</code> | 必須 | <code>Record&lt;PortraitTouchCircleTarget, number&gt;</code> |  |
| <code>bodyShake</code> | 必須 | <code>{ first: { distance: number; duration: number; repeat: number; }; second: { distance: number; duration: number; repeat: number; }; }</code> |  |
| <code>bodyShake.first</code> | 親を設定時必須 | <code>{ distance: number; duration: number; repeat: number; }</code> |  |
| <code>bodyShake.first.distance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.first.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.first.repeat</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.second</code> | 親を設定時必須 | <code>{ distance: number; duration: number; repeat: number; }</code> |  |
| <code>bodyShake.second.distance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.second.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.second.repeat</code> | 親を設定時必須 | <code>number</code> |  |
| <code>headSink</code> | 必須 | <code>{ distance: number; duration: number; }</code> |  |
| <code>headSink.distance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>headSink.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>sigilIntensity</code> | 必須 | <code>{ scaleStep: number; alphaStep: number; maximum: number; }</code> |  |
| <code>sigilIntensity.scaleStep</code> | 親を設定時必須 | <code>number</code> |  |
| <code>sigilIntensity.alphaStep</code> | 親を設定時必須 | <code>number</code> |  |
| <code>sigilIntensity.maximum</code> | 親を設定時必須 | <code>number</code> |  |

## rarities.ts

[src/data/rarities.ts](../../src/data/rarities.ts) ／ [意味・単位・手順](combatants.md)

### REWARD_RARITY_DROP_RATES

構造: <code>Partial&lt;Record&lt;Rarity, number&gt;&gt;</code>

値の詳細: [Rarity](reference-types.md#rarity)

## reactions.ts

[src/data/reactions.ts](../../src/data/reactions.ts) ／ [意味・単位・手順](editor.md)

### REACTION_UI

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>thoughtLeadMs</code> | 必須 | <code>number</code> | 思考の小丸 → 中丸 → 本体。台詞も同じ時間待つ。 |
| <code>touchMs</code> | 必須 | <code>number</code> |  |
| <code>idleMs</code> | 必須 | <code>number</code> |  |
| <code>idleIntensityBelow</code> | 必須 | <code>number</code> |  |
| <code>fontSize</code> | 必須 | <code>number</code> |  |
| <code>verticalJa</code> | 必須 | <code>boolean</code> |  |
| <code>left</code> | 必須 | <code>number</code> | 部位未設定時の本体左端。改行幅の基準にも使用。 |
| <code>cardGap</code> | 必須 | <code>number</code> |  |
| <code>touchGap</code> | 必須 | <code>number</code> | 部位の円の右端から、丸・しっぽを含む輪郭までの間隔（px）。負で重ねる。 |
| <code>enemyLimit</code> | 必須 | <code>boolean</code> | 右端をログ右端から、最も左の生存敵のスプライト左端に変更。 |
| <code>thoughtFollow</code> | 必須 | <code>number</code> | M方向への自動追尾（%）。各形状の follow があれば優先 |
| <code>speechFollow</code> | 必須 | <code>number</code> |  |
| <code>thoughtTransparency</code> | 必須 | <code>number</code> | 思考の枠・しっぽ・装飾の透明度（%）。0で不透明、100で非表示。形状ごとの transparency を優先 |
| <code>speechTransparency</code> | 必須 | <code>number</code> | 台詞の枠・しっぽ・装飾の透明度（%） |
| <code>thoughtTextTransparency</code> | 必須 | <code>number</code> | 思考の文字の透明度（%）。形状ごとの textTransparency を優先 |
| <code>speechTextTransparency</code> | 必須 | <code>number</code> | 台詞の文字の透明度（%） |
| <code>thoughtLength</code> | 必須 | <code>number</code> | 思考の2区間全体の長さ（%） |
| <code>bodyToMiddle</code> | 必須 | <code>number</code> | 本体基準から中丸の中心まで（px） |
| <code>middleToSmall</code> | 必須 | <code>number</code> | 中丸と小丸の中心間（px） |
| <code>speechLength</code> | 必須 | <code>number</code> | 台詞の基準長（px）。各デザインの元の長さに対して34からの差分を加算。 |
| <code>touchHeartFrom</code> | 必須 | <code>number</code> |  |
| <code>head</code> | 必須 | <code>ReactionBubble</code> |  |
| <code>headExcited</code> | 必須 | <code>ReactionBubble</code> | 頭タッチ時に Breathless または Aroused |
| <code>body</code> | 必須 | <code>ReactionBubble</code> |  |
| <code>repeated</code> | 必須 | <code>ReactionBubble</code> |  |

### REACTION_SHAPES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>cloud</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>cloud.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>cloud.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>cloud.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>wing</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>wing.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>wing.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>wing.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>milk</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>milk.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>milk.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>milk.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>heart</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>heart.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>heart.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>heart.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>honey</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>honey.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>honey.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>honey.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>memo</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>memo.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>memo.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>memo.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>pant</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>pant.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>pant.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>pant.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>dizzy</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>dizzy.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>dizzy.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>dizzy.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>pulse</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>pulse.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>pulse.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>pulse.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>splash</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>splash.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>splash.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>splash.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>avalanche</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>avalanche.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>avalanche.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>avalanche.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>breach</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>breach.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>breach.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>breach.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>overload</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>overload.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>overload.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>overload.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>rupture</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>rupture.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>rupture.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>rupture.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>bleed</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>bleed.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>bleed.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>bleed.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>nectar</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>nectar.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>nectar.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>nectar.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>burst</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>burst.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>burst.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>burst.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>gasp</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>gasp.speech</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>gasp.thought</code> | 親を設定時必須 | <code>ReactionShape</code> |  |
| <code>gasp.cry</code> | 親を設定時必須 | <code>ReactionShape</code> |  |

### SILENT_REACTION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>idleFor</code> | 任意 | <code>string[] &#124; undefined</code> | 待機時、このうちいずれかの基本グループが選ばれた場合だけ追加抽選 |
| <code>pool</code> | 任意 | <code>string &#124; undefined</code> | 同じ抽選グループの一致行をまとめる |
| <code>cry</code> | 任意 | <code>ReactionCry &#124; undefined</code> | しっぽを付けない輪郭 |
| <code>link</code> | 任意 | <code>LocalizedText &#124; undefined</code> | 同じ枠を連結する続きの台詞 |
| <code>when</code> | 任意 | <code>ReactionFlag[] &#124; undefined</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[] &#124; undefined</code> |  |
| <code>bubble</code> | 必須 | <code>ReactionBubble</code> |  |
| <code>quotes</code> | 必須 | <code>ReactionQuote[]</code> |  |
| <code>gagged</code> | 任意 | <code>ReactionQuote[] &#124; undefined</code> |  |

### NO_SPEECH

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>idleFor</code> | 任意 | <code>string[] &#124; undefined</code> | 待機時、このうちいずれかの基本グループが選ばれた場合だけ追加抽選 |
| <code>pool</code> | 任意 | <code>string &#124; undefined</code> | 同じ抽選グループの一致行をまとめる |
| <code>cry</code> | 任意 | <code>ReactionCry &#124; undefined</code> | しっぽを付けない輪郭 |
| <code>link</code> | 任意 | <code>LocalizedText &#124; undefined</code> | 同じ枠を連結する続きの台詞 |
| <code>when</code> | 任意 | <code>ReactionFlag[] &#124; undefined</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[] &#124; undefined</code> |  |
| <code>bubble</code> | 必須 | <code>ReactionBubble</code> |  |
| <code>quotes</code> | 必須 | <code>ReactionQuote[]</code> |  |
| <code>gagged</code> | 任意 | <code>ReactionQuote[] &#124; undefined</code> |  |

### REACTION_ROUTES

型: <code>ReactionRoute[]</code>

### REACTION_TABLES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>utility</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>physiology</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>remedy</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>enemyEp</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>selfEp</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>hold</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>escape</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>charm</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>heldSelf</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>idle</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>portrait</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>blocked</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>exhaustion</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>craving</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>focus</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>damage</code> | 必須 | <code>ReactionRule[]</code> |  |
| <code>bothEp</code> | 必須 | <code>ReactionRule[]</code> |  |

## relics.ts

[src/data/relics.ts](../../src/data/relics.ts) ／ [意味・単位・手順](combatants.md)

### RELIC_DEFINITIONS

構造: <code>Record&lt;string, RelicDefinition&gt;</code>

入力は [RelicDefinitionInput](reference-types.md#relicdefinitioninput)。

## ruleTipText.ts

[src/data/ruleTipText.ts](../../src/data/ruleTipText.ts) ／ [意味・単位・手順](combatants.md)

### TIP_STATUS_GROUPS

型: <code>({ statuses: ("MultipleOrgasms" &#124; "OrgasmsHell" &#124; "MultipleOrgasmsTorture")[]; term: "multipleOrgasmStates"; } &#124; { statuses: ("InsertA" &#124; "InsertV" &#124; "InsertM")[]; term: "insertion"; } &#124; { statuses: ("IntrudedA" &#124; "IntrudedV" &#124; "IntrudedM")[]; term: "intrusion"; })[]</code>

### RULE_TIP_TEXT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>comboRules.copyCategory</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>comboRules.selfOnlyEpDamage</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>comboRules.discardAttack</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>comboRules.promotionEnergy</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>comboRules.overhealBlockRatio</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>comboRules.generatedExhaustDamage</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>comboRules.retainAtTurnEnd</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>sharesReceivedEp</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>copyPlayerSensitivity</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>epRetaliation</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>edging.transformChance</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>edging.holdChance</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>epGrowthPerTurn</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>receivedEpDamage</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>preventEnergyRecovery</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>turnStartEnergy</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>preventTurnStartDraw</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>removeAboveHpRatio</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>epDamageTakenMultiplierPerOrgasm</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |

## soundEffects.ts

[src/data/soundEffects.ts](../../src/data/soundEffects.ts) ／ [意味・単位・手順](audio.md)

### SE_FILES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>timeAbility</code> | 必須 | <code>string</code> |  |
| <code>rewindClock</code> | 必須 | <code>string</code> |  |
| <code>titleNeon</code> | 必須 | <code>string</code> |  |
| <code>newGameStroke</code> | 必須 | <code>string</code> |  |
| <code>hover</code> | 必須 | <code>string</code> |  |
| <code>confirm</code> | 必須 | <code>string</code> |  |
| <code>back</code> | 必須 | <code>string</code> |  |
| <code>menu</code> | 必須 | <code>string</code> |  |
| <code>endTurn</code> | 必須 | <code>string</code> |  |
| <code>turnStart</code> | 必須 | <code>string</code> |  |
| <code>tip</code> | 必須 | <code>string</code> |  |
| <code>log</code> | 必須 | <code>string</code> |  |
| <code>galleryStep</code> | 必須 | <code>string</code> |  |
| <code>controlOn</code> | 必須 | <code>string</code> |  |
| <code>controlOff</code> | 必須 | <code>string</code> |  |
| <code>touchHead</code> | 必須 | <code>string</code> |  |
| <code>touchBody</code> | 必須 | <code>string</code> |  |
| <code>gruntSelect</code> | 必須 | <code>string</code> |  |
| <code>machineIdle</code> | 必須 | <code>string</code> |  |
| <code>machinePiston</code> | 必須 | <code>string</code> |  |
| <code>footsteps</code> | 必須 | <code>string</code> |  |
| <code>walk</code> | 必須 | <code>string</code> |  |
| <code>cellStep</code> | 必須 | <code>string</code> |  |
| <code>tvNoise</code> | 必須 | <code>string</code> |  |
| <code>enemyRelease</code> | 必須 | <code>string[]</code> |  |
| <code>swallow</code> | 必須 | <code>string[]</code> |  |
| <code>hideText</code> | 必須 | <code>string</code> |  |
| <code>showText</code> | 必須 | <code>string</code> |  |
| <code>save</code> | 必須 | <code>string</code> |  |
| <code>draw</code> | 必須 | <code>string</code> |  |
| <code>handHover</code> | 必須 | <code>string</code> |  |
| <code>use</code> | 必須 | <code>string</code> |  |
| <code>discard</code> | 必須 | <code>string</code> |  |
| <code>vanish</code> | 必須 | <code>string</code> |  |
| <code>deny</code> | 必須 | <code>string</code> |  |
| <code>queueCard</code> | 必須 | <code>string</code> |  |
| <code>unqueueCard</code> | 必須 | <code>string</code> |  |
| <code>buff</code> | 必須 | <code>string</code> |  |
| <code>strongDebuff</code> | 必須 | <code>string</code> |  |
| <code>debuff</code> | 必須 | <code>string</code> |  |
| <code>miss</code> | 必須 | <code>string</code> |  |
| <code>hpHeal</code> | 必須 | <code>string</code> |  |
| <code>statusClear</code> | 必須 | <code>string</code> |  |
| <code>blockGain</code> | 必須 | <code>string</code> |  |
| <code>blockGuard</code> | 必須 | <code>string</code> |  |
| <code>blockBreak</code> | 必須 | <code>string</code> |  |
| <code>strike</code> | 必須 | <code>string</code> |  |
| <code>crescent</code> | 必須 | <code>string</code> |  |
| <code>slice</code> | 必須 | <code>string</code> |  |
| <code>overflowA</code> | 必須 | <code>string</code> |  |
| <code>overflow</code> | 必須 | <code>string</code> |  |
| <code>overflowD</code> | 必須 | <code>string</code> |  |
| <code>sigil</code> | 必須 | <code>string[]</code> |  |
| <code>orgasmSigil</code> | 必須 | <code>string[]</code> |  |
| <code>blackLove</code> | 必須 | <code>string[]</code> |  |
| <code>love</code> | 必須 | <code>string</code> |  |
| <code>loveMany</code> | 必須 | <code>string</code> |  |
| <code>fizz</code> | 必須 | <code>string</code> |  |
| <code>thick</code> | 必須 | <code>string</code> |  |
| <code>magic</code> | 必須 | <code>string</code> |  |
| <code>splash</code> | 必須 | <code>string</code> |  |
| <code>waterBag</code> | 必須 | <code>string</code> |  |
| <code>heavySplash</code> | 必須 | <code>string</code> |  |
| <code>suction</code> | 必須 | <code>string</code> |  |
| <code>spray</code> | 必須 | <code>string</code> |  |
| <code>acidFoam</code> | 必須 | <code>string</code> |  |
| <code>honey</code> | 必須 | <code>string</code> |  |
| <code>deepSoak</code> | 必須 | <code>string</code> |  |
| <code>moltenFilm</code> | 必須 | <code>string</code> |  |
| <code>slurp</code> | 必須 | <code>string</code> |  |
| <code>glide</code> | 必須 | <code>string</code> |  |
| <code>pushThrough</code> | 必須 | <code>string</code> |  |
| <code>spiral</code> | 必須 | <code>string</code> |  |
| <code>torrent</code> | 必須 | <code>string</code> |  |
| <code>slimyRise</code> | 必須 | <code>string</code> |  |
| <code>waterWall</code> | 必須 | <code>string</code> |  |
| <code>colonyCall</code> | 必須 | <code>string</code> |  |
| <code>twinVortex</code> | 必須 | <code>string</code> |  |
| <code>boilingSea</code> | 必須 | <code>string</code> |  |
| <code>muffledSpray</code> | 必須 | <code>string</code> |  |
| <code>muffledSuction</code> | 必須 | <code>string</code> |  |
| <code>muffledGurgle</code> | 必須 | <code>string</code> |  |
| <code>wetThread</code> | 必須 | <code>string</code> |  |
| <code>lowSuction</code> | 必須 | <code>string</code> |  |
| <code>lowDoubleGulp</code> | 必須 | <code>string</code> |  |
| <code>twinSuction</code> | 必須 | <code>string</code> |  |
| <code>lowTwinSuction</code> | 必須 | <code>string</code> |  |
| <code>muffledDoubleGulp</code> | 必須 | <code>string</code> |  |
| <code>deepDoubleGulp</code> | 必須 | <code>string</code> |  |
| <code>smallPop</code> | 必須 | <code>string</code> |  |
| <code>wetPop</code> | 必須 | <code>string</code> |  |
| <code>stickyDrop</code> | 必須 | <code>string</code> |  |
| <code>bouncingSplash</code> | 必須 | <code>string</code> |  |
| <code>wetWriggle</code> | 必須 | <code>string</code> |  |
| <code>gulpPop</code> | 必須 | <code>string</code> |  |
| <code>stickyFilm</code> | 必須 | <code>string</code> |  |
| <code>lowMurmur</code> | 必須 | <code>string</code> |  |
| <code>squeak</code> | 必須 | <code>string</code> |  |
| <code>deepGurgle</code> | 必須 | <code>string</code> |  |
| <code>risingSwirl</code> | 必須 | <code>string</code> |  |
| <code>muffledPush</code> | 必須 | <code>string</code> |  |
| <code>slimeIntrusion</code> | 必須 | <code>string</code> |  |
| <code>slimeInfestation</code> | 必須 | <code>string</code> |  |
| <code>slimeWet</code> | 必須 | <code>string[]</code> |  |

### TURN_REWIND_SE

型: <code>SoundTake</code>

### REPEAT_INTENT_UNTIL_APPLIED

型: <code>readonly StatusEffect[]</code>

### STATUS_TRIGGER_SOUNDS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>EdgingAddiction1</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>EdgingAddiction2</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>EdgingAddiction3</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>PleasureReflection</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>SharedSensation</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>SensitivityTransfer</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>SuccubusFluid</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Starvation</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Hunger</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ExtremeFatigue</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Charm</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Aphrodisiac</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>TurnedOn</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InfestedA_AphrodisiacSlime</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InfestedV_AphrodisiacSlime</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Aftershocks</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>KeepingItTogether</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Horny</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InHeat</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Frustrated</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>DesperateToCum</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>IntrudedA</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>IntrudedV</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>IntrudedM</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InsertA</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InsertV</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InsertM</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InfestedA_Slime</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>InfestedV_Slime</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MultipleOrgasms</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>OrgasmsHell</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MultipleOrgasmsTorture</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Fainted</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Focused</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Bound</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Escaping</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>Binding</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ASensitivityLv1</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ASensitivityLv2</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ASensitivityLv3</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ASensitivityLv4</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ASensitivityLv5</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ASensitivityLv6</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>BSensitivityLv1</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>BSensitivityLv2</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>BSensitivityLv3</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>BSensitivityLv4</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>BSensitivityLv5</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>BSensitivityLv6</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>CSensitivityLv1</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>CSensitivityLv2</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>CSensitivityLv3</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>CSensitivityLv4</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>CSensitivityLv5</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>CSensitivityLv6</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>VSensitivityLv1</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>VSensitivityLv2</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>VSensitivityLv3</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>VSensitivityLv4</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>VSensitivityLv5</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>VSensitivityLv6</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MSensitivityLv1</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MSensitivityLv2</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MSensitivityLv3</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MSensitivityLv4</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MSensitivityLv5</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>MSensitivityLv6</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |

### OVERLAY_SOUNDS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### STATUS_REMOVAL_SOUNDS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>EdgingAddiction1</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>EdgingAddiction2</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>EdgingAddiction3</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>PleasureReflection</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>SharedSensation</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>SensitivityTransfer</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>SuccubusFluid</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Starvation</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Hunger</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>ExtremeFatigue</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Charm</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Aphrodisiac</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>TurnedOn</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InfestedA_AphrodisiacSlime</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InfestedV_AphrodisiacSlime</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Aftershocks</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>KeepingItTogether</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Horny</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InHeat</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Frustrated</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>DesperateToCum</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>IntrudedA</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>IntrudedV</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>IntrudedM</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InsertA</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InsertV</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InsertM</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InfestedA_Slime</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>InfestedV_Slime</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MultipleOrgasms</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>OrgasmsHell</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MultipleOrgasmsTorture</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Fainted</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Focused</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Bound</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Escaping</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>Binding</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>ASensitivityLv1</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>ASensitivityLv2</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>ASensitivityLv3</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>ASensitivityLv4</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>ASensitivityLv5</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>ASensitivityLv6</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>BSensitivityLv1</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>BSensitivityLv2</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>BSensitivityLv3</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>BSensitivityLv4</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>BSensitivityLv5</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>BSensitivityLv6</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>CSensitivityLv1</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>CSensitivityLv2</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>CSensitivityLv3</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>CSensitivityLv4</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>CSensitivityLv5</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>CSensitivityLv6</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>VSensitivityLv1</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>VSensitivityLv2</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>VSensitivityLv3</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>VSensitivityLv4</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>VSensitivityLv5</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>VSensitivityLv6</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MSensitivityLv1</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MSensitivityLv2</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MSensitivityLv3</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MSensitivityLv4</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MSensitivityLv5</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |
| <code>MSensitivityLv6</code> | 任意 | <code>SoundCue &#124; undefined</code> |  |

### ENEMY_SELECTION_SOUNDS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### BLOCK_SOUND_GAP_MS

型: <code>number</code>

### SE_MIX

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>turnStart</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>vanish</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>hpHeal</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>slice</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>sigil</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>honey</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>splash</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>slimeIntrusion</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>timeAbility</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>rewindClock</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>titleNeon</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>newGameStroke</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>hover</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>confirm</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>back</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>menu</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>endTurn</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>tip</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>log</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>galleryStep</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>controlOn</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>controlOff</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>touchHead</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>touchBody</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>gruntSelect</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>machineIdle</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>machinePiston</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>footsteps</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>walk</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>cellStep</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>tvNoise</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>enemyRelease</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>swallow</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>hideText</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>showText</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>save</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>draw</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>handHover</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>use</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>discard</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>deny</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>queueCard</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>unqueueCard</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>buff</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>strongDebuff</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>debuff</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>miss</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>statusClear</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>blockGain</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>blockGuard</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>blockBreak</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>strike</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>crescent</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>overflowA</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>overflow</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>overflowD</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>orgasmSigil</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>blackLove</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>love</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>loveMany</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>fizz</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>thick</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>magic</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>waterBag</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>heavySplash</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>suction</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>spray</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>acidFoam</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>deepSoak</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>moltenFilm</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>slurp</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>glide</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>pushThrough</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>spiral</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>torrent</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>slimyRise</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>waterWall</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>colonyCall</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>twinVortex</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>boilingSea</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>muffledSpray</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>muffledSuction</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>muffledGurgle</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>wetThread</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>lowSuction</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>lowDoubleGulp</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>twinSuction</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>lowTwinSuction</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>muffledDoubleGulp</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>deepDoubleGulp</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>smallPop</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>wetPop</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>stickyDrop</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>bouncingSplash</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>wetWriggle</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>gulpPop</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>stickyFilm</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>lowMurmur</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>squeak</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>deepGurgle</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>risingSwirl</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>muffledPush</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>slimeInfestation</code> | 任意 | <code>Mix &#124; undefined</code> |  |
| <code>slimeWet</code> | 任意 | <code>Mix &#124; undefined</code> |  |

## sprites.ts

[src/data/sprites.ts](../../src/data/sprites.ts) ／ [意味・単位・手順](assets.md)

### EFFECT_SPRITES

構造: <code>Record&lt;string, SpriteDefinition&gt;</code>

値の詳細: [SpriteDefinition](reference-types.md#spritedefinition)

### UI_SPRITES

構造: <code>Record&lt;string, SpriteDefinition&gt;</code>

値の詳細: [SpriteDefinition](reference-types.md#spritedefinition)

### DAMAGE_SPRITE_EFFECTS

構造: <code>Record&lt;AttackAttribute, SpriteEffectDefinition&gt;</code>

値の詳細: [AttackAttribute](reference-types.md#attackattribute) / [SpriteEffectDefinition](reference-types.md#spriteeffectdefinition)

## statuses.ts

[src/data/statuses.ts](../../src/data/statuses.ts) ／ [意味・単位・手順](combatants.md)

### PART_SENSITIVITY_LEVELS

構造: <code>Record&lt;BaseSensitivityLevel, SensitivityLevelConfig&gt;</code>

値の詳細: [BaseSensitivityLevel](reference-types.md#basesensitivitylevel) / [SensitivityLevelConfig](reference-types.md#sensitivitylevelconfig)

### MARKED_SENSITIVITY_MULTIPLIER

型: <code>number</code>

### STATUS_DESCRIPTIONS

構造: <code>Record&lt;StatusEffect, StatusDefinition&gt;</code>

値の詳細: [StatusEffect](reference-types.md#statuseffect) / [StatusDefinition](reference-types.md#statusdefinition)

### TIP_CATALOG

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>statuses</code> | 必須 | <code>Partial&lt;Record&lt;import("C:/Git/repos/SttS/src/data/statuses").StatusEffect, StatusDefinition&gt;&gt;</code> |  |
| <code>cards</code> | 必須 | <code>Record&lt;string, Pick&lt;CardDefinition, "statusUseTiming" &#124; "name" &#124; "purgeStatus"&gt;&gt;</code> |  |

## tutorialTips.ts

[src/data/tutorialTips.ts](../../src/data/tutorialTips.ts) ／ [意味・単位・手順](events.md)

### TUTORIAL_TIPS

構造: <code>TutorialTipDefinition[]</code>

値の詳細: [TutorialTipDefinition](reference-types.md#tutorialtipdefinition)

## ui.ts

[src/data/ui.ts](../../src/data/ui.ts) ／ [意味・単位・手順](presentation.md)

### ENEMY_INTENT_COLORS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>hpDamage</code> | 必須 | <code>string</code> | ダメージ（赤）。#RRGGBB形式。 |
| <code>epDamage</code> | 必須 | <code>string</code> | 快感値（ピンク）。#RRGGBB形式。 |

### ENEMY_INTENT_TEXT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>fontSize</code> | 必須 | <code>number</code> | 行動名 |
| <code>numberFontSize</code> | 必須 | <code>number</code> | 行動予告のダメージ数値だけの文字サイズpx。 |
| <code>epFontSize</code> | 必須 | <code>number</code> | プレイヤーへの快感値（+を含む） |
| <code>selfLabelFontSize</code> | 必須 | <code>number</code> | self |
| <code>selfHpFontSize</code> | 必須 | <code>number</code> | 敵自身のダメージ |
| <code>selfEpFontSize</code> | 必須 | <code>number</code> | 敵自身の快感値（+を含む） |
| <code>separatorFontSize</code> | 必須 | <code>number</code> | ダメージと快感値の区切り |
| <code>bracketFontSize</code> | 必須 | <code>number</code> | selfの括弧 |

### CRAYON_ANIMATION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>redrawDuration</code> | 必須 | <code>number</code> | 描き替え全体の秒数。0で即時切替、0以上。Ctrl早送りの対象。 |

### HAND_BACKGROUND

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>backPlayerColor</code> | 必須 | <code>string</code> |  |
| <code>backEnemyColor</code> | 必須 | <code>string</code> |  |
| <code>backAlpha</code> | 必須 | <code>number</code> | 奥の煙の不透明度（0～1） |
| <code>frontPlayerColor</code> | 必須 | <code>string</code> |  |
| <code>frontEnemyColor</code> | 必須 | <code>string</code> |  |
| <code>frontAlpha</code> | 必須 | <code>number</code> | 手前の煙の不透明度（0～1） |
| <code>turnFadeMs</code> | 必須 | <code>number</code> | 画面左端から右端までの色の切り替え時間。0で即時。 |
| <code>backSpeed</code> | 必須 | <code>number</code> | 左右反転した奥の煙 |
| <code>frontSpeed</code> | 必須 | <code>number</code> | 手前の煙 |
| <code>backHeight</code> | 必須 | <code>number</code> | 画面下端からの奥の煙の高さ（論理px） |
| <code>frontHeight</code> | 必須 | <code>number</code> | 画面下端からの手前の煙の高さ（論理px） |
| <code>solidHeight</code> | 必須 | <code>number</code> | 各層の不透明度を掛ける前に、画面下端の透けをなくす高さ（論理px） |

### END_TURN_PROMPT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>cycleDuration</code> | 必須 | <code>number</code> | 元の色→濃い色→元の色の1周期ms。正の値。Ctrl早送り対象。 |
| <code>minBrightness</code> | 必須 | <code>number</code> | 最も濃い時の明るさ。0～1（1で色変化なし）。文字色は変えない。 |

### CARD_HOVER

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>nonTargetAlpha</code> | 必須 | <code>number</code> | 自動で対象が決まる手札のホバー中、対象外の敵本体に掛ける不透明度（0～1）。 |
| <code>scales</code> | 必須 | <code>number[]</code> | 小・中・大の3個。正の倍率、昇順。 |
| <code>bottomY</code> | 必須 | <code>number</code> | 小サイズ時のホバーカード下端座標px。 |
| <code>bottomYStep</code> | 必須 | <code>number</code> | サイズが1段階上がるごとの下端Y加算px。小:+0、中:+1倍、大:+2倍。 |
| <code>resizeDuration</code> | 必須 | <code>number</code> | ホイールによるサイズ切替ms。Ctrl早送り対象。 |
| <code>overshoot</code> | 必須 | <code>number</code> | 拡大時Back easingの戻り具合。0で超過なし。 |
| <code>crowdingStartCount</code> | 必須 | <code>number</code> | この枚数を超えた分だけホバーカードを左へ寄せる。 |
| <code>leftShiftPerCard</code> | 必須 | <code>number</code> | 超過1枚ごとの左寄せpx。小では0、中～大で比例。 |

### CARD_INSPECTION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>detailScale</code> | 必須 | <code>number</code> | 一覧詳細の通常カードに対する倍率。正の値。 |
| <code>holdScale</code> | 必須 | <code>number</code> | 手札長押し表示の通常カードに対する倍率。正の値。 |
| <code>detailX</code> | 必須 | <code>number</code> |  |
| <code>detailY</code> | 必須 | <code>number</code> | 一覧右側の詳細カード中心座標px。 |
| <code>progressStartMs</code> | 必須 | <code>number</code> | 円形進捗の表示開始と短押しの上限。実時間ms。 |
| <code>openMs</code> | 必須 | <code>number</code> | 拡大までの長押し時間。progressStartMsより大きい実時間ms。Ctrl非対象。 |
| <code>progressRadius</code> | 必須 | <code>number</code> |  |
| <code>progressWidth</code> | 必須 | <code>number</code> | マウス周囲の進捗の半径・線幅px。 |
| <code>progressColor</code> | 必須 | <code>number</code> |  |
| <code>progressAlpha</code> | 必須 | <code>number</code> | 進捗色0xRRGGBB、不透明度0～1。 |
| <code>progressShadow</code> | 必須 | <code>{ color: number; alpha: number; spread: number; blur: number; offsetX: number; offsetY: number; }</code> | 進捗背面の影。色0xRRGGBB、不透明度0～1、線の広がり・ぼかし範囲・位置補正px。 |
| <code>progressShadow.color</code> | 親を設定時必須 | <code>number</code> |  |
| <code>progressShadow.alpha</code> | 親を設定時必須 | <code>number</code> |  |
| <code>progressShadow.spread</code> | 親を設定時必須 | <code>number</code> |  |
| <code>progressShadow.blur</code> | 親を設定時必須 | <code>number</code> |  |
| <code>progressShadow.offsetX</code> | 親を設定時必須 | <code>number</code> |  |
| <code>progressShadow.offsetY</code> | 親を設定時必須 | <code>number</code> |  |
| <code>shadeAlpha</code> | 必須 | <code>number</code> | 拡大表示の背面暗転。不透明度0～1。 |

### PLAYER_PORTRAIT_RENDERING

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>transitionDuration</code> | 必須 | <code>number</code> | 立ち絵切替の合計時間ms。前半で新画像をフェードイン、後半で旧画像をフェードアウト。ホバー安定待ち後に開始。0で即時。Ctrl早送り対象。 |
| <code>smoothingPixels</code> | 必須 | <code>number</code> | WebGL表示時の平滑化幅px。0で無効。大きいほどぼける。 |

### PORTRAIT_IDLE_MOTION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>breathPeriodMs</code> | 必須 | <code>number</code> |  |
| <code>breathHeight</code> | 必須 | <code>number</code> |  |
| <code>accentMinIntervalMs</code> | 必須 | <code>number</code> |  |
| <code>accentMaxIntervalMs</code> | 必須 | <code>number</code> |  |
| <code>connectionDistance</code> | 必須 | <code>number</code> |  |
| <code>aftershockDistance</code> | 必須 | <code>number</code> |  |
| <code>aftershockMaxRateStacks</code> | 必須 | <code>number</code> |  |
| <code>aftershockMaxRate</code> | 必須 | <code>number</code> |  |
| <code>heldMaxRatePercent</code> | 必須 | <code>number</code> | 我慢値が最大EPの何%で余韻の最大頻度になるか |
| <code>enemyConnectionDistance</code> | 必須 | <code>number</code> |  |
| <code>connectionLeadMs</code> | 必須 | <code>number</code> |  |

### CARD_TEXT_RENDERING

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>scaleResolutions</code> | 必須 | <code>CardTextResolutionPoint[]</code> | 最も近いcardScaleの解像度を使用。配列順は不問。 |
| <code>scaleResolutions[].cardScale</code> | 親を設定時必須 | <code>number</code> | カードの表示倍率。通常手札の160×232を1とする。 |
| <code>scaleResolutions[].resolution</code> | 親を設定時必須 | <code>number</code> | HDでの文字の内部描画倍率。1以上、小数可。 |
| <code>scaleResolutions[].fhdResolution</code> | 任意 | <code>number &#124; undefined</code> | フルHD時の倍率。省略するとHDの1.5倍。 |

### SELECTION_GLOW

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>card</code> | 必須 | <code>{ usableColor: number; unusableColor: number; spread: number; maxAlpha: number; minAlpha: number; dimmedMultiplier: number; pulseDuration: number; }</code> |  |
| <code>card.usableColor</code> | 親を設定時必須 | <code>number</code> | 使用可能なカード。 |
| <code>card.unusableColor</code> | 親を設定時必須 | <code>number</code> | エナジー不足・使用条件不成立。 |
| <code>card.spread</code> | 親を設定時必須 | <code>number</code> | カード等倍時の外側への広がりpx。 |
| <code>card.maxAlpha</code> | 親を設定時必須 | <code>number</code> | 発光の最も強い時の不透明度（0～1）。 |
| <code>card.minAlpha</code> | 親を設定時必須 | <code>number</code> | 脈動の谷の不透明度（0～maxAlpha）。 |
| <code>card.dimmedMultiplier</code> | 親を設定時必須 | <code>number</code> | 透過カードの光を追加で弱める倍率（0～1）。カードの透過もそのまま適用。 |
| <code>card.pulseDuration</code> | 親を設定時必須 | <code>number</code> | 弱まり、再び強まる1周期。正のms。 |
| <code>enemy</code> | 必須 | <code>{ color: number; spread: number; strength: number; riseDuration: number; fadeDuration: number; }</code> |  |
| <code>enemy.color</code> | 親を設定時必須 | <code>number</code> | レティクルに合わせた淡い金色。 |
| <code>enemy.spread</code> | 親を設定時必須 | <code>number</code> | 輪郭の外側への広がりpx。正の値。 |
| <code>enemy.strength</code> | 親を設定時必須 | <code>number</code> | 外側発光の強さ。0で無効。 |
| <code>enemy.riseDuration</code> | 親を設定時必須 | <code>number</code> | 光が外側へ広がる時間。正のms。 |
| <code>enemy.fadeDuration</code> | 親を設定時必須 | <code>number</code> | 光が完全に消えるまでの時間。正のms。 |

### RELIC_HUD_LAYOUT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>x</code> | 必須 | <code>number</code> |  |
| <code>y</code> | 必須 | <code>number</code> |  |
| <code>iconSize</code> | 必須 | <code>number</code> |  |

### PLAYER_STATUS_HUD_LAYOUT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>x</code> | 必須 | <code>number</code> |  |
| <code>y</code> | 必須 | <code>number</code> |  |
| <code>iconSize</code> | 必須 | <code>number</code> |  |

### PLAYER_PORTRAIT_FLASH

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>damageColor</code> | 必須 | <code>number</code> | 通常の乗算Tint。白塗りにはしない。 |
| <code>damageCycleDuration</code> | 必須 | <code>number</code> | 被ダメージの点滅1周期（ms）。 |
| <code>damageFlashCount</code> | 必須 | <code>number</code> | 被ダメージの点滅回数。 |
| <code>orgasmColor</code> | 必須 | <code>number</code> | 絶頂時の淡いピンク。 |
| <code>tintRatio</code> | 必須 | <code>number</code> | 1周期のうち色を付ける割合（0より大きく1未満）。残りは元の画像。 |
| <code>maxTintDuration</code> | 必須 | <code>number</code> | 色を付ける時間の上限（ms）。連続絶頂では周期に比例して短縮。 |

### PLAYER_PORTRAIT_HOVER

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>delayMs</code> | 必須 | <code>number</code> | ホバー開始・解除の判定が連続して続く必要がある実時間ms。0で即時。 |

### TUTORIAL_TIP_PRESENTATION

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>fadeInDuration</code> | 必須 | <code>number</code> | 背景の暗転にかける時間ms。Ctrl早送り対象。0で即時。 |
| <code>inputLockDuration</code> | 必須 | <code>number</code> | 表示後のページ送り・終了を禁止する実時間ms。Ctrlでは短縮しない。 |

### ICON_HUD_LAYOUT

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>gap</code> | 必須 | <code>number</code> |  |
| <code>statusColumns</code> | 必須 | <code>number</code> |  |
| <code>statusRowGap</code> | 必須 | <code>number</code> | 上にはみ出す個数表示と前の行が重ならない余白。 |
| <code>enemyStatusSize</code> | 必須 | <code>number</code> |  |

### ICON_APPEARANCE

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>Status</code> | 必須 | <code>{ fallbackColor: number; borderColor: number; borderAlpha: number; fontSize: number; compactFontSize: number; }</code> |  |
| <code>Status.fallbackColor</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Status.borderColor</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Status.borderAlpha</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Status.fontSize</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Status.compactFontSize</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Relic</code> | 必須 | <code>{ fallbackColor: number; borderColor: number; borderAlpha: number; fontSize: number; compactFontSize: number; }</code> |  |
| <code>Relic.fallbackColor</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Relic.borderColor</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Relic.borderAlpha</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Relic.fontSize</code> | 親を設定時必須 | <code>number</code> |  |
| <code>Relic.compactFontSize</code> | 親を設定時必須 | <code>number</code> |  |
| <code>borderWidth</code> | 必須 | <code>number</code> | 代替表示の枠線幅px。画像表示時は枠線と背景を隠す。 |
| <code>textColor</code> | 必須 | <code>string</code> |  |
| <code>fallbackTextLength</code> | 必須 | <code>number</code> | iconText省略時の文字数。レリックは名称、状態異常はIDから取得。 |
| <code>compactCountThreshold</code> | 必須 | <code>number</code> | スタック数がこの値を超えるとcompactFontSizeを使用。 |
| <code>maxDisplayedStacks</code> | 必須 | <code>number</code> | 状態異常のスタック表示上限。 |
| <code>imageCountStrokeColor</code> | 必須 | <code>string</code> |  |
| <code>imageCountStrokeWidth</code> | 必須 | <code>number</code> |  |
| <code>statusCounter</code> | 必須 | <code>{ offsetX: number; offsetY: number; fontSize: number; stackPrefix: string; turnPrefix: string; }</code> | 右端をアイコン右端に揃え、上方向に半分はみ出す。補正px。 |
| <code>statusCounter.offsetX</code> | 親を設定時必須 | <code>number</code> |  |
| <code>statusCounter.offsetY</code> | 親を設定時必須 | <code>number</code> |  |
| <code>statusCounter.fontSize</code> | 親を設定時必須 | <code>number</code> |  |
| <code>statusCounter.stackPrefix</code> | 親を設定時必須 | <code>string</code> |  |
| <code>statusCounter.turnPrefix</code> | 親を設定時必須 | <code>string</code> |  |
| <code>relicGlow</code> | 必須 | <code>{ color: number; spread: number; angularSamples: number; idleStrength: number; activeStrength: number; }</code> | spreadは通常アイコン表示時のpx（拡大に追従）。angularSamplesはキャッシュ生成時の方向数（8以上、4の倍数へ切上げ）。 |
| <code>relicGlow.color</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicGlow.spread</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicGlow.angularSamples</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicGlow.idleStrength</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicGlow.activeStrength</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicActivation</code> | 必須 | <code>{ scale: number; growDuration: number; glowRiseDuration: number; glowHoldDuration: number; glowFadeDuration: number; shrinkDuration: number; }</code> | 拡大→発光→減光→縮小。時間ms、Ctrl早送り対象。 |
| <code>relicActivation.scale</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicActivation.growDuration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicActivation.glowRiseDuration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicActivation.glowHoldDuration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicActivation.glowFadeDuration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicActivation.shrinkDuration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicCounter</code> | 必須 | <code>{ offsetX: number; offsetY: number; fontSize: number; textColor: string; backgroundColor: string; }</code> |  |
| <code>relicCounter.offsetX</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicCounter.offsetY</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicCounter.fontSize</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relicCounter.textColor</code> | 親を設定時必須 | <code>string</code> |  |
| <code>relicCounter.backgroundColor</code> | 親を設定時必須 | <code>string</code> |  |
| <code>relicRewardSize</code> | 必須 | <code>number</code> |  |
| <code>relicRewardFontSize</code> | 必須 | <code>number</code> | 報酬候補内のアイコンサイズと代替文字サイズpx。 |

### RIBBON_HUD

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>resolution</code> | 必須 | <code>number</code> | Canvas内部解像度。1以上。画像は生成済みCanvasを更新して再利用。 |
| <code>fps</code> | 必須 | <code>number</code> | 液面・雫の描画頻度。正数。ゲーム内時間はCtrl早送りに追従。 |
| <code>nameGap</code> | 必須 | <code>number</code> | 名前本文の下端からHPゲージ本体上端までの間隔px（外側の筆跡を除く）。 |
| <code>hpColors</code> | 必須 | <code>string[]</code> | 暗部・基色・ハイライト。 |
| <code>lowHpColors</code> | 必須 | <code>string[]</code> |  |
| <code>epColors</code> | 必須 | <code>string[]</code> |  |
| <code>epResidue</code> | 必須 | <code>{ fresh: number; faded: number; faint: number; fadeMs: number; dropSpacing: number; dropFollow: number; flareChance: number; }</code> |  |
| <code>epResidue.fresh</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epResidue.faded</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epResidue.faint</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epResidue.fadeMs</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epResidue.dropSpacing</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epResidue.dropFollow</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epResidue.flareChance</code> | 親を設定時必須 | <code>number</code> | 途中から左右に広がって下端まで流れる液跡の割合。 |
| <code>epRim</code> | 必須 | <code>{ appearMs: number; fallMs: number; outward: number; travel: number[]; height: number[]; }</code> |  |
| <code>epRim.appearMs</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epRim.fallMs</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epRim.outward</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epRim.travel</code> | 親を設定時必須 | <code>number[]</code> |  |
| <code>epRim.height</code> | 親を設定時必須 | <code>number[]</code> |  |
| <code>epFlex</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>epFlex.frame</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.frameContraction</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.liquid</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.idleMin</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.idleMax</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.idleSpread</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.idleTempo</code> | 親を設定時必須 | <code>{ slow: number; fast: number; fastBpm: number; }</code> | BPMに応じて指標別の振幅を線形に減衰。170以上は下限で固定。 |
| <code>epFlex.idleTempo.slow</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.idleTempo.fast</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.idleTempo.fastBpm</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.idleVariation</code> | 親を設定時必須 | <code>number</code> | 拍ごとに縦の収縮と右への伸びを同じ割合で最大30%弱める。 |
| <code>epFlex.rise</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.tremor</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.tremorPeriod</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.resetDuration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.flashDip</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.firstEjection</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epFlex.betweenEjections</code> | 親を設定時必須 | <code>number</code> |  |
| <code>reserveColors</code> | 必須 | <code>string[]</code> |  |
| <code>blockColors</code> | 必須 | <code>string[]</code> |  |
| <code>retainedBlockColors</code> | 必須 | <code>string[]</code> | EPと快感値下限の中間の紫。 |
| <code>retainedBlockRelicIds</code> | 必須 | <code>string[]</code> | 所持中、ゲージ・盾・数値を紫系にするレリックID。 |
| <code>blockTextColor</code> | 必須 | <code>string</code> |  |
| <code>retainedBlockTextColor</code> | 必須 | <code>string</code> |  |
| <code>blockRowHeight</code> | 必須 | <code>number</code> |  |
| <code>blockRowGap</code> | 必須 | <code>number</code> |  |
| <code>blockTopOffset</code> | 必須 | <code>number</code> |  |
| <code>shieldOffsetX</code> | 必須 | <code>number</code> |  |
| <code>blockDuration</code> | 必須 | <code>number</code> |  |
| <code>blockBreakDuration</code> | 必須 | <code>number</code> | ブロック値補間とHUD盾の破壊。追加待機はしない。 |
| <code>enemyReleaseDuration</code> | 必須 | <code>number</code> | 放出速度の基準ms。先頭待機を省いてMAX到達時開始。 |
| <code>enemyPulses</code> | 必須 | <code>{ start: number; end: number; remaining: number; }[]</code> |  |
| <code>enemyPulses[].start</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyPulses[].end</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyPulses[].remaining</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyEjection</code> | 必須 | <code>{ streamCount: number; streamWidth: number; dropletCount: number; dropletRadius: number; reach: number; spread: number; }</code> |  |
| <code>enemyEjection.streamCount</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyEjection.streamWidth</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyEjection.dropletCount</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyEjection.dropletRadius</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyEjection.reach</code> | 親を設定時必須 | <code>number</code> |  |
| <code>enemyEjection.spread</code> | 親を設定時必須 | <code>number</code> |  |
| <code>playerDrain</code> | 必須 | <code>{ minDuration: number; fallDistance: number; outletCount: number; rightBias: number; delay: number[]; cycle: number[]; radius: number[]; drift: number[]; }</code> |  |
| <code>playerDrain.minDuration</code> | 親を設定時必須 | <code>number</code> | 点滅が短くても溢れ演出を流す最低時間ms。戦闘処理は待たない。 |
| <code>playerDrain.fallDistance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>playerDrain.outletCount</code> | 親を設定時必須 | <code>number</code> |  |
| <code>playerDrain.rightBias</code> | 親を設定時必須 | <code>number</code> |  |
| <code>playerDrain.delay</code> | 親を設定時必須 | <code>number[]</code> |  |
| <code>playerDrain.cycle</code> | 親を設定時必須 | <code>number[]</code> |  |
| <code>playerDrain.radius</code> | 親を設定時必須 | <code>number[]</code> |  |
| <code>playerDrain.drift</code> | 親を設定時必須 | <code>number[]</code> | 最小・最大。delay/cycleは溢れ演出全体に対する比率、その他px。 |

## voices.ts

[src/data/voices.ts](../../src/data/voices.ts) ／ [意味・単位・手順](audio.md)

### VOICE_FACTORS

型: <code>string[]</code>

### VOICE_RESTRICTIONS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### TURN_START_VOICE_STATUSES

型: <code>readonly ["MultipleOrgasmsTorture", "OrgasmsHell", "MultipleOrgasms"]</code>

### VOICE_TRACKS

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |

### HEAD_TOUCH_VOICE_RULE

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>event</code> | 必須 | <code>VoiceEvent</code> |  |
| <code>when</code> | 必須 | <code>(string &#124; readonly string[])[]</code> |  |
| <code>intervals</code> | 任意 | <code>"hpDamage" &#124; "headTouch" &#124; "aftershockBreath" &#124; "normalCue" &#124; undefined</code> | normalCueは通常の開始点から処理中は継続し、完了後の次の区切りで停止。他の指定は同名の登録区間。 |

### VOICE_COOLDOWN

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>releaseThreshold</code> | 必須 | <code>number</code> |  |
| <code>strongReleaseFile</code> | 必須 | <code>string</code> |  |
| <code>bands</code> | 必須 | <code>{ minIntensity: number; files: string[]; }[]</code> |  |
| <code>bands[].minIntensity</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bands[].files</code> | 親を設定時必須 | <code>string[]</code> |  |

### VICTORY_DEFAULT_VOICE

型: <code>string</code>

### TITLE_VOICES

| 設定パス | 必須／任意 | 型 | 注記 |
| --- | --- | --- | --- |
| <code>base</code> | 必須 | <code>string</code> |  |
| <code>touchB</code> | 必須 | <code>string</code> |  |
| <code>touchBTurnedOn</code> | 必須 | <code>string</code> |  |
| <code>sigilTurnedOn</code> | 必須 | <code>string</code> |  |

## 非公開の設定とヘルパー

- [enemySprites.ts](../../src/data/enemySprites.ts) のspriteは素材設定の補完ヘルパー。引数と既定値を変える場合は全呼出しへの影響を確認。
- [effectBuilders.ts](../../src/data/effectBuilders.ts) のdefineCard、defineEnemyIntent、defineRelic、effect、conditionは入力を正規化する関数。設定値ではありません。

生成元: tools/docs/generate-reference.mjs。手編集せず、意味の説明は該当マニュアルへ追加してください。
