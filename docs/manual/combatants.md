# プレイヤー・敵・状態異常・レリック

[目次](README.md) / [全項目](reference-types.md) / [効果・条件](effects.md)

## イキ我慢

寸止め中毒はラン中にイキ我慢を発動した回数、我慢値を解放した回数、対象カードで発動した回数を記録します。蓄積を消費する最初の絶頂だけを解放1回として数えます。上限ちょうどで止めた場合、残量の自然消滅、集中、戦闘終了は解放に数えません。ランの再開や巻き戻しではその時点の回数に戻り、ニューゲーム時は身体の状態を引き継いでも回数はリセットします。

| 寸止め中毒 | 解放回数 | 自慰（イキ我慢中）・寸止め自慰で発動 | 手札で変化 | 自動イキ我慢 |
|---|---:|---:|---:|---:|
| Lv1 | 5 | 1 | 25% | 20% |
| Lv2 | 15 | 4 | 50% | 40% |
| Lv3 | 30 | 10 | 75% | 60% |

どちらかの累計回数に達すると昇格します。各段階は排他で、戦闘をまたいで残ります。手札に入った通常・一時の自慰ごとに変化を抽選します。自動イキ我慢はカード自身の効果で上限に届くとき、待機中でなければ抽選します。敵の反応や状態の発動は対象外です。

「素数を数えて…」などの `effect('epHold', 'player', 1)` でイキ我慢を付与すると、次にプレイヤーの快感値が上限に達したとき、一度だけ絶頂を防ぎます。待機中はゲージ右端にSTOP標識が出ます。

- 上限までは通常どおり加算し、ゲージが小さく2回膨らんだ後も満タンを保ちます。絶頂回数・下限・絶頂時の効果は進みません。
- 超過分があると標識に合計値が残ります。最大EPと同量で半分、10倍で全体が染まります。表示が上限に達しても超過分は切り捨てません。
- 蓄積があるターンの開始時は、通常の快感値−1の代わりに蓄積の合計を半減し、端数を切り捨てます。1から0になったターンも現在の快感値は減りません。蓄積のない待機中は通常どおりです。
- 標識にカーソルを合わせると、イキ我慢の説明と蓄積した快感値が表示されます。蓄積がある場合は我慢した時点の刺激部位と感度倍率も確認できます。
- 次に正の快感値を受け、絶頂するときに解放します。上限を下回っている場合、再び上限に届くまで解放しません。超過分は部位ごとに記録した倍率との比で再計算し、元の刺激部位に加算します。戦闘終了時に破棄します。

## 毎ターン成長する受ける快感値の倍率

`statuses.ts`の状態定義に任意の`epGrowthPerTurn`を指定すると、その状態を持つ対象の受ける快感値の倍率がプレイヤーのターン開始ごとに成長します。1以上の倍率を指定し、省略時は成長しません。付与直後は1倍で、各ターンに`epGrowthPerTurn ^ 現在スタック数`を累積倍率へ乗算します。追加付与は以後の成長を加速し、過去の成長には遡及しません。

敵専用でEPゲージが必要なら`allowedOwners: ['enemy']`、`requiresEp: true`を併記します。維持する状態は`consumeEachTurn: 0`とし、`remain: 0`なら戦闘後に持ち越しません。状態が消えると倍率は無効になり、再付与は1倍からです。倍率は戦闘セーブに保存します。説明内の`{value:epGrowthPerTurn}`には設定値が入ります。状態アイコンのTipsには現在倍率も表示します。

通常の受ける快感値の倍率と乗算しますが、感度転写による倍率置換中はプレイヤー側の倍率を優先します。置換中も状態の成長は継続します。

## 快感値を共有・転写する状態

カード側は通常の `status` 効果で対象の敵に状態を付与します。以下は [statuses.ts](../../src/data/statuses.ts) の任意設定です。

- `epRetaliation` はプレイヤー用です。敵の行動で実際の快感値を受けた時、1スタックにつき攻撃元へ `amount`、自身の被攻撃部位へ `selfAmount` の基本快感値を与えます。両フィールドが必須です。
- `sharesReceivedEp: true` は、同じ状態の所持者の誰かが受けた実際の快感値を、残りの所持者全員に同じ値で1回ずつ与えます。プレイヤーにも自動付与され、残りターンは生存する共有先の最大値に揃います。`allowedOwners` には両者を指定します。
- `copyPlayerSensitivity` に部位IDを指定すると、敵はその部位のプレイヤーの受ける快感値の倍率を使います。ダメージのたびに再計算します。
- `durationTurns: 'stacks'` は1スタックを1ターンとして加算し、次のプレイヤーターン開始ごとに1減らします。`consumeEachTurn: 0` を使います。`requiresEp: true` でEPゲージのある対象に限定できます。

## プレイヤー

[player.ts](../../src/data/player.ts) のPLAYER_DEFINITIONを編集します。

| 項目 | 必須 | 意味・参照 |
| --- | --- | --- |
| id / name | 必須 | 立ち絵ファイル名の先頭にも使うID／日英名 |
| maxHp / maxEp / maxEnergy | 必須 | 通常の最大値。正の数、エナジーは整数 |
| relics / startingDeckIds | 必須 | RELIC_DEFINITIONS / CARD_DEFINITIONSのキー配列。空配列可、デッキの重複は枚数 |
| initialEpProgress | 任意 | EP_DAMAGE_PARTS全キーにepDamageとorgasmCount。非負の累計値。省略時0 |

初期累計から成長閾値を評価するため、該当するレベルは戦闘開始時から有効です。通常の戦闘開始エナジーはターン開始回復を経て設定され、回復阻止状態も適用されます。効果によるエナジー回復はmaxEnergyを超えてよく、次ターンには通常の回復先へ戻り、超過分を持ち越しません。

PLAYER_PORTRAIT.battleScaleは画像全体の共通倍率です。[立ち絵設定](assets.md) を参照してください。

## 敵と行動プール

[enemies.ts](../../src/data/enemies.ts) のENEMY_DEFINITIONSへEnemyDefinitionを登録します。

| 項目 | 必須 | 意味・参照 |
| --- | --- | --- |
| id / name / maxHp / maxEp | 必須 | キーと同じID、日英名、最大値。maxEpが0の敵はEPを持たない |
| stages / threat | 必須 | 通常出現を許可するステージ配列と抽選用脅威度。stages空配列なら通常抽選から除外 |
| intents / intents_E | 必須 | 通常行動／誘惑時の行動（e）。誘惑時の行動は空配列可 |
| intents_B / additionalIntentPools | 任意 | 拘束時の行動（b）／新しいキーごとの行動配列 |
| isGiant | 任意 | 巨大敵の編成扱い。省略false |
| sprite / spriteRules | 任意 | ENEMY_SPRITESキー／条件差し替え。詳細は素材章 |
| traits | 任意 | EnemyTrait配列。反応や状態付与制限に利用 |
| intrusionPart | 任意 | 原因部位のLocalizedText。共通変数参照も可 |
| statusTriggers | 任意 | 状態ID→この敵で追加実行するStatusTriggerDefinition配列。戦闘中、この敵の状態アイコンのTipsに、各triggerのtimingとeffectsから追加効果の説明を表示。共通Tipsのdescriptionへの転記は不要 |
| reactionRules | 任意 | プレイヤー自身への快感値付与に反応するルール |
| deathNarrations | 任意 | causeとtextが必須。requiredStatuses・intentIdsで限定可能 |

通常戦闘では初戦の脅威度が1で、勝利するたびに次戦の脅威度が1上がり、5で止まります。この値は敵編成の合計予算と戦闘BGMの選曲に使います。敵の出現数は脅威度にかかわらず最大3体です。イベント専用敵はstagesを空にし、EVENT_BATTLES.enemyIdsから参照します。通常行動、E行動、B行動は別プールで、ID重複チェックも各プール内です。

行動はdefineEnemyIntentを使います。labelとeffectsが必須。任意項目はid、conditions、timesLimit、enemyStatusLimit、enemyStatusLimitN、attackAttribute、chance、chanceBonusStatus、chanceBonusTarget、chanceBonusPerStack、flavorsです。省略conditionsは無条件、attackAttributeはstrike、chanceは追加抽選なし。chanceは予告済み行動を実行する際の成否確率で、行動選択の重みではありません。補正はchanceBonusStatus・chanceBonusPerStackを組にし、chanceBonusTarget省略時はplayerを参照します。timesLimitは正のとき使用回数制限になります。旧enemyStatusLimit系はconditionsへ変換されます。新規ではconditionsによる記述を推奨します。

敵行動・反応行動の `status / self` による挿入・侵入（InsertA/V/M、IntrudedA/V/M）付与は、effects内の位置にかかわらずダメージより先に実行します。同時に複数付与する場合の付与同士の順序は配列順です。通常の状態付与処理では、1体の敵が持てる挿入状態はInsertA/V/Mのいずれか1つだけです。既に挿入中の敵への追加挿入は拒否し、先の接続は解除しません。別々の敵が空いている別部位へ挿入することは可能です。Intruded系はこの敵単位の制限に含めず、既存の部位占有制約で判定します。他の状態付与・解除の順序は変えません。接続時の状態伝播も先に発動するため、その後のEP計算・絶頂フックは接続後の状態を使います。行動成功率の抽選を通らない時は、先行付与も発生しません。


現行の設定ではB→E→強制絶頂余韻行動→通常の順で候補を決めます。intents_Eが空の敵は誘惑の対象効果を受けません。自身の行動中に新たに得た誘惑は次の行動まで残ります。行動開始時点の誘惑は、拘束などのB行動が優先された場合も、その敵の行動終了時に1スタック消費します。状態が変われば行動予告の選択も更新されます。行動に派生するダメージ集計値は手入力しません。

### 通常戦闘の敵編成

「敵」タブ →「通常戦闘の敵編成・再抽選」で `src/data/enemies.ts` の `ENCOUNTER_RULES` を編集します。ステージと危険度を選び、「再抽選」で次の戦闘を試せます。個別の敵の危険度は「敵の能力と行動」、ステージはその中の「敵の基本設定・反応・台詞」で指定します。

- `threatPower` は各敵の危険度に適用する指数です。0～8の範囲で、0なら均等、1なら比例、初期値2なら2乗です。重みを大きくすると高い危険度の敵が先に選ばれやすく、結果として少数編成が増えます。
- `maxEnemies` は通常抽選の最大出現数（1～3、初期値3）です。巨大な敵は最初の1体としてのみ選ばれ、単独で出現します。
- 出現可能なステージと残り危険度を満たす敵を1体ずつ選びます。初期設定のステージ1・危険度2では、最初の抽選はスライム1体が80%、下級兵2体が20%です。
- 直前と同じ危険度で次の戦闘を抽選するとき、敵IDと各個数が同じ組み合わせは順不同で除外し、残った編成の比率を保ちます。別の候補がない場合だけ同じ編成を許可します。候補が空の場合の下級兵への代替、固定イベント、ロード、直前の戦闘への再挑戦は従来通りです。

### 行動予告の詳細

敵の頭上の予告を左クリックすると、その敵の行動詳細が開きます。もう一度クリックするか、予告とTipsからカーソルを離すと閉じます。状態名にカーソルを合わせると、敵固有の追加効果も含めた説明を読めます。

詳細は選択済みの行動の `label` と `effects` から日英で生成します。行動の成功率と個別効果の確率は別々に表示し、スタック補正があれば現在値、基本値と加算量を示します。ダメージと快感値は現在の状態での1回分と回数を表示します。「プレイヤーに 3 ダメージ」「プレイヤーに 快感値 +2」のように半角空白を入れ、行動予告と同じ `ENEMY_INTENT_COLORS` の色を使います。「3回復」は黄緑です。色付きの語句全体にカーソルを合わせると、割合の算出元や固定値の要因、倍率の内訳が表示されます。プレイヤーへの快感値では刺激部位を既定名で示し、感度倍率と各要因が続きます。端数処理後の快感値が変わらないときは「感度倍率：無し」で終わります。乱数は範囲で示します。先に動く敵や行動中の状態変化によって実際の結果は変わります。

強制行動の絶頂余韻には、休みを取り消す状態の `enemyIntentOverride.cancelAftershocks` と、再度の絶頂で付与する `ENEMY_AFTERSHOCKS_OVERLOAD` の情報も表示します。

死亡文では`{connectionParts}`で、死亡確定時の当該敵のInsert／Intruded部位名を表示できます。状態解除後の現在値ではなく原因時点の記録を使い、M/V/A順に既定部位名を列挙します。未接続では空文字です。複数部位を一つだけと描写しないために使い、寄生目的のselfHpDamage死亡と撃破による排出は区別します。

### 反応ルール

EnemyReactionRuleはid・trigger必須、effectsまたはvariantsで結果を指定します。trigger.kindはplayerSelfEpDamage。parts、minBaseAmount、cardIds（CARD_DEFINITIONSの登録キー）、categoriesで発生を限定できます。minBaseAmountは**補正前の量**です。

conditionsは追加条件、priorityは大きい順（省略0）、timingは使用時の台詞より前の `beforePlayerSelfEpDamage`、台詞の直後で効果を解決する前の `afterCardPlay`、または自傷後の `afterPlayerSelfEpDamage`（省略時）です。高優先の成立ルールを1件実行して終了します。variantsはid・effects必須、conditions・flavors任意。成立したvariantsからランダム選択します。フレーバーの先頭一致方式とは異なります。敵の特性に共通する反応は `enemies.ts` の `ENEMY_TRAIT_REACTIONS` に特性名をキーとして設定します。敵個別の反応と同じ形式・優先度で判定します。`male` のM反応には対象自身の誘惑と、空いているMが必要です。新しい反応種類を増やすには実行器対応も必要です。

## 特殊行動・カード制限の設定

状態とレリックには共通の任意項目があります。

- 敵行動は enemyIntentOverride で指定します。敵の状態はその敵だけ、プレイヤーの状態と所持レリックは各敵が対象です。pool は行動テーブルのキー、priority は数値が大きいほど優先です。空のテーブルは飛ばし、同値なら敵の状態、プレイヤーの状態、レリックの順に選びます。requirePoolOnEnemy を true にすると対応する敵にだけ状態を付与できます。cancelAftershocks は敵の余韻行動を取り消す場合に指定します。
- プレイヤーの状態やレリックによる行動変更で、特定の敵側の状態を例外としてTipsに表示したい場合は、任意の `enemyIntentOverride.tipExceptStatus` にその状態IDを指定します。指定した状態が敵に付与でき、異なるテーブルを同じか高い優先度で選ぶ場合に、その状態名を表示します。
- 怒り時行動を増やす例では、敵に additionalIntentPools.anger で行動配列を登録し、状態に enemyIntentOverride: { pool: 'anger', priority: 25 } を指定します。日英の行動名は src/data/intentPools.ts の INTENT_POOL_NAMES.anger に登録します。同じテーブルを使う別の状態には enemyIntentOverride だけを追加します。
- 攻撃カードを封じる例は cardRestriction: { mode: 'forbid', categories: ['attack'] } です。複数属性のカードも攻撃を含めば禁止されます。allowOnly は指定属性のいずれかを含むカードだけを許可します。複数の制限がある時はすべて満たす必要があります。rejectEvent は拒否時に流す既存の口上を指定する任意項目です。複数の制限に該当する場合、拒否ログには priority が最も高い制限を使います（省略時0）。
- Passive の epDamage / selectedEnemy は、正のカード快感値付与の各ヒットに amount を加算します。受ける快感値の倍率より先に加算し、プレイヤーが所持する状態・レリックごとに1回適用します。
- 上記の効果と ruleTipText.ts に登録した専用項目は、効果の設定から日英の説明が追加されます。本文の特定の行に置く場合は {intentRule}、{cardRule}、{passiveEpBonus}、または {comboRules.copyCategory} のような専用項目名で位置を指定します。

## 状態異常

[statuses.ts](../../src/data/statuses.ts) のSTATUS_DESCRIPTIONSが正本です。新しいIDは同じファイルの StatusEffect と STATUS_DESCRIPTIONS に登録します。既存状態IDを新しい状態へ流用しないでください。生成される感度状態は生成元設定を編集します。

| 項目 | 必須 | 意味・省略時 |
| --- | --- | --- |
| name / description | 名称は必須。本文は任意 | 自動で説明される効果のほかに書きたい本文。異なる効果は改行して箇条書きにする |
| tipFlavor | 任意 | 日英の導入文。Tipsでは見出しの次に表示し、効果の箇条書きとの間に半行分の余白を置く。省略すると見出しの直後に効果説明が続く |
| tipFlavorByBattle | 任意 | イベント戦闘別の導入文。各要素に `battleId`（`EVENT_BATTLES` のキー）と `text`（日英の文面）を指定。最初の一致を使い、通常戦闘・該当なしでは `tipFlavor` を使用。効果説明には影響しない |
| remain | 必須 | 0=戦闘後解除、1=引継ぎ |
| consumeEachTurn | 必須 | 0=通常のターン消費なし、1=通常のターン消費あり |
| allowedOwners | 必須 | player / enemyの許可配列 |
| triggers | 必須 | タイミング処理。処理がなければ空配列 |
| descriptionsByOwner | 任意 | player/enemy別の説明本文。名称は含めない。省略した側はdescription。見出しは共通のname |
| applyConditions / requiresEp / blockedEnemyTraits | 任意 | 追加条件／EP所持必須／付与を拒否する敵属性。省略は追加制限なし |
| epDamageParts | 任意 | 関連する部位ID配列 |
| visuals.applied | 任意 | 実際の付与・昇格時のSprite演出。effectは`AttackAttribute`（`DAMAGE_SPRITE_EFFECTS`を参照）、countは固定個数・`addedStacks`（追加数）・`groupRank`（昇格先ランク、省略ランクは1）。この2項目はapplied内で必須。ownersは任意の`StatusOwner[]`、省略時は両者。付与不成立・同じ状態の維持では再生しない。専用プレビューは本体で確認する |
| visuals.appliedLabel | 任意 | 付与名は `name` の現在言語。省略時は効果定義から選色。付与中の効果を解除時の効果より優先し、同じ段階では濃いピンク（快感値増加・絶頂時の不利益・欲情Lv上昇など）、赤（ダメージ増加・エナジーやドローの制限）、青（回復・軽減など）の順。該当効果がなくても青で表示。`pink`・`red`・`blue` で個別指定、`hidden` で非表示。`connection` は濃いピンク固定でプレイヤーの部位座標から出現し、`epDamageParts` の先頭に M・V（左へ）または A（右へ）が必須。 |
| iconImage | 任意 | 画像を共有するStatusEffectのID（拡張子不要）。省略時は自身のID.png。詳しくは[状態異常アイコン](assets.md#状態異常アイコン) |
| iconText / iconColor | 任意 | 画像未配置・読込失敗時のアイコン文字／数値色。未指定時はUIの代替表示 |
| exclusiveGroup / groupRank | 任意 | 同系列の排他・段階管理。groupRank はその状態が表す段階。プレイヤー用の同一グループに1つだけ、初期状態として0を指定可能。省略時は初期状態なし |
| singleStack / durationTurns | 任意 | 単一化／残りターン。正の整数は再付与で指定値に更新。敵ターン中に付与した場合、次のプレイヤーターン開始時は残りターンを維持する。`'stacks'` は付与数を加算し、次のプレイヤーターン開始時から1ずつ減らす |
| noticeLevel | 任意 | normal / important。省略normal。付与・変化・解除の通知種類 |
| blockedFlavorKinds / flavors | 任意 | 抑制するログ種類／この状態の文章 |

単一状態、ターン制、排他段階、通常スタックは別の概念です。durationTurnsがある状態の数量は残りターンとして扱います。triggerで消費する状態にconsumeEachTurnも設定すると追加の消費が起こり得るため、目的に応じて選びます。

### 制限・解除・伝播（全て任意）

| 項目 | 設定内容と効果 |
| --- | --- |
| preventEnergyRecovery | trueで正のエナジー回復を全て阻止。飢餓で使用 |
| turnStartEnergy | 非負整数。ターン開始回復先の上限 |
| preventTurnStartDraw | trueで通常のターン開始ドローを止める。極限疲労で使用。イベントによるカード追加・効果ドローは対象外 |
| receivedEpDamage | 受ける快感値が正なら最終値を固定。プロローグでは飢餓だけが1に固定し、極限疲労はダメージに影響しない。敵行動予告は元のまま。手札の自身への快感値付与予測では考慮される |
| removeAboveHpRatio | HP÷最大HPが指定比率を**超える**と解除 |
| hpDrainProgress | count必須（正の回数）。nextStatus任意。達成時、指定状態へ変化、未指定なら解除 |
| preventTurnStartEpRecovery | trueでターン開始時のEPと下限の自然減少を止める |
| trackActiveTurns | 有効だったプレイヤーターン数をラン全体で累計 |
| idleOrgasmsRule | turns・stacks と status または statusGroup が必須。直前の指定ターン数に絶頂がなければ、指定状態を付与するか、指定グループを stacks 段階上昇 |
| spreadRule.appliedStatuses | プレイヤーがこの状態の間、指定状態が敵へ付いたら伝播 |
| spreadRule.checkAtTurnStart | trueならプレイヤーのターン開始時にも、appliedStatusesのいずれかを持つ生存中の敵へ伝播。伝播済みの敵の残りターンはそのまま |
| spreadRule.cardSelfEpDamageParts | 自身の指定部位に快感値を与えるカードで伝播。補正後0でも対象 |
| spreadRule.cardTarget | selectedEnemy / cardDamagedEnemies / allEnemies / connectedEnemies。省略時カード解決対象 |

hpDrainProgressは正の吸収が実行された回数です。プレイヤーHPが満タンで回復量0でも数えます。解除・段階変化通知は共通経路を通り、important指定も適用します。

### triggerの項目

timingとeffectsは必須。modifiers、visuals、portraitEvent、consumeRule、stacksPerEnergy、initialFreeStacks、initialVisuals、conditions、chance、guaranteedWhen、order、flavorsは任意です。

- modifiers：kind・amount・target必須。epDamageTakenMultiplier、hpDamageTakenMultiplier、epMaxMultiplierの倍率。所有者を指すにはstatusOwner。主にpassive／damageCalculationで参照します。
- visuals：StatusVisualKeyの演出キー。新しい文字列を追加するだけでは演出は作られません。
- portraitEvent：プレイヤーtrigger開始から消費・繰り返し演出完了までの立ち絵要因。
- consumeRule：none消費なし、oneは1、allWhileEnergyはエナジーがある間反復。省略は消費なし。stacksPerEnergyはallWhileEnergyの1回消費数、正の整数、省略1。残数が満たなくても全残数を消費して1回実行。
- initialFreeStacks：allWhileEnergyの反復前に、1回だけ無料で消費する数。非負整数、省略0。エナジーが0でも実行し、残数まで消費します。effectsは実行せず、statusConsumptionBonusも加算しません。
- initialVisuals：無料消費が実際に行われた場合だけ再生するStatusVisualKey配列。省略時なし。playerTrembleはHP被弾と同じ横振動のみで、点滅・HPdamage立ち絵への変更・ダメージはありません。breathAndEnergyPulseは従来の上下動とエナジー欄の演出です。
- `guaranteedWhen` は `chance` を指定した状態トリガー用の条件配列です。1件以上あり全条件が成立した場合、その回は抽選を省いて成功とし、同じトリガーの効果すべてに適用します。各効果の自分のターン限定などの条件は個別に判定します。
- Tipsは補正、使用制限・行動変更、発動効果、独立したターン開始時のカード補充、次の状態への変化の順で表示します。追加カードが同じ状態の使用時トリガーを呼ぶ場合は、カード補充の直後に使用時効果を表示します。同じ分類内では定義順を使います。
- 効果・条件が同一の異なるタイミングはまとめて表示します。タイミングの意訳はトリガーの `tipTiming`、結果の意訳は効果またはトリガーの `tipAction` に日英で指定できます。効果単位の `tipAction: false` は説明から省きます。例えば、上位状態への切り替え時に下位状態を片付ける処理が該当します。
- conditions：全て成立時のみ。chance：0～1、省略は追加確率なし。order：小さい順の処理順（省略時100）。

絶頂時の効果は、その時点で付与されている状態から決まります。快楽焦燥から快楽渇望に昇格し、同じカードで続けて絶頂した場合も、快楽渇望の解除条件を使います。

Aftershocksの無料消費数は該当turnStart triggerのinitialFreeStacks、その後の1エナジー当たりの消費数はstacksPerEnergyです。説明には {aftershocksInitialFreeStacks} と {aftershocksStacksPerEnergy} を使えば設定変更に追従します。無料消費だけで全スタックがなくなった場合もinitialVisualsを最後まで再生します。立ち絵のAftershockBreathと消費前のAftershocks条件は、無料消費開始から通常消費演出の終了まで維持します。

この節の回復・ドロー制限、受ける快感値の固定、HP回復による解除、ドレイン進行、ターン累計・伝播はプレイヤー向けの処理です。allowedOwnersへenemyを追加しても同じ制限処理が自動適用されるわけではありません。

## 部位ごとの成長

PART_SENSITIVITY_LEVELSの各レベルにrequiredOrgasmCount、requiredEpDamage、conditionMode、epDamageMultiplierを全て指定します。conditionModeはor（どちらか）／and（両方）。閾値は非負、倍率は正。現在値の一覧を文書へ複製せず、この表を直接編集します。

部位ごとの累計絶頂回数と累計快感値はランで保持します。正の快感値が最終値1未満で無効でも、成長累計には切上げで最低1加算されます。初期値はPLAYER_DEFINITION.initialEpProgressから設定します。

## レリックと報酬

状態とレリックの効果説明は `triggers` の発動条件・効果と専用項目から日英で生成します。追加の説明は任意の `description`、任意の `tipFlavor` に導入文、任意の `tipValue` に現在値の表示を書きます。いずれも日英のテキストです。戦闘・報酬・関連Tipsでは「名称 → 導入文 → 効果説明 → 現在値」の順に表示し、省略した欄の余白も詰めます。契約の淫紋は `tipValue` で `{relicEpDamageMultiplier}` を参照します。

[relics.ts](../../src/data/relics.ts) のRELIC_DEFINITIONSでdefineRelicを使います。登録キーが一意なレリックIDになり、defineRelic内へidを重ねて書く必要はありません。name・rarity・triggersが必須です。自動生成で表せる項目だけの場合、descriptionは省略できます。counter・flavors・epDamageTakenMultiplierPerOrgasm・idleOrgasmsRuleは任意。counterはアイコンに出す数値で、省略時は表示しません。自動的に回数を数える機能ではありません。triggerはtiming・effects必須、conditions・chance・flavors任意です。敵文脈が必要な効果は、対応するイベントで使います。

アイコン用の`iconText`（文字列または日英テキスト）・`iconColor`（0xRRGGBB）・`iconImage`（画像を共有するレリックid）は任意です。画像は`assets/image/icon/Relic/id.png`を自動検出し、画像未配置・読込失敗時は代替文字と背景色を使用します。省略値や参照方法は[レリックアイコン](assets.md#レリックアイコン)を参照してください。

フェロモンと蠱惑の肉体は、全敵を対象にした誘惑の効果に `targetConditions: [condition('enemyTrait', 'has', { target: 'selectedEnemy', enemyTrait: 'male' })]` を指定します。Tipsの「男性型の敵」もこの条件から生成します。男性型以外は抽選せず、男性型で誘惑が効かない敵には付与を試みたときにMissを表示します。

発動時の拡大・発光は、条件・確率判定を通過し、実際に効果が適用されたときに始まります。`trigger.chance`だけでなく、対応する効果の`chance`・`targetConditions`・`onlyDuringPlayerTurn`も判定した結果を使い、演出のための再抽選はしません。状態付与が無効、回復量が0など、効果が成立しなかった場合は発光しません。同一フックの同一レリックは複数の対象や効果が成功しても一度だけ演出します。演出終了を待たず、効果は定義順に処理します。

通常フック以外も、`orgasmPhase: 'damage'`は実際のダメージ表示時（省略分は合算時）、`statusConsumptionBonus`は基本消費数を超えて消費したとき、`epDamageTakenMultiplierPerOrgasm`は絶頂回数の加算時に演出します。`Passive`の敵への快感値加算は実際のカード攻撃時、`idleOrgasmsRule`は状態の付与成功時に演出します。説明文・行動予告・ダメージプレビューの計算では演出しません。

- statusConsumptionBonus：状態IDをキー、非負整数を値とする任意レコード。allWhileEnergyで1エナジー当たりに消費する数へ加算します。複数レリックは加算合計。端数は残り全てを消費し1回実行します。
- trigger.orgasmInterval：playerOrgasm専用の任意の正整数。ラン累計絶頂回数が指定の倍数に達するたびに発動します。未指定なら毎回発動します。連続演出中も状態異常とレリックの条件・抽選・効果は各回の状態で解決します。ダメージと快感値の表示は対象・属性ごとに合算します。連続演出中のプレイヤーへの絶頂時ダメージは先頭10回分を適用します。
- trigger.orgasmPhase：playerOrgasm専用でdamageを指定すると、敵対象epDamageをプレイヤーの絶頂時ダメージエフェクトと同時に実行します。対象・倍率・端数を各絶頂時に確定し、省略分は最終ダメージを合計。対象制限にはeffect.targetConditionsを使います。プレイヤーにダメージが発生しない場合も発動します。未指定なら通常フック。

- epDamageTakenMultiplierPerOrgasm：正の数値、省略1。受ける快感値へ「設定倍率 ** プレイヤーのラン累計絶頂回数」を乗算します。部位別の初期絶頂回数とは独立し、戦闘を越えて保持、newGameでリセットします。カード自傷にも適用され、既存の丸め規則・receivedEpDamageによる固定値処理は維持します。
説明文には {relicEpDamageMultiplier} を記述でき、当該レリックの現在倍率に置換します（戦闘・報酬画面共通、小数点以下3桁まで、不要な末尾0は省略）。実ダメージの計算精度は変更しません。倍率用のラン累計絶頂回数は部位別絶頂合計とは別で、複数部位の同時絶頂でも1回加算します。デバッグの「能力値操作」→「累計絶頂回数（感度倍率用）」で直接編集でき、部位別の成長記録は変更しません。

- idleOrgasmsRule：turns・stacks と status または statusGroup を指定（回数・量は正の整数）。現在の戦闘で直前の指定数の完了ターン全てに絶頂がなければ、ターン開始時に未付与の状態を付与します。statusGroup の場合は現在の段階に stacks を足します。履歴不足では発動せず、履歴は次の戦闘に持ち越しません。付与は状態のturnStartフックより前なので、新しい状態もそのターンから発動します。

発情状態の継続・解除はSTATUS_DESCRIPTIONS.TurnedOnで編集します。remainによる戦闘間引継ぎ、consumeEachTurnによる自然消費、singleStackによる再付与防止を組み合わせ、turnStartで状態付与、playerOrgasmで自身をremoveStatusする構成です。契約の淫紋の効果量・判定はRELIC_DEFINITIONS.contractSigil、初期所持順はPLAYER_DEFINITION.relics、チュートリアル中の除外はEVENT_BATTLES.prologue.excludedRelicIdsで設定します。

[rarities.ts](../../src/data/rarities.ts) のREWARD_RARITY_DROP_RATESはRarityに対する**抽選重み**です。0～1の発動確率とは異なり、重みの合計を基に抽選します。報酬枚数、除外レアリティ、重複排除の規則はRewardScene側にあり、この表だけでは変更できません。

## デバッグで状態を設定する

デバッグモードでは戦闘中に **Ctrl＋Z** で巻き戻せます。カード使用中・使用後、絶頂演出中、敵ターン中、次のターンの開始処理中は、直近で操作可能になったターンの開始時に戻ります。敵ターン中はカードを使わずにターンを終えていても戻れます。カード未使用で操作を待っているときは1ターン前の開始時に戻ります。

巻き戻すと直前のボイスと効果音が止まり、BGMが少し小さくこもります。発動音と時計の音に合わせて長針が12時から反時計回りに画面を切り替え、短針が11時まで戻ります。針が消えると操作が再開し、戻った時点の状態に応じてベースボイスが流れ始めます。戻れる履歴がない場合は何も起こりません。履歴は戦闘中だけ保持し、オートセーブはそのまま残ります。

ターン途中のセーブをロードした場合、そのターンの戻り先はセーブ時点です。ロード後にカードを使ったときも、次のターン開始直後も、Ctrl＋Zでセーブ時点に戻れます。セーブ時点より前には戻れません。

デバッグモード中は戦闘の設定メニュー右側から操作します。設定結果は実行中のゲーム状態に反映され、`src/data`の初期設定ファイルは書き換えません。

- 「能力値操作」の末尾で **我慢値の解放回数** と **自慰でのイキ我慢発動回数** を確認・変更できます。後者には寸止め自慰も含みます。変更するのはそのランの回数だけです。現在の中毒Lvや蓄積値は維持され、次に該当する行動が発生したときに中毒の付与・昇格を判定します。例えば未付与で解放回数を4にすると、次の解放でLv1になります。
- **我慢値**は「能力値操作」の「快感値下限」の下にあります。右の「STOP」で蓄積分をリセットし、我慢値0の「待機中」にします。正の数値を直接設定すると、我慢を1回消費済みの「蓄積中」になり、次の絶頂で解放されます。既存の蓄積分を調整するときは部位と倍率を維持し、複数の記録があれば合計に合わせて比例配分します。新たに数値を入れた場合は直近の刺激部位（初期値M）と現在の倍率を使います。数値を0に戻すと「未付与」になります。現在EPは別に変更できます。
- **能力値操作**：数値欄をクリックして選択します。Ctrl（MacではCommand）で個別に追加・解除、Shiftで最後に通常選択した欄からの連続範囲を選択、Ctrl+Shiftで範囲を追加します。選択中の行の増減ボタンは選択した全項目に作用します。Ctrl+Cで最後に選択した値をコピーし、Ctrl+Vで選択項目へ一括入力できます。
- **状態異常操作**：Player・敵の対象タブはスクロールしても上部に残ります。開発レベルを変更すると、その部位の累計絶頂回数と累計快感値を`PART_SENSITIVITY_LEVELS`の選択レベルの閾値へ合わせます。レベルを下げた場合も両方の累計値を下げ、Lv0では両方を0にします。契約の淫紋用の独立した累計絶頂回数は変更しません。
- **つよつよ**：現在HP・最大HPと現在エナジー・最大エナジーを一括設定します。
- **欲情Lv刻印**　「状態異常操作」のプレイヤー欄で、開発レベル右側のチェックボタンから鬼イカせマシンの敗北刻印を切り替えます。オンで欲情Lvが1段階上がり、下限は1、上限は4になります。オフで刻印分を取り除きます。既にLv.4でオンにした直後にオフにするとLv.4を維持します。刻印中は欲情アイコンの右上に＋、Tipsに刻印の説明が付きます。
- **感度の敗北刻印**　各部位の通常Lv.5の右にある「刻印」で切り替えます。黄色の塗りつぶしがオンです。刻印だけの切り替えでは累計快感値と絶頂回数は変わりません。左の表示と付与演出は刻印込みの実効Lvです。刻印中は感度アイコン右上に濃い赤の＋が付きます。Tips末尾では刻印の見出しだけが濃い赤になり、通常色のフレーバー文から半行空けて「・感度Lv +1」が表示されます。赤い見出しにカーソルを合わせると、下級兵の敗北イベントで最後に使う背景を小さく表示します。画像は一覧用WebPを使い、`assets/image/overlay/Memories.png` を下級兵の基準寸法（1584×944）に対する縦横の比率で拡縮し、中央を合わせます。Lv.6での部位の呼び方はLv.5と同じです。
- **感度最大**：全部位の開発レベルと前提の累計値、快楽渇望、契約の淫紋用の累計絶頂回数を一括設定します。下位のムラムラ系状態は取り除き、繰り返し押しても重複しません。
- **フルレリック**：`RELIC_DEFINITIONS`に登録されている全レリックを所持します。追加済みのものを重複させず、ランの所持情報と戦闘中の効果・表示も更新します。今後追加した定義も自動で対象になります。

一括設定の数値・状態IDは、デバッグ専用の[debugMode.ts](../../src/debug/debugMode.ts)の`DEBUG_PRESETS`で変更できます。開発レベルの前提値は通常の成長設定から取得するため、デバッグ側に閾値を複製する必要はありません。

### レリックのイベント連動設定

`defineRelic`の`comboRules`は任意です。中の各項目も任意で、複数を併用できます。レリックのIDによる分岐ではなく、それぞれのイベント時に処理します。既存の`triggers`配列は引き続き必須（comboRulesだけなら空配列）。

| 項目 | 内容・必須要素 |
| --- | --- |
| copyCategory | CardCategoryから1つ。該当カード使用後、0コストの一時コピーを追加。手札満杯なら追加なし。同じレリックで作ったコピーは再コピー不可 |
| selfOnlyEpDamage | 自分のターンにカードで自身のEPだけが実際に増加した時、敵全体へ与えるEP基本量。各カード解決後1回。両者のレリック由来ダメージとその共有分を判定から除外。敵の反応行動だけで受けたEPは自傷として数えない。共有や反撃等カード由来で敵にも入れば対象外 |
| discardAttack | every（正の整数枚数）とdamage（EP基本量）が必須。使用せずに捨て札へ送った枚数ごとに生存・EP所持敵からランダムに1体選択。手札破棄、閲覧時の山札→捨て札、手札が満杯で直接捨て札に入ったドロー・生成カードを含む。使用後の捨て札、除外、一時消滅は含まない。余りは戦闘中保持 |
| promotionEnergy | group（STATUS_DESCRIPTIONSで定義されたexclusiveGroup）とamount（回復エナジー）が必須。プレイヤーの段階が上がった時に1回発動。初回付与は段階0からの上昇として扱う。同段階の再適用では発動しない |
| overhealBlockRatio | HPドレイン余剰回復量に掛ける割合（0～1）。各回切り上げてブロック付与。通常の回復では発動しない |
| generatedExhaustDamage | カード効果で除外した生成カード1枚につき、ランダムな生存・EP所持敵へのEP基本量。カード変換、使用消滅、ターン末の一時消滅、接続解除による自動清掃は対象外 |
| retainAtTurnEnd | ターン終了時に任意で保留できる非一時カードの最大枚数。各所持レリックの値を合計。失神による手札破棄では開かず、次ターンのドロー枚数も減らさない |

`selfOnlyEpDamage`・`discardAttack`・`promotionEnergy`・`overhealBlockRatio`・`generatedExhaustDamage`は、実行キュー内の効果が初めて適用された時に、レリック定義の`flavors[FLAVOR_EVENTS.Relic.Trigger]`を呼びます。通常は各効果につき1回で、全体対象でも敵の数だけ繰り返しません。ランダム対象では実際に選んだ敵を`selectedEnemy`に渡し、全体対象では渡しません。`generatedExhaustDamage`だけは、一度の除外処理で複数枚を除外しても、レリックごとに表示を1回へまとめます。快感値付与と対象抽選は従来どおり1枚ごとで、フレーバーの`selectedEnemy`は最初に効果が適用された敵です。別の除外処理では再び表示します。対象不在・未適用の場合は呼びません。`copyCategory`・`retainAtTurnEnd`はこのキューを経由せず、この呼び出しの対象外です。

レリックアイコンは`assets/image/icon/Relic/ID.png`で自動読込します。新規コンボ用アイコンの編集元は`tools/icon-design/combo_relics.py`です。

### Tipsの効果量と関連用語

状態とレリックの本文では、任意の位置に `{value:hpDrainProgress.count}` のように同じ定義内の数値を指定できます。`{value:effect.epDamage.amount}` は最初の該当効果の量、`{value:modifier.epDamageTakenMultiplier.amount}` は受ける快感値の倍率を参照します。同種の効果が複数ある場合は `{value:triggers.3.effects.1.chance|percent}%` のように、0始まりの位置を指定できます。`|percent` は割合を100倍し、`|increasePercent` は倍率の増加分を百分率にします。単位は本文に書きます。`{value:trigger.playerOrgasm.effect.removeStatus.chance|percent}` は絶頂時の状態解除率、`{value:effect.energyGain.amount|absolute}` はエナジー変化量の絶対値、`{value:comboRules.copyCategory|category}` はカードに表示するカテゴリ名です。チュートリアルなど別の定義からは `{status:Starvation.receivedEpDamage}` や `{relic:succubusBlood.effect.hpDrain.amount|percent}` で同じ値を参照できます。

通常Tipsの本文中に状態・レリック・システム用語の表示名を書くと、その語から関連Tipsを開けます。表示中の言語の名称を使います。欲情系の見出しには段階と状態名を併記し、部位感度には部位名とレベルを表示します。
