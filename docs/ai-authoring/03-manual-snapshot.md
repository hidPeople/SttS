# 設定マニュアル保存版

文章生成に関わる設定を落とさないため、関連する現行マニュアル8章を全文保存しています。生成の手順はフレーバー用 `04-flavor-guide.md` と会話用 `05-conversation-guide.md` に分離しています。この保存版は詳細を確認するときの資料です。相対リンクだけをこの保存先に合わせて付け替えています。リンク先はリポジトリ内なので、添付ファイルだけのAIは開けません。入力型・IDは `02-current-reference.md` に収録しています。元マニュアルと実装で差がある箇所は専用ガイドの注意を優先してください。UI調整・戦闘バランスなどは通常の台詞生成で変更しません。

---

元ファイル: `docs/manual/effects.md`

# 効果・条件・フレーバー

[目次](../manual/README.md) / [全項目・選択肢](../manual/reference-types.md)

## 共通効果 effect

[effectBuilders.ts](../../src/data/effectBuilders.ts) の effect(kind, target, amount, options?) を使います。前3引数は必須。optionsは省略可能ですが効果に応じて必須の内部項目があります。直にEffectDefinitionを書く場合のtimesは必須、effect()なら省略時1です。

対象は player（プレイヤー）、self（実行主体）、selectedEnemy（解決対象敵）、triggerEnemy（フックを発火させた敵）、allEnemies（生存敵全員）。フックに存在しない対象を指定しても敵は生成されません。プレイヤー専用効果にはplayerを指定します。

| kind | amountと必須オプション | 動作・制限 |
| --- | --- | --- |
| hpDamage | 非負の基本量 | ダメージ。ブロックと補正を適用 |
| epDamage | 非負の基本量。部位指定はepDamageParts等 | プレイヤー・敵ともに、1ヒットごとに全倍率を掛けた最後に小数点以下を切り捨てる。1未満なら0。受ける快感値が固定される場合や感覚共有による転送では確定値を使う |
| hpHeal | 非負の基本量 | HPを最大値まで回復 |
| epHeal | 非負の基本量 | 快感値を減らす。プレイヤーが下限を割ると下限も下げる |
| epReserveHeal | 非負の基本量、player | 快感値下限を減らす。状態異常の `PlayerOrgasm` では、HPが0になった回も残りの快感値による各回も、発動条件を満たす下限減少を適用する |
| block | 非負の基本量 | ブロックを加算 |
| hpDrain | 非負の基本量、敵対象 | 敵HPを吸収してプレイヤーを回復 |
| energyGain | 符号付き整数、player | 正なら回復、負なら消費。通常最大値を超えて蓄積可 |
| drawCards | 非負の整数、player | 山札から引く |
| inspectDeck | 閲覧枚数1～10、player、takeCount必須 | 上から閲覧しtakeCount枚を手札、残りを任意枚数捨て札へ。候補不足なら存在枚数まで。確定ボタンで反映。選ばないカードの順番は維持 |
| exhaustHandDraw | 0、player | 手札から任意枚数を戦闘中除外し、同枚数を通常ドロー。選択0も可 |
| removeGeneratedCards | 0、player | 手札・山札・捨て札から戦闘中生成されたカード個体を除外。一時カード指定やレアリティとは独立 |
| transformGeneratedCards | 0、player、cardId必須 | 手札の生成カードを指定IDへ変換。同IDは除外。生成情報を維持し、元の敵との紐付け・個体成長は破棄 |
| chooseEffect | 0、player、choicesとtextId必須 | player対象のdrawCards・block・energyGainを2～3件から選択。任意のgrowthUses回まで未選択効果に基本amountを加算。カード個体の成長にはカード使用文脈が必要 |
| clearConnections | 0、敵対象、connectionParts必須 | M/V/Aの指定部位の挿入・侵入を全解除。解除状態に紐付く引き抜く・排出も全ゾーンから除外 |
| addCardToHand | 非負の整数、player、cardId必須 | 指定カードを追加。特殊派生はcardAddVariant |
| status | 正の整数、status と statusGroup のどちらか一方 | status は指定状態を付与（stacks 優先）。statusGroup は現在の段階に amount を加算（stacks は指定不可）。どちらも付与先の制約に従う |
| removeStatus | 0、statusまたはstatusGroup | 指定状態／排他グループを解除。状態trigger文脈では元状態を使う省略形も可 |
| discardHand | 0、player | 手札全体を捨てる |
| setEp / setEpReserve | 非負、player | 現在EP／下限を固定値へ。切上げ後に有効最大EPまで制限。`setEp` で0にすると我慢の蓄積も消える。未発動の我慢は維持する |
| setEpRatio / setEpReserveRatio | 0～1、player | ratioBaseの値×amountを切捨てて設定。省略基準はplayerMaxEp |
| retainBlock | 0、player | ターンをまたぐブロック保持 |

EP直接設定は絶頂を発生させません。現在EPを下限より下へ変更すると下限も下がり、下限を現在EPより上へ変更すると現在EPも上がります。ratioBaseは playerMaxEp / playerCurrentEp / playerEpReserve（いずれも実行直前の値）。繰り返しなら毎回基準値を取得します。

### 欲情Lvを上げる場合と指定する場合

- `effect('status', 'player', 2, { statusGroup: 'arousal' })` は現在の欲情Lvに2を足し、上限で止まります。Lv1ならLv3へ直接変化し、途中のLv2の付与処理は走りません。
- `effect('status', 'player', 1, { status: 'Horny' })` は現在の段階にかかわらずLv1を指定します。Lv3からもLv1に戻り、その場合に上昇時の効果は発動しません。
- どちらも付与先の条件に従います。失神中は欲情Lv1以上になりません。

### 効果の追加項目

上記の選択・生成カード操作・接続解除の6効果は、`times`を省略または1にします。chance・perStack・percentOf・randomAmountは使いません。`takeCount`は1～閲覧枚数の整数、`growthUses`は0以上の整数（省略0）、`connectionParts`はM/V/Aから1件以上を指定します。

| options内の項目（全て型上任意） | 意味・省略時・参照先 |
| --- | --- |
| targetConditions | 対象ごとのConditionDefinition配列（AND）。省略時制限なし。selectedEnemyは解決対象の敵 |
| textId | カード内一意の説明用ID。[カード説明](../manual/cards.md)で参照 |
| times | 繰り返し回数、1以上の整数。省略1。ただしstatus／ドロー／手札追加では使用しない |
| percentOf | EffectPercentOfで選んだ基準値にamountを掛ける。epDamageは端数を倍率計算まで保持し、他の効果はここで切り上げる |
| ratioBase | EP割合直接設定専用。上記の3種。他の効果には使わない |
| status / statusGroup / stacks | statuses.tsの状態ID／exclusiveGroup名／正の付与数 |
| attackAttribute | types.tsのAttackAttribute。攻撃素材はsprites.tsのDAMAGE_SPRITE_EFFECTS |
| damageEffectPart | 任意。プレイヤーに対する hpDamage の攻撃スプライトとダメージ数値を M/B/C/V/A の指定部位に置く。省略時は従来の中央。立ち絵の epPoints を使い、未設定なら DEFAULT_PORTRAIT_EP_POINTS。B は B1/B2 の中点（片方だけならその点）。epPresentation.ts の PORTRAIT_OVERLAY_STYLE.partScale を画像サイズ・散らばり・移動距離に乗算。数値の文字サイズ、計算、快感値の刺激部位、予告・Tips には影響しない |
| epDamageParts | EP_DAMAGE_PARTSの配列。プレイヤーの快感値の数値は効果ごとに解決した刺激部位から表示。複数部位なら中心に合計を1回、Bへのタッチでは触れた側。指定なしなら表示は従来の中央、計算の既定はM。蓄積の解放時は保存した部位を使う。Mでも数値の文字サイズは共通 |
| epDamagePartRules | 各要素にconditionsとpartsが必須。最初に一致した部位を採用、なければ通常指定 |
| epDamagePartMode | static（指定部位）、actorIntruded（主体の侵入部位）、lastPlayerEpDamageParts（直前に快感を受けた部位） |
| cardId | CARD_DEFINITIONSのキー。addCardToHandで必須 |
| cardAddVariant | defaultまたは原因状態別の除去カード生成。*ForStatusOwnerは原因状態・所有者文脈が必要 |
| perStack | 状態triggerのstatusStacksを効果量に掛ける。省略false |
| onlyDuringPlayerTurn | trueならプレイヤーターンのみ。省略false |
| chance | 発動確率0～1。省略は常時 |
| chancePerStack | 状態スタック毎に抽選し1回以上成功する確率を使う。chance必須。効果実行は1回 |
| chanceBonusStatus / chanceBonusTarget / chanceBonusPerStack | 補正状態ID、読む対象（省略player）、1スタックごとの確率加算。最終確率は0～1 |
| randomAmount | min/max両方必須。切上げた両端を含む整数抽選、max>=min。通常非負、energyGainは負可 |
| flavors | この効果のFlavorEvent候補 |

percentOfの基準は playerMaxHp / playerMaxEp（補正後）/ playerBaseMaxEp（補正前）/ selfCurrentHp / selfMaxEp / targetMaxEp。self*とtargetMaxEpは実行器の効果対象を参照するため、敵自身や対象敵に対する効果として指定してください。

randomAmountは基本量・percentOfに優先します。直接割合設定2種にpercentOf・randomAmount・perStackは使いません。drawCards・addCardToHandは共通の追加経路を通り、times・chance・perStack・効果固有flavorsに対応していません（onlyDuringPlayerTurn、randomAmountは使用可）。型に欄があっても全kindで使えるわけではありません。

## 条件 condition

condition(kind, operator, options?) のkindとoperatorは必須。複数条件を配列に並べると**AND**です。status/relic/traitの複数候補は**OR**です。

~~~ts
// AまたはBがある
condition('status', 'has', { target: 'player', statuses: ['InHeat', 'Frustrated'] })
// AかつBが必要なら、statusを1個ずつ指定したconditionを2行並べる。
~~~

| kind | 必要な追加指定・比較対象 |
| --- | --- |
| status | statusまたはstatuses。hasはいずれか所持、notHasは全て非所持。数量比較はvalue |
| hasEp | targetの最大EPが正か。eq/notEqとvalue:boolean |
| relic | relicIdまたはrelicIds。RELIC_DEFINITIONSのキー。プレイヤーの所持品 |
| enemyTrait | enemyTraitまたはenemyTraits。EnemyTraitから選択 |
| bodyPartStatus | parts必須。bodyPartStatusKindsはinsert/intruded、省略は両方。target省略は生存敵全体 |
| enemyHasBindingAction | 対象敵が拘束付与を含む行動を持つか。現在その行動が使えるかの判定ではない |
| enemyHasEIntents | 対象敵にintents_Eがあるか |
| enemyOrgasmAftershocks | 敵の絶頂余韻中か。誘惑で行動を上書きした後も次の敵行動まで認識 |
| hp / ep / block | 対象の現在値とvalueを比較 |
| hpPercent / epPercent | 対象の現在値÷最大値×100とvalueを比較 |
| cardsPlayedThisTurn | 今ターンの使用枚数とvalue |
| intentUsageCount | その行動の使用回数とvalue |
| playerOrgasmsThisBattle | この戦闘中のプレイヤー絶頂回数とvalue |
| aliveEnemyCount | 生存敵数とvalue |
| isPlayerTurn / purgeCausedOrgasm / purgeWillCauseOrgasm | 真偽判定。後2つは除去カードの文脈が必要 |
| flavorValue | valueKeyとvalue必須。発火時に渡された数値／真偽値を比較 |

operatorはeq（等しい）、notEq、gt（超）、gte（以上）、lt（未満）、lte（以下）、has、notHasです。値比較にはvalue、所持判定には対象IDを指定します。真偽条件はeq/notEqとvalue: true/falseで記述します。statusesの数値比較は候補状態の合計スタック数、relicIdsやenemyTraitsは該当個数との比較です。

targetはplayer / actor / self / selectedEnemy / triggerEnemy / statusOwner。statusは通常actor、敵専用条件は通常selectedEnemyを基準にします。曖昧さを避けたい場合は明示してください。状態の有無はstatus／statusesで判定します。未提供のflavorValueは条件不成立です。

## フックと文章イベントを区別する

EffectTimingは効果を実行するタイミング、FLAVOR_EVENTSは文章を表示するタイミングです。例えばCard.Resolvedは文章用で、同名の効果triggerを追加できるわけではありません。

| EffectTiming | 現在の主な実行／参照経路 |
| --- | --- |
| passive | 常時計算。レリックの敵への快感値付与補正、状態modifier等。任意効果の自動反復ではない |
| battleStart | レリックの戦闘開始処理 |
| turnStart | プレイヤーターン開始。状態triggerの後にレリック |
| playerActionStart | 通常ドロー・開始処理後、操作開始前の状態trigger |
| enemyOrgasm | 敵絶頂時のレリックtrigger |
| playerOrgasm | プレイヤー絶頂のレリック／状態処理。下限回復は専用集計を経る |
| playerOrgasmRecovered | EPが下限に戻った後の状態trigger |
| damageCalculation | 状態modifierの計算時参照 |
| statusApplied | 状態付与直後の状態trigger |
| enemyDamaged / cardDrawn / blockGained | 敵被ダメージ／ドロー／ブロック取得後のレリックtrigger |
| purgePlayed | 除去カード使用に紐づく状態trigger |

型が共通でも全timingを全所有者へ配信しているわけではありません。新しい組合せは実行箇所の追加が必要です。

## フレーバーを設定する

共通文は [flavorCatalog.ts](../../src/data/flavorCatalog.ts) のGLOBAL_FLAVORS、個別文はカード・敵行動・状態・レリック・trigger・effectのflavorsへ設定します。キーは [types.ts](../../src/models/types.ts) のFLAVOR_EVENTS。全イベント名は [定数リファレンス](../manual/reference-config.md) を参照してください。

~~~ts
flavors: {
  [FLAVOR_EVENTS.Card.Play]: [
    { conditions: [condition('status', 'has', { target: 'player', status: 'Starvation' })],
      lines: [{ kind: 'quote', text: l('...', '…') }] },
    { kind: 'quote', text: l('...', '…') },
  ],
},
~~~

単純候補はkind・text必須。条件候補はlines必須、conditions省略は無条件。kindはsystem / status / important / narration / quote。条件候補にsuppressKindsを付けると、指定した種類の後続候補を抑止できます。

**種類ごとに最初の成立候補**を採用し、その候補内の同じkindのlinesからランダムに1行選びます。quoteとnarrationは別々に選ばれます。狭い条件を先、無条件を最後に置いてください。先に選ばれた種類は後の候補では上書きしません。

レリックの`comboRules`から実行キューへ積まれる効果も、初回適用時に定義側の`Relic.Trigger`を呼びます。全体対象では1回、ランダム対象では選ばれた敵を`selectedEnemy`に渡します。対象となるルールと表示単位は[レリックのコンボ設定](../manual/combatants.md)を参照してください。

`generatedExhaustDamage`は複数枚を一括除外してもフレーバーを除外処理ごとに1回へまとめます。最初に効果が適用された敵が`selectedEnemy`となり、各枚数分の快感値付与・抽選はそのまま実行します。

### 大まかなプレイヤー状態

[playerStates.ts](../../src/data/playerStates.ts) の `PLAYER_STATE_CONDITIONS` は、複数の条件を名前付きのプレイヤー状態へまとめます。カードの使用条件とフレーバーの条件で共通して参照できます。`anyOf` の外側はOR、各グループ内はANDです。新しい状態は同じオブジェクトへキーを追加すれば `condition('playerState', 'has', { playerState: '状態キー' })` の候補にも反映されます。

ボイスや台詞でも同じ値を参照できます。立ち絵で使う共通状態だけを `PORTRAIT_FACTORS.priority` の `states` に登録します。成立した条件群は1、`sumStacks` は指定した状態のスタック合計、`rankGroup` は排他グループ内の最高Lvを返し、これらの最大値が共通状態の段階です。共通状態を別の共通状態の条件に含める場合は循環させないでください。

| 条件キー | 成立条件と段階 |
| --- | --- |
| Invasion（侵襲） | 生存中の敵が挿入・侵入中、またはプレイヤーが寄生中なら1。寄生の内訳は Infestation の一覧で管理する |
| Battered（満身創痍） | 飢餓、極限疲労、残りHPが最大の10%以下のいずれかで1 |
| Desire（欲求） | 欲情Lv、発情の1、媚薬の1の最大値。どの条件もなければ0 |

例えば `condition('playerState', 'gte', { playerState: 'Desire', value: 3 })` は欲求3以上で成立します。

| 状態 | 成立条件（いずれか） |
| --- | --- |
| Breathless | 連続絶頂系状態あり / Aftershocks 10以上 |
| Aroused | EP 75%以上 / ムラムラ系状態あり / Aftershocks 1～9 |
| Gagged | 生存中の敵がMへ挿入・侵入中、または自身のMに快感値を与えるカードの効果処理中 |

`has` は状態成立、`notHas` は不成立を判定します。個別フレーバー側で具体的な状態配列を重複させず、この条件を参照してください。

### カードの予測値と確定値

| 文章イベント | 使用できる条件用値 |
| --- | --- |
| Card.Play | enemyWillOrgasm、playerWillOrgasm、playerSelfEpDamage、playerOrgasmsThisTurn（0以上の整数） |
| Card.Resolved | playerCummed（プレイヤーが実際に絶頂したか）、enemyCummed（いずれかの敵が実際に絶頂したか）。いずれも真偽値 |
| Battle.EnemyOrgasm（カード側flavors） | 実際に敵絶頂を起こしたカードの文章。対象はその敵。Card.Play時のplayerWillOrgasm等の予測値を引き継ぐ |

Card.Playの予測は現在の補正・確定する最小ダメージに基づき、確率効果や将来の連鎖を先に実行しません。Card.Resolvedはカード効果・反応・絶頂・除去処理等が終わった後です。そのカードの処理中に増えたプレイヤー／敵全体の戦闘絶頂回数で判定します。enemyCummedは選択中の敵以外や派生効果による絶頂も含み、過去のカードでの絶頂は含みません。実際の結果で分岐したい文章はこちらへ置きます。

`playerOrgasmsThisTurn`は直近の自分のターン開始でリセットされる回数をCard.Play直前に取得します。先行する敵反応で増えた分も含み、通常ドロー／絶頂による回収の経路は問いません。`flavorValue eq 0`で未絶頂、`gte 1`で絶頂済みを判定できます。カード由来の後続イベントにもPlay時点の値を引き継ぎ、カード効果中に増えた分で更新しません。他のイベントでは常時供給される値ではありません。

例：`condition('flavorValue', 'eq', { valueKey: 'enemyCummed', value: false })` は、そのカードの処理中にどの敵も絶頂しなかった時に成立します。playerCummedの条件と同じconditions配列へ並べればAND条件になります。

Battle.EnemyOrgasmでも `condition('flavorValue', 'eq', { valueKey: 'playerWillOrgasm', value: true })` で予測に応じた文章を先に配置できます。この値はカード使用前の予測のままであり、敵絶頂時点の残り効果・連鎖から再計算した未来の確定結果ではありません。quoteとnarrationの両方を分岐させる場合は、条件付き候補に両方のkindを置き、後ろの無条件候補を不成立時に使います。

### 置換文字列と部位名

英語の部位名は文中の名詞句として小文字開始で定義します。`localizeGameText`は置換位置が文頭（引用符の内側や改行後を含む）の場合だけ先頭を大文字化します。本文中の置換と、日本語の表記は変更しません。

| 表記 | 参照・使用範囲 |
| --- | --- |
| {player} / {enemy} / {source} / {status} | 戦闘文脈の表示名。敵は実際の対象／発火元を優先 |
| {intrusionPart} | 敵定義intrusionPartまたは生成カード由来の部位表現 |
| {A}、{partA}等 | BODY_PART_TOKENSの部位名。成長段階に応じて選択 |
| {defaultA}、{defaultVI}等 | BODY_PART_DEFAULT_NAMESの固定名。共通テキストで利用可 |
| {connectionParts} | 敵死亡時のInsert／Intruded部位を原因時点の記録からM/V/A順の既定名で列挙。死亡文以外では未提供 |
| {part} / {defaultPart} | イベントがpartを渡した時の動的部位名／固定部位名 |
| {relicEpDamageMultiplier} | レリック説明用。当該レリックの設定倍率とラン累計絶頂回数から算出する現在の倍率 |
| {aftershocksStacksPerEnergy} | Aftershocksの消費設定から取得。Tipsの固定数値を避ける |
| {amount}、{target}、{card}等 | そのイベントのflavorValuesに渡される値のみ |

任意のキーを書けば値が生成されるわけではありません。未対応キーは文字列に残ることがあります。イベント固有値の正本は [BattleScene.ts](../../src/scenes/BattleScene.ts) のflavorValuesの構築箇所です。条件に使えるのは数値／真偽値であり、任意の文字列比較ではありません。

[bodyParts.ts](../../src/data/bodyParts.ts) のBODY_PART_NAMESはpartとnames（段階0～5の全キー）が必須。BODY_PART_DEFAULT_NAMESはpartとnameが必須。別名の成長参照先はBODY_PART_STAT_PARTで対応付けます。別名追加時はBODY_PART_ALIASESと両方の名前定義・対応表を揃えます。動的なpartの固定名には {defaultPart} を使い、入れ子の {default{part}} は使いません。

### 繰り返し・反撃・資源変換

| kind | 対象 / amount | 条件付き必須 | 任意設定と動作 |
| --- | --- | --- | --- |
| repeatSequence | player / 最大巡回数（正の整数） | sequence（EffectDefinition配列、1件以上） | hpCostは1巡ごとの直接HP消費、省略0。statusCostはstatus（STATUS_DESCRIPTIONSのID）とamount（個数）の両方が必須。カードのconnectionで生存対象が見つかり、HPを払った後1以上残り、状態個数が足りる間だけ続行。sequenceは記載順で最後まで解決してから次巡を判定。繰り返しの入れ子は編集ツールで拒否 |
| blockToHpDamage | 敵 / 消費割合（0より大きく1以下） | なし | 自身の現在ブロック×割合を切り上げて一度消費。消費量を通常のダメージとして対象へ与える。敵のブロックは有効。attackAttributeで演出指定 |
| epHold | player / 1固定 | なし | 次の絶頂を1回だけ我慢する。待機回数は重複せず、蓄積分は維持する。使用前の制限はカードの `availability.epHoldNotArmed` で指定する |
| epReserveGain | player / 加算量 | なし | percentOfを付けると割合加算。快感値下限の上限まで増加し、現在EPがそれ未満なら同値へ上げる。快感値として扱わず絶頂を起こさない |

`unlessPlayerOrgasm`は任意の真偽値。trueにしたカードの効果は通常効果の後へ並び、使用開始からその時点までにプレイヤーが絶頂していなければ実行します。説明にも条件を追加します。敵行動や単独レリックに付ける設定ではありません。

`repeatSequence.flavors[FLAVOR_EVENTS.Effect.Trigger]`は各巡の**コスト支払い前**に評価されます。HP条件は消費前のHPです。下位sequenceの効果にも通常どおりflavorsを設定できます。最大回数・途中終了条件を台詞で決める必要はありません。

自動説明テンプレートには`hpCost`・`statusCost`・`costStatus`・`sequence`が追加されています。sequenceは下位効果の共通説明、costStatusは状態名です。


`repeatSequence`本体の`times/chance/percentOf/perStack/randomAmount/targetConditions`は使用しません。対応する通常の子効果に設定します。`blockToHpDamage`は固定の消費割合を使い、`times/chance/percentOf/perStack/randomAmount`を使用しません。

### 発声制約のイベント別設定

Gaggedの判定は各イベントの発火時点で行います。カード由来の条件 `activeCardSelfEpPart` は `parts` に対象部位を指定し、`has` / `notHas` で参照します。小数の自身への快感値付与が0に丸められる場合も対象です。カード由来の判定は Card.Play の後に有効になり、Card.Resolved の直前に終了します。実際の挿入・侵入は両イベントでも判定します。Card.PlayだけでなくCard.Resolved、敵絶頂、共通EP反応、状態・敵行動・効果内のquoteも別々に対応します。通常時の発声条件を残した複合条件を置き、無言だった場面に無条件の声を足しません。口が塞がったままの長台詞は短い不明瞭な声か明示した心の声へ切り替え、飢え・脱出・ダメージ強度・連続段階の違いを保ちます。失敗時のsuppressKindsを優先し、quoteだけの差し替えで対象部位に合うnarrationを消しません。接続解除前の引き抜く口上と、解除成功後の発声は区別します。

実行器による一括の文字列変換は行いません。各flavorsへGaggedと既存の条件を組み合わせたquote候補を置きます。平坦なlines配列へ条件付き候補を追加する場合は、元の全候補を一つの無条件linesへまとめ、候補数と抽選対象を保ちます。Faintedによるquote抑止は従来どおりです。


### 個々の文章の条件とEP反応の発生源

`BattleFlavorLine.conditions`は個々の文章の抽選条件です。任意のAND配列で、省略・空配列なら常に候補に残ります。グループのconditionsと行のconditionsをともに満たす行だけを抽選します。あるkindの全行が不成立なら、そのkindは後続グループへ進みます。ただしsuppressKindsによる明示的な抑止は維持します。条件なしの平坦な配列も従来どおり全候補から抽選します。候補の一部だけを発生源で除外したい場合、グループ全体を複製する必要はありません。

`Effect.EpDamage` のシステムログでは、実際に上昇した分と、今回我慢して新たに蓄積した分を順に表示します。`amount` は各行の量で、0の行は省きます。解放時には倍率を再計算した合計を別の行に表示します。`flavorValue` の `epHeld` は蓄積分、`epReleased` は解放分の行だけtrueです。

`Battle.PlayerEpDamageQuote`では、`epDamageFromCard`／`epDamageFromEnemy`／`epDamageFromRelic`／`epDamageFromStatus`／`epDamageFromSystem`（すべて真偽値）で直接の発生源を区別できます。敵のカード反応はEnemy、レリック効果はRelic、状態効果はStatus、感覚共有の派生やタッチはSystemです。起点を記録するdamageOriginや、引き継がれたcardだけでは判定しません。元のflavorValuesは引き継ぎません。

我慢中も `amount` と `epDamagePercentOfRange` は保留分を含む補正後の全量で判定します。上限に達していて表示上の増加が0でも、正の快感値を受ければ反応します。極限疲労・飢餓の既存の専用反応が優先されます。

- `epHoldArmed` は受ける直前の我慢待機中、`epHoldTriggered` は今回上限に達して我慢が発動する場合にtrueです。蓄積だけ残っている場合は両方falseです。
- `epHoldCardRoll_カードID` はそのカードから直接付与された我慢の待機中だけ、被快感ごとに一つ渡す0以上1未満の乱数です。`epHoldCardRoll_countPrimes` を `lt 0.3` で判定すると、上限未到達でも発動時でも30%で「素数を数えて…」専用の候補群を使います。全段階で同じ乱数を参照します。専用候補は我慢共通候補より前に置きます。

編集先はsrc/data/flavorCatalog.ts等の各flavors、入力型はBattleFlavorLineです。行の条件には通常のconditionを使えます。次の行は共通EP反応のlines内に置く例です。

```ts
{
  kind: 'quote',
  conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: true })],
  text: l('"What was that!?"', '「なに今の！？」'),
},
```


---

元ファイル: `docs/manual/events.md`

# イベント戦闘・会話・チュートリアルTips

[目次](../manual/README.md) / [全項目](../manual/reference-types.md) / [会話の見た目と操作設定](../manual/presentation.md)

## イベント戦闘

[eventBattles.ts](../../src/data/eventBattles.ts) のEVENT_BATTLESにIDをキーとして登録します。通常と同じ戦闘システムを使い、開始状態と会話等の進行だけを指定します。

| 項目 | 必須 | 内容・参照 |
| --- | --- | --- |
| initialHp / initialEp | 必須 | 開始時の現在値。通常最大値の変更ではない |
| deckIds | 必須 | CARD_DEFINITIONSのキー配列。重複は枚数 |
| excludedRelicIds | 任意 | 初期所持から除外するRELIC_DEFINITIONSキー配列。省略時は除外なし。newGame遷移ではPLAYER_DEFINITION.relicsに戻る |
| statuses | 必須 | {effect: StatusEffect, stacks: 正の整数}配列 |
| enemyIds | 必須 | ENEMY_DEFINITIONSのキー配列。1～3体を配置順に指定 |
| beforeDrawEvents | 必須 | ターン開始の通常ドロー前イベント。空配列可 |
| victory | 必須 | 勝利後の会話の行き先。`title` はタイトルへ戻り、`newGame` は通常の初期値で1戦目を始める |
| battleStartConversationId | 任意 | CONVERSATIONSキー。初期状態異常の付与通知・戦闘開始効果の後、初回ターン開始処理の前に会話を表示。省略時は会話なし |
| introConversationId / victoryConversationId | 任意 | CONVERSATIONSキー。戦闘前／勝利後の会話 |
| defeatConversations | 任意 | conditions任意、conversationId必須の候補。先頭一致。終了後はタイトルへ戻る |

beforeDrawEventsの各要素はturnが必須（1始まり）。conversationId、repeatWhileStatus、cardIdsは任意です。repeatWhileStatusなしなら指定ターンのみ、あればそのターン以降、状態がある間毎ターン1回。cardIdsを省略すれば会話のみで、会話IDを省略すればカード追加のみです。両方ある場合は会話の後に特殊追加演出を行います。

~~~ts
beforeDrawEvents: [{ turn: 1, conversationId: 'opening' }],
~~~

新IDの登録だけでタイトルのメニュー項目は増えません。新たな開始導線にはTitleScene等の呼出し設定が必要です。背景はBATTLE_BACKGROUNDS.eventsの同じIDへ指定します。

## 会話データ

[conversations.ts](../../src/data/conversations.ts) のCONVERSATIONS[会話ID]はページ配列です。ページ数は会話開始時の表示条件で絞り込んだ配列から決まります。DEFEAT_CONVERSATIONSは敗北原因ID→会話ID、defaultが既定の会話です。新しい原因キーを記述するだけでは敗北検知処理は増えません。

画像の比率と切り取り位置は[背景・スチル](../manual/editor.md#背景スチル)で指定できます。会話IDごとの設定は本編とExtra再生で共用し、一覧用の表紙にもその画像の設定を使います。

Extraのイベント一覧へ出す独立イベントは、同じファイルのCONVERSATION_EVENTSへ会話IDをキーとして登録します。titleは一覧の表示名、categoryは現在`prologue`または`normal`、gallery=falseなら一覧から除外します。イベント戦闘の参照関係と通常敗北の対象敵から解放条件の案内を生成します。サムネイルは会話内で最初に指定されたbackgroundを使います。別の表紙にする場合は、イベントの `thumbnail` に `event/prologue_inmon3.png` のような画像パスを指定します。

敗北イベントの案内には「下級兵に敗北」のように相手の名前を表示します。同じ相手に複数の敗北イベントがある場合も、案内文は共通です。

敗北データから引き継いで開始した最初の戦闘では、戦闘開始効果の後、初回ドローより前に `inheritanceStart` が再生されます。持ち物の選択が0件でも再生され、通常のニューゲーム、ロード、次戦では再生されません。Extra一覧には登録しません。

### 通常戦闘の敗北イベントを追加する

1. `CONVERSATIONS` に会話IDと日英ページを追加します。
2. 同じIDで `CONVERSATION_EVENTS` に `title`、`category: 'normal'`、`gallery: true` を登録し、`defeatEnemyId` に対象の `ENEMY_DEFINITIONS` のIDを指定します。1種類の敵に1件を登録します。
3. 複数の生存敵に登録があれば `threat` が最大の敵を採用します。同値は戦闘の配置順です。該当ゼロなら `DEFEAT_CONVERSATIONS.default` へ進みます。イベント戦闘は引き続き `EVENT_BATTLES` 側で設定します。

通常敗北イベントの完了時に残す状態は、同じ会話IDの `defeatStatuses` に指定します。省略すると追加なしです。例として `defeatStatuses: [{ effect: 'TurnedOn', stacks: 1 }]` と書くと、最終ページを送り終え、次の行動を選ぶ直前に一度だけ付与します。プレイヤー用で `remain: 1` の状態を使い、スタック数は正の整数で指定します。部位感度は対象部位のLv1のIDと `stacks: 1` で1段階上がります。`defeatMark` を省略するか false にすると、通常の上限5までです。true にすると同じ部位では重複しない敗北刻印となり、通常の開発レベルに1を加えます。累計値は変化せず、実効レベル（最大6）に対応する付与演出を出します。`{ effect: 'Horny', stacks: 1, defeatMark: true }` は現在の欲情Lvに1を加え、以後の最低Lvを1にします。上限は変わらず、重複しません。セーブを取り消しても重ねて付与しません。再挑戦では戦闘開始時点に戻ります。プロローグ・Extraの回想では付与しません。敗北セーブの画像はイベント一覧と同じ表紙です。

`defeatFlavor` は付与前に表示する任意の日英の地の文です。defeatStatuses がある場合に使い、通常の会話と同様に既定部位名のプレースホルダーを使えます。本編を閉じた後に最後の背景を維持してテキストウインドウを開き直し、開き終えてから画面中央に戦闘時の1.5倍の付与名と効果音を順に出します。演出後のテキスト送りで行動選択を開きます。省略時は付与演出から行動選択へ直接進みます。スキップ中でもこの付与処理と演出は省略されません。

特殊な敗北を追加する場合は、敵別の `defeatEnemyId` の代わりに `defeatWhen` を設定します。特殊条件を上から評価し、最初の一致を敵別イベントより優先します。以下はすべて任意で、指定項目はANDです。

| 項目 | 判定 |
| --- | --- |
| `enemyIds` | 敗北時に生存が必要な敵IDの配列。例 `['grunt', 'slime']`。同じIDを2回書くと2体必要です。 |
| `conditions` | 通常の条件配列。プレイヤーの寄生状態はtargetをplayer、スライムの侵入状態はenemyIdsにslimeを指定しtargetをselectedEnemyとして判定できます。selectedEnemyとtriggerEnemyは候補1体ずつを指し、同じ敵で全条件が一致すれば成立します。 |
| `cardSelfDamage` | trueで自身のカードによる自傷が致命傷のとき、falseでそれ以外のとき。自身への快感値に伴う絶頂のダメージも含みます。 |

| ページ項目 | 必須 | 意味・省略時 |
| --- | --- | --- |
| baseVoice | 任意 | 拡張子を含むボイスファイル名1つ。未設定で停止。同じ音源を指定した連続ページでは継続。 |
| voiceClips | 任意 | 固定・ランダム区間と開始時刻の配列。指定方法は[会話のボイス](../manual/audio.md#会話のボイス)を参照。 |
| se | 任意 | SE_FILESのID、または `{ sound: 'walk', delayMs: 450 }` の配列。文字列と開始時刻省略は即時。ページ先頭から0以上の整数msで指定し、ページを離れると未開始の音だけ取り消します。スキップ中は開始せず、通常の文字送りでは停止しません。[効果音](../manual/audio.md#効果音) |
| seDurationMs | 任意 | seの再生時間の上限。1以上の整数（ms）。省略で音源の最後まで再生。 |
| bgm | 任意 | bgm直下の曲ID（拡張子なし）。省略は継続、nullは停止。同じ曲の再指定は継続。開始曲はBGM_BINDINGS.conversationsに指定可。[音声](../manual/audio.md) |
| text | 必須 | LocalizedText。明示改行は\n |
| speaker | 必須 | quote=プレイヤー名、user=You/あなた、narration=名前欄なし |
| showWhen | 任意 | ページの戦闘ターン条件。省略時は表示。下記参照 |
| portrait | 任意 | CHARACTER_PORTRAITSまたは自動検出画像の拡張子なしID。空欄は現在の戦闘立ち絵を制御しない |
| background | 任意 | assets/image/からの相対パス（例event/example.png）。空欄はページ背景を表示しない |
| backgroundDim | 任意 | 0通常～1黒。省略0 |
| backgroundDimDelayMs | 任意 | 前のページから暗さが変わるときの補間開始待ち（0以上の整数ms、既定0）。最初のページは即時 |
| smog | 任意 | trueで背景の暗転より手前、会話ウインドウより奥に煙を表示。連続指定で回転を維持し、falseまたは省略で消える。 |
| smogSettings | 任意 | 煙の配置と出現・消去の時間。下記参照。 |
| backgroundTransition | 任意 | 次の節。切り替え先ページに置く |

立ち絵を明示したページでは戦闘の立ち絵を一時非表示にし、指定画像を同じ配置規則で表示します。空欄なら戦闘側の立ち絵に影響しません。専用ノベルシーンには元の戦闘立ち絵がありません。背景は戦闘UIより前、立ち絵・会話・設定より後ろです。

本文の色はspeaker別のテーマ色、名前欄は同じ役割に従います。ページの演出時間はCONVERSATION_WINDOW、専用ノベルの開始・終了暗転はNOVEL_PRESENTATION。いずれもmsです。backgroundDimの変更はbackgroundDimDurationで補間します。

### 煙の位置とタイミング

最初の表示ページの smogSettings に anchorX / anchorY（1280×720基準、標準は640、360）、scale（標準1）、mirrorX（標準trueでタイトルと反対側）を指定できます。時間はすべて0以上の整数ミリ秒です。delayMs は表示前の待ち、intervalMs は層間の時間、fadeMs は各層のフェード時間、shrinkMs と expandMs は収縮と拡大の時間です。次のページも smog がオンなら再開始せず、位置も維持します。

初めてオフになるページで exitDelayMs、exitIntervalMs、exitFadeMs を指定すると、消去開始、層間の時間、消えるまでの時間を変更できます。省略した項目は SMOG_DEFAULTS の値を使います。配置・出現の例は `smog: true, smogSettings: { anchorX: 600, intervalMs: 280 }`、消去の例は `smog: false, smogSettings: { exitFadeMs: 180 }` です。

### 煙が表す「第四の壁」

煙（`smog`）は、ゲームの中にいるサキュバスと、画面の外にいる操作者を隔てる「第四の壁」を表します。今後のイベントでは、二人が直接言葉を交わすなど、互いの存在がはっきり伝わる場面で使うかを検討します。

プロローグでは、3ターン目の「力が欲しいか？」から「！？」で明るさが戻るまでの一度だけです。最初に声が届く瞬間を際立たせるため、勝利後の会話では繰り返しません。

起動直後のタイトルと `smog` を指定した会話では、各画像の中心を固定し、煙が現れるときに一度縮んでから通常サイズまで広がります。`src/data/conversationTransitions.ts` の `SMOG_LAYERS` で、各層の開始倍率 `startScale` と最小倍率 `minScale` を指定します。どちらも必須で、通常サイズを 1 とした倍率です。手前から `title-smog1`、`title-smog2`、`title-smog3` の順です。会話の途中で煙を消すときは、進行中の拡縮も止まります。他画面からタイトルに戻ったときは通常サイズですぐに表示します。

### ページ表示条件

`showWhen: { minBattleTurn: 3 }` は3ターン目以降だけ表示します。`minBattleTurn`（下限）と`maxBattleTurn`（上限）はともに任意の0以上の整数で、境界を含みます。両方あればANDで、下限は上限以下にします。省略した側には制限がなく、空オブジェクトは常時表示です。フレーバー用の`conditions`は使いません。

戦闘内会話・戦闘勝利後・敗北後の会話では、呼出し時の`conversationContext.battleTurn`を使って開始時に一度だけ絞り込みます。敗北の場合は敗北確定時のターン数です。ページ番号・総ページ数・ログ・オート／スキップ・終了判定はすべて絞り込み後の配列を使い、非表示ページの本文や演出は再生しません。全ページ非表示なら会話を完了します。ノベルのセーブには判定用ターンと絞り込み後のページ位置を保存し、ロードでも同じ並びを復元します。

イベント一覧は全ページを再生します。戦闘ターン情報を渡さないタイトルの確認再生や旧セーブでも条件を適用せず全ページを表示します。新しい呼出し元で判定させる場合は同じ`conversationContext`を渡してください。任意の状態異常・選択肢による分岐はこの機能の対象外です。

Badend1の先頭と7ページ目は`minBattleTurn: 3`です。2ターン目以前の敗北は6ページ、3ターン目以降とイベント一覧は8ページになります。

## 背景切り替え

[conversationTransitions.ts](../../src/data/conversationTransitions.ts) のConversationBackgroundTransitionをbackgroundTransitionに置きます。type必須、その他任意でCONVERSATION_TRANSITIONSの共通値を使います。

ページ間で背景画像が変わると、省略時は前の画像から次の画像へ短くクロスフェードします。長さは `durations.crossfade` で調整できます。同じ背景を続ける場合はそのまま表示します。

| type | 演出 | 特有の項目 |
| --- | --- | --- |
| crossfade | 前後の背景を重ねて滑らかに切り替える | duration |
| radial | 中心から円状に新画像が広がる（Canvas描画時はクロスフェード） | originX/Yは左上基準0～1。featherは境界ぼかし比率0～0.9 |
| cut | 即時交換。振動だけを使う場合にも指定 | durationは無効 |
| flash | 最後の白フラッシュで交換 | 共通flashFrames、flashSwitchAt |
| pageTurn | 横方向のページめくり | 共通pageFoldWidth(px)、pageFoldAlpha(0～1) |
| fade | 黒暗転して交換 | duration |
| blink | 上下の幕を閉じて交換 | duration |
| jaggedPan | ギザギザの境界を下から上へ直線的に走らせ、新しい画像に置き換える | 共通jaggedHeight（高低差px）、jaggedTeeth（山の数1～100） |
| faint | ぼやけながら暗くなり、暗転中に交換して焦点が戻る | duration |
| rewind | 針を重ね、上から反時計回りに次の画像に切り替える | duration、rewindSound。履歴やゲーム状態は変更しない |
| wake | 前の画像を暗くし、真っ暗なところで交換して下から上に明転する | 共通wakeDarkAt（暗転完了の時間比0.01～0.99）、wakeFeather（境界幅px） |

delayMs はページ表示から切り替えまでの待ち時間（ms、省略時0）。cut でも指定できます。durationは背景の切り替え時間（ms）で、0は即時交換です。showText=falseで切り替え中の本文を隠します。省略時は共通showTextを使います。**画像が同じページでも指定演出は実行します**。最初のページや、背景画像がない箇所の遷移には適用しません。

~~~ts
background: 'event/example.png',
backgroundTransition: {
  type: 'radial', originX: 1 / 3, originY: 3 / 4,
  showText: false,
},
~~~

時戻しは切り替えの開始に合わせて発動音と時計音（4音目まで）を鳴らします。標準の1950msでは等速で、duration を変更すると音の再生速度も連動します。背景が揃わない場合や長さ0では鳴りません。映像だけ使う場合は `backgroundTransition: { type: 'rewind', rewindSound: false }` とします。戦闘の巻き戻し操作にあるBGMの加工は行いません。

### ページ内の演出

次の3つはページの任意項目です。最初のページや同じ背景でも使用できます。開始時刻はすべてページ表示からの delayMs（省略時0ms）で、切り替えの待ち時間は加算しません。本文やボタンは動かしません。演出中もページ送りが可能で、次ページに進むと停止します。背景の切り替え中は従来どおり切り替えの完了を待ちます。

- `heartbeat` は強弱二拍の拡大と微ブレに、ぼかしと周辺光を重ねます。全項目任意。cycleMs は二拍の周期（880ms）、count は周期数（1、0で継続）、zoom は最大倍率（1.06、1で拡大なし）、blur はぼかし幅（2.4px、0で無効）。vignette は dark（既定）、red、pink、white、none。ぼかしはWebGL使用時のみです。`tone` は `sigil`（鼓動の余韻、既定）または `blackLove`（沈む鼓動）。`intervalMs` は160・180・200から選べ、省略すると各周期で抽選します。心音は各周期に1回、選んだ音源の二拍目（160・180・200ms）と同期します。二拍と余韻150msが周期に収まらないときは音と動きを一緒に早めます。`heartbeat.sound: false` で心音のみ無効にできます。
- `pageFlash` は type が必須。damage は戦闘のダメージ色・周期・回数、pleasure は快感の色で160msを5回。cycleMs と count で周期と回数を上書きできます。
- `pageMotion` は pattern が必須。breath は余韻解除時の呼吸（600ms）、tremor は上端で不規則に震え、thrust は斜めに突き上げます。背景の上下移動は切り取り余白があればその範囲で元画像を表示し、左右の不足分は黒くなります。後者2つは省略時に継続します。durationMs で時間（0で継続）、strength で振幅倍率（既定1）を設定します。
- 点滅・動きの target は portrait（ページの立ち絵）、background（背景）、both（両方）。省略時はページに立ち絵があれば立ち絵、なければ背景。音は必要に応じてページの se で設定します。

~~~ts
backgroundTransition: { type: 'faint', delayMs: 200, duration: 1600 },
heartbeat: { vignette: 'red', count: 2, zoom: 1.05, blur: 2, sound: true },
pageFlash: { type: 'damage', delayMs: 50 },
pageMotion: { pattern: 'tremor', delayMs: 300, strength: 0.7 },
~~~

### 背景切り替え中の振動

振動はどの切り替えにも追加できます。horizontal は smooth と同じ軌道を左右に使い、露出した端を黒で埋めます。shakePattern は省略時に smooth（従来の上下振動）になります。tremble は沈み込んで上端で小刻みに震え、少し沈んで戻ります。bounce は接地と頂点を交互に通り、放物線で2回跳ねます。「会話背景の切り替え」の標準値で各軌道のグラフを編集できます。位置は下が正の論理pxです。

shakeStartMsはページ表示から振動までの時間（省略時0ms）、shakeDurationMsは振動の長さ（省略・0で無効）です。背景の切り替えと振動を並行して再生し、両方が終わるとページ送りが可能になります。

~~~ts
// 点滅だけ
backgroundTransition: { type: 'flash', duration: 800 }
// 振動だけ
backgroundTransition: { type: 'cut', shakeDurationMs: 500 }
// 点滅と振動。最後の光の立ち上がりは現在のflashFramesで800msの44%（352ms）
backgroundTransition: { type: 'flash', duration: 800, shakeStartMs: 352, shakeDurationMs: 500 }
~~~

振幅・方向は共通のshakeFramesで指定します。atは振動内の0～1の位置、yは下向きを正とする論理pxです。始点・終点はyを0にします。[背景・スチル](../manual/editor.md#背景スチル)の切り取りで上下に残した余白を使い、下→上→下→上→元の構図へ戻ります。上下に余白がない画像は切り取りを使った上下振動だけ省略します。左右振動は右が正で、上下の余白は不要です。切り取り位置が端に近いときは、その方向だけ動きが小さくなります。

共通flashFramesの各点はat（全時間に対する0～1の位置）とalpha（白さ0～1）必須。at順に並べ、flashSwitchAtを白い期間に置きます。maskResolutionは円形ぼかし用マスクの解像度で、素材画像のサイズを変更しません。

## チュートリアルTips

[tutorialTips.ts](../../src/data/tutorialTips.ts) のTUTORIAL_TIPSへ追加します。通常戦闘でも使えます。

| 定義項目 | 必須 | 内容・省略時 |
| --- | --- | --- |
| id | 必須 | Tips内で一意。同じ戦闘では1回のみ |
| battleId | 必須 | normal=通常戦闘全体、それ以外はEVENT_BATTLESキー |
| pages | 必須 | 1ページ以上。各ページはtextとposition必須 |
| turn | 任意 | 指定ターンのみ。省略は全ターン |
| delayMs | 任意 | そのターンで操作可能になってからのゲーム内待機時間。省略は待機なし |
| enemyState | 任意 | inserted / orgasmAftershocks。該当する生存敵をアンカー・強調対象にする |
| event | 任意 | enemyOrgasmDrain。敵絶頂に伴う吸収演出完了後に表示 |

通常はプレイヤーが操作可能になった時点で条件を判定します。event指定はイベント完了箇所で判定し、通常のdelayMs・enemyStateによる待機／絞り込みを併用しません（battleId・turn・未表示IDで選びます）。配列の上にある候補ほど優先です。delayMsはCtrl早送り対象で、設定・Tips中は進みません。

### ページごとの位置・強調

positionはanchor・x・y必須。anchor=cardの場合だけcardIdも必須です。x/yは補正px、screenなら直接画面座標です。

| anchor | 基準 |
| --- | --- |
| endTurn | ターン終了ボタン |
| card | 指定IDの手札カード |
| enemyIntent | 条件／イベント対象敵の行動予告 |
| enemy | 条件／イベント対象敵 |
| playerEp | プレイヤーEPバー右側。Tips左下基準 |
| screen | Tips左下の画面座標 |

敵基準の位置やhighlightEnemyBarsを使う場合は、enemyStateまたはeventで対象敵を指定してください。必要なカードがまだない場合は表示を待ちます。

強調した要素は暗転中も明るく表示し、白い光で囲みます。`position.anchor` が `endTurn` ならターン終了ボタン、`enemyIntent` なら対象の敵の行動予告も自動で強調します。

任意の `relatedCardIds` は本文から開けるカードのID配列です。省略時は本文にカードリンクを作りません。`highlightCardId` は同じIDの手札を強調します。highlightPlayerBars / highlightEnemyBarsはhp・epの配列でバーを強調。highlightEnemy=trueは対象敵のSpriteを強調します。**強調はページごとの指定**なので、次ページでも同じ箇所を残すなら各ページに記述します。

任意の`highlightPlayerStatuses`は、`statuses.ts`で定義された`StatusEffect`のID配列です（例：`['Starvation', 'ExtremeFatigue']`）。現在付与されている指定状態のアイコンを強調し、アイコンと本文中の状態異常名の両方でホバーTipsを確認できます。省略時は状態アイコンを強調せず、他の操作も引き続き遮断します。ページ切替時にはホバーTipsを閉じます。

Tipsは枠内・枠外どちらの左クリックでも次ページへ進み、最終ページなら閉じます。1ページのみの場合も同様です。出現時の暗転と入力抑止はui.tsのTUTORIAL_TIP_PRESENTATION。演出時間はゲーム速度に追従しますが、入力抑止は実時間です。

Ctrlを押し直して保持すると、現在のTipsの全ページを順にスキップします。出現前から押していたCtrlでは進みません。次のTipsでも押し直しが必要です。キーとページ送り間隔（実時間ms）は`conversations.ts`の`NOVEL_CONTROLS.skip.keys`と`intervalMs`を共有し、出現直後の入力抑止中は進みません。


---

元ファイル: `docs/manual/combatants.md`

# プレイヤー・敵・状態異常・レリック

[目次](../manual/README.md) / [全項目](../manual/reference-types.md) / [効果・条件](../manual/effects.md)

## 我慢

「素数を数えて…」などの `effect('epHold', 'player', 1)` で我慢を付与すると、次にプレイヤーの快感値が上限に達したとき、一度だけ絶頂を防ぎます。待機中はゲージ右端にSTOP標識が出ます。

- 上限までは通常どおり加算し、ゲージが小さく2回膨らんだ後も満タンを保ちます。絶頂回数・下限・絶頂時の効果は進みません。
- 超過分があると標識に合計値が残ります。最大EPと同量で半分、10倍で全体が染まります。表示が上限に達しても超過分は切り捨てません。
- 蓄積があるターンの開始時は、通常の快感値−1の代わりに蓄積の合計を半減し、端数を切り捨てます。1から0になったターンも現在の快感値は減りません。蓄積のない待機中は通常どおりです。
- 標識にカーソルを合わせると、我慢の説明と蓄積した快感値が表示されます。蓄積がある場合は我慢した時点の刺激部位と感度倍率も確認できます。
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

PLAYER_PORTRAIT.battleScaleは画像全体の共通倍率です。[立ち絵設定](../manual/assets.md) を参照してください。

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
| iconImage | 任意 | 画像を共有するStatusEffectのID（拡張子不要）。省略時は自身のID.png。詳しくは[状態異常アイコン](../manual/assets.md#状態異常アイコン) |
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

アイコン用の`iconText`（文字列または日英テキスト）・`iconColor`（0xRRGGBB）・`iconImage`（画像を共有するレリックid）は任意です。画像は`assets/image/icon/Relic/id.png`を自動検出し、画像未配置・読込失敗時は代替文字と背景色を使用します。省略値や参照方法は[レリックアイコン](../manual/assets.md#レリックアイコン)を参照してください。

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


---

元ファイル: `docs/manual/cards.md`

# カードと説明文

[目次](../manual/README.md) / [全入力項目](../manual/reference-types.md#carddefinitioninput) / [効果](../manual/effects.md)

## カードを登録する

カード上の用語Tips（状態・ブロック・不動・一時カード・消滅）は各定義のnameと説明本文から「名称（改行）本文」を組み立てます。cardText.tsのCARD_SYSTEM_TERMSのdescriptionとCARD_BLOCK_CARRY_DESCRIPTIONには名称を含めません。ブロック持ち越し時もnameはCARD_SYSTEM_TERMS.block.nameを使用します。カード自体の説明生成・textOrderとは別の規則です。

Tips本文のカード名は紫で表示され、ホバーすると通常の手札サイズでカードを確認できます。プレビュー内の状態異常などにもカーソルを合わせられます。状態異常・レリックのTipsでは、その効果が参照する `cardId` に対応する名前だけがカードリンクになります。同名のカードがある場合もIDで区別します。

編集先は [cards.ts](../../src/data/cards.ts) の CARD_DEFINITIONS。登録キーがカードIDになり、値は defineCard({...}) で作ります。defineCard内へidを重ねて書く必要はありません。

| 項目 | 必須 | 設定と意味 |
| --- | --- | --- |
| 登録キー / name | 必須 | 一意なカードID、日英表示名 |
| rarity | 必須 | types.ts の Rarity。報酬抽選区分 |
| categories | 必須 | CardCategory配列。先頭は色付きカテゴリ。noMotionは2番目以降 |
| cost | 必須 | 消費エナジー。0以上の整数 |
| effects | 必須 | effect(...)配列。効果がなければ空配列 |
| conditions | 任意 | 使用可能条件。省略／空配列は追加制限なし |
| availability | 任意 | 山札・生成手札・対象条件による追加の使用制限と、使用不可時の日英ログ。詳細は下記 |
| playCondition | 任意 | 互換用の旧指定。新規はconditions推奨 |
| attackAttribute | 任意 | 個別効果に指定がない時の攻撃属性。省略時strike |
| vanish / temporary | 任意 | 使用時消滅／使用後や手札破棄時に消える一時カード。省略時false |
| description | 任意 | 自動生成以外の文章、または効果参照を含む任意文 |
| textOrder | 任意 | 説明の並び。省略時は入力オブジェクトの記述順から生成 |
| displayNameRules | 任意 | conditionsとnameの組。条件一致による名称上書き |
| flavors | 任意 | イベント別の文章。未指定なら個別追加なし |
| relatedEnemyName / relatedIntrusionPart | 任意 | 原因敵・部位に応じて生成されるカードの表示情報 |
| statusUseTiming | 任意 | 原因状態に結び付けて配るカードが使用時に発火するトリガー。現在は `purgePlayed`。状態Tipsは補充するカードからこの値を参照して、補充→使用時の効果の順に説明 |
| purgeTargetName / purgeStatus | 任意 | 除去カードの対象名・原因状態ID。通常カードでは不要 |

ダメージと快感値、回数、自傷、回復、ブロック等の内部集計値はeffectsから生成されます。CardDefinitionに存在するからといって hpDamage や selfEpDamage を追記しません。

例（値は記法説明用）：

~~~ts
sample: defineCard({
  name: l('Sample', '例'),
  rarity: 'common',
  categories: ['attack'],
  cost: 1,
  effects: [effect('hpDamage', 'selectedEnemy', 6)],
}),
~~~

カード下部には登録した全カテゴリの表示名（CARD_CATEGORY_NAMES）が定義順に「 / 」区切りで並びます。枠の色は先頭カテゴリで決まります。カテゴリの表示色は [cardCategories.ts](../../src/data/cardCategories.ts) の CARD_CATEGORY_COLORSです。快楽渇望や拘束中に使用できる属性は、それぞれの状態定義の cardRestriction に設定します。[特殊行動・カード制限の設定](../manual/combatants.md#特殊行動カード制限の設定)を参照してください。

## 我慢の付与

「素数を数えて…」(`countPrimes`) は `effect('epHold', 'player', 1)` で我慢を付与します。説明と「我慢」のTipsは共通定義から生成します。`availability.epHoldNotArmed: true` を指定すると、待機中は使用できず、クリックすると `availability.message` がログに出ます。未指定ならこの制限はありません。我慢を消費済みで蓄積だけが残っている場合は、その値を保って再付与できます。

## 選択・生成カード・戦闘中の成長

`availability`を置く場合、`message: l(en, ja)`は必須です。`conditions`（任意）は通常の条件配列、`drawPileNotEmpty`（任意）は山札が空でないこと、`generatedHandCard`（任意）は使用するカード自身と変換先IDを除いた生成カードが手札にあることを確認します。指定した制限はANDです。使用不可時の半透明表示・選択発光・クリック時の拒否・End Turn誘導は同じ判定を使います。`conditions`不成立の拒否ログにもこのmessageを使います。エナジー不足や拘束による拒否は既存ログを優先します。

戦闘中に追加されたカードは、レアリティや一時カード指定とは独立した`CardInstance.generated`で管理します。同じIDでも初期デッキのカードは対象になりません。「寝落ち」は全ゾーンの生成カードを除外してからFaintedを付与します。Faintedによる残り手札の破棄後も、自動でターン終了はせずEnd Turnを押します。

選択・除外・変換は[共通効果](../manual/effects.md)の専用kindを使います。「したたか」は手札取得枠を先に埋め、残りから任意枚数を捨て札枠へ移します。選択済みカードを再クリックすると取り消せます。必要取得枚数を選ぶと確定可能になりますが、全候補を振り分けても自動終了しません。山札が閲覧枚数より少なくても捨て札は混ぜず、残りの候補だけを使います。「整理整頓」は手札のまま任意枚数を選んで確定します。0枚も選べます。

`chooseEffect`の`choices`はplayer対象のdrawCards・block・energyGainから2～3件です。`textId`が成長記録のキーなのでカード内で一意にします。`growthUses`は成長する使用回数（任意、省略0）。1回使うたび、未選択の選択肢へそれぞれの基本amountを加算します。使用回数が上限に達した後は全値を固定します。成長はカード個体別に保持し、手札・山札・捨て札・セーブをまたいで保持、次の戦闘でリセットします。報酬や編集ツールでは初期値、戦闘中の一覧ではその個体の成長値を表示します。

`CARD_TACTICS_UI`（`src/data/cardTacticsUi.ts`）で選択画面の文言・暗転・カード倍率・出現／変換時間を設定します。時間はms、倍率は正数、不透明度は0～1です。変換は旧カードを横に縮めてから新カードを広げる演出で、手札枚数・並び順を維持します。

## 自動説明と任意文

効果、条件、カード挙動から同じ生成器が説明を組み立てます。山札・捨て札・報酬・編集ツールは基礎値、手札は戦闘状況を反映した予測値です。変化した数値だけが強調されます。ランダムは範囲表示し、乱数を先に引きません。

`connection`に`fallbackPart`がないカードは、`parts`がV・A・Mの全てなら「使用条件：挿入中」と表示します。一部に限る場合は該当する状態名だけを列挙します。「挿入中」「侵入中」のTipsは `TIP_STATUS_GROUPS` の各3状態を示し、そこから個別のTipsを開けます。`cardsPlayedThisTurn: eq 0`は「このターン、カード未使用」と表示します。`repeatSequence`は消費、子効果、最大繰り返し回数の順に改行して表示し、子効果の予測値・強調・Tipsも保持します。これらの表示変更は実行順や使用可否の判定を変更しません。

ダメージや快感値は対象ごとに句点で終え、次の効果を改行します。「6ダメージ」は濃い赤、「快感値+5」「快感値-1」はピンク、「3回復」は黄緑です。手札では色付きの語句全体に下線が付き、カーソルを合わせるとダメージや快感値の加算・倍率・固定値の要因を確認できます。自身への快感値付与では刺激部位を既定名で表示し、感度倍率と内訳を示します。最終的な快感値に倍率の影響がなければ「感度倍率：無し」と表示します。カード使用中の確定した欲情Lv上昇も自傷の予測に反映します。山札・捨て札・報酬などの基準表示では、数値の色を保ち、下線と数値のTipsを省きます。状態異常などの用語のTipsは引き続き表示します。

欲情Lvを上げる効果は、現在の段階や付与可否にかかわらず、手札でも山札と同じ上昇段階数で表示します。発動条件の文言も共通です。

手札に表示される自身の快感値増加量とフレーバーの`playerWillOrgasm`は、共通の倍率予測を使います。我慢の待機中は上限に達しても絶頂しないため、`playerWillOrgasm` は偽です。ムラムラ系の付与・強化は、当該自傷より前の実行順で、対象条件・付与条件・ターン制限を満たし、確実に発生するものだけを先取りします。`unlessPlayerOrgasm: true`の付与は通常の自傷より後なので、その自傷の倍率には含めません。使用不可の手札も同じ予測を表示します。

descriptionは任意です。既に効果から書かれる内容を固定文で二重記載しないでください。効果を任意の文章に組み込むには次の参照を使います。

| 記法 | 意味 |
| --- | --- |
| {selectedEnemy.hpDamage.amount} | 対象と効果種別で1件に決まる効果の量 |
| {effect.main.amount} | options.textIdをmainにした効果の量 |
| {effect.main.text} | その効果の自動文全体 |
| amount / times / status / stacks / ratio / base / chance / text | 参照の末尾に使えるフィールド |

~~~ts
// 同種の効果が複数あるときはtextIdで区別。
description: l('Strike for {effect.main.amount} damage.',
               '鋭く斬り、{effect.main.amount}ダメージ。'),
effects: [effect('hpDamage', 'selectedEnemy', 6, { textId: 'main' })],
~~~

任意文で参照した効果の自動文は重複出力されません。参照しなかった効果は自動表示されます。回数・確率・ターン制限など、任意文で未参照の補足は残ります。同一対象・同種効果が複数ある場合はtextIdを一意にしてください。カードの値参照とログの {amount} は別の仕組みです。textIdに空白・ピリオド・波括弧は使えません。

textOrderは description / conditions / effects / categories / vanish / temporary または effect.textId の配列です。**説明順だけを変え、効果の実行順は変えません**。effects配列自体を並べ替えると同じ実行優先度内の順序に影響するので、見た目の並び替えにはtextOrderを使います。

不動・消滅・一時カードは常に説明の末尾にまとめます。複数語は日英それぞれの区切りで1行にします。

## 手札での補正と注意点

- arousalグループの状態付与は、現在状態からの強化・据え置き・付与不能まで予測して説明します。状態は予測で変更しません。
- 手札で最終的な自身への快感値付与が0の場合、その自動説明行を表示しません。基礎値表示では、自身に与える固定の快感値が0より大きく1未満なら切り捨ての注記を付けます。割合係数そのものはこの判定の対象外です。
- description内に直接書いた固定文は、自傷が0でも自動削除されません。全体の出し分けが必要なら効果の自動文またはtext参照を使います。
- 予測は現在の文脈による値です。未確定の確率成功や未来の連鎖を確定結果として表示しません。

## 用語・文章テンプレートを変える

[cardText.ts](../../src/data/cardText.ts) で表示文を調整します。各定数の下位項目は [設定リファレンス](../manual/reference-config.md) にあります。

| 定義 | 編集対象 |
| --- | --- |
| CARD_EFFECT_TEXT | EffectKindごとの自動文。既存の置換キーを維持 |
| CARD_TEXT_TARGETS / CARD_VALUE_BASES | 対象・割合基準の表示名 |
| ENEMY_STATUS_TARGETS / ENEMY_STATUS_TIMINGS | 敵固有の状態追加効果に使う対象名と発動タイミング。EffectTarget・EffectTimingの各キーに日英の文言を指定 |
| CARD_TEXT_PHRASES | ランダム、回数、確率、条件、切り捨て等の補足 |
| TIP_PLAIN_PHRASES | 通常の文章が用語リンクになってしまう場合に、用語を含む長めの語句を登録。日英共通の文字列配列。空配列なら除外なし |
| CARD_CONDITION_NAMES / CARD_CONDITION_OPERATORS | 条件説明の名称と比較語 |
| CARD_SYSTEM_TERMS | 共通用語のname・description。同じ位置で複数の名称が一致すると長い方が優先され、「誘惑時の行動」と「誘惑」にはそれぞれの説明が表示されます。 |
| CARD_SYSTEM_TERM_COLOR | システム用語色。状態異常用語色とは別 |
| CARD_BLOCK_CARRY_DESCRIPTION | ブロック持越しが有効な時のTips |

状態異常名とTipsはstatuses.tsを参照します。説明欄の改行・用語ホバー処理は表示箇所で共有され、全置換後の文章を折り返します。

### 自動文テンプレート内の差し込み値

CARD_EFFECT_TEXTは次の値を受け取ります。これはdescriptionで使う3要素の参照記法とは別で、テンプレート内では単に {amount} 等と書きます。

| 差し込み値 | 内容 |
| --- | --- |
| amount | 基本量／手札での補正量。ランダム・対象差は範囲になる |
| target | CARD_TEXT_TARGETSによる対象名 |
| each | 手札で対象が複数の場合の「それぞれ」。対象数は攻撃回数とは別に扱う |
| times / repeat | 回数／複数回の場合の乗算付き表記 |
| status / stacks / stackSuffix | 状態名／付与数／複数スタック用の補足 |
| from | 強化前の状態名（upgrade文） |
| ratio / base | 割合設定の百分率／基準名 |
| chance | 百分率に換算された発動確率 |
| card / block | 追加するカード名／ブロックの用語 |
| connections | connectionPartsの挿入・侵入状態名（Tips付き）。M/V/A全指定時はallConnectionsの汎用表記 |

CARD_TEXT_PHRASESは用途に応じて差し込み値が異なります。

| 項目 | 使用する値 |
| --- | --- |
| random / chance / probability / repetitions / repeat / condition | value |
| percent | value、base |
| supplement | target、value |
| arousalGain | arousalLevel（共通用語）、levels（statusGroup の上昇量 amount）。手札でも山札と同じ説明を使用 |
| energyGain / energyLoss | amount、repeat |
| blockToHpDamageAmount | amount（消費ブロックと同量のダメージ）、target。手札の計算済み表示専用 |
| fractionalSelfEpDamage / keywordSeparator / turnOnly / turnStart / eachTarget / allConnections | 差し込みなし |

CARD_SYSTEM_TERMSのnameとdescriptionは両方必須です。CARD_CONDITION_NAMESとCARD_CONDITION_OPERATORSは該当型の全キーに表示文を定義します。

`mucosalContact.description` の `{contactStatuses}` は媚薬状態の `spreadRule.appliedStatuses` を状態名に、`{contactParts}` は `spreadRule.cardSelfEpDamageParts` を各部位の既定名に置き換え、登録順で表示します。状態名からは各状態のTipsを開けます。

### HP・EP割合の使用条件

hpPercent／epPercent条件のvalueは百分率で指定します。たとえばvalue: 50は50%の条件として評価され、カード説明にも50%と表示されます。日本語の大小比較は「HP割合 50% 以下」のように数値の後へ比較語を置き、英語や等号・不等号記号は演算子を数値の前に置きます。効果の割合指定（setEpRatio等の0～1）とは単位が異なります。


### カード選択画面と除外札の確認

`CARD_TACTICS_UI.inspectGroupGap`は取得枠と捨て札枠の追加間隔（px、0以上）です。`takeColor`・`discardColor`は見出しと点線の色（0xRRGGBB）。捨て札の分母には`(max)`を付け、任意枚数であることを示します。手札除外で選択したカードは`selectedColor`・`selectedAlpha`（0～1）の発光を点灯し続けます。通常のカードと同じ重なり順で、前面のカードに隠れる部分は隠れます。使用予約中は `queuedColor`（0xRRGGBB）でカードの枠と実行順の数字を表示します。これらは共通UI定義の必須項目で、カードごとの追加設定は不要です。

右下の「除外済」は、この戦闘で除外・消滅したカードの枚数です。クリックすると捨て札と同じ形式の一覧・詳細・Tipsを確認できます。一時カードの消滅、接続先の敵撃破によるカード消滅も含みます。カード変換の変換前画像や単なるゾーン移動は含まず、除外札はシャッフルで戻りません。戦闘セーブで保存し、新しい戦闘では空に戻ります。追加前の古いセーブは空の一覧から再開します。

### 接続型カード・捨て札からの回収

`defineCard`の任意設定`connection`は、カードIDに依存しない接続対象ルールです。`parts`（必須）はM/V/Aの配列で、指定順に挿入状態を持つ生存敵を選び、同じ敵は重複させません。`fallbackPart`（任意）は未接続時の自傷部位です。指定すると未接続時は選択敵を対象にし、省略すると接続中しか使用できません。侵入状態は含みません。既存の敵側`reactionRules`による接続処理を共用します。

接続カードのplayer向けepDamageは接続対象数だけ繰り返し、部位はparts順です。使用開始時の敵反応（beforePlayerSelfEpDamage）が完了した後の回数と部位を保持するため、反応によるAへの接続を反映し、途中の撃破では自傷を中止しません。`repeatSequence`の場合は各巡の開始時に保存し直します。

`targetOccupancy`（任意）は、選択した敵にカードを使えるかを部位の占有状態から制限します。編集先は`src/data/cards.ts`のdefineCard入力、型は`CardDefinition.targetOccupancy`です。省略時はこの制限を行いません。

- `parts`（必須）: M/V/Aの重複しない配列、1件以上。確認する部位と拒否ログの優先順です。
- `kinds`（必須）: `insert`／`intruded`の重複しない配列、1件以上。指定した部位・種別の状態を持つ生存敵がいれば、そのいずれかだけを選択できます。insertを含む場合、選択敵がparts外の部位へ挿入中なら使用不可です。同じ敵の接続先を増やしたり、暗黙に付け替えたりしません。
- `allowOtherInsertedParts`（任意、既定false）: trueなら選択敵のparts外の挿入を拒否する追加制約を外します。部位の占有者以外を拒否する制約は維持します。噛みつく等、接続先を増やさない行動だけに指定します。
- `requireFreePart`（任意、既定false）: 上記の占有敵がいない場合、partsの全てが挿入または侵入で埋まっていれば使用を拒否します。既に挿入中の敵を選んだ場合は、新しい空き部位を要求しません。

この設定があるカードの主対象は選択した敵です。`connection`は挿入中の全対象に効果を適用します。拒否時はカードとエナジーを保持します。使用したい部位を別の敵が占有している場合は、その部位と占有敵の表示名、挿入／侵入の別をログに出します。選択した敵が別部位に挿入中の場合は、すでに挿入されている部位を表示します。全て埋まっている場合は対象部位を列挙します。部位名には`defaultM`／`defaultV`／`defaultA`を使用し、この拒否理由を`availability.message`より優先します。

手札にカーソルを合わせている間は効果対象の敵だけにマーカーを表示します。選択中の敵は黄色、ほかの対象は白です。選択中の敵が対象外でも選択は維持し、カーソルを外すと黄色のマーカーが戻ります。カード説明の予測と同じ対象を使い、接続解除では指定部位に該当する状態を持つ敵だけを数えます。全体・範囲攻撃や、挿入中の相手・カードの発生元などから対象が自動で決まる場合、対象が1体以上いれば対象外の敵本体だけを薄く表示します。ホバー開始・解除時の敵と、敵の選択変更で使用可否が変わる手札は、現在の濃さから0.12秒かけてフェードします。マーカーと使用可否は即座に切り替わります。通常の単体選択に戻る場合や対象がいない場合は薄くしません。手札から捨てるカードなどを選ぶ操作では白いマーカーも透明化も使いません。

暴れるは `BoundOrConnected` を「使用条件：挿入中、侵入中、拘束」と表示します。最後の用語はプレイヤー側の `Bound` を参照します。ダメージを与えるのは挿入・侵入中の敵です。拘束解除は別に判定します。

噛みつくは対象の `bodyPartStatus` を「使用条件：挿入中、侵入中」と表示し、追加ダメージの部位条件は個別に示します。Mのinsert／intrudedとallowOtherInsertedParts: trueを指定します。口の占有中はその相手以外を選べず、口が空いていればV/Aに接続中の敵を選べます。

フェラチオとご奉仕セルフイラマは、どちらもMのinsert／intrudedを指定します。対象敵がV/A挿入中なら使用不可、M挿入中なら継続使用できます。騎乗位・発情ピストンはV/AのinsertとrequireFreePartを指定します。対象敵がM挿入中なら使用不可です。Vだけが侵入で埋まっている場合は他の敵を選べ、既存の敵反応が対応していればAへ接続します。V/Aがともに侵入で埋まっていれば使用不可です。侵入中の敵自身も、もう一方が空いていれば選べますが、新たな接続が成立するかは敵反応の定義に従います。

`recallFromDiscard: 'playerOrgasm'`（任意）は、絶頂処理時に捨て札から同じ個体を手札へ戻します。手札上限まで捨て札順に回収します。使用中・除外済みのカードは対象外。回収演出は`cardTacticsUi.ts`の`CARD_TACTICS_UI.returnFromDiscard`で調整します（x/y/arcはpx、duration/staggerはms、angleは度）。新規ドロー扱いにはしません。

`availability.reserveRoomRatio`（任意、0～1）は、最大EPにこの割合を掛けた分を快感値下限へ加算できる余地がある場合に限り使用可にします。使用不可理由は同じavailability内の必須`message`へ日英で記載します。

カードの0コスト一時コピーは元の個体の成長を引き継ぎ、コピー後は独立して成長します。生成元レリックを記録し、そのレリックでの再コピーだけを抑止します。戦闘セーブはコピーのコスト・一時性・成長・敵への紐づけを保存します。

`CARD_TACTICS_UI.retain`はターン終了保留画面の説明です。保留選択も確定ボタンでのみ終了し、未選択確定でスキップできます。一時カードは半透明・選択不可。手札なし／対象なしでは画面を開きません。


### 使用条件の文章と長い説明

日本語の数値条件は「ブロック 5 以上」のように値を先に置きます。ただしブロック1以上（gte・value: 1）は「自身ブロックあり」の形式で表示します。状態の有無は「自身：発情状態」「自身：発情状態なし」の形式です。真偽値条件は`CARD_BOOLEAN_CONDITIONS`へ条件IDを任意登録し、必須の`yes`・`no`へ日英の成立／不成立文を書きます。`eq`・`notEq`と`value`から文章を選び、`＝ true`などの実装値を表示しません。未登録の条件は従来の汎用表記を使います。

`blockToHpDamage`の基本説明は`CARD_EFFECT_TEXT.blockToHpDamage`、手札の計算済み説明は`CARD_TEXT_PHRASES.blockToHpDamageAmount`で設定します。消費割合は効果の`amount`（0より大きく1以下）で指定し、手札では現在ブロックから切り上げ計算した消費量・ダメージ量を同じ値で表示します。編集ツールのプレビューは戦闘状態を持たないため基本説明です。

応酬は通常の `status` 効果で自身に快感反射を付与します。敵の選択やEPゲージの有無を使用条件にしません。

長い説明は文字サイズごとに全文を折り返し直し、説明領域に入る最大の文字サイズを選びます。カード作者が改行数や短縮文を別管理する必要はありません。


---

元ファイル: `docs/manual/assets.md`

# 画像・スプライト・立ち絵

[目次](../manual/README.md) / [全項目](../manual/reference-types.md) / [描画品質・演出時間](../manual/presentation.md)

## 立ち絵のEP演出・淫紋位置

[characterPortraits.ts](../../src/data/characterPortraits.ts) の `CHARACTER_PORTRAITS[画像ID]` に指定します。配置の `displayHeight` は引き続き必須で、以下は任意です。

| 項目 | 指定内容 | 省略時 |
| --- | --- | --- |
| epPoints | 部位ID M/B1/B2/C/V/A → `{ x, y }`。部位ごとに省略可能 | 省略部位は同ファイルの `DEFAULT_PORTRAIT_EP_POINTS`（画面基準）。B1/B2はBの既定位置 |
| sigilPoint | `{ x, y }`。淫紋の中心位置 | 淫紋演出を表示しない |

個別に指定する `epPoints` / `sigilPoint` のx/yは両方必須で、画像左上を0,0、右下を1,1とする比率です。画像の実寸pxや画面座標ではありません。表示倍率・Offset・戦闘中の揺れや位置変化に追従します。文字列参照の立ち絵はこれらの位置も参照元と共有します。Bダメージのハート総数はB1/B2に同数ずつ分け、奇数時はB1を1個多くします。旧形式の `B` 座標はB1/B2の共通位置として互換表示します。チュートリアルなどで淫紋を出さない画像には `sigilPoint` を書かないでください。

未設定部位の既定位置は画像内ではなく、画面の立ち絵表示範囲を基準にします。Yは状態異常欄の下端から画面下端まで、Xの中央は立ち絵の基準X位置です。`DEFAULT_PORTRAIT_EP_POINTS` の比率で位置を決め、画像サイズ・倍率・Offset・揺れには追従しません。部位ごとに個別指定と既定位置を混在できます。

```ts
Example_normal_idle_1: {
  displayHeight: 700,
  epPoints: { M: { x: 0.48, y: 0.2 }, V: { x: 0.5, y: 0.66 } },
  sigilPoint: { x: 0.5, y: 0.6 },
},
```

ツールの「キャラクター立ち絵」→画像→「EP演出・淫紋の位置」でラジオボタンから対象を選び、**画像全体**の窓をクリックします。「B」はB1/B2、「C/V/A」はC・V・Aを同じ座標へまとめて設定し、その後に個別のラジオボタンで一部だけ上書きできます。右のゲーム画面にも位置マーカーが表示されます。未設定部位は画像全体の窓には表示せず、ゲーム画面側だけに既定位置を表示します。「淫紋位置を設定」をオフにすると淫紋位置を削除します。「選択部位を既定位置へ」は選択中の部位の上書きを削除し、淫紋を選択中なら淫紋を無効にします。

「EP演出・淫紋の位置」の便利機能は通常モード・部位指定モードの両方で使えます。

- **一つ上と同じにする**：`CHARACTER_PORTRAITS`の実装順で直前の立ち絵から、全EP部位と淫紋位置をプレビューへコピーします。検索による絞り込みは順序に影響しません。コピー元に編集中のプレビュー値があれば優先し、参照定義の場合は参照元の設定を使います。先頭項目では無効です。
- **設定値をコピー／設定値をペースト**：現在のプレビューの全EP部位と淫紋位置をツール内に保持し、別の立ち絵へ貼り付けます。コピーはページを再読み込みするまで保持します。未設定部位や淫紋なしもそのまま置き換えるため、貼り付け先にだけある指定は削除されます。倍率・Offsetはコピーしません。参照定義はコピーのみ可能で、変更する場合は参照元を編集してください。

どちらも本体・下書きへは即時保存しません。プレビューで確認して「プレビュー値を下書きへ反映」を押してください。

「部位指定モードへ」で画面を広く使う専用表示に切り替わります。左端に検索付きの項目一覧、その右に画像全体、右上は「移動・淫紋・M / B・B1・B2 / C/V/A・C・V・A」のラジオ選択と座標・淫紋有無、右下はゲーム画面と「実装値に戻す」です。一覧の幅は画像全体の窓を狭めて確保します。一覧のクリック・上下キーでモードを保ったまま別の立ち絵へ移動でき、項目選択時は一覧のスクロール位置を維持します（部位指定モードでは選択項目への自動スクロールはしません）。画像ごとの編集中の座標は保持されます。立ち絵以外の定義を選ぶと通常表示へ戻ります。画像はホイールでカーソル位置を中心に拡大縮小、右ドラッグで移動、「全体に合わせる」で表示倍率と移動をリセットできます。このズームは確認用で、保存するdisplayHeightや座標は変えません。左クリックで選択部位の座標を指定します。「移動」を選ぶと画像全体窓のカーソルが移動用になり、設定済みの座標マーカーを左ドラッグで動かせます。同じ座標の部位・淫紋はまとめて移動し、別の座標や未設定の部位は変更しません。移動範囲は画像内に制限し、ゲーム画面側のマーカーにも即時反映します。「通常モードへ」またはEscで戻れます。モード切り替えで編集中の座標は失われず、専用表示の下部からも「プレビュー値を下書きへ反映」を実行できます。


変更は画像ごとに一時保持されます。「プレビュー値を下書きへ反映」後、本体へ適用してください。「実装値に戻す」は配置と演出位置を本体の保存値へ戻します。ハートの大きさ・飛び方・淫紋の時間は [演出設定](../manual/presentation.md#epハートと立ち絵の淫紋) を参照してください。

### 戦闘中の立ち絵タッチ

戦闘中のタッチ対象には、その画像で明示した `epPoints` と `sigilPoint` だけを使います。`DEFAULT_PORTRAIT_EP_POINTS` へのフォールバックしかない画像・部位はタッチできません。Mより上の不透明部分は頭として扱い、Mの円形判定内はMを優先します。B1/B2はどちらもBタッチです。

判定半径や振動・沈み込み・淫紋の段階差は [portraitTouch.ts](../../src/data/portraitTouch.ts) の `PORTRAIT_TOUCH` で設定します。重なった範囲はポインターから近い座標を選び、完全な同距離は淫紋>M>B>C>V>A>頭の順です。タッチ可能な位置だけ指カーソルになります。淫紋・共通部位・頭の回数はそれぞれ戦闘開始時にリセットされ、部位の3回目以降は通常の快感値経路を通るため、ハート・台詞・絶頂処理も通常通り発生します。

未発情時は淫紋を3回タッチすると発情します。発情してからは3回目以降のタッチごとに欲情Lvが最大まで1段階ずつ上がります。発情が解除されると、未発情時の1回目から繰り返せます。

## カードの画像とレアリティ縁

[cardAppearance.ts](../../src/data/cardAppearance.ts) を編集します。画像は `assets/image/card/カードID_バトルID.png` に置きます。通常戦闘のバトルIDは `normal`、特殊戦闘は `EVENT_BATTLES` のIDです。画像ファイル名をソース内に指定する必要はありません。

`CARD_ARTWORK` はカードID → バトルID → 配置設定の順です。特殊戦闘用の画像があればその画像とそのバトルの配置を使い、なければ `normal` の画像と配置へ戻ります。両方の画像がなければ黒い背景のままです。配置未登録の画像も、画像中央・自動倍率で使えます。画像をまだ置かず、配置だけ先に登録してもエラーにはなりません。手札・山札・捨て札・拡大表示・報酬で同じ選択方法を使います。

別カードと画像・配置を共有する場合は、配置一覧の代わりに`CARD_ARTWORK`の登録キーを文字列で指定します。

```ts
rubOne: 'rubOneOut',
```

この場合は全戦闘区分で`rubOneOut`の画像と配置を使います。参照先のprologue画像がなければ、参照先のnormal画像・配置へ戻ります。カード名・効果・コスト・レアリティは参照しません。参照の連鎖も使用できますが、参照先の登録は必須で、循環参照はできません。参照元の設定変更は共有先にも反映され、画像ファイルのコピーは不要です。

### 引き抜く・排出の部位別画像

`CARD_ARTWORK_VARIANTS`に、画像を分けるカードIDと部位の配列を設定します。`pullout`と`purge`はV/A/Mのひな形があります。部位はカード追加元の状態異常（`purgeStatus`）の`epDamageParts`先頭から判定し、敵の現在状態が変わってもそのカードの追加元部位を使います。

| 配置キー（CARD_ARTWORK内） | 引き抜くの画像例 | 排出の画像例 |
| --- | --- | --- |
| normalV / normalA / normalM | pulloutV_normal.png / pulloutA_normal.png / pulloutM_normal.png | purgeV_normal.png / purgeA_normal.png / purgeM_normal.png |
| prologueV / prologueA / prologueM | pulloutV_prologue.png / pulloutA_prologue.png / pulloutM_prologue.png | purgeV_prologue.png / purgeA_prologue.png / purgeM_prologue.png |
| normal / prologue | pullout_normal.png / pullout_prologue.png | purge_normal.png / purge_prologue.png |

同じ戦闘区分で「該当部位 → 部位なし共通画像 → VARIANTSの配列順の他部位画像」を探し、見つからなければnormalでも同じ順に探します。部位が指定されていない一覧等では共通画像から探します。例：A用・共通画像がなくV用だけあれば、V用画像と`prologueV`の配置を使います。どの画像もなければ背景のみです。配置項目は全て任意で、実際に採用された画像の配置キーが未登録なら画像中央・自動倍率を使います。

ツールの戦闘区分・部位プルダウンで各配置を編集できます。選択した画像が未配置なら配置だけ準備でき、ゲームで使う代替画像・配置キーを案内します。参照カードのプレビューでは代替選択も反映します。

カードIDは `CARD_DEFINITIONS` の登録キーです。例えば `crescentSlash` の通常戦闘画像は `crescentSlash_normal.png` です。

~~~ts
exampleCard: {
  normal: { offsetX: 0, offsetY: 0, rotation: 0 },
  prologue: { focusX: 500, focusY: 500, scale: 0.25, rotation: 0 },
},
~~~

| 画像設定項目 | 必須 | 意味・省略時 |
| --- | --- | --- |
| focusX / focusY | 任意 | カード中心に合わせる元画像上の座標px。左上原点。省略した軸は画像中央 |
| scale | 任意 | 元画像pxに対する等倍カード内の倍率。正の数。省略時は画像領域を覆う倍率 |
| offsetX / offsetY | 任意 | 中央からの位置補正px。反転前の右／下が正。省略時0。flipX時は描画上のoffsetXだけ符号反転 |
| rotation | 任意 | focus位置を中心とした時計回りの回転角度。度。省略時0。現在の切り抜きを左右反転する際は符号も反転 |
| flipX | 任意 | 左右反転の真偽値。省略時false。描画時は画像のX軸とoffsetXを反転。現在の切り抜きをカード中心で鏡映するにはrotationの符号も反転する。位置・focus・scaleの設定値は保持 |
| edgeMode | 任意 | 縮小ぼかし（`shrink`、既定）は画像の端を背景色になじませる。拡散ぼかし（`diffuse`）は端の色を余白いっぱいに広げ、離れるほどぼかす。 |
| edgeFade | 任意 | 画像四辺を背景になじませる幅。等倍カード内px、非負。0で境界のぼかしのみ無効。拡散背景は残る。省略時CARD_FRAME.imageEdgeFade |

画像は外枠飾りの内側全体に配置され、名前欄・説明欄はその上に重なります。画像は枠内に切り抜かれ、倍率や回転で余った部分には、縮小ぼかしでは枠内の背景色、拡散ぼかしでは画像の縁から広がる色が表示されます。画像は表示時に読み込み、同じ配置は加工済みテクスチャを再利用します。新規ファイル追加後は開発サーバーの再読み込み／配布ビルドが必要です。

### 編集ツールでの配置調整

「最新の情報に更新」後、「カード画像・レアリティ縁」タブ → `CARD_ARTWORK` → カードIDを選択します。カード編集タブの「カード画像の配置へ」からも移動できます。プレビューの戦闘区分を選び、中央に配置したカードの左の縦つまみで画像サイズ、パネル幅に広げた下のつまみで0.1度刻みの回転、画像のドラッグで左右・上下位置を調整します。基準座標・倍率・回転・ぼかし幅は数値欄でも入力できます。つまみと数値欄は連動し、自動倍率の画像も現在の表示倍率を起点に調整できます。空欄は省略時の値です。名前・説明欄の重ね表示は切り替え可能で、文字のみ簡略表示です。画像の配置・切り抜き・端のぼかしは本体と同じ処理です。

「左右反転」はflipXと回転角の符号を同時に切り替えます。例えばrotation: 4は-4になり、offsetX・offsetY・focusX・focusY・scaleは変わりません。枠・名前欄・説明欄はそのままで、カード中心の縦軸を基準に現在の画像の切り抜きが左右反転します。反転後もドラッグはマウスと同じ方向へ動きます。フォームやTS欄で直接flipXを変更する場合は、必要に応じてrotationの符号も変更してください。

「画像・配置を参照する」で参照先を選択できます。参照中の配置プレビューは読み取り専用です。画像下の参照元リンクから編集先へ移動してください。「参照をやめて個別配置を設定」は参照元の配置をコピーしますが、その後は自分のカードIDの画像ファイルが必要です。未登録・循環参照は本体適用前に検出します。

「プレビュー値を下書きへ反映」で編集した戦闘区分をまとめて下書き保存し、「本体へ適用・ビルド」で本体へ適用します。プレビュー内の調整だけでは本体を書き換えません。選んだ戦闘用の画像がない時、プレビューは黒地と不足ファイル名を表示します。フォームやTS欄を変更した後は「下書きから再読込」で読み直してください。この操作やカード／タブの移動では、まだ下書きへ反映していないプレビュー調整は破棄されます。「この画像の下書きを破棄」は、選択した画像だけを下書き開始前の配置に戻します。

`CARD_FRAME` の全項目は必須です。`cornerRadius` は角丸半径px、`rimWidth` は四辺共通の縁幅px、`decorationWidth` は内側飾りの線幅px（いずれも非負、カードの半寸法未満）。`background` は背景色0xRRGGBB、`imageEdgeFade` は既定ぼかし幅px（非負）、`textureResolution` は画像・枠の内部描画倍率（正の整数、文字解像度とは独立）です。

`CARD_RARITY_FINISH` は `Rarity` の全種類が必須です。各項目の `base`・`shadow`・`highlight` は必須の数値色0xRRGGBB。斜め方向の濃淡で金属の光沢を表し、同色なら単色になります。

## 状態異常アイコン

画像は`assets/image/icon/Status/状態異常ID.png`に置きます。IDは[statuses.ts](../../src/data/statuses.ts)の`STATUS_DESCRIPTIONS`のキー（大文字小文字も一致）です。パスの登録は不要で、プレイヤー・敵・チュートリアルTipsの強調表示に共通で使います。画像は必要時に読み込み、縦横比を保って従来のアイコン枠内へ収めます。個数は画像の有無にかかわらず右端をアイコン右端に揃え、上方向にだけ半分はみ出して表示します。スタック数は2以上で「×個数」、残りターンは1から「T個数」です。durationTurnsが数値または `'stacks'` の状態、またはconsumeEachTurnが1でallWhileEnergy消費を持たない状態をターン制と判定します。数値上限はmaxDisplayedStacks、Tips・選択範囲は従来通りです。

各定義の`iconText`直前にある`アイコン画像: … / デザイン案: （ここに記入）`コメントを、画像制作の指示欄として編集できます。感度の開発レベルは`defineSensitivityStatuses`で生成されるため、その`iconText`直前に全画像名の記入欄があります。IDは`ASensitivityLv1`〜`ASensitivityLv6`のように部位（A/B/C/V/M）とLv（1〜6）の組合せで、`SensitivityLevel`自体は画像IDではありません。

画像の共有は、共有先の状態定義に任意項目`iconImage: '参照元の状態異常ID'`を追加します。例えば`Hunger`に`iconImage: 'Starvation'`を置くと`Starvation.png`を使います。参照するのは画像だけで、名称・説明・スタック数・代替表示は共有先自身の定義を使います。参照の連鎖も可能です。循環・未登録IDは不正な設定としてツールで検出し、本体では代替表示へ戻します。

画像が存在しない場合や読み込みに失敗した場合は、その状態自身の`iconText`・`iconColor`で表示します。これらも省略されていれば既存の代替文字・色を使います。画像未配置はエラーではありません。画像追加後は開発画面を再読み込みしてください。配布版へ反映する場合は再ビルドが必要です。

編集ツールでは`iconImage`を状態異常IDのプルダウンで指定し、「定義へ移動」で参照先を確認できます。生成される開発レベルIDも候補に含みます（移動先は生成を含む`STATUS_DESCRIPTIONS`）。画像の見た目は本体で確認します。

## レリックアイコン

画像は`assets/image/icon/Relic/レリックID.png`に置きます。レリックIDは[relics.ts](../../src/data/relics.ts)の`RELIC_DEFINITIONS`登録キーです。状態異常は`assets/image/icon/Status`に分かれているため、同名IDでも画像が衝突しません。フォルダ名の大文字小文字も合わせてください。

状態異常と同じく、`iconText`直前のコメントに画像名とデザイン案の記入欄があります。`iconImage: '参照元レリックのid'`で別レリックの画像を共有できます。状態異常への参照はできません。参照の連鎖は可能ですが、未登録ID・循環参照は不正です。ツールではレリックIDの選択と参照先への移動、適用前の検証に対応しています。

`iconText`・`iconColor`はいずれも任意で、画像がない／読み込めない時の代替文字・背景色です。`iconText`は文字列または`l('英語', '日本語')`、`iconColor`は0xRRGGBBの数値を指定します。省略時は名前の先頭文字と共通の既定色です。画像参照中でも代替表示は参照先ではなく自身の設定を使います。戦闘HUD、報酬画面の所持一覧と獲得候補は同じ画像・文字・色を使います。`counter`が設定されている場合は画像に重ねて表示します。画像未配置・読込失敗の扱いと素材追加後の再読み込みは状態異常と同じです。

### アイコン共通の見た目

[ui.ts](../../src/data/ui.ts)の`ICON_APPEARANCE`を編集します。`Status`・`Relic`ごとの`fallbackColor`は代替背景色、`borderColor`は枠色（0xRRGGBB）、`borderAlpha`は枠の不透明度（0〜1）、`fontSize`・`compactFontSize`は文字サイズpxです。画像読み込み中は個数表示も含めて何も表示しません。画像ファイルが存在しない、または読み込みに失敗したと確定した場合だけ代替表示に切り替え、個別の`iconColor`を優先します。画像を表示したら背景・枠は隠し、レリック画像には`relicGlow`の輪郭発光を付けます。`iconText`は状態異常でも日英テキストを指定できます。

共通の`borderWidth`は枠線幅px、`textColor`・`imageCountStrokeColor`はCSS色、`imageCountStrokeWidth`は画像上の数値の縁取り幅pxです。`fallbackTextLength`・`compactCountThreshold`・`maxDisplayedStacks`は非負整数で、それぞれ省略文字の文字数、文字サイズを小さくするスタック閾値、数値表示上限です。`relicCounter`は中心からの配置補正pxと文字サイズpx・文字色・背景色（CSS色）を設定します。`relicRewardSize`・`relicRewardFontSize`は報酬候補の画像枠サイズと文字サイズpxです。サイズと線幅は非負です。この定数内の項目は全て必須です。

`statusCounter`の`offsetX`・`offsetY`はアイコン右上からの補正px（負数可）、`fontSize`は文字サイズpx、`stackPrefix`・`turnPrefix`は個数・ターンの接頭辞です。`relicGlow.color`は0xRRGGBB、`spread`は通常アイコン表示時の発光距離px（拡大・縮小に追従）（0で無効、有効時は整数へ四捨五入し最小1px）、`angularSamples`は全周の計算方向数（8以上、4の倍数へ切上げ。増やすほど初回の発光画像生成の負荷が増加。描画中の計算量は不変）、`idleStrength`は常時の強度、`activeStrength`は効果発動中の発光ピークの強度（どちらも0以上、0で無発光）です。全項目必須です。画像の輪郭の外側だけに適用し、個数文字や入力用の矩形は発光しません。発動時は拡大を完了してから発光を強め、常時の強さへ戻した後に縮小します。同じイベントで発動条件を満たしたレリックは一度に演出します。戦闘・報酬画面で共通です。画像・表示サイズ・発光設定ごとに小さい発光画像を一度生成して共有し、描画中は不透明度だけを変えます。WebGL・Canvasの両方で表示します。

同じファイルの`ICON_HUD_LAYOUT`で横の隙間`gap`（px、状態異常・レリック共通）、状態異常の列数`statusColumns`（1以上の整数）、行の隙間`statusRowGap`（px）、敵状態アイコンの大きさ`enemyStatusSize`（px）を設定します。全項目必須です。列数を超えると下の行へ折り返します。プレイヤーの開始位置・サイズは`PLAYER_STATUS_HUD_LAYOUT`、レリックは`RELIC_HUD_LAYOUT`を使います。プレイヤー立ち絵の基準位置は折り返しで変動しません。

`relicActivation`は発動演出の設定です。`scale`は1以上の拡大倍率、`growDuration`・`glowRiseDuration`・`glowHoldDuration`・`glowFadeDuration`・`shrinkDuration`は拡大・発光上昇・発光維持・減光・縮小の時間ms（0以上）。全項目必須でCtrl早送りに対応します。演出は戦闘処理と並行して再生し、効果の適用は演出終了を待ちません。演出中の再発動はサイズを維持して現在の発光を終了し、発光を再開します。拡大・縮小途中なら現在のサイズから拡大を完了し、最後の発光が終了してから縮小します。効果の適用順は維持し、条件・確率・対象の判定を通り、効果が実際に成立した時点で演出します。演出専用の再抽選は行わず、同一発動イベント内の同一レリックは一度だけ拡大・発光します。

## スプライトシート

### 敵の待機スプライトの補正

下級兵やマシンのように、動くたびに同じ布・金属の色がちらつく素材に使います。スライム・媚毒スライム・スライム群生体は元画像を採用しています。半透明のコアや液体を描き込んだ素材は、画像上のアルファ値が高くても、色を均すと内部の立体感が崩れるためです。

リポジトリ直下から [stabilize-enemy-sprite.mjs](../../tools/artwork/stabilize-enemy-sprite.mjs) に未補正PNG・新しい出力先・補正方法を渡します。対象は1コマ200×200、横4×縦4の16コマです。生成済みのPNGは別名で保管し、再調整するときも未補正の原画を入力にします。

~~~powershell
node tools/artwork/stabilize-enemy-sprite.mjs .codex-work/original/Sprite/grunt_charm.png .codex-work/review/grunt_charm.png grunt-sword
~~~

| 補正方法 | 採用素材 | 処理 |
| --- | --- | --- |
| `color`（省略時） | 通常の下級兵 | 4×4ピクセルごとに他のコマの前後左右3px以内で似た絵柄を探し、色と輪郭の近い画素を使ってRGBを均す。全コマを通して変化の小さい面は共通色へ寄せる。透明度は保持する。 |
| `grunt-sword` | 誘惑時の下級兵 | 色補正後、足と離れた剣を各コマの不透明画素から抽出する。全コマで剣が占めた範囲に縁の1pxを加え、先頭コマの絵と透明部分を丸ごと写す。隣のコマから頭上に混入した剣の欠片も除く。 |
| `machine-base` | 鬼イかせマシン | 色補正後、土台は先頭コマに固定する。中央の可動軸を避け、軸と台座の継ぎ目だけを段階的に混ぜる。 |

採用時の3枚の原画はGitの `3dcb695` にあります。再現用に取り出すには次を実行し、上の例のファイル名と補正方法を表に合わせて変更します。新しい敵では、床に落ちた独立した物体には剣の方式、動く部品と接する固定物には土台の方式を参考に、その原画に合わせてマスクを定義します。

~~~powershell
New-Item -ItemType Directory -Force .codex-work/original | Out-Null
git archive -o .codex-work/original/enemies.zip 3dcb695 -- Sprite/grunt_idle.png Sprite/grunt_charm.png Sprite/orgasm_machine_idle.png
Expand-Archive .codex-work/original/enemies.zip .codex-work/original -Force
~~~

採用前には、元と補正後を同じコマ・同じ速度（現行は1コマ120ms）で比較します。固定した箇所は全16コマでRGBAが一致し、隣り合う手足・可動軸の動きは残ることを確認します。採用したPNGを `assets/sprite/` に入れ、全コマでアルファ値が8を超える範囲を再測定して、変化があれば `opaqueBounds` も更新します。

### シートの登録

敵は [enemySprites.ts](../../src/data/enemySprites.ts) のENEMY_SPRITES、演出は [sprites.ts](../../src/data/sprites.ts) のEFFECT_SPRITES、UI素材はUI_SPRITESです。共通のSpriteDefinitionを使います。

| 項目 | 必須 | 意味・単位 |
| --- | --- | --- |
| textureKey / animationKey | 必須 | 素材全体で衝突しない登録キー |
| source | 必須 | Viteで解決可能な画像URL。既存のnew URL記法を踏襲 |
| frameWidth / frameHeight | 必須 | シート内1コマのpx。正の整数 |
| frameCount | 必須 | 使うコマ数。左上から行順。シートのコマ総数以下 |
| frameRate | 必須 | fps、正の数 |
| displayWidth / displayHeight | 必須 | ゲーム内の表示px。両方指定、元の比率と違えば変形 |
| repeat | 任意 | 追加の再生回数。省略／0は1回、-1は無限 |

sourceの例：new URL('../../assets/sprite/example.png', import.meta.url).href。OS上の絶対パスは登録せず、バンドルされる素材パスを使います。敵用sprite(...)ヘルパーは共通シート値を補完します。違う仕様の素材は戻り値を上書きするか全項目を定義します。

### 敵固有設定

opaqueBoundsは必須で、left/right/top/bottom全てを**1フレーム内の座標**で指定します。全コマの不透明部分を含む外接範囲で、左右上下端を含みます。画像変更時は範囲も再測定してください。bodyOffsetY（px、省略0）、attackAnimationTimeScale（攻撃時速度倍率、省略時は速度変更なし）は任意です。

ゲーム実行中に全コマを走査しません。開発時に透明度alpha>8を基準として測定し、定数として保存します。素材チェッカーで設定を確認できます。

敵定義のspriteはENEMY_SPRITESキー。spriteRulesはsprite必須、conditionsとintentIds任意の配列です。両方あれば両方で絞り込み、先頭から成立する差し替えを使います。未成立なら通常spriteへ戻ります。

名前・バー・状態欄・予告・影は不透明範囲に合わせます。クリック範囲だけは行動予告上端～EPバー（なければHPバー）下端、幅は不透明範囲とHPバーの大きい方へ拡張します。画像の透明余白や敵列全体の幅ではありません。レティクルはダメージ振動から独立します。

### 攻撃属性への割り当て

DAMAGE_SPRITE_EFFECTS[AttackAttribute]のspriteIdsはEFFECT_SPRITESキー配列です。必須はspriteIds、depth、alpha、finish。finish内部はduration(ms)、scaleMultiplier、alpha、ease全て必須。

任意のuniqueSpritesをtrueにすると、一回の同時発生内で同じ素材を選ばず、個数も候補の種類数を上限にします。省略時falseです。blackLove属性はこの設定で素材を重複させずにダメージ量に応じた個数を再生します。

任意のcountはamountPerSprite・max、scatterはx・y、motionはdistanceRatio・verticalRatio・duration・easeをそれぞれ全て指定します。距離比率は表示寸法に対する比率。alphaは0～1、easeはPhaserのイージング名です。有限演出には無限ループ素材を割り当てないでください。

UI_SPRITESへ追加しただけでは画面に置かれません。再生するUI側からの呼び出しが別途必要です。

## プレイヤー立ち絵の登録と配置

素材はassets/image/characterへ置きます。[characterPortraits.ts](../../src/data/characterPortraits.ts) のCHARACTER_PORTRAITSは**拡張子なしファイル名**がキー。値は配置オブジェクトまたは別キーを指す文字列です。

~~~ts
Succubus_normal_idle_1: { displayHeight: 700, offsetX: 0, offsetY: 0 },
Succubus_Death_1: 'Succubus_prologue_Starvation_EPdamage_1',
~~~

例の数値は現在の設定値の指定ではありません。

| 項目 | 必須 | 意味 |
| --- | --- | --- |
| displayHeight | 配置オブジェクトで必須 | 共通倍率1での高さpx。幅は元画像の縦横比から計算 |
| offsetX / offsetY | 任意、省略0 | 画像中心X／画像上端Yの補正。表示倍率を掛ける前の座標 |

通常の基準はプレイヤーの中心X、PLAYER_STATUS_HUD_LAYOUTのアイコン下端Y。共通倍率はplayer.tsのPLAYER_PORTRAIT.battleScale。上端基準で拡大します。ダメージ演出の発生位置は画像配置から独立しています。

未登録でも検出されたファイルにはDEFAULT_CHARACTER_PLACEMENTが使われます。この定数は新規追加時の既定値にも使います。登録済みオブジェクトの必須displayHeightを省略するための定数ではありません。

文字列参照は画像・配置を共有します。配置を変えるなら参照元を編集します。多段参照可、循環・存在しない参照は禁止。同じ画像をコピーせず別条件に対応できます。

CHARACTER_IMAGE_DIRECTORYとCHARACTER_IMAGE_EXTENSIONはパスの共通部分です。ただし素材列挙のVite globは静的記述のため、フォルダや拡張子を変える際はportraitAssets.tsとツールの列挙対象も併せて変更します。

## 自動選択のファイル名

基本形は PlayerID_区分_要因_要因_No.png。区分はnormalまたはイベント戦闘ID。区分を省いた名前は共通候補です。Noは1以上の整数のバリエーション番号。要因IDにアンダーバーがあっても辞書で解析しますが、複数に解釈できる命名・同タグ重複・idleとイベントタグの同居は無効です。PlayerIDはPLAYER_DEFINITION.idと一致させます。

要因は [portraitFactors.ts](../../src/data/portraitFactors.ts) のPORTRAIT_FACTORSで有効化します。複数要因はANDです。idleはその区分の通常画像として使用します。

| 分類（type） | 登録値（factors）の参照先・有効な間 |
| --- | --- |
| states | DeathはHPが0以下。他はplayerStates.tsの共通状態。初期設定では共通状態のうちDesireを使用。Desiregte3のように段階も指定可能 |
| statuses | STATUS_DESCRIPTIONSのID。所持中／数量閾値成立中 |
| connections | hasInserted / hasIntruded。生存敵の誰かとの該当接続中 |
| relics | RELIC_DEFINITIONSのID。所持中 |
| events | PortraitEvent。HPdamage、EPdamage、orgasm、AftershockBreathの処理解決中 |
| cards | CARD_DEFINITIONSのID。そのターン最後に使用したカード。次カード使用／次ターンで解除 |
| percentComparisons | HP / EP / EPReserve（快感値下限）。ファイル名に比較条件を後付け |
| interactions | hover。不透明部分へのマウスホバー。前面UIは貫通しない |

`priority` と `ThresholdOrder` を指定します。**priorityの上のグループほど優先し、各グループのfactorsは先頭ほど優先します。** 各グループには分類を示す `type` と要因の配列 `factors` が必要です。同じ分類は複数箇所に分けられます。例えば快楽渇望までの状態異常を接続より上に、快楽焦燥以下を接続より下に置けます。使わない分類は省略できます。

デバッグモードでは戦闘画面右上の設定ボタンの左に、上段に参照先のPNG名、下段に選択された立ち絵の要因が表示されます。画像を共有している場合、下段は参照元の条件です。

EPdamageは攻撃開始からバー・振動・絶頂解決まで、絶頂は最大EP到達から下限へ戻るまで。AftershockBreathは対応triggerにportraitEventを指定した処理全体です。上位の成立要因に対応画像があれば割り込み、解消後はまだ成立している以前の候補へ戻ります。候補がない要因だけで画像を消すことはありません。

Aftershocksの所持・個数条件で表示されている立ち絵は、ターン開始時のAftershocks消費演出中、消費前の個数で判定を維持します。例：`Aftershocksgte5`（`Aftershocks_gte5`も同じ）は演出中に5未満になっても、その理由では切り替わりません。全消費演出終了後に現在の個数で再判定します。追加設定は不要です。AftershockBreathなど他の要因は通常の優先順位に従います。

### 閾値の名前

- Aftershocksgte5 または Aftershocks_gte5：その状態のスタック／残りターンが5以上。statusesグループにはAftershocksだけを登録。
- EPgte50per または EP_gte50：現在EPが有効最大EPの50%以上。perは省略可能ですが数値は常に百分率。
- EPReservegte50per または EPReserve_gte50：快感値下限が有効最大EPの50%以上。現在EPとは別の値です。
- HP、EP、EPReserve共にgt / gte / lt / lteを使用。eqは非対応。小数の閾値も指定できます。
- Aftershocksだけなら所持の有無。HP・EP・EPReserveだけには閾値がないので、有効な割合条件になりません。
- 状態閾値は状態を所持していることも必要。状態がないときのlte0判定には使いません。

ThresholdOrderは同じ要因・同じ方向の閾値同士でstricter（厳しい条件）／looser（緩い条件）を優先します。上位カテゴリを覆すものではありません。

同条件・同区分に複数番号があればランダムで選び、候補が複数なら直前と同じ画像を避けます。割り込みから戻る際は以前の画像を復帰させます。現在イベント区分の成立候補がなければnormalへ戻します。現在区分のidleが成立する場合、normal側のイベント画像へはフォールバックしません。その後、区分なし共通候補と条件優先度で比較し、同条件なら区分候補を優先します。

### 同じ条件のファイル名を発動順で選び分ける

同じプレイヤー・区分・条件集合で、タグの並び順だけが違う画像（文字列参照も含む）がある場合、先に有効になった条件が前にある候補を優先します。番号は順序判定に含みません。

- `Succubus_prologue_Starvation_rubOneOut_Horny_1`：カード使用後、その効果などでHornyになった場合。
- `Succubus_prologue_Starvation_Horny_rubOneOut_1`：Hornyになってからカードを使った場合。

片方だけなら発動順を問わず使用します。通常の条件優先順位を決めてから同条件内の順序を比較するため、上位の状態異常やイベントへの割り込みを妨げません。全順列を用意する必要はなく、一致する順序がない場合は前後関係の逆転が最も少ない候補を使います。同点の候補・番号違いは従来の抽選と復帰履歴に従います。

戦闘開始時など同じ更新で有効になった条件同士は同時扱いです。一度無効になり再び有効になった条件は新しい発動として扱います。カードは同じカードの再使用でも使用開始時点で順番を更新し、次ターンでは従来どおりカード条件が消えます。`CHARACTER_PORTRAIT_CARD_ALIASES`も適用され、rubOne使用はrubOneOutタグの新しい発動になります。スタック増加で所持が続いているだけなら所持タグの順番は維持し、閾値タグは条件が成立した時点を使います。

追加設定は不要です。ツールの配置プレビューは選択画像を直接表示するため、戦闘中の発動順判定は行いません。順序候補の先読みでは同条件の順序違いも含め、実際の発動前にどちらの画像も準備します。

### ホバー・切り替え・素材追加

hover切り替え中は切り替え前と後の画像の当たり判定を保持し、両方から離れて解除します。安定待ち時間はPLAYER_PORTRAIT_HOVER.delayMs。待機後の切り替え時間はPLAYER_PORTRAIT_RENDERING.transitionDuration。新画像を前半でフェードインし、後半で旧画像をフェードアウトします。

画像一覧はビルド時にViteから取得します。開発中に素材を追加したらツールを更新し、配布版には再ビルドが必要です。ランタイムにOSフォルダを監視する仕組みではありません。命名しただけで新しい要因の評価器が増えるわけではなく、新しい要因種別には型・選択器・ツールの対応が必要です。

## 画像追加時の読み込み範囲

戦闘開始時の立ち絵は、現在のプレイヤー・戦闘区分・状態異常・レリック・HP/EPから選ばれる条件集合と、そのhover候補だけを先読みします。番号違いのランダム候補が同じ集合に複数ある場合は一緒に読み込みます。他の状態の立ち絵は必要になるまで読み込みません。normalや区分なし共通画像は、実際に選択候補になったときだけ対象になります。別名参照の参照元も同じ仕組みで扱います。

敵ターンに入る際と敵行動の実行直前、カード使用が成立した際に、ダメージ演出・状態付与等の効果から候補を先読みします。HP/EP割合の変化は実際にダメージや快感値を与えたとき、回復時、数値設定時に判定します。複雑な条件・連鎖効果などで予測できなかった場合も、切替時に必要な画像を読み込みます。待機中は前の立ち絵を残し、完了後に既存のフェードで切り替えます。待機中に要因が解消した画像へ遅れて切り替わることはありません。初めての画像は環境によって表示開始が遅れることがあります。

敵画像は、実際に登場する敵のspriteとspriteRulesで指定した差分のみを読み込みます。新しい敵をデバッグ追加するときも、読み込み完了後に表示されます。背景は現在の戦闘で選ばれた画像、会話は対象のCONVERSATIONS IDに含まれる背景・立ち絵のみが対象です。戦闘中の会話はbattleStartConversationIdとbeforeDrawEventsに指定されたIDを先読みします。共通の攻撃エフェクト・UIスプライトは戦闘用に先読みします。

同じ画像・別名参照はテクスチャキーで共有されます。読み込み済み素材はゲームを閉じるまで再利用するため、再戦や再訪では再読み込みを省略します。フォルダへのファイル追加だけで無関係な戦闘の全画像読み込みが増えることはありませんが、その場で必要になる条件集合やランダム候補を増やした場合は、対応する場面の読み込み量が増えます。

### カード条件をまとめて共有する立ち絵

`characterPortraits.ts`の`CHARACTER_PORTRAIT_CARD_ALIASES`に、`rubOne: 'rubOneOut'`のように「使用カードID: 立ち絵側のカードID」を登録できます。各組は任意で、未登録カードは自身のIDを使います。左右とも立ち絵の`cards`グループへ登録してください。参照の連鎖・循環は不可です。

この例では`rubOne`使用中も、ファイル名に`rubOneOut`が入った立ち絵を選択します。全プレイヤー・戦闘区分・状態異常・hover・ダメージ中・番号違いに共通で適用されます。`CHARACTER_PORTRAITS`には`rubOneOut`側の画像と配置だけを書けばよく、組み合わせごとの`rubOne`参照行や画像コピーは不要です。優先度は参照先カードの立ち絵の`cards`グループ内の位置を使います。カード自体の効果・履歴は変更しません。

ツールでは「キャラクター立ち絵」タブの`CHARACTER_PORTRAIT_CARD_ALIASES`で編集します。項目名が使用カードID、値は参照先カードの選択肢です。配置プレビューと位置調整は`CHARACTER_PORTRAITS`の参照先画像で行います。この設定はカード条件の読み替えであり、会話のportraitに指定する架空の画像IDは生成しません。画像名単位の文字列参照は引き続き使用できます。

## 高解像度のUI画像

状態異常・レリックのID解決と共有設定は既存のHD画像を基準にします。フルHD用に同じファイル名で `assets/image/icon/fhd/Status/`、`assets/image/icon/fhd/Relic/` に追加できます。Clickとheartの連番画像は `assets/image/ui/fhd/` に置きます。全て任意で、同名の画像がなければHD用を使います。縦横比と余白の割合を保ち、標準は元画像の1.5倍、レリックは演出拡大用に2倍で書き出します。[再生成方法](../../tools/icon-design/README.md)も参照してください。


---

元ファイル: `docs/manual/presentation.md`

# UI・演出・入力設定

[目次](../manual/README.md) / [全設定パス](../manual/reference-config.md)

## 描画解像度

タイトル、Extra、戦闘、報酬、敗北イベントの「設定」→「音量・画面設定」→「描画解像度」でHD（1280×720）とフルHD（1920×1080）を切り替えます。Windows版はゲーム再起動、ブラウザ版はページ再読み込みで反映されます。進行中は先にセーブしてください。ウインドウの大きさは変わりません。

[ユーザー設定](../../src/models/userSettings.ts)の保存項目 `renderResolution` は任意です。`hd`、`fhd` のいずれかを取り、初回起動時や旧版で設定がない場合、未対応の値の場合はフルHDになります。保存済みのHD設定は維持します。ランのセーブとは独立しています。[描画倍率](../../src/models/renderResolution.ts)は起動時に確定し、その後の設定操作で表示中のテクスチャを置き換えることはありません。

[座標系](../../src/ui/layout.ts)は両モードとも1280×720です。位置、当たり判定、文字サイズ、演出の距離はこの座標で設定します。Phaserのpointer.x、pointer.y、押下位置を直接使う場合だけ logical() で変換します。標準ヒットテストが渡すローカル座標とドラッグ座標は既に変換済みです。

## 共通設定

この章の定数オブジェクトは共通設定です。特記のない数値時間はms、座標と寸法はゲーム画面内px、alphaは0透明～1不透明、数値色は0xRRGGBB、文字列色は#RRGGBBです。現在の値は各ソースを正本とします。

## EPハートと立ち絵の淫紋

[epPresentation.ts](../../src/data/epPresentation.ts) を編集します。ツールでは「EPハート・立ち絵淫紋演出」タブです。

### 戦闘立ち絵に付着する素材

`assets/image/overlay` に透過PNGを `slime_blue_6.png` のような「素材名_連番.png」で追加すると、同じ素材の抽選に加わります。各立ち絵の部位座標を使い、BはB1とB2の間から位置を選びます。

各部位に残っている直近の画像を避け、同時に付着する部位には異なる画像を割り当てます。素材数の都合で両方を満たせない場合は、同じ部位での連続を避ける方を優先します。素材が1枚だけの場合も付着します。

| 設定 | 指定内容 |
| --- | --- |
| `PORTRAIT_OVERLAY_RULES[].material` | 必須。連番と拡張子を除いた素材名 |
| `trigger` | 必須。`enemyHit` は敵の攻撃でプレイヤーが快感値を受けた部位。`enemyOrgasm` は絶頂の原因となった行動が狙った部位（最終ダメージ0を含む）。部位がなければその敵の接続部位を使う。`statusDamageOrgasm` は指定した状態異常の快感値でプレイヤーが絶頂した部位 |
| `enemyIds`、`trait` | 任意。敵IDのリストと敵属性。両方を指定すると両条件に合う敵に適用 |
| `statuses` | `statusDamageOrgasm` では必須。原因になる状態異常IDの配列。付着は各IDにつき1ターンに1枚まで。同じIDで複数のルールが一致した場合は先頭を使用 |
| `excludeByPart` | 任意。部位ごとに抽選から外す画像の連番。通常スライム2色は `SLIME_OVERLAY_EXCLUSIONS` を共有する。部位を省略すると全画像が候補 |
| `anchorY` | 任意。素材の上端を0、下端を1として部位に重ねる高さを指定。省略時は部位別の共通値 |
| `unconnectedMOffsetRatio` | 任意。`enemyOrgasm` で攻撃部位も接続部位もないとき、Mからの距離（立ち絵表示高比）。左右の水平から斜め上45度までの範囲に、通常サイズで付着。省略するとこの場合は付着しない |
| `heightRatio`、`fade` | 必須。立ち絵の表示高に対する素材の高さの比率とフェード方向。`topDown` は上から下、`centerOut` は中心から外側 |
| `PORTRAIT_OVERLAY_STYLE` | `turns` は寿命、`maxMarks` は表示上限、`fadeMs` は各変化の時間、`opacity` は濃さ。`spreadRatio` はM以外の位置のばらつき。通常のMは指定座標に固定。部位に重ねる素材内の高さはBが `bAnchorY`、ほかは `anchorY`（上端0～下端1） |

`PORTRAIT_OVERLAY_STYLE.partScale` の M・B・C・V・A には、それぞれ正の倍率を設定します。素材の縦横比を保ち、例えば M を 0.5 にすると、その部位の素材だけ縦横とも半分になります。

付着した素材と位置のばらつきは戦闘セーブに含まれ、立ち絵を切り替えると同じ部位へ追従します。ホバーなどで立ち絵が変わると、元の立ち絵に付いた汚れを残したまま、新しい立ち絵とその汚れが一緒にフェードインします。その後、元の立ち絵と汚れが一緒にフェードアウトします。

同じランでは付着画像と位置を次の戦闘に引き継ぎ、次戦の1ターン目で1ターン経過として扱います。報酬画面やセーブのロードでは経過しません。付着直後と次のプレイヤーターンは最大濃度を保ち、2回目のターン開始から段階的に薄くなります。`turns` が5なら5回目のターン開始で消えます。1を指定した場合も、次のターンは最大濃度を保ち、2回目に消えます。

`EP_HEART_EFFECT` は全項目必須です。

| 項目 | 意味・制約 |
| --- | --- |
| imageSources | 静止画像URLの配列。1粒ごとにランダム選択。1件以上必須。素材を配布に含める場合は `new URL('../../assets/image/ui/画像.png', import.meta.url).href` と記述 |
| size / burstRadius | ハート画像全体の表示幅（高さは縦横比を維持）・放射距離px。sizeは正数、burstRadiusは0以上 |
| singlePartMaxCount | 1部位から一度に出すハートの最大個数。敵への快感値付与にも適用。0以上の整数、0で非表示 |
| multiPartMaxCount | 2部位以上から同時に出す場合の各部位の最大個数。0以上の整数、0で非表示。同じ座標でも部位が異なれば複数部位として扱う |
| fanAngle | 真上中心の扇の開き角度（0～180度）。粒ごとに方向を分散 |
| curveHeight | 吸収軌道の膨らみpx（0以上） |
| burstEndVariation | 放射終了時点の粒ごとの差。0以上、burstEnd未満、burstEndとの和は0.8以下 |
| burstEnd | ハート移動時間に対する放射終了の割合。`0 < burstEnd <= 0.8` |
| travelDuration | ハート移動時間ms（正数）。EPバーの表示もこの時間だけ遅らせる |
| depth | ハートの描画順。大きいほど前面 |

プレイヤーは実際の快感値を重複しない部位数で割って切り上げた個数を各部位から、敵は実際の快感値を切り上げた個数を中心から出します。B部位の個数はB1/B2へ同数ずつ分け、奇数の余りはB1から1個多く出します。MAX到達で処理が分割されても攻撃全体の切り上げ差分を計算し、各放射時に上記の部位数別上限を適用します。上限は見た目の粒数だけを制限し、快感値量・ゲージの増加時間は変えません。撃破などで適用されなかった残りダメージのハートは出しません。上向きの扇状に広がり、放射の減速中に吸収を重ね、停止せず曲線を描いて加速しバーへ移動します。方向・距離・曲がり・放射終了時刻は粒ごとに変わり、到着時刻は共通です。到着後にゲージが元の補間・速度で増えます。プレイヤーは快感値下限の右端、敵はEPバー左端が到着先です。EPが増えない攻撃や単なるEP設定・回復ではハートを出しません。EPの増加・点滅・下限・溢れ・数値表示をまとめて一定時間後に描画します。攻撃間隔やダメージ処理の待ち時間には加算せず、Ctrl早送りにも追従します。love以外の攻撃属性の演出はハートと併用します。

`PORTRAIT_SIGIL_EFFECT` は全項目必須です。`requiredRelic` は `RELIC_DEFINITIONS` のレリックID、`source` は画像URLです。`widthRatio` は表示中の立ち絵幅に対する画像幅の比率（正数）、`duration` は全体時間ms（正数）、`expansion` は終了時の拡大率（正数）、`alpha` は最大不透明度（0～1）です。所持中の絶頂開始時に発火し、[sigilPoint](../manual/assets.md#立ち絵のep演出淫紋位置) が未設定なら表示しません。通常処理と並行して進み、再発動時は前の演出を置き換えます。

立ち絵タッチは [portraitTouch.ts](../../src/data/portraitTouch.ts) の `PORTRAIT_TOUCH` を使います。`radii` は淫紋とM/B/C/V/Aそれぞれの画面px半径、`bodyShake.first/second` は部位1・2回目の横振動、`headSink` は頭の沈み込み、`sigilIntensity` は淫紋の段階ごとの拡大・濃度です。契約の淫紋によるTurnedOn付与でも同じ淫紋演出を再生します。タッチ由来のB部位快感値だけは、実際に触れたB1またはB2から全ハートを出します。通常のB部位快感値は従来どおりB1/B2へ分配します。

淫紋・EPハート・攻撃スプライト・ダメージ数値などの一時演出は、立ち絵のホバー判定を遮りません。エナジー表示、メッセージログ、状態異常アイコンなど常設UIは従来どおり遮ります。

状態付与時の従来のLoveスプライトは `assets/sprite/love1.png`～`love5.png` と `data/sprites.ts` の設定を使います。快感値の静止ハートとは別です。

位置マーカー以外の専用アニメーションプレビューはありません。ハートとゲージの見え方・淫紋の大きさは本体で確認してください。

## 戦闘背景と登場演出

[背景・スチル](../manual/editor.md#背景スチル)から画像ごとの表示方法と、各ステージ・イベント戦闘での上書きを指定できます。未設定時は画面全体に変形合わせします。

[battlePresentation.ts](../../src/data/battlePresentation.ts) を編集します。

| 設定パス | 意味 |
| --- | --- |
| BATTLE_BACKGROUNDS.fallback | 既定の背景ファイル。assets/image/background/内の名前 |
| BATTLE_BACKGROUNDS.stages[ステージ番号] | ステージごとの背景 |
| BATTLE_BACKGROUNDS.events[イベントID] | EVENT_BATTLESのIDに対応する背景。ステージ設定より優先 |
| BATTLE_ENTRANCE.playerDuration | プレイヤー立ち絵の回転・フェード時間 |
| BATTLE_ENTRANCE.enemyDuration | 敵1体の下からの出現時間 |
| BATTLE_ENTRANCE.nextEnemyProgress | 前の敵がこの比率まで出現したら次を開始。0～1 |
| BATTLE_ENTRANCE.enemyOrder[敵数] | 画面左から数えた0始まりインデックスを並べた順序 |

両定数の上記トップレベル項目は必須です。stages/eventsに該当キーがなければfallbackへ、enemyOrderに該当する人数がなければ通常順へ戻ります。登場演出は初期状態付与・カードドローと並行し、完了を待って戦闘初期化する方式ではありません。

データ編集ツールの「戦闘背景・登場演出」→ `BATTLE_ACTION_TIMING` → `minStartIntervalMs` で、敵の行動開始から次の生存敵の行動開始までの最低間隔を調整できます（必須、単位ms）。HP被弾を含む全行動で同じ値を使います。行動中に経過した時間を差し引き、不足分だけ待ちます。0で追加待機なし。Ctrl早送りにも追従します。最後の敵からプレイヤーへの交代は対象外です。

## UI設定 ui.ts

[ui.ts](../../src/data/ui.ts) の各項目は共通設定として必須です。

| 定数・項目 | 意味・範囲 |
| --- | --- |
| ENEMY_INTENT_COLORS.hpDamage / epDamage | 敵行動予告と行動詳細Tipsのダメージ・快感値の色。攻撃と敵自傷で共通、#RRGGBB |
| ENEMY_INTENT_TEXT.fontSize / separatorFontSize / bracketFontSize | 行動名・区切り /・括弧の文字サイズpx |
| ENEMY_INTENT_TEXT.numberFontSize / epFontSize | プレイヤーへのダメージ・快感値の文字サイズpx。快感値の+も同じサイズ |
| ENEMY_INTENT_TEXT.selfLabelFontSize / selfHpFontSize / selfEpFontSize | self・敵自身のダメージ・敵自身の快感値の文字サイズpx |
| CRAYON_ANIMATION.redrawDuration | 描き替え全体の**秒数**。非負、0即時 |
| PLAYER_PORTRAIT_RENDERING.transitionDuration | 立ち絵の切り替え全体ms。前半新画像フェードイン、後半旧画像フェードアウト |
| PLAYER_PORTRAIT_RENDERING.smoothingPixels | 表示時平滑化幅px。0無効、大きいほどぼける |
| 待機モーションの再生タイミング | 呼吸と余韻の振動は敵ターンも継続する。挿入の動作はターン終了時に進行中の分だけ流し切り、次はプレイヤーの操作待ちで再開する。被ダメージ、絶頂、余韻消費の深呼吸中は呼吸の位相を保って振幅を落とし、新しい振動を待たせる |
| PORTRAIT_IDLE_MOTION.aftershockMaxRate / aftershockMaxRateStacks | 余韻の最大発生頻度（1以上の倍率）と、その倍率に達するスタック数（2以上の整数）。両方必須。1スタック時を1倍として、スタック数に比例して頻度を加算し、上限で固定する。各待機間隔は基準間隔÷倍率。スタックが途中で変わると残り時間にも適用する |
| PORTRAIT_IDLE_MOTION | 戦闘の操作待ちで立ち絵と付着素材を一緒に動かす。全項目必須。呼吸の周期は `breathPeriodMs`（正の実時間ms）、高さは `breathHeight`。挿入中の各部位と絶頂余韻はそれぞれ `accentMinIntervalMs`～`accentMaxIntervalMs` の間隔で発動する（正の実時間ms、最短≦最長）。重なった動きは予定時刻順に再生し、状態が解除された部位の予約は取り消す。接続した敵が左上へ `enemyConnectionDistance` 動き、`connectionLeadMs` 後に立ち絵が `connectionDistance` 動く（0msで同時）。余韻の振動の強さは `aftershockDistance`。距離は各レイヤ内px、0で対応する動きが消える。配置プレビューは静止表示 |
| CARD_TEXT_RENDERING.scaleResolutions | CardTextResolutionPoint配列。cardScaleとresolutionが必須 |
| SELECTION_GLOW.card.usableColor / unusableColor | 選択中の手札が使用可能／使用不可の時の外側発光色。使用不可の色は原因となるエナジー枠とアイコンの発光にも使用。0xRRGGBB |
| SELECTION_GLOW.card.spread | カード等倍時の外側への広がりpx。正の値 |
| SELECTION_GLOW.card.maxAlpha / minAlpha | 脈動の山／谷の不透明度。0～1、minAlphaはmaxAlpha以下 |
| SELECTION_GLOW.card.dimmedMultiplier | 透過カードの光をさらに弱める倍率。0～1。カード本体の透過率も適用 |
| SELECTION_GLOW.card.pulseDuration | 光が弱まり再び強まる1周期。正のms |
| SELECTION_GLOW.enemy.color / spread / strength | 敵の輪郭発光色（0xRRGGBB）／広がり（正のpx）／強さ（非負、0で無効） |
| SELECTION_GLOW.enemy.riseDuration / fadeDuration | 敵の光が広がる時間／消える時間。各々正のms |
| RELIC_HUD_LAYOUT.x / y / iconSize | レリック列の座標とアイコン寸法 |
| PLAYER_STATUS_HUD_LAYOUT.x / y / iconSize | プレイヤー状態欄。下端が立ち絵の基準Yにもなる |
| PLAYER_PORTRAIT_HOVER.delayMs | ホバー開始／解除の安定待ち実時間。0即時、Ctrl短縮なし |
| TUTORIAL_TIP_PRESENTATION.fadeInDuration | 初回の背景暗転の時間、0即時 |
| TUTORIAL_TIP_PRESENTATION.inputLockDuration | 初回表示からページ送り・終了を禁止する実時間。Ctrl短縮なし |

scaleResolutionsのcardScaleはカード通常表示を1とする倍率、resolutionはHD基準の内部文字描画倍率です。いずれも必須です。フルHDの倍率は任意のfhdResolutionで独立に指定でき、省略時はresolutionの1.5倍です。両倍率とも1以上の小数を指定できます。**最も近いcardScaleの設定**を使い、線形補間はしません。配列順は不問です。表示サイズそのものを変える設定ではありません。

ボタン、部位別の説明、Tips、ゲージなどのUI文字は、フォントの表示サイズと太さで内部描画倍率を選びます。小さい通常字と太字を何pxまで等倍で描くかは、[fonts.ts の uiTextResolution](../../src/ui/fonts.ts) で調整できます。文字の大きさや改行位置を変えずに輪郭を調整するための設定です。

PLAYER_PORTRAIT_FLASHはdamageColor、damageCycleDuration、damageFlashCount、orgasmColor、tintRatio、maxTintDurationを全て指定します。通常ダメージ色、周期ms、回数、絶頂色、1周期内の着色割合（0より大きく1未満）、着色時間上限msです。素の画像との点滅で、透明化ではありません。連続絶頂の周期が速くなると着色も短くなります。

クレヨンは初回に一括表示し、同じUIの色・内容・サイズ変更時に描き替えます。短時間に反復するホバー発光では形を作り直しません。通常TipsとチュートリアルTipsは文章に合わせた紙面を作り、背景・見出し・本文を左上から右下へ一緒に描きます。チュートリアルのページ送りは紙面だけを描き直し、暗転とハイライトを維持します。

戦闘画面と報酬画面のレリックは、設定ボタンの左に最低でもアイコン1個分の空きを確保して折り返します。初期設定では1行21個で、22個目から2段目になります。

戦闘画面の手札背景は `assets/image/overlay/HandBackground.png` の白い煙を下端に合わせ、前後2層で横に繰り返します。`src/data/ui.ts` の `HAND_BACKGROUND` で奥の色（`backPlayerColor`・`backEnemyColor`）と手前の色（`frontPlayerColor`・`frontEnemyColor`）をターンごとに #RRGGBB で指定します。`backAlpha` と `frontAlpha` は各層の不透明度（0で非表示、1で元の濃さ）です。`turnFadeMs` は左から右へなめらかに色が切り替わる時間（ミリ秒、0で即時）です。`backHeight`（奥）と `frontHeight`（手前）は、画面下端を固定した各層の高さです（1～720の整数px）。横幅とループ間隔は変わりません。不透明補正の高さより小さい場合は補正の高さまで広がります。左右反転した奥の `backSpeed` と手前の `frontSpeed` は論理px/秒で、正なら右、負なら左、0なら停止します。ターン交代で位置はリセットしません。`solidHeight` は各層の不透明度を掛ける前に画面下端の透けをなくす高さです（0～720の整数px、0で素材の透明度のみ）。高さを増やしても下端は動きません。

`src/data/ui.ts` の `END_TURN_PROMPT` は、使用可能な手札がない時のEnd Turn背景の明滅を設定します。`cycleDuration`（必須、正のms）は元の色→濃い色→元の色の1周期で、Ctrl早送り対象です。`minBrightness`（必須、0～1）は最も濃い時の明るさで、1なら色変化なし。背景へのTintのみを変更し、文字色やクレヨンの形状は変更・再生成しません。

手札0枚、または全カードがエナジー不足・拘束・快楽渇望・カード固有条件などで使用不可の場合に明滅します。手札・エナジー・状態変化時にカードの使用可否と同時に判定を更新します。End Turnが押せない間、カード演出・ドロー中、会話・チュートリアルTips・モーダル表示中は明滅せず元の色に戻ります。End Turnへのマウスホバー中も明滅せず通常のホバー色になり、離れた後も条件を満たしていれば明滅を再開します。

## HP・EP・ブロック（流体リボン）

`src/data/ui.ts` の `RIBBON_HUD` を編集します。下表の項目と各配列要素内の項目はすべて必須です。戦闘数値・効果・待機時間を変更する設定ではありません。

| 項目 | 意味・範囲 |
| --- | --- |
| resolution / fps | 内部描画倍率（1以上）／描画頻度（正の整数）。Canvasを再利用。Ctrl早送り対象 |
| nameGap | 名前本文下端とHP本体上端の間隔px（外側筆跡を除く）。バー・立ち絵の位置は変えない |
| hpColors / lowHpColors / epColors | 暗部・基色・光沢の順の3色。各色#RRGGBB。lowHpColorsはHP1/3未満 |
| epResidue.fresh / faded / faint / fadeMs | 枠内の液跡の3段階の濃さ（0～1）と各段階の変化時間（正のms）。下端の雫の濃さは固定 |
| epResidue.dropSpacing / dropFollow / flareChance | 枠内の雫の間隔（正のpx）、縁の変形に追従する割合と液跡が下端で広がる確率（各0～1）。雫はEPが再び覆った部分だけ配置を更新 |
| epRim.appearMs / fallMs / outward | 黒枠下の雫が現れる時間と落下時間（正のms）、収縮で外側へ動く距離（非負px） |
| epRim.travel / height | 中央への移動距離の抽選範囲（バー幅に対する比率、0超～0.5）と雫の高さ（正のpx）。各々 `[最小, 最大]`。中央付近に届かなかった雫は移動先に残り、次の膨張で再び動く |
| epFlex.frame / frameContraction / liquid | 振幅1での黒枠の膨張／収縮／液体の変位。バー中央の片側で測った非負px |
| epFlex.idleMin / idleMax / idleSpread / idleVariation | 指標0／100での待機振幅（0～1、最小≦最大、最大は正）、右への最大伸び幅（非負px）、拍ごとに両方を弱める最大割合（0～1） |
| epFlex.idleTempo.slow / fast / fastBpm | BPMに応じて低速側倍率から高速側倍率まで直線補間。倍率は非負、1で等倍。fastBpm（正のBPM）以上ではfastで固定 |
| epFlex.rise / tremor / flashDip | 上昇時の収縮／待機中の追加収縮／点滅時に膨張を弱める量（各0～1） |
| epFlex.tremorPeriod / resetDuration | 追加収縮の周期／リセット時に太さを戻す時間（正のms） |
| epFlex.firstEjection / betweenEjections | 敵の初回放出時／次の放出までの収縮振幅（0～1）。2回目のピークは1 |
| reserveColors | 快感値下限領域の上・中・下の3色。各色#RRGGBB |
| blockColors / retainedBlockColors | 通常／持ち越しブロックの光沢・基色・暗部の3色。各色#RRGGBB |
| blockTextColor / retainedBlockTextColor | 通常／持ち越しブロック数値の色、#RRGGBB。淡い縁取り付き |
| retainedBlockRelicIds | `relics.ts` のレリックID配列。どれかを所持すると持ち越し用配色。空配列で切替なし。効果そのものはレリック側で設定 |
| blockRowHeight / blockRowGap / blockTopOffset | ブロック各列の高さ（正のpx）／列間隔（非負px）／HP上端からの補正px（負で上） |
| shieldOffsetX | HPバー左端から盾中心までの横補正px（負で左） |
| blockDuration / blockBreakDuration | ブロック数値の補間／HUDの盾が割れて消える時間、正のms。立ち絵の金属化・盾演出は別途BLOCK_PRESENTATION |
| enemyReleaseDuration | 敵の放出速度の基準、正のms。最初の放出前の待機を省略してMAX到達から開始 |
| enemyPulses[].start / end / remaining | 放出開始／終了の全体比と、その回の放出後残量比。0～1、開始<終了、時間順かつ残量が減る順に並べ、最後の残量は0。収縮の計算に先頭2件を使うため配列は2件以上 |
| enemyEjection.streamCount / dropletCount | 放出の線／粒の数、正の整数 |
| enemyEjection.streamWidth / dropletRadius / reach / spread | 線幅／粒半径／右への距離／上下の広がり、非負px |
| playerDrain.fallDistance / outletCount / rightBias | 落下距離（非負px）／流出口数（正の整数）／右への偏り（正数、1で均等、1超で右寄り） |
| playerDrain.minDuration | 溢れ演出の最低時間、正のms。点滅が短くてもこの時間は流し、他の処理は待たせない。次の絶頂で上書き |
| playerDrain.delay / cycle | 流出口ごとの開始遅延（0～1）／周期（正数）。溢れ演出全体を1とする比率。各々 `[最小, 最大]` の2値 |
| playerDrain.radius / drift | 雫半径（正のpx）／横ぶれ（符号付きpx）。各々 `[最小, 最大]` の2値 |

ブロックはHPの上枠に重ね、HP数値の後ろに表示します。幅は最大HP比、最大HP超過分は同じ高さの2列目に折り返します。表示は最大2列で、さらに多い値は盾内の数値で確認します。0なら盾を非表示にします。触手服は持ち越し用の紫色です。

快感値下限は斜線と境界線で示し、「下限 n」の追加行は出しません。プレイヤーMAX時は下限より右で雫が流れ、位置・量・開始順を毎回抽選します。下限の上昇で範囲が狭まると流出口が密集します。既存のMAX演出後は下限へ即時復帰します。敵MAX時は残量を右側に寄せて左から空け、右へ放出します。放出を待ってHPドレインを始める方式ではなく、既存のタイミングで並行します。数値・Tipsはゲームの実際の値を示します。

ツールのUI演出タブから編集できます。専用の実戦プレビューはありません。[コンペ](../../tools/ui-competition/README.md) は比較資料として保持し、本体の下書き値には連動しません。

連続絶頂の溢れは、重要な状態変化や開発レベル上昇の通知待機・会話・Tips・設定画面の表示中には新しい周期を開始しません。流れ始めた分は流し切り、処理が再開したら次の周期から再開します。演出のために戦闘処理へ待ち時間を追加することはありません。

## カードの詳細・長押し拡大

山札・捨て札・除外済の一覧は設定ボタンよりも手前に表示され、一覧を閉じるまでは設定を開けません。

手札を使おうとして拒否されると、エナジー不足ならエナジー枠、カードの使用を制限する状態異常があれば該当アイコンが赤く光ります。状態異常は発動時と同様に拡大します。他の敵が部位を占有している場合はその敵側のアイコンを強調します。複数の原因があれば同時に示し、必要な状態そのものがない場合などは従来のログで案内します。

手札ホバー中のホイール上回転で小→中→大、下回転で逆に切り替えます。段階はカード間・戦闘間・再起動後も共通のユーザー設定として維持します。カード外やモーダル表示中、操作できない演出中は切り替えません。連続操作は途中位置から最終サイズへ移り、中間サイズでの演出を待ちません。

`src/data/ui.ts` の `CARD_HOVER` は開発側の共通設定です。全項目必須です。`nonTargetAlpha` はホバーしたカードの対象が自動で決まる場合の対象外の敵本体の不透明度です。0で透明、1で変化なし。行動予告・ゲージ・クリック判定は維持します。`scales` は小・中・大の3倍率（正の値、昇順）。`bottomY` は小サイズ時の下端座標px、`bottomYStep` は1段階ごとの下端Y加算px（中は1倍、大は2倍を加算。正で下、負で上）、`resizeDuration` はホイール切替ms（非負、Ctrl早送り対象）、`overshoot` は拡大時に行き過ぎて戻る強さ（非負、0で超過なし）。周囲の手札の移動量はサイズによらず共通です。`crowdingStartCount`（非負整数）を超える手札では、超過1枚につき `leftShiftPerCard` px（非負）だけ大サイズを左へ寄せ、中サイズは拡大率に比例、小サイズは寄せません。

`src/data/ui.ts` の `CARD_INSPECTION` で設定します。全項目必須です。

| 項目 | 意味・単位 |
| --- | --- |
| detailScale | 一覧の詳細カードの倍率。正の値 |
| holdScale | 手札長押し表示の倍率。正の値。通常カードを1とする |
| detailX / detailY | 山札・捨て札詳細カードの中心座標px。手札長押しは画面中央 |
| progressStartMs | 進捗円の表示開始。非負の実時間ms。これ未満で離すと通常のカード使用 |
| openMs | 長押しで拡大するまでの実時間ms。progressStartMsより大きい値 |
| progressRadius / progressWidth | カーソル周囲の進捗円の半径・線幅。正のpx |
| progressColor / progressAlpha | 進捗円の色0xRRGGBB、不透明度0～1 |
| progressShadow | 背面の影。colorは0xRRGGBB、alphaは不透明度0～1（0で非表示）、spreadは線の外側への広がり、blurは縁と端のぼかし範囲（共に非負px、blur=0でぼかしなし）、offsetX/Yは位置補正px。各子項目必須 |
| shadeAlpha | 拡大表示の背面暗転。不透明度0～1 |

進捗は押下開始から計算するため、表示開始時に途中まで進んだ円が現れます。表示開始後、拡大前に離した場合はカードを使用せずキャンセルします。長押しはCtrl早送りでは短縮しません。使用不可カードも確認可能ですが、ドロー中など操作ロック中は開始できません。

手札の拡大表示には手札と同じ計算済み説明を使用します。一覧は従来どおり基本値です。拡大後の最初のボタン解放は閉じる操作にせず、次のクリック（左右・中・サイド）やキー押下で閉じます。閉じる操作は背後の操作に渡しません。

拡大表示を閉じた後は、現在のマウス位置で手札ホバーを再判定します。カード上ならそのカードをホバーし、カード外ならピック状態を解除します。

## 端末ごとのユーザー設定

言語、会話ウインドウのデザイン・透明度、手札ホバーのサイズ段階、Extraで解放済みのイベント・立ち絵は変更時に自動保存し、次の起動前に復元します。ニューゲーム・プロローグ・タイトルへの移動では初期化しません。ゲーム進捗の保存データとは独立しています。

現行Web版は同じブラウザ・同じサイトのローカル保存領域に `stts.user-settings` として保存します。別PCへ自動共有はしません。サイトデータを削除した場合は初期設定に戻ります。未設定の会話デザイン・透明度は引き続き `CONVERSATION_APPEARANCE` の初期値を使用し、ユーザーが選択済みなら保存値を優先します。保存領域が利用できない場合もゲームは続行し、その起動中は設定を維持します。

保存先の差し替え、設定追加、バージョン移行は [ユーザー設定設計](../user-settings-design-ja.md) を参照してください。

## ランのセーブ・ロードとExtra

戦闘・報酬・独立ノベルの設定メニューから、ランを1～99番へ保存できます。0番は戦闘開始時に更新される緑色の「AUTO SAVE」枠です。1ページは横5列・縦2列、全10ページで、各枠には設定メニューを閉じたゲーム画面の低解像度スナップショットと保存日時、層、HP、EP、該当時はターン数を表示します。画面種別のタイトルは表示しません。上書き、ロード、個別削除には確認が入り、「セーブして終了」と「また今度助けに来る」では、保存成功後に左上が「タイトルに戻る」に変わります。別枠にも続けて保存できます。右クリック・Escは左上と同じ操作で、保存前なら元のメニューや敗北後の選択肢に戻ります。画面を開いた時は最後に手動保存した枠のページを表示します。タイトルの「セーブデータから続ける」は通常セーブが1件以上ある時だけ選択できます。

戦闘セーブはプレイヤー・敵・状態・山札／手札／捨て札・ターン・イベント進行・乱数状態を保持します。「戦闘をはじめからやり直す」と戦闘後画面の「直前の戦闘をやりなおす」は0番オートセーブをロードします。プロローグは戦闘中に限り、戦闘開始時の会話が終わり、1ターン目を操作できるところからやり直せます。通常敗北からはロード後も、その戦闘の開始情報を使って再挑戦できます。別の戦闘のオートセーブは使用しません。開始情報のない旧版の途中セーブでは再挑戦できません。再挑戦そのものは繰り返せます。報酬セーブは提示中のカード・レリックと選択を、ノベルセーブは会話ID・ページ・背景・立ち絵・本文を保持します。現在未実装のマップ／ルート／ボス進捗とマップ用プレビューは将来の保存形式拡張対象です。

戦闘途中の保存では、対象敵に紐づく引き抜く／排出／脱出カード、感覚共有・感度転写、状態異常の期限、表示済みTipsも引き継ぎます。旧形式・補完が必要なセーブは確認を出し、同意後に読める情報を使って再開します。敵編成などが不足する場合は「戦闘開始からやり直す」と付記します。旧形式で対象敵の情報がない追加カードは除外されます。

保存が失敗すると、理由と対処方法をダイアログに表示します。「セーブして終了」でも終了せず、前の保存を残します。ブラウザ版はブラウザ内の保存領域を使うため、保存先パスの指定はありません。解読不能なデータは勝手に上書きしません。バックアップの復元または明示的な全削除が必要です。

確認ダイアログ表示中、キー選択の対象はそのダイアログ内のみです。Esc／右クリックはまず確認をキャンセルし、再度押すと元の画面へ戻ります。Extraの拡大画像もEsc／右クリックで閉じられます。

通常戦闘の敗北イベントを最後まで進めると、画面中央に煙の輪が広がり「どうする？」が表示されます。設定から通常セーブすると、ロード後は状態を再付与せずこの選択に戻ります。通常枠のサムネイルは黒、敗北データは濃いピンクの枠です。戦闘中や敗北後にやりなおすと、暗転から時計の針が反時計回りに回り、戦闘開始時点に戻ります。プロローグとExtraでの回想は対象外です。

- **また今度助けに来る**　敗北データ専用の1～100番に保存できます。オートセーブはありません。イベントの表紙を表示し、通常のセーブ・ロード一覧には表示しません。保存前のキャンセルで行動選択に戻ります。
- **直前の戦闘をやりなおす**　再挑戦できる場合に限り、敗北前の戦闘開始時点に戻ります。
- **脱出させて続ける**　デッキ、レリック、戦闘をまたぐ状態を維持し、最大HPの50%（端数切り上げ）で同じ危険度の敵を再抽選します。

ニューゲームの「敗北データから引き継ぐ」では「また今度助けに来る」で保存した枠だけを選べます。会話途中のセーブは従来どおり通常ロード用です。身体の状態異常、部位別快感値累計、部位別絶頂回数、淫紋用絶頂回数を引き継ぎ、HP・EP・エナジーは初期値です。元のデッキからカードを0～2枚、初期所持以外のレリックを0～2個選び、初期所持品に加えます。引き継ぎ画面では上段のアイコンで身体の状態を確認できます。左側には初期デッキ分のカード、細い区切り線の下には追加で取得したカードが並びます。初期デッキと同じカードは初期枚数を超えた分を下に表示します。各区分内は山札の種別順で、同じカードを重ねて表示します。長押しで手札と同じ拡大表示を開けます。重なったカードはクリックするたびに選択枚数が増え、所持枚数か選択上限に達した後にもう一度押すと、その種類の選択を解除します。右側のレリックは横4個ずつ並び、クリックで選択・解除します。直近にクリックしたレリックの説明が枠の下段に残り、色付き用語にカーソルを合わせると関連Tipsが開きます。カード一覧、レリック一覧、説明欄はそれぞれ内容が収まらないときにスクロールできます。敗北データは消費せず、引き継いだ持ち物も次回敗北時に所持していれば再選択できます。

Extraのイベント一覧は`CONVERSATION_EVENTS`を先に表示し、縮小サムネイルを後から読み込みます。未解放画像をぼかして画像上へ解放条件を常時表示し、再生終了後はイベント一覧へ戻ります。立ち絵一覧は実画像ファイルをイベント区分ごとの段に分け、一覧では縦横1/3のWebPサムネイルだけを順次読み込みます。中央を含む9枚を重ねて表示し、未表示画像をシルエットにします。左右ボタン・立ち絵上のホイール・左右キー／A・Dで同じ段、上下ボタン・背景上のホイール・上下キー／W・Sで段をアニメーション移動します。移動するのは立ち絵領域だけで、操作ボタンと達成率は固定されます。上下に見切れた隣の段はクリックでも移動できます。表示済みの中央立ち絵はクリック時だけ原寸画像を読み込み、画面内へ拡大表示します。表示条件のヒントは立ち絵ファイル名と状態定義から生成し、ノベル用画像には参照元のイベント名、状態の閾値にはターンまたはスタックの単位を表示します。

イベント・立ち絵一覧の左下には達成率を表示します。未解放項目がある間は右下から全項目を強制解放でき、確認後は「強制解放済み」の刻印を保存します。

保存済みの手動枠にカーソルを合わせ、左上の南京錠でロック・解除できます。ロック中は×が消え、上書き・削除はできません。ロード・引き継ぎは可能です。0番はロック対象外です。「未ロックのデータを全削除」は開いている一覧だけに適用され、通常側では0番も対象です。どちらかの一覧にロックがある間は「ユーザーデータの全削除」も無効です。解除後は二段階の確認で両一覧と設定・解放履歴を削除できます。内部形式と保存先は [ランセーブ設計](../run-save-design-ja.md) と [ユーザー設定設計](../user-settings-design-ja.md) を参照してください。

## ブロック演出

[blockPresentation.ts](../../src/data/blockPresentation.ts) のBLOCK_PRESENTATIONは全項目必須です。

| 項目 | 意味 |
| --- | --- |
| gainDuration | 付与時の金属化と反射の全体ms |
| guardDuration / guardShieldDuration | 完全防御時の反射／盾・リング・火花の表示ms |
| breakLeadDuration / fragmentDuration | 亀裂からダメージ演出までの間／破片消失までのms |
| gainSilver / guardSilver / reflectionStrength | 付与時銀色／防御時銀色／反射光の強さ、0～1 |
| reflectionWidth / reflectionSlant | 反射帯の表示範囲に対する幅比／傾き |
| shieldSize | 盾の半幅px。立ち絵サイズから独立 |
| shieldFill / shieldEdge / highlight | 塗り／縁／光の数値色 |
| shieldFillAlpha / edgeWidth | 盾の不透明度／縁幅px |
| riseCount / riseDistance | 上昇光の本数（整数）／移動距離px |
| depth | Phaser表示深度 |

これは演出だけの設定です。ブロック値・保持条件はカードや状態・レリックのeffectで指定します。破片の消失はダメージ演出と並行します。

手札はマウスホバー・キーボード選択のどちらでも同じ発光を使い、選択中にエナジーや使用条件が変われば色も更新します。敵はクリック・キーボード操作で選択先を切り替えた時に一度発光します。敵の輪郭発光はWebGL表示で有効です。これらの演出時間はCtrl早送りに追従します。

## 会話のデザイン・透過度・オート

[conversationAppearance.ts](../../src/data/conversationAppearance.ts) を編集します。

| 定数・項目 | 必須 | 意味 |
| --- | --- | --- |
| CONVERSATION_APPEARANCE.design | 必須 | graphite / paper / night |
| CONVERSATION_APPEARANCE.backgroundOpacity | 必須 | 0透明～1不透明。UIの「透過度」はこれの逆 |
| CONVERSATION_APPEARANCE.showDesignSelector | 必須 | デザイン切替ボタンを表示するか |
| CONVERSATION_THEMES[design].name | 必須 | 管理用日英名 |
| surface / accent / progressColor | 各テーマ必須 | 背景・アクセント・オート進行バーの数値色 |
| ink.quote / narration / user | 各テーマ必須 | 話者別の文字列色 |
| outline | 各テーマ必須 | 文字の縁色 |
| NOVEL_AUTO.baseMs / perCharacterMs | 必須 | 基本待機ms／重み付き1文字あたり追加ms |
| NOVEL_AUTO.latinWeight / japaneseWeight | 必須 | 英字等／日本語等の文字重み |

オート時間はbaseMs + 重み付き文字数×perCharacterMs（実時間）。改行は文字数に含めません。オート・ボタンスキップ中の操作は停止に使い、そのクリックでは次へ進みません。戦闘中の会話にもオート／スキップボタンを表示し、通常会話と同じ操作で利用できます。透過度が半分以上になると操作部を隠し、ポインターが近づくと表示します。

会話ログも同じテーマになります。ログは本文と別の表示領域で、閉じるボタン・枠外クリックで閉じます。戦闘中常設のフレーバーログにはこのテーマ設定を適用しません。

形状はソースのUI実装です。Aの広いクレヨン背景は事前生成素材を使用します。形状そのものを変える場合は [会話設計](../conversation-window-design-ja.md) の再生成手順を参照してください。

## 会話操作・時間

ページの`showWhen`で表示対象を絞る場合、ページ番号・総ページ数・ログ・終了判定は絞り込み後の配列に統一します。ノベルセーブは判定用ターンと表示中のページ位置を保持します。設定と一覧再生の扱いは[ページ表示条件](../manual/events.md#ページ表示条件)を参照してください。

[conversations.ts](../../src/data/conversations.ts) のCONVERSATION_WINDOW.openDuration / closeDuration / backgroundDimDuration、NOVEL_PRESENTATION.fadeInDuration / fadeOutDurationは必須のms設定です。

NOVEL_CONTROLSのadvance・log・hideはそれぞれkeys、buttons、wheelが必須。keysはKeyboardEvent.codeの配列（KeyZ、Enter等）、buttonsは0左・1中・2右・3戻る・4進むの配列、wheelはup / down / none。skipにはkeysとintervalMsが必須です。これはノベル操作の割当であり、戦闘操作全体の割当ではありません。

標準の役割は、進む・ログ・ウインドウを隠す・押下中スキップです。非表示中の進むはまず本文を復帰し、ログ表示要求なら復帰してログを開きます。ログ中の隠す操作はログだけを閉じます。本文を隠すと設定ボタンも隠れます。ボタンまたはCtrlでのスキップ中は背景画像の切り替えだけを残し、ボイス、効果音、振動や煙は省略します。敗北後の付与演出はCtrlを押したままでも再生します。

Ctrlを押し続けている場合、新しい会話やチュートリアルTipsが出ても押し直し不要でスキップを継続します。出現演出・入力保護・設定画面などで進行できない間は待機し、進行可能になれば自動再開します。Ctrlを離すか、ゲーム画面がフォーカスを失うと停止します。

通常のENDに未到達の場合、タイトルのニューゲームはグレーで表示され、ホバー音や通常クリック、キー操作は無効です。BAD ENDだけでは解放されません。ボタン上で左ボタンを2秒間押し続けると左から通常色に塗り替わり、END未到達でも解放されます。途中で離すかボタンの外に移動すると元に戻ります。解放後は次のクリックで開始方法を選べます。解放は再起動後も有効です。デバッグの「プロローグクリア情報削除」を実行すると、長押しによる解放もリセットされます。

タイトル画面では、右下の四隅のマークをクリックするか、Spaceキーを押すとロゴとメニューを隠せます。非表示中も背景を操作できます。右下にカーソルを移して再表示されたマークをクリックするか、もう一度Spaceキーを押すと元に戻ります。

右クリックまたはEscキーを押すと、UIが非表示のときは表示だけを戻し、表示中のときは設定を開きます。設定やニューゲームの開始状態選択などを開いているときは、右クリック・Escキー・枠外の左クリックで一つ前に戻ります。この間はSpaceキーでの表示切り替えはできません。

戦闘の選択・確定は左クリック。右クリックは設定／戻る／確認ダイアログの「いいえ」。会話が開いているときは会話操作が優先します。キーボード選択の枠はキーボード操作時だけ表示します。

## data以外にある見た目の設定

| 対象 | 定義先 | 注意 |
| --- | --- | --- |
| フォント | [fonts.ts](../../src/ui/fonts.ts)、assets/fontフォルダ | ロード定義と共通フォント名を揃える |
| カード寸法・パーツ配置 | [cardPresentation.ts](../../src/ui/cardPresentation.ts)、[layout.ts](../../src/ui/layout.ts) | 素材設定だけで変更できないレイアウトもある |
| 戦闘ログ種類別の色 | [battleLogStyle.ts](../../src/ui/battleLogStyle.ts) | 会話テーマ色と別 |
| ゲーム速度 | [gameSpeed.ts](../../src/ui/gameSpeed.ts) | 演出時計と入力安定待ちを区別 |

これらは実装側の共通定義です。データ編集ツールのsrc/data用フォームから全てを編集できるわけではありません。

### 一覧画面と透過度の操作

- 戦闘ログをクリックすると、紙の枠が右下から左上へ濃くなり、過去の行を読めます。枠外をクリックすると同じ向きに薄くなります。
- アクティブな戦闘ログの上端には細い巻き紙があります。カーソルが上下矢印に変わったら、巻き紙を上下にドラッグして高さを調整できます。下端と紙目はその場に留まり、窓を縮めるほど上端の巻きが少し太くなります。約3行の高さから所持レリックの最下段が見える高さまで変更できます。高さは次回起動時にも引き継がれ、巻き紙のダブルクリックで標準に戻ります。
- 戦闘の設定画面を開いたままでも、演出やドローが完了し保存可能になると「セーブ」「セーブして終了」が有効になります。
- セーブ一覧は先に枠と情報を表示し、表示ページのサムネイルを後から表示します。
- Extraのイベント一覧は1ページ6件です。サムネイルは背景・スチルの設定に従って320×180に表示します。`assets/image/overlay/ExtraMemories.png` は元画像部分の幅1584pxを320pxに合わせて縦横同じ倍率で縮小し、中心を合わせて重ねます。枠のはみ出しは切らず、イベント名・解放条件・上部のタブは枠より手前に表示します。下部の前／次ボタンでページを切り替えます。
- 会話ウインドウの透過度バー上では、ホイール下で透過度を5ポイント上げ、上で5ポイント下げます。この操作でメッセージは進まず、ログも開きません。ログ表示中のホイールは従来どおりログのスクロールを優先します。

### 閲覧履歴をブラウザ再起動後も残す

`npm run dev` またはViteのpreview経由で開いた場合、設定・閲覧済み立ち絵・イベント・END通過情報は、Windowsユーザー別の `%LOCALAPPDATA%/SttS/preferences/user-settings.json` に自動保存されます。Chromeのシークレットウインドウでも、次回同じPC・Windowsユーザーで起動すると復元します。サーバーの更新時は開発サーバーを再起動してください。これまでシークレットモード終了で削除された履歴は復元できません。

設定・Extra解放履歴と、通常の進捗セーブは別ファイルです。開発・preview版の進捗セーブは `%LOCALAPPDATA%/SttS/saves/run-saves.json` に保存され、オートセーブ・手動セーブ・サムネイルもブラウザを閉じた後に残ります。保存操作が完了してからブラウザを閉じてください。

既存のブラウザ内セーブは、保存ファイルがまだない場合に引き継ぎます。既にシークレットモード終了で消えた分は復元できません。「未ロックのデータを全削除」は表示中の一覧が対象です。「ユーザーデータの全削除」は両方の一覧とExtra・設定ファイル側も初期化します。

APIのない静的Web配信では従来どおりブラウザ内保存です。その場合、シークレットモード終了・サイトデータ削除で失われます。exeのネイティブ保存接続は [今後の対応](../data-driven-todo-ja.md) を参照してください。

立ち絵一覧の前後のグループも、中央の1枚に加えて左右の小さい立ち絵を表示します。先読みはそれらの表示候補のサムネイルに限定します。


---

元ファイル: `docs/manual/editor.md`

# 編集ツールの操作・保存・復旧

[マニュアル目次](../manual/README.md) / [内部設計](../data-editor-design-ja.md)

## 起動と編集

敵同士の行動間隔は「戦闘背景・登場演出」→ `BATTLE_ACTION_TIMING` で編集します。単位と適用される場面は[戦闘演出](../manual/presentation.md)を参照してください。

敵の絶頂余韻中の再絶頂は `enemies.ts` の `ENEMY_AFTERSHOCKS_OVERLOAD` で設定します。`effect` に敵に付与可能な状態、`stacks` に付与数を指定します。行動詳細のTipsは戦闘中の値を使うため、本体の行動予告をクリックして確認してください。

状態・レリックの本文はトリガーと専用項目から生成します。追加したい本文は `description`、効果の言い換えは `tipAction`、タイミングの言い換えは `tipTiming` に入力します。状態の所有者別の補足は `descriptionsByOwner`、状態・レリックのTipsの導入文は `tipFlavor`、レリックの末尾に出す現在値は `tipValue` で編集します。導入文と現在値は任意です。カテゴリの訳語は `cardCategories.ts` の `CARD_CATEGORY_NAMES` で編集できます。説明文の数値参照とチュートリアルからの参照例は [状態・レリック](../manual/combatants.md) にあります。カード・状態・レリックの効果エディターで、生成される説明やTipsの文面を確認できます。

1. リポジトリ直下で npm install を済ませます。
2. tools/data-editor/start.cmd を実行するか、tools/data-editor で npm start を実行します。
3. コンソールに出たローカルURLを自分でブラウザに開きます。**ブラウザは自動起動しません**。ポート変更は環境変数 STTS_EDITOR_PORT です。
4. データ種別タブと左の定義一覧から対象を選びます。新規追加、複製、削除、並べ替えは下書きに反映されます。
5. フォームまたはTS欄を編集します。TS欄の内容を反映すると、対応する値はフォームにも逆引きされます。式や参照は無理に文字列へ変えず、定義へのリンクまたはTS欄を使います。
6. 下表からチェック・ビルド・適用を選びます。下書き保存と本体への適用は別です。

ツール更新後は、起動中のコンソールに **`rs` + Enter**（`restart`でも可）でサーバーを再起動できます。コマンドプロンプトの開き直しは不要です。保存・適用・ビルド中なら完了を待ち、保存済み下書きを再読込します。URLが再表示されたらブラウザを再読み込みしてください。プレビューのみの変更は再読み込みで消えるため、先に下書きへ反映してください。終了は `exit` + Enter またはCtrl+Cです。新しい起動方式を導入する最初の一度だけ、既存サーバーを終了してstart.cmdまたはnpm startで起動し直してください。

| 操作 | 対象と動作 |
| --- | --- |
| 入力内容整合チェック | 全下書きの型・必須項目・参照・組合せを検証。本体を書き換えません。 |
| ビルド実行 | 現在の本体ソースで `npm run build` を実行。下書きは適用しません。生成物は更新されます。 |
| ビルドして適用 | 全下書きを検証し、バックアップ・適用・ビルド。失敗時はソースを復元します。 |
| ビルドせず適用 | 全下書きをバックアップして本体へ適用。ビルド・全体整合チェック・生成物の更新を省略。外部変更検出は維持します。 |

ヘルプの「？」は即時表示します。ボタンの用途もホバーで確認できます。ただし左の編集項目一覧にはTipsを表示しません。左一覧をクリックしてフォーカスがある間は、上下キーで表示中の前後の編集項目を選択できます。先頭・末尾では停止し、新規追加・複製・削除の操作ボタンは飛ばします。選択後も左一覧のフォーカスを維持し、項目が見える範囲へだけスクロールします。「このファイルの下書きを破棄」は種別タブ列の右端にあります。破棄前に未反映内容を確認してください。破棄後も左一覧で選択中の項目が本体に存在すれば選択を維持します。下書きだけに存在した項目は所属グループへ戻り、グループ自体がなくなった場合は既定の宣言へ戻ります。

全タブ共通で、通常の数値・文章は入力確定時に局所保存します。ただし型定義・数値の選択肢・必須項目の自動追加に関わる入力や、構造の変更を含む編集は再解析します。変更後の値を必要とするプレビューや別ファイルを開く際にも解析が必要になる場合があります。配置数値のプレビュー反映でも全体の型チェックや無関係なタブの参照再収集は行いません。要素追加・kind変更は必要なフォーム構造を再解析します。登録キー・ID・表示名など参照候補に影響する変更では候補も更新します。

検索欄の左の「下書き一覧」は未適用のファイル数を示し、開くと変更・追加・削除した項目を一覧できます。押すとその項目へ、削除済みなら親の見出しへ移動します。フォームや解析で保存済みの下書きが対象です。未解析のTS入力、直接保存される画像の設定や音源区間は含みません。

「立ち絵の派生」では左側に区分と変更要因、右側に現在の組み合わせ・派生先・素材登録を表示します。左右で別々にスクロールできます。左右の仕切りをドラッグするか、仕切りにフォーカスして左右キーで幅を調整できます。幅はブラウザに保存され、ダブルクリックまたは Enter で初期幅に戻ります。

画面下部の「参照先」から今の設定が使う素材や効果音へ、「参照元」からその設定を使うページへ移動できます。例えば「カード選択・回収・変換」からドローなどの効果音へ、「演出素材」の mucus からスライムの行動へ進めます。横に長い場合はホイールでスクロールできます。項目の見出しを開くと配下の関連先をまとめて表示します。定義やプレビューから判別できる関係が対象で、ゲームの実行時に決まる組み合わせは網羅しません。

カード、カード画像、イラストプロンプトは画面下の関連ページから同じカードの項目へ移動できます。通常・プロローグや部位別に複数の画像がある場合は、表示中の画像に対応するプロンプトを先頭に表示します。スチルのプロンプトからは「背景・スチル」の画像ごとの共通設定へ、共通設定と使用先別の設定からは対応するプロンプトへ移動できます。

上部の「←」「→」、ブラウザの戻る・進む（マウスのサイドボタン、Alt＋左右キー）で、表示していた項目へ戻ったり、再び進んだりできます。立ち絵の派生条件、会話ページや敵の行動なども記録します。履歴は開いているタブ内で再読み込みまで有効です。下書きの内容は巻き戻しません。戻って別の項目へ進むと、それまでの進む履歴はそこで置き換わります。

下書き反映・入力後の再解析・整合チェックなどの処理中も、全タブ共通でタブ切り替え、左一覧の項目選択・上下キー移動、検索、定義への移動、TS表示の切り替えを利用できます。保存は開始時のファイルへ続行され、完了しても移動先の選択を元に戻しません。一度開いたタブの情報は再利用します。初めて開くタブなど新たな解析が必要な表示には読み込み待ちが発生する場合があります。更新処理中の追加・削除・二重反映は制限します。通常の数値・文章の局所保存は従来どおり連続入力を受け付けます。

TS欄の入力はブラウザに保存するだけで、自動解析しません。「入力を解析してフォームへ反映」を押すと、その時点の内容をフォームと下書きへ反映します。未反映入力がある状態で別の項目・タブへ移る際は、破棄確認を表示します。ただし、既に解析・反映を実行中の入力は処理を続けたまま移動できます。承認すると未反映のTS入力だけを破棄して移動し、キャンセルすると入力と現在の表示を保ちます。同じ場所にある「未反映のTS入力を破棄」でも入力を取り消せます。フォームに反映済みの下書きはどちらでも残ります。入力を元の文章に戻した場合も未反映扱いを解除します。整合チェック・本体適用の前には、反映か破棄を選んでください。フォーム変更後にTS表示を見たい場合は「実装結果を更新」を押します。古いTS表示による上書きを防ぐため、表示更新まではTS欄を読み取り専用にします。

## タブの色・お気に入り・並べ替え

カード関連は黄、背景は青緑、立ち絵・スプライトはピンク、音声は紫、UIは水色、会話・イベントは緑です。イラストプロンプトはカードやイベントの**枠が不足**すると橙になり、ホバーで件数を確認できます。枠を準備しただけの下書きは、Markdownに適用するまで不足として数えます。本文が「未記入」の既存枠は含めません。

- タブをダブルクリックしてお気に入りに登録・解除します。枠付きのタブが左に集まります。お気に入り同士、通常タブ同士で左右にドラッグして移動します。次回起動時は一番左のタブを表示します。
- 設定は初回表示で `tools/data-editor/.state/tabs.json` に作成されます。直接編集した場合はページを再読み込みします。各タブのIDはホバーで確認できます。例えば `{"favorites":["prompts","voice"],"order":["voice","prompts"]}` とするとボイス試聴が先頭になります。指定外のタブは各グループで指定済みタブの後ろに既定順で並びます。
- プロンプト一覧と本文、背景画像の一覧と編集欄、ボイス音源一覧と試聴欄は独立してスクロールできます。

## 入力のガードと警告

効果の種類を `status` にして、段階を上げたい場合はオプションに `statusGroup` を追加し、`status` と `stacks` を外します。`arousal` を指定し、`amount` を2にすると欲情Lvが2段階上がります。特定の段階にしたい場合は `status` に状態IDだけを指定します。カードプレビューは日英の基準値を表示し、戦闘時の補正や数値ホバーはゲームで確認します。

状態異常の `exclusiveGroup` で同系列を指定し、`groupRank` を0にすると、その系列の初期状態になります。プレイヤー用に各系列1つまで設定してください。戦闘開始時、ロード時、上位の解除時にその系列が空なら自動で戻ります。欲情Lvの説明には次の段階名が自動で入るので、導入文は `tipFlavor` に入力します。戦闘中の段階変化はゲームで確認してください。

特定のイベント戦闘でのみ状態異常の導入文を変えるには、`tipFlavorByBattle` に要素を追加して `battleId` を選び、`text` に日英の導入文を入力します。戦闘ごとの表示は本体の状態アイコンと関連Tipsで確認できます。

必須欄の未入力、無効な参照、効果に必要な下位項目不足などは「入力内容整合チェック」「ビルドして適用」の検証対象です。「ビルドせず適用」はこれらを省略します。たとえばkindをstatusにすると状態選択欄が必要になります。ドロップダウンは型と登録データを参照します。

英語欄の日本語文字、台詞以外の括弧、文頭空白、範囲外数値等は警告として表示される場合があります。**警告がないことは、意図した動作を保証しません**。確率などは小数刻みで操作できます。一意性の範囲はデータごとに異なります。

ビルドエラーにはファイルや行位置から対象のタブ・定義へ移動するリンクがあります。解析できない診断はログで確認します。式から生成される定義は、生成結果ではなく生成元を編集します。

## 最新情報に更新

外部でソースや型を変更したら「最新の情報に更新」を使います。選択肢の追加は型・登録情報から取得します。構造の増減や変更は契約差分として通知され、変更ファイル・要素と修正依頼用の文章をコピーできます。

下書きの作成後に同じ本体ファイルが外部で変更されている場合、上書き適用は拒否されます。下書きを退避し、本体との差を確認して取り込んでください。新しい効果の実行ロジックまでツールが自動生成するわけではありません。

## 適用失敗と復旧

「ビルドして適用」は変更ファイルをバックアップしてからソースへ書き込み、ルートの npm run build を実行します。終了コードだけでなく、想定するビルドコマンドとViteの完了メッセージも確認します。失敗・タイムアウト・完了応答不足ならソースを復元し、入力内容は下書きに残してエラーログを表示します。

下書きの標準保存先は tools/data-editor/.state/drafts.json です。STTS_EDITOR_STATE_DIRで変更できるのはこの下書きフォルダです。バックアップは別にtools/data-editor/backupsへ保存します。

| 保存物 | 用途 |
| --- | --- |
| drafts.json | サーバー側の下書き |
| tools/data-editor/backups/配下の操作別フォルダ | 編集前ファイル、journal.json、ビルド実行時のbuild.log |
| ブラウザのlocalStorage | 未反映TS入力等の編集状態 |

復元中にさらに外部変更が見つかったファイルは、外部の編集を守るため自動上書きしません。競合を解消するまで次の適用は止まります。サーバー起動時にも未完了の適用記録を調べて復旧します。復元対象はソースです。生成物 dist 全体を元に戻す保証はありません。

イベント戦闘の `battleStartConversationId` は任意の会話IDです。汎用フォームの会話候補選択・定義移動と、整合チェック時の未登録ID検出に対応します。戦闘開始の再生プレビューはなく、表示タイミングは本体で確認してください。

`CONVERSATION_EVENTS`は汎用フォームでタイトル・区分・一覧表示有無を編集できます。登録キーは`CONVERSATIONS`の会話IDと一致させ、整合チェックで未登録会話と区分外の値を検出します。Extra画面のぼかし、サムネイル、解放条件文、カルーセルは本体専用表示のため、編集ツール内プレビューの対象外です。

通常敗北は同じフォームで `defeatEnemyId` の敵を選択します。特殊敗北には `defeatWhen` を追加し、必要な敵・状態・自傷条件を指定します。整合チェックで敵別登録の重複や特殊条件との併記を確認できます。戦闘結果による分岐の再生は本体で確認してください。

会話ページの`showWhen`は汎用フォームで追加・削除できます。`minBattleTurn`／`maxBattleTurn`は任意、0以上の整数で1刻みです。負数・小数・上下限の逆転は整合チェックで警告します。参照IDや依存項目の自動追加は不要です。ターンによる絞り込み、表示ページ数、ログ、セーブ復元は本体の機能で、会話プレビューとイベント一覧では条件によらず全ページを表示します。

## 追加する内容を確認する

「＋ 要素を追加…」「＋ 条件を追加…」「＋ 項目を追加…」では、候補を検索し、右側で値を入力します。候補を切り替えても画面を閉じるまでは候補ごとに設定が残ります。自由な登録キーは既存キーと重複できません。効果・条件・敵の行動の追加も同じ操作です。

- 任意の引数や項目は必要なものだけ追加します。内側の「設定に追加」は親画面の入力に戻ります。「追加される内容」を確認し、一番外側の「下書きに追加」で保存します。キャンセル・Esc・枠外クリック・右クリックでは、その画面の変更を破棄します。
- 数値、文字列、選択肢、リスト、オブジェクト、ビルダー引数に対応します。参照や計算式は元の式を保持します。効果ごとの自動補完と整合チェックは下書きへの追加時に行います。追加後のフォーム変更は従来どおり下書きに保存します。

## 敵の行動と予告を編集する

敵の一覧で敵を選ぶと、通常・誘惑時・拘束時・追加テーブル・絶頂余韻を切り替えられます。選択した行動ごとに、日英の名前、使用条件、成功率、補正、効果、攻撃演出を編集できます。台詞や個別項目は詳細設定、敵固有の反応は基本設定から開けます。下級兵と当直などの共有行動の編集は参照元にも反映されます。共通の条件だけを変えたい場合は「この行動専用に展開して編集」で参照をその行動の条件に置き換えます。

- 「試す状態」で敵・プレイヤーの状態を組み合わせます。優先度の高い切り替え先から、本体が採用するテーブルに印が付きます。状態の追加からスタック数や通常行動の開始位置、HP・EP・ブロック、回数制限のある行動の使用回数を変えられます。試算条件は下書きに含みません。
- 通常は一覧の順で条件を判定します。特殊行動の選択率は新たに抽選するときの値です。予告済みで条件を満たす行動は本体では維持されます。「行動成功」と各効果の確率は選択率とは別に判定されます。別テーブルや条件外の行動も単独で試写できます。
- 予告をクリックするとTipsを開閉できます。数値部分にカーソルを合わせると内訳を確認できます。日英を切り替えられます。試算は敵1体、部位感度と経過ターンの成長補正は初期倍率です。実戦の履歴や複数の敵による干渉は再現しません。
- プレイヤーへの「ダメージ」では「ダメージ演出の位置」を選びます。演出と数値が指定部位から出ます。指定なしは中央、Mは演出画像だけが汚れと同じ倍率です。状態異常の発動効果からも指定できます。快感値の数値は「刺激部位（快感値）」に従います。どちらの数値も文字サイズは共通です。
- 「適用中」は現在の試算条件で使われる行動テーブルを表します。「演出を再生」で敵と攻撃のスプライトや効果音を確認します。立ち絵・敵・攻撃は同じ縮尺です。通常の待機立ち絵を基準に、指定部位を停止中に丸で示し、再生時に部位倍率を反映します。立ち絵を読み込めないときはシルエットです。素材と順序を比べる簡易試写であり、本体での移動量・間隔・ランダム配置、状態付与やダメージ数字、台詞、ボイスは再現しません。失敗時のボタンは行動成功率の設定があるときに表示されます。技と音の対応は適用済みの効果音定義を使用します。

## カード・状態異常・レリックの効果を編集する

左の一覧で個別の定義を選ぶと、効果エディターとゲーム内の説明が並びます。数値や文章を入力すると右の表示が更新され、入力を確定すると下書きに保存されます。日本語と英語を切り替えて確認できます。

- カードは使用条件と効果を分けて編集します。対象全員が同じ条件を満たす必要があるときと、個々の敵を絞り込むときは判定する場所が異なります。後者には効果ごとの「対象の絞り込み」を使います。繰り返しの中身と選択肢も個別に編集できます。
- 状態異常は付与時の条件、発動時点、発動条件、倍率補正、効果の順で確認します。レリックも発動時点ごとに条件と効果を設定します。発動率や基準値に対する割合は百分率で入力します。50% はデータ上の 0.5 です。数値の基準を変更するときは、同じ保存値が違う単位になるため、表示された数値も確認してください。
- 矢印や複製・削除は実行順や実際の効果も変更します。複数の条件はすべて満たす必要があります。新しい発動時点には続けて効果を追加してください。各行の詳細設定や上の「詳細フォーム」で個別のルールや台詞も編集できます。
- カードは山札での説明を表示します。戦闘中の倍率、対象の選択、表示幅に応じた改行は含みません。Tips は付与先やイベントごとの文章があれば切り替えられます。固定文や表示対象外のルールは数値を変更しても文章に反映されない場合があります。感度レベルのように処理で生成される定義は個別の編集対象外です。適用前に入力内容整合チェックも行ってください。

## 立ち絵タッチと背景切り替えの標準値

立ち絵タッチでは立ち絵と反応の段階を選び、判定範囲の円を参考に画像をクリックします。頭は口より上の不透明な部分で判定します。「試す」でも揺れ・沈み込み・淫紋の広がりを再生できます。確認用に立ち絵を中央に配置し、タッチ条件を満たしたときの動きだけを試します。音声、戦闘中の制限や快感値処理は含みません。

背景切り替えの標準値では、白フラッシュと上下振動の点をつかみ、左右で時刻、上下で明るさや位置を変えます。両端の時刻は固定です。ドラッグ中は対応する瞬間を表示し、離すと下書きに保存して再生します。上下振動には切り取り余白が必要です。左右振動は余白がなくても動きます。画像の選択と「振動を試す」は試写専用です。振動の開始時刻と長さは例として自動計算し、会話ごとの指定は変更しません。

上部のタブ、会話ページ一覧、立ち絵の派生画像列では、横に収まらない場合にマウスホイールで左右に移動できます。

## 会話イベントの編集と再生

タイムラインの行を左右にドラッグすると開始時刻が変わります。開始・終了が他の行の端や点滅の開始に近づくと線が出て吸着します。Altを押しながら動かすと自由に調整できます。行にフォーカスして左右キーで1ms、Shift併用で10ms動かせます。離した時に下書きへ反映します。振動と背景は独立し、煙の各層は間隔を保ちます。時戻し音・心音は対応する演出と連動します。暗さの変更開始は前ページと暗さが異なる場合に動かせます。自動再開するベース、前ページから継続した声は時刻の参照専用です。

背景切り替えの標準値では横棒の移動は試写だけに反映します。グラフの点は目盛りや画像交換位置に吸着します。敵の放出タイミングは両端のほか横棒全体も移動できます。ボイス試聴では波形の色帯の左端をドラッグすると終了を固定したまま有効な区切りに吸着し、音源の下書きに反映されます。会話から参照中の区間を変更した場合は区間を選び直してください。


1. 「会話イベント」でタイトルかIDを選びます。上のページ一覧には、本文の冒頭と設定した演出が表示されます。「次の演出へ」で切り替えを指定したページを順にたどれます。
2. 左側で種別、日英の本文、背景、立ち絵、音、表示ターンを編集します。本文の言語はプレビューにも反映されます。複製・追加は現在のページの直後に入ります。ページの移動や削除は前後のつながりも確認してください。
3. 切り替え先のページを選び「最初から」で直前のページからの[背景演出](../manual/events.md)を再生します。「繰り返す」を有効にすると、終了後に少し間を置いて同じ演出を再生します。速度は等速・半速・4分の1から選べます。再生位置をドラッグするとその時点で停止します。
4. 時間はミリ秒で入力するか、秒換算を見ながらスライダーで調整します。各帯はページ表示からの時間を示します。「最後の光に合わせる」は現在の点滅設定から振動開始と長さを設定します。その後、どちらの時間も個別に編集できます。振動だけなら「即時切り替え」と「背景を振動」を選びます。
5. 数値と本文は入力確定時に下書きへ保存されます。再生操作、速度、プレビューの本文表示は本体へ保存されません。従来の「詳細フォーム」と「TypeScript」も使用できます。背景の切り取り設定は「背景・スチル」で保存したものを使います。最初のページと前後の背景が揃わない場合は、背景切り替えは起きません。

「ボイス」でベースを1つ選び、「＋ 区間ボイス」で必要な数だけ声を重ねます。「音源から」では固定区間またはランダム開始点のあるファイル、「種類から」では用途を先に選びます。音源名の横の指標は参考値です。候補の ▶ は試聴、■ は停止、名前を押すと下書きに反映します。「本絶頂区間のみ」は本絶頂が登録済みのときに選べます。「絶頂終了区間をつける」はチェック時に開く候補から終了区間を選ぶと確定します。別の音源でも構いません。

開始時刻はページ表示からのミリ秒です。新しい行には直前の設定が終わる時刻を仮入力します。必要に応じて重ねると後の声が優先されます。再生中に「次 ›」で進むと、開始済みの区間と同じベースの継続を確認できます。単独ページでベースは最低5秒、最後の区間からは最低1.2秒分の再開をプレビューします。ゲーム中の長さはページ送り次第です。プレビューの「ボイス」と「効果音」は試聴のオン・オフで、保存設定には影響しません。

「音源から」の先頭には、ランダム開始点があれば「ベースボイス切り出し」が出ます。選択時だけ連続区間数を指定できます。Gaggedをオンにすると対応音源に絞り込めます。

「音楽・効果音」では分類を選び、効果音を複数追加できます。開始時刻は音ごとにページ先頭からのミリ秒です。再生上限は各音の開始時刻から数えます。「ページに重ねる演出」の心音は、音色と2拍目の間隔を組み合わせて候補ごとに試聴できます。

本文と立ち絵は配置の参考です。戦闘中の会話ではイベント戦闘の背景を補います。敵や戦闘UI、BGM、変数展開やゲーム固有の文字装飾は再現しません。「会話背景の切り替え」タブでは時間と白さ・振幅の設定点を、「会話ウインドウ・自動送り」タブでは話者ごとの配色見本を確認できます。

## 登録内容の一覧

カード・レリック・状態異常・敵・会話・イベント情報では、左のグループ名を選ぶと登録内容を比較できます。表の検索欄で表示内容を絞り、行を選んで編集します。表は定義から読み取れる項目を表示します。戦闘中の倍率や条件分岐を適用した結果は含みません。詳細フォームに切り替えると、従来の構造も確認できます。

## 背景・スチル

1. 「背景・スチル」タブで、左の一覧から画像を選びます。上段の「画像ごとの共通設定」は同じ画像の全使用先に適用されます。ステージ、イベント戦闘、会話の欄から選ぶと、その使用先の同一画像だけ上書きできます。同じ会話内で複数ページに登場する画像は設定を共有します。
2. 「変形合わせ」は全体を16:9に伸縮します（初期値）。「切り取り」は比率を保って画面を埋めます。縦長の絵は上下、横長の絵は左右の余剰部分を配分します。スライダーは切り捨てる総量に対する上または左の割合で、0～100%を1%単位で設定できます。0%で上端または左端を残し、50%で中央、100%で下端または右端を残します。16:9の原画にはスライダーが出ません。
3. 「原画で切り取り範囲を見る」で残る範囲と暗くなる範囲を確認します。チェックを外すと本番の構図に戻ります。個別設定を解除するときは「共通設定を使う」を選びます。参照する共通設定は保存済みの値です。
4. 「この設定を保存」で選択中の1件を [backgroundFrames.json](../../src/data/backgroundFrames.json) に直接保存します。TypeScriptの下書きとは独立しています。未保存の変更（●）はページ内の移動では保持されます。「変更を取り消す」は現在の1件、「再取得」は全件の変更を破棄して最新の一覧を読み直します。配布版への反映には再ビルドが必要です。

対象は `assets/image/background/` と `assets/image/event/` の直下です。タイトル用サブフォルダは対象外です。左の小画像は原画の識別用で、右のプレビューに設定が反映されます。会話の文字・立ち絵の重なり、暗転・遷移はプレビューに含みません。敗北刻印のTipsはこの設定にかかわらず原画全体を表示します。上下の余白を使った振動は[会話ページのbackgroundTransition](../manual/events.md)で設定します。開始までの時間と長さはそれぞれshakeStartMsとshakeDurationMsで指定します。立ち絵の配置プレビューにも保存済みの戦闘背景設定が反映されます。

## プレビュー

`cardText.ts` の `TIP_PLAIN_PHRASES` では、Tips内で用語リンクにしない語句を編集できます。例えば「集中できない」を登録すると、その中の「集中」はリンクになりません。実際のホバーはゲームで確認します。

立ち絵のEP部位位置・淫紋位置も編集できます。部位を選んで画像全体の窓をクリックすると画像基準の比率座標を保存し、ゲーム画面窓へ変換して表示します。未設定部位の既定位置は画面基準で、ゲーム画面窓だけに表示します（画像倍率・Offsetに追従しません）。B1/B2とC/V/Aの一括・個別指定、淫紋位置なし、既定位置への復帰に対応します。演出位置も配置と同じく画像ごとに一時保持し、「実装値に戻す」「プレビュー値を下書きへ反映」の対象です。参照画像の演出位置は参照元へ移動して編集します。詳細は [立ち絵の演出位置](../manual/assets.md#立ち絵のep演出淫紋位置) を参照してください。

「EP演出・淫紋の位置」の便利機能は通常モード・部位指定モードの両方で使えます。

- **一つ上と同じにする**：`CHARACTER_PORTRAITS`の実装順で直前の立ち絵から、全EP部位と淫紋位置をプレビューへコピーします。検索による絞り込みは順序に影響しません。コピー元に編集中のプレビュー値があれば優先し、参照定義の場合は参照元の設定を使います。先頭項目では無効です。
- **設定値をコピー／設定値をペースト**：現在のプレビューの全EP部位と淫紋位置をツール内に保持し、別の立ち絵へ貼り付けます。コピーはページを再読み込みするまで保持します。未設定部位や淫紋なしもそのまま置き換えるため、貼り付け先にだけある指定は削除されます。倍率・Offsetはコピーしません。参照定義はコピーのみ可能で、変更する場合は参照元を編集してください。

どちらも本体・下書きへは即時保存しません。プレビューで確認して「プレビュー値を下書きへ反映」を押してください。

「部位指定モードへ」で画面を広く使う専用表示に切り替わります。左端に検索付きの項目一覧、その右に画像全体、右上は「移動・淫紋・M / B・B1・B2 / C/V/A・C・V・A」のラジオ選択と座標・淫紋有無、右下はゲーム画面と「実装値に戻す」です。一覧の幅は画像全体の窓を狭めて確保します。一覧のクリック・上下キーでモードを保ったまま別の立ち絵へ移動でき、項目選択時は一覧のスクロール位置を維持します（部位指定モードでは選択項目への自動スクロールはしません）。画像ごとの編集中の座標は保持されます。立ち絵以外の定義を選ぶと通常表示へ戻ります。画像はホイールでカーソル位置を中心に拡大縮小、右ドラッグで移動、「全体に合わせる」で表示倍率と移動をリセットできます。このズームは確認用で、保存するdisplayHeightや座標は変えません。左クリックで選択部位の座標を指定します。「移動」を選ぶと画像全体窓のカーソルが移動用になり、設定済みの座標マーカーを左ドラッグで動かせます。同じ座標の部位・淫紋はまとめて移動します。別の座標や未設定の部位は変更しません。移動範囲は画像内に制限し、ゲーム画面側のマーカーにも即時反映します。「通常モードへ」またはEscで戻れます。モード切り替えで編集中の座標は失われず、専用表示の下部からも「プレビュー値を下書きへ反映」を実行できます。


- スプライト：フレームサイズ、フレーム数、fps、表示寸法、不透明範囲を確認し、明示的に下書きへ反映します。素材用スプライトチェッカーは左の専用項目から開き、任意のローカル画像を試すだけで本体には保存しません。
- 立ち絵：画像全体の窓と、その約3倍幅のゲーム配置窓を並べます。ゲーム内の画像を左ドラッグするとoffsetX/Y、左の縦スライダーを動かすとdisplayHeightが変わります。数値欄でも入力できます。調整後の3値は立ち絵ごとに一時保持されます（ツール画面の再読込まで）。AからBへ移るとB自身の配置（調整済みならBの一時保持値）を表示し、Aへ戻るとAで調整中だった値を復元します。「実装値に戻す」は選択中の立ち絵だけを**本体ソースの配置**へ戻し、他の立ち絵の調整値は変えません。未適用の下書き値ではなく本体の値です。新規で本体に未登録なら本体の既定配置を使います。「プレビュー値を下書きへ反映」は現在選択中の立ち絵だけを更新します。参照画像は調整・比較はできますが、保存する場合は参照元へ移動してください。画像参照の説明は窓の下にあり、参照元名から元の配置編集へ移動できます。確認窓は配置の目安で、戦闘演出を完全再現するものではありません。
- カード：共通説明生成器による日英の基礎値プレビューです。実戦の全補正を再現するものではありません。
- カード画像・レアリティ縁：`CARD_ARTWORK`のカードを選び、normal・prologueや部位別の横並びボタンで画像を選び、配置・回転・倍率・左右反転を調整します。横に収まらない場合はホイールで送れます。点印はプレビューの未反映の調整です。カード左の縦つまみがサイズ、下のつまみが回転です。左右反転は位置の設定値を保持して回転角の符号も切り替え、カード中心で現在の切り抜きを鏡映します。枠とレアリティ色の下書きもプレビューへ反映します。`CARD_RARITY_FINISH`の各色と`CARD_FRAME.background`はカラーピッカーで設定できます。
  - 「画像の端の処理」は画像ごとに設定します。縮小ぼかしは従来の背景色へなじませる方式です。拡散ぼかしは画像の縁に近い色を周囲へ広げます。ぼかし幅0でも余白に色が入ります。「名前・説明欄を重ねる」を外すと下端も確認できます。
  - 数値欄は空にすると自動に戻ります。上下キーと▲▼は自動値から指定方向の次の値へ移動します。▲▼を長押しすると、刻み幅を保ったまま徐々に速くなり、離すと止まります。倍率は0.001、回転は0.1度、それ以外は1px刻みです。画像がない場合、画像サイズに依存する中心と倍率は手入力できます。
  - 「プレビュー値を下書きへ反映」はそのカードで調整した複数の画像をまとめて保存します。「下書きから再読込」はそのカードの未反映の調整をすべて取り消します。「この画像の下書きを破棄」は表示中の戦闘区分・部位だけを下書き開始前の設定に戻します。ほかの画像の下書きと未反映の調整は残ります。画像を共有している場合は参照元で操作します。
- 動作プレビューでは、入力欄が下書きの編集用、見本側のスライダーやボタンが試作用です。動画は「最初から」で繰り返し、時間軸のドラッグで停止・移動、速度欄で等速・1/2・1/4を選べます。設定の追加や見本にない項目は「詳細フォーム」を使います。
- 「UI演出」では行動予告の配色・文字サイズ、レリックと状態異常の行間や折り返し、立ち絵点滅、チュートリアルの暗転と入力解禁の前後関係も確認できます。行動予告の数値・敵・カード・アイコンは配置確認用の例で、字体や装飾は簡略化しています。
- 「戦闘背景・登場演出」は画像名から背景を選び、割り当て先の切り取り設定で表示します。登場順は左から1番としてドラッグまたは移動元・移動先の順にクリック。プレイヤーの回転と敵ごとの表示開始時刻を確認できます。敵の行動間隔は3体の動作時間を試しに変え、最低間隔で生じる待ちを確認します。
- 「ブロック演出」は獲得・完全防御・破壊を切り替えます。銀色や反射光、破片は近似で、火花や描画順はゲームで確認します。
- 「カード種別」は属性の表示名と色を並べて確認できます。「レアリティ」は%で編集し、合計不足によるコモンへの加算と過剰分の切り捨てを反映した抽選割合を表示します。候補不足による代替は含みません。
- 左リボンは見出しをクリックするたび開閉し、タブごとに状態を保存します。左端の小さな三角は開閉状態の目印です。
- 上部ヘッダーの「最新の情報に更新」の左にある「全タブから検索」では入力した言葉を含むページをタブ名、見出し名、小項目名、見出し内容、小項目内容の順に表示します。名前・ID・保存済みの下書きの文章や数値も対象です。未反映の入力欄や試聴用の素材ファイルの中身は含みません。クリックまたは上下キーとEnterで移動、Escで検索を終了します。タブ名はそのタブの初期ページへ移動します。
- 「UI演出」→「行動予告の文字サイズ」では行動名・区切り・括弧・selfと、プレイヤー・敵自身それぞれのダメージ・快感値を設定できます。見本側ではHP・EPを0にして省略し、補正時の太字も比較できます。敵タブでも保存済みの文字設定で行動ごとの予告を表示します。
- 「ゲージとブロック」の「液跡の変化」「溢れる雫」「黒枠の雫」はゲームと同じ描画処理を使います。液跡はターン待ちを省略し、黒枠の中央への移動は500msの見本です。溢れる雫は設定した最短時間で確認できます。
- 「チュートリアルTips」「特殊行動テーブル名」「カード説明・用語Tips」では、対象やページを選んで日本語・英語を編集できます。チュートリアルは表示基準とXYの補正位置を簡易画面に反映します。敵や手札の実際の位置、強調と用語リンク、文章内の置換結果はゲームで確認してください。
- 「敵」→「通常戦闘の敵編成・再抽選」では、ステージと危険度を変え、敵スプライト・直近5回の抽選履歴・次回の編成確率を確認できます。1体目の重みは除外前の値です。再抽選では直前と同じ組み合わせを避け、再生ボタンは同じ編成の動きだけを繰り返します。設定を変えると履歴をリセットします。ステージ、危険度、履歴は試行専用です。
- 「UI演出」→「アイコンとレリック発動時の光」は実サイズと4倍で発動・カウンター・代替表示を比較できます。光は近似で、方向数は本体だけで確認します。「クレヨンの描き替え時間」ではゲームの画用紙と筆跡でターン切り替えを再生します。時間の単位は秒です。
- 「EPハート・立ち絵淫紋演出」は標準立ち絵・実画像を使い、部位と快感値を選んでハートの軌道や到着までの時間、通常発動時の淫紋の広がりを確認します。ゲージと敵の位置は目安です。重なり順や発動条件などは詳細フォームで編集します。
- 「UI演出」のレリック配置は設定ボタンと必要な余白（緑）も表示します。個数を増やして折り返しを確認できます。立ち絵の待機は実画像を選び、接続部位や余韻数を変えて比較できます。「動きを5倍に強調」で小さな差を見分けられます。シークすると同じ動きに戻り、「間隔を再抽選」で別の間隔に変わります。切り替えとホバー待ちでは前後の画像を指定し、表示の重なりを低速再生できます。
- カード属性の色は色見本をクリックして選択します。カード選択・回収・変換の動作見本では候補の枚数、回収の軌道、変換時間、選択色を確認できます。
- 会話ウインドウでは配色、背景の濃さ、デザイン選択ボタンの有無を確認できます。自動送りの待ち時間は試し書きの文字に合わせて更新されます。試し書きや動作見本の画像・条件は下書きに保存しません。
- 「UI演出」→「手札背景の煙とターン色」（`HAND_BACKGROUND`）では、奥と手前それぞれのプレイヤー色・敵色・不透明度・速度・高さを編集できます。色コードの上のボタンには選択中の色が表示され、クリックで変更できます。不透明度は0で非表示、1で元の濃さです。両層共通の色変更時間は左から右へ切り替わる時間（ミリ秒、0で即時）です。下端の不透明補正には各層の不透明度が後から掛かります。煙の高さは画面下端を固定して1～720pxで指定します。不透明にする高さが各層の下限です。速度は正で右、負で左、0で停止します。プレビューで両ターンを切り替え、「補正なしで比較」で高さを変えずに素材の透け方を試せます。本体で補正を外す場合は高さを0にして適用します。背景は既定の戦闘背景の例です。立ち絵配置の「UIを重ねる」でも煙を重ね、「敵ターン」で切り替えられます。
- End Turnの明滅・ホバー拡大・長押し拡大：UI演出タブの`END_TURN_PROMPT`、`CARD_HOVER`、`CARD_INSPECTION`を編集します。全項目が必須で参照IDの選択はありません。`nonTargetAlpha`は自動対象カードのホバー中に対象外の敵本体に掛ける不透明度です（0～1、1で通常表示）。`scales`は小・中・大の正の倍率3個を昇順で指定し、`openMs`は`progressStartMs`より大きくします。倍率の符号・不透明度・時間などの範囲外は警告、倍率の個数不足や長押し時刻の逆転は整合チェック対象です。進捗円と影の色はカラーピッカーでも指定できます。プレビューで明滅の通常時との比較、ホイールによる段階切り替え、長押しの進捗、一覧の詳細表示を試せます。立ち絵プレビューの手札は通常配置の簡略表示なのでホバー・長押し設定は反映しません。カードの描画や影は簡略表示です。
- 選択時発光：UI演出の`SELECTION_GLOW`を開くと、下書き値でカードの脈動と敵の一度きりの発光を確認できます。使用不可色はエナジー不足や状態異常による拒否時にも使われます。プレビューではカードで色を確認でき、エナジー枠や状態異常アイコンの動きは対象外です。敵は仮の輪郭による概略表示です。ゲーム内のWebGL描画の確認は実機で行ってください。
- 立ち絵の待機モーションは「UI演出」の `PORTRAIT_IDLE_MOTION` で調整します。配置プレビューは静止しているため、呼吸のテンポや各方向への動きは戦闘画面で確認してください。
  余韻の振動頻度は、最大倍率を `aftershockMaxRate`、その倍率に到達するスタック数を `aftershockMaxRateStacks` で指定します。

チュートリアルTipsで本文からカードを開く場合は、ページの `relatedCardIds` でカードIDを選択します。`highlightCardId` は手札の強調に使います。状態異常やレリックのTipsでは効果の `cardId` が自動で参照されます。

チュートリアルTipsの`pages[].highlightPlayerStatuses`は状態異常IDを選択する配列です。指定した状態異常のアイコンを強調し、本文中の状態異常名にホバーTipsを付けます。位置に `endTurn` または `enemyIntent` を選ぶと、対応するボタンまたは行動予告も強調します。「定義へ移動」で説明元へ移動できます。Tips全画面のプレビューはなく、強調・ホバー説明の動作はゲーム内で確認してください。`BattleEventContext.cardSelfEpDamagePlan`などの実行時情報は手入力する設定ではありません。

ファイル追加・変更時は周囲の引用符、キー表記、インライン／複数行形式をなるべく引き継ぎます。複雑な式を含む場合はTS表示も確認してください。ツールは単独フォルダとして削除可能で、本体の起動・ビルドには依存されません。

流体リボンはUI演出タブの `RIBBON_HUD` で設定します。汎用フォームで色配列・放出段階・ランダム範囲を編集でき、`retainedBlockRelicIds` はレリック選択と定義移動に対応します。色3個、範囲2値の順序、放出段階の時間順・減少順・最終残量は整合チェック対象です。数値の範囲外は警告します。単位・必須項目は [演出マニュアル](../manual/presentation.md) を参照してください。動作プレビューは待機・上昇・敵の放出を切り替えられます。敵の放出は両端のつまみや矢印キーで開始・終了を調整し、初回の開始からの経過時間と各回の残量を確認します。汚れ・ブロックの破壊やランダムな減衰は本体で確認します。保存済みのコンペは本体の変更に連動しません。

`RIBBON_HUD.playerDrain.minDuration` は溢れ演出の最低時間（必須、正のms）です。汎用数値フォームと範囲警告で編集でき、点滅後の継続と再発動時の上書きは本体で確認します。

EPバーは次の3か所で調整します。各項目の「?」で単位と効果を確認できます。

- `epResidue` で枠内の液跡の濃さを `fresh ≧ faded ≧ faint` の順に設定します。雫の間隔はpx、追従率と裾の広がる確率は0～1です。
- `epRim` で黒枠の下の雫を調整します。`travel` はバー幅に対する比率（0超～0.5）、`height` は高さ（正のpx）で、どちらも最小・最大の順に2値を指定します。
- `epFlex` で黒枠と液体の変位、待機時の収縮、快感値上昇・点滅・敵の放出時の動きを設定します。`idleTempo` の倍率は1が等倍です。敵の収縮は `enemyPulses` の先頭2件を使うため、放出は2件以上必要です。

ボイス試聴の簡易EPバーは上昇タイミングの確認用です。汚れ・雫・収縮膨張の下書きは反映されません。

## 本体変更後のツール追従確認（開発者向け）

カードの`availability`、選択効果の`choices/takeCount/growthUses/connectionParts`、状態の`epGrowthPerTurn`は汎用フォームから編集します。effectのkind選択時に必要なオプションを自動追加し、空の必須値・選択肢不足・不適切な対象・閲覧枚数・成長回数を整合チェックで通知します。cardIdと状態IDは既存の参照候補・定義移動を使います。カード説明プレビューは選択効果も日英の初期値で表示し、個体の成長・選択画面・変換アニメーションは本体で確認します。「カード選択・変換UI」タブのCARD_TACTICS_UIは汎用フォームで編集し、専用の動作プレビューはありません。

`node tools/data-editor/check-contracts.mjs`は本体と対応済み定義の差分を表示する読み取り専用コマンドです。差分ありは終了コード1、差分なしは0です。フォーム・ヘルプ・参照・入力制約・保存形式・関連プレビューを確認し、必要な修正後に確認した項目だけ`schema-baseline.json`へ反映します。単位や意味だけの変更は定義差分では検出できないため、別途確認します。作業手順はリポジトリの`AGENT.md`に定めています。

状態異常の `durationTurns` では、固定ターン数と「付与スタック数を加算」を切り替えられます。固定に切り替えた直後は1ターンで、数値欄から変更できます。

状態異常の`visuals.applied`（スプライト演出）と`visuals.appliedLabel`（付与名の自動配色の上書き・部位表示・非表示）は汎用フォームから編集できます。静止ハート画像の配列・表示幅・放射距離・移動時間は「EPハート・立ち絵淫紋演出」タブで編集します。移動時間はEP表示の遅延にも適用されます。状態付与のLoveスプライトの再生設定は「エフェクト・UIスプライト」タブにあります。EPハートの吸収と状態付与演出の組み合わせは本体で確認してください。

EPハートの扇角度・曲線幅・放射終了時点のばらつきは「EPハート・立ち絵淫紋演出」で設定します。BlackLove属性とuniqueSprites（同時発生時の素材重複防止）は汎用フォームで編集でき、シート単体は既存のスプライトプレビューで再生できます。複数の飛行軌道・発生数の見え方は本体で確認します。


カード選択UIの`takeColor/discardColor/selectedColor/queuedColor`は色入力、`selectedAlpha`は0～1、`inspectGroupGap`はpxで編集します。取得／捨て札枠の色と間隔、除外選択の常時発光、使用予約中の発光と順番の文字色を制御します。変更は汎用フォーム・TS保存に対応し、画面の動作プレビューは本体で確認します。戦闘中の除外札履歴は実行時データのため編集ツールの設定対象ではありません。

### 接続・連鎖型カードとレリック

レリック定義の`flavors`は既存の汎用フォームで編集できます。`comboRules`の実行キューからも定義側の`Relic.Trigger`が呼ばれますが、対象の抽選・発火回数・条件による文章選択の実戦プレビューはありません。表示タイミングは本体で確認してください。

`generatedExhaustDamage`のフレーバーは一度の除外処理につき1回です。この集約は本体の固定動作で、編集項目の追加はありません。

我慢の付与には効果`epHold`、対象`player`、付与量1を指定します。カードの`availability.epHoldNotArmed`を有効にすると、待機中の使用を禁止できます。`message`に拒否時のログを日英で記入します。`setEp` で0を指定すると我慢の蓄積分も消えます。未発動の我慢は残ります。蓄積値は戦闘内で決まるため、説明プレビューでは共通の我慢の説明を確認できます。

カードの`connection`・`recallFromDiscard`・`availability.reserveRoomRatio`、効果の`sequence`・各消費量、レリックの`comboRules`は汎用フォームで編集できます。repeatSequence選択時はsequenceを自動追加します。状態ID・部位・カテゴリは型から選択し、数値の範囲は警告と適用時の検証で確認します。日英のカード説明プレビューは共通生成器を使用します。連鎖の実ダメージ・残り手札・反撃の発動回数・保留画面の動作をツール内でシミュレートする機能はありません。本体のデバッグ戦闘で確認してください。


カード表示文の`CARD_BOOLEAN_CONDITIONS`は条件IDごとのyes/noを汎用日英フォームで編集できます。カードプレビューにも下書きを反映します。`CARD_TEXT_PHRASES.blockToHpDamageAmount`は手札での計算済み量の文です。ツールのカードプレビューには戦闘中のブロック値がないため、`CARD_EFFECT_TEXT.blockToHpDamage`の基本説明を表示します。

欲情Lvの共通Tipsはカード表示文の `CARD_SYSTEM_TERMS.arousalLevel` で編集します。手札・山札・ツールのカードプレビューは共通の `CARD_TEXT_PHRASES.arousalGain` を使います。各段階のTipsでは、同じ `exclusiveGroup` の次の `groupRank` の状態名を自動で表示します。

`targetOccupancy`は汎用フォームで編集できます。parts（M/V/A）とkinds（insert/intruded）は必須の配列で、空配列・重複を整合チェックで検出します。requireFreePartは任意の真偽値、既定falseです。部位・種別に外部ID参照や数値単位はなく、通常のオブジェクトとして保存します。使用可否・対象切り替え・拒否ログの戦闘中プレビューは提供しません。設定の意味は[カード](../manual/cards.md)を参照してください。

targetOccupancyのkindsにinsertを含む設定では、選択敵がparts外に挿入中なら使用不可です。状態付与では敵1体につきInsertA/V/Mの1種だけを許可します。これらは本体の実行時制約であり、入力フィールドの追加はありません。編集ツールの静的プレビューでは対象敵の占有状態を再現しません。

Gaggedの発声差し替えは既存のconditions／linesで編集します。カード処理中の自身が快感を受ける部位だけを条件にする場合は `activeCardSelfEpPart` と対象部位を選びます。条件付き候補と無条件候補を同じ配列で扱い、元のランダム候補を保つ場合は無条件候補もlinesへまとめます。新しい入力項目や専用フォームはありません。各イベント時点の口の占有や抽選を編集ツール内でシミュレートする機能はありません。


フレーバーの個々の行にも任意のconditionsを汎用フォームで保存できます。kind・textを保ち、必要な条件だけを追加します。グループ条件は優先順位、行条件は同じ候補群からの除外に使います。快感値ログ（`Effect.EpDamage`）の我慢分は `flavorValue` の `epHeld`、解放分は `epReleased` がtrueの行です。EP反応の我慢条件は `flavorValue` の `valueKey` に `epHoldArmed`・`epHoldTriggered`（真偽値）、または `epHoldCardRoll_カードID`（0以上1未満の乱数、IDを直接記入）を指定します。詳細は[EP反応の発生源](../manual/effects.md#個々の文章の条件とep反応の発生源)を参照してください。これらの値やEP反応の発生源フラグ、敵死亡時connectionPartsの実値は実行時に構築され、静的プレビューでは評価しません。targetOccupancy.allowOtherInsertedPartsは任意の真偽値で、噛みつく等の非挿入行動にのみtrueを指定します。日英の拒否ログに部位・敵名・占有種別を表示します。

用語の文字色やゲージの配色、ブロックの盾などは色見本をクリックしてパレットで選べます。詳細フォームでは数値・色コードの直接入力も使えます。

## 立ち絵の派生

立ち絵の変更要因は `PORTRAIT_FACTORS.priority` の順に表示します。同じ分類を複数箇所に分けて編集できます。「状態」には登録した要因だけが並び、初期設定では死亡と欲求を選択できます。「新しい閾値」では `Desiregte3` などの段階を試せます。プレビューでは確認したい共通状態を直接選び、ゲームでは戦闘中の値から自動判定します。

液体の素材・付着条件・表示サイズと寿命は「EPハート・立ち絵淫紋演出」で調整します。付着の見え方は戦闘で確認できます。[設定項目](../manual/presentation.md#戦闘立ち絵に付着する素材)

「キャラクター立ち絵」の隣にある「立ち絵の派生」で、戦闘区分のボタンを選び、状態異常・行動などを発動順にクリックします。戦闘区分が収まらない場合はホイールで横に移動できます。左側の最下部「英語に変更」で選択を保ったまま要因名を切り替えられます。「立ち絵から選択」では、立ち絵名を起点に同じ操作ができます。本体に適用済みの定義と `assets/image/character` の画像を使います。

- **選択中の組み合わせ**に、本体が選ぶ通常立ち絵と、設定がある場合のホバー差分が大きく並びます。「選択をすべて解除」で、同じ戦闘区分の通常待機に戻れます。同条件の連番画像は横に並びます。一部の要因にだけ合う場合は、採用した要因と不足した要因を確認できます。
- **派生先**には、選択中の要因をすべて保ち、要因の追加や閾値の絞り込みで画像が変わる組み合わせが並びます。ホバー時だけ組み合わせが成立する場合は、ホバー画像を表示します。要因名を押すと、その先の派生もたどれます。
- **新しい閾値**では、スタック数・残りターン数・ゲージ割合を指定できます。割合は百分率です。選択した比較が成立する境界付近の値で判定し、指定しなかった割合は判定から外します。
- **配置を編集する**には、選択中の画像か派生先の画像をクリックします。参照画像の場合は配置を共有する参照元が開きます。
- **採用要因**のボタンを押すと、対応する選択を解除できます。自動で付く `idle` は表示専用です。
- **素材を見比べる**には、フォルダ内のPNGをクリックします。「選択中の組み合わせ」の右端に、その画像が立ち絵と同じ高さで並びます。「素材一覧に戻る」で選択元に戻り、同じ画像をもう一度押すと選択が外れます。
- 比較した素材は、拡大表示の「素材一覧に戻る」の隣にある「追加して配置を編集」からも登録できます。「ホバー用として追加」の設定は素材一覧と共通です。
- 素材を上書き・追加・改名・削除した後は、素材フォルダの横にある「最新の状態に更新」を押してください。サブフォルダも再読み込みし、同じパスにある選択画像は比較枠に残ります。フォルダ選択画面が開いた場合は、同じフォルダを選び直してください。
- **未登録素材の登録**の「未登録素材表示」を押すと、`assets/image/character` 直下にあり、本体と下書きのどちらの `CHARACTER_PORTRAITS` にも登録されていないファイルが並びます。PNGのサムネイルをクリックして素材を選びます。フォルダの内容を変更したら、一覧を閉じて開き直してください。
  - **登録して配置を編集**は、元の名前から読み取った戦闘区分・要因・差分番号を表示します。新しい組み合わせは、元の名前の先頭から一致する最も近い派生元の通常・ホバー差分の直後に配置します。派生元がなければ末尾に追加します。
  - **追加して配置を編集**は、タブ上部で選択中の戦闘区分・要因の順序・ホバー指定に合わせて登録します。すべて一致する未登録PNGは元の名前と差分番号を使い、それ以外は表示中の登録名に改名します。元の名前が命名規則に合わないPNGも使えます。
- **フォルダから立ち絵を追加**で素材フォルダを開き、PNGを選びます。必要なら「ホバー用として追加」にチェックし、登録名を確認して「追加して配置を編集」を押します。新しい条件の配置行は派生元の通常・ホバーの連番をまとめた直後に追加します。派生元の配置行がなければ末尾です。高さ・位置・部位座標を調整し、「プレビュー値を下書きへ反映」後に本体へ適用してください。
- **画像を修正するとき**は、登録済みの立ち絵なら `assets/image/character` のPNGを保存してください。表示中の派生タブが変更を検知し、表示に必要なサムネイルを更新します。Chrome・Edgeの素材フォルダ選択では、取り込み前の素材を編集した場合も一覧と比較枠に反映されます。素材は登録時にコピーされます。

## 会話の煙と効果音

「会話イベント」で煙を表示する各ページに `smog` を追加してオンにします。省略またはオフで消えます。最初にオンにしたページで出現位置、倍率、各層の間隔、収縮・拡大時間を調整します。最初にオフにしたページで消去開始、間隔、フェード時間を調整します。

「会話イベント」の各ページに `se` を追加し、同時に鳴らす音を1件ずつ `SE_FILES` から選びます。長さを制限する時だけ `seDurationMs`（1以上の整数、ms）も指定します。音を外す時は時間指定も削除します。「最初から」で暗転、煙と同時に鳴ります。効果音のチェックで消音できます。半速・4分の1速では音も遅く低くなります。プロローグの prologueTurn3 では「力が欲しいか？」で出現を、「！？」で消去を確認できます。前ページから引き継ぐ煙は表示が完了した状態で再現します。

「効果音」では登録済みの音をIDやファイル名で探し、▶で試聴します。新しいMP3は assets/se 直下に置き「素材を再読込」→「＋ 新規登録」→「未登録の素材」から選択します。ID、音量倍率を指定し「下書きに反映」すると会話の候補に加わります。候補追加はランダム抽選、会話で複数のIDを選ぶと同時再生です。ゲームへ反映するときは効果音と会話の両方を適用してください。

## 項目を探す・優先順を変える

タブ列の上でホイールを回すと左右に移動します。左一覧の見出しで分類を開閉できます。状態はブラウザに記録され、検索結果から小項目を選ぶと該当する見出しが開きます。カード画像は日本語名、英語名、IDで探せます。

「立ち絵の変更要因」は上段を優先し、同じ段では左から判定します。段の見出しをドラッグしてまとめて移動し、要因をドラッグすれば同じ分類の別の段にも移せます。分類を追加するときは上部、要因を追加するときは各段の選択欄を使います。×で外すと、その要因を条件にした立ち絵にも影響します。

巻き戻しの発動音 `timeAbility` と時計 `rewindClock` の音量は「効果音」の `SE_MIX` で個別に調整できます。2音の組み合わせと時計の再生時間は `TURN_REWIND_SE` で管理します。画面との同期はゲームで確認してください。

「効果音」の SE_MIX の newGameStroke はニューゲーム解放時の筆音です。音量倍率と連続時の倍率は0.01刻み、最短間隔は1ms刻みで調整できます。筆跡との同期はゲーム本体で確認します。

「効果音」の SE_MIX では、技のループ範囲とフェード時間をミリ秒で調整できます。開始・終了・重ね時間の関係は保存前に検査します。音源長との照合と試聴は[敵・技別の比較](../outputs/slime-moves.html)を再生成して確認してください。

## BGM編集

音量の初期値には効果音（`defaultSe`、0～9）も含みます。敵選択音、技単位の攻撃音、共通の挿入付与音・挿入と侵入の解除音・EP放出音、カード予約・解除音、スライムの状態付与・発動音や汚れの付着音を含む効果音の割り当て、重ね方、ランダム候補、状態付与までの繰り返し、攻撃音から防御音までの間隔は[効果音定義](../manual/audio.md#効果音)を直接編集します。BGMの試聴には効果音を重ねません。

「BGM・音量・場面割当」でループ秒数、場面ごとの曲、音量の初期値を編集できます。会話ページのbgmも音源名から選択でき、nullは停止、項目の省略は継続です。音源はbgm直下から検出し、サブフォルダの元音源は候補に出しません。未登録の音源は全体ループします。

BGM_TRACKSの曲を選ぶと試聴パネルが出ます。試聴には曲のbaseVolumeまたは共通のdefaultBgmBaseVolumeが反映されます。「ループ境目を確認」で末尾の4秒前から設定区間へ戻る動作を確認できます。試聴はクリック後に選んだ1曲だけ読み込み、別項目・タブへの移動で停止・解放します。下書き値の変更後は試聴を押し直してください。実ファイルの長さを超える位置は試聴時に検出します。通常の整合チェックではファイル存在・場面ID・秒数の大小関係・音量範囲を検証し、全曲のデコードは行いません。[設定詳細](../manual/audio.md)。

## ボイス試聴

タイトル画面用の音源は `voices.ts` の `TITLE_VOICES` で選びます。`base` は淫紋タッチ3回後、`touchB` と `touchBTurnedOn` は背景切り替え前後のBタッチに使います。`sigilTurnedOn` は4回目以降の淫紋タッチで再生する音源です。各項目には `VOICE_TRACKS` の音源キーが必要です。ボイス試聴で各音源のランダム開始点を設定してください。

ベースボイスの係数・音源指数は「ベースボイスの指標式」で編集できます。音源の代表周期や再生区間はこの試聴タブで選定します。条件ごとの選曲を聴き比べるには[ベースボイスカタログ](../outputs/voice-intensity-proposal.html)を使います。

音源の `requires` に条件を追加する場合は「複数条件に切替」を押し、配列に条件を追加します。すべての条件を満たしたときだけベース候補になります。たとえば08番は `mouthInsertion` と `maxDesire` の両方が必要です。

左の音源一覧からファイルを選びます。名前で検索でき、一覧にフォーカスがある間は上下キーでも切り替えられます。

- **一区間を聴く**　区間の時刻欄をクリックすると、その区間だけを再生します。再生中の行は金色で表示します。
- **カードの処理時間を模擬する**　ランダム開始がONの行で「次の区切りまで」の ▶ を押します。次の開始点または終了点で止まります。「最小再生時間」を指定すると、その時間（最大10秒）が経過してから最初の区切りで止まります。ループ中は先頭行のどちらかのチェックがONなら末尾で区切り、両方OFFなら次の周の区切りまで続けます。ループがOFFなら末尾で停止します。
- **複数区間を聴く**　時刻から別の行までドラッグし、「選択区間を再生」を押します。Ctrl＋クリックで離れた区間を追加・解除でき、Shift＋クリックでも範囲を選べます。末尾と先頭を含む選択は末尾側から再生します。
- **波形を拡大する**　波形の上でホイールを回すと、カーソル位置を中心に拡大・縮小します。拡大中は波形直下のバーで表示範囲を移動できます。
- **区切りを追加する**　波形をクリックして黄色い線を合わせ、「区切りを追加」を押します。ミリ秒単位でその位置から新しい区間が始まり、自動候補列に「手動追加」と表示されます。新しい地点のランダム開始は通常画面ではON、本絶頂区間の編集中はOFFです。
- **ベーステンポを測る**　1周期に相当する行をクリックするか、連続する数行をドラッグして、波形下の右端で「選択区間を1周期に設定」を押します。波形上部の紫線が対象です。▶ でその範囲を聴き、秒数とBPMを確認して保存します。別の範囲で再設定できます。端点の区切りを削除する場合は、先に再設定するか「自動に戻す」を押します。
- **自動のベーステンポ**　各ランダム開始地点から次の開始地点または終了点までの長さを平均します。末尾をまたぐ場合は次周の最初の有効地点まで数えます。試聴時のループ設定と最小再生時間は影響しません。開始地点がない場合は「未計測」です。
- **ベース音声に使わない音源**　「設定なし（-）」を押して保存すると、周期とBPMの代わりに「-」を表示します。「自動に戻す」か、区間を選んで1周期に設定すると解除できます。ゲームの再生条件は変わりません。
- **区切りを削除・復元する**　行の右端の × で、その行の開始地点を削除します。行はグレーになり、試聴時は直前の区間につながります。緑の ↻ で区切りと削除直前のランダム開始設定が戻ります。登録済みの絶頂・絶頂終了・頭タッチ・余韻消費・ダメージ・Gagged解除区間は元の時刻を保持します。追加・削除・復元も音源ごとの保存・下書き破棄に含まれます。
- **続けて聴く**　波形のクリック、区間の時刻ボタン、または秒数入力で開始位置を決め、「指定位置から連続再生」を押します。右隣の「ループ」がONなら末尾から先頭へ戻り、OFFなら末尾で停止します。初期値はONです。
- **開始地点を採用する**　「自動候補」は解析時の候補、「保存値」は最後に保存した採否（初回は自動候補）です。「ランダム開始」のチェックが保存値と異なる欄には薄い色が付きます。「終了点」をONにすると、その位置は停止専用になります。同じ行の「ランダム開始」をONにすると開始候補に戻ります。赤い全ON・全OFFは確認後に現在の音源だけに適用され、終了専用の地点は保持されます。
- **絶頂・絶頂終了・頭タッチ・余韻消費・ダメージ・Gagged解除区間を登録する**　試聴区間をドラッグし、登録したい種類の追加ボタンを押します。連続する行は1組に、飛び飛びの選択は連続部分ごとに別の組になります。同じ種類でも一部が重なる区間や、他の区間を含む長い区間を登録できます。同じ種類で開始と終了が両方一致する範囲は1件にまとまります。
- **登録した区間を試聴する**　各行の ▶ でその範囲を再生します。再生中は波形の範囲と登録行が、絶頂区間はピンク、絶頂終了区間はオレンジ、頭タッチ区間は緑、余韻消費区間は水色、ダメージ区間は赤、Gagged解除区間は紫で強調されます。左の試聴区間一覧でも現在位置の行が同じ色で移動します。登録した区間は行ごとに削除できます。
- **絶頂終了後の呼吸**　絶頂終了区間から無音に戻る際は、`VOICE_COOLDOWN.bands` の末尾の行で呼吸を設定します。実際の切り替わりはゲームで確認してください。
- **Gagged解除区間**　Gagged専用ベースから直接無音へ戻る際に、呼吸の前に流す音声を登録します。EP反応が間に入る場合は流しません。対象音源と指標の境界は [VOICE_COOLDOWN](../manual/audio.md#無音に戻るときのクールダウン) で設定します。音源は `VOICE_TRACKS` から選択でき、定義に移動できます。試聴タブでは個々の区間を確認し、つながりは戦闘で確認してください。
- **EPバーの動きを確認する**　右側をスクロールすると、表示中の区間の見出しと追加ボタンが波形の下に残ります。絶頂区間の時刻横の ▶ か、編集画面の「▶ 絶頂区間全体」で、EP 0/10 から快感値+10のときの上昇・押し戻し・点滅を確認できます。未保存の本絶頂区間も反映します。「本絶頂区間のみ」ではバーは動きません。

- **本絶頂区間を登録する**　絶頂区間の行で「本絶頂区間を設定」を押すと、その範囲だけ波形と試聴一覧に表示します。時刻をクリックするか連続する行をドラッグし、「選択区間を本絶頂区間に設定」を押します。濃いピンクの範囲と絶頂区間全体を聴き比べ、「前へ」「次へ」で別の絶頂区間に移れます。音源全体に戻った後も「本絶頂区間を編集」の右の ▶ で本絶頂区間だけを試聴できます。親の絶頂区間ごとに1つずつ設定できます。端点を削除する場合は、先に本絶頂区間を変更または解除してください。

「この音源の設定を保存」で開始地点・終了点と各種区間を保存し、「下書きを破棄」で未保存の変更を保存時点に戻します。ファイルやタブを切り替えても未保存の編集は同じページ内に残ります。左一覧の ● は未保存の音源を示します。[無音位置マップと保存先](../manual/audio.md#ボイスの無音区間と再生開始候補)

保存した区間はゲーム本体のボイス再生にも使われます。どの場面で音源を選ぶかは [戦闘ボイスの割り当て](../manual/audio.md#戦闘ボイスの割り当て) で設定します。

## 通常敗北イベントの完了時に付与する状態

CONVERSATION_EVENTS の defeatStatuses に行を追加し、effect でプレイヤー用の継続状態（remain が1）を選び、stacks に正の整数を入力します。通常敗北の完了時だけ付与されます。部位感度には対象部位のLv1とstacks=1を指定します。defeatMark を省略またはオフにすると通常付与です。オンにできるのは部位感度Lv1または Horny で stacks=1 の場合だけです。感度は各部位1回まで通常の上限と別枠で+1、Horny は欲情Lvを最大値まで1段階上げ、最低Lvが1になります。付与後のメニューと刻印は会話プレビューの対象外です。通常Lv.1～5の条件と倍率は PART_SENSITIVITY_LEVELS、実効Lv.6の倍率は MARKED_SENSITIVITY_MULTIPLIER で編集します。付与時の地の文は任意の defeatFlavor に日英で入力します。defeatStatuses が空のときに地の文だけを指定すると警告します。会話プレビューでは付与・敗北後の選択・セーブを実行しません。

### 解像度とプレビュー

CARD_TEXT_RENDERINGのscaleResolutions各行ではHD用のresolutionとフルHD用のfhdResolutionを編集できます。後者は任意で、1以上、入力刻み0.05です。省略時はHDの1.5倍になります。ツールの座標は1280×720基準を維持し、アイコンプレビューはHD用です。各解像度での最終描画は[ゲーム本体の設定](../manual/presentation.md)で確認します。

## 下書きで表示や音を確認する

[タブ・ページ別の対応表](../data-editor-coverage-ja.md) に、各設定の確認先、専用画面を使うもの、見本の制限をまとめました。

1. 「全タブから検索」で「ゲージとブロック」「カード文字」「煙の標準値」などを選びます。「詳細フォーム」を表示中なら「動作プレビュー」に戻します。
2. 左の数値を入力し、右の見本を確認します。動きのあるページは一時停止、時刻の移動、速度変更、繰り返しが使えます。短い演出を調整するときは繰り返しを有効にしてください。
3. 編集欄の確定で下書きに保存されます。見本内の条件や試写倍率、再生位置を変えてもソースには保存されません。項目の追加や削除は詳細フォームでも行えます。

画面はゲームの論理座標を使った比較用です。ゲージの描画や煙の配置、カード枠、ベースボイスの計算には本体と共通の処理を使います。表示負荷を抑えるため、ゲージの内部解像度は6倍まで、カード枠は8倍まで、文字は12倍まで試写できます。ドロー例は20枚、攻撃演出は50個までです。敵の位置、文字組み、開閉時の補間、ランダムな動作は簡略化しています。

効果音は候補ごとの再生ボタン、ボイスは音源名のボタンで試聴します。ベースボイスは各ページで比較条件を引き継ぎます。曲、効果音、音声の再生はページを離れると止まります。

### 次の会話を通して確認する

「会話イベント」で「次 ›」を押すか、現在位置のすぐ右のページを選ぶと、画像と音の準備ができ次第、前のページからの切り替えを再生します。前へ戻るときや離れたページに移動するときは自動再生しません。繰り返しを有効にすると移動先でも繰り返します。音が不要な場合は効果音のチェックを外します。

「背景の切り替え」では意識消失・時戻し・左右振動も試せます。時戻しの「発動音と時計音を同期」、鼓動の「心音を同期」はそれぞれ初期状態でオンです。開始時刻と長さを動かすと音も追従します。効果音欄への重複登録は不要です。プレビューの音声チェックは試聴だけを切り替えます。「ページに重ねる演出」で鼓動、点滅、呼吸や痙攣を個別に有効にし、遅延を指定できます。周期数や時間を0にした継続演出はプレビューでは数秒に区切って表示します。ぼかしの描画方式は本体と異なります。詳しくは[会話ページの設定](../manual/events.md)を参照してください。「背景を振動」を有効にすると形・開始・長さを別々に調整できます。動き全体を変更する際は「会話背景の切り替え」で各グラフの点をドラッグしてください。切り取り余白がないと上下には動きません。

「カード選択・回収・変換」の「効果音を再生」をオンにすると先頭から再生します。手札へ加える音と捨て札へ移す音も個別に確認できます。変換には専用音がないため、ツールのみ裏返る瞬間にカード使用音を仮に合わせます。

[本体と見本で共通の処理・簡略化した箇所](../data-editor-coverage-ja.md#プレビューで共通にした処理と見本の範囲)も参照してください。フォームで項目を増減したときは編集箇所以外のソースをそのまま残します。TypeScript欄で全文を置き換えると入力した書式に従います。

## 素材の選択と下書きの確認

音楽、効果音、ボイスの選択欄は、候補ごとの ▶ で試聴、■ で停止できます。画像は候補にカーソルを合わせるかキーボードでフォーカスすると右に表示されます。名前を押すまで設定は変わりません。会話、敵行動、カード画像の区分、用語、チュートリアルの横並びのボタンには、保存した下書きで本体と異なる箇所に「下書き」が付きます。

## イラストプロンプト

カード・会話・画像の下書き定義を含めて照合します。名称・ファイル・本文の検索と区分、下書き、不足枠で絞り込めます。新規枠は個別、または「不足枠を準備」で全件用意できます。画像のない枠にも記入できます。

本文と追加候補の下書きは同じブラウザ内に保存されます。上部の下書き一覧からも開けます。「Markdown に適用」でこのタブの全変更を確認すると、`docs/illustration-prompts.md` に反映し、適用直前の1世代を `tools/data-editor/.state/illustration-prompts.bak.md` に残します。TypeScriptの適用・ビルドとは別操作です。原本を外部変更した場合は再読込し、競合した本文はコピーして下書きを破棄した後に統合してください。既存の見出し、メモ、生成設定はMarkdownで管理します。


---

元ファイル: `docs/manual/audio.md`

# BGM・音量

[目次](../manual/README.md) / [会話](../manual/events.md) / [編集ツール](../manual/editor.md)

## 音源を追加する

`assets/bgm/`直下にMP3・OGG・WAVを置きます。拡張子を除いたファイル名が曲IDです。日本語・空白を含む名前も使えます。同じIDの拡張子違いファイルは置かないでください。ExtraのBGM一覧には最初から全曲が出ます。追加・改名した素材はゲームの再ビルドに含めます。

Extraは`BGM_TRACKS`の定義順に、左から右へ3列・7行で曲を並べます。1ページに21曲まで表示し、それを超えるとページ送りが出ます。未登録の音源は登録曲の後ろに並びます。曲名を押すと再生が始まり、再生中の曲の背景色が変わります。下部のプレイヤーで頭出し・再生・停止を操作できます。

ファイルパスをデータへ記載する必要はありません。`assets/bgm/`はGit管理外です。音源の配布・バックアップはソースとは別に行ってください。`assets/bgm/_original/`の比較用音源はゲームの検出・配布対象外です。

曲の改名時は音源ファイル名、`BGM_TRACKS`のキー、場面・会話の曲IDを揃え、旧名を曲評価コメントの後ろに括弧書きで残します。既存セーブの曲IDも引き継ぐ場合は、[saveCompatibility.ts](../../src/models/saveCompatibility.ts)の`RENAMED_BGM_IDS`に旧名→現行名を登録します。再改名する場合は過去の旧名も最新名を直接指すように更新してください。

## ループ

[bgm.ts](../../src/data/bgm.ts)の`BGM_TRACKS`で曲IDをキーに指定します。未登録の曲は音源全体をループします。

| 項目 | 必須 | 単位・動作 |
| --- | --- | --- |
| loopStart | 登録する場合は必須 | 0以上の秒数、小数可。初回は0秒から、2周目以降はこの秒へ戻る |
| baseVolume | 任意 | 曲ごとの基準音量（0～1）。省略すると共通の基準音量を使用 |
| loopEnd | 任意 | loopStartより後、音源の長さ以下の秒数。省略は音源末尾 |

位置はデコード後の音声先頭が基準です。イントロを含む音源1つにループ開始位置を設定すれば、イントロ専用・ループ専用の2ファイルは不要です。ループをイベントやタイマーで繋ぎ直さず、音声エンジンのループ区間で再生します。

ツールの「BGM・音量・場面割当」→`BGM_TRACKS`→曲を選び、「頭から試聴」「ループ境目を確認」で確認できます。境目確認は設定した末尾の4秒前からです。フォームの下書き値を使い、試聴中に値を変えた場合は再生ボタンを押し直してください。ゲームの音量設定には影響しません。試聴時に実際の音声長も表示し、長さを超える区間を拒否します。

## 場面への割り当て

同じファイルの`BGM_BINDINGS`に設定します。値は曲IDまたは`null`（停止）。各マップ自体は必須ですが、空の`{}`で構いません。

| 設定 | キー・省略時の動作 |
| --- | --- |
| title | タイトルの既定曲。必須 |
| battleDefault | 未割当の戦闘曲。必須 |
| battleThreats | 戦闘開始時の脅威度（1以上の整数）→曲 |
| stageBattles | ステージ番号→脅威度→曲。共通のbattleThreatsより優先 |
| stageRoutes | ステージ番号→道中曲。道中画面は未実装。呼出し側を追加する際の設定枠 |
| eventBattles | EVENT_BATTLESのキー→曲。通常戦闘設定より優先 |
| conversations | CONVERSATIONSのキー→開始時の曲。未指定なら直前の曲を継続 |

さらに各会話ページの`bgm`（任意）で上書きできます。曲IDで選曲、`null`で停止、項目自体を省略すれば継続します。同じ曲IDを再指定しても先頭へ戻りません。ロード時は保存された曲を先頭から再生します。

戦闘内の会話終了後は会話前の曲に戻ります。同じ曲を維持した会話では再生を継続します。報酬画面は戦闘曲を維持します。Extraで試聴した曲は、Extraの別タブ・タイトルへ戻っても維持します（停止も維持）。この試聴選択は起動中のみで、ゲームの場面ごとの割り当てを変更しません。

## 効果音

[効果音定義](../../src/data/soundEffects.ts)の `SE_FILES` に、用途をキーとして `assets/se/` 直下のMP3ファイル名を拡張子なしで登録します。ファイル名は大文字・小文字も一致させます。ファイル名を配列で指定すると、再生ごとにその中から1つを等確率で選びます。採用音源はGit管理外です。FFmpegを用意して `node tools/audio/ui-card-se/build.mjs --game` を実行すると、定義にある合成音を再生成できます。外部素材の `se_*.mp3` はあらかじめ配置してください。生成時は存在を確認し、上書きしません。試聴ページの☆を変更してもゲームの割り当ては変わりません。

- [会話ページ](../manual/events.md)の鼓動・時戻しは各 delayMs に合わせて `sigil`（指定で `blackLove`）と `TURN_REWIND_SE` をそれぞれ再生します。どちらも既定で有効です。ページ先頭の `se` とは独立し、`seDurationMs` の制限は受けません。スキップ中は開始せず、ページを離れると同期音だけ停止します。
- ターンの巻き戻しが成立すると、`TURN_REWIND_SE` の発動音 `timeAbility` と時計 `rewindClock` を同時に再生します。時計は4音目の余韻までの2,250msです。`SE_MIX` の音量倍率は発動音0.06、時計0.11です。巻き戻し中はBGMの音量を一時的に72%にし、720Hzのローパスフィルターをかけます。音量設定は維持します。巻き戻し開始時に直前のボイス・効果音を停止し、切り替え中の効果音は発動音と時計だけに制限します。時計の針が消えたら復元後の状態からベースボイスを選び、該当する音声があれば再生します。
- ニューゲームの長押し中は筆跡が進んだフレームで `newGameStroke`（「芯の先」の弱め版）を頭から鳴らし直します。中断時は停止し、完了時だけ `confirm` を1回再生します。`SE_MIX` の任意設定は `gain`（音量倍率、既定1）、`repeatGain`（245ms以内の連続再生時の追加倍率、既定1）、`gapMs`（最短間隔、既定12ms）です。筆跡ごとに鳴らす場合は `gapMs` を0にします。
- 会話ページの `se: ['footsteps', 'walk'], seDurationMs: 3000` で足音2本を同時に開始し、3秒で止めます。次の入牢シーンの `se: ['cellStep']` は `se_step01` です。上限を省略した `se: ['tvNoise']` は音源の最後まで流れます。`se` の各要素には `{ sound: 'walk', delayMs: 450 }` も指定できます。開始時刻はページ先頭からのミリ秒（0以上の整数、既定0）です。上限は各音の開始から数えます。ページ送りで未開始の音を取り消します。通常・オートでの文字送りでは開始済みの再生を止めず、スキップボタンやCtrlで通過したページの音は開始しません。
- 鬼イカせマシンの選択とアイドリングは `machineIdle`、強制アクメピストンは `machinePiston` を使います。処理中は駆動音を繰り返し、処理終了から160msで消音します。
- 下級兵と当直の専用攻撃音は1行動につき1回です。ハートや打撃の演出はそのまま表示します。挿入V・A・Mの付与音は全敵共通で、同じ行動で同じ音が鳴ったときだけ省きます。
- 敵のEP放出音 `enemyRelease` は各放出の開始時に4音から等確率で1音を選びます。嚥下音と同じく「絶頂時の効果音を有効にする」の対象です。
- 自身のMに快感値を与えるカードで敵が絶頂した場合、または挿入M中の敵が絶頂した場合、各放出の飛沫が消えた直後に嚥下音 `swallow` の2音から毎回1音を抽選します。「絶頂時の効果音を有効にする」の対象です。
- 敵選択音は `ENEMY_SELECTION_SOUNDS` に敵IDごとに指定します。手動選択時だけ音量を0.45倍にします。スライム群生体は「深く呑み込む」に「ぬるりと起きる」を同時に重ねます。
- プレイヤーに `REPEAT_INTENT_UNTIL_APPLIED` の状態を付ける技では、その状態が付くまで技の音を繰り返します。次の開始は直前の組の全長（遅れを含む）の1/3～4/3後です。普通の寄生は「二重の渦」「奥へ染みる」「とろける膜」の3択です。両穴寄生ではそれぞれ次の音を333ミリ秒後に46%で重ね、最初の寄生が付いた時点で次の抽選を終了します。すでに始まった組は最後まで流れます。
- 侵入V・A・Mの付与音は `se_monster_voice03`、寄生4種の付与音は `se_monster_slime` です。寄生の発動時（`STATUS_TRIGGER_SOUNDS`）と、スライムの汚れを新しく付ける時（`OVERLAY_SOUNDS`）は `slimeWet` の6音から抽選します。セーブの復元や立ち絵の切り替えでは再生しません。
- 立ち絵は頭で「泉のしずく」、各部位で「泡がほどける」を鳴らします。チェックを入れる時と会話の透過度つまみを掴む時は「光の粒」、チェックを外す時とつまみを離す時は「小さな泡」です。Tipsの「小さな泡」は独立した音量設定です。
- ターン開始時にオレンジに戻る時は「軽い返し塗り」、通常のHP回復で「きらめきの雨」、汎用の状態アイコン退場で「砂のひと舞い」に「沈む泡」を重ねた音、ブロック獲得で「銀の刃」に「鋼の擦過」を4分の1の振幅で重ねた音を鳴らします。
- HPドレインは回復数値と演出を表示し、HP回復音は鳴らしません。
- 挿入・侵入の解除音は `STATUS_REMOVAL_SOUNDS` で状態ごとに指定します。アイコンが消える時に専用音だけを鳴らします。[敵・技別の比較](../outputs/slime-moves.html)の「共通」で2音の音量と遅延を試せます。
- 下級兵と当直の下級兵の「手マン」は共通の6候補から行動ごとに等確率で1組を選びます。各組は2音とも基準音量の100%で、2音目は順に124、124、108、0、144、130ミリ秒後に鳴ります。同じ技が続いたときは直前の組を除く5組から選びます。
- 敵の技は `intentSounds` に敵ID、行動IDの順に登録します。通常・特殊行動で同じ音を使う技は敵定義の `id` を揃えます。確率判定失敗時だけ `failedIntentSounds` を参照します。未指定の技に専用音はありません。
- 値は音源キー、重ね音の配列、または `{ choices: [...] }` です。重ね音は各要素の `sound` が必須です。`delayMs` は開始からの遅延（ミリ秒、既定0）、`gain` は音量倍率（既定1）、`durationMs` は再生時間の上限（ミリ秒、省略可）です。`choices` に音源キーや重ね音の組を並べると、再生のたびに1候補を等確率で抽選します。
- 敵行動で同じ choices 配列を続けて使う場合、直前に再生した1組だけを除外し、残りから等確率で選びます。敵の種類や技名が異なっても同じ配列を共有すれば適用されます。寄生などの繰り返し再生にも適用します。別のテーブル、固定音、専用音なしの行動を挟んだ場合やターンが変わった場合は全候補に戻ります。候補が1組ならそのまま再生します。
- `CARD_IMPACTS` はカードID、`ENEMY_IMPACTS` は敵の攻撃属性に対応します。`sound` は必須で、`delayMs` はスプライト開始からのゲーム内ミリ秒です。敵の技に専用音があればそちらを優先します。
- 防御成功・破壊の音は攻撃音から `BLOCK_SOUND_GAP_MS`（現在100ミリ秒）後に鳴ります。攻撃スプライトに音がない場合はスプライト開始から数えます。下級兵の斬撃音はスプライト開始から110ミリ秒後、防御音は210ミリ秒後です。
- 敵の技に単独で指定した音源は、`SE_MIX` の `intentLoop` で行動中だけループさせられます。初回は先頭から再生し、`endMs` から `startMs` に戻ります。終端直前の `crossfadeMs` 分を開始位置直前の同じ長さの音と混ぜます。重ねる時間は開始位置とループ長の両方を超えないようにします。`fadeOutMs` は行動終了時に音を消す長さです。単位はすべてミリ秒です。
- `SE_MIX` は任意です。`group`（既定は各音のキー）単位で `gapMs`（既定12ミリ秒）以内の重複を抑えます。`gain` は基準倍率、`repeatGain` は245ミリ秒未満で続いたときの追加倍率で、どちらも省略時は1です。

- `orgasmOnly: true` の音は「絶頂時の効果音を有効にする」がオフの間は鳴りません。初期値はオンで、EPの雫、絶頂時の淫紋、連続絶頂系のダメージ音が対象です。タッチによる淫紋の音とボイスは残ります。
- タイトルのボイスは `src/data/voices.ts` の `TITLE_VOICES` で設定します。3回目の淫紋タッチボイス終了後に `base` をループします。Bタッチは切替前の `touchB`、切替後の `touchBTurnedOn` をランダム開始点から次の開始点または終了点まで再生し、切替後はベースに戻ります。Bタッチの連打は前のBボイスを置き換えます。淫紋タッチのボイス再生中は、効果音が重なる間もB部位のクリックで振動だけが発生し、ボイスは切り替わりません。効果音だけが再生中の場合やメニュー操作中はBタッチを受け付けません。`assets/image/background/title/title_B.png` は画面に表示せず、完全に透明な部分を除いて手形カーソルの表示範囲とクリック判定に使います。
- タイトル画面の淫紋タッチは、1・2回目は専用ボイスの再生中に背景を `titleTouch.png` に切り替えます。切り替えと戻りには立ち絵のフェードインと同じ時間（標準100ミリ秒）を使います。1・2回目の再生終了・中断時は `title.png` に戻ります。3回目はタッチ時に `titleTouch.png` へのフェードを完了させてから、タッチした淫紋の位置を中心に `titleTurnedOn.png` が円形に広がります。4回目以降は背景を維持し、2回目と同じ大きさで発光します。`TITLE_VOICES.sigilTurnedOn` のランダム開始点から次の区切りまで1区間再生し、`base` に戻ります。
- 「鼓動の余韻」（淫紋タッチ・絶頂時）と「沈む鼓動」（BlackLove）はD案の「厚みのある鼓動」を使い、二拍目までの間隔を160・180・200ミリ秒から抽選します。タッチ時のみ音量は1.65倍です。絶頂演出の通常点滅数が1回になった時点から、最終回の点滅延長時も含めて淫紋の音だけを止めます。
- 状態名の表示に合わせて1音ずつ鳴ります。集中・脱出中・快感反射などのバフは「浮き上がる泡」、重要通知・敵の行動変更・ターン経過で解除されないデバフは「水球の破裂」、それ以外のデバフは「結界崩壊」です。色と効果の性質が異なる場合は `statusSoundOverrides` で指定します。状態名を表示しない場合はこの音も鳴りません。
- ダメージをすべてブロックした時は「鉄盾」、ブロックを超えてダメージを受けた時は「水晶の破砕」を鳴らします。残りブロックとダメージが等しい場合は防御成功です。
- 手札のカードを予約すると「木の留め具」、同じカードを再度選んで予約を外すと「木の留め具を外す」が鳴ります。即時使用は従来のカード使用音のみで、自動的な予約取り消しでは解除音を鳴らしません。
- MISS表示時は「緩む弦」を鳴らします。したたかでは手札・捨て札への振り分け、整理整頓では除外を選んだ時に対応するカード移動音が鳴ります。選択解除・確定で同じ移動音を繰り返さず、整理整頓の補充ドローは通常どおり鳴ります。したたかでは確定した時点の表示位置から実際の行き先へ移動し、一時カードの消滅もその位置で再生します。
- EPの雫はゲージ上に最初の雫が出るときにA・C・Dから選びます。EPゲージに飛ぶハートは同時に出る数が3個以下でA、4個以上でBを使います。

## 音量・障害時

スピーカーマークを押すと、その項目をミュートできます。音量値とつまみの位置は保持され、バーが薄い赤色、スピーカーが×表示になります。もう一度押すと元の音量で再開します。バーで音量値を変更した場合も、その項目だけミュートが解除されます。マスターをミュートしている間はBGM・ボイス・効果音がすべて無音になります。ミュート状態も音量値と一緒に保存されます。

タイトル・Extra・ゲーム中の「設定」→「音量・画面設定」で変更します。タイトルとExtraでは「設定」から表示言語も切り替えられます。0はミュート、以降は整数段階です。BGM・ボイス・効果音は個別に調整でき、各チャンネルにマスター音量が掛かり、BGMにはさらに曲の基準音量が掛かります。非アクティブ時の停止を有効にすると、戻った際に同じ位置から再開します。設定はランセーブと別に自動保存します。

`AUDIO_SETTINGS`の項目は定数を定義する際すべて必須です。

| 項目 | 意味 |
| --- | --- |
| defaultMaster / defaultBgm / defaultVoice / defaultSe | 0～maxVolumeの整数。ユーザー設定未保存時の初期値 |
| defaultBgmBaseVolume | 曲別指定がない場合の基準音量。初期設定は1/9。未登録曲にも適用 |
| pauseOnBlur | 非アクティブ時に停止するかの初期値 |
| maxVolume | 最大の音量段階。正の整数。設定位置数はこれにミュートを加えた数 |
| fadeOutSeconds | 曲変更時の旧曲フェード秒数。0以上。新曲はフェードインなし |
| retryCount | 初回の失敗に追加する再試行回数。0以上の整数 |
| retryDelayMs | 再試行間の待ち時間ms。0以上 |
| loadTimeoutMs | 取得タイムアウトms。正の数 |

読み込みに失敗してもゲームは続行します。通知後、Extraの再生ボタンで再試行できます。Ctrl早送りでは音程・再生速度を変えません。ブラウザの初回再生はクリック等による音声許可が必要です。Windows版は起動時からBGMを再生します。[音声設計](../audio-design-ja.md)

## ボイスの無音区間と再生開始候補

[無音位置マップ](../../src/data/voiceSilence.json) の `tracks` を、`assets/voice/` からの相対ファイル名（拡張子込み）で引きます。時刻はデコードした音声の先頭からのミリ秒です。

- `durationMs` は音源の長さ、`sha256` は解析に使ったファイルのハッシュです。
- `ranges` は無音区間の一覧です。各区間の `startMs` が始点、`endMs` が終点です。全チャンネルの振幅が −45 dBFS 未満で80ミリ秒以上続く箇所を無音として扱います。
- `playFromMs` は自動抽出した開始候補です。無音の終点の40ミリ秒手前なので、長い間を選んでも声がすぐに続きます。ボイス試聴タブで開始候補の採否を変更できます。
- 次の無音区間まで120ミリ秒以上あり、音源の残りが250ミリ秒以上ある箇所を候補にします。180ミリ秒以上の無音で3候補以上取れる音源は、その長い間に絞ります。それより少ない場合は80ミリ秒以上の短い間も使います。末尾の無音は区間として記録します。

音源を追加・差し替え・改名したら、FFmpeg が使える環境でリポジトリ直下から `node tools/audio/map-voice-silence.mjs` を実行してください。`--check` を付けると再解析して保存済みマップと照合します。

手動選定は [voiceReview.json](../../src/data/voiceReview.json) に音源名ごとに保存します。`enabled` が採用した開始時刻の配列（空配列は全てOFF）、`stopOnly` がランダム開始に使わない終了点（省略時は空）、`peaks` が絶頂区間、`peakEnds` が絶頂終了区間、`headTouch` が頭タッチ区間、`aftershockBreath` が余韻消費区間、`hpDamage` がダメージ区間です。各区間はそれぞれ `{start, end}` の配列です。絶頂終了・頭タッチ・余韻消費・ダメージの各区間は任意で、省略時は未登録です。時刻の単位はすべてミリ秒です。`mapRevision` は音源と区切りが同じかを識別します。以前の選定と一致しない場合、ツールは再確認用に初期候補を表示します。[ボイス試聴の操作](../manual/editor.md#ボイス試聴)

区切りを編集した音源には、任意の `manual`（手動追加した時刻の配列、ミリ秒）と `removed`（削除した地点の `{start, enabled}` の配列）を保存します。`removed` 内の `enabled` は復元時に戻すチェック状態です。削除中の地点は再生開始候補から外れます。どちらも省略時は空配列です。

ベーステンポを手動設定した音源では `baseTempo` に1周期の `{start, end}` をミリ秒で保存します。省略時は各開始点から次の開始点または終了点までの平均を用います。BPMは60,000を周期（ミリ秒）で割った値です。`false` はベース音声に使用しない目印で、ツールには「-」を表示します。指数選定に採用する測定値は `src/data/baseVoice.ts` に転記します。

## 戦闘ボイスの割り当て

ベースボイスは `src/data/baseVoice.ts` の測定値と重みから選びます。調整する時は、[試聴カタログ](../outputs/voice-intensity-proposal.html)と[要因・音源の追加手順](../voice-intensity-catalog-ja.md)を参照してください。

`BASE_VOICE_PROFILES` の `requires` は省略時に追加条件がなく、配列なら全条件を満たす音源が候補になります。08番は挿入Mと快楽渇望の両方が必要です。カードの専用音とGagged解除区間にはこの制限はかかりません。

編集にはこれまでどおり `assets/voice` のMP3と元音源上の再生時刻を使います。ゲーム用にはViteが約4秒単位のOgg Opusを自動生成します。区間のチェックや開始・終了位置だけを変えたときは、音声素材を作り直す必要はありません。開発時は要求された分、配布ビルドでは全音源分を準備し、変換済み素材を `node_modules/.cache/stts-voice` から再利用します。初回変換には開発PCで `ffmpeg`（libopus対応）が必要です。

デバッグモードの戦闘画面では、設定ボタンの下に、再生中のファイル名、波形、区間の開始・終了秒、選択時に一致した条件を表示します。白線が再生位置です。通常区間は緑、絶頂区間はピンク、終了区間はオレンジで示します。BGMの曲名は、その曲の再生開始から10秒間表示します。

波形の左に直近4件の履歴を表示します。右端が最新で、ホバーするとファイル名が分かります。クリックで実際の開始位置から試聴し、もう一度クリックすると停止します。ベースボイスの履歴はもう一度押すか別の履歴を選ぶまでループし、再生中のボタンは同じ位置に残ります。その他の通常音声は次の開始点・終了点・末尾まで、固定区間は終了位置まで試聴します。試聴中はボタンが緑になり、波形が試聴音声に切り替わります。

[voices.ts](../../src/data/voices.ts) の `VOICE_TRACKS` は拡張子込みのMP3名をキーにします。用途が未定の音源は空配列で登録できます。開始点と絶頂・終了区間は上記のJSONを使い、未選定の音源は自動候補を使います。

- `base` は待機中、`card` はカード使用時、`ep`・`hp` はプレイヤーが実際にダメージを受けた時、`peak` は絶頂に達する快感値の開始時に選びます。`status` は状態付与時、`touch` は立ち絵タッチ時、`breath` は余韻の有料消費時です。
- 例として `ep('Starvation', 'card:pullout')` は飢餓中の引き抜きによる快感値、`ep('level:M>=3')` はM開発Lvが3以上の時の受ける快感値音を表します。引数はすべて満たす条件、ひとつの引数内の配列はどれかを満たす条件です。同じ音源に複数の用途や別条件を書けます。
- `VOICE_RESTRICTIONS` は再生時・状態変化時に照合します。死亡時は無音、失神中は用途に Fainted が必須の音源、Gagged 中は許可リストの音源のみです。同時成立時はすべての制約を満たす必要があります。
- ベース以外は許可された用途の中で、状態・原因・接続・ゲージ割合・部位などを `VOICE_FACTORS` の先頭から順に比較します。未登録の条件は `cause` と同順位です。立ち絵の優先順を変更してもボイスの選択には影響しません。同じ要因なら厳しい閾値を優先し、同順位に並んだ音源から等確率で選びます。`Invasion`、`Battered`、`Desire>=3` のように共通状態も指定できます。接続数は別々の部位数、寄生数はスタック合計、`paid` はこのターン開始時に余韻のためエナジーを支払った回数です。ベース音ではターン開始時の連続絶頂系の状態をそのターン中覚えています。
- 通常の開始点は採用済み地点から選び、絶頂・絶頂終了区間の開始点を除きます。処理完了後は次の開始点または終了点で止まります。先頭（0秒）も同じ設定を使うため、先頭の両方のチェックを外すと、末尾を越えて次の周の区切りまで再生します。ベースボイスの継続中はこれらの位置を通過します。頭タッチでは、ツールで頭タッチ区間を登録した音源から選び、その音源の登録区間を1つ再生します。
- ダメージ用に音源の一部を使う場合は、`hp` 用途のルールに `intervals: 'hpDamage'` を指定します。命中時にその音源の登録区間から1つを抽選します。指定を省略した音源は通常のランダム開始点を使います。
- `turnHpDamage` はそのターンにプレイヤーがダメージで失ったHPの累計です。ブロックで防いだ分、カードのHPコスト、連続絶頂系の状態異常が絶頂時に与えるダメージは対象外です。被弾分を加えてから、その時点の `Gagged` と累計で音源を選びます。回復しても累計を維持し、次のプレイヤーターン開始時に0へ戻します。
- 余韻消費用に音源の一部を使う場合は、その音源の用途ルールに `intervals: 'aftershockBreath'` を指定すると登録区間から選びます。この指定を省略した余韻消費用の音源は通常のランダム開始点を使います。余韻消費音はレリック効果も含めた各回の消費直後の残数で選びます。最初の無料消費は無音です。次の有料消費で前の消費音を上書きでき、連続する消費の合間はベースボイスの再開を保留します。
- 我慢時は通常の発声制約を守り、本絶頂より前に再生できる部分を持つ絶頂区間と、絶頂終了区間が両方ある音源を選びます。本絶頂の開始位置で音を切り、0.5秒空けて同じ音源の絶頂終了区間を再生します。失神などで候補がない場合は我慢用の音声を開始しません。ベースボイスの指標は変わりません。
- 失神中の絶頂音（15_息）は通常のランダム開始点から再生します（`intervals: 'normalCue'`）。同じ快感値で絶頂が続く間は区切りを越えて流れ続け、一連の処理が終わった後、次の開始点または終了点で止まります。
- 絶頂音は同じ被弾中は継続し、区間終了後に次の絶頂が発生すれば再抽選します。選べる別区間があれば直前の区間を避けます。終了区間がある音源は同じファイルの終了区間へ続きます。カードや次の敵行動で新たに対象ボイスが発生すると割り込めます。終了区間には通常の被弾音も割り込めます。
- 勝利時はその時点のベースボイスを報酬画面まで維持します。該当する状態がなければ `13_吐息.mp3` です。敗北時は戦闘ボイスを終了します。

### 無音に戻るときのクールダウン

ベースの選択が無音に変わると、再生中のベース、またはそのベースに割り込んだEP反応を次の区切りまで流してから、短い呼吸を挟みます。もともと無音の場面で単発のEP反応だけが鳴った場合には追加しません。戦闘は待機せず、新しいベースや行動音が始まると残りの呼吸は打ち切ります。死亡・失神・Gagged中や戦闘終了時には始めません。

絶頂終了区間が最後まで流れて無音に戻る場合は、音源の指標にかかわらず `bands` の末尾の設定を使います。現在は「14_吐息」を1区間だけ流します。絶頂余韻を消費中なら、消費が終わってから判定します。次のベース音声がある場合、別の音声が割り込んだ場合、絶頂終了区間がない場合には追加しません。

[voices.ts](../../src/data/voices.ts) の `VOICE_COOLDOWN` で以下の必須項目を設定します。

- `bands` の各行は `minIntensity`（指標の下限、0～100）の降順に並べます。実際に最後に流れた音源の指標で最初に一致した行の `files` を順に流します。対象外または空配列なら追加しません。各ファイルは通常の開始点から1区間、同じファイルを並べるとその数だけ連続再生します。
- Gagged専用ベースから直接移るときだけ、呼吸の前にボイス試聴で登録した解除区間を1つ抽選します。`releaseThreshold`（0～100）以上は `strongReleaseFile`、以下はその他の音源が対象です。ちょうど境界では両方が対象です。該当区間がない場合は呼吸だけ流します。

## 会話のボイス

`src/data/conversations.ts` の各ページに任意で設定します。ツールの「会話イベント」から指定すると、保存済みの「ボイス試聴」の区切りを使用できます。

- `baseVoice` は拡張子込みの音源名1つです。通常のランダム開始点からループし、ページを送っても同じ指定なら継続、未指定なら停止します。
- `voiceClips` は任意件数。固定区間には `file`、`kind`、音源内の `start` と `end`（ミリ秒）が必要です。`delayMs` はページ表示からの開始時刻（0以上の整数、既定0）。後から始まる声が先の声を止め、同時刻では配列の最後を優先します。区間の後には現在のページのベースが再開します。
- ベースボイス切り出しには `{ kind: 'base', file: 'ファイル名.mp3', count: 2, delayMs: 0 }` を使います。通常のランダム開始点から、次の開始点または終了点までを1区間とし、count（必須、1以上の整数）区間連続で流します。末尾では先頭にループし、先頭が区切りの場合だけそこで1区間と数えます。
- 固定区間の `kind` は peaks（絶頂）、ends（絶頂終了）、hpDamage（ダメージ）、headTouch（頭タッチ）、titleSigil（タイトル淫紋タッチ）、aftershockBreath（余韻消費）、gaggedRelease（Gagged解除）。元の区間を変更したら参照元も選び直してください。
- peaks では `coreOnly: true` で登録済みの本絶頂部分だけを使えます。保存する両端は親区間のままです。直後に続ける終了区間は `ending` に ends の file・start・end を指定します。いずれも任意で、省略すると親区間全体を再生して終了します。
- ページ送りで開始待ちの声を取り消し、開始済みの区間は終了区間も含めて次の声が始まるまで続けます。スキップと会話終了ではすべての会話ボイスを止めます。音量はボイス設定に従います。

