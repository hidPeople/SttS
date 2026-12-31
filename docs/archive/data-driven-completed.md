# 過去のデータ駆動化完了記録

これは経緯の保存用です。記録時点の記述を含み、現在の仕様・設定手順は保証しません。[現行マニュアル](../manual/README.md)と[内部設計一覧](../README.md)を参照してください。現在値・旧仕様の確認資料として使わないでください。


この文書は、完了したデータ駆動化ToDoを削除せず保管するためのアーカイブです。

## 実装を確認してTODOから移した項目

- **状態と敵の行動選択**　状態の効果、補正、消費、制限、持続、ドレイン回数による変化をデータ化。誘惑などによる行動テーブルの切り替えは、状態・レリックの `enemyIntentOverride` と優先度を使って共通化した。状態付与時の効果は `statusApplied` で実行できる。
- **状態・レリックのTips**　名称、導入文、効果文を分離した。対応する効果や使用制限は定義から説明を生成し、任意の補足文や所有者別の本文も指定できる。倍率・回数・確率・カテゴリ名の参照にも対応した。
- **素材とUI**　立ち絵、カテゴリ色、ブロック演出、レリックの画像・代替表示とHUDの基本配置をデータ化した。
- **抽選**　報酬のレアリティ重みと、敵の出現ステージ・危険度・巨大敵区分、編成人数の上限・抽選の指数をデータ化した。同じ危険度で直前と同じ編成を除く処理と確率計算を本体・編集ツールで共通化した。
- **フレーバーと吹き出し**　共通・個別フレーバーの条件付き抽選に対応した。戦闘の待機台詞は状態に応じた基本候補と追加候補を組み合わせ、[編集ツール](../manual/editor.md#戦闘の吹き出し)で一覧・抽選結果を確認できる。
- **敗北後の継続**　身体の状態を残して同じ危険度の次戦へ進む経路を実装した。マップへの復帰と復帰HPの調整は[残課題](../data-driven-todo-ja.md)に残した。
- **Windows配布版**　Tauriからユーザー別の設定・Extra履歴とランセーブを別ファイルへ保存できるようにした。BGMの再生、ボイス・効果音の独立した音量設定と消音にも対応した。別PCでの動作確認は未完了。

## 2026-07-07 完了

### レリック定義を本体情報とタイミング別効果に分離

対応内容:

- `RelicDefinition` から、横並びの `timing`, `hpDamage`, `epDamage`, `hpDrain`, `playerStatuses`, `enemyStatuses` などを廃止。
- レリック本体は `id`, `name`, `rarity`, `description`, `counter`, `triggers` を持つ形に変更。
- `triggers[]` に `timing` と `effects[]` を持たせる構造へ変更。

現在の形:

```ts
defineRelic({
  id: 'sampleRelic',
  name: 'Sample Relic',
  rarity: 'common',
  description: 'At turn start, deal 1 HP damage to all enemies.',
  triggers: [
    {
      timing: 'turnStart',
      effects: [
        effect('hpDamage', 'allEnemies', 1),
      ],
    },
  ],
})
```

### 共通 `EffectDefinition` を導入

対応内容:

- カード、敵行動、レリックで共有する効果単位として `EffectDefinition` を追加。
- `kind`, `target`, `amount`, `times`, `percentOf`, `status`, `stacks`, `attackAttribute` を持つ形にした。
- `effect()` ヘルパーでデータ定義しやすくした。

対応した主な効果:

- `hpDamage`
- `epDamage`
- `hpHeal`
- `epHeal`
- `epReserveHeal`
- `block`
- `drawCards`
- `energyGain`
- `status`
- `hpDrain`

### カード定義を `effects` 中心へ移行

対応内容:

- `src/data/cards.ts` のカード定義を `defineCard` と `effects` 形式へ変更。
- 現行戦闘ロジックとの互換のため、`defineCard` が `hpDamage`, `epDamage`, `playerStatuses`, `enemyStatuses` などの旧フィールドを生成する。

補足:

- 戦闘処理はまだ旧互換フィールドを多く参照している。
- そのため「完全にeffectsを直接実行する形」への移行は未完了ToDoとして残す。

### 敵行動定義を `effects` 中心へ移行

対応内容:

- `src/data/enemies.ts` の敵行動を `defineEnemyIntent` と `effects` 形式へ変更。
- 敵行動の条件、使用回数制限、行動名は行動メタ情報として残した。
- 現行戦闘ロジックとの互換のため、`defineEnemyIntent` が `hpDamage`, `epDamage`, `playerStatuses`, `enemyStatuses` などの旧フィールドを生成する。

補足:

- 戦闘処理はまだ旧互換フィールドを多く参照している。
- そのため「完全にeffectsを直接実行する形」への移行は未完了ToDoとして残す。

### レリックtriggerの共通Effect実行器を追加

対応内容:

- `BattleScene` に `applyRelicTriggerEffects` と `applyRelicEffect` を追加。
- `battleStart`, `turnStart`, `enemyOrgasm`, `enemyDamaged`, `cardDrawn`, `blockGained` から、該当timingのレリックtriggerを実行するように変更。
- `passive` は、現状では `epDamage` / `selectedEnemy` の効果を敵EPダメージ補正として集計する。

補足:

- レリックはカード・敵行動より先に `effects` を実行する構造へ移行済み。
- ただしフックコンテキストはまだ薄いため、複雑な条件や詳細なダメージ反応は今後の課題。

### レリック効果の対象指定を初期対応

対応内容:

- `EffectTarget` に以下を用意。
  - `player`
  - `self`
  - `selectedEnemy`
  - `triggerEnemy`
  - `allEnemies`
- レリック効果では `player`, `selectedEnemy`, `triggerEnemy`, `allEnemies` を処理可能にした。

補足:

- `self` は主に敵行動用で、レリックでは現状プレイヤー扱いにしている。
- 将来、レリック自身や発動主体を明示する必要が出たら再設計する。
## 状態異常の効果をデータ化する

完了日: 2026-07-08

完了内容:

- `StatusDefinition` を `src/models/types.ts` に追加し、状態異常が `allowedOwners`, `remain`, `triggers`, `iconText`, `iconColor`, `exclusiveGroup`, `groupRank` を持てるようにした。
- `StatusTriggerDefinition` を追加し、状態異常が `timing`, `effects`, `modifiers`, `visuals`, `consumeRule`, `conditions`, `order` を持てるようにした。
- `src/data/statuses.ts` を trigger/effects 形式へ移行した。
- Aftershocksのターン開始時エナジー消費と専用演出を、状態異常データの `turnStart` trigger から実行するようにした。
- Horny/InHeat/Frustratedのターン開始時RubOneOut追加、EPダメージ倍率、絶頂時解除、エナジー+1を状態異常データから実行するようにした。
- IntrudedA/IntrudedVのターン開始時Purge追加、Purge成功時解除、プレイヤーEPダメージを状態異常データから実行するようにした。
- InfestedA/InfestedVのターン開始時EPダメージを状態異常データから実行するようにした。
- 状態異常のアイコン文字と色を `statuses.ts` に移した。
- `allowedOwners` により、プレイヤー専用/敵専用の状態異常を定義できるようにした。
- 状態異常triggerの `visuals` から、既存演出キーを選択して呼び出せるようにした。

残した理由のある専用処理:

- Charmによる敵行動プール変更は、敵AIの行動選択と密接に結びついているため、今回は `Enemy.currentIntent()` 側に残した。
- プレイヤー絶頂時にAftershocksを付与する処理は、絶頂そのものの基本仕様として `Player.recoverFromOrgasm()` 側に残した。
- カード・敵行動はまだ互換フィールド経由の処理が多いため、完全な共通Effect実行器への移行は未完了ToDoに残した。

## 共通Effect実行器をカード・敵行動にも本格適用する

完了日: 2026-07-25

完了内容:

- `BattleScene` に `executeEffects` / `executeEffect` を追加し、カード、敵行動、レリック、状態異常triggerの効果解決入口を共通化した。
- レリックtriggerは `applyRelicTriggerEffects` から共通Effect実行器を呼ぶ形へ変更した。
- 状態異常triggerは、消費ルールや演出キーを維持しつつ、効果本体を共通Effect実行器で処理する形へ変更した。
- カード使用処理は `CardDefinition.effects` を実行する形へ変更した。
- 敵行動処理は `EnemyIntent.effects` を実行する形へ変更し、自己効果、プレイヤーへの効果、自傷を同じEffect列から解決するようにした。
- カード色、カード説明、敵の次行動表示、敵対象判定の主要部分を `effects` から読むようにした。
- `times` による複数回効果を共通Effect実行器側で処理するようにした。

残した理由のある専用処理:

- PhaserのTween、ダメージ数字、HP/EPバー、手札アニメーションなどの実体はSceneに強く依存するため、共通Effect実行器は `BattleScene` 内に置いた。
- `hpDamage`, `epDamage`, `playerStatuses`, `enemyStatuses` などの互換フィールドは、型互換と段階移行のためまだ `defineCard` / `defineEnemyIntent` で生成している。
- `manualOfBrothel` のような `passive` 補正は、現在も計算関数側でpassive effectを集計して扱っている。
- Charmによる敵行動プール変更、絶頂の基本処理、Purge成功/失敗判定は、ゲームルールと強く結びつくため専用処理を残している。

## BattleEventContextを標準化する

完了日: 2026-07-26

完了内容:

- `src/models/types.ts` に `BattleEventContext` と `BattleEventSource` を追加した。
- `BattleEventContext` に `source`, `sourceName`, `sourceId`, `player`, `enemies`, `actor`, `target`, `selectedEnemy`, `triggerEnemy`, `statusOwner`, `card`, `intent`, `relic`, `status`, `statusTrigger`, `cardsPlayedThisTurn`, `isPlayerTurn` などを集約した。
- `BattleScene` 内のレリック用Context、状態異常用Context、Effect実行用Contextを `BattleEventContext` ベースへ統合した。
- レリックtrigger、状態異常trigger、カードEffect、敵行動Effectの実行入口が同じ文脈を受け取るようにした。
- `triggerEnemy` を標準の発火元敵として扱うよう整理し、Purgeや敵ダメージ後フックでも同じ項目を使うようにした。

残した理由のある専用処理:

- Phaserの演出実体や、Purge成功失敗時のメッセージ/演出分岐はSceneに依存するため、`BattleEventContext` に値を載せるだけに留めた。
- ダメージ処理中の `rawAmount`, `modifiedAmount`, `actualHpDamage`, `blockedAmount` は型に用意したが、全経路で完全には埋めていない。今後、ダメージ前後フックを増やす時に段階的に使う。

## 条件式の汎用化

完了日: 2026-07-26

完了内容:

- `src/models/types.ts` に `ConditionDefinition`, `ConditionKind`, `ConditionOperator`, `ConditionTarget` を追加した。
- `src/models/conditions.ts` を追加し、`evaluateConditions`, `firstMatchingCondition`, `conditionCauseStatus` を実装した。
- 条件は `BattleEventContext` を読み、`status`, `cardsPlayedThisTurn`, `intentUsageCount`, `purgeCausedOrgasm`, `isPlayerTurn`, `hp`, `hpPercent`, `ep`, `epPercent`, `block`, `aliveEnemyCount` を評価できるようにした。
- `src/data/effectBuilders.ts` に `condition()` ヘルパーを追加した。
- カード定義に `conditions` を追加し、Faintの「このターンカード未使用時のみ使用可能」を `conditions` へ移行した。
- レリックtriggerと状態異常triggerに `conditions` を持てるようにした。
- IntrudedA/IntrudedVのPurge成功条件を `purgeCausedOrgasm == false` の共通条件へ移行した。
- 敵定義の `intentEConditions` を `ConditionDefinition[]` へ移行し、Charm/FaintedによるE行動プール切り替えを共通条件で評価するようにした。
- 敵行動の `enemyStatusLimit`, `enemyStatusLimitN`, `timesLimit` は互換フィールドとして残しつつ、`defineEnemyIntent` で `conditions` に変換して評価するようにした。
- Slimeの各行動条件を `conditions` 形式へ移行した。

残した理由のある専用処理:

- `playCondition`, `enemyStatusLimit`, `enemyStatusLimitN`, `timesLimit` は互換フィールドとして型に残した。外部編集ツールでは `conditions` を基本編集対象にする。
- 条件式は現時点ではすべてAND評価です。ORやネスト条件が必要になった場合は、`ConditionSet` のような構造を追加する。
- 「直前に使ったカード種別」「直前のダメージ結果」などは、対応するフックと `BattleEventContext` の値埋めが必要になった時点で追加する。

## 部位名プレースホルダと最近絶頂回数

完了日: 2026-09-08

完了内容:

- `src/data/bodyParts.ts` を追加し、部位表示名をデータとして分離した。
- `{part}`、`{partA}`、`{partB}`、`{partC}`、`{partV}`、`{partM}` と短縮形 `{A}`、`{B}`、`{C}`、`{V}`、`{M}` をフレーバーテキスト内で使えるようにした。
- 表示専用の別名 `{partN}`、`{partT}`、`{partU}` と短縮形 `{N}`、`{T}`、`{U}` を追加した。内部数値はそれぞれ `N -> B`, `T -> M`, `U -> V` を参照する。
- 部位開発Lv、ムラムラ系状態異常、最近絶頂回数、現在EP割合、侵入・挿入状態に応じて部位名の前置詞を付ける仕組みを追加した。
- 累計絶頂回数とは別に `Player.recentOrgasmByPart` と `RUN_STATE.playerRecentOrgasmByPart` を追加した。
- 最近絶頂回数は、ターン開始時点でAftershocksが無い場合にだけリセットする。Aftershocksを持ち越してターン開始時に0になった場合はリセットしない。

## 2026-09-13: 敵・演出・UIの共通スプライト管理

- 共通SpriteDefinition、src/data/sprites.ts、src/ui/sprites.tsを追加。BattleSceneに埋め込まれていた9種の攻撃エフェクト素材と5属性の再生設定をデータへ移した。
- 既存enemySprites.tsは継承型として維持。UI用登録先を追加し、読み込み・アニメーション作成・表示寸法の適用を共通化した。
- データ編集ツールにエフェクト・UIタブ、素材プレビュー、参照候補、必須項目とグローバルキーの検証を追加。静止背景、図形／文字の演出、UIの画面上の配置は使用側に残す。

## カード説明の生成経路統一（2026-09-26完了）

2026-09-26調査時の二重経路（一覧のdescription／手札のScene内生成）を、共通モデルとdata/cardText.tsの文章へ統一。任意descriptionと対象・効果・textId指定の値参照、全EffectKindの自動文、条件・カード用語、基本値／手札の強調値、arousal強化表示、ランダム範囲を実装。失神の絶頂余韻全解除の説明漏れも解消。ブロック・不動・一時カード・消滅の青色Tipsを共通化。

項目記載順とtextOrderによる表示順を導入し、実行順は維持。生成カードの任意文をdataへ戻し、文面をSceneで上書きしない。ツールは下書きの基本文プレビュー・値参照検証・型追従を追加。本体はツール非依存。ビルドとロジックテストを行い、外観と実操作はユーザーへ確認依頼する。

残した専用処理：騎乗位の対象／回数・排出／引き抜くの生成と解決・状態／レリックの戦闘処理。説明は既存の割合／倍率／groupRank関数を利用し、連鎖反応全体の完全シミュレーションはしない。仕様・記法は [カード説明設計](../card-text-design-ja.md) に集約。

## マップとイベント

[マップ](../manual/map.md)の経路選択、任意会話からの復帰、脇道の往復、報酬後と敗北からの帰還、道中曲、マップのセーブとプレビューに対応。復帰時の回復量の調整は引き続き検討する。
