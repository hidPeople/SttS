# イベント戦闘・会話・チュートリアルTips

[目次](README.md) / [全項目](reference-types.md) / [会話の見た目と操作設定](presentation.md)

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

画像の比率と切り取り位置は[背景・スチル](editor.md#背景スチル)で指定できます。会話IDごとの設定は本編とExtra再生で共用し、一覧用の表紙にもその画像の設定を使います。

Extraのイベント一覧へ出す独立イベントは、同じファイルのCONVERSATION_EVENTSへ会話IDをキーとして登録します。titleは一覧の表示名、categoryは現在`prologue`または`normal`、gallery=falseなら一覧から除外します。イベント戦闘の参照関係と通常敗北の対象敵から解放条件の案内を生成します。サムネイルは会話内で最初に指定されたbackgroundを使います。別の表紙にする場合は、イベントの `thumbnail` に `event/prologue_inmon3.png` のような画像パスを指定します。

敗北イベントの案内には「下級兵に敗北」のように相手の名前を表示します。同じ相手に複数の敗北イベントがある場合も、案内文は共通です。該当する専用イベントがないときの汎用敗北 `defeatDefault` は `gallery: false` です。通常戦闘では再生できますが、閲覧履歴があってもExtraの一覧には表示されず、全解放の対象にも含まれません。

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
| voiceClips | 任意 | 固定・ランダム区間と開始時刻の配列。指定方法は[会話のボイス](audio.md#会話のボイス)を参照。 |
| se | 任意 | SE_FILESのID、または `{ sound: 'walk', delayMs: 450 }` の配列。文字列と開始時刻省略は即時。ページ先頭から0以上の整数msで指定し、ページを離れると未開始の音だけ取り消します。スキップ中は開始せず、通常の文字送りでは停止しません。[効果音](audio.md#効果音) |
| seDurationMs | 任意 | seの再生時間の上限。1以上の整数（ms）。省略で音源の最後まで再生。 |
| bgm | 任意 | bgm直下の曲ID（拡張子なし）。省略は継続、nullは停止。同じ曲の再指定は継続。開始曲はBGM_BINDINGS.conversationsに指定可。[音声](audio.md) |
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

delayMs はページ表示から切り替えまでの待ち時間（ms、省略時0）。cut でも指定できます。durationは背景の切り替え時間（ms）で、0は即時交換です。showText=falseで切り替え中の本文を隠します。省略時は共通showTextを使います。**画像が同じページでも指定演出は実行します**。戦闘会話で backgroundTransition を指定すると、背景のない側には敵や立ち絵を含む戦闘画面を使用します。先頭ページも対象です。通常のノベルでは前後の背景画像が必要です。

textDelayMs を指定すると showText に優先し、ページ開始から指定時間後（0以上のms）に本文を表示します。delayMs は加算しません。演出と本文待ちが両方終わると次へ進めます。例として `backgroundTransition: { type: 'faint', duration: 1800, textDelayMs: 900 }` は意識消失の途中で本文を表示します。

~~~ts
background: 'event/example.png',
backgroundTransition: {
  type: 'radial', originX: 1 / 3, originY: 3 / 4,
  showText: false,
},
~~~

時戻しは切り替えの開始に合わせて発動音と時計音（4音目まで）を鳴らします。標準の1950msでは等速で、duration を変更すると音の再生速度も連動します。戦闘画面で補えず背景が揃わない場合や長さ0では鳴りません。映像だけ使う場合は `backgroundTransition: { type: 'rewind', rewindSound: false }` とします。戦闘の巻き戻し操作にあるBGMの加工は行いません。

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

振幅・方向は共通のshakeFramesで指定します。atは振動内の0～1の位置、yは下向きを正とする論理pxです。始点・終点はyを0にします。[背景・スチル](editor.md#背景スチル)の切り取りで上下に残した余白を使い、下→上→下→上→元の構図へ戻ります。上下に余白がない画像は切り取りを使った上下振動だけ省略します。左右振動は右が正で、上下の余白は不要です。切り取り位置が端に近いときは、その方向だけ動きが小さくなります。

共通flashFramesの各点はat（全時間に対する0～1の位置）とalpha（白さ0～1）必須。at順に並べ、flashSwitchAtを白い期間に置きます。maskResolutionは円形ぼかし用マスクの解像度で、素材画像のサイズを変更しません。

## チュートリアルTips

[tutorialTips.ts](../../src/data/tutorialTips.ts) のTUTORIAL_TIPSへ追加します。通常戦闘でも使えます。

| 定義項目 | 必須 | 内容・省略時 |
| --- | --- | --- |
| id | 必須 | Tips内で一意。同じ戦闘では1回のみ |
| battleId | 必須 | normal=通常戦闘全体、それ以外はEVENT_BATTLESキー |
| pages | 必須 | 1ページ以上。各ページはtextとposition必須 |
| turn | 任意 | 指定ターンのみ。省略は全ターン |
| untilTurn | 任意 | 指定ターンを含め、そこまでに限定 |
| delayMs | 任意 | そのターンで操作可能になってからのゲーム内待機時間。省略は待機なし |
| enemyState | 任意 | inserted / orgasmAftershocks。該当する生存敵をアンカー・強調対象にする |
| event | 任意 | enemyOrgasmDrain は敵絶頂に伴う吸収演出完了後。portraitTouch は立ち絵の通常タッチを置き換え、未表示の定義を上から1件ずつ表示。プロローグでは第2ターンまでの最初の5回が対象 |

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
