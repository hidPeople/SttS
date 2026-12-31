# 入力型の全項目リファレンス

[マニュアル目次](README.md) / [設定定数](reference-config.md)

この文書は型から生成します。現在のバランス数値・登録カード一覧は複製しません。型上の必須／任意と、動作上の条件付き必須は別です。各型の「使い方」を併読してください。参照欄が空でも、型名のリンクと「使い方」から意味・参照先・省略時の動作を確認してください。

カード／敵行動／レリックはビルダー入力型を掲載し、生成後の内部集計型を除外しています。EffectDefinitionだけは直書きの型です。effect()を使うとtimesを省略できます。


主な入力: [カード](#carddefinitioninput) / [効果](#effectdefinition) / [条件](#conditiondefinition) / [敵](#enemydefinition) / [行動](#enemyintentinput) / [状態](#statusdefinition) / [レリック](#relicdefinitioninput) / [プレイヤー](#playerdefinition) / [会話](#conversationpage) / [Tips](#tutorialtipdefinition) / [立ち絵](#characterportraitplacement) / [スプライト](#spritedefinition)

## AttackAttribute

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'strike' &#124; 'slash' &#124; 'slice' &#124; 'love' &#124; 'blackLove' &#124; 'mucus' &#124; 'aphrodisiacMucus'</code>

## EpDamagePart

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>typeof EP_DAMAGE_PARTS[number]</code>

## EpDamagePartMode

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'static' &#124; 'actorIntruded' &#124; 'lastPlayerEpDamageParts'</code>

## EffectTarget

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'player' &#124; 'self' &#124; 'selectedEnemy' &#124; 'triggerEnemy' &#124; 'allEnemies'</code>

## EffectKind

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'repeatSequence' &#124; 'blockToHpDamage' &#124; 'epHold' &#124; 'epReserveGain' &#124; 'inspectDeck' &#124; 'exhaustHandDraw' &#124; 'removeGeneratedCards' &#124; 'transformGeneratedCards' &#124; 'chooseEffect' &#124; 'clearConnections' &#124; 'hpDamage' &#124; 'epDamage' &#124; 'hpHeal' &#124; 'epHeal' &#124; 'epReserveHeal' &#124; 'block' &#124; 'drawCards' &#124; 'addCardToHand' &#124; 'energyGain' &#124; 'status' &#124; 'removeStatus' &#124; 'discardHand' &#124; 'setEpReserve' &#124; 'setEpReserveRatio' &#124; 'setEp' &#124; 'setEpRatio' &#124; 'retainBlock' &#124; 'hpDrain'</code>

## StatusOwner

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'player' &#124; 'enemy'</code>

## StatusConsumeRule

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'none' &#124; 'one' &#124; 'allWhileEnergy'</code>

## StatusVisualKey

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'breathAndEnergyPulse' &#124; 'playerTremble' &#124; 'addCardFromPlayerFadeIn' &#124; 'faintedDrop'</code>

## StatusModifierKind

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'epDamageTakenMultiplier' &#124; 'hpDamageTakenMultiplier' &#124; 'epMaxMultiplier'</code>

## CardPlayCondition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'none' &#124; 'noCardsPlayedThisTurn'</code>

## CardCategory

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'attack' &#124; 'utility' &#124; 'caress' &#124; 'lust' &#124; 'physiology' &#124; 'remedy' &#124; 'noMotion'</code>

## EnemyTrait

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'male' &#124; 'softBody' &#124; 'sexToy'</code>

## Rarity

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'starter' &#124; 'common' &#124; 'uncommon' &#124; 'rare' &#124; 'event'</code>

## BattleEventSource

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'card' &#124; 'enemyIntent' &#124; 'relic' &#124; 'status' &#124; 'system'</code>

## BattleLogKind

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'system' &#124; 'status' &#124; 'important' &#124; 'narration' &#124; 'quote'</code>

## StatusNoticeLevel

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'normal' &#124; 'important'</code>

## EnemyDeathCause

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

<code>'hpDamage' &#124; 'hpDrain' &#124; 'selfHpDamage'</code>

## BodyPartStatusKind

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'insert' &#124; 'intruded'</code>

## BattleFlavorEvent

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>DeepValueOf&lt;typeof FLAVOR_EVENTS&gt;</code>

## ConditionTarget

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'player' &#124; 'actor' &#124; 'self' &#124; 'selectedEnemy' &#124; 'triggerEnemy' &#124; 'statusOwner'</code>

## ConditionKind

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'status' &#124; 'relic' &#124; 'enemyTrait' &#124; 'enemyHasBindingAction' &#124; 'enemyOrgasmAftershocks' &#124; 'hasEp' &#124; 'enemyHasEIntents' &#124; 'bodyPartStatus' &#124; 'activeCardSelfEpPart' &#124; 'playerState' &#124; 'cardsPlayedThisTurn' &#124; 'intentUsageCount' &#124; 'playerOrgasmsThisBattle' &#124; 'flavorValue' &#124; 'purgeCausedOrgasm' &#124; 'purgeWillCauseOrgasm' &#124; 'isPlayerTurn' &#124; 'hp' &#124; 'hpPercent' &#124; 'ep' &#124; 'epPercent' &#124; 'block' &#124; 'aliveEnemyCount'</code>

## ConditionOperator

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'eq' &#124; 'notEq' &#124; 'gt' &#124; 'gte' &#124; 'lt' &#124; 'lte' &#124; 'has' &#124; 'notHas'</code>

## EffectTiming

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>typeof EFFECT_TIMINGS[keyof typeof EFFECT_TIMINGS]</code>

## HpDrainValue

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>number &#124; 'targetMaxEp'</code>

## EpRatioBase

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'playerMaxEp' &#124; 'playerCurrentEp' &#124; 'playerEpReserve'</code>

## EffectPercentOf

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'playerMaxHp' &#124; 'playerMaxEp' &#124; 'playerBaseMaxEp' &#124; 'selfCurrentHp' &#124; 'selfMaxEp' &#124; 'targetMaxEp'</code>

## CardAddVariant

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'default' &#124; 'purgeForStatusOwner' &#124; 'pulloutForStatusOwner' &#124; 'wriggleFreeForStatusOwner'</code>

## StatusApplication

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [StatusEffect](reference-types.md#statuseffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>effect</code> | 必須 | <code>StatusEffect</code> | StatusEffectから選ぶ初期付与状態ID。 |
| <code>stacks</code> | 必須 | <code>number</code> |  |

## QuoteActing

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

<code>'torture' &#124; 'hell' &#124; 'craving' &#124; 'breathless' &#124; 'battered' &#124; 'aroused' &#124; 'general' &#124; 'common'</code>

## BattleFlavorLine

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [QuoteActing](reference-types.md#quoteacting) / [ReactionBubble](reference-types.md#reactionbubble) / [ReactionCry](reference-types.md#reactioncry) / [LocalizedText](reference-types.md#localizedtext) / [BattleLogKind](reference-types.md#battlelogkind) / [ConditionDefinition](reference-types.md#conditiondefinition)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>acting</code> | 任意 | <code>QuoteActing[]</code> |  |
| <code>epOutcome</code> | 任意 | <code>'peak' &#124; 'below'</code> | 未指定は両方で使う |
| <code>holdApproach</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>holdApproach.acting</code> | 親を設定時必須 | <code>QuoteActing[]</code> |  |
| <code>holdApproach.only</code> | 任意 | <code>boolean</code> |  |
| <code>holdApproach.fallback</code> | 任意 | <code>boolean</code> |  |
| <code>bubble</code> | 任意 | <code>ReactionBubble</code> | カードホバー・立ち絵タッチの枠。引用符は台詞、丸括弧は思考。 |
| <code>cry</code> | 任意 | <code>ReactionCry</code> |  |
| <code>link</code> | 任意 | <code>LocalizedText</code> |  |
| <code>kind</code> | 必須 | <code>BattleLogKind</code> |  |
| <code>text</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND）。個々の抽選候補を絞るAND条件。省略時は候補に残す。 |

## BattleFlavorVariant

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [ConditionDefinition](reference-types.md#conditiondefinition) / [BattleLogKind](reference-types.md#battlelogkind) / [BattleFlavorLine](reference-types.md#battleflavorline)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>suppressKinds</code> | 任意 | <code>BattleLogKind[]</code> | 条件成立時、この種類の後続候補を抑止。既に先行候補が選ばれた種類は維持。 |
| <code>lines</code> | 必須 | <code>BattleFlavorLine[]</code> |  |

## BattleFlavorEntry

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [BattleFlavorLine](reference-types.md#battleflavorline) / [BattleFlavorVariant](reference-types.md#battleflavorvariant)

<code>BattleFlavorLine &#124; BattleFlavorVariant</code>

## BattleFlavorSet

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [BattleFlavorEvent](reference-types.md#battleflavorevent) / [BattleFlavorEntry](reference-types.md#battleflavorentry)

<code>Partial&lt;Record&lt;BattleFlavorEvent, BattleFlavorEntry[]&gt;&gt;</code>

## ReactionBubble

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](editor.md)

<code>'cloud' &#124; 'wing' &#124; 'milk' &#124; 'heart' &#124; 'honey' &#124; 'memo' &#124; 'pant' &#124; 'dizzy' &#124; 'pulse' &#124; 'splash' &#124; 'avalanche' &#124; 'breach' &#124; 'overload' &#124; 'rupture' &#124; 'bleed' &#124; 'nectar' &#124; 'burst' &#124; 'gasp'</code>

## ReactionCry

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](editor.md)

<code>'sharp' &#124; 'twitch' &#124; 'double' &#124; 'loose' &#124; 'lean' &#124; 'waist'</code>

## ReactionFlag

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](editor.md)

関連する型: [PlayerState](reference-types.md#playerstate) / [EnemyTrait](reference-types.md#enemytrait) / [CardCategory](reference-types.md#cardcategory)

<code>PlayerState &#124; EnemyTrait &#124; CardCategory &#124; 'DesperateToCum' &#124; 'Frustrated' &#124; 'MultipleOrgasmsTorture' &#124; 'sameCardName' &#124; 'selfOnly' &#124; 'orgasmCrisis' &#124; 'prologue' &#124; 'Starvation' &#124; 'OrgasmsHell' &#124; 'InHeat' &#124; 'Horny' &#124; 'mildDesire' &#124; 'vaConnected' &#124; 'vaInserted' &#124; 'maleInsert' &#124; 'defensiveInsert' &#124; 'intrusion' &#124; 'slimeIntrusion' &#124; 'defensiveConnection' &#124; 'edgingAddiction' &#124; 'arousalLevel' &#124; 'heldFull' &#124; 'held' &#124; 'willPeak' &#124; 'enemyHp' &#124; 'enemyEp' &#124; 'selfEp' &#124; 'hold' &#124; 'escape' &#124; 'charm' &#124; 'energy' &#124; 'paidAftershocks' &#124; 'peakedThisTurn' &#124; 'cravingLock' &#124; 'boundLock' &#124; 'mouthLock' &#124; 'connectionLock' &#124; 'arousalLock'</code>

## ReactionTable

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](editor.md)

<code>'heldSelf' &#124; 'idle' &#124; 'portrait' &#124; 'blocked' &#124; 'exhaustion' &#124; 'craving' &#124; 'remedy' &#124; 'escape' &#124; 'focus' &#124; 'damage' &#124; 'enemyEp' &#124; 'bothEp' &#124; 'selfEp' &#124; 'hold' &#124; 'utility' &#124; 'physiology' &#124; 'charm'</code>

## ReactionQuote

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](editor.md)

関連する型: [ReactionBubble](reference-types.md#reactionbubble) / [ReactionCry](reference-types.md#reactioncry)

<code>string &#124; { en: string; ja: string; bubble?: ReactionBubble; cry?: ReactionCry &#124; 'normal'; }</code>

## ReactionRule

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](editor.md)

関連する型: [ReactionCry](reference-types.md#reactioncry) / [LocalizedText](reference-types.md#localizedtext) / [ReactionFlag](reference-types.md#reactionflag) / [ConditionDefinition](reference-types.md#conditiondefinition) / [ReactionBubble](reference-types.md#reactionbubble) / [ReactionQuote](reference-types.md#reactionquote)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>idleFor</code> | 任意 | <code>string[]</code> | 待機時、このうちいずれかの基本グループが選ばれた場合だけ追加抽選 |
| <code>pool</code> | 任意 | <code>string</code> | 同じ抽選グループの一致行をまとめる |
| <code>cry</code> | 任意 | <code>ReactionCry</code> | しっぽを付けない輪郭 |
| <code>link</code> | 任意 | <code>LocalizedText</code> | 同じ枠を連結する続きの台詞 |
| <code>when</code> | 任意 | <code>ReactionFlag[]</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>bubble</code> | 必須 | <code>ReactionBubble</code> |  |
| <code>quotes</code> | 必須 | <code>ReactionQuote[]</code> |  |
| <code>gagged</code> | 任意 | <code>ReactionQuote[]</code> |  |

## ReactionRoute

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](editor.md)

関連する型: [ReactionFlag](reference-types.md#reactionflag) / [ReactionTable](reference-types.md#reactiontable)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>when</code> | 必須 | <code>ReactionFlag[]</code> |  |
| <code>tables</code> | 必須 | <code>ReactionTable[]</code> |  |

## ConditionDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [ConditionKind](reference-types.md#conditionkind) / [ConditionOperator](reference-types.md#conditionoperator) / [ConditionTarget](reference-types.md#conditiontarget) / [StatusEffect](reference-types.md#statuseffect) / [StatusApplication](reference-types.md#statusapplication) / [EnemyTrait](reference-types.md#enemytrait) / [EpDamagePart](reference-types.md#epdamagepart) / [BodyPartStatusKind](reference-types.md#bodypartstatuskind) / [PlayerState](reference-types.md#playerstate)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>kind</code> | 必須 | <code>ConditionKind</code> |  |
| <code>operator</code> | 必須 | <code>ConditionOperator</code> |  |
| <code>target</code> | 任意 | <code>ConditionTarget</code> |  |
| <code>status</code> | 任意 | <code>StatusEffect</code> | statuses.ts / STATUS_DESCRIPTIONS（StatusEffect） |
| <code>statuses</code> | 任意 | <code>StatusEffect[]</code> | StatusEffect。所有者別の初期状態はStatusApplication |
| <code>enemyTrait</code> | 任意 | <code>EnemyTrait</code> |  |
| <code>enemyTraits</code> | 任意 | <code>EnemyTrait[]</code> |  |
| <code>parts</code> | 任意 | <code>EpDamagePart[]</code> | types.ts / EP_DAMAGE_PARTS |
| <code>bodyPartStatusKinds</code> | 任意 | <code>BodyPartStatusKind[]</code> |  |
| <code>playerState</code> | 任意 | <code>PlayerState</code> |  |
| <code>relicId</code> | 任意 | <code>string</code> | 所持relicIds内のID（新規登録はキーとidを一致） |
| <code>relicIds</code> | 任意 | <code>string[]</code> | 所持レリックID配列 |
| <code>value</code> | 任意 | <code>number &#124; boolean</code> |  |
| <code>valueKey</code> | 任意 | <code>string</code> |  |

## CardDisplayNameRule

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](cards.md)

関連する型: [ConditionDefinition](reference-types.md#conditiondefinition) / [LocalizedText](reference-types.md#localizedtext)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>artworkId</code> | 任意 | <code>string</code> |  |
| <code>conditions</code> | 必須 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>name</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |

## EffectDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [StatusEffect](reference-types.md#statuseffect) / [ConditionDefinition](reference-types.md#conditiondefinition) / [EffectKind](reference-types.md#effectkind) / [EffectTarget](reference-types.md#effecttarget) / [EffectPercentOf](reference-types.md#effectpercentof) / [EpRatioBase](reference-types.md#epratiobase) / [AttackAttribute](reference-types.md#attackattribute) / [EpDamagePart](reference-types.md#epdamagepart) / [EpDamagePartMode](reference-types.md#epdamagepartmode) / [CardAddVariant](reference-types.md#cardaddvariant) / [ConditionTarget](reference-types.md#conditiontarget) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>tipAction</code> | 任意 | <code>LocalizedText &#124; false</code> | 状態・レリックTipsでこの効果の動作部分を意訳。falseはこの効果だけ非表示。 |
| <code>sequence</code> | 任意 | <code>EffectDefinition[]</code> | repeatSequenceの1巡分。記載順に実行。 |
| <code>hpCost</code> | 任意 | <code>number</code> | repeatSequenceの各回に支払うHP。ブロックを無視し、支払後HP1以上を必要とする。 |
| <code>statusCost</code> | 任意 | <code>オブジェクト（下位項目参照）</code> | repeatSequenceの各回に消費する状態。 |
| <code>statusCost.status</code> | 親を設定時必須 | <code>StatusEffect</code> | statuses.ts / STATUS_DESCRIPTIONS（StatusEffect） |
| <code>statusCost.amount</code> | 親を設定時必須 | <code>number</code> |  |
| <code>unlessPlayerOrgasm</code> | 任意 | <code>boolean</code> | 今回のカード使用で一度でも絶頂した場合は実行しない。 |
| <code>takeCount</code> | 任意 | <code>number</code> | inspectDeck: 手札へ取る枚数（1以上）。候補不足なら存在枚数まで。 |
| <code>choices</code> | 任意 | <code>EffectDefinition[]</code> | chooseEffect: 選択肢。textIdとgrowthUsesで個体別の成長を設定。 |
| <code>growthUses</code> | 任意 | <code>number</code> | chooseEffect: 成長が起こる使用回数。省略時0、非負整数。 |
| <code>connectionParts</code> | 任意 | <code>('M' &#124; 'V' &#124; 'A')[]</code> | clearConnections: 解除する部位。1件以上。 |
| <code>targetConditions</code> | 任意 | <code>ConditionDefinition[]</code> | 対象ごとに判定する追加条件。selectedEnemyは現在解決する敵。 |
| <code>textId</code> | 任意 | <code>string</code> | 同一対象・効果が複数ある時の説明参照名。カード内で一意。{effect.名前.amount}等で使用。 |
| <code>kind</code> | 必須 | <code>EffectKind</code> | 必須: 効果の種類。専用オプション・例外はEffectKindの各行を参照。 |
| <code>target</code> | 必須 | <code>EffectTarget</code> | 必須: 効果対象。プレイヤー専用効果にはplayerを指定。 |
| <code>amount</code> | 必須 | <code>number</code> | 必須: 基本量（通常0以上）。割合設定は0～1、energyGainは負数可。未使用の効果は0。 |
| <code>times</code> | 必須 | <code>number</code> | 直書きでは必須。effect()のoptionsでは任意、省略1。一部kindは繰返し対象外。 |
| <code>percentOf</code> | 任意 | <code>EffectPercentOf</code> | 基準値×amount。epDamageは端数を保持し、他は切上げ。直接割合設定の2種には使用しない。 |
| <code>ratioBase</code> | 任意 | <code>EpRatioBase</code> | setEpRatio/setEpReserveRatio専用。省略時playerMaxEp。選択した基準値×amountを切捨て、繰返し時は毎回再取得。 |
| <code>status</code> | 任意 | <code>StatusEffect</code> | statuses.ts / STATUS_DESCRIPTIONS（StatusEffect）。status時必須。removeStatusの解除対象、部位別追加カードの原因状態にも使用。 |
| <code>statusGroup</code> | 任意 | <code>string</code> | exclusiveGroup名。status は amount 段階上げ、removeStatus はグループを解除。status と排他。 |
| <code>stacks</code> | 任意 | <code>number</code> | status用: 正の整数。省略時は計算済みamountを付与数とする。 |
| <code>attackAttribute</code> | 任意 | <code>AttackAttribute</code> | types.ts / AttackAttribute → DAMAGE_SPRITE_EFFECTS。攻撃演出の属性。strike/slash/slice/love/blackLove/mucus/aphrodisiacMucus。 |
| <code>damageEffectPart</code> | 任意 | <code>EpDamagePart</code> | プレイヤーへのhpDamageの攻撃演出位置。省略時は従来の中央。快感値や感度計算には影響しない。 |
| <code>epDamageParts</code> | 任意 | <code>EpDamagePart[]</code> | types.ts / EP_DAMAGE_PARTS。快感値付与の部位: A/B/C/V/M。複数指定可。 |
| <code>epDamagePartRules</code> | 任意 | <code>オブジェクト配列（下位項目参照）</code> | 最初に条件が一致した部位を使用。未一致なら通常の部位設定を使用。 |
| <code>epDamagePartRules[].conditions</code> | 親を設定時必須 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>epDamagePartRules[].parts</code> | 親を設定時必須 | <code>EpDamagePart[]</code> | types.ts / EP_DAMAGE_PARTS |
| <code>epDamagePartMode</code> | 任意 | <code>EpDamagePartMode</code> | static=指定部位 / actorIntruded=実行主体の侵入部位 / lastPlayerEpDamageParts=プレイヤーが直前に快感を受けた部位。 |
| <code>cardId</code> | 任意 | <code>string</code> | cards.ts / CARD_DEFINITIONSのキー。addCardToHand時必須: CARD_DEFINITIONSの登録キー。 |
| <code>cardAddVariant</code> | 任意 | <code>CardAddVariant</code> | addCardToHand用: default=通常 / *ForStatusOwner=原因状態に合わせて除去カードを生成。 |
| <code>perStack</code> | 任意 | <code>boolean</code> | 状態triggerからの実行時、計算済み効果量×statusStacks。直接割合設定・ドロー・手札追加には使用しない。 |
| <code>onlyDuringPlayerTurn</code> | 任意 | <code>boolean</code> | trueならプレイヤーターン中のみ実行。省略時は制限なし。 |
| <code>chance</code> | 任意 | <code>number</code> | 0～1（1=100%）。省略時は必ず実行。ドロー・手札追加には使用しない。 |
| <code>chancePerStack</code> | 任意 | <code>boolean</code> | trueなら発動元状態の各スタックで独立抽選した「1回以上成功」の確率を使用。chance必須、効果は1回だけ実行。 |
| <code>chanceBonusStatus</code> | 任意 | <code>StatusEffect</code> | StatusEffect。chance指定時、確率にスタック補正を加える状態。 |
| <code>chanceBonusTarget</code> | 任意 | <code>ConditionTarget</code> | 補正スタックを読む対象。省略時player。 |
| <code>chanceBonusPerStack</code> | 任意 | <code>number</code> | chanceへの1スタック当たり加算（負数可）。最終確率は0～1に制限。 |
| <code>randomAmount</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>randomAmount.min</code> | 親を設定時必須 | <code>number</code> | 最小値を含む（切上げ）。通常0以上、energyGainは負数可。 |
| <code>randomAmount.max</code> | 親を設定時必須 | <code>number</code> | 最大値を含む（切上げ）。min以上。 |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet。effect.trigger/chanceSuccess/chanceFailure/randomAmount*等の文章。ドロー・手札追加は共通フレーバーを使用。 |

## RelicTriggerDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [EffectTiming](reference-types.md#effecttiming) / [EffectDefinition](reference-types.md#effectdefinition) / [ConditionDefinition](reference-types.md#conditiondefinition) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>tipTiming</code> | 任意 | <code>LocalizedText</code> | Tips内で発動タイミングの表現だけ差し替える。 |
| <code>tipAction</code> | 任意 | <code>LocalizedText</code> | 一組の効果を一つの動作として意訳。条件・確率は別途自動表示。 |
| <code>orgasmInterval</code> | 任意 | <code>number</code> | playerOrgasm用。ラン累計絶頂回数がこの正整数の倍数を通過するごとに発動。 |
| <code>orgasmPhase</code> | 任意 | <code>'damage'</code> | playerOrgasmの敵に快感値を与える効果用。自分の絶頂時のダメージと同時、連続省略分は各回の補正後の量を合算。 |
| <code>timing</code> | 必須 | <code>EffectTiming</code> | types.ts / EFFECT_TIMINGS（所有者別の対応は効果章） |
| <code>effects</code> | 必須 | <code>EffectDefinition[]</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>chance</code> | 任意 | <code>number</code> |  |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## EnemyReactionRule

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [EnemyReactionTrigger](reference-types.md#enemyreactiontrigger) / [EffectDefinition](reference-types.md#effectdefinition) / [EnemyReactionVariant](reference-types.md#enemyreactionvariant) / [ConditionDefinition](reference-types.md#conditiondefinition) / [EnemyReactionTiming](reference-types.md#enemyreactiontiming) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>id</code> | 必須 | <code>string</code> |  |
| <code>trigger</code> | 必須 | <code>EnemyReactionTrigger</code> |  |
| <code>effects</code> | 任意 | <code>EffectDefinition[]</code> |  |
| <code>variants</code> | 任意 | <code>EnemyReactionVariant[]</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>priority</code> | 任意 | <code>number</code> |  |
| <code>timing</code> | 任意 | <code>EnemyReactionTiming</code> | types.ts / EFFECT_TIMINGS（所有者別の対応は効果章） |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## EnemyReactionVariant

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [EffectDefinition](reference-types.md#effectdefinition) / [ConditionDefinition](reference-types.md#conditiondefinition) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>id</code> | 必須 | <code>string</code> |  |
| <code>effects</code> | 必須 | <code>EffectDefinition[]</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## EnemyReactionTrigger

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [EpDamagePart](reference-types.md#epdamagepart) / [CardCategory](reference-types.md#cardcategory)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>kind</code> | 必須 | <code>'playerSelfEpDamage'</code> |  |
| <code>parts</code> | 任意 | <code>EpDamagePart[]</code> | types.ts / EP_DAMAGE_PARTS |
| <code>minBaseAmount</code> | 任意 | <code>number</code> |  |
| <code>cardIds</code> | 任意 | <code>string[]</code> | cards.ts / CARD_DEFINITIONSのキー |
| <code>categories</code> | 任意 | <code>CardCategory[]</code> | types.ts / CardCategory |

## EnemyReactionTiming

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

<code>'beforePlayerSelfEpDamage' &#124; 'afterCardPlay' &#124; 'afterPlayerSelfEpDamage'</code>

## StatusModifierDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [StatusModifierKind](reference-types.md#statusmodifierkind) / [EffectTarget](reference-types.md#effecttarget)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>kind</code> | 必須 | <code>StatusModifierKind</code> |  |
| <code>amount</code> | 必須 | <code>number</code> |  |
| <code>target</code> | 必須 | <code>EffectTarget &#124; 'statusOwner'</code> | statusOwnerなら状態を所持する側へ適用。受ける快感値の倍率はプレイヤー・敵共通の1値で設定。 |

## StatusTriggerDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [EffectTiming](reference-types.md#effecttiming) / [EffectDefinition](reference-types.md#effectdefinition) / [StatusModifierDefinition](reference-types.md#statusmodifierdefinition) / [StatusVisualKey](reference-types.md#statusvisualkey) / [PortraitEvent](reference-types.md#portraitevent) / [StatusConsumeRule](reference-types.md#statusconsumerule) / [ConditionDefinition](reference-types.md#conditiondefinition) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>tipTiming</code> | 任意 | <code>LocalizedText</code> | Tips内で発動タイミングの表現だけ差し替える。 |
| <code>tipAction</code> | 任意 | <code>LocalizedText</code> | 一組の効果を一つの動作として意訳。条件・確率は別途自動表示。 |
| <code>timing</code> | 必須 | <code>EffectTiming</code> | types.ts / EFFECT_TIMINGS（所有者別の対応は効果章） |
| <code>effects</code> | 必須 | <code>EffectDefinition[]</code> |  |
| <code>modifiers</code> | 任意 | <code>StatusModifierDefinition[]</code> |  |
| <code>visuals</code> | 任意 | <code>StatusVisualKey[]</code> | types.ts / StatusVisualKey |
| <code>portraitEvent</code> | 任意 | <code>PortraitEvent</code> | types.ts / PortraitEvent → portraitFactors.ts。プレイヤーのトリガー処理開始から消費・全反復演出の完了まで有効な立ち絵要因。 |
| <code>consumeRule</code> | 任意 | <code>StatusConsumeRule</code> | none=消費なし / one=1消費 / allWhileEnergy=エナジーが残る間、まとめて消費しeffectsを反復。 |
| <code>stacksPerEnergy</code> | 任意 | <code>number</code> | allWhileEnergy用: 1回に消費するスタック数（1以上の整数、既定1）。端数も消費して1回実行。 |
| <code>initialFreeStacks</code> | 任意 | <code>number</code> | allWhileEnergy用: 反復前にエナジー・effects消費なしで減らす数（非負整数、既定0）。エナジー0でも実行。 |
| <code>initialVisuals</code> | 任意 | <code>StatusVisualKey[]</code> | initialFreeStacksを実際に消費した時だけ再生する演出。省略時なし。 |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND）。全条件が成立した場合のみ実行（AND）。省略/空配列は無条件。 |
| <code>chance</code> | 任意 | <code>number</code> |  |
| <code>guaranteedWhen</code> | 任意 | <code>ConditionDefinition[]</code> | chanceの抽選を省き成功にする条件（全条件成立時）。省略・空配列は通常抽選。 |
| <code>order</code> | 任意 | <code>number</code> |  |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## EnemyIntentOverride

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [StatusEffect](reference-types.md#statuseffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>tipExceptStatus</code> | 任意 | <code>StatusEffect</code> | Tipsに明示する、別の行動テーブルを優先させる敵側の状態。 |
| <code>pool</code> | 必須 | <code>string</code> | e=誘惑、b=拘束。その他は敵のadditionalIntentPoolsのキー。 |
| <code>priority</code> | 必須 | <code>number</code> | 大きいほど優先。同値なら敵の状態、プレイヤーの状態、レリックの順。 |
| <code>requirePoolOnEnemy</code> | 任意 | <code>boolean</code> | 対象敵に候補がなければ状態付与がMISS。 |
| <code>cancelAftershocks</code> | 任意 | <code>boolean</code> | 余韻の強制行動を取り消す。 |

## CardCategoryRestriction

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](effects.md)

関連する型: [CardCategory](reference-types.md#cardcategory) / [BattleFlavorEvent](reference-types.md#battleflavorevent)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>mode</code> | 必須 | <code>'allowOnly' &#124; 'forbid'</code> |  |
| <code>categories</code> | 必須 | <code>CardCategory[]</code> | types.ts / CardCategory。いずれかの属性を持つカードを許可または禁止。 |
| <code>priority</code> | 任意 | <code>number</code> | 複数の制限が同時に拒否する場合のログ優先度。既定0。 |
| <code>rejectEvent</code> | 任意 | <code>BattleFlavorEvent</code> | 使用不可時の口上。省略時は制限文。 |

## StatusDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [EnemyIntentOverride](reference-types.md#enemyintentoverride) / [CardCategoryRestriction](reference-types.md#cardcategoryrestriction) / [EpDamagePart](reference-types.md#epdamagepart) / [StatusVisualKey](reference-types.md#statusvisualkey) / [AttackAttribute](reference-types.md#attackattribute) / [StatusOwner](reference-types.md#statusowner) / [StatusEffect](reference-types.md#statuseffect) / [LocalizedText](reference-types.md#localizedtext) / [ConditionDefinition](reference-types.md#conditiondefinition) / [StatusTriggerDefinition](reference-types.md#statustriggerdefinition) / [EnemyTrait](reference-types.md#enemytrait) / [BattleLogKind](reference-types.md#battlelogkind) / [StatusNoticeLevel](reference-types.md#statusnoticelevel) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>enemyIntentOverride</code> | 任意 | <code>EnemyIntentOverride</code> |  |
| <code>cardRestriction</code> | 任意 | <code>CardCategoryRestriction</code> |  |
| <code>epRetaliation</code> | 任意 | <code>オブジェクト（下位項目参照）</code> | 敵の行動でプレイヤーが実際の快感値を受けるたび、スタックごとに攻撃元と自身へ与えるEP基本量。 |
| <code>epRetaliation.amount</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epRetaliation.selfAmount</code> | 親を設定時必須 | <code>number</code> |  |
| <code>sharesReceivedEp</code> | 任意 | <code>boolean</code> | 同じ状態の全員で実際に受けた快感値を共有。プレイヤーの残り数は生存する敵の最大値。 |
| <code>copyPlayerSensitivity</code> | 任意 | <code>EpDamagePart</code> | 敵の受ける快感値の倍率をプレイヤーの指定部位の現在倍率で置き換える。 |
| <code>edging</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>edging.releases</code> | 親を設定時必須 | <code>number</code> |  |
| <code>edging.cardHolds</code> | 親を設定時必須 | <code>number</code> |  |
| <code>edging.transformChance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>edging.holdChance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>epGrowthPerTurn</code> | 任意 | <code>number</code> | 所持中、プレイヤーのターン開始ごとに受ける快感値の倍率へこの値^スタック数を乗算。省略時なし、1以上。 |
| <code>visuals</code> | 任意 | <code>オブジェクト（下位項目参照）</code> | types.ts / StatusVisualKey。実際の付与・昇格時の演出。applied.countは個数/追加スタック数/昇格先groupRank。owners省略は両者。 |
| <code>visuals.applied</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>visuals.applied.effect</code> | 親を設定時必須 | <code>AttackAttribute</code> |  |
| <code>visuals.applied.count</code> | 親を設定時必須 | <code>number &#124; 'addedStacks' &#124; 'groupRank'</code> |  |
| <code>visuals.applied.owners</code> | 任意 | <code>StatusOwner[]</code> |  |
| <code>visuals.appliedLabel</code> | 任意 | <code>'pink' &#124; 'red' &#124; 'blue' &#124; 'connection' &#124; 'hidden'</code> | 省略時は効果から色を自動判定。connectionはepDamagePartsの部位から濃いピンクで表示。 |
| <code>preventEnergyRecovery</code> | 任意 | <code>boolean</code> | 正のエナジー回復を全て阻止する。 |
| <code>turnStartEnergy</code> | 任意 | <code>number</code> | ターン開始時の回復先エナジーの上限。 |
| <code>preventTurnStartDraw</code> | 任意 | <code>boolean</code> | ターン開始時の通常ドローのみ阻止（カード追加・効果ドローは対象外）。 |
| <code>receivedEpDamage</code> | 任意 | <code>number</code> | 受ける快感値が正なら最終値を固定。手札や敵行動詳細の計算にも使用。 |
| <code>removeAboveHpRatio</code> | 任意 | <code>number</code> | HP/最大HPがこの値を超えた時に解除。 |
| <code>hpDrainProgress</code> | 任意 | <code>オブジェクト（下位項目参照）</code> | 正のHPドレインの実行回数で変化・解除。回復量が0でも吸収成功なら数える。 |
| <code>hpDrainProgress.count</code> | 親を設定時必須 | <code>number</code> |  |
| <code>hpDrainProgress.nextStatus</code> | 任意 | <code>StatusEffect</code> | statuses.ts / STATUS_DESCRIPTIONS |
| <code>name</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>description</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>tipFlavor</code> | 任意 | <code>LocalizedText</code> | Tipsで効果説明の前に表示する導入文。 |
| <code>tipFlavorByBattle</code> | 任意 | <code>オブジェクト配列（下位項目参照）</code> | イベント戦闘別の導入文。該当しなければtipFlavorを使用。 |
| <code>tipFlavorByBattle[].battleId</code> | 親を設定時必須 | <code>string</code> |  |
| <code>tipFlavorByBattle[].text</code> | 親を設定時必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>descriptionsByOwner</code> | 任意 | <code>Partial&lt;Record&lt;StatusOwner, LocalizedText&gt;&gt;</code> | 所有者別のTips本文。player/enemyを指定し、省略側はdescriptionを使用。 |
| <code>remain</code> | 必須 | <code>0 &#124; 1</code> |  |
| <code>consumeEachTurn</code> | 必須 | <code>0 &#124; 1</code> |  |
| <code>allowedOwners</code> | 必須 | <code>StatusOwner[]</code> |  |
| <code>applyConditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>epDamageParts</code> | 任意 | <code>EpDamagePart[]</code> | types.ts / EP_DAMAGE_PARTS |
| <code>triggers</code> | 必須 | <code>StatusTriggerDefinition[]</code> |  |
| <code>iconImage</code> | 任意 | <code>StatusEffect</code> | 任意。画像を共有する状態異常ID（拡張子不要）。省略時は自身のID.png。参照の連鎖可、循環不可。 |
| <code>iconText</code> | 任意 | <code>LocalizedText</code> | 画像未配置・読込失敗時の代替文字。文字列または日英テキスト。 |
| <code>iconColor</code> | 任意 | <code>number</code> | 画像未配置・読込失敗時の代替背景色。 |
| <code>exclusiveGroup</code> | 任意 | <code>string</code> |  |
| <code>groupRank</code> | 任意 | <code>number</code> |  |
| <code>singleStack</code> | 任意 | <code>boolean</code> |  |
| <code>durationTurns</code> | 任意 | <code>number &#124; 'stacks'</code> | 正の整数＝指定ターン数に更新。stacks＝付与スタック数だけ残りターンを延長。 |
| <code>requiresEp</code> | 任意 | <code>boolean</code> | trueなら最大EPが0以下の対象に付与不可。 |
| <code>blockedEnemyTraits</code> | 任意 | <code>EnemyTrait[]</code> | EnemyTrait。いずれかの性質を持つ敵には付与不可。プレイヤーには適用しない。 |
| <code>preventTurnStartEpRecovery</code> | 任意 | <code>boolean</code> | プレイヤーのターン開始時のEP自然減少を止める。 |
| <code>trackActiveTurns</code> | 任意 | <code>boolean</code> | 有効だったプレイヤーターン数をラン全体で記録する。 |
| <code>idleOrgasmsRule</code> | 任意 | <code>オブジェクト（下位項目参照）</code> | 直前の指定ターン数に絶頂がない場合、開始時に状態を付与。 |
| <code>idleOrgasmsRule.turns</code> | 親を設定時必須 | <code>number</code> |  |
| <code>idleOrgasmsRule.status</code> | 任意 | <code>StatusEffect</code> | statuses.ts / STATUS_DESCRIPTIONS（StatusEffect） |
| <code>idleOrgasmsRule.statusGroup</code> | 任意 | <code>string</code> |  |
| <code>idleOrgasmsRule.stacks</code> | 親を設定時必須 | <code>number</code> |  |
| <code>spreadRule</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>spreadRule.appliedStatuses</code> | 任意 | <code>StatusEffect[]</code> | プレイヤー所持中、この状態が敵へ付与されたら同じ状態を伝播。 |
| <code>spreadRule.checkAtTurnStart</code> | 任意 | <code>boolean</code> | ターン開始時にもappliedStatusesを持つ敵へ伝播。既に伝播済みの敵の残り時間は更新しない。 |
| <code>spreadRule.cardSelfEpDamageParts</code> | 任意 | <code>EpDamagePart[]</code> | カードが自身のこの部位に快感値を与えると伝播。補正後0でも対象。 |
| <code>spreadRule.cardTarget</code> | 任意 | <code>'selectedEnemy' &#124; 'cardDamagedEnemies' &#124; 'allEnemies' &#124; 'connectedEnemies'</code> | カードによる伝播先。省略時はカード解決対象の敵。 |
| <code>blockedFlavorKinds</code> | 任意 | <code>BattleLogKind[]</code> |  |
| <code>noticeLevel</code> | 任意 | <code>StatusNoticeLevel</code> |  |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## CardTextSection

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](cards.md)

<code>'description' &#124; 'conditions' &#124; 'effects' &#124; 'categories' &#124; 'vanish' &#124; 'temporary'</code>

## CardTextOrder

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](cards.md)

関連する型: [CardTextSection](reference-types.md#cardtextsection)

<code>CardTextSection &#124; &#96;effect.${string}&#96;</code>

## CardConnectionRule

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](cards.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>parts</code> | 必須 | <code>('M' &#124; 'V' &#124; 'A')[]</code> | types.ts / EP_DAMAGE_PARTS。優先順。該当Insert状態の生存敵全員を対象にし、接続部位へ自傷。 |
| <code>fallbackPart</code> | 任意 | <code>'M' &#124; 'V' &#124; 'A'</code> | 未接続時の自傷部位。省略時は接続済みのみ。 |

## RelicComboRules

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [CardCategory](reference-types.md#cardcategory)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>copyCategory</code> | 任意 | <code>CardCategory</code> | 使用後に同じレリック由来でないカードを0コスト一時コピー。 |
| <code>selfOnlyEpDamage</code> | 任意 | <code>number</code> | 自ターンのカード解決時、レリック以外で快感値を受けたのが自身だけなら全敵に快感値を与える。 |
| <code>discardAttack</code> | 任意 | <code>オブジェクト（下位項目参照）</code> | 使用以外の捨て札送りを計数。端数は戦闘中保持。 |
| <code>discardAttack.every</code> | 親を設定時必須 | <code>number</code> |  |
| <code>discardAttack.damage</code> | 親を設定時必須 | <code>number</code> |  |
| <code>promotionEnergy</code> | 任意 | <code>オブジェクト（下位項目参照）</code> | 排他グループの段階上昇でエナジー。初回付与は段階0からの上昇。 |
| <code>promotionEnergy.group</code> | 親を設定時必須 | <code>string</code> |  |
| <code>promotionEnergy.amount</code> | 親を設定時必須 | <code>number</code> |  |
| <code>overhealBlockRatio</code> | 任意 | <code>number</code> | HPドレインの余剰回復×比率を毎回切上げてブロック化。 |
| <code>generatedExhaustDamage</code> | 任意 | <code>number</code> | カード効果で生成カードを1枚除外するたびにランダムな敵に与える快感値。 |
| <code>retainAtTurnEnd</code> | 任意 | <code>number</code> | ターン終了に選べる保留枚数。一時カードは選択不可。 |

## EnemyDeathNarration

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [EnemyDeathCause](reference-types.md#enemydeathcause) / [LocalizedText](reference-types.md#localizedtext) / [StatusEffect](reference-types.md#statuseffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>cause</code> | 必須 | <code>EnemyDeathCause</code> |  |
| <code>text</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>requiredStatuses</code> | 任意 | <code>StatusEffect[]</code> | StatusEffect[] |
| <code>intentIds</code> | 任意 | <code>string[]</code> | 同じ敵の行動定義id |

## EnemySpriteRule

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [ConditionDefinition](reference-types.md#conditiondefinition)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>sprite</code> | 必須 | <code>string</code> | enemySprites.ts / ENEMY_SPRITESのキー |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>intentIds</code> | 任意 | <code>string[]</code> | 同じ敵の行動定義id |

## PortraitPoint

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>x</code> | 必須 | <code>number</code> | 画像左端0、右端1。画像の実寸や表示倍率に依存しない座標。 |
| <code>y</code> | 必須 | <code>number</code> | 画像上端0、下端1。 |

## PortraitEpPointKey

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [EpDamagePart](reference-types.md#epdamagepart)

<code>EpDamagePart &#124; 'B1' &#124; 'B2'</code>

## CharacterPortraitPlacement

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [PortraitEpPointKey](reference-types.md#portraiteppointkey) / [PortraitPoint](reference-types.md#portraitpoint)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>displayHeight</code> | 必須 | <code>number</code> | 倍率1での高さ。幅は画像の比率から計算。 |
| <code>offsetX</code> | 任意 | <code>number</code> |  |
| <code>offsetY</code> | 任意 | <code>number</code> |  |
| <code>epPoints</code> | 任意 | <code>Partial&lt;Record&lt;PortraitEpPointKey, PortraitPoint&gt;&gt;</code> | 部位別EP演出位置。B1/B2はBの2点。省略した部位はDEFAULT_PORTRAIT_EP_POINTS。 |
| <code>sigilPoint</code> | 任意 | <code>PortraitPoint</code> | 淫紋演出位置。省略時は演出なし（チュートリアルなど）。 |

## PortraitEvent

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

<code>'HPdamage' &#124; 'EPdamage' &#124; 'orgasm' &#124; 'AftershockBreath'</code>

## PortraitInteraction

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

<code>'hover'</code>

## PortraitPercentStat

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

<code>'HP' &#124; 'EP' &#124; 'EPReserve'</code>

## PortraitState

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [PlayerState](reference-types.md#playerstate)

<code>'Death' &#124; PlayerState</code>

## PortraitConnection

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

<code>'hasInserted' &#124; 'hasIntruded'</code>

## PortraitFactorLists

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [PortraitState](reference-types.md#portraitstate) / [StatusEffect](reference-types.md#statuseffect) / [StatusApplication](reference-types.md#statusapplication) / [PortraitConnection](reference-types.md#portraitconnection) / [PortraitEvent](reference-types.md#portraitevent) / [PortraitPercentStat](reference-types.md#portraitpercentstat) / [PortraitInteraction](reference-types.md#portraitinteraction)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>states</code> | 必須 | <code>PortraitState[]</code> | 基本状態。前ほど優先。 |
| <code>statuses</code> | 必須 | <code>StatusEffect[]</code> | StatusEffect。所有者別の初期状態はStatusApplication。前ほど優先。ファイル名で個数/残りターン数の閾値を指定可能。 |
| <code>connections</code> | 必須 | <code>PortraitConnection[]</code> | 敵全体の接続状態。前ほど優先。 |
| <code>relics</code> | 必須 | <code>string[]</code> | relics.tsのID。前ほど優先。 |
| <code>events</code> | 必須 | <code>PortraitEvent[]</code> | 前ほど優先。既定では絶頂をEPdamageより前に置く。 |
| <code>cards</code> | 必須 | <code>string[]</code> | cards.tsのID。そのターン最後に使ったカード。他カード使用または次ターン開始まで有効。 |
| <code>percentComparisons</code> | 必須 | <code>PortraitPercentStat[]</code> | 有効な割合比較対象。前ほど優先。 |
| <code>interactions</code> | 必須 | <code>PortraitInteraction[]</code> | マウス操作の要因。 |

## PortraitPriorityGroup

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [PortraitFactorLists](reference-types.md#portraitfactorlists)

<code>{ [K in keyof PortraitFactorLists]: { type: K; factors: PortraitFactorLists[K]; }; }[keyof PortraitFactorLists]</code>

## PortraitFactorRules

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [PortraitPriorityGroup](reference-types.md#portraitprioritygroup)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>priority</code> | 必須 | <code>PortraitPriorityGroup[]</code> | 上のグループほど優先。同じ分類を複数の位置に分けられる。 |
| <code>ThresholdOrder</code> | 必須 | <code>'stricter' &#124; 'looser'</code> | 同じ要因・同方向の閾値が競合する場合の優先順。 |

## SpriteDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>textureKey</code> | 必須 | <code>string</code> |  |
| <code>animationKey</code> | 必須 | <code>string</code> |  |
| <code>source</code> | 必須 | <code>string</code> |  |
| <code>frameWidth</code> | 必須 | <code>number</code> |  |
| <code>frameHeight</code> | 必須 | <code>number</code> |  |
| <code>frameCount</code> | 必須 | <code>number</code> |  |
| <code>frameRate</code> | 必須 | <code>number</code> |  |
| <code>repeat</code> | 任意 | <code>number</code> |  |
| <code>displayWidth</code> | 必須 | <code>number</code> |  |
| <code>displayHeight</code> | 必須 | <code>number</code> |  |

## EnemySpriteDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

関連する型: [SpriteDefinition](reference-types.md#spritedefinition)

継承元の項目も必要: <code>extends SpriteDefinition</code>

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>bodyOffsetY</code> | 任意 | <code>number</code> |  |
| <code>attackAnimationTimeScale</code> | 任意 | <code>number</code> |  |
| <code>opaqueBounds</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>opaqueBounds.left</code> | 親を設定時必須 | <code>number</code> |  |
| <code>opaqueBounds.right</code> | 親を設定時必須 | <code>number</code> |  |
| <code>opaqueBounds.top</code> | 親を設定時必須 | <code>number</code> |  |
| <code>opaqueBounds.bottom</code> | 親を設定時必須 | <code>number</code> |  |

## SpriteEffectDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](assets.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>spriteIds</code> | 必須 | <code>string[]</code> | sprites.ts / EFFECT_SPRITESのキー |
| <code>uniqueSprites</code> | 任意 | <code>boolean</code> | 同時に同じ素材を選ばない。省略時false。個数は候補の種類数が上限。 |
| <code>depth</code> | 必須 | <code>number</code> |  |
| <code>alpha</code> | 必須 | <code>number</code> |  |
| <code>finish</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>finish.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>finish.scaleMultiplier</code> | 親を設定時必須 | <code>number</code> |  |
| <code>finish.alpha</code> | 親を設定時必須 | <code>number</code> |  |
| <code>finish.ease</code> | 親を設定時必須 | <code>string</code> |  |
| <code>count</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>count.amountPerSprite</code> | 親を設定時必須 | <code>number</code> |  |
| <code>count.max</code> | 親を設定時必須 | <code>number</code> |  |
| <code>scatter</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>scatter.x</code> | 親を設定時必須 | <code>number</code> |  |
| <code>scatter.y</code> | 親を設定時必須 | <code>number</code> |  |
| <code>motion</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>motion.distanceRatio</code> | 親を設定時必須 | <code>number</code> |  |
| <code>motion.verticalRatio</code> | 親を設定時必須 | <code>number</code> |  |
| <code>motion.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>motion.ease</code> | 親を設定時必須 | <code>string</code> |  |

## EnemyDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [EnemySpriteRule](reference-types.md#enemyspriterule) / [EnemyTrait](reference-types.md#enemytrait) / [StatusEffect](reference-types.md#statuseffect) / [StatusTriggerDefinition](reference-types.md#statustriggerdefinition) / [EnemyReactionRule](reference-types.md#enemyreactionrule) / [EnemyDeathNarration](reference-types.md#enemydeathnarration)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>id</code> | 必須 | <code>string</code> |  |
| <code>name</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>maxHp</code> | 必須 | <code>number</code> |  |
| <code>maxEp</code> | 必須 | <code>number</code> |  |
| <code>stages</code> | 必須 | <code>number[]</code> |  |
| <code>threat</code> | 必須 | <code>number</code> |  |
| <code>isGiant</code> | 任意 | <code>boolean</code> |  |
| <code>sprite</code> | 任意 | <code>string</code> | enemySprites.ts / ENEMY_SPRITESのキー |
| <code>spriteRules</code> | 任意 | <code>EnemySpriteRule[]</code> |  |
| <code>traits</code> | 任意 | <code>EnemyTrait[]</code> |  |
| <code>intrusionPart</code> | 任意 | <code>LocalizedText</code> |  |
| <code>statusTriggers</code> | 任意 | <code>Partial&lt;Record&lt;StatusEffect, StatusTriggerDefinition[]&gt;&gt;</code> |  |
| <code>reactionRules</code> | 任意 | <code>EnemyReactionRule[]</code> |  |
| <code>additionalIntentPools</code> | 任意 | <code>Record&lt;string, EnemyIntent[]&gt;</code> | e/b以外の行動候補。状態・レリックからキーで指定。 |
| <code>intents</code> | 必須 | <code>EnemyIntent[]</code> |  |
| <code>intents_E</code> | 必須 | <code>EnemyIntent[]</code> |  |
| <code>intents_B</code> | 任意 | <code>EnemyIntent[]</code> |  |
| <code>deathNarrations</code> | 任意 | <code>EnemyDeathNarration[]</code> |  |

## PlayerDefinition

定義: [src/models/types.ts](../../src/models/types.ts) ／ [使い方](combatants.md)

関連する型: [EpDamagePart](reference-types.md#epdamagepart) / [LocalizedText](reference-types.md#localizedtext)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>initialEpProgress</code> | 任意 | <code>Record&lt;EpDamagePart, { epDamage: number; orgasmCount: number; }&gt;</code> |  |
| <code>id</code> | 必須 | <code>string</code> |  |
| <code>name</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>maxHp</code> | 必須 | <code>number</code> |  |
| <code>maxEp</code> | 必須 | <code>number</code> |  |
| <code>maxEnergy</code> | 必須 | <code>number</code> |  |
| <code>relics</code> | 必須 | <code>string[]</code> |  |
| <code>startingDeckIds</code> | 必須 | <code>string[]</code> | cards.ts / CARD_DEFINITIONSのキー |

## LocalizedText

定義: [src/models/localization.ts](../../src/models/localization.ts) ／ [使い方](effects.md)

<code>string &#124; { en: string; ja: string; }</code>

## BattleBackgroundConfig

定義: [src/data/battlePresentation.ts](../../src/data/battlePresentation.ts) ／ [使い方](presentation.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>fallback</code> | 必須 | <code>string</code> | assets/image/background内のファイル名。未設定のステージで使用。 |
| <code>stages</code> | 必須 | <code>Record&lt;number, string&gt;</code> | ステージ番号 → 背景ファイル名。 |
| <code>events</code> | 必須 | <code>Record&lt;string, string&gt;</code> | イベント戦闘ID → 背景ファイル名。ステージ設定より優先。 |

## BattleEntranceConfig

定義: [src/data/battlePresentation.ts](../../src/data/battlePresentation.ts) ／ [使い方](presentation.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>playerDuration</code> | 必須 | <code>number</code> | 横方向に1回転しながらフェードインする時間ms。0で即時。 |
| <code>enemyDuration</code> | 必須 | <code>number</code> | 敵1体を下から描画する時間ms。0で即時。 |
| <code>nextEnemyProgress</code> | 必須 | <code>number</code> | 前の敵がこの割合まで現れたら次を開始。0〜1。 |
| <code>enemyOrder</code> | 必須 | <code>Record&lt;number, number[]&gt;</code> | 敵数 → 左から数えた0始まりの登場順。未設定は左から順。 |

## BgmTrack

定義: [src/data/bgm.ts](../../src/data/bgm.ts) ／ [使い方](audio.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>loopStart</code> | 必須 | <code>number</code> | 2周目以降の開始秒。初回は必ず0秒から再生。 |
| <code>baseVolume</code> | 任意 | <code>number</code> | 曲固有の基準音量（0～1）。省略時はdefaultBgmBaseVolume。 |
| <code>loopEnd</code> | 任意 | <code>number</code> | 省略時は音声末尾。loopStartより後の秒数。 |

## BgmBindings

定義: [src/data/bgm.ts](../../src/data/bgm.ts) ／ [使い方](audio.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>title</code> | 必須 | <code>string &#124; null</code> |  |
| <code>battleDefault</code> | 必須 | <code>string &#124; null</code> |  |
| <code>battleThreats</code> | 必須 | <code>Record&lt;number, string &#124; null&gt;</code> |  |
| <code>stageBattles</code> | 必須 | <code>Record&lt;number, Record&lt;number, string &#124; null&gt;&gt;</code> | ステージ別の脅威度指定。共通設定より優先。 |
| <code>stageRoutes</code> | 必須 | <code>Record&lt;number, string &#124; null&gt;</code> | 道中画面用。未指定時は現在曲を継続。 |
| <code>eventBattles</code> | 必須 | <code>Record&lt;string, string &#124; null&gt;</code> |  |
| <code>conversations</code> | 必須 | <code>Record&lt;string, string &#124; null&gt;</code> | 会話開始時の曲。ページのbgm指定が優先。 |

## BodyPartAlias

定義: [src/data/bodyParts.ts](../../src/data/bodyParts.ts) ／ [使い方](effects.md)

<code>typeof BODY_PART_ALIASES[number]</code>

## BodyPartToken

定義: [src/data/bodyParts.ts](../../src/data/bodyParts.ts) ／ [使い方](effects.md)

<code>typeof BODY_PART_TOKENS[number]</code>

## BodyPartNameLevel

定義: [src/data/bodyParts.ts](../../src/data/bodyParts.ts) ／ [使い方](effects.md)

<code>0 &#124; 1 &#124; 2 &#124; 3 &#124; 4 &#124; 5</code>

## BodyPartNameConfig

定義: [src/data/bodyParts.ts](../../src/data/bodyParts.ts) ／ [使い方](effects.md)

関連する型: [BodyPartToken](reference-types.md#bodyparttoken) / [BodyPartNameLevel](reference-types.md#bodypartnamelevel) / [LocalizedText](reference-types.md#localizedtext)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>part</code> | 必須 | <code>BodyPartToken</code> |  |
| <code>names</code> | 必須 | <code>Record&lt;BodyPartNameLevel, LocalizedText&gt;</code> |  |

## BodyPartDefaultNameConfig

定義: [src/data/bodyParts.ts](../../src/data/bodyParts.ts) ／ [使い方](effects.md)

関連する型: [BodyPartToken](reference-types.md#bodyparttoken) / [LocalizedText](reference-types.md#localizedtext)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>part</code> | 必須 | <code>BodyPartToken</code> |  |
| <code>name</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |

## CardArtwork

定義: [src/data/cardAppearance.ts](../../src/data/cardAppearance.ts) ／ [使い方](assets.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>focusX</code> | 任意 | <code>number</code> | カード中心に合わせる元画像のX座標px。省略時は画像中央。 |
| <code>focusY</code> | 任意 | <code>number</code> | カード中心に合わせる元画像のY座標px。省略時は画像中央。 |
| <code>scale</code> | 任意 | <code>number</code> | 元画像1pxをカード等倍時の何pxで描くか。正の値。省略時は領域を覆う倍率。 |
| <code>offsetX</code> | 任意 | <code>number</code> | カード中心からの位置補正px。省略時0、反転前の右が正。flipX時は描画上の符号を反転。 |
| <code>offsetY</code> | 任意 | <code>number</code> | カード中心からの位置補正px。省略時0、下が正。 |
| <code>rotation</code> | 任意 | <code>number</code> | 時計回りの角度（度）。focus位置を回転中心とする。省略時0。 |
| <code>flipX</code> | 任意 | <code>boolean</code> | 左右反転。省略時false。offsetXは描画時に符号反転。現在の切り抜きを鏡映する操作ではrotationも反転する。 |
| <code>edgeMode</code> | 任意 | <code>'shrink' &#124; 'diffuse'</code> | 縮小ぼかし（省略時・shrink）は枠内の背景色へ、拡散ぼかし（diffuse）は周囲に広げた画像の色へなじませる。 |
| <code>edgeFade</code> | 任意 | <code>number</code> | 画像の端を背景になじませる幅。カード等倍時px。省略時CARD_FRAME.imageEdgeFade、0でも拡散背景は残る。 |

## CardArtworkSet

定義: [src/data/cardAppearance.ts](../../src/data/cardAppearance.ts) ／ [使い方](assets.md)

関連する型: [CardArtwork](reference-types.md#cardartwork)

<code>Record&lt;string, CardArtwork&gt;</code>

## CardArtworkEntry

定義: [src/data/cardAppearance.ts](../../src/data/cardAppearance.ts) ／ [使い方](assets.md)

関連する型: [CardArtworkSet](reference-types.md#cardartworkset)

<code>CardArtworkSet &#124; string</code>

## CardRarityFinish

定義: [src/data/cardAppearance.ts](../../src/data/cardAppearance.ts) ／ [使い方](assets.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>base</code> | 必須 | <code>number</code> | 0xRRGGBB。 |
| <code>shadow</code> | 必須 | <code>number</code> | 暗い部分。0xRRGGBB。 |
| <code>highlight</code> | 必須 | <code>number</code> | 光沢部分。0xRRGGBB。同色にすると単色になる。 |

## ColoredCardCategory

定義: [src/data/cardCategories.ts](../../src/data/cardCategories.ts) ／ [使い方](cards.md)

関連する型: [CardCategory](reference-types.md#cardcategory)

<code>Exclude&lt;CardCategory, 'noMotion'&gt;</code>

## ConversationDesign

定義: [src/data/conversationAppearance.ts](../../src/data/conversationAppearance.ts) ／ [使い方](presentation.md)

<code>'graphite' &#124; 'paper' &#124; 'night'</code>

## ConversationTheme

定義: [src/data/conversationAppearance.ts](../../src/data/conversationAppearance.ts) ／ [使い方](presentation.md)

関連する型: [LocalizedText](reference-types.md#localizedtext)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>name</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>surface</code> | 必須 | <code>number</code> |  |
| <code>accent</code> | 必須 | <code>number</code> |  |
| <code>progressColor</code> | 必須 | <code>number</code> | オート経過バーの色。 |
| <code>ink</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>ink.quote</code> | 親を設定時必須 | <code>string</code> |  |
| <code>ink.narration</code> | 親を設定時必須 | <code>string</code> |  |
| <code>ink.user</code> | 親を設定時必須 | <code>string</code> |  |
| <code>outline</code> | 必須 | <code>string</code> |  |

## ConversationBackgroundTransition

定義: [src/data/conversationTransitions.ts](../../src/data/conversationTransitions.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>type</code> | 必須 | <code>'cut' &#124; 'crossfade' &#124; 'radial' &#124; 'flash' &#124; 'pageTurn' &#124; 'fade' &#124; 'blink' &#124; 'jaggedPan' &#124; 'wake' &#124; 'faint' &#124; 'rewind'</code> | 即時交換／画像を重ねてフェード／円形ぼかし／連続白フラッシュ／横ページめくり／黒暗転／まばたき／下から走るギザギザ／目覚め／意識消失／時計の逆回転。 |
| <code>delayMs</code> | 任意 | <code>number</code> | ページ開始から画像交換演出まで。振動の開始時刻には加算しない。 |
| <code>rewindSound</code> | 任意 | <code>boolean</code> | 時戻しに発動音と時計音を同期。省略時は有効。 |
| <code>duration</code> | 任意 | <code>number</code> | 背景の切り替え時間。0なら即時切り替え。振動とは独立。 |
| <code>shakePattern</code> | 任意 | <code>'smooth' &#124; 'horizontal' &#124; 'tremble' &#124; 'bounce'</code> | 上下振動の軌道。省略時は従来の滑らかな振動。 |
| <code>shakeStartMs</code> | 任意 | <code>number</code> | 切り替え開始から振動開始まで。省略時0。 |
| <code>shakeDurationMs</code> | 任意 | <code>number</code> | 振動の長さ。省略または0なら振動なし。 |
| <code>textDelayMs</code> | 任意 | <code>number</code> | ページ開始から本文を表示するまで。指定時はshowTextより優先。 |
| <code>showText</code> | 任意 | <code>boolean</code> | 切り替え中も次ページのテキストを表示する。省略時true。 |
| <code>originX</code> | 任意 | <code>number</code> | radialの中心X。0=左端、1=右端。 |
| <code>originY</code> | 任意 | <code>number</code> | radialの中心Y。0=上端、1=下端。 |
| <code>feather</code> | 任意 | <code>number</code> | radialの円半径に対するぼかし幅（0〜0.9）。 |

## ConversationSmogSettings

定義: [src/data/conversationTransitions.ts](../../src/data/conversationTransitions.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>anchorX</code> | 任意 | <code>number</code> | 3層共通の基準点（1280×720の画面座標） |
| <code>anchorY</code> | 任意 | <code>number</code> |  |
| <code>scale</code> | 任意 | <code>number</code> | 標準サイズに対する倍率 |
| <code>mirrorX</code> | 任意 | <code>boolean</code> | タイトルと左右反対の配置 |
| <code>delayMs</code> | 任意 | <code>number</code> | 表示開始までの待ち時間 |
| <code>intervalMs</code> | 任意 | <code>number</code> | 手前から順に表示する間隔 |
| <code>fadeMs</code> | 任意 | <code>number</code> | 各層が現れる時間 |
| <code>shrinkMs</code> | 任意 | <code>number</code> | 収縮時間 |
| <code>expandMs</code> | 任意 | <code>number</code> | 拡大時間 |
| <code>exitDelayMs</code> | 任意 | <code>number</code> | 消去開始までの待ち時間 |
| <code>exitIntervalMs</code> | 任意 | <code>number</code> | 奥から順に消す間隔 |
| <code>exitFadeMs</code> | 任意 | <code>number</code> | 各層が消える時間 |

## ConversationHeartbeat

定義: [src/data/conversationTransitions.ts](../../src/data/conversationTransitions.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>tone</code> | 任意 | <code>'sigil' &#124; 'blackLove'</code> | 鼓動の余韻（既定）または沈む鼓動。 |
| <code>intervalMs</code> | 任意 | <code>160 &#124; 180 &#124; 200</code> | 第二拍までの間隔。省略時は周期ごとに抽選。 |
| <code>sound</code> | 任意 | <code>boolean</code> | 周期ごとに心音を同期。省略時は有効。 |
| <code>delayMs</code> | 任意 | <code>number</code> |  |
| <code>cycleMs</code> | 任意 | <code>number</code> | 二拍で1周期 |
| <code>count</code> | 任意 | <code>number</code> | 0ならページ中継続 |
| <code>zoom</code> | 任意 | <code>number</code> | 第一拍での拡大率（1.06で106%） |
| <code>blur</code> | 任意 | <code>number</code> | ピーク時のぼかし幅（px） |
| <code>vignette</code> | 任意 | <code>'dark' &#124; 'red' &#124; 'pink' &#124; 'white' &#124; 'none'</code> |  |

## ConversationMotion

定義: [src/data/conversationTransitions.ts](../../src/data/conversationTransitions.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>pattern</code> | 必須 | <code>'breath' &#124; 'tremor' &#124; 'thrust'</code> |  |
| <code>target</code> | 任意 | <code>'portrait' &#124; 'background' &#124; 'both'</code> | 省略時は立ち絵があれば立ち絵、なければ背景 |
| <code>delayMs</code> | 任意 | <code>number</code> |  |
| <code>durationMs</code> | 任意 | <code>number</code> | 0ならページ中継続。省略は呼吸600ms、ランダム系は継続 |
| <code>strength</code> | 任意 | <code>number</code> | 振幅倍率 |

## ConversationTint

定義: [src/data/conversationTransitions.ts](../../src/data/conversationTransitions.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>type</code> | 必須 | <code>'damage' &#124; 'pleasure'</code> |  |
| <code>target</code> | 任意 | <code>'portrait' &#124; 'background' &#124; 'both'</code> |  |
| <code>delayMs</code> | 任意 | <code>number</code> |  |
| <code>count</code> | 任意 | <code>number</code> |  |
| <code>cycleMs</code> | 任意 | <code>number</code> |  |

## ConversationPageCondition

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>minBattleTurn</code> | 任意 | <code>number</code> | 表示する戦闘ターンの下限（含む）。0以上の整数。省略時は下限なし。 |
| <code>maxBattleTurn</code> | 任意 | <code>number</code> | 表示する戦闘ターンの上限（含む）。0以上の整数。省略時は上限なし。 |

## ConversationVoiceRange

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>file</code> | 必須 | <code>string</code> |  |
| <code>start</code> | 必須 | <code>number</code> |  |
| <code>end</code> | 必須 | <code>number</code> |  |

## ConversationVoiceClip

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

関連する型: [ConversationVoiceRange](reference-types.md#conversationvoicerange)

継承元の項目も必要: <code>extends ConversationVoiceRange</code>

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>kind</code> | 必須 | <code>'peaks' &#124; 'ends' &#124; 'headTouch' &#124; 'titleSigil' &#124; 'hpDamage' &#124; 'aftershockBreath' &#124; 'gaggedRelease'</code> |  |
| <code>delayMs</code> | 任意 | <code>number</code> | ページ先頭からの開始時刻。省略は0。 |
| <code>coreOnly</code> | 任意 | <code>boolean</code> | peaks の本絶頂区間だけ再生。 |
| <code>ending</code> | 任意 | <code>ConversationVoiceRange</code> | peaks に続けて流す指定の絶頂終了区間。 |

## ConversationBaseCut

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>kind</code> | 必須 | <code>'base'</code> |  |
| <code>file</code> | 必須 | <code>string</code> |  |
| <code>count</code> | 必須 | <code>number</code> | 通常のランダム開始点から何区間進むか |
| <code>delayMs</code> | 任意 | <code>number</code> |  |

## ConversationPage

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

関連する型: [ConversationVoiceClip](reference-types.md#conversationvoiceclip) / [ConversationBaseCut](reference-types.md#conversationbasecut) / [SoundEffect](reference-types.md#soundeffect) / [ConversationPageCondition](reference-types.md#conversationpagecondition) / [LocalizedText](reference-types.md#localizedtext) / [ConversationSmogSettings](reference-types.md#conversationsmogsettings) / [ConversationHeartbeat](reference-types.md#conversationheartbeat) / [ConversationMotion](reference-types.md#conversationmotion) / [ConversationTint](reference-types.md#conversationtint) / [ConversationBackgroundTransition](reference-types.md#conversationbackgroundtransition)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>baseVoice</code> | 任意 | <code>string</code> | 同じファイルを指定した連続ページでのみ継続。省略時は停止。 |
| <code>voiceClips</code> | 任意 | <code>(ConversationVoiceClip &#124; ConversationBaseCut)[]</code> | 後から始まる声が前の声を上書き。同時刻は後の指定を優先。 |
| <code>bgm</code> | 任意 | <code>string &#124; null</code> | bgm直下の音源ID（拡張子なし）。nullは停止、省略は継続。曲ID（拡張子なし）。省略は継続、nullは停止。同じIDは再開せず継続。 |
| <code>se</code> | 任意 | <code>(SoundEffect &#124; { sound: SoundEffect; delayMs?: number; })[]</code> | 文字列は即時、個別にページ先頭からの開始時刻（ms）も指定可能。スキップ時は鳴らさない。 |
| <code>seDurationMs</code> | 任意 | <code>number</code> | 再生時間の上限（ミリ秒）。省略時は最後まで再生。 |
| <code>showWhen</code> | 任意 | <code>ConversationPageCondition</code> | 会話開始時に判定。省略時は表示。戦闘ターン未提供の一覧再生・旧セーブでは全ページ表示。 |
| <code>text</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>speaker</code> | 必須 | <code>'quote' &#124; 'narration' &#124; 'user'</code> |  |
| <code>portrait</code> | 任意 | <code>string</code> | characterPortraits.ts / 拡張子なし画像ID（自動検出も可）。assets/image/character内のファイル名（自動検出）、または登録ID。空欄は既存の立ち絵を制御しない。 |
| <code>smog</code> | 任意 | <code>boolean</code> | 煙を表示。連続指定で維持し、省略またはfalseで消す。 |
| <code>smogSettings</code> | 任意 | <code>ConversationSmogSettings</code> | 表示開始ページで配置・出現、消えるページで消去方法を指定。 |
| <code>backgroundDimDelayMs</code> | 任意 | <code>number</code> | ページ間で暗さが変わるまでの待ち時間。初回は即時。 |
| <code>backgroundDim</code> | 任意 | <code>number</code> | 背景の暗さ。0=通常、1=黒。省略時0。 |
| <code>background</code> | 任意 | <code>string</code> | assets/image/からの相対パス。assets/image内の相対ファイル名。空欄は表示なし。 |
| <code>heartbeat</code> | 任意 | <code>ConversationHeartbeat</code> | 背景の鼓動。拡大・ぼかし・周辺光を他の演出と合成。 |
| <code>pageMotion</code> | 任意 | <code>ConversationMotion</code> | 呼吸やランダムな振動。ページ送りで終了。 |
| <code>pageFlash</code> | 任意 | <code>ConversationTint</code> | 戦闘と同じ乗算色の点滅。 |
| <code>backgroundTransition</code> | 任意 | <code>ConversationBackgroundTransition</code> | 省略時は背景画像が変わるとクロスフェード。同じ画像でも指定可。戦闘会話の先頭・背景なしでは戦闘画面を使用。 |

## DefeatStatusApplication

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](effects.md)

関連する型: [StatusApplication](reference-types.md#statusapplication)

継承元の項目も必要: <code>extends StatusApplication</code>

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>defeatMark</code> | 任意 | <code>boolean</code> | 感度Lv1・欲情Lv1の付与を、通常の上昇と別枠の敗北刻印にする。 |

## ConversationEventMetadata

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [DefeatStatusApplication](reference-types.md#defeatstatusapplication) / [ConditionDefinition](reference-types.md#conditiondefinition)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>title</code> | 必須 | <code>LocalizedText</code> |  |
| <code>category</code> | 必須 | <code>'prologue' &#124; 'normal'</code> |  |
| <code>gallery</code> | 必須 | <code>boolean</code> |  |
| <code>thumbnail</code> | 任意 | <code>string</code> | Extra一覧の表紙に使うevent/またはbackground/直下のPNG。空欄・省略時は会話の最初の背景。 |
| <code>defeatFlavor</code> | 任意 | <code>LocalizedText</code> | 通常敗北の本編終了後、状態付与時に別のウインドウで表示する地の文。 |
| <code>defeatStatuses</code> | 任意 | <code>DefeatStatusApplication[]</code> | 通常敗北イベント完了時に加える、戦闘をまたぐプレイヤーの状態。 |
| <code>defeatEnemyId</code> | 任意 | <code>string</code> | 通常敗北用。ENEMY_DEFINITIONSのID。生存敵のうち危険度が最も高い登録敵を採用。 |
| <code>defeatWhen</code> | 任意 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>defeatWhen.enemyIds</code> | 任意 | <code>string[]</code> | enemies.ts / ENEMY_DEFINITIONSのキー。必要な生存敵のID。重複は必要体数。ほかの敵がいても成立。 |
| <code>defeatWhen.conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND）。プレイヤーの寄生状態、敵の侵入状態など。 |
| <code>defeatWhen.cardSelfDamage</code> | 任意 | <code>boolean</code> | カードの自傷でHPが0になったか。自身への快感値からの絶頂ダメージを含む。 |

## NovelInputBinding

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>keys</code> | 必須 | <code>string[]</code> | KeyboardEvent.code（例：KeyZ、Enter、Space）。 |
| <code>buttons</code> | 必須 | <code>number[]</code> | 0=左、1=中、2=右、3=戻る、4=進む。 |
| <code>wheel</code> | 必須 | <code>'up' &#124; 'down' &#124; 'none'</code> |  |

## NovelControls

定義: [src/data/conversations.ts](../../src/data/conversations.ts) ／ [使い方](events.md)

関連する型: [NovelInputBinding](reference-types.md#novelinputbinding)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>advance</code> | 必須 | <code>NovelInputBinding</code> |  |
| <code>log</code> | 必須 | <code>NovelInputBinding</code> |  |
| <code>hide</code> | 必須 | <code>NovelInputBinding</code> |  |
| <code>skip</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>skip.keys</code> | 親を設定時必須 | <code>string[]</code> |  |
| <code>skip.intervalMs</code> | 親を設定時必須 | <code>number</code> |  |

## CardCategories

定義: [src/data/effectBuilders.ts](../../src/data/effectBuilders.ts) ／ [使い方](cards.md)

関連する型: [ColoredCardCategory](reference-types.md#coloredcardcategory) / [CardCategory](reference-types.md#cardcategory)

<code>readonly [ ColoredCardCategory, ...CardCategory[] ]</code>

## CardDefinitionInput

定義: [src/data/effectBuilders.ts](../../src/data/effectBuilders.ts) ／ [使い方](cards.md)

関連する型: [CardConnectionRule](reference-types.md#cardconnectionrule) / [LocalizedText](reference-types.md#localizedtext) / [Rarity](reference-types.md#rarity) / [CardCategories](reference-types.md#cardcategories) / [CardCategory](reference-types.md#cardcategory) / [CardTextOrder](reference-types.md#cardtextorder) / [EffectDefinition](reference-types.md#effectdefinition) / [ConditionDefinition](reference-types.md#conditiondefinition) / [CardPlayCondition](reference-types.md#cardplaycondition) / [AttackAttribute](reference-types.md#attackattribute) / [StatusEffect](reference-types.md#statuseffect) / [CardDisplayNameRule](reference-types.md#carddisplaynamerule) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>connection</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/types").CardConnectionRule &#124; undefined</code> |  |
| <code>targetOccupancy</code> | 任意 | <code>{ parts: ("M" &#124; "V" &#124; "A")[]; kinds: ("insert" &#124; "intruded")[]; requireFreePart?: boolean; allowOtherInsertedParts?: boolean; } &#124; undefined</code> |  |
| <code>statusUseTiming</code> | 任意 | <code>"purgePlayed" &#124; undefined</code> |  |
| <code>recallFromDiscard</code> | 任意 | <code>"playerOrgasm" &#124; undefined</code> |  |
| <code>name</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>rarity</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/types").Rarity</code> | types.ts / Rarity |
| <code>categories</code> | 必須 | <code>CardCategories</code> | types.ts / CardCategory |
| <code>cost</code> | 必須 | <code>number</code> |  |
| <code>description</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText &#124; undefined</code> | LocalizedText（l(en, ja)） |
| <code>textOrder</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/types").CardTextOrder[] &#124; undefined</code> |  |
| <code>effects</code> | 必須 | <code>EffectDefinition[]</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>playCondition</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/types").CardPlayCondition</code> |  |
| <code>vanish</code> | 任意 | <code>boolean</code> |  |
| <code>temporary</code> | 任意 | <code>boolean</code> |  |
| <code>attackAttribute</code> | 任意 | <code>AttackAttribute</code> | types.ts / AttackAttribute → DAMAGE_SPRITE_EFFECTS |
| <code>relatedEnemyName</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText &#124; undefined</code> |  |
| <code>relatedIntrusionPart</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText &#124; undefined</code> |  |
| <code>purgeTargetName</code> | 任意 | <code>string</code> |  |
| <code>purgeStatus</code> | 任意 | <code>StatusEffect</code> | StatusEffect（生成した除去カードの原因） |
| <code>displayNameRules</code> | 任意 | <code>CardDisplayNameRule[]</code> |  |
| <code>availability</code> | 任意 | <code>{ conditions?: ConditionDefinition[]; drawPileNotEmpty?: boolean; generatedHandCard?: boolean; epHoldNotArmed?: boolean; reserveRoomRatio?: number; message: import("C:/Git/repos/SttS/src/models/localization").LocalizedText; } &#124; undefined</code> |  |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## EnemyIntentInput

定義: [src/data/effectBuilders.ts](../../src/data/effectBuilders.ts) ／ [使い方](combatants.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [EffectDefinition](reference-types.md#effectdefinition) / [ConditionDefinition](reference-types.md#conditiondefinition) / [StatusEffect](reference-types.md#statuseffect) / [AttackAttribute](reference-types.md#attackattribute) / [ConditionTarget](reference-types.md#conditiontarget) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>id</code> | 任意 | <code>string</code> |  |
| <code>label</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> |  |
| <code>effects</code> | 必須 | <code>EffectDefinition[]</code> |  |
| <code>conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND） |
| <code>timesLimit</code> | 任意 | <code>number</code> |  |
| <code>enemyStatusLimit</code> | 任意 | <code>StatusEffect[]</code> |  |
| <code>enemyStatusLimitN</code> | 任意 | <code>StatusEffect[]</code> |  |
| <code>attackAttribute</code> | 任意 | <code>AttackAttribute</code> | types.ts / AttackAttribute → DAMAGE_SPRITE_EFFECTS |
| <code>chance</code> | 任意 | <code>number</code> |  |
| <code>chanceBonusStatus</code> | 任意 | <code>StatusEffect</code> | StatusEffect |
| <code>chanceBonusTarget</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/types").ConditionTarget &#124; undefined</code> |  |
| <code>chanceBonusPerStack</code> | 任意 | <code>number</code> |  |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## RelicDefinitionInput

定義: [src/data/effectBuilders.ts](../../src/data/effectBuilders.ts) ／ [使い方](combatants.md)

関連する型: [EnemyIntentOverride](reference-types.md#enemyintentoverride) / [CardCategoryRestriction](reference-types.md#cardcategoryrestriction) / [RelicComboRules](reference-types.md#reliccomborules) / [LocalizedText](reference-types.md#localizedtext) / [Rarity](reference-types.md#rarity) / [RelicTriggerDefinition](reference-types.md#relictriggerdefinition) / [StatusEffect](reference-types.md#statuseffect) / [BattleFlavorSet](reference-types.md#battleflavorset)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>enemyIntentOverride</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/types").EnemyIntentOverride &#124; undefined</code> |  |
| <code>cardRestriction</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/types").CardCategoryRestriction &#124; undefined</code> |  |
| <code>comboRules</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/types").RelicComboRules &#124; undefined</code> |  |
| <code>iconImage</code> | 任意 | <code>string &#124; undefined</code> |  |
| <code>iconText</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText &#124; undefined</code> |  |
| <code>iconColor</code> | 任意 | <code>number &#124; undefined</code> |  |
| <code>name</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>rarity</code> | 必須 | <code>import("C:/Git/repos/SttS/src/models/types").Rarity</code> | types.ts / Rarity |
| <code>description</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>tipFlavor</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText &#124; undefined</code> |  |
| <code>tipValue</code> | 任意 | <code>import("C:/Git/repos/SttS/src/models/localization").LocalizedText &#124; undefined</code> |  |
| <code>triggers</code> | 必須 | <code>RelicTriggerDefinition[]</code> |  |
| <code>statusConsumptionBonus</code> | 任意 | <code>Partial&lt;Record&lt;import("C:/Git/repos/SttS/src/data/statuses").StatusEffect, number&gt;&gt; &#124; undefined</code> |  |
| <code>epDamageTakenMultiplierPerOrgasm</code> | 任意 | <code>number &#124; undefined</code> |  |
| <code>idleOrgasmsRule</code> | 任意 | <code>{ turns: number; status?: StatusEffect; statusGroup?: string; stacks: number; } &#124; undefined</code> |  |
| <code>counter</code> | 任意 | <code>number</code> |  |
| <code>flavors</code> | 任意 | <code>BattleFlavorSet</code> | types.ts / FLAVOR_EVENTS → BattleFlavorSet |

## PortraitOverlayRule

定義: [src/data/epPresentation.ts](../../src/data/epPresentation.ts) ／ [使い方](assets.md)

関連する型: [EnemyTrait](reference-types.md#enemytrait) / [StatusEffect](reference-types.md#statuseffect) / [StatusApplication](reference-types.md#statusapplication) / [EpDamagePart](reference-types.md#epdamagepart)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>material</code> | 必須 | <code>string</code> | assets/image/overlay/&lt;material&gt;_&lt;連番&gt;.png |
| <code>trigger</code> | 必須 | <code>'enemyHit' &#124; 'enemyOrgasm' &#124; 'statusDamageOrgasm'</code> |  |
| <code>enemyIds</code> | 任意 | <code>string[]</code> | enemies.ts / ENEMY_DEFINITIONSのキー |
| <code>trait</code> | 任意 | <code>EnemyTrait</code> |  |
| <code>statuses</code> | 任意 | <code>StatusEffect[]</code> | StatusEffect。所有者別の初期状態はStatusApplication。statusDamageOrgasmの原因になった状態異常。 |
| <code>excludeByPart</code> | 任意 | <code>Partial&lt;Record&lt;EpDamagePart, number[]&gt;&gt;</code> | 部位ごとに抽選から外す素材の連番。 |
| <code>anchorY</code> | 任意 | <code>number</code> | 素材内の部位基準位置。上端0～下端1。 |
| <code>heightRatio</code> | 必須 | <code>number</code> | 立ち絵表示高に対する付着画像の高さ。 |
| <code>fade</code> | 必須 | <code>'topDown' &#124; 'centerOut'</code> |  |
| <code>unconnectedMOffsetRatio</code> | 任意 | <code>number</code> | 攻撃部位も接続もないenemyOrgasm時、Mから左右にずらす距離（立ち絵表示高比）。省略で付着なし。 |

## EpHeartEffectConfig

定義: [src/data/epPresentation.ts](../../src/data/epPresentation.ts) ／ [使い方](presentation.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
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

## EventBattleDefinition

定義: [src/data/eventBattles.ts](../../src/data/eventBattles.ts) ／ [使い方](events.md)

関連する型: [ConditionDefinition](reference-types.md#conditiondefinition) / [StatusApplication](reference-types.md#statusapplication) / [StatusEffect](reference-types.md#statuseffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>introConversationId</code> | 任意 | <code>string</code> | CONVERSATIONSのキー。戦闘前のノベル会話。終了後にこのイベント戦闘を開始。 |
| <code>battleStartConversationId</code> | 任意 | <code>string</code> | CONVERSATIONSのキー。CONVERSATIONSキー。初期状態異常の付与通知・戦闘開始効果の後、初回ターン開始処理の前に表示。省略時は会話なし。 |
| <code>victoryConversationId</code> | 任意 | <code>string</code> | CONVERSATIONSのキー。勝利後に表示する会話。終了後はvictoryで指定した遷移へ進む。 |
| <code>defeatConversations</code> | 任意 | <code>オブジェクト配列（下位項目参照）</code> |  |
| <code>defeatConversations[].conditions</code> | 任意 | <code>ConditionDefinition[]</code> | ConditionDefinition[]（AND）。省略時は常に一致（最後のフォールバック用）。 |
| <code>defeatConversations[].conversationId</code> | 親を設定時必須 | <code>string</code> | conversations.ts / CONVERSATIONSのキー |
| <code>excludedRelicIds</code> | 任意 | <code>string[]</code> | relics.ts / RELIC_DEFINITIONSのキー配列（イベント開始時の初期所持から除外）。PLAYER_DEFINITION.relicsからこの戦闘の間だけ除外するRELIC_DEFINITIONSキー。 |
| <code>initialHp</code> | 必須 | <code>number</code> |  |
| <code>initialEp</code> | 必須 | <code>number</code> |  |
| <code>deckIds</code> | 必須 | <code>string[]</code> | cards.ts / CARD_DEFINITIONSのキー |
| <code>statuses</code> | 必須 | <code>StatusApplication[]</code> | StatusEffect。所有者別の初期状態はStatusApplication |
| <code>enemyIds</code> | 必須 | <code>string[]</code> | enemies.ts / ENEMY_DEFINITIONSのキー |
| <code>beforeDrawEvents</code> | 必須 | <code>オブジェクト配列（下位項目参照）</code> |  |
| <code>beforeDrawEvents[].turn</code> | 親を設定時必須 | <code>number</code> | 発生ターン。繰り返しの場合は開始ターン。 |
| <code>beforeDrawEvents[].conversationId</code> | 任意 | <code>string</code> | conversations.ts / CONVERSATIONSのキー。省略すると会話なしでカード追加のみ実行。 |
| <code>beforeDrawEvents[].repeatWhileStatus</code> | 任意 | <code>StatusEffect</code> | StatusEffect。この状態中、開始ターン以降の各ターンに1回実行。省略時は単発。 |
| <code>beforeDrawEvents[].cardIds</code> | 任意 | <code>string[]</code> | cards.ts / CARD_DEFINITIONSのキー。省略・空配列ならカード追加なし。会話のみのイベントも可能。 |
| <code>victory</code> | 必須 | <code>'newGame' &#124; 'title'</code> | 勝利会話を読み終えた後の行き先。会話がない場合は直接遷移する。 |

## MapEffect

定義: [src/data/map.ts](../../src/data/map.ts) ／ [使い方](effects.md)

関連する型: [StatusEffect](reference-types.md#statuseffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>heal</code> | 任意 | <code>number</code> |  |
| <code>ep</code> | 任意 | <code>number</code> |  |
| <code>status</code> | 任意 | <code>StatusEffect</code> | statuses.ts / STATUS_DESCRIPTIONS（StatusEffect） |
| <code>stacks</code> | 任意 | <code>number</code> |  |
| <code>card</code> | 任意 | <code>string</code> |  |
| <code>relic</code> | 任意 | <code>string</code> |  |

## MapOption

定義: [src/data/map.ts](../../src/data/map.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [MapEffect](reference-types.md#mapeffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>name</code> | 必須 | <code>Label</code> | LocalizedText（l(en, ja)） |
| <code>effect</code> | 必須 | <code>MapEffect</code> |  |
| <code>conversation</code> | 任意 | <code>string</code> |  |
| <code>battle</code> | 任意 | <code>boolean</code> |  |

## MapEvent

定義: [src/data/map.ts](../../src/data/map.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [MapOption](reference-types.md#mapoption)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>name</code> | 必須 | <code>Label</code> | LocalizedText（l(en, ja)） |
| <code>conversation</code> | 任意 | <code>string</code> |  |
| <code>choices</code> | 必須 | <code>MapOption[]</code> |  |

## MapSide

定義: [src/data/map.ts](../../src/data/map.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [MapEffect](reference-types.md#mapeffect) / [MapOption](reference-types.md#mapoption)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>name</code> | 必須 | <code>Label</code> | LocalizedText（l(en, ja)） |
| <code>offset</code> | 必須 | <code>number</code> |  |
| <code>trap</code> | 必須 | <code>number</code> |  |
| <code>reward</code> | 必須 | <code>MapEffect</code> |  |
| <code>decline</code> | 任意 | <code>Omit&lt;MapOption, 'battle'&gt;</code> |  |

## MapStage

定義: [src/data/map.ts](../../src/data/map.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>name</code> | 必須 | <code>Label</code> | LocalizedText（l(en, ja)） |
| <code>theme</code> | 必須 | <code>'cave' &#124; 'gallows' &#124; 'flood'</code> |  |
| <code>boss</code> | 必須 | <code>string[]</code> |  |
| <code>sideBoss</code> | 必須 | <code>string[]</code> |  |
| <code>bossRewards</code> | 必須 | <code>boolean</code> |  |
| <code>next</code> | 任意 | <code>number</code> |  |
| <code>depth</code> | 必須 | <code>number</code> |  |
| <code>width</code> | 必須 | <code>number</code> |  |
| <code>forks</code> | 必須 | <code>number</code> |  |
| <code>branching</code> | 必須 | <code>number</code> |  |
| <code>branchHelp</code> | 必須 | <code>number</code> |  |
| <code>minimum</code> | 必須 | <code>number</code> |  |
| <code>streak</code> | 必須 | <code>number</code> |  |
| <code>battle</code> | 必須 | <code>number</code> |  |
| <code>event</code> | 必須 | <code>number</code> |  |
| <code>rest</code> | 必須 | <code>number</code> |  |
| <code>trap</code> | 必須 | <code>number</code> |  |
| <code>low</code> | 必須 | <code>number</code> |  |
| <code>high</code> | 必須 | <code>number</code> |  |
| <code>spread</code> | 必須 | <code>number</code> |  |
| <code>entrances</code> | 必須 | <code>number</code> |  |
| <code>mode</code> | 必須 | <code>'node' &#124; 'mixed' &#124; 'extra'</code> |  |
| <code>gateFrom</code> | 必須 | <code>number</code> |  |
| <code>gap</code> | 必須 | <code>number</code> |  |
| <code>together</code> | 必須 | <code>boolean</code> |  |
| <code>length</code> | 必須 | <code>number</code> |  |
| <code>subBoss</code> | 必須 | <code>boolean</code> |  |
| <code>stageEffects</code> | 必須 | <code>boolean</code> |  |
| <code>sidePool</code> | 必須 | <code>string[]</code> |  |
| <code>eventPool</code> | 必須 | <code>string[]</code> |  |
| <code>trapPool</code> | 必須 | <code>string[]</code> |  |
| <code>road</code> | 必須 | <code>number</code> |  |
| <code>safe</code> | 必須 | <code>boolean</code> |  |
| <code>safeFirst</code> | 必須 | <code>boolean</code> |  |
| <code>consecutive</code> | 必須 | <code>boolean</code> |  |
| <code>layoutSight</code> | 必須 | <code>number</code> |  |
| <code>kindSight</code> | 必須 | <code>number</code> |  |
| <code>gateSight</code> | 必須 | <code>number</code> |  |
| <code>dangerSight</code> | 必須 | <code>number</code> |  |
| <code>cueSight</code> | 必須 | <code>number</code> |  |
| <code>roadSight</code> | 必須 | <code>number</code> |  |
| <code>revealTrap</code> | 必須 | <code>boolean</code> |  |

## PlayerStateDefinition

定義: [src/data/playerStates.ts](../../src/data/playerStates.ts) ／ [使い方](effects.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [ConditionDefinition](reference-types.md#conditiondefinition) / [StatusEffect](reference-types.md#statuseffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>name</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>anyOf</code> | 必須 | <code>ConditionDefinition[][]</code> |  |
| <code>rankGroup</code> | 任意 | <code>string</code> |  |
| <code>sumStacks</code> | 任意 | <code>StatusEffect[]</code> |  |

## PlayerState

定義: [src/data/playerStates.ts](../../src/data/playerStates.ts) ／ [使い方](effects.md)

<code>keyof typeof PLAYER_STATE_CONDITIONS</code>

## PortraitTouchConfig

定義: [src/data/portraitTouch.ts](../../src/data/portraitTouch.ts) ／ [使い方](assets.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>radii</code> | 必須 | <code>Record&lt;PortraitTouchCircleTarget, number&gt;</code> |  |
| <code>bodyShake</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>bodyShake.first</code> | 親を設定時必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>bodyShake.first.distance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.first.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.first.repeat</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.second</code> | 親を設定時必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>bodyShake.second.distance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.second.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>bodyShake.second.repeat</code> | 親を設定時必須 | <code>number</code> |  |
| <code>headSink</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>headSink.distance</code> | 親を設定時必須 | <code>number</code> |  |
| <code>headSink.duration</code> | 親を設定時必須 | <code>number</code> |  |
| <code>sigilIntensity</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>sigilIntensity.scaleStep</code> | 親を設定時必須 | <code>number</code> |  |
| <code>sigilIntensity.alphaStep</code> | 親を設定時必須 | <code>number</code> |  |
| <code>sigilIntensity.maximum</code> | 親を設定時必須 | <code>number</code> |  |

## SoundEffect

定義: [src/data/soundEffects.ts](../../src/data/soundEffects.ts) ／ [使い方](audio.md)

<code>keyof typeof SE_FILES</code>

## SoundTake

定義: [src/data/soundEffects.ts](../../src/data/soundEffects.ts) ／ [使い方](audio.md)

関連する型: [SoundEffect](reference-types.md#soundeffect)

<code>SoundEffect &#124; readonly Layer[]</code>

## SoundCue

定義: [src/data/soundEffects.ts](../../src/data/soundEffects.ts) ／ [使い方](audio.md)

関連する型: [SoundTake](reference-types.md#soundtake)

<code>SoundTake &#124; { choices: readonly SoundTake[]; }</code>

## IntentLoop

定義: [src/data/soundEffects.ts](../../src/data/soundEffects.ts) ／ [使い方](effects.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>startMs</code> | 必須 | <code>number</code> |  |
| <code>endMs</code> | 必須 | <code>number</code> |  |
| <code>crossfadeMs</code> | 必須 | <code>number</code> |  |
| <code>fadeOutMs</code> | 必須 | <code>number</code> |  |

## StatusEffect

定義: [src/data/statuses.ts](../../src/data/statuses.ts) ／ [使い方](effects.md)

<code>'EdgingAddiction1' &#124; 'EdgingAddiction2' &#124; 'EdgingAddiction3' &#124; 'PleasureReflection' &#124; 'SharedSensation' &#124; 'SensitivityTransfer' &#124; 'SuccubusFluid' &#124; 'Starvation' &#124; 'Hunger' &#124; 'ExtremeFatigue' &#124; 'Charm' &#124; 'Aphrodisiac' &#124; 'TurnedOn' &#124; 'InfestedA_AphrodisiacSlime' &#124; 'InfestedV_AphrodisiacSlime' &#124; 'Aftershocks' &#124; 'KeepingItTogether' &#124; 'Horny' &#124; 'InHeat' &#124; 'Frustrated' &#124; 'DesperateToCum' &#124; 'IntrudedA' &#124; 'IntrudedV' &#124; 'IntrudedM' &#124; 'InsertA' &#124; 'InsertV' &#124; 'InsertM' &#124; 'InfestedA_Slime' &#124; 'InfestedV_Slime' &#124; 'MultipleOrgasms' &#124; 'OrgasmsHell' &#124; 'MultipleOrgasmsTorture' &#124; 'Fainted' &#124; 'Focused' &#124; 'Bound' &#124; 'Escaping' &#124; 'Binding' &#124; 'ASensitivityLv1' &#124; 'ASensitivityLv2' &#124; 'ASensitivityLv3' &#124; 'ASensitivityLv4' &#124; 'ASensitivityLv5' &#124; 'ASensitivityLv6' &#124; 'BSensitivityLv1' &#124; 'BSensitivityLv2' &#124; 'BSensitivityLv3' &#124; 'BSensitivityLv4' &#124; 'BSensitivityLv5' &#124; 'BSensitivityLv6' &#124; 'CSensitivityLv1' &#124; 'CSensitivityLv2' &#124; 'CSensitivityLv3' &#124; 'CSensitivityLv4' &#124; 'CSensitivityLv5' &#124; 'CSensitivityLv6' &#124; 'VSensitivityLv1' &#124; 'VSensitivityLv2' &#124; 'VSensitivityLv3' &#124; 'VSensitivityLv4' &#124; 'VSensitivityLv5' &#124; 'VSensitivityLv6' &#124; 'MSensitivityLv1' &#124; 'MSensitivityLv2' &#124; 'MSensitivityLv3' &#124; 'MSensitivityLv4' &#124; 'MSensitivityLv5' &#124; 'MSensitivityLv6'</code>

## StatusDefinitionInput

定義: [src/data/statuses.ts](../../src/data/statuses.ts) ／ [使い方](combatants.md)

関連する型: [StatusDefinition](reference-types.md#statusdefinition)

<code>Omit&lt;StatusDefinition, 'description'&gt; & { description?: StatusDefinition['description']; }</code>

## BaseSensitivityLevel

定義: [src/data/statuses.ts](../../src/data/statuses.ts) ／ [使い方](combatants.md)

<code>1 &#124; 2 &#124; 3 &#124; 4 &#124; 5</code>

## SensitivityLevel

定義: [src/data/statuses.ts](../../src/data/statuses.ts) ／ [使い方](combatants.md)

関連する型: [BaseSensitivityLevel](reference-types.md#basesensitivitylevel)

<code>BaseSensitivityLevel &#124; 6</code>

## SensitivityLevelConfig

定義: [src/data/statuses.ts](../../src/data/statuses.ts) ／ [使い方](combatants.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>requiredOrgasmCount</code> | 必須 | <code>number</code> |  |
| <code>requiredEpDamage</code> | 必須 | <code>number</code> |  |
| <code>conditionMode</code> | 必須 | <code>'or' &#124; 'and'</code> |  |
| <code>epDamageMultiplier</code> | 必須 | <code>number</code> |  |

## SensitivityStatusEffect

定義: [src/data/statuses.ts](../../src/data/statuses.ts) ／ [使い方](combatants.md)

関連する型: [EpDamagePart](reference-types.md#epdamagepart) / [SensitivityLevel](reference-types.md#sensitivitylevel)

<code>&#96;${EpDamagePart}SensitivityLv${SensitivityLevel}&#96;</code>

## TutorialTipEvent

定義: [src/data/tutorialTips.ts](../../src/data/tutorialTips.ts) ／ [使い方](events.md)

<code>'enemyOrgasmDrain' &#124; 'portraitTouch'</code>

## TutorialEnemyState

定義: [src/data/tutorialTips.ts](../../src/data/tutorialTips.ts) ／ [使い方](events.md)

<code>'inserted' &#124; 'orgasmAftershocks'</code>

## TutorialTipPage

定義: [src/data/tutorialTips.ts](../../src/data/tutorialTips.ts) ／ [使い方](events.md)

関連する型: [LocalizedText](reference-types.md#localizedtext) / [StatusEffect](reference-types.md#statuseffect)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>text</code> | 必須 | <code>LocalizedText</code> | LocalizedText（l(en, ja)） |
| <code>position</code> | 必須 | <code>オブジェクト（下位項目参照）</code> |  |
| <code>position.anchor</code> | 親を設定時必須 | <code>'endTurn' &#124; 'card' &#124; 'enemyIntent' &#124; 'enemy' &#124; 'playerEp' &#124; 'screen'</code> |  |
| <code>position.cardId</code> | 任意 | <code>string</code> | cards.ts / CARD_DEFINITIONSのキー。card時に必須。手札内の同IDカードを基準にする。 |
| <code>position.x</code> | 親を設定時必須 | <code>number</code> | screen時は画面座標。それ以外は基準位置からの補正px。 |
| <code>position.y</code> | 親を設定時必須 | <code>number</code> |  |
| <code>relatedCardIds</code> | 任意 | <code>string[]</code> | cards.ts / CARD_DEFINITIONSのキー配列。本文で名前にホバーするとカードを表示する。省略時はカードリンクなし。 |
| <code>highlightCardId</code> | 任意 | <code>string</code> | cards.ts / CARD_DEFINITIONSのキー。同IDの手札カードをすべて暗転から除外。 |
| <code>highlightPlayerBars</code> | 任意 | <code>('hp' &#124; 'ep')[]</code> | プレイヤーの指定バーを数値・下限・ブロック表示ごと強調。 |
| <code>highlightPlayerStatuses</code> | 任意 | <code>StatusEffect[]</code> | 指定の状態アイコンを強調し、Tips表示中もホバー説明を確認可能にする。 |
| <code>highlightEnemyBars</code> | 任意 | <code>('hp' &#124; 'ep')[]</code> | 条件またはイベント対象の敵の指定バーを強調。 |
| <code>highlightEnemy</code> | 任意 | <code>boolean</code> | 条件に一致した敵のSpriteを暗転から除外。 |

## TutorialTipDefinition

定義: [src/data/tutorialTips.ts](../../src/data/tutorialTips.ts) ／ [使い方](events.md)

関連する型: [TutorialTipEvent](reference-types.md#tutorialtipevent) / [TutorialEnemyState](reference-types.md#tutorialenemystate) / [TutorialTipPage](reference-types.md#tutorialtippage)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>id</code> | 必須 | <code>string</code> | 1戦につき1回。配列の上から優先して表示。 |
| <code>battleId</code> | 必須 | <code>string</code> | normalで通常戦闘全体。イベント戦闘はeventBattles.tsのID（例：prologue）。 |
| <code>turn</code> | 任意 | <code>number</code> | 指定したターンのみ。 |
| <code>untilTurn</code> | 任意 | <code>number</code> | このターンまで（当該ターンを含む）。 |
| <code>delayMs</code> | 任意 | <code>number</code> | そのターンで操作可能になってからのゲーム内時間。Ctrl早送り対象。メニュー・Tips中は数えない。 |
| <code>event</code> | 任意 | <code>TutorialTipEvent</code> | 指定イベントの完了時に表示。通常の操作可能待ちは行わない。 |
| <code>enemyState</code> | 任意 | <code>TutorialEnemyState</code> | 生存敵のうち、この状態の敵が初めている操作可能時点。 |
| <code>pages</code> | 必須 | <code>TutorialTipPage[]</code> | 1ページ以上。文章・位置・強調をページごとに設定。 |

## CrayonAnimationConfig

定義: [src/data/ui.ts](../../src/data/ui.ts) ／ [使い方](presentation.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>redrawDuration</code> | 必須 | <code>number</code> | 描き替え全体の秒数。0で即時切替、0以上。Ctrl早送りの対象。 |

## CardTextResolutionPoint

定義: [src/data/ui.ts](../../src/data/ui.ts) ／ [使い方](presentation.md)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>cardScale</code> | 必須 | <code>number</code> | カードの表示倍率。通常手札の160×232を1とする。 |
| <code>resolution</code> | 必須 | <code>number</code> | HDでの文字の内部描画倍率。1以上、小数可。 |
| <code>fhdResolution</code> | 任意 | <code>number</code> | フルHD時の倍率。省略するとHDの1.5倍。 |

## CardTextRenderingConfig

定義: [src/data/ui.ts](../../src/data/ui.ts) ／ [使い方](presentation.md)

関連する型: [CardTextResolutionPoint](reference-types.md#cardtextresolutionpoint)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>scaleResolutions</code> | 必須 | <code>CardTextResolutionPoint[]</code> | 最も近いcardScaleの解像度を使用。配列順は不問。 |

## VoiceEvent

定義: [src/data/voices.ts](../../src/data/voices.ts) ／ [使い方](audio.md)

<code>'base' &#124; 'card' &#124; 'ep' &#124; 'hp' &#124; 'peak' &#124; 'status' &#124; 'breath' &#124; 'touch'</code>

## VoiceRule

定義: [src/data/voices.ts](../../src/data/voices.ts) ／ [使い方](audio.md)

関連する型: [VoiceEvent](reference-types.md#voiceevent)

| 項目 | 必須／任意 | 型・選択肢 | 参照・注意 |
| --- | --- | --- | --- |
| <code>event</code> | 必須 | <code>VoiceEvent</code> |  |
| <code>when</code> | 必須 | <code>(string &#124; readonly string[])[]</code> |  |
| <code>intervals</code> | 任意 | <code>'headTouch' &#124; 'aftershockBreath' &#124; 'hpDamage' &#124; 'normalCue'</code> | normalCueは通常の開始点から処理中は継続し、完了後の次の区切りで停止。他の指定は同名の登録区間。 |
