# ユーザー設定の保存

タイトル画面のEND・BAD ENDの到達記録は `gallery.clearedPrologueEndingIds` に保存する。旧版ではイベント通過履歴と共通だったため、旧設定を読み込んだときは通過済みの該当会話から引き継ぐ。デバッグモードではタイトル・Extraの設定から、プロローグの到達記録、立ち絵表示履歴、イベント通過履歴を個別に削除できる。立ち絵・イベントの履歴を削除すると、対応する一覧の強制解放の刻印も消える。

ニューゲームはプロローグの勝利会話IDが到達記録にある場合、または長押しで解放済みの場合に使用できる。長押し完了時だけ `settings.newGameUnlocked: true` を即時保存する。省略時は未解放として扱う。長押しではエンディングやイベントの履歴は追加しない。デバッグの「プロローグクリア情報削除」またはユーザー設定の全消去で長押しの解放記録も削除する。立ち絵・イベントの履歴削除では解放を維持する。

`models/userSettings.ts` が設定の型・検証・現在値・保存予約を所有し、`platform/userSettingsStorage.ts` が保存先を所有する。`RunState`、戦闘状態、ランセーブからは独立させる。起動時は設定読み込みとフォント読み込みを終えてからPhaserを開始し、言語や外観が初期値で一瞬表示されることを避ける。

保存形式は `{ version, settings }` のJSON。`settings` は `language`、`renderResolution`、`cardHoverLevel`、`battleLogHeight`、`newGameUnlocked`、`conversation`、`gallery`、`audio` の名前付き項目で構成する。`gallery.seenConversationIds`と`gallery.seenPortraitIds`はExtraの解放履歴、`forcedEventsUnlocked`と`forcedPortraitsUnlocked`は全解放操作の刻印で、ランの開始・終了とは独立して自動保存する。会話設定の省略値はdata側の既定値へフォールバックする。列挙値と数値を読み込み・更新時に検証し、不正な項目のみ初期値へ戻す。JSON破損・読み込み失敗でも通知して起動を継続する。その場合は元データを保護し、明示的な全削除まで自動書き込みを行わない。新しい版が保存した未知のversionは読み込まず、上書きもせず保持する。

UIは `USER_SETTINGS.update()` で更新する。言語の既存 `SETTINGS_STATE.language` は互換アクセサーとして同じストアへ接続する。スライダー・ホイールの連続入力は実時間の短いデバウンスでまとめ、書き込みは直列化して古い内容による上書きを防ぐ。ギャラリーの新規閲覧・解放はデバウンスを待たず保存し、ページ非表示・終了時もflushする。書き込み失敗時は現在値を保持し、次のflushで再試行できる状態にし、設定・閲覧履歴を保存できなかったことをダイアログで通知する。削除時も永続化先の削除成功後にメモリ上の設定を初期化する。

通常の静的Web配信はlocalStorageの `stts.user-settings` キーを使う。シークレットモード終了やサイトデータ削除に耐える保存先ではなく、オリジンも異なれば別領域になる。

Viteの開発・previewサーバーでは `scripts/user-settings-server.mjs` のローカル専用APIを利用し、Windowsは `%LOCALAPPDATA%/SttS/preferences/user-settings.json` を正本とする。環境変数がない場合はOSのホームディレクトリ配下のAppData/Localへ解決する。その他のOSではXDG_DATA_HOMEまたはホーム配下の.local/shareを利用する。リポジトリ、インストール先、作業ディレクトリ、ブラウザのプロファイル・ポートには依存しない。データは各Windowsユーザーに属し、配布物へ同梱しない。

起動時にAPIの正本を読み、正本が未作成の場合だけ既存のlocalStorageを移行する。正本の読み込み・書き込み失敗をブラウザ保存への黙った切り替えで隠さず、既存の失敗ダイアログへ渡す。localStorageにも成功した内容を複写するが、正本がある場合は上書き移行しない。全ユーザーデータ削除ではファイルにnullを保存し、別プロファイルに残る古い履歴が復活することを防ぐ。

APIはループバック接続とローカルHostのみを許可し、CORSを許可しない。同一オリジン検査とサーバー起動ごとのBearerトークンで書き込みを保護し、任意のパスは受け取らない。更新は直列化し、一時ファイルへの書き込み・flush・renameで置換する。タブ終了中も送信済みの小さい書き込みはfetchのkeepaliveで継続する。サーバー再起動時はトークンを再取得する。開発用APIを含むNode実装は製品のフロントエンドバンドルに入らない。

Windows版は `initializeUserSettings(storage)` にTauriのファイル保存実装を渡す。OSのユーザー別データ領域で設定・Extraとランセーブを分け、同一ディレクトリ内の一時ファイルから原子的に置換する。ウィンドウを閉じる際に保存完了を待つ。保存先は[Windows版の作り方](windows-release-ja.md)を参照。

新しい設定を保存する場合は `UserSettings` に名前付き項目を追加し、検証関数とUI更新経路を追加する。既存項目の意味・構造を変える場合はversionを上げ、既知の旧版からの移行関数とテストを用意する。保存処理を個々のSceneへ複製しない。

ファイルAPIの認証・移行・終了時送信は `platform/hostedJsonStorage.ts` に共通化する。ランセーブは同基盤の別エンドポイント・別ファイルを使用し、ユーザー設定と保存内容や削除操作を混在させない。

`settings.battleLogHeight` は戦闘ログの高さ（ゲーム画面のpx）。ドラッグを終えた時点で保存し、上端のダブルクリックで項目を解除する。項目がない場合は標準の高さを使い、保存済みの値は表示時に現在のレイアウトの上下限に収める。

`audio` は `master`、`bgm`、`voice`、`se` の整数音量、消音対象の配列 `muted`、絶頂時の効果音の有無 `orgasmSe`、非アクティブ時の休止設定 `pauseOnBlur` を持つ。各音量は0から `AUDIO_SETTINGS.maxVolume` までに収める。欠けた音量と休止設定は [bgm.ts](../src/data/bgm.ts) の既定値、消音対象は空配列、絶頂時の効果音は有効で補う。音声側は更新・初期化・読み込み後の変更通知を購読する。
