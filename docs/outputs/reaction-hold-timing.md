# イキ我慢の台詞を出すタイミング

**レビュー案。本体と研究室には未反映。** [前回の振り分け](reaction-hold-review.md)を維持し、上限までゲージが動くときだけ、被快感と発動を二つの場面に分ける。

## 1　プレイヤーから見た順序

例は最大EP10、快感値下限0、イキ我慢待機中、蓄積なし。数値は補正後。

| 開始時と入力 | 被快感時 | EPバーが上限に着いたとき | その後 |
|---|---|---|---|
| EP8に+1 | 従来の未発動台詞を1回 | 到達しない | EP9、待機を維持 |
| EP9に+1 | 短い反応を1回 | 発動台詞を1回。余り0でも発動 | EP10、待機消費、蓄積なし |
| EP9に+10 | 短い反応を1回。ランクは+10で決める | 発動台詞を1回。+9を我慢値にする | EP10、待機消費、蓄積9 |
| EP10に+1 | 上昇時間がないので省略を推奨 | すぐに発動台詞を1回。+1を蓄積 | EP10、待機消費、蓄積1 |
| 蓄積だけが残り、次の入力で上限到達 | 従来の被快感台詞 | 通常の絶頂処理と我慢値解放 | 発動台詞は繰り返さない |

通常例は「……っ」→ EPが上限へ →「……よし、耐えた。」。Gaggedなら（……っ）→（……よし、耐えた。）。前半ではまだ結果が分からず、後半で初めて踏みとどまったことが分かる。

## 2　現行処理と切り分け

| 時点 | 現行 | 提案 |
|---|---|---|
| 付与 | 「素数を数えて…」で待機。「寸止め自慰」は絶頂見込み時に付与。寸止め中毒は待機していない場合、本人のカードで上限到達時に20／40／60%で自動付与 | 変更なし。付与時のカード固有台詞も維持 |
| [被快感の受付](../../src/scenes/BattleScene.ts#L3436) | 補正後の正の増加量が残り容量以上か先読みし、[被快感イベント](../../src/scenes/BattleScene.ts#L3689)で発動時の一言まで出す | 待機中で上限未満なら従来どおり。上限到達見込みなら下記の短い反応。ここで発動結果を発話しない |
| [EPの上昇](../../src/scenes/BattleScene.ts#L6545) | 内部EPは先に更新され、ハート移動やゲージ上昇を待つ | 内部EPの代入を発話の合図にすると早すぎる。ゲージの演出終了まで待つ |
| [イキ我慢の消費](../../src/scenes/BattleScene.ts#L6589) | 上限を再確認し、待機を消費。余りと部位・倍率を記録し、我慢ログと標識を更新。440msで2回膨らむ | **ここで発動専用の一言**。標識更新、最初の膨張と合わせる。余りの量で発話を判定しない |
| [発動後](../../src/scenes/BattleScene.ts#L6598) | 演出後に発動回数や対象カードでの発動回数を更新。蓄積がなければ標識を消す | 回数更新・中毒付与の台詞は別扱い。発動台詞のために戦闘を待たせない |
| [解放](../../src/scenes/BattleScene.ts#L6513) | 次の絶頂で元の部位と倍率比から再計算。解放分も同一の連続処理で消化 | 初回解放のイベント、解放ログ、絶頂台詞は現状維持 |

- **ランク**は補正後の全量を「最大EP − 快感値下限」で割った百分率の切り上げ。上限は順に11、44、88、143、242、484%、それ以上はR7。残り容量や余った値で再判定しない。[算出元](../../src/models/quoteActing.ts#L4)
- **声**は待機中に上限に達すると専用の再生区間を使い、本絶頂に入る直前で切り、終了区間の前に500msの間を取る。台詞が2回になっても音声は1回のまま。[再生処理](../../src/platform/battleVoice.ts#L222)
- **蓄積と再付与**は別。蓄積だけでは待機中にならない。再付与した場合は以前の蓄積を保ち、次の発動分を加える。ターン開始時に蓄積があれば通常のEP減少に代えて半減し、端数は切り捨て。「集中」は蓄積を消すが未使用の待機は残す。[蓄積処理](../../src/models/epHold.ts)・[ターン開始](../../src/scenes/BattleScene.ts#L1120)
- **寸止め中毒**は解放5／15／30回、または対象カードでの発動1／4／10回。全発動の累計は別の記録。余り0の発動も対象カードなら数えるが、後日の解放回数は増えない。カード変化率25／50／75%は自動付与率と別。[進行](../../src/models/edging.ts)・[定義](../../src/data/statuses.ts#L320)

## 3　被快感時の候補案

通常の被快感台詞から**40組**を選んだ。下記の一覧はレビュー用で、ゲームの台詞本文は複製しない。ランク1～3には余裕や物足りなさを示す台詞、ランク4の非絶頂には既に落ち着いた台詞もあるため、非絶頂の全件流用は避ける。

- 既存行のうち前半にも使えるものを明示する。既存の「絶頂限定」「非絶頂限定」は通常抽選では維持する。前半用の許可があるときだけ別に選べるようにする。例としてR4「あっ……だめ、もうっ…」は通常の絶頂直前にも、踏みとどまる直前にも合う。
- 同ランク・同じ口の状態・発生元で候補を絞り、既存の演じ分けを優先。合致なしなら同ランクの中立の短い反応を使う。候補例はR1「……っ」、R2「んっ……まって…」、R3「あっ……強いぃ…」、R4「あっ……だめ、もうっ…」、R5「んがぁ……強すぎる…！」、R6「あっ、ああっ……いっぺんに、こんなっ……！」、R7は身体のしびれへの反応。Gaggedは対応する思考に限る。
- 下表は候補の対応表。両列ともリンク先が実装中の台詞。日本語を基に選定し、英語は同じ定義の訳を使う想定。

| R | 通常 | Gagged |
|---|---|---|
| 1 | [「……っ」](../../src/data/flavorCatalog.ts#L1128) | [（……っ）](../../src/data/flavorCatalog.ts#L1101) |
| 1 | [「んっ…」](../../src/data/flavorCatalog.ts#L1130) | [（んっ…）](../../src/data/flavorCatalog.ts#L1103) |
| 1 | [「はっ…」](../../src/data/flavorCatalog.ts#L1131) | [（はっ…）](../../src/data/flavorCatalog.ts#L1104) |
| 1 | [「ひゃ…っ」](../../src/data/flavorCatalog.ts#L1135) | [（ひゃ…っ）](../../src/data/flavorCatalog.ts#L1108) |
| 1 | [「お…っ」](../../src/data/flavorCatalog.ts#L1136) | [（お…っ）](../../src/data/flavorCatalog.ts#L1109) |
| 2 | [「あっ……んっ…」](../../src/data/flavorCatalog.ts#L1185) | [（あっ……んっ…）](../../src/data/flavorCatalog.ts#L1155) |
| 2 | [「んっ……まって…」](../../src/data/flavorCatalog.ts#L1186) | [（んっ……まって…）](../../src/data/flavorCatalog.ts#L1156) |
| 2 | [「はぁ……あっ…」](../../src/data/flavorCatalog.ts#L1190) | [（はぁ……あっ…）](../../src/data/flavorCatalog.ts#L1160) |
| 2 | [「ん……この感じヤバいっ…」](../../src/data/flavorCatalog.ts#L1191) | [（ん……この感じヤバいっ…）](../../src/data/flavorCatalog.ts#L1161) |
| 2 | [「はっ……だめかも…」](../../src/data/flavorCatalog.ts#L1194) | [（はっ……だめかも…）](../../src/data/flavorCatalog.ts#L1164) |
| 3 | [「んっ……(膝が…震えて…)」](../../src/data/flavorCatalog.ts#L1245) | [（膝が…震えて…）](../../src/data/flavorCatalog.ts#L1216) |
| 3 | [「はっ……だめ、まだ…」](../../src/data/flavorCatalog.ts#L1246) | [（はっ……だめ、まだ…）](../../src/data/flavorCatalog.ts#L1217) |
| 3 | [「あっ……強いぃ…」](../../src/data/flavorCatalog.ts#L1247) | [（あっ……強いぃ…）](../../src/data/flavorCatalog.ts#L1218) |
| 3 | [「あっ♡ 待って…」](../../src/data/flavorCatalog.ts#L1250) | [（あっ♡ 待って…）](../../src/data/flavorCatalog.ts#L1221) |
| 3 | [「んっ……なんかキそう…」](../../src/data/flavorCatalog.ts#L1251) | [（んっ……なんかキそう…）](../../src/data/flavorCatalog.ts#L1222) |
| 3 | [「だめ……イきそう…」](../../src/data/flavorCatalog.ts#L1252) | [（だめ……イきそう…）](../../src/data/flavorCatalog.ts#L1223) |
| 3 | [「はっ……はっ……我慢っ…」](../../src/data/flavorCatalog.ts#L1253) | [（はっ……はっ……我慢っ…）](../../src/data/flavorCatalog.ts#L1224) |
| 4 | [「あぁっ♡これ、ヤバい…！」](../../src/data/flavorCatalog.ts#L1296) | [（あぁっ♡これ、ヤバい…！）](../../src/data/flavorCatalog.ts#L1273) |
| 4 | [「んっ……おかしくなるぅ…」](../../src/data/flavorCatalog.ts#L1297) | [（んっ……おかしくなるぅ…）](../../src/data/flavorCatalog.ts#L1274) |
| 4 | [「はぁっ♡ こんな…すごいの…！」](../../src/data/flavorCatalog.ts#L1298) | [（はぁっ♡ こんな…すごいの…！）](../../src/data/flavorCatalog.ts#L1275) |
| 4 | [「あっ……だめ、もうっ…」](../../src/data/flavorCatalog.ts#L1299) | [（あっ……だめ、もうっ…）](../../src/data/flavorCatalog.ts#L1276) |
| 4 | [「んんぁ～♡ (もう…力が入らない…)」](../../src/data/flavorCatalog.ts#L1300) | [（もう…力が入らない…）](../../src/data/flavorCatalog.ts#L1277) |
| 5 | [「あぁっ♡だめ、これ以上は…！」](../../src/data/flavorCatalog.ts#L1335) | [（あぁっ♡だめ、これ以上は…！）](../../src/data/flavorCatalog.ts#L1319) |
| 5 | [「んがぁ……強すぎる…！」](../../src/data/flavorCatalog.ts#L1336) | [（んがぁ……強すぎる…！）](../../src/data/flavorCatalog.ts#L1320) |
| 5 | [「はぁっ♡ (体が震える…！)」](../../src/data/flavorCatalog.ts#L1337) | [（体が震える…！）](../../src/data/flavorCatalog.ts#L1321) |
| 5 | [「んんっ♡ 壊れそう…！」](../../src/data/flavorCatalog.ts#L1339) | [（んんっ♡ 壊れそう…！）](../../src/data/flavorCatalog.ts#L1323) |
| 5 | [「お゛っ……壊れるっ……」](../../src/data/flavorCatalog.ts#L1341) | [（お゛っ……壊れるっ……）](../../src/data/flavorCatalog.ts#L1325) |
| 5 | [「あし……力が……」](../../src/data/flavorCatalog.ts#L1345) | [（立ってるのが……やっと……）](../../src/data/flavorCatalog.ts#L1329) |
| 6 | [「あぁぁ♡ 苦しい……感じちゃう…！」](../../src/data/flavorCatalog.ts#L1367) | [（あぁぁ♡ 苦しい……感じちゃう…！）](../../src/data/flavorCatalog.ts#L1351) |
| 6 | [「はぁぁ♡ 頭がバカになるぅ…！」](../../src/data/flavorCatalog.ts#L1369) | [（はぁぁ♡ 頭がバカになるぅ…！）](../../src/data/flavorCatalog.ts#L1353) |
| 6 | [「んはぁ♡ 息がっ、できないっ♡」](../../src/data/flavorCatalog.ts#L1371) | [（んはぁ♡ 息がっ、できないっ♡）](../../src/data/flavorCatalog.ts#L1355) |
| 6 | [「あっ、ああっ……いっぺんに、こんなっ……！」](../../src/data/flavorCatalog.ts#L1375) | [（あっ、ああっ……いっぺんに、こんなっ……！）](../../src/data/flavorCatalog.ts#L1360) |
| 6 | [「あし……力が……」](../../src/data/flavorCatalog.ts#L1376) | [（立ってるのが……やっと……）](../../src/data/flavorCatalog.ts#L1361) |
| 6 | [「お゛っ、助け……だずげでっ……」](../../src/data/flavorCatalog.ts#L1372) | [（お゛っ、助け……だずげでっ……）](../../src/data/flavorCatalog.ts#L1356) |
| 6 | [「もう無理だっていっでる、ぅおお゛お゛」](../../src/data/flavorCatalog.ts#L1374) | [（もう無理だっていっでる、ぅおお゛お゛）](../../src/data/flavorCatalog.ts#L1358) |
| 7 | [「ん゛がらだ……♡ 体がっ♡ しびれてるっ…！」](../../src/data/flavorCatalog.ts#L1398) | [（ん゛がらだ……♡ 体がっ♡ しびれてるっ…！）](../../src/data/flavorCatalog.ts#L1383) |
| 7 | [「はぁ゛ぁ♡♡♡ おかしくなる♡…！」](../../src/data/flavorCatalog.ts#L1399) | [（はぁ゛ぁ♡♡♡ おかしくなる♡…！）](../../src/data/flavorCatalog.ts#L1384) |
| 7 | [「ん゛んっ♡何も考えられな゛い♡♡♡…！」](../../src/data/flavorCatalog.ts#L1401) | [（ん゛んっ♡何も考えられな゛い♡♡♡…！）](../../src/data/flavorCatalog.ts#L1386) |
| 7 | [「お゛っ…ぉお゛お゛っ……お゛お゛ぉ゛……」](../../src/data/flavorCatalog.ts#L1402) | [（お゛っ…ぉお゛お゛っ……お゛お゛ぉ゛……）](../../src/data/flavorCatalog.ts#L1387) |
| 7 | [「ぎ、ぐぅう゛う゛う゛う゛う゛う゛」](../../src/data/flavorCatalog.ts#L1404) | [（ぎ、ぐぅう゛う゛う゛う゛う゛う゛）](../../src/data/flavorCatalog.ts#L1389) |

## 4　前回採用分を含む109件の扱い

通常・Gaggedの90件と素数の思考19件。既存61件、前回の通常・Gagged追加22組、素数追加4件を含む。発動限定71件は上限到達時、未発動限定36件は上限未満の被快感時に維持。共通2件はR2とR4の素数で、今までどおりどちらの抽選にも参加させる。**同一の入力に対して前半と後半の両方に素数抽選を入れない。**

| R | 未発動・通常とGagged | 発動・通常とGagged | 素数・未発動 | 素数・発動 | 素数・共通 |
|---|---|---|---|---|---|
| 1 | [879](../../src/data/flavorCatalog.ts#L879)、[881](../../src/data/flavorCatalog.ts#L881)、[882](../../src/data/flavorCatalog.ts#L882)、[885](../../src/data/flavorCatalog.ts#L885)、[891](../../src/data/flavorCatalog.ts#L891)、[893](../../src/data/flavorCatalog.ts#L893)、[894](../../src/data/flavorCatalog.ts#L894)、[897](../../src/data/flavorCatalog.ts#L897) | [880](../../src/data/flavorCatalog.ts#L880)、[883](../../src/data/flavorCatalog.ts#L883)、[884](../../src/data/flavorCatalog.ts#L884)、[892](../../src/data/flavorCatalog.ts#L892)、[895](../../src/data/flavorCatalog.ts#L895)、[896](../../src/data/flavorCatalog.ts#L896) | [824](../../src/data/flavorCatalog.ts#L824)、[825](../../src/data/flavorCatalog.ts#L825) | [826](../../src/data/flavorCatalog.ts#L826)、[827](../../src/data/flavorCatalog.ts#L827) | — |
| 2 | [904](../../src/data/flavorCatalog.ts#L904)、[905](../../src/data/flavorCatalog.ts#L905)、[906](../../src/data/flavorCatalog.ts#L906)、[909](../../src/data/flavorCatalog.ts#L909)、[916](../../src/data/flavorCatalog.ts#L916)、[917](../../src/data/flavorCatalog.ts#L917)、[918](../../src/data/flavorCatalog.ts#L918)、[921](../../src/data/flavorCatalog.ts#L921) | [903](../../src/data/flavorCatalog.ts#L903)、[907](../../src/data/flavorCatalog.ts#L907)、[908](../../src/data/flavorCatalog.ts#L908)、[915](../../src/data/flavorCatalog.ts#L915)、[919](../../src/data/flavorCatalog.ts#L919)、[920](../../src/data/flavorCatalog.ts#L920) | [834](../../src/data/flavorCatalog.ts#L834) | [835](../../src/data/flavorCatalog.ts#L835) | [833](../../src/data/flavorCatalog.ts#L833) |
| 3 | [928](../../src/data/flavorCatalog.ts#L928)、[929](../../src/data/flavorCatalog.ts#L929)、[930](../../src/data/flavorCatalog.ts#L930)、[933](../../src/data/flavorCatalog.ts#L933)、[940](../../src/data/flavorCatalog.ts#L940)、[941](../../src/data/flavorCatalog.ts#L941)、[942](../../src/data/flavorCatalog.ts#L942)、[945](../../src/data/flavorCatalog.ts#L945) | [927](../../src/data/flavorCatalog.ts#L927)、[931](../../src/data/flavorCatalog.ts#L931)、[932](../../src/data/flavorCatalog.ts#L932)、[939](../../src/data/flavorCatalog.ts#L939)、[943](../../src/data/flavorCatalog.ts#L943)、[944](../../src/data/flavorCatalog.ts#L944) | [841](../../src/data/flavorCatalog.ts#L841) | [842](../../src/data/flavorCatalog.ts#L842)、[843](../../src/data/flavorCatalog.ts#L843) | — |
| 4 | [953](../../src/data/flavorCatalog.ts#L953)、[954](../../src/data/flavorCatalog.ts#L954)、[957](../../src/data/flavorCatalog.ts#L957)、[958](../../src/data/flavorCatalog.ts#L958)、[966](../../src/data/flavorCatalog.ts#L966)、[967](../../src/data/flavorCatalog.ts#L967)、[970](../../src/data/flavorCatalog.ts#L970)、[971](../../src/data/flavorCatalog.ts#L971) | [951](../../src/data/flavorCatalog.ts#L951)、[952](../../src/data/flavorCatalog.ts#L952)、[955](../../src/data/flavorCatalog.ts#L955)、[956](../../src/data/flavorCatalog.ts#L956)、[964](../../src/data/flavorCatalog.ts#L964)、[965](../../src/data/flavorCatalog.ts#L965)、[968](../../src/data/flavorCatalog.ts#L968)、[969](../../src/data/flavorCatalog.ts#L969) | — | [849](../../src/data/flavorCatalog.ts#L849) | [850](../../src/data/flavorCatalog.ts#L850) |
| 5 | — | [977](../../src/data/flavorCatalog.ts#L977)、[978](../../src/data/flavorCatalog.ts#L978)、[979](../../src/data/flavorCatalog.ts#L979)、[980](../../src/data/flavorCatalog.ts#L980)、[981](../../src/data/flavorCatalog.ts#L981)、[982](../../src/data/flavorCatalog.ts#L982)、[988](../../src/data/flavorCatalog.ts#L988)、[989](../../src/data/flavorCatalog.ts#L989)、[990](../../src/data/flavorCatalog.ts#L990)、[991](../../src/data/flavorCatalog.ts#L991)、[992](../../src/data/flavorCatalog.ts#L992)、[993](../../src/data/flavorCatalog.ts#L993) | — | [856](../../src/data/flavorCatalog.ts#L856)、[857](../../src/data/flavorCatalog.ts#L857) | — |
| 6 | — | [999](../../src/data/flavorCatalog.ts#L999)、[1000](../../src/data/flavorCatalog.ts#L1000)、[1001](../../src/data/flavorCatalog.ts#L1001)、[1002](../../src/data/flavorCatalog.ts#L1002)、[1003](../../src/data/flavorCatalog.ts#L1003)、[1004](../../src/data/flavorCatalog.ts#L1004)、[1005](../../src/data/flavorCatalog.ts#L1005)、[1006](../../src/data/flavorCatalog.ts#L1006)、[1007](../../src/data/flavorCatalog.ts#L1007)、[1008](../../src/data/flavorCatalog.ts#L1008) | — | [863](../../src/data/flavorCatalog.ts#L863)、[864](../../src/data/flavorCatalog.ts#L864) | — |
| 7 | — | [1014](../../src/data/flavorCatalog.ts#L1014)、[1015](../../src/data/flavorCatalog.ts#L1015)、[1016](../../src/data/flavorCatalog.ts#L1016)、[1017](../../src/data/flavorCatalog.ts#L1017)、[1018](../../src/data/flavorCatalog.ts#L1018)、[1019](../../src/data/flavorCatalog.ts#L1019)、[1020](../../src/data/flavorCatalog.ts#L1020)、[1021](../../src/data/flavorCatalog.ts#L1021)、[1022](../../src/data/flavorCatalog.ts#L1022)、[1023](../../src/data/flavorCatalog.ts#L1023) | — | [870](../../src/data/flavorCatalog.ts#L870)、[871](../../src/data/flavorCatalog.ts#L871)、[872](../../src/data/flavorCatalog.ts#L872) | — |

表の数字は [flavorCatalog.ts](../../src/data/flavorCatalog.ts#L739) の行番号。R6・R7の共通思考は1件として集計。通常とGaggedの各抽選で選べる件数は、発動が順に3・3・3・4・6・7・7件、未発動がR1～4で各4件。R5以降は通常の戦闘では未発動にならない。

## 5　実装するときに維持したい条件

1. **1入力につき判定は1回。** [holdExcess](../../src/models/epHold.ts#L29) は付与元を消す。先にランク・付与元・Gagged・元の発生元・既存の蓄積状態・抽選結果を保持し、実際に消費したときだけ後半を出す。演出中の状態変化で台詞と枠が食い違わないようにする。
2. **素数は付与元が該当カードのときに30%。** 発動する入力では後半のみ、未発動では従来の1回のみ。追加する前半の抽選で戦闘乱数を余計に進めない。後半は現行の抽選を残し、前半には表示用の抽選を使う。
3. **先行条件。** HP0・失神時の発話抑止、飢餓・極限疲労の優先を維持。後者の専用台詞が先に選ばれたらその1回だけとする案。待機中は挿入・侵入の25%抽選も従来どおり通さない。補正後0の入力は対象外。
4. **研究室の既存設定。** [枠判定](../../src/models/quoteReaction.ts#L39)の「被快感 × イキ我慢発動」は後半に維持する。前半に「イキ我慢未発動」を使うと、実際に上限に届かなかった入力と区別できない。前半は「被快感 × イキ我慢発動前」を追加する案。既存の「非絶頂」との包含関係も本体・研究室で合わせる。後半は台詞の出る時点だけ分け、既存JSONの発動用の枠・輪郭条件を生かす。
5. **ログと表示。** 通常の被快感台詞は本体でログと表示用イベントを発行する。自動配置は現状比較ページで検討中。研究室の「イキ我慢発動」も現状は1件で止まるため、実装時は前半→ゲージ上昇→発動→2回の膨張まで再生し、同じ入力の2件を連結する場合も後半を先に見せない。専用の絶頂回数・絶頂台詞は発生させない。
