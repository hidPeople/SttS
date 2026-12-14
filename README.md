# SttS Battle Prototype

Phaser 3 + TypeScript + Vite で作成した、デッキ構築型ローグライクの戦闘画面プロトタイプです。

## 起動方法

```bash
npm install
npm run dev
```

起動後、表示されたローカル URL をブラウザで開きます。通常は `http://127.0.0.1:5173/` です。

## ゲーム素材

ゲーム本体とデータ編集ツールは、リポジトリ直下の `assets/` を共用します。別のPCで開発するときは、Gitから取得したプロジェクトに手元の素材を同じ構成でコピーしてください。

| フォルダ | 内容 | Git管理 |
| --- | --- | --- |
| `assets/image/` | 立ち絵・背景・イベント・カード・アイコン・一覧用サムネイルなど | 対象外 |
| `assets/sprite/` | 敵や戦闘演出のスプライトシート | 対象外 |
| `assets/se/` | ボタン、カード、戦闘演出の効果音（採用したMP3） | 対象外 |
| `assets/bgm/` | BGM音源 | 対象外 |
| `assets/voice/` | ボイス音源の置き場 | フォルダのみ |
| `assets/font/` | ゲーム内フォント | 対象 |
| `assets/ui/` | 共通UIの描画に使う紙・筆跡の素材と描画データ | 対象 |

## ビルド

```bash
npm run build
```

## 自動テスト

Node.js 22 で `npm test` を実行すると、ゲーム本体、データ編集ツール、UIコンペのロジックテストをまとめて実行できます。結合テストは一時フォルダとローカルの空きポートを使用します。データ編集ツールだけを確認する場合は `npm run test:editor` を使います。

Playwright と Chromium が使える環境では、`npm run test:battle-browser` で Phaser 上の戦闘ロジック6シナリオも実行できます。ローカルサーバーは自動で起動・終了し、セーブと設定はテストごとに隔離されます。既存の Playwright を使う場合は `PLAYWRIGHT_MODULE`、Edge 等を使う場合は `BROWSER_EXECUTABLE` にそれぞれのパスを設定できます。

## ドキュメント

- [設定を調べるユーザーズマニュアル](docs/manual/README.md)
- [設計書と文書全体の案内](docs/README.md)
- [データ編集ツールの起動・操作](docs/manual/editor.md)

## 主要ファイル

- `src/main.ts`: Phaser のゲーム設定。画面サイズは 1280x720。
- `src/scenes/BattleScene.ts`: 戦闘画面、HUD、カード表示、Tween 演出、ターン進行。
- `src/data/cards.ts`: カード定義。初期デッキは `src/data/player.ts` の `startingDeckIds`。
- `src/models/Combatants.ts`: Player / Enemy の HP、EP、ブロック、状態異常処理。
- `src/models/Deck.ts`: 山札、手札、捨て札、ドロー、捨て札シャッフル処理。

## キーボード操作

- 矢印 / WASD：選択。Enter / Z：確定。マウスホバーも同じ選択として扱い、そこからキーで移動できます。
- Ctrl（左右どちらでも）：押している間は2倍速。Sprite・カード・バー・点滅・フェード・待機時間が対象です。
- 戦闘の初回選択は手札左端。左右でカードを移動し、端の外側はターンエンド。ターンエンドから右で左端、左で右端へ戻ります。
- 手札から上で敵選択、敵から上で状態異常・レリックの巡回。下で1段戻ります。敵から戻る手札位置は左端です。
- 手札から下で山札・捨て札を選択。上で手札左端へ戻ります。
- 一覧は左右で1枚、上下で6枚移動し、選択カードが見える位置へ自動スクロール。端の外側は並べ替え・閉じるボタンへ移動します。
- Esc：設定を開く／開いている一覧・設定を閉じる。報酬・設定・確認ダイアログも矢印 / WASDとEnter / Zで操作できます。

見た目・操作感の確認はユーザーが担当します。以下は明示依頼がある場合の確認用で、通常の自動検証には含めません。

入力・速度の実ブラウザ確認は `tests/keyboard-speed.cjs`。Viteをポート5175で起動し、Playwrightとブラウザが使える環境で `node tests/keyboard-speed.cjs` を実行します。`GAME_TEST_URL`、`PLAYWRIGHT_MODULE`、`BROWSER_EXECUTABLE` で接続先・既存Playwright・ブラウザを指定できます。検証データはブラウザ内だけで作成し、本体データを書き換えません。
