# ドキュメント案内

設定を変更する方は **[ユーザーズマニュアル](manual/README.md)** から探してください。設計書は実装を保守する方向けです。

生成した制作資料は `docs/outputs/` にまとめています。[立ち絵制作表](outputs/portrait-planning-01a07e92/立ち絵制作表.xlsx)

本体の設定を変更する場合は、データ編集ツールの[戦闘の吹き出し](manual/editor.md#戦闘の吹き出し)と[吹き出しルール・配置](manual/editor.md#吹き出しルールと吹き出し配置)を使います。以下のHTMLと振り分け表は比較用に残した資料です。

[吹き出し研究室](outputs/reaction-rule-lab.html) では、[前回のレビュー](outputs/reaction-cry-review.md) と被快感・絶頂の自動振り分け案を比較できます。HTMLをブラウザで直接開けます。ゲーム本体への書き込みはありません。口上の追加後は `node tools/reaction-lab/build.mjs` で資料を再生成します。未評価の行は採点から除きます。

[吹き出しの戦闘再生](outputs/reaction-playback.html) は本体に取り込んだ設定で表示方法を比べます。右の「隣で再生」で自動配置Ⅰ・Ⅱを並べ、プロローグの立ち絵に合わせて大きさや位置、残し方を調整できます。「一括から再生」で立ち絵の背面へ回る場面も試せます。従来案はレガシーA～Cから選択できます。音声は初期状態ではオフです。研究室と同じコマンドで両ページを更新します。

[被快感・絶頂の演じ分け案](outputs/reaction-acting-plan.md) と [当時の283件の振り分け表](outputs/reaction-acting-lines.md) は、状態ごとの候補と採用条件を検討したときの記録です。

## ユーザーズマニュアル

- [Windows配布版の作成・採番・保存先](windows-release-ja.md)

- [設定先の一覧・読み方](manual/README.md)
- [編集ツールの操作・保存・復旧](manual/editor.md)
- [カードと説明文](manual/cards.md)
- [効果・条件・フレーバー](manual/effects.md)
- [プレイヤー・敵・状態異常・レリック](manual/combatants.md)
- [イベント戦闘・会話・チュートリアルTips](manual/events.md)
- [画像・スプライト・立ち絵](manual/assets.md)
- [UI・演出・入力設定](manual/presentation.md)
- [BGM・音量・場面割当](manual/audio.md)
- [入力型の全項目リファレンス](manual/reference-types.md) / [設定定数リファレンス](manual/reference-config.md)

## AIでフレーバーと会話を作る

[AI文章生成セット](ai-authoring/README.md) に、外部AIのプロジェクト指示と添付ナレッジを用意しています。日英の記法、貼り付け例と、フレーバー・条件・会話の実ファイル名と定義名を引く索引があります。

## 画像生成プロンプト

[立ち絵・カードイラスト・イベント画像のプロンプト集](illustration-prompts.md)に、別AIへ渡したプロンプトを保存します。ニュートラル立ち絵、カード、イベントスチルをそれぞれ通常・プロローグに分け、背景・服装・外見の共通情報、イベントごとの変更点、追加衣装や画像差分の枠も用意しています。

## 開発時のレビュー

[完了前のセルフチェック](review-profile-ja.md) は、実装・検証や提案の初稿を終えた後に使います。

## 内部設計

| 文書 | 責務 |
| --- | --- |
| [戦闘データ設計](battle-data-design-ja.md) | 入力と実行時モデル、効果実行、状態変更、拡張境界 |
| [カード説明設計](card-text-design-ja.md) | 共通生成経路、基礎値と予測値、用語と表示順 |
| [立ち絵設計](player-portraits-ja.md) | 素材発見、条件選択、復帰、描画所有権 |
| [会話ウインドウ設計](conversation-window-design-ja.md) | 会話状態、ログ、背景遷移、自動送り |
| [入力・速度設計](input-and-speed-design-ja.md) | 入力の優先順位、選択、ゲーム時計と実時間 |
| [ユーザー設定設計](user-settings-design-ja.md) | 端末設定の保存・検証、進捗セーブとの分離、配布先の保存アダプター |
| [音声設計](audio-design-ja.md) | 選曲・ループ・音量・非アクティブ休止・exe出力境界 |
| [ベースボイスの設計・更新手順](voice-intensity-catalog-ja.md) ／ [試聴カタログ](outputs/voice-intensity-proposal.html) | 状態やゲージの重み、音源の指数、変更前後の試聴、採用時の旧版保存 |
| [ランセーブ設計](run-save-design-ja.md) | 通常・敗北各100枠の進捗セーブ、画面別スナップショット、ロードと戦闘再開 |
| [UI描画設計](ui-style-ja.md) | クレヨン、Tips、表示レイヤ、演出 |
| [データ編集ツール設計](data-editor-design-ja.md) | スキーマ抽出、ソース編集、適用トランザクション |

[未実装・拡張候補](data-driven-todo-ja.md) と [完了記録](archive/data-driven-completed.md) は仕様書ではありません。完了記録の過去の記述を現在の設定方法として使用しないでください。

[フレーバーテキストのレビュー完了記録](archive/flavor-review-2026-10-16.txt)には、2026年10月18日までの修正・現状維持の合意と検証結果を保存しています。

## 文書の更新方針

UIの採用案を比較する場合は [HP・EPバーのデザインコンペ](../tools/ui-competition/README.md) を参照してください。ゲーム本体とは独立した試作画面です。

現在の数値・本文・登録IDの一覧はソースを正本にします。文書には意味、単位、許容範囲、参照先、省略時の動作、実装の制約を書きます。例の数値は記法説明用で、現在のバランス設定を保証しません。

設定契約を変更したら該当マニュアル、内部責務を変更したら該当設計書を更新します。型・設定一覧の再生成はルートで次を実行します。

~~~sh
node tools/docs/generate-reference.mjs
node tools/docs/generate-reference.mjs --check
~~~

生成器は型・設定ファイルの追加も検出します。意味や動作は自動で検証できないため、変更した項目の説明を実装と照合してください。
