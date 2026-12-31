# 定義と実装を探す

対象の実ファイルを開き、右欄の名前を検索します。複合状態はキーの anyOf などを、個別データは登録IDの項目を確認します。

## 共通

| 確認する内容 | 実ファイル | 定義・関数 |
| --- | --- | --- |
| 複合状態と判定条件 | [src/data/playerStates.ts](../../src/data/playerStates.ts) | `PLAYER_STATE_CONDITIONS`、`PlayerStateDefinition` |
| 状態ID・対象・効果・感度の生成 | [src/data/statuses.ts](../../src/data/statuses.ts) | `StatusEffect`、`STATUS_DESCRIPTIONS`、`defineSensitivityStatuses` |
| プレイヤーの初期設定 | [src/data/player.ts](../../src/data/player.ts) | `PLAYER_DEFINITION` |
| 部位の表記と置換 | [src/data/bodyParts.ts](../../src/data/bodyParts.ts) | `BODY_PART_TOKENS`、`BODY_PART_STAT_PART`、`BODY_PART_DEFAULT_NAMES`、`BODY_PART_NAMES` |
| 日英の形式 | [src/models/localization.ts](../../src/models/localization.ts) | `LocalizedText` |
| 条件の入力と演算子 | [src/models/types.ts](../../src/models/types.ts) | `ConditionDefinition`、`ConditionKind`、`ConditionOperator`、`ConditionTarget` |
| 条件の評価・対象の補完 | [src/models/conditions.ts](../../src/models/conditions.ts) | `evaluateConditions`、`conditionTarget`、`playerStateValues` |

## 戦闘

| 確認する内容 | 実ファイル | 定義・関数 |
| --- | --- | --- |
| イベント・入力形式 | [src/models/types.ts](../../src/models/types.ts) | `FLAVOR_EVENTS`、`BattleFlavorSet`、`BattleFlavorEntry`、`BattleFlavorVariant`、`BattleFlavorLine`、`BattleEventContext`、`BattleLogKind` |
| 効果の対象・発動時点 | [src/models/types.ts](../../src/models/types.ts) | `EffectDefinition`、`EffectTarget`、`EffectKind`、`EFFECT_TIMINGS`、`EP_DAMAGE_PARTS`、`StatusTriggerDefinition`、`RelicTriggerDefinition` |
| 入力型と組み立て | [src/data/effectBuilders.ts](../../src/data/effectBuilders.ts) | `CardDefinitionInput`、`EnemyIntentInput`、`RelicDefinitionInput`、`condition`、`effect`、`defineCard`、`defineEnemyIntent`、`defineRelic` |
| カードと固有の台詞 | [src/data/cards.ts](../../src/data/cards.ts) | `CARD_DEFINITIONS` |
| 敵・特性別の反応 | [src/data/enemies.ts](../../src/data/enemies.ts) | `ENEMY_DEFINITIONS`、`ENEMY_TRAIT_REACTIONS` |
| レリック | [src/data/relics.ts](../../src/data/relics.ts) | `RELIC_DEFINITIONS` |
| 共通の台詞と描写 | [src/data/flavorCatalog.ts](../../src/data/flavorCatalog.ts) | `GLOBAL_FLAVORS`、`globalFlavorEntries` |
| 吹き出しの判定順・候補 | [src/data/reactions.ts](../../src/data/reactions.ts) | `REACTION_ROUTES`、`REACTION_TABLES`、`REACTION_UI`、`SILENT_REACTION`、`NO_SPEECH` |
| 吹き出しの抽選 | [src/models/reactions.ts](../../src/models/reactions.ts) | `reactionFlags`、`reactionOptions`、`chooseReaction`、`headTouchBubble` |
| 発火箇所と置換値 | [src/scenes/BattleScene.ts](../../src/scenes/BattleScene.ts) | `BattleScene.addFlavorEvent`、`BattleScene.addGlobalFlavorEvent`、`BattleScene.flavorReplacements` |

## 会話

| 確認する内容 | 実ファイル | 定義・関数 |
| --- | --- | --- |
| シナリオとイベントへの接続 | [src/data/conversations.ts](../../src/data/conversations.ts) | `CONVERSATIONS`、`CONVERSATION_EVENTS`、`DEFEAT_CONVERSATIONS` |
| ページ・条件・区間の入力 | [src/data/conversations.ts](../../src/data/conversations.ts) | `ConversationPage`、`ConversationPageCondition`、`ConversationEventMetadata`、`ConversationVoiceRange`、`ConversationVoiceClip`、`ConversationBaseCut` |
| マップの到着・選択後・脇道見送り | [src/data/map.ts](../../src/data/map.ts) | `MAP_STAGES`、`MAP_EVENTS`、`MAP_SIDES`、`MapEvent`、`MapOption` |
| 戦闘の分岐と呼び出し | [src/data/eventBattles.ts](../../src/data/eventBattles.ts) | `EVENT_BATTLES`、`EventBattleDefinition` |
| 画面の切り替えと演出 | [src/data/conversationTransitions.ts](../../src/data/conversationTransitions.ts) | `ConversationBackgroundTransition`、`ConversationHeartbeat`、`ConversationMotion`、`ConversationTint`、`CONVERSATION_TRANSITIONS` |
| 曲と再生場面 | [src/data/bgm.ts](../../src/data/bgm.ts) | `BGM_TRACKS`、`BGM_BINDINGS` |
| 音声と登録区間 | [src/data/voices.ts](../../src/data/voices.ts) | `VOICE_TRACKS` |
| 効果音 | [src/data/soundEffects.ts](../../src/data/soundEffects.ts) | `SE_FILES` |
