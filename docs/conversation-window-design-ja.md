# 会話とメッセージログの内部設計

[文書一覧](README.md) / [会話設定](manual/events.md) / [外観・操作設定](manual/presentation.md)

## データと表示の責務

CONVERSATIONSは会話IDからページ配列を引く。ページ数、話者、本文、立ち絵、背景、暗さ、遷移指定をデータに持ち、進行処理は固定ページ数を知らない。EVENT_BATTLESとDEFEAT_CONVERSATIONSは会話を選ぶ側で、本文を持たない。

ページの任意条件 `showWhen` は [conversationPages.ts](../src/models/conversationPages.ts) が開始時の `ConversationContext.battleTurn` と照合する。ConversationWindowは絞り込み後の配列を保持し、ページ番号・総数・履歴・終了判定を統一する。敗北時のターンは遷移演出前に確定し、DefeatEventSceneのセーブには条件評価用のcontextと表示配列上のindexを保存する。復元時のindex検証にも同じ選択関数を使う。イベント一覧とターン情報のない旧セーブでは全ページを表示し、全ページが除外された会話は安全に終了する。

[conversation.ts](../src/ui/conversation.ts) が開閉・ページ進行・表示の寿命を管理する。[conversationControls.ts](../src/ui/conversationControls.ts) が操作部、[conversationLog.ts](../src/ui/conversationLog.ts) が会話履歴、[novelPlayback.ts](../src/models/novelPlayback.ts) が送りの判定を扱う。戦闘中常設ログとは別の履歴UIとする。

戦闘開始会話（battleStartConversationId）は初期状態異常の付与通知とBattleStart効果を待ち、初回のターンカウンタ更新・回復より前に表示する。ドロー前会話とはタイミングを分離し、会話の中断やシーン終了時は後続の戦闘処理を再開しない。

## 入力と進行状態

開閉中、背景遷移で本文非表示中、ログ表示中、設定画面中など、メッセージを進められない状態を明示する。入力イベントを会話・戦闘の両方へ配信しない。非表示からの復帰とページ送り、オート停止とページ送りを同じ操作で同時に行わない。

オートは重み付き文字数と設定時間から実時間の待機を計算する。ボタンスキップは押下中Ctrlのスキップと同様の進行へ合流し、停止時に速度状態を解放する。ゲーム速度に追従する暗転と、文字送りの待機を二重に加速しない。

ホイール入力はログのスクロール、表示中の透過度スライダー、通常のページ送り／ログを開く操作の順に判定する。スライダーの判定は拡張済みの操作領域を使い、親Containerの座標変換にも従う。

履歴には既読ページを保存する。過去ページの閲覧はゲーム状態や会話条件を再実行しない。ログは枠外クリックと閉じる操作で閉じ、閉じるクリックで本文を進めない。

## デザインと広い背景の描画

[conversationSurface.ts](../src/ui/conversationSurface.ts) と [conversationPaint.ts](../src/ui/conversationPaint.ts) がテーマ別の背景を描く。テーマ選択は本文ウインドウと会話ログで共有し、ログ本文の可変行高にノート罫線を流用しない。

A案の会話枠とログ枠は [conversationGraphite.ts](../src/ui/conversationGraphite.ts) が画用紙Cの紙目と顔料を含む完成画像を読む。会話枠は新たに開くときに4種類を一巡するまで重複なく選び、同じ会話内のページ送りでは形を維持する。開く間だけ事前生成した縮小コマを再生し、後半から本文・操作部をフェードインする。表示完了後とログ閲覧時は原寸の静止画を使う。テーマで色を変更すると紙目の明暗を保って一度だけ着色し、同じ素材・色で再利用する。CanvasRendererでも同じ素材を使う。

End Turnを含む共通UIの筆跡と会話Aの専用素材は同時に切り替えられる。リポジトリのルートで `node tools/artwork/bake-conversation-graphite.mjs worn` を実行すると1案（短い返し塗り＋縁の擦れ）、末尾を `short` にすると3案（元の短い返し塗り）の素材を生成する。生成には `@napi-rs/canvas` が必要。既存のインストールを使う場合は環境変数 `CANVAS_MODULE` にそのモジュールのパスを指定する。生成後にゲームを再読み込みする。配布には選んだ案の生成済み素材だけを使う。

## 背景・立ち絵の遷移

[表示設定](data-editor-design-ja.md#背景スチルの構図) は使用先と画像から決定する。切り取りは元テクスチャに16:9のフレームを追加して再利用する。元画像を変更せず、画面切り替えは構図確定後の画像に適用する。Extraの表紙にも会話IDと各画像で設定を引く。敗北刻印のTipsは原画全体を元の縦横比で縮小表示し、1584×944を基準に装飾枠の中心を合わせる。

[conversationBackgroundTransition.ts](../src/ui/conversationBackgroundTransition.ts) と [conversationTransition.ts](../src/models/conversationTransition.ts) がページ切り替え演出を扱う。指定は遷移先ページに属し、同一画像でも有効。背景切り替えと振動は別々の時間指定を持つ。共通の経過時間から各進捗を計算し、両方が終了した時点で完了する。振動時は前後の画像ごとにフレームを複製し、同じ変位で読み取り位置を上下に動かす。cutで即時交換するときは次の画像だけを動かす。揺れの幅は論理座標から原画の単位へ変換し、画像の外へ出ないよう制限する。完了・中断のどちらでも元のフレームに戻す。初回表示、背景なし、通常交換を区別する。

背景のdimと画像交換のマスク、シーン全体の暗転を混同しない。showTextがfalseの遷移中はテキストを閉じ、完了後に新ページを表示する。終了・スキップ・シーン破棄時はTween、マスク、一時画像、入力リスナーを解放する。

会話側で立ち絵を指定した場合だけ戦闘画像を一時的に隠す。会話背景・立ち絵・本文・設定の順序を保ち、戦闘のカードやクリック領域より前に表示する。
