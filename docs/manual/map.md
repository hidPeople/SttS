# マップ・脇道・休憩

[マニュアル目次](README.md) / [編集ツール](editor.md) / [ランセーブ](../run-save-design-ja.md)

[map.ts](../../src/data/map.ts) を編集します。宣言の型で `?` が付く項目は任意です。表示名とメッセージには ja と en の両方が必要です。既存ランは生成済みのマスと道を保存します。地形を変えたら新しいランで確認してください。

## 道と戦闘

- MAP_STAGES は 1 から始まる階層番号がキーです。theme は `cave`（石畳・岩棚・鉄格子の影が入る洞穴）、`gallows`（従来の吊り牢がある城への道）、`flood`（水牢）から選べます。next は次の階層番号で、省略するとボス撃破後に踏破画面へ進みます。道中曲は [BGM_BINDINGS.stageRoutes](audio.md) に同じ階層番号で指定します。
- depth はスタートからボスまでの移動数、width は同じ深度に並ぶマスの上限、forks は行き先数の上限です。branching と branchHelp は分岐追加と一本道緩和の確率（%）です。最初の戦闘とボス前の休憩は共通の一本道です。minimum は本線の各経路の最低戦闘数、streak はランダムな戦闘マスの連続上限です。battle、event、rest、trap は相対重みです。専用入口を増やすと戦闘可能なマスは減ります。
- low から high へ進行に合わせて危険度が上がります。spread は上下の揺れ幅です。通常戦は [敵定義と ENCOUNTER_RULES](combatants.md) を参照します。boss と sideBoss は敵 ID の配列で、危険度抽選をしません。bossRewards は本線ボスの通常報酬の有無です。
- layoutSight、kindSight、gateSight、dangerSight、cueSight、roadSight は順に地形・種類・入口・危険度・敵の痕跡・道中の罠が見える距離（移動数）です。−1 は無制限、0 は現在地までです。隣の地形は常に表示します。痕跡は種類と危険度も見える場合に表示します。revealTrap が有効なときは罠名も公開します。
- MAP_CUES は敵 ID ごとの痕跡の相対重みです。各敵につき一種類を選び、種類の異なる痕跡を重ねます。直前の編成によって候補が変わる場合は共通の敵だけを示し、共通項がなければ交差した剣を表示します。新しい図柄は [encounter-cues.mjs](../../src/map/encounter-cues.mjs) と [encounter-art.mjs](../../src/map/encounter-art.mjs) に追加します。
- MAP_DISPLAY の walkSpeed は移動速度倍率、defocus は非選択経路のぼかし（論理 px）、fadeMs は戦闘前の暗転、epRiseMs は快感値上昇の基本時間、flashMs は点滅の半周期です。時間はミリ秒です。

## 脇道・イベント・罠

- sidePool から entrances 個を重複なしで選びます。gateFrom は最初に置ける深度、gap は最小深度差、together は一つの経路上で全入口を通れる設定です。mode は専用マス node、他のマスの解決後に提示する extra、混在する mixed から選びます。length は脇道の移動数、subBoss は出口をボスにする設定です。
- MAP_SIDES の offset は通常戦の危険度補正、trap は道中の罠確率への加算（ポイント）です。stageEffects が無効なら両方を無視します。reward は踏破報酬です。decline を省略すると見送り時は素通りします。踏破・敗北後は同じ入口へ戻り、再入場はできません。敗北後は状態異常を保ち、踏破報酬を受け取りません。本線ボスの敗北時は脱出を選べません。
- eventPool は MAP_EVENTS の候補 ID です。choices は一つ以上必要です。イベントの conversation は選択前、選択肢の conversation は効果の適用後に再生する [会話 ID](../../src/data/conversations.ts) です。省略時はそのまま進みます。スキップと読了の戻り先は共通です。選択肢の battle が true なら結果会話の後に通常戦へ進みます。
- trapPool は MAP_TRAPS の候補 ID です。road は道中の罠の確率（%）で、歩行の途中で解決します。safeFirst は開始直後、safe はボス直前の道を保護します。consecutive が無効なら前後の罠に隣接する道を除外します。
- MapEffect は heal（回復 HP）、status と stacks（付与するプレイヤー状態と個数、省略時 1）、card、relic（獲得 ID）、ep（確定快感値）の順で適用します。各項目は任意で、空のオブジェクトなら何も与えません。マップでは HP が最低 1 残ります。

## 休憩とタイミング

MAP_REST は一マスにつき一種類の行動を選びます。休むと最大 HP の healPercent % 分を回復（切り上げ）し、現在 EP と下限に epRetainedPercent % を残します（切り捨て）。sleepMessage を表示して終了します。身体を鎮めると上限まで快感値が増え calmMessage を表示します。発情または欲情があれば繰り返せます。異物を掻き出すと最大 EP の purgeEpPercent %（切り上げ）を受け、purgeChance % で指定部位の寄生一種を一つ減らします。部位は毎回選べます。連続絶頂以上になると終了します。持ち物の整理は removeCards 枚までデッキから削除でき、最後の一枚は残します。

設定は右上のボタン、右クリック、Esc で開けます。設定の外側をクリックすると閉じます。ヘルプ、音量・画面設定、タイトルに戻る確認では、枠外クリック・右クリック・Esc で一つ上の設定に戻ります。全体図と、まだ実行していない「異物を掻き出す」の部位選択も同様に戻れます。行き先を選ぶ画面では HP・EP バーにカーソルを合わせて現在値と説明を確認できます。

デッキ閲覧と持ち物整理は戦闘の山札・捨て札と同じ一覧を使います。整理時はカードを選ぶとチェックが付き、並べ替えても選択は維持されます。削除ボタンで確定する前なら、閉じて休憩の選択に戻れます。休憩結果、脇道の帰還、罠の通知はマップ上でノベルの本文ウインドウを使います。

マップ移動はターンを進めません。絶頂余韻は次戦へ持ち越します。状態・レリックの発火点は MapStageStart（新しい階層）、MapMove（道中の罠の後、到着マスの前）、MapBattle（戦闘直前）、MapEventEnd（選択結果適用後）、MapRest（休憩終了）、MapSideEnter（進入後）、MapSideExit（帰還後）です。初期データに移動時の効果は登録していません。マップの実行器はプレイヤー対象の hpHeal、hpDamage、epReserveHeal、status、removeStatus を扱います。手札、敵、ターン中限定の効果は実行しません。
