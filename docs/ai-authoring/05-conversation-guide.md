# ノベル会話生成ガイド

会話ページの任意項目 `bgm` は音源ID（拡張子なし）、`null` は停止、省略は現在曲を継続する。同じIDの再指定でも曲を先頭へ戻さない。会話開始曲の共通設定は `src/data/bgm.ts` の `BGM_BINDINGS.conversations`。未指定の曲を創作して登録せず、指定がなければbgmを省略する。


会話ページで効果音を指定された場合だけ、02の登録効果音IDを配列で記載します。例は `se: ['footsteps', 'walk'], seDurationMs: 3000` です。複数音は同時に鳴ります。時間指定がなければ seDurationMs を省略します。文字送りでは止まらず、スキップ中は開始しません。

このガイドはCONVERSATIONSの固定ページ列を作るためのものです。人物・日英規約は01-authoring-knowledge.md、既存会話IDは `src/data/conversations.ts` の `CONVERSATIONS`を参照します。フレーバー生成ガイドを読む必要はありません。

## AIが決める項目

- 会話ID。未指定なら内容に合う未使用のlowerCamelCase名を付ける。
- ページの順序とspeaker。
- 各ページの日英text。
- 暗くする演出を指定された場合のbackgroundDim。
- タイトルと同じ煙を指定された場合は、表示する全ページに `smog: true` を書きます。省略またはfalseで消えます。位置や時間の指定がある場合は、煙が出始めるページの `smogSettings` に基準座標や出現時間を、最初に消すページの `smogSettings` に消去時間を記載します。例は `smog: true, smogSettings: { anchorX: 600, intervalMs: 280 }` と `smog: false, smogSettings: { exitFadeMs: 180 }` です。時間はミリ秒です。

煙はゲーム内のサキュバスと画面外の操作者を隔てる「第四の壁」を表します。新しいイベントで両者が直接言葉を交わすなど、互いの存在が明確になる場面では、演出の候補として提案できます。操作者の台詞ごとに自動で付ける必要はありません。プロローグでの使用は3ターン目の「力が欲しいか？」から「！？」の直前までの一度に限り、勝利後には追加しません。

各ページの `portrait: '', background: ''` は固定フォーマットです。必ずこのまま書き、用途の推測・説明・値の提案をしません。新しい値を探すために質問したり、素材の一覧を参照したりしません。ページの任意項目として書けるからといって、出力から省略しません。

## 標準の完成フォーマット

貼り付け先: `src/data/conversations.ts` のCONVERSATIONS内へ、次のような1項目を追加します。

```ts
exampleWarning: [
  {
    speaker: 'narration',
    text: l('Footsteps echo beyond the door.', '扉の向こうで足音が響いた。'),
    portrait: '', background: '',
  },
  {
    speaker: 'user',
    text: l('<<--Stay alert.-->>', '≪――気を抜くな――≫'),
    portrait: '', background: '',
  },
  {
    speaker: 'quote',
    text: l('"I know! Just watch me."', '「わかってるって！ あたしに任せてよ」'),
    portrait: '', background: '',
  },
],
```

最低出力単位は `会話ID: [全ページ],` です。本文は非露骨な範囲で書きます。ページ単体や台詞だけで終えず、結末まで含む1つ以上の完成ブロックを出します。上の例は具体的なサンプルで、同じIDや本文を毎回使う指示ではありません。

各ページの項目順は `speaker` → `text` → 固定2欄 → 必要時だけ `backgroundDim`・`backgroundDimDelayMs`・`smog`・`smogSettings`・`showWhen`・`bgm`・`se`・`seDurationMs` です。既存importに `text as l` があれば、そのまま使えます。通常、importやCONVERSATIONS全体の宣言を出し直す必要はありません。

## speakerの選び方

| 値 | 書く内容 |
| --- | --- |
| quote | サキュバスちゃんの発声・明示した心の声 |
| user | 操作者である上位存在の言葉 |
| narration | 基本三人称の地の文。名前欄なし |

サキュバスちゃんの一人称は常に「あたし」。声に出す言葉は「……」、心の声は「（……）」と書き分けます。操作者には思考も見えます。主人公の声は≪――……――≫です。本文に表示する括弧は自動挿入されません。

それ以外の登場人物は `narration` の本文に `兵士: 「……」` などと書きます。任意のspeaker名、`kind: 'quote'`、`lines`は使いません。

## 状態指定は脚本の前提

「〜の状態で進む」「〜な態度」は、開始状態と描写の指示です。条件コードを求められていない限り、状態IDや戦闘の発火条件が不明でも会話を作ります。前提となる状態は、明示された展開なしに途中で消しません。

1. 開始状態・登場人物・態度・出来事・結末を読み取る。
2. 一連の出来事を順序どおりページへ分ける。
3. speakerと日英textを埋め、全ページに固定2欄を付ける。
4. 指定された暗さをbackgroundDimへ設定する。
5. 完成ブロックを先に出し、接続の注意があれば最後に短く添える。

ページは表示対象を上から順に読みます。条件ごとの候補抽選、ページごとのconditions、FLAVOR_EVENTS、suppressKindsはありません。戦闘のFaintedによるquote抑止もページには適用されないので、脚本の状態に合わせて自分でspeakerと文章を選びます。

描写を書いても、実際のゲームの数値や状態は変化しません。「この状態の時だけこの会話を表示する」と明示された場合だけ、呼出し条件を本文とは別ブロックで作ります。途中の選択肢・showWhenの範囲外の条件分岐・実際の状態変更が必要なら、その追加処理だけを引き継ぎます。

### 特定ターンだけ表示するページ

明示的に依頼された場合は、ページの固定2欄の後へ `showWhen: { minBattleTurn: 3 }` を追加できます。`minBattleTurn`（下限）・`maxBattleTurn`（上限）は境界を含む0以上の整数で、どちらも任意です。両方あればAND、下限は上限以下とします。showWhenの省略・空オブジェクトは常時表示です。

戦闘中および勝敗後の会話では呼出し時の戦闘ターンを用い、開始時に表示ページを確定します。敗北会話は敗北確定時のターンです。ページ数・ログ・終了判定・セーブの再開位置も表示対象だけで扱われます。イベント一覧やターン情報なしの旧セーブは全ページを表示します。任意の状態IDやフレーバー用conditionsをshowWhen内に入れません。

例: Badend1の先頭と7ページ目に `showWhen: { minBattleTurn: 3 }` を付けると、2ターン目以前の敗北は6ページ、3ターン目以降とイベント一覧は8ページになります。条件を記すだけで会話の呼出し自体を作る機能ではありません。

## 背景を切り替えながら揺らす

意識消失は `backgroundTransition.type` の `faint`、時戻しは `rewind`、左右振動は `shakePattern: 'horizontal'` を使えます。鼓動 `heartbeat`、点滅 `pageFlash`、呼吸・痙攣・斜め突き上げ `pageMotion` は独立したページ項目で併用できます。各 delayMs はページ表示からの時間です。依頼がある場合だけ指定してください。鼓動の心音と時戻しの発動音・時計音は自動で同期し、`se` への重複指定は不要です。無音で演出する場合は `heartbeat.sound` または `backgroundTransition.rewindSound` を `false` にします。

効果音は `se: ['walk', { sound: 'cellStep', delayMs: 400 }]` のように、即時再生とページ先頭からの開始時刻（ms）を混在できます。通常のランダム開始点を使う指定なら、voiceClips に kind が base の項目を作り、file と区間数 count（1以上の整数）を指定します。固定区間用の start、end は不要です。

心音の音色は `heartbeat.tone`（sigil または blackLove）、二拍目までの間隔は `intervalMs`（160・180・200、省略時は抽選）で選べます。ページの `baseVoice` は未指定で停止し、同じファイルを連続指定すると継続します。`voiceClips` には登録済み区間の file・kind・start・end とページ先頭からの delayMs を指定します。開始済みの声はページ送り後も続き、次の声で上書きされます。peaks には任意で coreOnly と ending を指定できます。区切り時刻を推測で作らず、実データがなければデータ工房で指定するための演出メモにしてください。

背景の演出指定がある場合は切り替え先ページの `backgroundTransition` に書きます。下からギザギザの境界を走らせる場合は `type: 'jaggedPan'`、暗転後に下から明るくする場合は `type: 'wake'` を使います。上下に切り取り余白のある画像なら、振動だけを `{ type: 'cut', shakeDurationMs: 700, shakePattern: 'bounce' }` のように指定できます。振動開始は `shakeStartMs`、長さは `shakeDurationMs` で、切り替え時間 `duration` とは独立です。振動の形は通常の上下動（smooth、省略可）、沈んで上端で震える動き（tremble）、2回跳ねる動き（bounce）から選びます。

戦闘会話は背景画像を指定しなくても、切り替えを明示すれば敵や立ち絵を含む戦闘画面全体に適用できます。本文を切り替え完了後に出すなら `showText: false`、ページ開始から指定した時間後なら `textDelayMs` を `backgroundTransition` に設定します。時刻を指定した場合は `showText` を省略してください。切り替え開始の待ち時間は本文時刻に加算されません。

## 最終ページを暗くする

暗めにする指定なら該当ページへ `backgroundDim: 0.6`、完全に黒くする指定なら1を入れます。数値が明示されていれば従います。暗転のためだけの空ページは増やしません。

backgroundDimは黒を重ねる量で、0が通常、0.6が60%、1が100%です。ページ間で値が変わると共通のbackgroundDimDuration（現行500ms）で補間します。暗さの変化を遅らせる場合は `backgroundDimDelayMs` に開始時刻（0以上の整数ms）を指定します。最初のページは即時適用です。省略すると0に戻るため、複数ページで暗さを維持するなら毎ページ書きます。本文は暗さの上に残ります。

本文まで消す画面全体のフェードや、暗転後の自動終了は別処理です。そこまで依頼された場合だけ、プロジェクト側の終了演出へ引き継ぎます。`end`や`fadeOut`など未対応のページ項目は作りません。

## 状態と結末を指定した完成例

入力例: 「敗北後、消耗して立てない。最初は強がるが、最後には意識が途切れて暗くなる。短めのノベル会話を作って」

貼り付け先: `src/data/conversations.ts` のCONVERSATIONS内へ1項目追加。

```ts
afterDefeatExhaustion: [
  {
    speaker: 'narration',
    text: l('She braces a hand against the floor, but her legs will not support her.', '彼女は床に手をついた。けれど、脚にはもう力が入らない。'),
    portrait: '', background: '',
  },
  {
    speaker: 'quote',
    text: l('"I am just... taking a break. That is all."', '「ちょっと……休んでるだけよ。それだけ」'),
    portrait: '', background: '',
  },
  {
    speaker: 'narration',
    text: l('Her attempt at a smirk fades as her arm begins to tremble.', '口元に浮かべかけた笑みが、腕の震えとともに消えていく。'),
    portrait: '', background: '',
  },
  {
    speaker: 'quote',
    text: l('"(Why...? I cannot even stand.)"', '「（なんで……立つことも、できないの）」'),
    portrait: '', background: '',
  },
  {
    speaker: 'quote',
    text: l('"Hey... do not leave me here..."', '「ねえ……あたしを、置いていかないで……」'),
    portrait: '', background: '',
  },
  {
    speaker: 'narration',
    text: l('Her hand slips. The last thing she feels is the cold floor beneath her cheek.', '支えていた手が滑る。頬に触れた床の冷たさを最後に、彼女の意識は途切れた。'),
    portrait: '', background: '',
    backgroundDim: 0.6,
  },
],
```

このブロックは固定の全6ページで、状態ごとの抽選候補ではありません。最後の暗さも指定済みです。呼出し先が未定なら、その接続だけをプロジェクト側へ引き継ぎます。本文中にTODOや仮ページを残しません。

## 呼出し条件まで依頼された場合だけ行うこと

道中の会話は [マップの設定](../manual/map.md) を確認します。src/data/map.ts の MAP_EVENTS で到着時はイベント本体、選択結果は choices 内の該当する選択肢に conversation で会話 ID を指定します。脇道を見送った後は MAP_SIDES の decline.conversation を使います。画面の復帰や数値の変更はマップ側が行います。

通常の会話依頼ではこの節を出力に追加する必要はありません。

イベント戦闘の `defeatConversations` は先頭一致です。たとえば「プロローグのStarvation所持時に上の会話、それ以外は既存prologueDefeat2」と依頼された場合、EVENT_BATTLES.prologueの該当項目へ次を設定できます。

```ts
defeatConversations: [
  {
    conditions: [condition('status', 'has', { target: 'player', status: 'Starvation' })],
    conversationId: 'afterDefeatExhaustion',
  },
  { conversationId: 'prologueDefeat2' },
],
```

これは `src/data/eventBattles.ts` に入る別ブロックであり、会話ページには入れません。条件省略は常に一致するので末尾へ置きます。既存の他分岐を保持する依頼なら、提供された既存ブロックへ統合するか、新規挿入位置だけを示します。

呼出し先にはintroConversationId、battleStartConversationId、beforeDrawEvents、victoryConversationIdもあります。通常戦闘の敵別敗北はCONVERSATION_EVENTSの同じ会話IDにdefeatEnemyIdを設定します。特殊敗北は代わりにdefeatWhenを指定し、敵の組み合わせ・状態・カード自傷を条件にできます。通常敗北の完了時に残す状態は会話本文から推測せず、指定がある場合に限りイベント情報のdefeatStatusesに設定します。部位感度は各部位のLv1とstacks=1を使い、実効LvのIDは直接指定しません。通常付与ではdefeatMarkを省略します。敗北刻印を指定された場合だけ、各部位のLv1または欲情Lv1（Horny）にstacks=1とdefeatMark=trueを設定します。付与に伴う地の文は本編末尾に加えず、同じイベント情報のdefeatFlavorに日英で指定します。本編を閉じてから別枠で表示され、回想には入りません。詳細は02・03が示す実ファイルを確認します。

一覧登録まで依頼された場合は、CONVERSATION_EVENTSへ次を追加できます。

```ts
afterDefeatExhaustion: { title: l('Too Exhausted', '力尽きて'), category: 'prologue', gallery: true },
```

これは `src/data/conversations.ts` 内の別の定義です。会話ページには入れません。一覧登録だけではゲーム中の呼出しは増えません。

## 出力前チェック

- 会話IDと全ページがあり、指定された結末まで書き切っている。
- 各ページにspeaker、日英text、固定の `portrait: '', background: ''` がある。
- 固定2欄の値を生成・推測していない。ページ本文へフレーバー文法を混ぜていない。
- 脚本の開始状態と態度が維持され、一人称は「あたし」。通常の地の文は三人称。
- 指定された暗さをbackgroundDimで反映し、本文ブロックでできない接続だけ短く引き継いでいる。

## 詳細仕様の扱い

ページ型の任意項目、共通演出設定、操作、一覧、素材設定の詳しい仕様は02・03の索引から実ファイルを確認します。通常生成では、このガイドの固定フォーマットを優先します。詳細資料に別の設定例があっても、それを理由に固定2欄を変更したり、任意項目を増やしたりしません。

<!-- official-example:start -->

## 現行の記載例

[src/data/conversations.ts](../../src/data/conversations.ts) の `CONVERSATIONS.prologueAfterBattle` を開き、日英の本文・条件・並び順を確認してください。新規作成時の表記は共通設定とこのガイドに従います。

<!-- official-example:end -->
