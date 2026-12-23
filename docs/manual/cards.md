# カードと説明文

[目次](README.md) / [全入力項目](reference-types.md#carddefinitioninput) / [効果](effects.md)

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

カード下部には登録した全カテゴリの表示名（CARD_CATEGORY_NAMES）が定義順に「 / 」区切りで並びます。枠の色は先頭カテゴリで決まります。カテゴリの表示色は [cardCategories.ts](../../src/data/cardCategories.ts) の CARD_CATEGORY_COLORSです。快楽渇望や拘束中に使用できる属性は、それぞれの状態定義の cardRestriction に設定します。[特殊行動・カード制限の設定](combatants.md#特殊行動カード制限の設定)を参照してください。

## イキ我慢の付与

寸止め自慰（edging）は、欲情Lvを上げた後の快感値が上限に届く見込みのときだけイキ我慢を付与してから快感値を受けます。epHold の targetConditions に flavorValue の playerWillOrgasm が true という条件を置きます。通常・一時の自慰は待機中または蓄積中に表示名と画像だけが切り替わります。

「素数を数えて…」(`countPrimes`) は `effect('epHold', 'player', 1)` でイキ我慢を付与します。説明と「イキ我慢」のTipsは共通定義から生成します。`availability.epHoldNotArmed: true` を指定すると、待機中は使用できず、クリックすると `availability.message` がログに出ます。未指定ならこの制限はありません。イキ我慢を消費済みで蓄積だけが残っている場合は、その値を保って再付与できます。

## 選択・生成カード・戦闘中の成長

`availability`を置く場合、`message: l(en, ja)`は必須です。`conditions`（任意）は通常の条件配列、`drawPileNotEmpty`（任意）は山札が空でないこと、`generatedHandCard`（任意）は使用するカード自身と変換先IDを除いた生成カードが手札にあることを確認します。指定した制限はANDです。使用不可時の半透明表示・選択発光・クリック時の拒否・End Turn誘導は同じ判定を使います。`conditions`不成立の拒否ログにもこのmessageを使います。エナジー不足や拘束による拒否は既存ログを優先します。

戦闘中に追加されたカードは、レアリティや一時カード指定とは独立した`CardInstance.generated`で管理します。同じIDでも初期デッキのカードは対象になりません。「寝落ち」は全ゾーンの生成カードを除外してからFaintedを付与します。Faintedによる残り手札の破棄後も、自動でターン終了はせずEnd Turnを押します。

選択・除外・変換は[共通効果](effects.md)の専用kindを使います。「したたか」は手札取得枠を先に埋め、残りから任意枚数を捨て札枠へ移します。選択済みカードを再クリックすると取り消せます。必要取得枚数を選ぶと確定可能になりますが、全候補を振り分けても自動終了しません。山札が閲覧枚数より少なくても捨て札は混ぜず、残りの候補だけを使います。「整理整頓」は手札のまま任意枚数を選んで確定します。0枚も選べます。

`chooseEffect`の`choices`はplayer対象のdrawCards・block・energyGainから2～3件です。`textId`が成長記録のキーなのでカード内で一意にします。`growthUses`は成長する使用回数（任意、省略0）。1回使うたび、未選択の選択肢へそれぞれの基本amountを加算します。使用回数が上限に達した後は全値を固定します。成長はカード個体別に保持し、手札・山札・捨て札・セーブをまたいで保持、次の戦闘でリセットします。報酬や編集ツールでは初期値、戦闘中の一覧ではその個体の成長値を表示します。

`CARD_TACTICS_UI`（`src/data/cardTacticsUi.ts`）で選択画面の文言・暗転・カード倍率・出現／変換時間を設定します。時間はms、倍率は正数、不透明度は0～1です。変換は旧カードを横に縮めてから新カードを広げる演出で、手札枚数・並び順を維持します。

## 自動説明と任意文

効果、条件、カード挙動から同じ生成器が説明を組み立てます。山札・捨て札・報酬・編集ツールは基礎値、手札は戦闘状況を反映した予測値です。変化した数値だけが強調されます。ランダムは範囲表示し、乱数を先に引きません。

`connection`に`fallbackPart`がないカードは、`parts`がV・A・Mの全てなら「使用条件：挿入中」と表示します。一部に限る場合は該当する状態名だけを列挙します。「挿入中」「侵入中」のTipsは `TIP_STATUS_GROUPS` の各3状態を示し、そこから個別のTipsを開けます。`cardsPlayedThisTurn: eq 0`は「このターン、カード未使用」と表示します。`repeatSequence`は消費、子効果、最大繰り返し回数の順に改行して表示し、子効果の予測値・強調・Tipsも保持します。これらの表示変更は実行順や使用可否の判定を変更しません。

ダメージや快感値は対象ごとに句点で終え、次の効果を改行します。「6ダメージ」は濃い赤、「快感値+5」「快感値-1」はピンク、「3回復」は黄緑です。手札では色付きの語句全体に下線が付き、カーソルを合わせるとダメージや快感値の加算・倍率・固定値の要因を確認できます。自身への快感値付与では刺激部位を既定名で表示し、感度倍率と内訳を示します。最終的な快感値に倍率の影響がなければ「感度倍率：無し」と表示します。カード使用中の確定した欲情Lv上昇も自傷の予測に反映します。山札・捨て札・報酬などの基準表示では、数値の色を保ち、下線と数値のTipsを省きます。状態異常などの用語のTipsは引き続き表示します。

欲情Lvを上げる効果は、現在の段階や付与可否にかかわらず、手札でも山札と同じ上昇段階数で表示します。発動条件の文言も共通です。

手札に表示される自身の快感値増加量とフレーバーの`playerWillOrgasm`は、共通の倍率予測を使います。イキ我慢の待機中は上限に達しても絶頂しないため、`playerWillOrgasm` は偽です。ムラムラ系の付与・強化は、当該自傷より前の実行順で、対象条件・付与条件・ターン制限を満たし、確実に発生するものだけを先取りします。`unlessPlayerOrgasm: true`の付与は通常の自傷より後なので、その自傷の倍率には含めません。使用不可の手札も同じ予測を表示します。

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

[cardText.ts](../../src/data/cardText.ts) で表示文を調整します。各定数の下位項目は [設定リファレンス](reference-config.md) にあります。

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
