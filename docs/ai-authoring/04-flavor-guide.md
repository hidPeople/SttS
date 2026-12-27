# 戦闘フレーバー生成ガイド

このガイドは戦闘ログに表示する短い文章専用です。共通の人物・日英規約は01-authoring-knowledge.mdを参照します。会話ページのspeakerや、ページを順に読む仕組みは使いません。

立ち絵タッチやカードのホバー反応も扱う依頼では、`src/models/types.ts` の `BattleFlavorLine` と `ReactionCry` を参照します。台詞か思考かは本文の括弧で決まります。既存行の文章を調整するときはその行の `cry` を保ち、通常のログに輪郭は追加しません。共通反応の候補は `src/data/reactions.ts` の `REACTION_TABLES` と `src/models/types.ts` の `ReactionQuote` を参照してください。

待機台詞の追加時は `src/data/reactions.ts` の `REACTION_TABLES.idle`、`src/models/types.ts` の `ReactionRule`、`src/models/reactions.ts` の `idleReactionPool` を確認します。基本グループは `pool`、組み合わせで足す候補は `idleFor` で既存のグループ名を参照します。発話制限があっても使える思考を含め、台詞ごとに枠と輪郭を選びます。

## 標準出力

カード・敵行動・状態・効果等の入力オブジェクトへ貼り付ける、`flavors: { ... },` 全体を必ず出します。`lines`やイベント項目だけを単独の成果物にしません。本文は非露骨な範囲で書きます。

カード使用時なら原則Card.Play、処理完了後の結果ならCard.Resolvedです。「Strike」は既存IDの`strike`へ対応します。カードのcost/effects等は出力へ含めず、既存の効果を変えません。新規生成分だけでも完成したflavorsブロックにします。

複数カードをまとめて渡された場合も、すべてにフレーバーを追加する必要はありません。山札・手札操作や効果選択だけのカードは原則省き、行為やキャラクターの反応を補うことで状況が伝わるカードを対象にします。生成・変換カードと、その生成先が実行する攻撃は区別し、実際に行為が起きる側へ配置します。実装内に空のlinesとコメント化された日英テンプレートがある場合は文章作成用の枠です。コメントの仮文を完成文へ置き換えて有効化し、必要な条件候補を無条件候補より前へ追加します。空のlinesは本文を表示しません。

1. 表示タイミングと対象定義を決める。
2. 指定された状態を、playerの状態・攻撃対象敵の状態・生存敵全体の状態に分ける。
3. 文章を書き分ける必要がある箇所だけ条件分岐を作り、併発時の優先順位と各候補の日英本文を整える。
4. 無条件フォールバックを含め、flavors全体を出す。
5. 必要なら「既存flavorsへ統合」など接続の注意だけを短く添える。

「様々な状態」でも全状態・全組合せの網羅は不要です。明示された必須条件を押さえたうえで、文章を書き分ける必要がある場合だけ分岐を作ります。同じ文章で自然に成立する状態は共通の候補で扱い、条件の組合せが存在するという理由だけでは分岐を増やしません。発声制約や状態の併発によって共通文が不自然になる場合は、必要な分岐や優先順を設けます。無条件フォールバックも残します。発声制約、対象敵との関係、消耗、HP、集中等は分岐の選択肢であり、毎回すべてを含めるチェックリストではありません。

候補数の目安は設けません。数が明示されていなければ、各条件・各kindの候補数を揃える必要はなく、自然な候補が1つあれば十分です。数合わせの言い換えを追加しません。

必要な情報を短くまとめ、冗長な説明を避けます。特にnarrationは読み物として膨らませず、その瞬間の動作や状況を端的に伝えます。条件や実装から確定できない姿勢・動作・結果を付け足すほど画面と食い違いやすくなるため、描写は必要な範囲に留めます。

条件は台詞を選ぶための情報であり、その内容を台詞に説明させる必要はありません。状況説明に掛け声を機械的につなげず、その人物がその瞬間に口にしそうな自然な一言を優先します。短くするために不自然な語句の省略をしません。通常の掛け声がその状態でも自然なら、そのまま使って構いません。一方、専用台詞を求められた状態や人物らしい反応が必要な場面では、強がり・余裕・焦り等を自然な口調で残します。日英それぞれを単独の台詞として読み直し、説明文や直訳調になっていないか確認します。

例えば「届くとこ、くらえっ！」のように条件の説明を無理につなぐより、単に「くらえっ！」とする方が自然です。必要な状況説明はnarrationへ任せられます。ただし、これはすべての台詞を同じ掛け声に置き換える指示ではありません。

同じkindの候補は一度に1つしか選ばれないため、文言が似ていても構いません。候補ごとの差別化のために無理に表現をひねったり、異なる出来事や設定を追加したりしません。各候補が単独で自然に読めれば十分です。

既存flavorsを受け取った場合は、指定外のイベントや台詞を残した全体を返します。未提供でも確認待ちで止めず生成分を返し、統合はプロジェクト側で行えるようにします。既存flavorsのあるオブジェクトへ2つ目のflavorsキーを貼ってはいけません。

既存にquote以外のkindがあれば、それも保持します。掛け声の調整依頼だけを理由にnarration等を落としません。動作描写も求められた場合は、条件に合う短い三人称のnarrationを用意します。quoteとnarrationはkindごとに独立して選ばれるため、各分岐に両方を置く場合も互いの特定の一文を前提にしません。

GLOBAL_FLAVORSは外側のflavorsプロパティを持たない共通カタログです。汎用フレーバーの納品もflavors全体で揃え、共通カタログへ統合するときだけ外側を外して中のイベント項目を移します。この変換が必要な場合は貼り付け先の説明に明記します。下記の共通カタログ例は、統合先を理解するための参考断片です。

## 攻撃対象との関係を判定する

カードの使用は操作者の指示です。自分の手や身体による動作でも、本人の自発的な希望とは限りません。嫌がる反応や操作者への抗議を、自分で動いているという理由だけで不自然と判断しません。動作の主体や物理的に可能な部位は実装に合わせ、感情とは分けて確認します。

挿入状態InsertM/V/Aは、敵1体につき同時に1部位だけです。同じ敵との行動を別部位への挿入へ勝手に変更しません。別々の敵がVとAへ挿入している状況は成立します。Intruded系の複数部位への侵入は別扱いです。

フェラチオとご奉仕セルフイラマは、Mに挿入・侵入している生存敵がいる間、その占有敵以外には使えません。選択敵がV/A挿入中なら使用不可です。M挿入中は新しく始める描写を避け、接続を維持した継続として扱います。手コキの挿入中narrationは接続を維持し、パイズリは選択敵のM挿入とV/A挿入で別のnarrationを選びます。判定対象はselectedEnemyであり、別敵の挿入から選択敵との接続を推測しません。騎乗位・発情ピストンはV/Aに挿入中の生存敵がいる間、そのいずれかだけを選択できます。M挿入中の敵は選択できません。選択敵を別の敵へ自動変更しませんが、既存の接続効果は挿入中の全対象へ適用されます。侵入と挿入は別です。挿入中の敵がいない場合、V/Aの片方が侵入中でも使用でき、対応する敵反応があれば空き部位へ接続します。両方とも侵入で埋まっていれば使用不可です。

騎乗位・発情ピストンで侵入中の敵自身を選ぶ場合は、selectedEnemyのIntrudedV/IntrudedAで判定します。専用quoteもGaggedの発声制約を優先し、次にBreathless、Aroused、通常の順で分けます。空いている部位へ新しい接続が必ず成立したと断定せず、効果と敵反応を確認してください。

「自分へ侵入している敵を攻撃」は、カードの攻撃対象`selectedEnemy`にIntrudedA/V/Mのいずれかがあることです。「挿入している敵を攻撃」は同じ対象のInsertA/V/Mを見ます。生存敵の誰かにあることだけでは、そのカードの攻撃対象が当人とは限りません。

部位指定がなければA/V/Mを候補配列にまとめ、指定があればその部位だけに絞ります。単に「口が塞がっている間」はGaggedを使います。別の敵がMを占有していても発声制約は生じるため、発声制約と攻撃対象との関係を同時に指定する必要がある場合だけ両方の条件を併用します。

### GaggedとInsertM・IntrudedMの関係

共通条件 `playerState` はボイスや立ち絵と共通の定義を参照します。台詞では立ち絵の優先順に登録していない状態も使えます。例えば台詞に `condition('playerState', 'has', { playerState: 'Invasion' })` を指定すれば、挿入・侵入・寄生のどれでも候補になります。満身創痍は `Battered`、欲求の段階指定は `condition('playerState', 'gte', { playerState: 'Desire', value: 3 })` のように書きます。

Gaggedの判定は各イベントの発火時点で行います。Card.PlayだけでなくCard.Resolved、敵絶頂、共通EP反応、状態・敵行動・効果内のquoteも別々に対応します。通常時の発声条件を残した複合条件を置き、無言だった場面に無条件の声を足しません。口が塞がったままの長台詞は短い不明瞭な声か明示した心の声へ切り替え、飢え・脱出・ダメージ強度・連続段階の違いを保ちます。失敗時のsuppressKindsを優先し、quoteだけの差し替えで対象部位に合うnarrationを消しません。接続解除前の引き抜く口上と、解除成功後の発声は区別します。

Gaggedは独立して付与される状態異常ではありません。生存敵のInsertM・IntrudedMまたはカードのM部位自身への快感値付与で成立するplayerStateです。カード由来ならCard.Play後からCard.Resolved直前まで成立します。例えば、ご奉仕セルフイラマが直接起こしたBattle.EnemyOrgasmでは、使用前にMが空いていてもGaggedです。Card.Resolvedでは、その時点で生存敵がMを占有しているかで台詞を選びます。Gaggedだけを根拠に、新たな挿入・侵入を描写しません。

| 判定 | 分かること |
| --- | --- |
| Gagged | `src/data/playerStates.ts` の `PLAYER_STATE_CONDITIONS.Gagged` を満たす。相手は特定できない |
| 生存するselectedEnemyにInsertM/IntrudedM | 口が塞がっており、その相手が今の攻撃対象でもある。Gaggedも成立する |
| GaggedかつselectedEnemyにInsertA/VやIntrudedA/V | 口の占有と、攻撃対象とのA/Vの関係が同時にある。Mの相手が同じ敵とは限らない |

発声制約だけを表すならGaggedで十分です。相手の特定やInsert/Intrudedの違いが文章に必要な場合だけ対象側の条件を使います。生存する攻撃対象のInsertM/IntrudedMを条件にしていれば、同じ口の状態を確認するためだけのGagged追加は不要です。

**同じkindでGaggedを先に置くと、後続のInsertM/IntrudedM専用候補は選ばれません。** M専用の文章が必要ならM専用候補→一般のGagged候補の順にします。書き分け不要ならGaggedへまとめます。A/V/MをまとめたInsert系・Intruded系候補がGaggedより後にある場合、その候補のM分は選ばれませんが、口が塞がっていないA/Vのケースでは選ばれます。これは発声制約を優先する意図なら正しい順序です。quoteのGagged候補がnarrationのM専用候補を妨げることはありません（明示的なsuppressKindsを除く）。

Insert系の掛け声は、基本的に本人が主導している余裕や得意げな態度を反映します。Breathlessが重なる場合は余裕を失った短い反応へ切り替え、複合条件を通常のInsert条件より先へ置きます。Gaggedでは発声しづらさと息苦しさを短い途切れや咳、必要なら明示した心の声で表し、長く流暢に話させません。

## Strikeの参照と書き分け

`src/data/cards.ts` の `CARD_DEFINITIONS.strike.flavors` を開き、`FLAVOR_EVENTS.Card.Play` の通常時のquote・narrationと候補の順序を確認します。通常時の既存文は保持します。ほかの分岐も一撃に添える短い掛け声を基本とし、動作は相手との距離や手が届く範囲に合わせます。Gagged時は言葉にならない声や呼吸を求める動きも使えます。

対象との関係に加えて消耗の違いを書く場合は、同じkindで両方を満たす候補を先に置きます。Breathlessの判定は `src/data/playerStates.ts` の `PLAYER_STATE_CONDITIONS.Breathless` を参照します。完了済みの累計回数そのものを判定する条件ではありません。内訳ごとに反応を分ける依頼なら、該当statusとの複合条件をさらに前へ追加します。低HPも併せて反映する場合は「対象関係AND低HP」等を追加します。Fainted中のquoteは実装で抑止されるため、失神状態で掛け声を必ず出す設計にはしません。

連続絶頂によるHP減少で意識を失う回だけは、`src/data/flavorCatalog.ts` の `GLOBAL_FLAVORS` にある `Battle.PlayerOrgasmFatalQuote` を使います。発話には Gagged 除外条件を付け、思考は口の状態を問わず選べるようにします。HPがすでに0の場合、次の絶頂で一度だけ `src/data/reactions.ts` の `SILENT_REACTION` を使い、その後は地の文と数値だけを残します。失神中はこの例外も含めて戦闘ログの quote を抑止します。

## 配置先とimport

| 対象 | ファイルと配置 |
| --- | --- |
| カード | src/data/cards.ts の対象defineCard入力 |
| 敵行動 | src/data/enemies.ts の対象defineEnemyIntent入力 |
| 状態 | src/data/statuses.ts の対象状態またはtrigger |
| レリック | src/data/relics.ts の対象レリックまたはtrigger |
| 個別効果 | 上記データ内のeffectのoptions |
| 共通 | src/data/flavorCatalog.ts のGLOBAL_FLAVORSへイベント項目を移す |

全イベントがどの配置でも呼ばれるわけではないので、後述の発火箇所の調べ方を確認します。importが足りない場合だけ、不足分を既存importへ統合します。

```ts
import { text as l } from '../models/localization';
import { FLAVOR_EVENTS } from '../models/types';
import { condition } from './effectBuilders';
```

## フレーバーのkind

| 戦闘フレーバーの `kind` | 用途 |
| --- | --- |
| `quote` | サキュバスちゃんの台詞・明示した心の声 |
| `narration` | 三人称の情景・動作・反応 |
| `system` | 数値、使用不可理由などのシステム通知 |
| `status` | 通常の状態通知 |
| `important` | 強調する重要通知。戦闘ログの強調演出対象 |

戦闘フレーバーには `kind: 'user'` がありません。`status` はログの種類で、状態IDの `status: 'Horny'` とは別です。

## フレーバーの選択規則

イベントの値は `BattleFlavorEntry[]` です。要素は単純行 `{ kind, text, conditions? }`、または条件候補 `{ conditions?, suppressKinds?, lines }`。条件が省略または空なら常に成立します。

**単純行だけの配列**は、各行のconditionsを評価して候補を絞り、kind別に分け、その種別から1行ずつランダム選択します。単純なquoteを3つ並べれば3候補になります。

**1つでも `lines` を持つ候補を混ぜた配列**は、上から条件を評価し、行条件を満たす行が残った最初の候補をkindごとに採用します。その候補内の同kindの行からランダムに1行を選びます。後続の同kindは追加抽選候補になりません。

そのため、生成時は無条件フォールバックも `{ lines: [...] }` に統一します。優先順位はkindごとに考え、同じkindの候補同士で優先したい条件を先に、無条件フォールバックを後に置きます。狭い複合条件を一般条件より先にするのも、同じkindを選ぶ候補間の規則です。条件なしの単純行を先頭に置くと、そのkindの後続条件が到達不能になります。

`quote` と `narration` は独立です。先頭の成立候補にquoteしかなければ、後ろの別候補からnarrationが選ばれる場合があります。同じ候補内に両種別を置いてもそれぞれ独立抽選なので、「台詞Aには必ず地の文A」をランダム行の対応順では表せません。

quote専用候補とnarration専用候補は別々にまとめて構いません。例えば、前半にquoteのGagged→Breathless→Bound、後半にnarrationのBound＋対象との関係→Bound→対象との関係を並べ、最後に両kindの無条件候補を置けます。先行するquote専用のBound候補は、後続のnarration専用のBound複合候補を妨げません。BoundとGaggedが同時に成立した場合も、quoteはGagged、narrationはBoundに合う候補をそれぞれ選べます。この順序は例であり、全依頼で固定するものではありません。両kindを含む候補は両方の優先順に影響し、suppressKindsによる明示的な抑止も別途確認します。

`suppressKinds: ['quote']` は、その候補成立時にまだ選ばれていないquoteを抑止します。すでに選ばれたquoteは消えません。同じ候補内のquoteも抑止対象なので、抑止したkindの行をその候補内へ入れません。抑止は1回の配列解決内だけで、別のイベントや別の `flavors` 呼出し全体を抑止しません。

Seductionでは、発情系列（Horny/InHeat/Frustrated/DesperateToCum）とAftershocksが併発した場合、発情系列の候補を優先します。余韻による動きづらさより渇望感を優先する意図です。既存の発声制約・対象関係・重い消耗などの先行分岐は維持し、この方針を全カードの優先順へ一律に拡張しません。

プレイヤー状態の `blockedFlavorKinds` はその後に作用します。現行 `Fainted` は戦闘のquoteを抑止します。これは心の声をquoteに入れても同じで、会話ページのspeakerを自動的に抑止する仕組みではありません。

状態定義とそのtrigger、レリック定義とそのtriggerはそれぞれ別呼出しで表示されます。同じkindを両方に書くと両方表示され得ます。「個別が常に共通を上書きする」と考えないでください。

### 個々の候補を発生源で絞る

`BattleFlavorLine.conditions`は個々の文章の抽選条件です。任意のAND配列で、省略・空配列なら常に候補に残ります。グループのconditionsと行のconditionsをともに満たす行だけを抽選します。あるkindの全行が不成立なら、そのkindは後続グループへ進みます。ただしsuppressKindsによる明示的な抑止は維持します。条件なしの平坦な配列も従来どおり全候補から抽選します。候補の一部だけを発生源で除外したい場合、グループ全体を複製する必要はありません。

`Battle.PlayerEpDamageQuote`では、`epDamageFromCard`／`epDamageFromEnemy`／`epDamageFromRelic`／`epDamageFromStatus`／`epDamageFromSystem`（すべて真偽値）で直接の発生源を区別できます。敵のカード反応はEnemy、レリック効果はRelic、状態効果はStatus、感覚共有の派生やタッチはSystemです。起点を記録するdamageOriginや、引き継がれたcardだけでは判定しません。元のflavorValuesは引き継ぎません。

被快感・絶頂の候補行では `acting` に系統を複数指定できます。対応するグループで通常とGaggedを分け、行の条件と `epOutcome`（peak は絶頂、below は非絶頂、省略で両方）を照合します。該当する最上位の系統だけを抽選し、空なら torture → hell → breathless、craving → aroused の順に探します。common は general と、他の系統が空のときに使います。1件を複数の系統に指定しても1票です。極限疲労・飢餓やイキ我慢には先行する専用グループがあります。

- `epRank` は被快感ランク1～7、`epWillPeak` はイキ我慢を考慮した絶頂見込み、`epSpecialRank` は1～3で絶頂するか4で絶頂しない場合のランク（それ以外は0）です。
- `epInsert` と `epIntruded` は、敵の行動開始時から被快感時まで挿入・侵入しているV/Aと実際の刺激部位が一致し、25%の抽選を通った場合だけtrueです。種類が競合する場合は通常へ戻ります。ランク1～3の絶頂直前は抽選しません。ランク4の非絶頂は抽選後に専用候補へ進みます。
- 被快感・絶頂の通常の口上は、本文を抽選した後、`src/models/quoteReaction.ts` と `src/models/reactionRules.ts` が日本語原文・台詞の登録条件・プレイヤーの状態から枠と輪郭を判定します。通常の追加行に枠を手で指定する必要はありません。絶頂の強さには元の被快感ランクと演出短縮前の点滅数を使います。ログ選択と本体の既存の専用表示は維持し、通常の口上の吹き出し表示は戦闘再生ページで確認します。
- 絶頂の口上には起点の被快感の `epDamageFromCard` を引き継ぎます。初回・連続・一括を通じて特定の組だけ除外できます。連続絶頂が新たに付いた回に快楽渇望が実際に消えた場合は、回数にかかわらず `PlayerOrgasmFirstQuote` の `cravingReleased` 専用組を使います。意識を失う回は `PlayerOrgasmFatalQuote` を優先し、渇望中は拷問・地獄の有無で分けます。


イキ我慢中も `amount` と `epDamagePercentOfRange` は保留分を含む補正後の全量で判定します。上限に達していて表示上の増加が0でも、正の快感値を受ければ反応します。極限疲労・飢餓の既存の専用反応が優先されます。

- `FLAVOR_EVENTS.Battle.HeldEpDecay` はターン開始時に我慢値が半減するときの地の文です。`heldAtLeastMax` は半減前の我慢値が補正後の最大EP以上ならtrueです。新たな発動や解放には数えません。
- `epHoldArmed` は受ける直前のイキ我慢待機中、`epHoldTriggered` は今回上限に達して我慢が発動する場合にtrueです。蓄積だけ残っている場合は両方falseです。
- 上限へ上昇する入力では、通常の被快感ランクの行で `holdApproach` を指定したものから先に短い反応を出します。発動前用の `acting` は [quoteActing.ts](../../src/models/quoteActing.ts) の `holdApproachRole` と `holdApproachPool` を参照してください。`only` は発動前専用、`fallback` は同ランク・同じ口の状態で候補不足時に使う中立の行です。前半には成功を断言する台詞を置かず、後半の発動台詞はEPバー上限で出します。入力時点で満タンなら後半のみです。
- イキ我慢の台詞は待機中のグループ内で、行ごとに `epHoldTriggered` を `eq true`（発動専用）または `eq false`（未発動専用）で判定します。両方で使う行ではこの条件を省きます。口の状態にかかわらず使う思考とGagged専用の候補を一緒に抽選する場合は同じグループに置き、専用行だけに `playerState` の `Gagged` 条件を付けます。
- `epHoldCardRoll_カードID` はそのカードから直接付与されたイキ我慢の待機中だけ、被快感ごとに一つ渡す0以上1未満の乱数です。`epHoldCardRoll_countPrimes` を `lt 0.3` で判定すると、上限未到達でも発動時でも30%で「素数を数えて…」専用の候補群を使います。全段階で同じ乱数を参照します。専用候補は我慢共通候補より前に置きます。

次は共通EP反応のlines内に置く1行の例です（納品はflavors全体にします）。

```ts
{
  kind: 'quote',
  conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: true })],
  text: l('"What was that!?"', '「なに今の！？」'),
},
```

## 条件の調べ方

- 型と対象は `src/models/types.ts` の `ConditionDefinition`、`ConditionKind`、`ConditionTarget`、`ConditionOperator` で確認します。
- 実際の参照先や対象省略時の判定は `src/models/conditions.ts` の `evaluateConditions` と `conditionTarget` をたどります。割合条件の単位は百分率です。効果で指定する比率と区別します。

`target` として `enemy`、`allEnemies`、`target` は条件型に存在しません。効果用の `EffectTarget` とは別です。対象不在時のstatus:notHasはtrueになり得ます。未提供のflavorValueはnotEqを含め条件不成立です。存在しない対象や値を「false」と同一視しないでください。

`statuses` / `relicIds` / `enemyTraits` は単数項目より優先します。両方を同時指定せず、重複IDも入れません。

## 状態を正しく選ぶ

付与された状態そのものを問う場合は `src/data/statuses.ts` の `StatusEffect` と `STATUS_DESCRIPTIONS` から所有者とIDを確認します。欲情の段階は exclusiveGroup と groupRank を確認します。

複合状態は `src/data/playerStates.ts` の `PLAYER_STATE_CONDITIONS` を参照します。発情ピストンの使用条件は `src/data/cards.ts` の `CARD_DEFINITIONS.feverPiston.conditions` にあります。興奮状態（Aroused）が成立しても、発情状態（TurnedOn）に限定した描写が合うとは限りません。

GaggedかつBreathlessなら「発声の制約＋短さ」を併せて扱います。Breathless中はArousedが成立しません。欲情Lvそのものを指定する条件とは区別してください。優先度は候補の並び順で表します。

立ち絵タッチのquoteでは `bubble` と `cry` で枠と輪郭を個別指定できます。頭タッチの我慢値判定は src/models/reactions.ts の `portraitTouchValues` を参照します。`touchHeld` は我慢値が正、`touchHeldOrBreathless` は我慢値が正または息も絶え絶えです。待機中だけでは我慢値ありに該当しません。頭・部位タッチのプロローグ判定には `prologueTouch` を使います。部位タッチの専用台詞は2回目までで、3回目からは通常の被快感台詞を使います。

BodyPartStatusの数値比較はスタック合計ではありません。AとVの両方が必要ならparts:['A','V']のhas1個ではなく、parts:['A']とparts:['V']のhasを2条件に分けます。Mが占有されていることと「今の攻撃部位がM」は別です。後者をGaggedで代用できません。

## 発火箇所の調べ方

1. `src/models/types.ts` の `FLAVOR_EVENTS` からイベントを選びます。書式は同ファイルの `BattleFlavorSet` と `BattleFlavorVariant` で確認します。
2. `src/scenes/BattleScene.ts` でそのイベントを検索し、`addFlavorEvent` へ渡す定義と前後の処理を読みます。`addGlobalFlavorEvent` は `src/data/flavorCatalog.ts` の `GLOBAL_FLAVORS` が配置先です。カードホバーだけは `src/models/reactions.ts` の `reactionOptions` と `src/data/reactions.ts` の `REACTION_ROUTES` も確認します。カードホバーの枠・嬌声・連結の指定は `src/models/types.ts` の `BattleFlavorLine` と `ReactionCry` を参照してください。嬌声でも発話と心の声の括弧は維持し、続きの文も日英で用意します。縦書き専用の改行は追加しません。
3. 同じイベントに複数の呼び出し元がある場合は、それぞれの `flavorValues` と `flavorReplacements` を確認します。本文置換に使える文字列でも条件比較には使えません。

## 条件と表示値でできないこと

- `source === 'enemyIntent'`、敵ID、カードID、今の攻撃部位、状態IDという文字列を汎用flavorValue比較へ書く機能はありません。source用ConditionKindもありません。共通EP反応だけはepDamageFromCard/Enemy/Relic/Status/Systemの真偽値を使えます。対象敵のtraitや状態判定だけでは「敵からの攻撃だけ」を保証できません。
- 敵専用の文章はその敵の行動または効果へ配置できますが、Enemy.Intent/Effect.Triggerは処理前です。「敵攻撃による正のダメージが確定した時だけ」を完全に限定する追加条件が必要なら、実行器の値供給が必要です。代用した条件を同等と偽りません。
- 共通のPlayerEpDamageQuoteは上記の挿入・侵入判定を受け取ります。生の部位名は渡りません。部位別の反応が必要なら、部位が決まっている個別効果へ配置するか、追加実装を分けて依頼します。
- エナジーの汎用ConditionKindはありません。AftershocksAfterConsumptionのplayerEnergyなど、明示供給されたイベント値だけで比較します。任意のターン番号、累計タッチ回数、過去の被攻撃者なども勝手なキーを足しません。
- 一部の文脈にはcowgirlEpDamagePartという内部文字列がありますが、文字列比較は不可で、すべてのイベントに引き継がれるわけでもありません。汎用的な部位条件にしません。

不足時は、現行で表せる範囲と追加実装が必要な部分を分けます。不要な質問はせず、意味を変えずに決まる条件は自分で設定します。

## 置換文字列

| トークン | 有効範囲と意味 |
| --- | --- |
| `{player}` | 戦闘・会話のプレイヤー表示名 |
| `{enemy}` | 戦闘の実対象・発火元・敵主体・拘束元・選択敵等から求める敵名。会話では自動供給されない |
| `{source}` | 戦闘の行動・カード・状態等の発生源名。sourceコード文字列と同じではない |
| `{status}` | 戦闘文脈の状態表示名。未提供だと空になる場合あり |
| `{intrusionPart}` | 敵定義や生成カードから求める部位表現。文脈が必要 |
| `{A}` / `{partA}` 等 | 戦闘の部位動的名。A/B/C/V/Mおよび別名AI/VI/N/b/MI/U。大文字小文字厳守 |
| `{defaultA}` 等 | 固定部位名。共通テキスト経路で使用可。会話でも利用可 |
| `{part}` / `{defaultPart}` | イベントがpartを渡した場合の動的名/固定名。UnfeltはdefaultPartを直接供給 |
| `{aftershocksInitialFreeStacks}` | Aftershocksの無料消費設定。共通テキスト経路 |
| `{aftershocksStacksPerEnergy}` | 1エナジー当たりの消費設定。戦闘画面の置換では所持レリックの加算を含む |
| `{relicEpDamageMultiplier}` | 当該レリック説明の専用値。任意の戦闘会話へ自動供給されない |
| `{amount}` / `{target}` / `{card}` 等 | 呼び出し元で明示供給された値だけ |

会話ページは共通の固定部位名・Aftershocks設定値と `{player}` を置換します。戦闘の `{enemy}`、動的部位名等を同じように置換するわけではありません。

動的部位名は部位レベル0〜5に加え、現時点の状態、最近の部位別回数、EP帯、占有等による接頭辞が付きます。単純な固定名が必要なら `{defaultM}` 等を使い、本文で同じ形容を重ねないようにします。別名と成長値の対応は `src/data/bodyParts.ts` の `BODY_PART_STAT_PART` を参照します。表示語の別名と条件の部位IDを混同しません。

`{default{part}}` のような入れ子は使えません。任意キーが自動生成されることはなく、未対応キーは画面へそのまま残る場合があります。英語の部位名は小文字開始で定義し、置換語が文頭と判定された場合だけ先頭小文字が大文字化されます。文中の部位名を固有名詞のように大文字化しません。

## 条件付きフレーバーの完成例

### 共通カタログへの挿入例とランダム候補

入力例: 「ターン開始。口が塞がっていて消耗も激しい時、口が塞がっている時、消耗している時、通常時の順で短い反応を分ける」

貼り付け先: `src/data/flavorCatalog.ts` のGLOBAL_FLAVORS内のBattle.PlayerTurnStart項目を置換する例。

```ts
[FLAVOR_EVENTS.Battle.PlayerTurnStart]: [
  {
    conditions: [
      condition('playerState', 'has', { playerState: 'Gagged' }),
      condition('playerState', 'has', { playerState: 'Breathless' }),
    ],
    lines: [
      { kind: 'quote', text: l('"(Stay calm... one thing at a time.)"', '「（落ち着いて……ひとつずつ……）」') },
      { kind: 'quote', text: l('"(I need... a moment...)"', '「（少し……待って……）」') },
    ],
  },
  {
    conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
    lines: [
      { kind: 'quote', text: l('"Mmph...!"', '「んむっ……！」') },
      { kind: 'quote', text: l('"(I need to get free first.)"', '「（まず、これをどうにかしないと）」') },
    ],
  },
  {
    conditions: [condition('playerState', 'has', { playerState: 'Breathless' })],
    lines: [
      { kind: 'quote', text: l('"Give me... a second..."', '「ちょっと……待って……」') },
      { kind: 'quote', text: l('"I can still... keep going..."', '「あたし……まだ、やれる……」') },
    ],
  },
  {
    lines: [
      { kind: 'quote', text: l('"My turn. Watch this!"', '「あたしの番ね。見てなさい！」') },
      { kind: 'quote', text: l('"Ready? I am."', '「準備はいい？ あたしはできてるけど」') },
    ],
  },
],
```

口の占有をM挿入だけへ限定するなら、Gagged条件を次へ置き換えます。これは条件1行としてconditions配列へ入れます。

```ts
condition('bodyPartStatus', 'has', {
  parts: ['M'],
  bodyPartStatusKinds: ['insert'],
})
```

### 欲情の段階だけを判定する

`src/data/statuses.ts` の `STATUS_DESCRIPTIONS` で exclusiveGroup が arousal の項目を探し、対象の groupRank に一致するIDだけを statuses へ指定します。Aroused への置換は同じ意味になりません。

InHeatとBoundの両方が必要なら、次のように2条件へ分けます。

```ts
conditions: [
  condition('status', 'has', { target: 'player', status: 'InHeat' }),
  condition('status', 'has', { target: 'player', status: 'Bound' }),
],
```

### 快感値上昇時の条件式

PlayerEpDamageQuoteの候補へ条件を加える例。興奮状態とは独立に、例として現在EP75%以上で、反応範囲に対する今回ダメージ割合が50%以上の場合です。本文の例ではなく判定例です。

```ts
conditions: [
  condition('epPercent', 'gte', { target: 'player', value: 75 }),
  condition('flavorValue', 'gte', { valueKey: 'epDamagePercentOfRange', value: 50 }),
],
```

### カードの確定結果で分岐

貼り付け先: 対象カードのdefineCard入力内。既存flavorsとの統合は別途行う新規提案ブロックです。今回player・敵の両方で結果が発生しなかった場合を表す技術例です。状態の喪失や他の効果も含めた成功/失敗全般という意味ではありません。

```ts
flavors: {
  [FLAVOR_EVENTS.Card.Resolved]: [
    {
      conditions: [
        condition('flavorValue', 'eq', { valueKey: 'playerCummed', value: false }),
        condition('flavorValue', 'eq', { valueKey: 'enemyCummed', value: false }),
      ],
      lines: [
        { kind: 'quote', text: l('"Not over yet, then."', '「まだ決着はつかない、ってことね」') },
      ],
    },
  ],
},
```

### 抑止と失神中の地の文

次はイベント配列の先頭へ挿入する1候補です。同じ配列内の後続quoteを抑え、narrationを選びます。Faintedの実装上のquote抑止に加え、候補選択の仕組みを示す例です。

```ts
{
  conditions: [condition('status', 'has', { target: 'player', status: 'Fainted' })],
  suppressKinds: ['quote'],
  lines: [
    { kind: 'narration', text: l('She gives no answer.', '彼女から返事はない。') },
  ],
},
```

## フックと特殊な文章の配置

EffectTimingは処理の契機で、FLAVOR_EVENTSは文章を選ぶキーです。同じものではありません。Card.Resolvedをtimingにして新triggerを作れません。

対応する契機は `src/models/types.ts` の `EFFECT_TIMINGS` で確認します。対象の `src/data/statuses.ts` の `STATUS_DESCRIPTIONS` または `src/data/relics.ts` の `RELIC_DEFINITIONS` を開き、実行順は `src/scenes/BattleScene.ts` の呼び出し箇所で確認します。

所有者へ任意timingが配信されるわけではありません。状態triggerは通常、文章表示後に効果実行、consumeRule:oneなら消費後に最後の解除文を表示します。allWhileEnergyでは各消費・効果実行の後にTrigger文章を呼ぶため、消費前のスタック数を読むと決めつけません。

敵の反応ルールは、条件成立したルールのpriorityが大きい順に1件を実行し、variantsは成立候補からランダム選択です。フレーバーの先頭一致とは別です。trigger.kindはplayerSelfEpDamage、parts/minBaseAmount/cardIds/categoriesで限定し、timingはbeforePlayerSelfEpDamageまたはafterPlayerSelfEpDamageです。minBaseAmountは補正前。ルールとvariantのflavorsはそれぞれ呼びます。

敵固有の死亡文 `deathNarrations` は `{ cause, text, requiredStatuses?, intentIds? }`。causeはhpDamage/hpDrain/selfHpDamageです。requiredStatusesは原因時点のスナップショットで全て必要、intentIdsは原因行動IDのいずれか一致、配列先頭一致。通常の `conditions/lines/kind` 文法ではありません。固有文が選ばれたらnarrationを直接追加して終了し、共通の死亡イベントは呼びません。

Tips、カード説明、レリック説明はフレーバーとは別の機能です。それらまで依頼された場合は03の索引から該当マニュアルを参照し、カード自動説明や数値用トークンを通常の会話本文へ混ぜません。


死亡専用の`deathNarrations`では`{connectionParts}`を使用できます。死亡確定時に保存した当該敵のInsert／Intruded部位を、M/V/A順の既定部位名で列挙します。複数部位を一つだけと描写せず、未接続の汎用死亡文ではこのトークンを使いません。寄生のための自傷死亡は通常の撃破・排出と区別します。

## フレーバーの出力前チェック

- flavors全体、正しいFLAVOR_EVENTS、kind、日英本文がある。
- conditionsはAND、statuses等はOR。対象敵と他の生存敵を取り違えていない。
- kindごとに優先順を確認し、優先したい候補が先行する一般条件や無条件候補で隠れていない。quote専用候補とnarration専用候補の前後関係だけで誤りと判断しない。両kindを含む候補とsuppressKindsの影響も確認する。
- 使う値がそのイベントで供給され、発火前後と表示抑止を考慮している。
- speaker・会話ID・ページ背景など、会話専用の構造を混ぜていない。

<!-- official-example:start -->

## 現行の記載例

[src/data/cards.ts](../../src/data/cards.ts) の `CARD_DEFINITIONS.seduction.flavors` を開き、日英の本文・条件・並び順を確認してください。新規作成時の表記は共通設定とこのガイドに従います。

<!-- official-example:end -->

## コスト付き繰り返しの台詞枠

`repeatSequence`自身の`FLAVOR_EVENTS.Effect.Trigger`は、各巡のHP・状態コストを支払う前に呼ばれます。HP条件はその巡の消費前の現在値で評価され、2巡目以降も再評価されます。カード全体のPlayと同じタイミングではありません。未執筆の枠は空の`lines`に日英テンプレートをコメントで残し、仮文をゲーム中に表示しません。枠の準備だけを依頼された場合は台詞を補完しません。

実際の接続先は各巡で再取得しますが、この枠の`selectedEnemy`は毎巡選び直されません。現在の接続状況全体を見るなら、`bodyPartStatus`のtargetを省略して生存敵全体を判定します。混濁ピストンの対象はinsert接続なので、`bodyPartStatusKinds: ['insert']`を明示します。HP4以下の台詞を発声制限と両立させる場合は、低HP＋Gagged／Breathlessの複合候補を通常候補より先へ置きます。途中の回復もあるため、低HPだけで最後の巡とは断定しません。

Play・各巡・途中イベント・Resolvedは別々に表示されます。候補同士の文言が似ていてよいことと、同じ使用中に意味のない発声を重ねることは別です。毎巡を主な表示箇所とし、開始・終了は補う情報がある場合に絞ります。
