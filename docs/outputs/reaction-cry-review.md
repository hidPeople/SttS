# 戦闘の吹き出し　嬌声の割り当て

**「現在の吹き出し」は本体とツールに反映済み。「参考　被快感と絶頂のログ」は検討用です。** この表で決めるのは輪郭だけです。色や装飾、台詞と心の声の区別、発話制限、抽選の優先順位は維持します。

| 対象 | 維持 | 叫び1 | 叫び2 | 叫び3 | ふにゃ1 | ふにゃ2 | ふにゃ3 | 計 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 共通 | 76 | 25 | 42 | 7 | 49 | 50 | 17 | 266 |
| タッチ | 32 | 19 | 15 | 0 | 11 | 12 | 2 | 91 |
| ログ | 27 | 40 | 31 | 14 | 63 | 53 | 55 | 283 |
| カード固有 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 6 |
| 現在の吹き出し | 108 | 45 | 59 | 7 | 61 | 64 | 19 | 363 |
| 参考　被快感と絶頂のログ | 27 | 40 | 31 | 14 | 63 | 53 | 55 | 283 |

件数は日本語の定義箇所単位。同文の再利用は表内でまとめ、参照行を併記しました。共通は reactions.ts、カード固有は cards.ts の card.hover、タッチとログは flavorCatalog.ts を参照します。タッチの枠は頭以外では回数で切り替わります。ログ行での「維持」は将来表示する際に通常の輪郭を推奨する意味です。

## 迷いやすい判断

- 台詞と心の声は元の括弧で判定します。台詞は勢いがあれば叫び、ため息や疲れた独り言はふにゃに寄せます。心の声は「！」が入っても、通常の思考かふにゃを基本とします。
- 「ちょっと…休ませて…！」はお願いなので緩み。続く心の声はくびれ。「口が塞がってても これなら！」は思考なので緩み、声に出た「けほっ」は鋭角です。
- ふにゃは Lv1 緩み → Lv2 くびれ → Lv3 片寄り。叫びは Lv1 鋭角 → Lv2 ひきつり → Lv3 二重の角。思考でも明示指定のひきつりは残します。同じ文でも場面で指定が異なるため、参照行ごとに判断します。

## 現在の吹き出し

### 叫び Lv1 鋭角（45件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「それしよ！早くぅ♡♡」 | とろけるハート | 快楽渇望 / 快楽渇望 [306](../../src/data/reactions.ts#L306) ／ 誘惑を付与 / 快楽渇望 [784](../../src/data/reactions.ts#L784) |
| 「イきたい♡イきたいイきたい♡♡」 | とろけるハート | 快楽渇望 / 快楽渇望 [307](../../src/data/reactions.ts#L307) ／ 対処 / 快楽渇望 [321](../../src/data/reactions.ts#L321) ／ 脱出中を付与 / 快楽渇望 [375](../../src/data/reactions.ts#L375) ／ 誘惑を付与 / 快楽渇望 [785](../../src/data/reactions.ts#L785) |
| 「早くぅ♡♡ 抜いたらまた入れるのぉ♡♡」 | とろけるハート | 対処 / 快楽渇望 [320](../../src/data/reactions.ts#L320) |
| 「いいよね？♡ やっちゃうよ！」 | とろけるハート | 対処 / 快楽焦燥 [333](../../src/data/reactions.ts#L333) |
| 「別に！大丈夫だけどねっ？♡」 | いちごミルク | 対処 / 興奮状態 [345](../../src/data/reactions.ts#L345) ／ 脱出中を付与 / 興奮状態 [398](../../src/data/reactions.ts#L398) |
| 「集中して！なんとかしないと……」 | 息も絶え絶え | 対処 [354](../../src/data/reactions.ts#L354) ／ 対処・その他 [418](../../src/data/reactions.ts#L418) |
| 「集中して！逃げないと……」 | 息も絶え絶え | 脱出中を付与 [409](../../src/data/reactions.ts#L409) |
| 「なんか武器ないの！？」 | 小悪魔の羽 | 敵にダメージ / 軟体 [458](../../src/data/reactions.ts#L458) |
| 「よ～し！やるぞ！」 | 小悪魔の羽 | 敵にダメージ / 男性型 [478](../../src/data/reactions.ts#L478) ／ 敵にダメージ [487](../../src/data/reactions.ts#L487) |
| 「うぇ～、ばっちぃ！」 | 息も絶え絶え | 敵に快感値 / 軟体 [507](../../src/data/reactions.ts#L507) |
| 「いいよね？♡ ちょっとだけ！」 | とろけるハート | 自身に快感値 / 快楽焦燥 [653](../../src/data/reactions.ts#L653) |
| 「別に！いいけどっ？♡」 | いちごミルク | 自身に快感値 / 興奮状態 [666](../../src/data/reactions.ts#L666) |
| 「我慢……こんなの何ともないっ！」 | 白墨のわた雲 | 我慢を付与 [712](../../src/data/reactions.ts#L712) |
| 「この服変だよ？だめだって！」 | いちごミルク | 防御魔法 [221](../../src/data/cards.ts#L221) |
| 「…！？」 | 回数依存 | 淫紋 [12](../../src/data/flavorCatalog.ts#L12) ／ 淫紋 [20](../../src/data/flavorCatalog.ts#L20) |
| 「何！？」 | 回数依存 | 淫紋 [19](../../src/data/flavorCatalog.ts#L19) |
| 「…っ！♡」 | 回数依存 | 淫紋 [28](../../src/data/flavorCatalog.ts#L28) ／ 淫紋 [36](../../src/data/flavorCatalog.ts#L36) |
| 「奥が…熱いっ」 | 回数依存 | 淫紋 [34](../../src/data/flavorCatalog.ts#L34) |
| 「体が……変っ♡」 | 回数依存 | 淫紋 [52](../../src/data/flavorCatalog.ts#L52) |
| 「…っ！？」 | 回数依存 | 淫紋 [59](../../src/data/flavorCatalog.ts#L59) |
| 「いやっ♡」 | 回数依存 | 淫紋 [60](../../src/data/flavorCatalog.ts#L60) |
| 「んむぅ！」 | 回数依存 | 部位 [134](../../src/data/flavorCatalog.ts#L134) |
| 「んっ…！！」 | 回数依存 | 部位 [179](../../src/data/flavorCatalog.ts#L179) |
| 「(……！？ 絶対触られてるっ！)」 | 回数依存 | 部位 [180](../../src/data/flavorCatalog.ts#L180) |
| 「んぐっ」 | 白墨のわた雲 | 頭 [235](../../src/data/flavorCatalog.ts#L235) |
| 「なんで！？ えっ？」 | 息も絶え絶え | 双方に快感値 / 性玩具 [559](../../src/data/reactions.ts#L559) |
| 「けほっ（苦しっ…早くイかせなきゃ…）」 | 息も絶え絶え | 双方に快感値 / 男性型＋口が塞がっている [629](../../src/data/reactions.ts#L629) |
| 「体がおかしいよ…♡」 | 回数依存 | 淫紋 [76](../../src/data/flavorCatalog.ts#L76) |
| 「ダメなのに……♡」 | 回数依存 | 淫紋 [90](../../src/data/flavorCatalog.ts#L90) |
| 「んぢゅっ♡…じゅる♡」 | 回数依存 | 部位 [188](../../src/data/flavorCatalog.ts#L188) |
| 「んちゅ…っ♡」 | 回数依存 | 部位 [195](../../src/data/flavorCatalog.ts#L195) |
| 「はっ♡ はっ♡」 | 白墨のわた雲 | 頭 [241](../../src/data/flavorCatalog.ts#L241) |
| 「んん♡」 | 白墨のわた雲 | 頭 [248](../../src/data/flavorCatalog.ts#L248) |
| 「ダメ、許してぇ…♡♡」 | 蜜のゲージ | 疲弊時の共通反応 / 息も絶え絶え [278](../../src/data/reactions.ts#L278) ／ 誘惑を付与 / 息も絶え絶え [758](../../src/data/reactions.ts#L758) |
| 「やめてっ……きつい…」 | 最後の鼓動 | 疲弊時の共通反応 / 満身創痍 [290](../../src/data/reactions.ts#L290) |

### 叫び Lv2 ひきつり（59件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「早くイかせてよお！♡♡」 | とろけるハート | 立ち絵ホバー / 快楽渇望 [119](../../src/data/reactions.ts#L119) |
| 「早くイかせてよお！♡♡」 | 蜜のゲージ | 使用不可 / 快楽渇望で不可 [209](../../src/data/reactions.ts#L209) ／ 使用不可 / 快楽渇望で不可 / Gagged [213](../../src/data/reactions.ts#L213) |
| 「これ！何とかしてっ！」 | 蜜のゲージ | 使用不可 / 拘束で不可 [221](../../src/data/reactions.ts#L221) |
| 「もうイった！イったってば♡♡」 | 蜜のゲージ | 疲弊時の共通反応 / 息も絶え絶え [275](../../src/data/reactions.ts#L275) |
| 「もう無理♡！これ以上は無理です！」 | 蜜のゲージ | 疲弊時の共通反応 / 息も絶え絶え [277](../../src/data/reactions.ts#L277) |
| 「集中しなきゃ！イきすぎて逃げられない♡♡」 | 蜜のゲージ | 脱出中を付与 / 息も絶え絶え [364](../../src/data/reactions.ts#L364) |
| 「もう無理♡！逃げないと！」 | 蜜のゲージ | 脱出中を付与 / 息も絶え絶え [365](../../src/data/reactions.ts#L365) |
| 「いやだ♡♡ まだ イかせてもらうのぉ！」 | とろけるハート | 脱出中を付与 / 快楽渇望 [374](../../src/data/reactions.ts#L374) |
| 「殴るの！？マジ！？」 | 小悪魔の羽 | 敵にダメージ / 性玩具 [438](../../src/data/reactions.ts#L438) |
| 「きもいっ！早くやっつけちゃお！」 | 小悪魔の羽 | 敵にダメージ / 軟体 [457](../../src/data/reactions.ts#L457) |
| 「責めるの！？これを！？」 | 息も絶え絶え | 敵に快感値 / 性玩具 [498](../../src/data/reactions.ts#L498) |
| 「きもいよ！触りたくないぃ！」 | 息も絶え絶え | 敵に快感値 / 軟体 [506](../../src/data/reactions.ts#L506) |
| 「今はダメ♡♡ 絶対ヤバイって！」 | とろけるハート | 双方に快感値 / 性玩具＋自身が絶頂予定 [549](../../src/data/reactions.ts#L549) |
| （ダメダメダメ！ 抵抗しなくちゃっ！♡） | とろけるハート | 双方に快感値 / 性玩具＋自身が絶頂予定 [552](../../src/data/reactions.ts#L552) |
| 「くっ！♡ やらせたいんでしょっ！？」 | いちごミルク | 双方に快感値 / 軟体＋興奮状態 [567](../../src/data/reactions.ts#L567) |
| 「これに密着するとかダメだって！」 | 息も絶え絶え | 双方に快感値 / 軟体 [590](../../src/data/reactions.ts#L590) |
| 「あり得ない！嫌だぁ！」 | 息も絶え絶え | 双方に快感値 / 軟体 [591](../../src/data/reactions.ts#L591) ／ 誘惑を付与 / 軟体 [820](../../src/data/reactions.ts#L820) |
| 「これがいいっ！！♡ やらせてっ♡♡」 | いちごミルク | 双方に快感値 / 男性型＋興奮状態 [602](../../src/data/reactions.ts#L602) |
| 「いまここで！？嫌だっ！」 | 白墨のわた雲 | 自身に快感値 [676](../../src/data/reactions.ts#L676) |
| 「流石にこんなところで 出来ないよ！」 | 白墨のわた雲 | 自身に快感値 [677](../../src/data/reactions.ts#L677) |
| 「むぐぅ！(苦しくて それどころじゃないっ！)」 | 白墨のわた雲 | 自身に快感値 / Gagged [681](../../src/data/reactions.ts#L681) |
| 「まだイっちゃ ダメなのっ！？」 | 蜜のゲージ | 我慢を付与 / 我慢値あり [691](../../src/data/reactions.ts#L691) |
| 「我慢嫌だ！！イきたいのに……」 | とろけるハート | 我慢を付与 / 興奮状態 [701](../../src/data/reactions.ts#L701) |
| 「もうイった！イかされたってば♡♡」 | 蜜のゲージ | 誘惑を付与 / 息も絶え絶え [755](../../src/data/reactions.ts#L755) |
| 「もう無理♡！これ以上は無理じゃん！」 | 蜜のゲージ | 誘惑を付与 / 息も絶え絶え [757](../../src/data/reactions.ts#L757) |
| （もう無理♡！これ以上 煽るなんて……！） | 蜜のゲージ | 誘惑を付与 / 息も絶え絶え / Gagged [762](../../src/data/reactions.ts#L762) |
| 「くっ！♡ やらせ たいんでしょっ！？」 | いちごミルク | 誘惑を付与 / 軟体＋興奮状態 [805](../../src/data/reactions.ts#L805) |
| 「これに好き勝手　させるとかダメだって！」 | 息も絶え絶え | 誘惑を付与 / 軟体 [819](../../src/data/reactions.ts#L819) |
| 「んぶっ！？」 | 回数依存 | 淫紋 [11](../../src/data/flavorCatalog.ts#L11) |
| 「(んぁあっ♡……なんで急にっ！？)」 | 回数依存 | 淫紋 [43](../../src/data/flavorCatalog.ts#L43) |
| 「んぁあっ♡……なんで急にっ！？」 | 回数依存 | 淫紋 [51](../../src/data/flavorCatalog.ts#L51) |
| 「(我慢できないっ！！♡)」 | 回数依存 | 淫紋 [84](../../src/data/flavorCatalog.ts#L84) |
| 「我慢できないっ！！♡」 | 回数依存 | 淫紋 [92](../../src/data/flavorCatalog.ts#L92) |
| 「（～～っ♡♡♡♡）」 | 回数依存 | 淫紋 [99](../../src/data/flavorCatalog.ts#L99) |
| 「～～っ♡♡♡♡」 | 回数依存 | 淫紋 [107](../../src/data/flavorCatalog.ts#L107) |
| 「んぶっ…んむぅう！！」 | 回数依存 | 部位 [164](../../src/data/flavorCatalog.ts#L164) |
| 「んぐっ……！（なにしてるのっ！？）」 | 回数依存 | 部位 [165](../../src/data/flavorCatalog.ts#L165) |
| 「いやっ……身体っ…おかしくなってる！」 | 回数依存 | 部位 [172](../../src/data/flavorCatalog.ts#L172) |
| 「いやっ……身体が勝手に！」 | 回数依存 | 部位 [181](../../src/data/flavorCatalog.ts#L181) |
| 「もうだめ♡我慢無理♡♡」 | 回数依存 | 淫紋 [106](../../src/data/flavorCatalog.ts#L106) |
| 「もう動けない……限界っ♡」 | 蜜のゲージ | 使用不可 / エナジー不足＋余韻で消費 [173](../../src/data/reactions.ts#L173) |
| 「お願い♡ イった ばっかりは辛いの♡♡」 | 蜜のゲージ | 疲弊時の共通反応 / 息も絶え絶え [276](../../src/data/reactions.ts#L276) |
| 「こんなの……♡ すぐイっちゃうっ……♡♡」 | とろけるハート | 双方に快感値 / 性玩具＋自身が絶頂予定 [550](../../src/data/reactions.ts#L550) |
| 「こんな変なので イきたくないよぉ…♡」 | とろけるハート | 双方に快感値 / 軟体＋自身が絶頂予定 [580](../../src/data/reactions.ts#L580) |
| 「ダメ…これに身体 好きにされたらもう…♡」 | とろけるハート | 双方に快感値 / 軟体＋自身が絶頂予定 [581](../../src/data/reactions.ts#L581) |
| 「これ以上我慢なんてっ♡♡」 | 蜜のゲージ | 我慢を付与 / 我慢値あり [690](../../src/data/reactions.ts#L690) |
| 「お願い♡イかされたばっかで辛いの♡♡」 | 蜜のゲージ | 誘惑を付与 / 息も絶え絶え [756](../../src/data/reactions.ts#L756) |
| 「もっと……♡♡ もっともっと……♡♡♡」 | 蜜のゲージ | 混濁ピストン [3091](../../src/data/cards.ts#L3091) |
| 「身体……動かない、のに……」 | 回数依存 | 部位 [158](../../src/data/flavorCatalog.ts#L158) |
| 「はぁ…はぁ…はぁっ！！」 | 回数依存 | 部位 [171](../../src/data/flavorCatalog.ts#L171) |
| 「もうっ…嫌なのに……」 | 回数依存 | 部位 [173](../../src/data/flavorCatalog.ts#L173) |
| 「まだやれるもん…♡♡ イかせないとっ♡」 | 蜜のゲージ | 混濁ピストン [3092](../../src/data/cards.ts#L3092) |
| 「むぐぅ…(できないよぉ)」 | 最後の鼓動 | 疲弊時の共通反応 / 満身創痍 / Gagged [295](../../src/data/reactions.ts#L295) ／ 誘惑を付与 / 満身創痍 / Gagged [775](../../src/data/reactions.ts#L775) |
| 「うぐぅ…」 | 息も絶え絶え | 立ち絵ホバー / 口が塞がっている [153](../../src/data/reactions.ts#L153) |
| 「淫紋…やばいよぉ♡」 | とろけるハート | 立ち絵ホバー / 興奮状態 [130](../../src/data/reactions.ts#L130) |
| 「ねぇ♡♡…イきたい♡」 | とろけるハート | 立ち絵ホバー / 快楽渇望 [118](../../src/data/reactions.ts#L118) |

### 叫び Lv3 二重の角（7件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「無理！！もうだめ、壊゛れるっ♡♡！！」 | 最後の鼓動 | 疲弊時の共通反応 / 連続アクメ拷問 [262](../../src/data/reactions.ts#L262) |
| 「無理！！誘惑だめ、壊゛れるっ♡♡！！」 | 最後の鼓動 | 誘惑を付与 / 連続アクメ拷問 [742](../../src/data/reactions.ts#L742) |
| 「もう無理♡！これ以上 イがざれるの無理っ♡♡！！」 | 最後の鼓動 | 誘惑を付与 / 連続アクメ拷問 [743](../../src/data/reactions.ts#L743) |
| 「もう無理♡！これ以上イぐの無理っ♡♡！！」 | 最後の鼓動 | 疲弊時の共通反応 / 連続アクメ拷問 [263](../../src/data/reactions.ts#L263) |
| 「無理ぃ……♡ イかせてください……♡♡」 | 蜜のゲージ | 我慢を付与 / 我慢値あり [692](../../src/data/reactions.ts#L692) |
| 「もう許しでぇ♡ イがざれるの辛いぃ♡♡」 | 最後の鼓動 | 誘惑を付与 / 連続アクメ拷問 [744](../../src/data/reactions.ts#L744) |
| 「もう許しでぇ♡ イぐの辛いぃ♡♡」 | 最後の鼓動 | 疲弊時の共通反応 / 連続アクメ拷問 [264](../../src/data/reactions.ts#L264) |

### ふにゃ Lv1 緩み（61件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| （届かないっ！） | 息も絶え絶え | 使用不可 / 部位・拘束条件が不一致 [240](../../src/data/reactions.ts#L240) |
| （あたしそんなこと しないよ！） | 息も絶え絶え | 使用不可 / 興奮条件が不一致 [247](../../src/data/reactions.ts#L247) |
| （こいつに効くの！？） | 小悪魔の羽 | 敵にダメージ / 軟体 [460](../../src/data/reactions.ts#L460) |
| （集中っ♡ 早くイかせないとっ♡） | 小悪魔の羽 | 双方に快感値 / 自身が絶頂予定 [616](../../src/data/reactions.ts#L616) |
| （口が塞がってても これなら！） | 小悪魔の羽 | 双方に快感値 / 男性型＋口が塞がっている [623](../../src/data/reactions.ts#L623) |
| 「……んっ♡」 | とろけるハート | 立ち絵ホバー / 興奮状態 [129](../../src/data/reactions.ts#L129) |
| （ダメ…変な気分……♡♡） | とろけるハート | 立ち絵ホバー / 興奮状態 [131](../../src/data/reactions.ts#L131) |
| （はぁ…、はぁ…。） | 立ちくらみ | 立ち絵ホバー / 息も絶え絶え [139](../../src/data/reactions.ts#L139) ／ 生理 [733](../../src/data/reactions.ts#L733) |
| （はぁ…♡ はぁ…♡） | 蜜のゲージ | 立ち絵ホバー / 息も絶え絶え [146](../../src/data/reactions.ts#L146) |
| （んんっ……） | 息も絶え絶え | 立ち絵ホバー / 口が塞がっている [154](../../src/data/reactions.ts#L154) |
| （ちょっと疲れちゃった…） | 立ちくらみ | 使用不可 / エナジー不足 [201](../../src/data/reactions.ts#L201) |
| （ちょっと無理そうかも？） | 息も絶え絶え | 使用不可 / 部位・拘束条件が不一致 [239](../../src/data/reactions.ts#L239) |
| 「やらなきゃ…ダメ？」 | いちごミルク | 対処 / 興奮状態 [344](../../src/data/reactions.ts#L344) |
| （耐えるのよ…まずはこれを……） | 息も絶え絶え | 対処 [355](../../src/data/reactions.ts#L355) ／ 対処・その他 [419](../../src/data/reactions.ts#L419) |
| 「やらなきゃ…ダメ？♡」 | いちごミルク | 脱出中を付与 / 興奮状態 [397](../../src/data/reactions.ts#L397) |
| 「ちょっとだけ イってからにしようよ～♡」 | いちごミルク | 脱出中を付与 / 興奮状態 [399](../../src/data/reactions.ts#L399) |
| （もうちょっと待ってよぉ♡♡） | いちごミルク | 脱出中を付与 / 興奮状態 / Gagged [403](../../src/data/reactions.ts#L403) |
| （耐えるのよ…ここから逃げなきゃ……） | 息も絶え絶え | 脱出中を付与 [410](../../src/data/reactions.ts#L410) |
| 「ちょっと使ってから じゃだめ？♡」 | いちごミルク | 敵にダメージ / 性玩具＋興奮状態 [428](../../src/data/reactions.ts#L428) |
| 「え～壊しちゃうの～？♡」 | いちごミルク | 敵にダメージ / 性玩具＋興奮状態 [429](../../src/data/reactions.ts#L429) |
| 「あんまり触りたく ないけどぉ」 | 小悪魔の羽 | 敵にダメージ / 軟体 [459](../../src/data/reactions.ts#L459) |
| （こんなこと…わからせ られちゃう……♡♡） | いちごミルク | 敵にダメージ / 男性型＋興奮状態 [470](../../src/data/reactions.ts#L470) |
| 「あんまり触りたく ないけどぉ」 | 息も絶え絶え | 敵に快感値 / 軟体 [508](../../src/data/reactions.ts#L508) |
| 「今から……これに……っ♡♡」 | いちごミルク | 双方に快感値 / 性玩具＋興奮状態 [536](../../src/data/reactions.ts#L536) |
| （これ…気持ちよさそう……♡♡） | いちごミルク | 双方に快感値 / 性玩具＋興奮状態 [538](../../src/data/reactions.ts#L538) ／ 双方に快感値 / 性玩具＋興奮状態 / Gagged [541](../../src/data/reactions.ts#L541) |
| 「気持ち悪いけど……命令だから……♡」 | いちごミルク | 双方に快感値 / 軟体＋興奮状態 [568](../../src/data/reactions.ts#L568) |
| （これ…ちょっと よさそうかも……♡♡） | いちごミルク | 双方に快感値 / 軟体＋興奮状態 [569](../../src/data/reactions.ts#L569) |
| （これ…気持ちよくしてくれるのかな……♡♡） | いちごミルク | 双方に快感値 / 軟体＋興奮状態 / Gagged [572](../../src/data/reactions.ts#L572) ／ 誘惑を付与 / 軟体＋興奮状態 / Gagged [811](../../src/data/reactions.ts#L811) |
| 「早くやろうよ～♡♡」 | いちごミルク | 双方に快感値 / 男性型＋興奮状態 [601](../../src/data/reactions.ts#L601) ／ 誘惑を付与 / 男性型＋興奮状態 [831](../../src/data/reactions.ts#L831) |
| （欲しくなっちゃった…♡♡） | いちごミルク | 双方に快感値 / 男性型＋興奮状態 / Gagged [605](../../src/data/reactions.ts#L605) ／ 誘惑を付与 / 男性型＋興奮状態 / Gagged [835](../../src/data/reactions.ts#L835) |
| 「ちょっと待って、あたしも イきそうなんだけど…」 | 小悪魔の羽 | 双方に快感値 / 自身が絶頂予定 [613](../../src/data/reactions.ts#L613) |
| （先にイかない様に 我慢しなきゃ…） | 小悪魔の羽 | 双方に快感値 / 自身が絶頂予定 [614](../../src/data/reactions.ts#L614) |
| （あたしも気持ち良く なっちゃいそう…） | 小悪魔の羽 | 双方に快感値 / 自身が絶頂予定 [615](../../src/data/reactions.ts#L615) |
| 「お願い…♡」 | とろけるハート | 自身に快感値 / 快楽焦燥 [652](../../src/data/reactions.ts#L652) |
| （お願い…♡ ） | とろけるハート | 自身に快感値 / 快楽焦燥 / Gagged [657](../../src/data/reactions.ts#L657) |
| 「今ここで？やらなきゃ…ダメ？」 | いちごミルク | 自身に快感値 / 興奮状態 [665](../../src/data/reactions.ts#L665) |
| 「何とか気を そらさなきゃ…」 | 白墨のわた雲 | 我慢を付与 [711](../../src/data/reactions.ts#L711) |
| （我慢……我慢よ……） | 白墨のわた雲 | 我慢を付与 [713](../../src/data/reactions.ts#L713) |
| 「気持ち悪いけど……しかたなく……♡」 | いちごミルク | 誘惑を付与 / 軟体＋興奮状態 [806](../../src/data/reactions.ts#L806) |
| （やばいよ……滅茶苦茶に　されちゃうんだ……♡♡） | いちごミルク | 誘惑を付与 / 軟体＋興奮状態 [808](../../src/data/reactions.ts#L808) |
| 「気持ちよくしてもらえる……♡」 | いちごミルク | 誘惑を付与 / 男性型＋興奮状態 [830](../../src/data/reactions.ts#L830) |
| （別に眠くないんだけど…） | 息も絶え絶え | 寝落ち [2207](../../src/data/cards.ts#L2207) |
| 「(奥が…熱いっ)」 | 回数依存 | 淫紋 [26](../../src/data/flavorCatalog.ts#L26) |
| 「んっ♡」 | 回数依存 | 淫紋 [27](../../src/data/flavorCatalog.ts#L27) ／ 淫紋 [35](../../src/data/flavorCatalog.ts#L35) |
| 「(体が……変っ♡)」 | 回数依存 | 淫紋 [44](../../src/data/flavorCatalog.ts#L44) |
| 「(体がおかしいよ…♡)」 | 回数依存 | 淫紋 [68](../../src/data/flavorCatalog.ts#L68) |
| 「（もうだめ♡我慢無理♡♡）」 | 回数依存 | 淫紋 [98](../../src/data/flavorCatalog.ts#L98) |
| 「あれ……なんか変…」 | 回数依存 | 部位 [142](../../src/data/flavorCatalog.ts#L142) |
| 「（……っ）」 | 回数依存 | 部位 [148](../../src/data/flavorCatalog.ts#L148) |
| 「……っ」 | 回数依存 | 部位 [156](../../src/data/flavorCatalog.ts#L156) |
| 「きもちいいかも……」 | 回数依存 | 部位 [182](../../src/data/flavorCatalog.ts#L182) |
| 「はぁ…はぁ…はぁっ」 | 白墨のわた雲 | 頭 [242](../../src/data/flavorCatalog.ts#L242) |
| 「ちょっと…休ませて…！」 | 立ちくらみ | 使用不可 / エナジー不足＋このターンに絶頂 [192](../../src/data/reactions.ts#L192) |
| 「もっと感じたいのにぃ♡」 | とろけるハート | 対処 / 快楽焦燥 [332](../../src/data/reactions.ts#L332) |

### ふにゃ Lv2 くびれ（64件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| （絶対意味ないって！） | 息も絶え絶え | 敵に快感値 / 軟体 [509](../../src/data/reactions.ts#L509) |
| （この服変なのに！だめぇ！） | いちごミルク | 防御魔法 [222](../../src/data/cards.ts#L222) |
| （動けないっ！息ももう……） | 蜜のゲージ | 使用不可 / 拘束で不可 / Gagged [225](../../src/data/reactions.ts#L225) |
| （イきたい♡イきたいイきたい♡♡） | とろけるハート | 立ち絵ホバー / 快楽渇望 [120](../../src/data/reactions.ts#L120) ／ 快楽渇望 / 快楽渇望 / Gagged [311](../../src/data/reactions.ts#L311) ／ 対処 / 快楽渇望 / Gagged [325](../../src/data/reactions.ts#L325) ／ 脱出中を付与 / 快楽渇望 / Gagged [379](../../src/data/reactions.ts#L379) ／ 誘惑を付与 / 快楽渇望 / Gagged [789](../../src/data/reactions.ts#L789) |
| （めちゃくちゃにして♡♡） | とろけるハート | 立ち絵ホバー / 快楽渇望 [121](../../src/data/reactions.ts#L121) |
| （こんなにした 責任取ってよぉ♡♡） | とろけるハート | 立ち絵ホバー / 興奮状態 [132](../../src/data/reactions.ts#L132) |
| （苦しいっ…もう動けない……） | 蜜のゲージ | 使用不可 / エナジー不足＋余韻で消費 / Gagged [177](../../src/data/reactions.ts#L177) |
| （息が苦しくて…ちょっと待って…） | 立ちくらみ | 使用不可 / エナジー不足＋口が塞がっている [185](../../src/data/reactions.ts#L185) |
| （イったばっかりで無理ぃ…） | 立ちくらみ | 使用不可 / エナジー不足＋このターンに絶頂 [193](../../src/data/reactions.ts#L193) |
| （イきたい♡イきたいイきたい♡♡） | 蜜のゲージ | 使用不可 / 快楽渇望で不可 [208](../../src/data/reactions.ts#L208) ／ 使用不可 / 快楽渇望で不可 / Gagged [212](../../src/data/reactions.ts#L212) |
| 「助けて……動けないよ……」 | 蜜のゲージ | 使用不可 / 拘束で不可 [220](../../src/data/reactions.ts#L220) |
| （助けて……動けないよ……） | 蜜のゲージ | 使用不可 / 拘束で不可 / Gagged [224](../../src/data/reactions.ts#L224) |
| （もうイきたく ないよぉ……♡） | 蜜のゲージ | 疲弊時の共通反応 / 息も絶え絶え [279](../../src/data/reactions.ts#L279) ／ 疲弊時の共通反応 / 息も絶え絶え / Gagged [283](../../src/data/reactions.ts#L283) |
| （こんな状態でそんなの……） | 最後の鼓動 | 疲弊時の共通反応 / 満身創痍 [291](../../src/data/reactions.ts#L291) ／ 疲弊時の共通反応 / 満身創痍 / Gagged [296](../../src/data/reactions.ts#L296) ／ 誘惑を付与 / 満身創痍 / Gagged [776](../../src/data/reactions.ts#L776) |
| （ちょっと…あたし今辛くて…） | 最後の鼓動 | 疲弊時の共通反応 / 満身創痍 [292](../../src/data/reactions.ts#L292) |
| （早くぅ…♡ 早くやらせて……♡♡） | とろけるハート | 快楽渇望 / 快楽渇望 / Gagged [310](../../src/data/reactions.ts#L310) ／ 対処 / 快楽渇望 / Gagged [324](../../src/data/reactions.ts#L324) ／ 誘惑を付与 / 快楽渇望 / Gagged [788](../../src/data/reactions.ts#L788) |
| （苦しい……何とかしなくちゃ…） | いちごミルク | 対処 / 興奮状態 / Gagged [348](../../src/data/reactions.ts#L348) |
| （やだぁ…♡ もっと 気持ちよくなるのぉ♡♡） | とろけるハート | 脱出中を付与 / 快楽渇望 / Gagged [378](../../src/data/reactions.ts#L378) |
| 「もっと感じたい♡ このままもっと…」 | とろけるハート | 脱出中を付与 / 快楽焦燥 [386](../../src/data/reactions.ts#L386) |
| （今逃げたら…………　気持ちいの終わっちゃう…） | とろけるハート | 脱出中を付与 / 快楽焦燥 / Gagged [390](../../src/data/reactions.ts#L390) |
| （苦しいけど……♡ このままでもいいかも……） | いちごミルク | 脱出中を付与 / 興奮状態 / Gagged [402](../../src/data/reactions.ts#L402) |
| （苦しいのに……気持ちよくなりたい…♡） | いちごミルク | 双方に快感値 / 性玩具＋興奮状態 / Gagged [542](../../src/data/reactions.ts#L542) ／ 双方に快感値 / 軟体＋興奮状態 / Gagged [573](../../src/data/reactions.ts#L573) ／ 双方に快感値 / 男性型＋興奮状態 / Gagged [606](../../src/data/reactions.ts#L606) ／ 自身に快感値 / 興奮状態 / Gagged [670](../../src/data/reactions.ts#L670) ／ 誘惑を付与 / 軟体＋興奮状態 / Gagged [812](../../src/data/reactions.ts#L812) ／ 誘惑を付与 / 男性型＋興奮状態 / Gagged [836](../../src/data/reactions.ts#L836) |
| （淫神さまぁ、なんでぇ？？♡） | とろけるハート | 双方に快感値 / 軟体＋自身が絶頂予定 [582](../../src/data/reactions.ts#L582) |
| （そんなことしたら イかされちゃうよぉ） | とろけるハート | 双方に快感値 / 軟体＋自身が絶頂予定 [583](../../src/data/reactions.ts#L583) |
| 「気持ち悪いぃ……ぅええ」 | 息も絶え絶え | 双方に快感値 / 軟体 [592](../../src/data/reactions.ts#L592) ／ 誘惑を付与 / 軟体 [821](../../src/data/reactions.ts#L821) |
| （怖いよ…淫神さまやめてぇ…） | 息も絶え絶え | 双方に快感値 / 軟体 [594](../../src/data/reactions.ts#L594) |
| （酸欠で…頭がパチパチ…） | とろけるハート | 自身に快感値 / 快楽焦燥 / Gagged [656](../../src/data/reactions.ts#L656) |
| （呼吸を…何とか 整えないとヤバい…） | 蜜のゲージ | 我慢を付与 / 我慢値あり [693](../../src/data/reactions.ts#L693) |
| 「頑張るけど……♡ 無理かも……」 | とろけるハート | 我慢を付与 / 興奮状態 [703](../../src/data/reactions.ts#L703) |
| （もうイかされたくないよぉ……♡） | 蜜のゲージ | 誘惑を付与 / 息も絶え絶え [759](../../src/data/reactions.ts#L759) ／ 誘惑を付与 / 息も絶え絶え / Gagged [763](../../src/data/reactions.ts#L763) |
| 「やめてっ……怖い…」 | 最後の鼓動 | 誘惑を付与 / 満身創痍 [770](../../src/data/reactions.ts#L770) |
| （こんな状態で煽ったら……） | 最後の鼓動 | 誘惑を付与 / 満身創痍 [771](../../src/data/reactions.ts#L771) |
| （ちょっと…あたし今襲われたら…） | 最後の鼓動 | 誘惑を付与 / 満身創痍 [772](../../src/data/reactions.ts#L772) |
| （嫌だよ…淫神さまやめてぇ…） | 息も絶え絶え | 誘惑を付与 / 軟体 [823](../../src/data/reactions.ts#L823) |
| （頭がぼうっとして……） | 蜜のゲージ | 混濁ピストン [3093](../../src/data/cards.ts#L3093) |
| 「(ダメ……制御できないっ♡)」 | 回数依存 | 淫紋 [42](../../src/data/flavorCatalog.ts#L42) |
| 「ダメ……制御できないっ♡」 | 回数依存 | 淫紋 [50](../../src/data/flavorCatalog.ts#L50) |
| 「(ダメ…かも…)」 | 回数依存 | 淫紋 [67](../../src/data/flavorCatalog.ts#L67) |
| 「ダメ…かも…」 | 回数依存 | 淫紋 [75](../../src/data/flavorCatalog.ts#L75) |
| 「(ダメなのに……♡)」 | 回数依存 | 淫紋 [82](../../src/data/flavorCatalog.ts#L82) |
| 「(あぁ……お願い……♡)」 | 回数依存 | 淫紋 [83](../../src/data/flavorCatalog.ts#L83) |
| 「あぁ……お願い……♡」 | 回数依存 | 淫紋 [91](../../src/data/flavorCatalog.ts#L91) |
| 「（…はあっ♡♡ ……っはあっ♡♡）」 | 回数依存 | 淫紋 [100](../../src/data/flavorCatalog.ts#L100) |
| 「…はあっ♡♡ ……っはあっ♡♡」 | 回数依存 | 淫紋 [108](../../src/data/flavorCatalog.ts#L108) |
| 「（身体……動かない、のに……）」 | 回数依存 | 部位 [150](../../src/data/flavorCatalog.ts#L150) |
| 「(喉の奥が…痺れて……♡)」 | 回数依存 | 部位 [189](../../src/data/flavorCatalog.ts#L189) |
| 「(舌が…痺れて……♡)」 | 回数依存 | 部位 [196](../../src/data/flavorCatalog.ts#L196) |

### ふにゃ Lv3 片寄り（19件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| （逃げなきゃ♡！これ以上は……！） | 蜜のゲージ | 脱出中を付与 / 息も絶え絶え [366](../../src/data/reactions.ts#L366) |
| （逃げないと…もうイきたくない！♡） | 蜜のゲージ | 脱出中を付与 / 息も絶え絶え [367](../../src/data/reactions.ts#L367) |
| （こんなところで出来ないよ！） | 白墨のわた雲 | 自身に快感値 / Gagged [680](../../src/data/reactions.ts#L680) |
| （ダメダメダメ！ 抵抗しなくちゃっ！♡） | 息も絶え絶え | 双方に快感値 / 軟体 [593](../../src/data/reactions.ts#L593) ／ 誘惑を付与 / 軟体 [822](../../src/data/reactions.ts#L822) |
| （もう無理♡！これ以上イけない♡♡！！） | 最後の鼓動 | 疲弊時の共通反応 / 連続アクメ拷問 / Gagged [267](../../src/data/reactions.ts#L267) |
| 「淫神さまっ♡！私をいじめたいんだ……」 | とろけるハート | 双方に快感値 / 性玩具＋自身が絶頂予定 [551](../../src/data/reactions.ts#L551) |
| （もう無理♡！これ以上 イかされたくない♡♡！！） | 最後の鼓動 | 誘惑を付与 / 連続アクメ拷問 / Gagged [747](../../src/data/reactions.ts#L747) |
| （無理！口が塞がってて……） | 立ちくらみ | 使用不可 / 口が使えない [232](../../src/data/reactions.ts#L232) |
| （もう無理♡！これ以上は……！） | 蜜のゲージ | 疲弊時の共通反応 / 息も絶え絶え / Gagged [282](../../src/data/reactions.ts#L282) |
| 「イきすぎて息が……無理ぃ」 | 蜜のゲージ | 使用不可 / エナジー不足＋余韻で消費 [174](../../src/data/reactions.ts#L174) |
| （もう許してぇ♡ 息が、苦しいっ♡♡） | 最後の鼓動 | 疲弊時の共通反応 / 連続アクメ拷問 / Gagged [268](../../src/data/reactions.ts#L268) ／ 誘惑を付与 / 連続アクメ拷問 / Gagged [748](../../src/data/reactions.ts#L748) |
| （息が…今は……無理ぃ） | 最後の鼓動 | 疲弊時の共通反応 / 満身創痍 / Gagged [297](../../src/data/reactions.ts#L297) ／ 誘惑を付与 / 満身創痍 / Gagged [777](../../src/data/reactions.ts#L777) |
| （無理……♡ 我慢無理……♡♡） | 蜜のゲージ | 我慢を付与 / 我慢値あり [694](../../src/data/reactions.ts#L694) |
| （無理……♡ 我慢無理……♡♡） | とろけるハート | 我慢を付与 / 興奮状態 [704](../../src/data/reactions.ts#L704) |
| 「（……やめ……て……）」 | 回数依存 | 部位 [149](../../src/data/flavorCatalog.ts#L149) |
| 「……やめ……て……」 | 回数依存 | 部位 [157](../../src/data/flavorCatalog.ts#L157) |

### 現状維持（108件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「淫神さまぁ♡」 | とろけるハート | 立ち絵ホバー / 興奮状態 [128](../../src/data/reactions.ts#L128) |
| 「淫神さまぁ♡♡」 | とろけるハート | 立ち絵ホバー / 快楽渇望 [117](../../src/data/reactions.ts#L117) |
| （もうっ動けないっ） | 立ちくらみ | 使用不可 / エナジー不足＋口が塞がっている [184](../../src/data/reactions.ts#L184) |
| 「もう動けないよっ！」 | 立ちくらみ | 使用不可 / エナジー不足 [200](../../src/data/reactions.ts#L200) |
| （魔物ランクの違い 見せてやるんだから！） | 小悪魔の羽 | 敵にダメージ / 軟体 [461](../../src/data/reactions.ts#L461) |
| （力じゃ勝てないけど……やるしかない！） | 小悪魔の羽 | 敵にダメージ / 男性型 [479](../../src/data/reactions.ts#L479) |
| （やってやるっ！） | 小悪魔の羽 | 敵にダメージ / 男性型 [481](../../src/data/reactions.ts#L481) ／ 敵にダメージ [488](../../src/data/reactions.ts#L488) |
| （あたしだって夢中に させられるんだ！） | 小悪魔の羽 | 誘惑を付与 / 男性型 [845](../../src/data/reactions.ts#L845) |
| （これを素手で？正気か！？） | 小悪魔の羽 | 敵にダメージ / 性玩具 [440](../../src/data/reactions.ts#L440) |
| （あたし、今なら何でもできそう！） | 白墨のわた雲 | 放置 [91](../../src/data/reactions.ts#L91) |
| （力が湧いてくる……ここを出たらみんなに　自慢しなきゃっ！） | 白墨のわた雲 | 放置 [92](../../src/data/reactions.ts#L92) |
| 「あたしの得意分野っ！」 | 小悪魔の羽 | 敵に快感値 / 男性型 [518](../../src/data/reactions.ts#L518) |
| （すぐイかせちゃう んだから！） | 小悪魔の羽 | 敵に快感値 / 男性型 [520](../../src/data/reactions.ts#L520) |
| 「見てて！あたし頑張る♡」 | 小悪魔の羽 | 双方に快感値 / 男性型 [635](../../src/data/reactions.ts#L635) |
| 「あたしの技術を見せる時だ！」 | 小悪魔の羽 | 双方に快感値 / 男性型 [636](../../src/data/reactions.ts#L636) |
| 「天才じゃん！」 | 白墨のわた雲 | 補助 [723](../../src/data/reactions.ts#L723) |
| 「やらせてっ♡♡」 | いちごミルク | 誘惑を付与 / 男性型＋興奮状態 [832](../../src/data/reactions.ts#L832) |
| 「見てて！あたしの魅力で イチコロなんだから♡」 | 小悪魔の羽 | 誘惑を付与 / 男性型 [843](../../src/data/reactions.ts#L843) |
| 「撫でられてるの……？♡」 | 白墨のわた雲 | 頭 [249](../../src/data/flavorCatalog.ts#L249) |
| 「も～…」 | 白墨のわた雲 | 頭 [258](../../src/data/flavorCatalog.ts#L258) |
| （…………。） | 立ちくらみ | 失神 [56](../../src/data/reactions.ts#L56) |
| （……。） | 息も絶え絶え | 代替 [57](../../src/data/reactions.ts#L57) ／ 使用不可 [253](../../src/data/reactions.ts#L253) |
| （なになに…？Ctrlキーで 演出速度UP……？） | ちぎり紙のメモ | 放置 [82](../../src/data/reactions.ts#L82) |
| （淫神様って色々できるんだって！時間も操れちゃったりして？） | ちぎり紙のメモ | 放置 [83](../../src/data/reactions.ts#L83) |
| （もし負けちゃっても、淫神様がまた助けてくれるらしい！ちょっと安心。） | ちぎり紙のメモ | 放置 [84](../../src/data/reactions.ts#L84) |
| （たまに触られてる感じするんだけど、あれってなんだろ？） | 白墨のわた雲 | 放置 [90](../../src/data/reactions.ts#L90) |
| 「ねぇ、淫神様……いる？」 | 白墨のわた雲 | 放置 [93](../../src/data/reactions.ts#L93) |
| 「次はなにを すればいいの？」 | 白墨のわた雲 | 放置 [94](../../src/data/reactions.ts#L94) |
| 「そのピンクの煙って どこから出してるの？」 | 白墨のわた雲 | 放置 [95](../../src/data/reactions.ts#L95) |
| （ずっと子宮が疼くのだけ何とかならないかな……） | いちごミルク | 放置 [101](../../src/data/reactions.ts#L101) |
| （……。） | 最後の鼓動 | 立ち絵ホバー / 満身創痍 [110](../../src/data/reactions.ts#L110) |
| 「もしかして……こっち見てる？」 | 白墨のわた雲 | 立ち絵ホバー [160](../../src/data/reactions.ts#L160) |
| 「えへへ…」 | 白墨のわた雲 | 立ち絵ホバー [161](../../src/data/reactions.ts#L161) ／ 頭 [256](../../src/data/flavorCatalog.ts#L256) |
| 「これからどう なっちゃうんだろ…」 | 白墨のわた雲 | 立ち絵ホバー [162](../../src/data/reactions.ts#L162) |
| （んっ？） | 白墨のわた雲 | 立ち絵ホバー [163](../../src/data/reactions.ts#L163) |
| （なんか……？） | 白墨のわた雲 | 立ち絵ホバー [164](../../src/data/reactions.ts#L164) |
| （これしたら……気持ちいの 終わっちゃうのかな…） | とろけるハート | 対処 / 快楽焦燥 / Gagged [336](../../src/data/reactions.ts#L336) |
| （これも気持ちよさそう……） | とろけるハート | 対処 / 快楽焦燥 / Gagged [337](../../src/data/reactions.ts#L337) |
| 「は～い♡早く逃げろって 言うんでしょ？♡♡」 | とろけるハート | 脱出中を付与 / 快楽焦燥 [387](../../src/data/reactions.ts#L387) |
| （ちょっと使ってみたかったな♡ なんてねっ） | いちごミルク | 敵にダメージ / 性玩具＋興奮状態 [430](../../src/data/reactions.ts#L430) |
| 「ちょっと硬そうじゃない？」 | 小悪魔の羽 | 敵にダメージ / 性玩具 [437](../../src/data/reactions.ts#L437) |
| 「挟まれたら痛そう…」 | 小悪魔の羽 | 敵にダメージ / 性玩具 [439](../../src/data/reactions.ts#L439) |
| （スイッチを見つければ…） | 小悪魔の羽 | 敵にダメージ / 性玩具 [441](../../src/data/reactions.ts#L441) |
| 「ちょっとエッチかも……？」 | いちごミルク | 敵にダメージ / 軟体＋興奮状態 [448](../../src/data/reactions.ts#L448) |
| 「怒ったらどうなるんだろ？♡」 | いちごミルク | 敵にダメージ / 軟体＋興奮状態 [449](../../src/data/reactions.ts#L449) |
| （倒さなきゃ…いけないよね？♡） | いちごミルク | 敵にダメージ / 軟体＋興奮状態 [450](../../src/data/reactions.ts#L450) |
| 「勿体ないよ？おいしそうだよ？♡」 | いちごミルク | 敵にダメージ / 男性型＋興奮状態 [468](../../src/data/reactions.ts#L468) |
| 「エッチなお仕置き待ちってこと？♡」 | いちごミルク | 敵にダメージ / 男性型＋興奮状態 [469](../../src/data/reactions.ts#L469) |
| 「ちょっと強そうだよ？」 | 小悪魔の羽 | 敵にダメージ / 男性型 [477](../../src/data/reactions.ts#L477) |
| （これ効くかなぁ？） | 小悪魔の羽 | 敵にダメージ / 男性型 [480](../../src/data/reactions.ts#L480) |
| 「え、意味が分からないよ？」 | 息も絶え絶え | 敵に快感値 / 性玩具 [497](../../src/data/reactions.ts#L497) |
| （淫神さま、何か考えがあるのかな？） | 息も絶え絶え | 敵に快感値 / 性玩具 [499](../../src/data/reactions.ts#L499) ／ 双方に快感値 / 性玩具 [560](../../src/data/reactions.ts#L560) ／ 誘惑を付与 / 性玩具 [798](../../src/data/reactions.ts#L798) |
| （そもそもイくとかあるの？） | 息も絶え絶え | 敵に快感値 / 軟体 [510](../../src/data/reactions.ts#L510) |
| 「任せて♡」 | 小悪魔の羽 | 敵に快感値 / 男性型 [517](../../src/data/reactions.ts#L517) |
| （淫神さま、見ててね） | 小悪魔の羽 | 敵に快感値 / 男性型 [519](../../src/data/reactions.ts#L519) |
| 「やってみるね！」 | 小悪魔の羽 | 敵に快感値 [526](../../src/data/reactions.ts#L526) ／ 双方に快感値 [642](../../src/data/reactions.ts#L642) ／ 誘惑を付与 [851](../../src/data/reactions.ts#L851) |
| （意味あるのかな…？） | 小悪魔の羽 | 敵に快感値 [527](../../src/data/reactions.ts#L527) ／ 双方に快感値 [643](../../src/data/reactions.ts#L643) ／ 誘惑を付与 [852](../../src/data/reactions.ts#L852) |
| 「命令されて仕方なく だからねっ？♡」 | いちごミルク | 双方に快感値 / 性玩具＋興奮状態 [537](../../src/data/reactions.ts#L537) |
| （勝手にやっちゃうよ？） | とろけるハート | 自身に快感値 / 快楽焦燥 / Gagged [658](../../src/data/reactions.ts#L658) |
| （ここで……やるの？） | いちごミルク | 自身に快感値 / 興奮状態 / Gagged [669](../../src/data/reactions.ts#L669) |
| 「こっそりイってもバレないかな…」 | とろけるハート | 我慢を付与 / 興奮状態 [702](../../src/data/reactions.ts#L702) |
| （我慢したらもっと気持ちいいかも♡ ） | とろけるハート | 我慢を付与 / 興奮状態 [705](../../src/data/reactions.ts#L705) |
| 「ふむふむ」 | 白墨のわた雲 | 補助 [721](../../src/data/reactions.ts#L721) |
| 「えっと……？」 | 白墨のわた雲 | 補助 [722](../../src/data/reactions.ts#L722) |
| （どうすればいいの？） | 白墨のわた雲 | 補助 [724](../../src/data/reactions.ts#L724) |
| （よくわかんないけど分かった！） | 白墨のわた雲 | 補助 [725](../../src/data/reactions.ts#L725) |
| 「多分、目も耳も 無いと思うけど……」 | 息も絶え絶え | 誘惑を付与 / 性玩具 [796](../../src/data/reactions.ts#L796) |
| 「道具に誘惑とか変だよぉ」 | 息も絶え絶え | 誘惑を付与 / 性玩具 [797](../../src/data/reactions.ts#L797) |
| （こいつ…何してくるのかな……♡♡） | いちごミルク | 誘惑を付与 / 軟体＋興奮状態 [807](../../src/data/reactions.ts#L807) |
| 「サキュバスに逆らえるオスはいないのよ♡」 | 小悪魔の羽 | 誘惑を付与 / 男性型 [844](../../src/data/reactions.ts#L844) |
| 「んっ」 | 回数依存 | 淫紋 [10](../../src/data/flavorCatalog.ts#L10) ／ 淫紋 [18](../../src/data/flavorCatalog.ts#L18) |
| 「……♡」 | 回数依存 | 淫紋 [58](../../src/data/flavorCatalog.ts#L58) |
| 「……♡♡」 | 回数依存 | 淫紋 [66](../../src/data/flavorCatalog.ts#L66) ／ 淫紋 [74](../../src/data/flavorCatalog.ts#L74) |
| 「（……ん…？）」 | 回数依存 | 部位 [116](../../src/data/flavorCatalog.ts#L116) |
| 「（……なに……）」 | 回数依存 | 部位 [117](../../src/data/flavorCatalog.ts#L117) |
| 「（……？）」 | 回数依存 | 部位 [118](../../src/data/flavorCatalog.ts#L118) |
| 「……ん…？」 | 回数依存 | 部位 [124](../../src/data/flavorCatalog.ts#L124) |
| 「……なに……」 | 回数依存 | 部位 [125](../../src/data/flavorCatalog.ts#L125) |
| 「……？」 | 回数依存 | 部位 [126](../../src/data/flavorCatalog.ts#L126) |
| 「ん……？」 | 回数依存 | 部位 [132](../../src/data/flavorCatalog.ts#L132) ／ 部位 [140](../../src/data/flavorCatalog.ts#L140) |
| 「(……？ 触られてるような？)」 | 回数依存 | 部位 [133](../../src/data/flavorCatalog.ts#L133) ／ 部位 [141](../../src/data/flavorCatalog.ts#L141) |
| 「……」 | 白墨のわた雲 | 頭 [204](../../src/data/flavorCatalog.ts#L204) |
| 「……？」 | 白墨のわた雲 | 頭 [205](../../src/data/flavorCatalog.ts#L205) ／ 頭 [227](../../src/data/flavorCatalog.ts#L227) |
| 「（……え…？）」 | 白墨のわた雲 | 頭 [211](../../src/data/flavorCatalog.ts#L211) |
| 「（……なに……？）」 | 白墨のわた雲 | 頭 [212](../../src/data/flavorCatalog.ts#L212) |
| 「（……触ってる、の……？）」 | 白墨のわた雲 | 頭 [213](../../src/data/flavorCatalog.ts#L213) |
| 「……え…？」 | 白墨のわた雲 | 頭 [219](../../src/data/flavorCatalog.ts#L219) |
| 「……なに……？」 | 白墨のわた雲 | 頭 [220](../../src/data/flavorCatalog.ts#L220) |
| 「……触ってる、の……？」 | 白墨のわた雲 | 頭 [221](../../src/data/flavorCatalog.ts#L221) |
| 「ん？」 | 白墨のわた雲 | 頭 [228](../../src/data/flavorCatalog.ts#L228) |
| 「んん～」 | 白墨のわた雲 | 頭 [234](../../src/data/flavorCatalog.ts#L234) |
| 「……。」 | 白墨のわた雲 | 頭 [255](../../src/data/flavorCatalog.ts#L255) |
| 「んっ」 | 白墨のわた雲 | 頭 [257](../../src/data/flavorCatalog.ts#L257) |
| 「んー」 | 白墨のわた雲 | 頭 [259](../../src/data/flavorCatalog.ts#L259) |

## 参考　被快感と絶頂のログ

現状は吹き出しを起動しない PlayerEpDamageQuote、PlayerOrgasmFirstQuote、PlayerOrgasmRepeatQuote です。ここは将来の検討用です。

- 同じ本文でも、外側の「」を外して全体が括弧に入る場合は心の声です。文中の短い括弧は声に続く補足として扱います。
- 素数をまだ数えられるうちは維持。次を探す迷いは緩み、言い直しや同じ数の反復はくびれ、数える意味を見失ったら片寄りとしました。
- 瞬間的な声や語尾を強めた声には叫びを使い、吐息が続くものや、語尾が消えるものは力の抜け方でふにゃを選びました。同じ強さでも思考側には叫びを使っていません。

### 叫び Lv1 鋭角（40件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「……んっ……イく……っ！」 | 未割当 | 初回絶頂 [311](../../src/data/flavorCatalog.ts#L311) |
| 「イっちゃう………………イくっ！」 | 未割当 | 初回絶頂 [312](../../src/data/flavorCatalog.ts#L312) |
| 「だめ…………っ！……イく♡」 | 未割当 | 初回絶頂 [313](../../src/data/flavorCatalog.ts#L313) |
| 「イきそう……イく！」 | 未割当 | 初回絶頂 [315](../../src/data/flavorCatalog.ts#L315) |
| 「ヤバっ……イくっ……んんっ♡！」 | 未割当 | 初回絶頂 [317](../../src/data/flavorCatalog.ts#L317) |
| 「また♡ 上がってくる……♡ 何度も……！」 | 未割当 | 連続絶頂 [349](../../src/data/flavorCatalog.ts#L349) |
| 「んん……♡♡ またイくっ……！」 | 未割当 | 連続絶頂 [350](../../src/data/flavorCatalog.ts#L350) |
| 「今イったのに……なんでまた……♡！」 | 未割当 | 連続絶頂 [373](../../src/data/flavorCatalog.ts#L373) |
| 「……まだ、大丈夫……！」 | 未割当 | 被快感 [606](../../src/data/flavorCatalog.ts#L606) |
| 「……ここで負けるもんか……！」 | 未割当 | 被快感 [623](../../src/data/flavorCatalog.ts#L623) |
| 「落ち着け……落ち着け、あたし……！」 | 未割当 | 被快感 [624](../../src/data/flavorCatalog.ts#L624) |
| 「……っ、なんとか……！」 | 未割当 | 被快感 [641](../../src/data/flavorCatalog.ts#L641) |
| 「危なっ……今のは危なかった……！」 | 未割当 | 被快感 [642](../../src/data/flavorCatalog.ts#L642) |
| 「……まだ、耐えられる……！」 | 未割当 | 被快感 [643](../../src/data/flavorCatalog.ts#L643) |
| 「……っ、耐えた……耐えたぞ……！」 | 未割当 | 被快感 [658](../../src/data/flavorCatalog.ts#L658) |
| 「ひゃ…っ」 | 未割当 | 被快感 [706](../../src/data/flavorCatalog.ts#L706) |
| 「お…っ」 | 未割当 | 被快感 [707](../../src/data/flavorCatalog.ts#L707) |
| 「あぁっ♡これ、ヤバい…！」 | 未割当 | 被快感 [784](../../src/data/flavorCatalog.ts#L784) |
| 「はぁっ♡ こんな…すごいの…！」 | 未割当 | 被快感 [786](../../src/data/flavorCatalog.ts#L786) |
| 「はぁっ♡ (体が震える…！)」 | 未割当 | 被快感 [796](../../src/data/flavorCatalog.ts#L796) ／ 被快感 [806](../../src/data/flavorCatalog.ts#L806) |
| 「……っ」 | 未割当 | 被快感 [589](../../src/data/flavorCatalog.ts#L589) ／ 被快感 [699](../../src/data/flavorCatalog.ts#L699) |
| 「あっ…」 | 未割当 | 被快感 [700](../../src/data/flavorCatalog.ts#L700) |
| 「はっ…」 | 未割当 | 被快感 [702](../../src/data/flavorCatalog.ts#L702) |
| 「あっ……身体が…？」 | 未割当 | 被快感 [736](../../src/data/flavorCatalog.ts#L736) |
| 「あぁっ……すごい…」 | 未割当 | 被快感 [759](../../src/data/flavorCatalog.ts#L759) |
| 「あっ……強いぃ…」 | 未割当 | 被快感 [762](../../src/data/flavorCatalog.ts#L762) |
| 「イくっ！……っ……はぁ……♡ はぁ……♡！」 | 未割当 | 初回絶頂 [318](../../src/data/flavorCatalog.ts#L318) |
| 「待って……♡ まだ戻れてないのに……！」 | 未割当 | 連続絶頂 [346](../../src/data/flavorCatalog.ts#L346) |
| 「から、だが……まだ落ち着いてないのに……！」 | 未割当 | 連続絶頂 [351](../../src/data/flavorCatalog.ts#L351) |
| 「んんぁ……♡♡ もう次のすごいのが……♡！」 | 未割当 | 連続絶頂 [375](../../src/data/flavorCatalog.ts#L375) |
| 「はっ……だめ、まだ…」 | 未割当 | 被快感 [625](../../src/data/flavorCatalog.ts#L625) ／ 被快感 [761](../../src/data/flavorCatalog.ts#L761) |
| 「はっ……はっ……我慢っ…」 | 未割当 | 被快感 [626](../../src/data/flavorCatalog.ts#L626) ／ 被快感 [768](../../src/data/flavorCatalog.ts#L768) |
| 「あっ……だめ、もうっ…」 | 未割当 | 被快感 [644](../../src/data/flavorCatalog.ts#L644) ／ 被快感 [787](../../src/data/flavorCatalog.ts#L787) |
| 「だめ……イきそう…」 | 未割当 | 被快感 [767](../../src/data/flavorCatalog.ts#L767) |
| 「はぁぁ♡ 頭がバカになるぅ…！」 | 未割当 | 被快感 [826](../../src/data/flavorCatalog.ts#L826) |

### 叫び Lv2 ひきつり（31件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「イきます！……イっく！」 | 未割当 | 初回絶頂 [314](../../src/data/flavorCatalog.ts#L314) |
| 「ちょっと♡ 待って♡ イくっ！」 | 未割当 | 初回絶頂 [316](../../src/data/flavorCatalog.ts#L316) |
| 「あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡」 | 未割当 | 初回絶頂 [320](../../src/data/flavorCatalog.ts#L320) |
| 「ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！」 | 未割当 | 連続絶頂 [344](../../src/data/flavorCatalog.ts#L344) |
| 「んっ……また、キちゃう～～♡♡！」 | 未割当 | 連続絶頂 [345](../../src/data/flavorCatalog.ts#L345) |
| 「だめ……♡♡ もう次が……！ ……ぃぐぅ！♡」 | 未割当 | 連続絶頂 [347](../../src/data/flavorCatalog.ts#L347) |
| 「また……♡ また……♡♡！ 止められない……！」 | 未割当 | 連続絶頂 [370](../../src/data/flavorCatalog.ts#L370) |
| 「だめ♡、だめ～～！！♡♡ ……理性が……！」 | 未割当 | 連続絶頂 [372](../../src/data/flavorCatalog.ts#L372) |
| 「♡♡っ！！(どこでイき終わったのか分からない……！)」 | 未割当 | 連続絶頂 [376](../../src/data/flavorCatalog.ts#L376) |
| 「あっ……♡ またイく……♡ っまた……♡♡！」 | 未割当 | 連続絶頂 [377](../../src/data/flavorCatalog.ts#L377) |
| 「ん♡がぁ♡♡……また飛んじゃう……！」 | 未割当 | 連続絶頂 [397](../../src/data/flavorCatalog.ts#L397) |
| 「あぁっ……体が勝手に……♡♡♡♡！」 | 未割当 | 連続絶頂 [401](../../src/data/flavorCatalog.ts#L401) |
| 「また♡、また♡、っまた……♡♡ イぐ……！」 | 未割当 | 連続絶頂 [403](../../src/data/flavorCatalog.ts#L403) ／ 連続絶頂 [426](../../src/data/flavorCatalog.ts#L426) |
| 「イぐ♡……イぐ♡♡……戻れない……♡！」 | 未割当 | 連続絶頂 [429](../../src/data/flavorCatalog.ts#L429) |
| 「ん゛ん゛♡♡♡ ……っ♡！」 | 未割当 | 連続絶頂 [462](../../src/data/flavorCatalog.ts#L462) |
| 「あぁっ♡だめ、これ以上は…！」 | 未割当 | 被快感 [804](../../src/data/flavorCatalog.ts#L804) |
| 「んがぁ……強すぎる…！」 | 未割当 | 被快感 [805](../../src/data/flavorCatalog.ts#L805) |
| 「あぁ……我慢できない…！」 | 未割当 | 被快感 [807](../../src/data/flavorCatalog.ts#L807) |
| 「んんっ♡ 壊れそう…！」 | 未割当 | 被快感 [808](../../src/data/flavorCatalog.ts#L808) |
| 「かはっ……だめ、耐えられない…！」 | 未割当 | 被快感 [825](../../src/data/flavorCatalog.ts#L825) |
| 「はぁ゛ぁ♡♡♡ おかしくなる♡…！」 | 未割当 | 被快感 [845](../../src/data/flavorCatalog.ts#L845) |
| 「あ゛、あぁっ♡ もう、無理……！」 | 未割当 | 被快感 [846](../../src/data/flavorCatalog.ts#L846) |
| 「またなのっ……息も……またイく……！」 | 未割当 | 連続絶頂 [400](../../src/data/flavorCatalog.ts#L400) |
| 「あぁぁ♡ 苦しい……感じちゃう…！」 | 未割当 | 被快感 [824](../../src/data/flavorCatalog.ts#L824) |
| 「あぁ……止めて……こんなのすぐイっちゃう…！」 | 未割当 | 被快感 [827](../../src/data/flavorCatalog.ts#L827) |
| 「あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！」 | 未割当 | 連続絶頂 [396](../../src/data/flavorCatalog.ts#L396) |
| 「んんっ……♡♡ 戻ってこられない……！」 | 未割当 | 連続絶頂 [402](../../src/data/flavorCatalog.ts#L402) |
| 「壊れる……♡ 壊れるっ……♡♡」 | 未割当 | 連続絶頂 [458](../../src/data/flavorCatalog.ts#L458) |
| 「もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！」 | 未割当 | 連続絶頂 [459](../../src/data/flavorCatalog.ts#L459) |
| 「助げでっ♡！ もう無理ぃ……♡♡」 | 未割当 | 連続絶頂 [460](../../src/data/flavorCatalog.ts#L460) |

### 叫び Lv3 二重の角（14件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「ん゛がらだ……♡ 体がっ♡ しびれてるっ…！」 | 未割当 | 被快感 [844](../../src/data/flavorCatalog.ts#L844) |
| 「ん゛んっ♡何も考えられな゛い♡♡♡…！」 | 未割当 | 被快感 [847](../../src/data/flavorCatalog.ts#L847) |
| 「あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！」 | 未割当 | 連続絶頂 [423](../../src/data/flavorCatalog.ts#L423) |
| 「んが♡ぁ゛♡……イくのが止まらない……♡！」 | 未割当 | 連続絶頂 [424](../../src/data/flavorCatalog.ts#L424) |
| 「あ゛……あぁ～～……壊れる……♡！」 | 未割当 | 連続絶頂 [427](../../src/data/flavorCatalog.ts#L427) |
| 「ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)」 | 未割当 | 連続絶頂 [428](../../src/data/flavorCatalog.ts#L428) |
| 「あぁ゛……ずっとイっでるぅ……♡♡♡！」 | 未割当 | 連続絶頂 [430](../../src/data/flavorCatalog.ts#L430) |
| 「……っ♡！ またイく……♡ ……っ♡♡♡！！」 | 未割当 | 連続絶頂 [431](../../src/data/flavorCatalog.ts#L431) |
| 「お゛お゛おぉ゛ぉ♡♡♡♡」 | 未割当 | 連続絶頂 [454](../../src/data/flavorCatalog.ts#L454) |
| 「……っ♡！……っ♡♡♡！！」 | 未割当 | 連続絶頂 [455](../../src/data/flavorCatalog.ts#L455) |
| 「……うっ♡！あぁ～ …………っううっ♡♡♡！！」 | 未割当 | 連続絶頂 [456](../../src/data/flavorCatalog.ts#L456) |
| 「ぅ゛っ～～～ぁ～～♡♡♡」 | 未割当 | 連続絶頂 [457](../../src/data/flavorCatalog.ts#L457) |
| 「あ゛ぁ♡♡ あ、ぁあ♡♡」 | 未割当 | 連続絶頂 [461](../../src/data/flavorCatalog.ts#L461) |
| 「あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！」 | 未割当 | 被快感 [843](../../src/data/flavorCatalog.ts#L843) |

### ふにゃ Lv1 緩み（63件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「（……んっ……イく……っ！）」 | 未割当 | 初回絶頂 [297](../../src/data/flavorCatalog.ts#L297) |
| 「（イっちゃう………………イくっ！）」 | 未割当 | 初回絶頂 [298](../../src/data/flavorCatalog.ts#L298) |
| 「（イきそう……イく！）」 | 未割当 | 初回絶頂 [301](../../src/data/flavorCatalog.ts#L301) |
| 「（んん……♡♡ またイくっ……！）」 | 未割当 | 連続絶頂 [337](../../src/data/flavorCatalog.ts#L337) |
| 「（今イったのに……なんでまた……♡！）」 | 未割当 | 連続絶頂 [360](../../src/data/flavorCatalog.ts#L360) |
| 「（19、23……次、次は……29！）」 | 未割当 | 被快感 [542](../../src/data/flavorCatalog.ts#L542) |
| 「（2、3、5……もう一回……2、3……！）」 | 未割当 | 被快感 [563](../../src/data/flavorCatalog.ts#L563) |
| 「（……っ、なんとか……！）」 | 未割当 | 被快感 [632](../../src/data/flavorCatalog.ts#L632) |
| 「（ひゃ…っ）」 | 未割当 | 被快感 [691](../../src/data/flavorCatalog.ts#L691) |
| 「（お…っ）」 | 未割当 | 被快感 [692](../../src/data/flavorCatalog.ts#L692) |
| 「（あぁっ♡これ、ヤバい…！）」 | 未割当 | 被快感 [774](../../src/data/flavorCatalog.ts#L774) |
| 「（はぁっ♡ こんな…すごいの…！）」 | 未割当 | 被快感 [776](../../src/data/flavorCatalog.ts#L776) |
| 「（11、13、15……違う、17っ！）」 | 未割当 | 被快感 [548](../../src/data/flavorCatalog.ts#L548) |
| 「（23……え、次いくつだっけ……！？）」 | 未割当 | 被快感 [549](../../src/data/flavorCatalog.ts#L549) |
| 「（……ん…）」 | 未割当 | 被快感 [495](../../src/data/flavorCatalog.ts#L495) |
| 「……ん…」 | 未割当 | 被快感 [503](../../src/data/flavorCatalog.ts#L503) |
| 「（……あぁ…）」 | 未割当 | 被快感 [510](../../src/data/flavorCatalog.ts#L510) |
| 「（……ん…ぁ…）」 | 未割当 | 被快感 [511](../../src/data/flavorCatalog.ts#L511) |
| 「……あぁ…」 | 未割当 | 被快感 [518](../../src/data/flavorCatalog.ts#L518) |
| 「……ん…ぁ…」 | 未割当 | 被快感 [519](../../src/data/flavorCatalog.ts#L519) |
| 「（11、13……えっと、17……！）」 | 未割当 | 被快感 [541](../../src/data/flavorCatalog.ts#L541) |
| 「（11、12、13……あれ……？）」 | 未割当 | 被快感 [562](../../src/data/flavorCatalog.ts#L562) |
| 「（……っ）」 | 未割当 | 被快感 [580](../../src/data/flavorCatalog.ts#L580) ／ 被快感 [684](../../src/data/flavorCatalog.ts#L684) |
| 「（んん…）」 | 未割当 | 被快感 [581](../../src/data/flavorCatalog.ts#L581) ／ 被快感 [690](../../src/data/flavorCatalog.ts#L690) |
| 「んん…」 | 未割当 | 被快感 [590](../../src/data/flavorCatalog.ts#L590) ／ 被快感 [705](../../src/data/flavorCatalog.ts#L705) |
| 「（ふぅ……危なかった……）」 | 未割当 | 被快感 [596](../../src/data/flavorCatalog.ts#L596) |
| 「ふぅ……危なかった……」 | 未割当 | 被快感 [605](../../src/data/flavorCatalog.ts#L605) |
| 「……今のを耐えたあたし、偉すぎ……」 | 未割当 | 被快感 [659](../../src/data/flavorCatalog.ts#L659) |
| 「（……うそ……耐えた……？）」 | 未割当 | 被快感 [675](../../src/data/flavorCatalog.ts#L675) |
| 「（あっ…）」 | 未割当 | 被快感 [685](../../src/data/flavorCatalog.ts#L685) |
| 「（んっ…）」 | 未割当 | 被快感 [686](../../src/data/flavorCatalog.ts#L686) |
| 「（はっ…）」 | 未割当 | 被快感 [687](../../src/data/flavorCatalog.ts#L687) |
| 「（ぁ…）」 | 未割当 | 被快感 [689](../../src/data/flavorCatalog.ts#L689) |
| 「んっ…」 | 未割当 | 被快感 [701](../../src/data/flavorCatalog.ts#L701) |
| 「ぁ…」 | 未割当 | 被快感 [704](../../src/data/flavorCatalog.ts#L704) |
| 「（あっ……んっ…）」 | 未割当 | 被快感 [714](../../src/data/flavorCatalog.ts#L714) |
| 「（あっ、そこ……）」 | 未割当 | 被快感 [717](../../src/data/flavorCatalog.ts#L717) |
| 「（んっ……気持ちいぃ…かも…）」 | 未割当 | 被快感 [718](../../src/data/flavorCatalog.ts#L718) |
| 「（はぁ……あっ…）」 | 未割当 | 被快感 [719](../../src/data/flavorCatalog.ts#L719) |
| 「（あっ……身体が…？）」 | 未割当 | 被快感 [721](../../src/data/flavorCatalog.ts#L721) |
| 「（んん……あたしの身体…）」 | 未割当 | 被快感 [722](../../src/data/flavorCatalog.ts#L722) |
| 「あっ……んっ…」 | 未割当 | 被快感 [729](../../src/data/flavorCatalog.ts#L729) |
| 「はっ……きた…」 | 未割当 | 被快感 [731](../../src/data/flavorCatalog.ts#L731) |
| 「あっ、そこ……」 | 未割当 | 被快感 [732](../../src/data/flavorCatalog.ts#L732) |
| 「んっ……気持ちいぃ…かも…」 | 未割当 | 被快感 [733](../../src/data/flavorCatalog.ts#L733) |
| 「はぁ……あっ…」 | 未割当 | 被快感 [734](../../src/data/flavorCatalog.ts#L734) |
| 「ん……この感じっ…」 | 未割当 | 被快感 [735](../../src/data/flavorCatalog.ts#L735) |
| 「んん……あたしの身体…」 | 未割当 | 被快感 [737](../../src/data/flavorCatalog.ts#L737) |
| 「（あぁっ……すごい…）」 | 未割当 | 被快感 [744](../../src/data/flavorCatalog.ts#L744) |
| 「（あっ……強いぃ…）」 | 未割当 | 被快感 [747](../../src/data/flavorCatalog.ts#L747) |
| 「（あっ♡ 待って…）」 | 未割当 | 被快感 [750](../../src/data/flavorCatalog.ts#L750) |
| 「あっ♡ 待って…」 | 未割当 | 被快感 [765](../../src/data/flavorCatalog.ts#L765) |
| 「んっ……なんかキそう…」 | 未割当 | 被快感 [766](../../src/data/flavorCatalog.ts#L766) |
| 「（んっ……頭がぼうっとする……！）」 | 未割当 | 連続絶頂 [358](../../src/data/flavorCatalog.ts#L358) |
| 「んっ……頭がぼうっとする……！」 | 未割当 | 連続絶頂 [371](../../src/data/flavorCatalog.ts#L371) |
| 「（……もう一回は、無理かも……）」 | 未割当 | 被快感 [652](../../src/data/flavorCatalog.ts#L652) |
| 「……もう一回は、無理かも……」 | 未割当 | 被快感 [660](../../src/data/flavorCatalog.ts#L660) |
| 「（……まだ……大丈夫……たぶん……）」 | 未割当 | 被快感 [668](../../src/data/flavorCatalog.ts#L668) |
| 「（んんぁ……感じちゃう…）」 | 未割当 | 被快感 [748](../../src/data/flavorCatalog.ts#L748) |
| 「んんぁ……感じちゃう…」 | 未割当 | 被快感 [763](../../src/data/flavorCatalog.ts#L763) |

### ふにゃ Lv2 くびれ（53件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「（だめ…………っ！……イく♡）」 | 未割当 | 初回絶頂 [299](../../src/data/flavorCatalog.ts#L299) |
| 「（ヤバっ……イくっ……んんっ♡！）」 | 未割当 | 初回絶頂 [303](../../src/data/flavorCatalog.ts#L303) |
| 「（また♡ 上がってくる……♡ 何度も……！）」 | 未割当 | 連続絶頂 [336](../../src/data/flavorCatalog.ts#L336) |
| 「（イきます！……イっく！）」 | 未割当 | 初回絶頂 [300](../../src/data/flavorCatalog.ts#L300) |
| 「（ちょっと♡ 待って♡ イくっ！）」 | 未割当 | 初回絶頂 [302](../../src/data/flavorCatalog.ts#L302) |
| 「（ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！）」 | 未割当 | 連続絶頂 [331](../../src/data/flavorCatalog.ts#L331) |
| 「（んっ……また、キちゃう～～♡♡！）」 | 未割当 | 連続絶頂 [332](../../src/data/flavorCatalog.ts#L332) |
| 「（また……♡ また……♡♡！ 止められない……！）」 | 未割当 | 連続絶頂 [357](../../src/data/flavorCatalog.ts#L357) |
| 「（あっ……♡ またイく……♡ っまた……♡♡！）」 | 未割当 | 連続絶頂 [364](../../src/data/flavorCatalog.ts#L364) |
| 「（ん♡がぁ♡♡……また飛んじゃう……！）」 | 未割当 | 連続絶頂 [384](../../src/data/flavorCatalog.ts#L384) |
| 「（あぁっ……体が勝手に……♡♡♡♡！）」 | 未割当 | 連続絶頂 [388](../../src/data/flavorCatalog.ts#L388) |
| 「（11、13、17……17……17……！）」 | 未割当 | 被快感 [555](../../src/data/flavorCatalog.ts#L555) |
| 「（19、21……違う！　違うってば……！）」 | 未割当 | 被快感 [556](../../src/data/flavorCatalog.ts#L556) |
| 「（あぁっ♡だめ、これ以上は…！）」 | 未割当 | 被快感 [794](../../src/data/flavorCatalog.ts#L794) |
| 「（んがぁ……強すぎる…！）」 | 未割当 | 被快感 [795](../../src/data/flavorCatalog.ts#L795) |
| 「（あぁ……我慢できない…！）」 | 未割当 | 被快感 [797](../../src/data/flavorCatalog.ts#L797) |
| 「（んんっ♡ 壊れそう…！）」 | 未割当 | 被快感 [798](../../src/data/flavorCatalog.ts#L798) |
| 「（かはっ……だめ、耐えられない…！）」 | 未割当 | 被快感 [815](../../src/data/flavorCatalog.ts#L815) |
| 「（んっ、～ぁ～～～っ♡）」 | 未割当 | 初回絶頂 [305](../../src/data/flavorCatalog.ts#L305) |
| 「んっ、～ぁ～～～っ♡」 | 未割当 | 初回絶頂 [319](../../src/data/flavorCatalog.ts#L319) |
| 「（待って……♡ まだ戻れてないのに……！）」 | 未割当 | 連続絶頂 [333](../../src/data/flavorCatalog.ts#L333) |
| 「（から、だが……まだ落ち着いてないのに……！）」 | 未割当 | 連続絶頂 [338](../../src/data/flavorCatalog.ts#L338) |
| 「はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)」 | 未割当 | 連続絶頂 [348](../../src/data/flavorCatalog.ts#L348) |
| 「（んんぁ……♡♡ もう次のすごいのが……♡！）」 | 未割当 | 連続絶頂 [362](../../src/data/flavorCatalog.ts#L362) |
| 「はぁっ……っぐ♡♡♡ 休ませてくれない……！」 | 未割当 | 連続絶頂 [374](../../src/data/flavorCatalog.ts#L374) |
| 「はぁっ……♡ また……堕ちる……♡♡！」 | 未割当 | 連続絶頂 [399](../../src/data/flavorCatalog.ts#L399) |
| 「（……これ…きつい……）」 | 未割当 | 被快感 [512](../../src/data/flavorCatalog.ts#L512) |
| 「……これ…きつい……」 | 未割当 | 被快感 [520](../../src/data/flavorCatalog.ts#L520) |
| 「（んっ……まって…）」 | 未割当 | 被快感 [598](../../src/data/flavorCatalog.ts#L598) ／ 被快感 [715](../../src/data/flavorCatalog.ts#L715) |
| 「（はっ……だめかも…）」 | 未割当 | 被快感 [599](../../src/data/flavorCatalog.ts#L599) ／ 被快感 [723](../../src/data/flavorCatalog.ts#L723) |
| 「んっ……まって…」 | 未割当 | 被快感 [607](../../src/data/flavorCatalog.ts#L607) ／ 被快感 [730](../../src/data/flavorCatalog.ts#L730) |
| 「はっ……だめかも…」 | 未割当 | 被快感 [608](../../src/data/flavorCatalog.ts#L608) ／ 被快感 [738](../../src/data/flavorCatalog.ts#L738) |
| 「（はっ……だめ、まだ…）」 | 未割当 | 被快感 [616](../../src/data/flavorCatalog.ts#L616) ／ 被快感 [746](../../src/data/flavorCatalog.ts#L746) |
| 「（はっ……はっ……我慢っ…）」 | 未割当 | 被快感 [617](../../src/data/flavorCatalog.ts#L617) ／ 被快感 [753](../../src/data/flavorCatalog.ts#L753) |
| 「（あっ……だめ、もうっ…）」 | 未割当 | 被快感 [635](../../src/data/flavorCatalog.ts#L635) ／ 被快感 [777](../../src/data/flavorCatalog.ts#L777) |
| 「んっ……(膝が…震えて…)」 | 未割当 | 被快感 [745](../../src/data/flavorCatalog.ts#L745) ／ 被快感 [760](../../src/data/flavorCatalog.ts#L760) |
| 「はぁ……(頭がぼうっとする…)」 | 未割当 | 被快感 [749](../../src/data/flavorCatalog.ts#L749) ／ 被快感 [764](../../src/data/flavorCatalog.ts#L764) |
| 「（だめ……イきそう…）」 | 未割当 | 被快感 [752](../../src/data/flavorCatalog.ts#L752) |
| 「（んっ……おかしくなるぅ…）」 | 未割当 | 被快感 [775](../../src/data/flavorCatalog.ts#L775) |
| 「んっ……おかしくなるぅ…」 | 未割当 | 被快感 [785](../../src/data/flavorCatalog.ts#L785) |
| 「（イっだ……♡ もぅイっだのに……♡♡ また……♡）」 | 未割当 | 連続絶頂 [446](../../src/data/flavorCatalog.ts#L446) |
| 「イっだ……♡ もぅイっだのに……♡♡ また……♡」 | 未割当 | 連続絶頂 [463](../../src/data/flavorCatalog.ts#L463) |
| 「（んはぁ♡ 息がっ、できないっ♡）」 | 未割当 | 被快感 [818](../../src/data/flavorCatalog.ts#L818) |
| 「んはぁ♡ 息がっ、できないっ♡」 | 未割当 | 被快感 [828](../../src/data/flavorCatalog.ts#L828) |

### ふにゃ Lv3 片寄り（55件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「（あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡）」 | 未割当 | 初回絶頂 [306](../../src/data/flavorCatalog.ts#L306) |
| 「（だめ……♡♡ もう次が……！ ……ぃぐぅ！♡）」 | 未割当 | 連続絶頂 [334](../../src/data/flavorCatalog.ts#L334) |
| 「（だめ♡、だめ～～！！♡♡ ……理性が……！）」 | 未割当 | 連続絶頂 [359](../../src/data/flavorCatalog.ts#L359) |
| 「（♡♡っ！！(どこでイき終わったのか分からない……！)）」 | 未割当 | 連続絶頂 [363](../../src/data/flavorCatalog.ts#L363) |
| 「（また♡、また♡、っまた……♡♡ イぐ……！）」 | 未割当 | 連続絶頂 [390](../../src/data/flavorCatalog.ts#L390) ／ 連続絶頂 [412](../../src/data/flavorCatalog.ts#L412) |
| 「（イぐ♡……イぐ♡♡……戻れない……♡！）」 | 未割当 | 連続絶頂 [415](../../src/data/flavorCatalog.ts#L415) |
| 「（ん゛ん゛♡♡♡ ……っ♡！）」 | 未割当 | 連続絶頂 [445](../../src/data/flavorCatalog.ts#L445) |
| 「（ん゛がらだ……♡ 体がっ♡ しびれてるっ…！）」 | 未割当 | 被快感 [835](../../src/data/flavorCatalog.ts#L835) |
| 「（はぁ゛ぁ♡♡♡ おかしくなる♡…！）」 | 未割当 | 被快感 [836](../../src/data/flavorCatalog.ts#L836) |
| 「（ん゛んっ♡何も考えられな゛い♡♡♡…！）」 | 未割当 | 被快感 [838](../../src/data/flavorCatalog.ts#L838) |
| 「（あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！）」 | 未割当 | 連続絶頂 [409](../../src/data/flavorCatalog.ts#L409) |
| 「（んが♡ぁ゛♡……イくのが止まらない……♡！）」 | 未割当 | 連続絶頂 [410](../../src/data/flavorCatalog.ts#L410) |
| 「（あ゛……あぁ～～……壊れる……♡！）」 | 未割当 | 連続絶頂 [413](../../src/data/flavorCatalog.ts#L413) |
| 「（ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)）」 | 未割当 | 連続絶頂 [414](../../src/data/flavorCatalog.ts#L414) |
| 「（あぁ゛……ずっとイっでるぅ……♡♡♡！）」 | 未割当 | 連続絶頂 [416](../../src/data/flavorCatalog.ts#L416) |
| 「（……っ♡！ またイく……♡ ……っ♡♡♡！！）」 | 未割当 | 連続絶頂 [417](../../src/data/flavorCatalog.ts#L417) |
| 「（お゛お゛おぉ゛ぉ♡♡♡♡）」 | 未割当 | 連続絶頂 [437](../../src/data/flavorCatalog.ts#L437) |
| 「（……っ♡！……っ♡♡♡！！）」 | 未割当 | 連続絶頂 [438](../../src/data/flavorCatalog.ts#L438) |
| 「（……うっ♡！あぁ～ …………っううっ♡♡♡！！）」 | 未割当 | 連続絶頂 [439](../../src/data/flavorCatalog.ts#L439) |
| 「（ぅ゛っ～～～ぁ～～♡♡♡）」 | 未割当 | 連続絶頂 [440](../../src/data/flavorCatalog.ts#L440) |
| 「（あ゛ぁ♡♡ あ、ぁあ♡♡）」 | 未割当 | 連続絶頂 [444](../../src/data/flavorCatalog.ts#L444) |
| 「（あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！）」 | 未割当 | 被快感 [834](../../src/data/flavorCatalog.ts#L834) |
| 「（あ゛、あぁっ♡ もう、無理……！）」 | 未割当 | 被快感 [837](../../src/data/flavorCatalog.ts#L837) |
| 「（イくっ！……っ……はぁ……♡ はぁ……♡！）」 | 未割当 | 初回絶頂 [304](../../src/data/flavorCatalog.ts#L304) |
| 「（はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)）」 | 未割当 | 連続絶頂 [335](../../src/data/flavorCatalog.ts#L335) |
| 「（はぁっ……っぐ♡♡♡ 休ませてくれない……！）」 | 未割当 | 連続絶頂 [361](../../src/data/flavorCatalog.ts#L361) |
| 「（はぁっ……♡ また……堕ちる……♡♡！）」 | 未割当 | 連続絶頂 [386](../../src/data/flavorCatalog.ts#L386) |
| 「（またなのっ……息も……またイく……！）」 | 未割当 | 連続絶頂 [387](../../src/data/flavorCatalog.ts#L387) |
| 「（……ぃ…ゃ……）」 | 未割当 | 被快感 [496](../../src/data/flavorCatalog.ts#L496) |
| 「……ぃ…ゃ……」 | 未割当 | 被快感 [504](../../src/data/flavorCatalog.ts#L504) |
| 「（2……2……に……？）」 | 未割当 | 被快感 [569](../../src/data/flavorCatalog.ts#L569) |
| 「（……素数って、なんだっけ……）」 | 未割当 | 被快感 [570](../../src/data/flavorCatalog.ts#L570) |
| 「（……お願い、ちょっと休ませて……）」 | 未割当 | 被快感 [669](../../src/data/flavorCatalog.ts#L669) |
| 「（あぁぁ♡ 苦しい……感じちゃう…！）」 | 未割当 | 被快感 [814](../../src/data/flavorCatalog.ts#L814) |
| 「（はぁぁ♡ 頭がバカになるぅ…！）」 | 未割当 | 被快感 [816](../../src/data/flavorCatalog.ts#L816) |
| 「（あぁ……止めて……こんなのすぐイっちゃう…！）」 | 未割当 | 被快感 [817](../../src/data/flavorCatalog.ts#L817) |
| 「（あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！）」 | 未割当 | 連続絶頂 [383](../../src/data/flavorCatalog.ts#L383) |
| 「（ぁ…ぁ……イってるっ……なにも考えられない……♡！）」 | 未割当 | 連続絶頂 [385](../../src/data/flavorCatalog.ts#L385) |
| 「（んんっ……♡♡ 戻ってこられない……！）」 | 未割当 | 連続絶頂 [389](../../src/data/flavorCatalog.ts#L389) |
| 「ぁ…ぁ……イってるっ……なにも考えられない……♡！」 | 未割当 | 連続絶頂 [398](../../src/data/flavorCatalog.ts#L398) |
| 「（はぁ゛……くるしいっ♡ ……もう…おかしく……♡！）」 | 未割当 | 連続絶頂 [411](../../src/data/flavorCatalog.ts#L411) |
| 「はぁ゛……くるしいっ♡ ……もう…おかしく……♡！」 | 未割当 | 連続絶頂 [425](../../src/data/flavorCatalog.ts#L425) |
| 「（壊れる……♡ 壊れるっ……♡♡）」 | 未割当 | 連続絶頂 [441](../../src/data/flavorCatalog.ts#L441) |
| 「（もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！）」 | 未割当 | 連続絶頂 [442](../../src/data/flavorCatalog.ts#L442) |
| 「（助げでっ♡！ もう無理ぃ……♡♡）」 | 未割当 | 連続絶頂 [443](../../src/data/flavorCatalog.ts#L443) |
| 「（はぁ゛♡♡ だめ……だめぇ……♡♡）」 | 未割当 | 連続絶頂 [447](../../src/data/flavorCatalog.ts#L447) |
| 「（あぁ゛ぁ♡♡♡ 戻れな゛い♡）」 | 未割当 | 連続絶頂 [448](../../src/data/flavorCatalog.ts#L448) |
| 「はぁ゛♡♡ だめ……だめぇ……♡♡」 | 未割当 | 連続絶頂 [464](../../src/data/flavorCatalog.ts#L464) |
| 「あぁ゛ぁ♡♡♡ 戻れな゛い♡」 | 未割当 | 連続絶頂 [465](../../src/data/flavorCatalog.ts#L465) |
| 「（……いち……に……いっぱい……）」 | 未割当 | 被快感 [571](../../src/data/flavorCatalog.ts#L571) |
| 「（……頭、真っ白……）」 | 未割当 | 被快感 [676](../../src/data/flavorCatalog.ts#L676) |
| 「（……もう、何も考えられない……）」 | 未割当 | 被快感 [677](../../src/data/flavorCatalog.ts#L677) |
| 「んんぁ～♡ (もう…力が入らない…)」 | 未割当 | 被快感 [778](../../src/data/flavorCatalog.ts#L778) ／ 被快感 [788](../../src/data/flavorCatalog.ts#L788) |

### 現状維持（27件）

|日本語|現在の枠|場面・条件と定義行|
|---|---|---|
| 「（11、13……17、19……！）」 | 未割当 | 被快感 [534](../../src/data/flavorCatalog.ts#L534) |
| 「（23、29……次は31……！）」 | 未割当 | 被快感 [535](../../src/data/flavorCatalog.ts#L535) |
| 「（……まだ、大丈夫……！）」 | 未割当 | 被快感 [597](../../src/data/flavorCatalog.ts#L597) |
| 「（……ここで負けるもんか……！）」 | 未割当 | 被快感 [614](../../src/data/flavorCatalog.ts#L614) |
| 「（落ち着け……落ち着け、あたし……！）」 | 未割当 | 被快感 [615](../../src/data/flavorCatalog.ts#L615) |
| 「（危なっ……今のは危なかった……！）」 | 未割当 | 被快感 [633](../../src/data/flavorCatalog.ts#L633) |
| 「（……まだ、耐えられる……！）」 | 未割当 | 被快感 [634](../../src/data/flavorCatalog.ts#L634) |
| 「（……っ、耐えた……耐えたぞ……！）」 | 未割当 | 被快感 [650](../../src/data/flavorCatalog.ts#L650) |
| 「（……何も考えるな……何も考えるな……！）」 | 未割当 | 被快感 [667](../../src/data/flavorCatalog.ts#L667) |
| 「（……今のを耐えたあたし、偉すぎ……）」 | 未割当 | 被快感 [651](../../src/data/flavorCatalog.ts#L651) |
| 「（……え、あたし今の耐えたの……？）」 | 未割当 | 被快感 [666](../../src/data/flavorCatalog.ts#L666) |
| 「（……あたし、頑張ったよね……？）」 | 未割当 | 被快感 [678](../../src/data/flavorCatalog.ts#L678) |
| 「（はっ……きた…）」 | 未割当 | 被快感 [716](../../src/data/flavorCatalog.ts#L716) |
| 「（ん……この感じっ…）」 | 未割当 | 被快感 [720](../../src/data/flavorCatalog.ts#L720) |
| 「（んっ……なんかキそう…）」 | 未割当 | 被快感 [751](../../src/data/flavorCatalog.ts#L751) |
| 「（……）」 | 未割当 | 被快感 [494](../../src/data/flavorCatalog.ts#L494) |
| 「……」 | 未割当 | 被快感 [502](../../src/data/flavorCatalog.ts#L502) |
| 「（11、13、17、19……）」 | 未割当 | 被快感 [527](../../src/data/flavorCatalog.ts#L527) |
| 「（23、29、31……よしよし……）」 | 未割当 | 被快感 [528](../../src/data/flavorCatalog.ts#L528) |
| 「（……まだ平気。）」 | 未割当 | 被快感 [578](../../src/data/flavorCatalog.ts#L578) |
| 「（……よし、耐えた。）」 | 未割当 | 被快感 [579](../../src/data/flavorCatalog.ts#L579) |
| 「……まだ平気。」 | 未割当 | 被快感 [587](../../src/data/flavorCatalog.ts#L587) |
| 「……よし、耐えた。」 | 未割当 | 被快感 [588](../../src/data/flavorCatalog.ts#L588) |
| 「（……ん）」 | 未割当 | 被快感 [688](../../src/data/flavorCatalog.ts#L688) |
| 「（……あ）」 | 未割当 | 被快感 [693](../../src/data/flavorCatalog.ts#L693) |
| 「……ん」 | 未割当 | 被快感 [703](../../src/data/flavorCatalog.ts#L703) |
| 「……あ」 | 未割当 | 被快感 [708](../../src/data/flavorCatalog.ts#L708) |
