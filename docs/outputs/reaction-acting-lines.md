# 被快感・絶頂の台詞振り分け案　既存283件

[優先順位・不足分の台詞案へ](reaction-acting-plan.md)　／　[元の輪郭レビュー](reaction-cry-review.md)　／　[本体の台詞定義](../../src/data/flavorCatalog.ts)

対象は研究室と同じ被快感173件、初回20件、連続90件。HP0直前の新設4件、タッチ・カード固有・状態付与の台詞は含めない。番号は以前のレビュー番号で、リンクは今回確認した定義行。口の状態が違う同文も別候補として残した。

**提案条件**の「・」はどれか一つに該当すれば使用可能。先に状態を一つ決め、その状態が記載された行から選ぶ。「全７系統」は拷問・地獄・渇望・息切れ・満身創痍・興奮・一般で共用する短い反応。飢餓などの専用条件には混ぜない。元の強さと口の条件は維持。輪郭は比較用の前回判定で、叫は叫び、柔はふにゃを示す。

## 各条件で使える既存候補の数

口が塞がっていない場合の件数。Gagged側にも同数の対応行がある。うち4件は発声混じりのため、思考への修正を次のレビューで提案。共用候補は該当する列それぞれに数えた。専用の極限疲労・飢餓・素数・我慢は表の下の一覧に分離した。

| 場面 | 拷問 | 地獄 | 渇望 | 息切れ | 満身創痍 | 興奮 | 一般 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 被快感　ランク1 | 3 | 3 | 3 | 4 | 6 | 5 | 9 |
| 被快感　ランク2 | **0** | **0** | 1 | 3 | 2 | 5 | 8 |
| 被快感　ランク3 | **0** | 1 | **0** | 6 | 2 | 4 | 7 |
| 被快感　ランク4 | **0** | 1 | 1 | 2 | 1 | 3 | 2 |
| 被快感　ランク5 | **0** | 3 | **0** | 2 | 1 | 2 | 3 |
| 被快感　ランク6 | 1 | 2 | 1 | 4 | 1 | 2 | 1 |
| 被快感　ランク7 | 2 | 3 | 1 | 2 | 2 | 2 | 1 |
| 初回絶頂 | **0** | **0** | 2 | 4 | 2 | 7 | 6 |
| 連続絶頂　点滅4回 | **0** | **0** | 3 | 5 | 2 | 3 | 4 |
| 連続絶頂　点滅3回 | **0** | 2 | 2 | 5 | 1 | 4 | 4 |
| 連続絶頂　点滅2回 | **0** | 2 | 3 | 4 | 2 | 4 | 2 |
| 連続絶頂　点滅1回 | 2 | 6 | 3 | 3 | 1 | 3 | 3 |
| 連続絶頂　一括 | 6 | 10 | 3 | 6 | 3 | 4 | 2 |

## 被快感　極限疲労（6件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [494](../../src/data/flavorCatalog.ts#L612) | Gagged | 「（……）」 | 極限疲労 | 維持 |
| [495](../../src/data/flavorCatalog.ts#L613) | Gagged | 「（……ん…）」 | 極限疲労 | 柔1 |
| [496](../../src/data/flavorCatalog.ts#L614) | Gagged | 「（……ぃ…ゃ……）」 | 極限疲労 | 柔3 |
| [502](../../src/data/flavorCatalog.ts#L620) | 通常 | 「……」 | 極限疲労 | 維持 |
| [503](../../src/data/flavorCatalog.ts#L621) | 通常 | 「……ん…」 | 極限疲労 | 柔1 |
| [504](../../src/data/flavorCatalog.ts#L622) | 通常 | 「……ぃ…ゃ……」 | 極限疲労 | 柔3 |

## 被快感　飢餓（6件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [510](../../src/data/flavorCatalog.ts#L628) | Gagged | 「（……あぁ…）」 | 飢餓 | 柔1 |
| [511](../../src/data/flavorCatalog.ts#L629) | Gagged | 「（……ん…ぁ…）」 | 飢餓 | 柔1 |
| [512](../../src/data/flavorCatalog.ts#L630) | Gagged | 「（……これ…きつい……）」 | 飢餓 | 柔2 |
| [518](../../src/data/flavorCatalog.ts#L636) | 通常 | 「……あぁ…」 | 飢餓 | 柔1 |
| [519](../../src/data/flavorCatalog.ts#L637) | 通常 | 「……ん…ぁ…」 | 飢餓 | 柔1 |
| [520](../../src/data/flavorCatalog.ts#L638) | 通常 | 「……これ…きつい……」 | 飢餓 | 柔2 |

## 被快感　素数（15件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [527](../../src/data/flavorCatalog.ts#L645) | R1・口共通 | 「（11、13、17、19……）」 | 素数 | 維持 |
| [528](../../src/data/flavorCatalog.ts#L646) | R1・口共通 | 「（23、29、31……よしよし……）」 | 素数 | 維持 |
| [534](../../src/data/flavorCatalog.ts#L652) | R2・口共通 | 「（11、13……17、19……！）」 | 素数 | 維持 |
| [535](../../src/data/flavorCatalog.ts#L653) | R2・口共通 | 「（23、29……次は31……！）」 | 素数 | 維持 |
| [541](../../src/data/flavorCatalog.ts#L659) | R3・口共通 | 「（11、13……えっと、17……！）」 | 素数 | 柔1 |
| [542](../../src/data/flavorCatalog.ts#L660) | R3・口共通 | 「（19、23……次、次は……29！）」 | 素数 | 柔1 |
| [548](../../src/data/flavorCatalog.ts#L666) | R4・口共通 | 「（11、13、15……違う、17っ！）」 | 素数 | 柔1 |
| [549](../../src/data/flavorCatalog.ts#L667) | R4・口共通 | 「（23……え、次いくつだっけ……！？）」 | 素数 | 柔1 |
| [555](../../src/data/flavorCatalog.ts#L673) | R5・口共通 | 「（11、13、17……17……17……！）」 | 素数 | 柔2 |
| [556](../../src/data/flavorCatalog.ts#L674) | R5・口共通 | 「（19、21……違う！　違うってば……！）」 | 素数 | 柔2 |
| [562](../../src/data/flavorCatalog.ts#L680) | R6・口共通 | 「（11、12、13……あれ……？）」 | 素数 | 柔1 |
| [563](../../src/data/flavorCatalog.ts#L681) | R6・口共通 | 「（2、3、5……もう一回……2、3……！）」 | 素数 | 柔1 |
| [569](../../src/data/flavorCatalog.ts#L687) | R7・口共通 | 「（2……2……に……？）」 | 素数 | 柔3 |
| [570](../../src/data/flavorCatalog.ts#L688) | R7・口共通 | 「（……素数って、なんだっけ……）」 | 素数 | 柔3 |
| [571](../../src/data/flavorCatalog.ts#L689) | R7・口共通 | 「（……いち……に……いっぱい……）」 | 素数 | 柔3 |

## 被快感　我慢（46件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [578](../../src/data/flavorCatalog.ts#L696) | R1・Gagged | 「（……まだ平気。）」 | 我慢 | 維持 |
| [579](../../src/data/flavorCatalog.ts#L697) | R1・Gagged | 「（……よし、耐えた。）」 | 我慢 | 維持 |
| [580](../../src/data/flavorCatalog.ts#L698) | R1・Gagged・上限未到達 | 「（……っ）」 | 我慢 | 柔1 |
| [581](../../src/data/flavorCatalog.ts#L699) | R1・Gagged・上限未到達 | 「（んん…）」 | 我慢 | 柔1 |
| [587](../../src/data/flavorCatalog.ts#L705) | R1・通常 | 「……まだ平気。」 | 我慢 | 維持 |
| [588](../../src/data/flavorCatalog.ts#L706) | R1・通常 | 「……よし、耐えた。」 | 我慢 | 維持 |
| [589](../../src/data/flavorCatalog.ts#L707) | R1・通常・上限未到達 | 「……っ」 | 我慢 | 叫1 |
| [590](../../src/data/flavorCatalog.ts#L708) | R1・通常・上限未到達 | 「んん…」 | 我慢 | 柔1 |
| [596](../../src/data/flavorCatalog.ts#L714) | R2・Gagged | 「（ふぅ……危なかった……）」 | 我慢 | 柔1 |
| [597](../../src/data/flavorCatalog.ts#L715) | R2・Gagged | 「（……まだ、大丈夫……！）」 | 我慢 | 維持 |
| [598](../../src/data/flavorCatalog.ts#L716) | R2・Gagged・上限未到達 | 「（んっ……まって…）」 | 我慢 | 柔2 |
| [599](../../src/data/flavorCatalog.ts#L717) | R2・Gagged・上限未到達 | 「（はっ……だめかも…）」 | 我慢 | 柔2 |
| [605](../../src/data/flavorCatalog.ts#L723) | R2・通常 | 「ふぅ……危なかった……」 | 我慢 | 柔1 |
| [606](../../src/data/flavorCatalog.ts#L724) | R2・通常 | 「……まだ、大丈夫……！」 | 我慢 | 叫1 |
| [607](../../src/data/flavorCatalog.ts#L725) | R2・通常・上限未到達 | 「んっ……まって…」 | 我慢 | 柔2 |
| [608](../../src/data/flavorCatalog.ts#L726) | R2・通常・上限未到達 | 「はっ……だめかも…」 | 我慢 | 柔2 |
| [614](../../src/data/flavorCatalog.ts#L732) | R3・Gagged | 「（……ここで負けるもんか……！）」 | 我慢 | 維持 |
| [615](../../src/data/flavorCatalog.ts#L733) | R3・Gagged | 「（落ち着け……落ち着け、あたし……！）」 | 我慢 | 維持 |
| [616](../../src/data/flavorCatalog.ts#L734) | R3・Gagged・上限未到達 | 「（はっ……だめ、まだ…）」 | 我慢 | 柔2 |
| [617](../../src/data/flavorCatalog.ts#L735) | R3・Gagged・上限未到達 | 「（はっ……はっ……我慢っ…）」 | 我慢 | 柔2 |
| [623](../../src/data/flavorCatalog.ts#L741) | R3・通常 | 「……ここで負けるもんか……！」 | 我慢 | 叫1 |
| [624](../../src/data/flavorCatalog.ts#L742) | R3・通常 | 「落ち着け……落ち着け、あたし……！」 | 我慢 | 叫1 |
| [625](../../src/data/flavorCatalog.ts#L743) | R3・通常・上限未到達 | 「はっ……だめ、まだ…」 | 我慢 | 叫1 |
| [626](../../src/data/flavorCatalog.ts#L744) | R3・通常・上限未到達 | 「はっ……はっ……我慢っ…」 | 我慢 | 叫1 |
| [632](../../src/data/flavorCatalog.ts#L750) | R4・Gagged | 「（……っ、なんとか……！）」 | 我慢 | 柔1 |
| [633](../../src/data/flavorCatalog.ts#L751) | R4・Gagged | 「（危なっ……今のは危なかった……！）」 | 我慢 | 維持 |
| [634](../../src/data/flavorCatalog.ts#L752) | R4・Gagged | 「（……まだ、耐えられる……！）」 | 我慢 | 維持 |
| [635](../../src/data/flavorCatalog.ts#L753) | R4・Gagged・上限未到達 | 「（あっ……だめ、もうっ…）」 | 我慢 | 柔2 |
| [641](../../src/data/flavorCatalog.ts#L759) | R4・通常 | 「……っ、なんとか……！」 | 我慢 | 叫1 |
| [642](../../src/data/flavorCatalog.ts#L760) | R4・通常 | 「危なっ……今のは危なかった……！」 | 我慢 | 叫1 |
| [643](../../src/data/flavorCatalog.ts#L761) | R4・通常 | 「……まだ、耐えられる……！」 | 我慢 | 叫1 |
| [644](../../src/data/flavorCatalog.ts#L762) | R4・通常・上限未到達 | 「あっ……だめ、もうっ…」 | 我慢 | 叫1 |
| [650](../../src/data/flavorCatalog.ts#L768) | R5・Gagged | 「（……っ、耐えた……耐えたぞ……！）」 | 我慢 | 維持 |
| [651](../../src/data/flavorCatalog.ts#L769) | R5・Gagged | 「（……今のを耐えたあたし、偉すぎ……）」 | 我慢 | 維持 |
| [652](../../src/data/flavorCatalog.ts#L770) | R5・Gagged | 「（……もう一回は、無理かも……）」 | 我慢 | 柔1 |
| [658](../../src/data/flavorCatalog.ts#L776) | R5・通常 | 「……っ、耐えた……耐えたぞ……！」 | 我慢 | 叫1 |
| [659](../../src/data/flavorCatalog.ts#L777) | R5・通常 | 「……今のを耐えたあたし、偉すぎ……」 | 我慢 | 柔1 |
| [660](../../src/data/flavorCatalog.ts#L778) | R5・通常 | 「……もう一回は、無理かも……」 | 我慢 | 柔1 |
| [666](../../src/data/flavorCatalog.ts#L784) | R6・口共通 | 「（……え、あたし今の耐えたの……？）」 | 我慢 | 維持 |
| [667](../../src/data/flavorCatalog.ts#L785) | R6・口共通 | 「（……何も考えるな……何も考えるな……！）」 | 我慢 | 維持 |
| [668](../../src/data/flavorCatalog.ts#L786) | R6・口共通 | 「（……まだ……大丈夫……たぶん……）」 | 我慢 | 柔1 |
| [669](../../src/data/flavorCatalog.ts#L787) | R6・口共通 | 「（……お願い、ちょっと休ませて……）」 | 我慢 | 柔3 |
| [675](../../src/data/flavorCatalog.ts#L793) | R7・口共通 | 「（……うそ……耐えた……？）」 | 我慢 | 柔1 |
| [676](../../src/data/flavorCatalog.ts#L794) | R7・口共通 | 「（……頭、真っ白……）」 | 我慢 | 柔3 |
| [677](../../src/data/flavorCatalog.ts#L795) | R7・口共通 | 「（……もう、何も考えられない……）」 | 我慢 | 柔3 |
| [678](../../src/data/flavorCatalog.ts#L796) | R7・口共通 | 「（……あたし、頑張ったよね……？）」 | 我慢 | 維持 |

## 被快感　ランク1（20件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [684](../../src/data/flavorCatalog.ts#L802) | Gagged | 「（……っ）」 | 全７系統 | 柔1 |
| [685](../../src/data/flavorCatalog.ts#L803) | Gagged | 「（あっ…）」 | 興奮・一般 | 柔1 |
| [686](../../src/data/flavorCatalog.ts#L804) | Gagged | 「（んっ…）」 | 全７系統 | 柔1 |
| [687](../../src/data/flavorCatalog.ts#L805) | Gagged | 「（はっ…）」 | 息切れ・満身創痍 | 柔1 |
| [688](../../src/data/flavorCatalog.ts#L806) | Gagged | 「（……ん）」 | 満身創痍・一般 | 維持 |
| [689](../../src/data/flavorCatalog.ts#L807) | Gagged | 「（ぁ…）」 | 興奮・一般 | 柔1 |
| [690](../../src/data/flavorCatalog.ts#L808) | Gagged | 「（んん…）」 | 全７系統 | 柔1 |
| [691](../../src/data/flavorCatalog.ts#L809) | Gagged | 「（ひゃ…っ）」 | 一般 | 柔1 |
| [692](../../src/data/flavorCatalog.ts#L810) | Gagged | 「（お…っ）」 | 一般 | 柔1 |
| [693](../../src/data/flavorCatalog.ts#L811) | Gagged | 「（……あ）」 | 満身創痍・一般 | 維持 |
| [699](../../src/data/flavorCatalog.ts#L817) | 通常 | 「……っ」 | 全７系統 | 叫1 |
| [700](../../src/data/flavorCatalog.ts#L818) | 通常 | 「あっ…」 | 興奮・一般 | 叫1 |
| [701](../../src/data/flavorCatalog.ts#L819) | 通常 | 「んっ…」 | 全７系統 | 柔1 |
| [702](../../src/data/flavorCatalog.ts#L820) | 通常 | 「はっ…」 | 息切れ・満身創痍 | 叫1 |
| [703](../../src/data/flavorCatalog.ts#L821) | 通常 | 「……ん」 | 満身創痍・一般 | 維持 |
| [704](../../src/data/flavorCatalog.ts#L822) | 通常 | 「ぁ…」 | 興奮・一般 | 柔1 |
| [705](../../src/data/flavorCatalog.ts#L823) | 通常 | 「んん…」 | 全７系統 | 柔1 |
| [706](../../src/data/flavorCatalog.ts#L824) | 通常 | 「ひゃ…っ」 | 一般 | 叫1 |
| [707](../../src/data/flavorCatalog.ts#L825) | 通常 | 「お…っ」 | 一般 | 叫1 |
| [708](../../src/data/flavorCatalog.ts#L826) | 通常 | 「……あ」 | 満身創痍・一般 | 維持 |

## 被快感　ランク2（20件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [714](../../src/data/flavorCatalog.ts#L832) | Gagged | 「（あっ……んっ…）」 | 興奮・一般 | 柔1 |
| [715](../../src/data/flavorCatalog.ts#L833) | Gagged | 「（んっ……まって…）」 | 息切れ・一般 | 柔2 |
| [716](../../src/data/flavorCatalog.ts#L834) | Gagged | 「（はっ……きた…）」 | 興奮・一般 | 維持 |
| [717](../../src/data/flavorCatalog.ts#L835) | Gagged・敵行動のみ | 「（あっ、そこ……）」 | 渇望・興奮・一般 | 柔1 |
| [718](../../src/data/flavorCatalog.ts#L836) | Gagged | 「（んっ……気持ちいぃ…かも…）」 | 興奮 | 柔1 |
| [719](../../src/data/flavorCatalog.ts#L837) | Gagged | 「（はぁ……あっ…）」 | 息切れ・満身創痍 | 柔1 |
| [720](../../src/data/flavorCatalog.ts#L838) | Gagged | 「（ん……この感じっ…）」 | 興奮・一般 | 維持 |
| [721](../../src/data/flavorCatalog.ts#L839) | Gagged | 「（あっ……身体が…？）」 | 一般 | 柔1 |
| [722](../../src/data/flavorCatalog.ts#L840) | Gagged | 「（んん……あたしの身体…）」 | 満身創痍・一般 | 柔1 |
| [723](../../src/data/flavorCatalog.ts#L841) | Gagged | 「（はっ……だめかも…）」 | 息切れ・一般 | 柔2 |
| [729](../../src/data/flavorCatalog.ts#L847) | 通常 | 「あっ……んっ…」 | 興奮・一般 | 柔1 |
| [730](../../src/data/flavorCatalog.ts#L848) | 通常 | 「んっ……まって…」 | 息切れ・一般 | 柔2 |
| [731](../../src/data/flavorCatalog.ts#L849) | 通常 | 「はっ……きた…」 | 興奮・一般 | 柔1 |
| [732](../../src/data/flavorCatalog.ts#L850) | 通常・敵行動のみ | 「あっ、そこ……」 | 渇望・興奮・一般 | 柔1 |
| [733](../../src/data/flavorCatalog.ts#L851) | 通常 | 「んっ……気持ちいぃ…かも…」 | 興奮 | 柔1 |
| [734](../../src/data/flavorCatalog.ts#L852) | 通常 | 「はぁ……あっ…」 | 息切れ・満身創痍 | 柔1 |
| [735](../../src/data/flavorCatalog.ts#L853) | 通常 | 「ん……この感じっ…」 | 興奮・一般 | 柔1 |
| [736](../../src/data/flavorCatalog.ts#L854) | 通常 | 「あっ……身体が…？」 | 一般 | 叫1 |
| [737](../../src/data/flavorCatalog.ts#L855) | 通常 | 「んん……あたしの身体…」 | 満身創痍・一般 | 柔1 |
| [738](../../src/data/flavorCatalog.ts#L856) | 通常 | 「はっ……だめかも…」 | 息切れ・一般 | 柔2 |

## 被快感　ランク3（20件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [744](../../src/data/flavorCatalog.ts#L862) | Gagged | 「（あぁっ……すごい…）」 | 興奮・一般 | 柔1 |
| [745](../../src/data/flavorCatalog.ts#L863) | Gagged ※ | 「んっ……(膝が…震えて…)」 | 満身創痍・一般 | 柔2 |
| [746](../../src/data/flavorCatalog.ts#L864) | Gagged | 「（はっ……だめ、まだ…）」 | 息切れ・一般 | 柔2 |
| [747](../../src/data/flavorCatalog.ts#L865) | Gagged | 「（あっ……強いぃ…）」 | 地獄・息切れ・一般 | 柔1 |
| [748](../../src/data/flavorCatalog.ts#L866) | Gagged | 「（んんぁ……感じちゃう…）」 | 興奮 | 柔1 |
| [749](../../src/data/flavorCatalog.ts#L867) | Gagged ※ | 「はぁ……(頭がぼうっとする…)」 | 息切れ・満身創痍 | 柔2 |
| [750](../../src/data/flavorCatalog.ts#L868) | Gagged | 「（あっ♡ 待って…）」 | 息切れ・興奮・一般 | 柔1 |
| [751](../../src/data/flavorCatalog.ts#L869) | Gagged | 「（んっ……なんかキそう…）」 | 興奮・一般 | 維持 |
| [752](../../src/data/flavorCatalog.ts#L870) | Gagged | 「（だめ……イきそう…）」 | 息切れ・一般 | 柔2 |
| [753](../../src/data/flavorCatalog.ts#L871) | Gagged | 「（はっ……はっ……我慢っ…）」 | 息切れ | 柔2 |
| [759](../../src/data/flavorCatalog.ts#L877) | 通常 | 「あぁっ……すごい…」 | 興奮・一般 | 叫1 |
| [760](../../src/data/flavorCatalog.ts#L878) | 通常 | 「んっ……(膝が…震えて…)」 | 満身創痍・一般 | 柔2 |
| [761](../../src/data/flavorCatalog.ts#L879) | 通常 | 「はっ……だめ、まだ…」 | 息切れ・一般 | 叫1 |
| [762](../../src/data/flavorCatalog.ts#L880) | 通常 | 「あっ……強いぃ…」 | 地獄・息切れ・一般 | 叫1 |
| [763](../../src/data/flavorCatalog.ts#L881) | 通常 | 「んんぁ……感じちゃう…」 | 興奮 | 柔1 |
| [764](../../src/data/flavorCatalog.ts#L882) | 通常 | 「はぁ……(頭がぼうっとする…)」 | 息切れ・満身創痍 | 柔2 |
| [765](../../src/data/flavorCatalog.ts#L883) | 通常 | 「あっ♡ 待って…」 | 息切れ・興奮・一般 | 柔1 |
| [766](../../src/data/flavorCatalog.ts#L884) | 通常 | 「んっ……なんかキそう…」 | 興奮・一般 | 柔1 |
| [767](../../src/data/flavorCatalog.ts#L885) | 通常 | 「だめ……イきそう…」 | 息切れ・一般 | 叫1 |
| [768](../../src/data/flavorCatalog.ts#L886) | 通常 | 「はっ……はっ……我慢っ…」 | 息切れ | 叫1 |

## 被快感　ランク4（10件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [774](../../src/data/flavorCatalog.ts#L892) | Gagged | 「（あぁっ♡これ、ヤバい…！）」 | 興奮・一般 | 柔1 |
| [775](../../src/data/flavorCatalog.ts#L893) | Gagged | 「（んっ……おかしくなるぅ…）」 | 地獄・興奮 | 柔2 |
| [776](../../src/data/flavorCatalog.ts#L894) | Gagged | 「（はぁっ♡ こんな…すごいの…！）」 | 渇望・興奮 | 柔1 |
| [777](../../src/data/flavorCatalog.ts#L895) | Gagged | 「（あっ……だめ、もうっ…）」 | 息切れ・一般 | 柔2 |
| [778](../../src/data/flavorCatalog.ts#L896) | Gagged ※ | 「んんぁ～♡ (もう…力が入らない…)」 | 息切れ・満身創痍 | 柔3 |
| [784](../../src/data/flavorCatalog.ts#L902) | 通常 | 「あぁっ♡これ、ヤバい…！」 | 興奮・一般 | 叫1 |
| [785](../../src/data/flavorCatalog.ts#L903) | 通常 | 「んっ……おかしくなるぅ…」 | 地獄・興奮 | 柔2 |
| [786](../../src/data/flavorCatalog.ts#L904) | 通常 | 「はぁっ♡ こんな…すごいの…！」 | 渇望・興奮 | 叫1 |
| [787](../../src/data/flavorCatalog.ts#L905) | 通常 | 「あっ……だめ、もうっ…」 | 息切れ・一般 | 叫1 |
| [788](../../src/data/flavorCatalog.ts#L906) | 通常 | 「んんぁ～♡ (もう…力が入らない…)」 | 息切れ・満身創痍 | 柔3 |

## 被快感　ランク5（10件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [794](../../src/data/flavorCatalog.ts#L912) | Gagged | 「（あぁっ♡だめ、これ以上は…！）」 | 地獄・息切れ・一般 | 柔2 |
| [795](../../src/data/flavorCatalog.ts#L913) | Gagged | 「（んがぁ……強すぎる…！）」 | 地獄・息切れ・一般 | 柔2 |
| [796](../../src/data/flavorCatalog.ts#L914) | Gagged ※ | 「はぁっ♡ (体が震える…！)」 | 興奮・一般 | 叫1 |
| [797](../../src/data/flavorCatalog.ts#L915) | Gagged | 「（あぁ……我慢できない…！）」 | 満身創痍・興奮 | 柔2 |
| [798](../../src/data/flavorCatalog.ts#L916) | Gagged | 「（んんっ♡ 壊れそう…！）」 | 地獄 | 柔2 |
| [804](../../src/data/flavorCatalog.ts#L922) | 通常 | 「あぁっ♡だめ、これ以上は…！」 | 地獄・息切れ・一般 | 叫2 |
| [805](../../src/data/flavorCatalog.ts#L923) | 通常 | 「んがぁ……強すぎる…！」 | 地獄・息切れ・一般 | 叫2 |
| [806](../../src/data/flavorCatalog.ts#L924) | 通常 | 「はぁっ♡ (体が震える…！)」 | 興奮・一般 | 叫1 |
| [807](../../src/data/flavorCatalog.ts#L925) | 通常 | 「あぁ……我慢できない…！」 | 満身創痍・興奮 | 叫2 |
| [808](../../src/data/flavorCatalog.ts#L926) | 通常 | 「んんっ♡ 壊れそう…！」 | 地獄 | 叫2 |

## 被快感　ランク6（10件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [814](../../src/data/flavorCatalog.ts#L932) | Gagged | 「（あぁぁ♡ 苦しい……感じちゃう…！）」 | 息切れ・興奮 | 柔3 |
| [815](../../src/data/flavorCatalog.ts#L933) | Gagged | 「（かはっ……だめ、耐えられない…！）」 | 地獄・息切れ・満身創痍 | 柔2 |
| [816](../../src/data/flavorCatalog.ts#L934) | Gagged | 「（はぁぁ♡ 頭がバカになるぅ…！）」 | 渇望・興奮 | 柔3 |
| [817](../../src/data/flavorCatalog.ts#L935) | Gagged | 「（あぁ……止めて……こんなのすぐイっちゃう…！）」 | 息切れ・一般 | 柔3 |
| [818](../../src/data/flavorCatalog.ts#L936) | Gagged | 「（んはぁ♡ 息がっ、できないっ♡）」 | 拷問・地獄・息切れ | 柔2 |
| [824](../../src/data/flavorCatalog.ts#L942) | 通常 | 「あぁぁ♡ 苦しい……感じちゃう…！」 | 息切れ・興奮 | 叫2 |
| [825](../../src/data/flavorCatalog.ts#L943) | 通常 | 「かはっ……だめ、耐えられない…！」 | 地獄・息切れ・満身創痍 | 叫2 |
| [826](../../src/data/flavorCatalog.ts#L944) | 通常 | 「はぁぁ♡ 頭がバカになるぅ…！」 | 渇望・興奮 | 叫1 |
| [827](../../src/data/flavorCatalog.ts#L945) | 通常 | 「あぁ……止めて……こんなのすぐイっちゃう…！」 | 息切れ・一般 | 叫2 |
| [828](../../src/data/flavorCatalog.ts#L946) | 通常 | 「んはぁ♡ 息がっ、できないっ♡」 | 拷問・地獄・息切れ | 柔2 |

## 被快感　ランク7（10件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [834](../../src/data/flavorCatalog.ts#L952) | Gagged | 「（あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！）」 | 拷問・地獄・息切れ | 柔3 |
| [835](../../src/data/flavorCatalog.ts#L953) | Gagged | 「（ん゛がらだ……♡ 体がっ♡ しびれてるっ…！）」 | 満身創痍・一般 | 柔3 |
| [836](../../src/data/flavorCatalog.ts#L954) | Gagged | 「（はぁ゛ぁ♡♡♡ おかしくなる♡…！）」 | 地獄・渇望・興奮 | 柔3 |
| [837](../../src/data/flavorCatalog.ts#L955) | Gagged | 「（あ゛、あぁっ♡ もう、無理……！）」 | 拷問・地獄・息切れ | 柔3 |
| [838](../../src/data/flavorCatalog.ts#L956) | Gagged | 「（ん゛んっ♡何も考えられな゛い♡♡♡…！）」 | 満身創痍・興奮 | 柔3 |
| [843](../../src/data/flavorCatalog.ts#L961) | 通常 | 「あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！」 | 拷問・地獄・息切れ | 叫3 |
| [844](../../src/data/flavorCatalog.ts#L962) | 通常 | 「ん゛がらだ……♡ 体がっ♡ しびれてるっ…！」 | 満身創痍・一般 | 叫3 |
| [845](../../src/data/flavorCatalog.ts#L963) | 通常 | 「はぁ゛ぁ♡♡♡ おかしくなる♡…！」 | 地獄・渇望・興奮 | 叫2 |
| [846](../../src/data/flavorCatalog.ts#L964) | 通常 | 「あ゛、あぁっ♡ もう、無理……！」 | 拷問・地獄・息切れ | 叫2 |
| [847](../../src/data/flavorCatalog.ts#L965) | 通常 | 「ん゛んっ♡何も考えられな゛い♡♡♡…！」 | 満身創痍・興奮 | 叫3 |

## 初回絶頂（20件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [297](../../src/data/flavorCatalog.ts#L415) | Gagged | 「（……んっ……イく……っ！）」 | 息切れ・満身創痍・一般 | 柔1 |
| [298](../../src/data/flavorCatalog.ts#L416) | Gagged | 「（イっちゃう………………イくっ！）」 | 興奮・一般 | 柔1 |
| [299](../../src/data/flavorCatalog.ts#L417) | Gagged | 「（だめ…………っ！……イく♡）」 | 息切れ・興奮・一般 | 柔2 |
| [300](../../src/data/flavorCatalog.ts#L418) | Gagged | 「（イきます！……イっく！）」 | 一般 | 柔2 |
| [301](../../src/data/flavorCatalog.ts#L419) | Gagged | 「（イきそう……イく！）」 | 興奮 | 柔1 |
| [302](../../src/data/flavorCatalog.ts#L420) | Gagged | 「（ちょっと♡ 待って♡ イくっ！）」 | 息切れ | 柔2 |
| [303](../../src/data/flavorCatalog.ts#L421) | Gagged | 「（ヤバっ……イくっ……んんっ♡！）」 | 興奮・一般 | 柔2 |
| [304](../../src/data/flavorCatalog.ts#L422) | Gagged | 「（イくっ！……っ……はぁ……♡ はぁ……♡！）」 | 息切れ・満身創痍・興奮 | 柔3 |
| [305](../../src/data/flavorCatalog.ts#L423) | Gagged | 「（んっ、～ぁ～～～っ♡）」 | 渇望・興奮・一般 | 柔2 |
| [306](../../src/data/flavorCatalog.ts#L424) | Gagged | 「（あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡）」 | 渇望・興奮 | 柔3 |
| [311](../../src/data/flavorCatalog.ts#L429) | 通常 | 「……んっ……イく……っ！」 | 息切れ・満身創痍・一般 | 叫1 |
| [312](../../src/data/flavorCatalog.ts#L430) | 通常 | 「イっちゃう………………イくっ！」 | 興奮・一般 | 叫1 |
| [313](../../src/data/flavorCatalog.ts#L431) | 通常 | 「だめ…………っ！……イく♡」 | 息切れ・興奮・一般 | 叫1 |
| [314](../../src/data/flavorCatalog.ts#L432) | 通常 | 「イきます！……イっく！」 | 一般 | 叫2 |
| [315](../../src/data/flavorCatalog.ts#L433) | 通常 | 「イきそう……イく！」 | 興奮 | 叫1 |
| [316](../../src/data/flavorCatalog.ts#L434) | 通常 | 「ちょっと♡ 待って♡ イくっ！」 | 息切れ | 叫2 |
| [317](../../src/data/flavorCatalog.ts#L435) | 通常 | 「ヤバっ……イくっ……んんっ♡！」 | 興奮・一般 | 叫1 |
| [318](../../src/data/flavorCatalog.ts#L436) | 通常 | 「イくっ！……っ……はぁ……♡ はぁ……♡！」 | 息切れ・満身創痍・興奮 | 叫1 |
| [319](../../src/data/flavorCatalog.ts#L437) | 通常 | 「んっ、～ぁ～～～っ♡」 | 渇望・興奮・一般 | 柔2 |
| [320](../../src/data/flavorCatalog.ts#L438) | 通常 | 「あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡」 | 渇望・興奮 | 叫2 |

## 連続絶頂　点滅4回（16件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [331](../../src/data/flavorCatalog.ts#L449) | Gagged | 「（ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！）」 | 息切れ・一般 | 柔2 |
| [332](../../src/data/flavorCatalog.ts#L450) | Gagged | 「（んっ……また、キちゃう～～♡♡！）」 | 渇望・興奮・一般 | 柔2 |
| [333](../../src/data/flavorCatalog.ts#L451) | Gagged | 「（待って……♡ まだ戻れてないのに……！）」 | 息切れ・満身創痍 | 柔2 |
| [334](../../src/data/flavorCatalog.ts#L452) | Gagged | 「（だめ……♡♡ もう次が……！ ……ぃぐぅ！♡）」 | 息切れ・一般 | 柔3 |
| [335](../../src/data/flavorCatalog.ts#L453) | Gagged | 「（はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)）」 | 息切れ | 柔3 |
| [336](../../src/data/flavorCatalog.ts#L454) | Gagged | 「（また♡ 上がってくる……♡ 何度も……！）」 | 渇望・興奮 | 柔2 |
| [337](../../src/data/flavorCatalog.ts#L455) | Gagged | 「（んん……♡♡ またイくっ……！）」 | 渇望・興奮・一般 | 柔1 |
| [338](../../src/data/flavorCatalog.ts#L456) | Gagged | 「（から、だが……まだ落ち着いてないのに……！）」 | 息切れ・満身創痍 | 柔2 |
| [344](../../src/data/flavorCatalog.ts#L462) | 通常 | 「ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！」 | 息切れ・一般 | 叫2 |
| [345](../../src/data/flavorCatalog.ts#L463) | 通常 | 「んっ……また、キちゃう～～♡♡！」 | 渇望・興奮・一般 | 叫2 |
| [346](../../src/data/flavorCatalog.ts#L464) | 通常 | 「待って……♡ まだ戻れてないのに……！」 | 息切れ・満身創痍 | 叫1 |
| [347](../../src/data/flavorCatalog.ts#L465) | 通常 | 「だめ……♡♡ もう次が……！ ……ぃぐぅ！♡」 | 息切れ・一般 | 叫2 |
| [348](../../src/data/flavorCatalog.ts#L466) | 通常 | 「はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)」 | 息切れ | 柔2 |
| [349](../../src/data/flavorCatalog.ts#L467) | 通常 | 「また♡ 上がってくる……♡ 何度も……！」 | 渇望・興奮 | 叫1 |
| [350](../../src/data/flavorCatalog.ts#L468) | 通常 | 「んん……♡♡ またイくっ……！」 | 渇望・興奮・一般 | 叫1 |
| [351](../../src/data/flavorCatalog.ts#L469) | 通常 | 「から、だが……まだ落ち着いてないのに……！」 | 息切れ・満身創痍 | 叫1 |

## 連続絶頂　点滅3回（16件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [357](../../src/data/flavorCatalog.ts#L475) | Gagged | 「（また……♡ また……♡♡！ 止められない……！）」 | 興奮・一般 | 柔2 |
| [358](../../src/data/flavorCatalog.ts#L476) | Gagged | 「（んっ……頭がぼうっとする……！）」 | 息切れ・満身創痍・興奮 | 柔1 |
| [359](../../src/data/flavorCatalog.ts#L477) | Gagged | 「（だめ♡、だめ～～！！♡♡ ……理性が……！）」 | 息切れ・一般 | 柔3 |
| [360](../../src/data/flavorCatalog.ts#L478) | Gagged | 「（今イったのに……なんでまた……♡！）」 | 息切れ・一般 | 柔1 |
| [361](../../src/data/flavorCatalog.ts#L479) | Gagged | 「（はぁっ……っぐ♡♡♡ 休ませてくれない……！）」 | 地獄・息切れ | 柔3 |
| [362](../../src/data/flavorCatalog.ts#L480) | Gagged | 「（んんぁ……♡♡ もう次のすごいのが……♡！）」 | 渇望・興奮 | 柔2 |
| [363](../../src/data/flavorCatalog.ts#L481) | Gagged | 「（♡♡っ！！(どこでイき終わったのか分からない……！)）」 | 地獄・息切れ | 柔3 |
| [364](../../src/data/flavorCatalog.ts#L482) | Gagged | 「（あっ……♡ またイく……♡ っまた……♡♡！）」 | 渇望・興奮・一般 | 柔2 |
| [370](../../src/data/flavorCatalog.ts#L488) | 通常 | 「また……♡ また……♡♡！ 止められない……！」 | 興奮・一般 | 叫2 |
| [371](../../src/data/flavorCatalog.ts#L489) | 通常 | 「んっ……頭がぼうっとする……！」 | 息切れ・満身創痍・興奮 | 柔1 |
| [372](../../src/data/flavorCatalog.ts#L490) | 通常 | 「だめ♡、だめ～～！！♡♡ ……理性が……！」 | 息切れ・一般 | 叫2 |
| [373](../../src/data/flavorCatalog.ts#L491) | 通常 | 「今イったのに……なんでまた……♡！」 | 息切れ・一般 | 叫1 |
| [374](../../src/data/flavorCatalog.ts#L492) | 通常 | 「はぁっ……っぐ♡♡♡ 休ませてくれない……！」 | 地獄・息切れ | 柔2 |
| [375](../../src/data/flavorCatalog.ts#L493) | 通常 | 「んんぁ……♡♡ もう次のすごいのが……♡！」 | 渇望・興奮 | 叫1 |
| [376](../../src/data/flavorCatalog.ts#L494) | 通常 | 「♡♡っ！！(どこでイき終わったのか分からない……！)」 | 地獄・息切れ | 叫2 |
| [377](../../src/data/flavorCatalog.ts#L495) | 通常 | 「あっ……♡ またイく……♡ っまた……♡♡！」 | 渇望・興奮・一般 | 叫2 |

## 連続絶頂　点滅2回（16件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [383](../../src/data/flavorCatalog.ts#L501) | Gagged | 「（あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！）」 | 息切れ・一般 | 柔3 |
| [384](../../src/data/flavorCatalog.ts#L502) | Gagged | 「（ん♡がぁ♡♡……また飛んじゃう……！）」 | 地獄 | 柔2 |
| [385](../../src/data/flavorCatalog.ts#L503) | Gagged | 「（ぁ…ぁ……イってるっ……なにも考えられない……♡！）」 | 息切れ・満身創痍・興奮 | 柔3 |
| [386](../../src/data/flavorCatalog.ts#L504) | Gagged | 「（はぁっ……♡ また……堕ちる……♡♡！）」 | 渇望・興奮 | 柔3 |
| [387](../../src/data/flavorCatalog.ts#L505) | Gagged | 「（またなのっ……息も……またイく……！）」 | 息切れ | 柔3 |
| [388](../../src/data/flavorCatalog.ts#L506) | Gagged | 「（あぁっ……体が勝手に……♡♡♡♡！）」 | 渇望・興奮・一般 | 柔2 |
| [389](../../src/data/flavorCatalog.ts#L507) | Gagged | 「（んんっ……♡♡ 戻ってこられない……！）」 | 地獄・息切れ・満身創痍 | 柔3 |
| [390](../../src/data/flavorCatalog.ts#L508) | Gagged | 「（また♡、また♡、っまた……♡♡ イぐ……！）」 | 渇望・興奮 | 柔3 |
| [396](../../src/data/flavorCatalog.ts#L514) | 通常 | 「あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！」 | 息切れ・一般 | 叫2 |
| [397](../../src/data/flavorCatalog.ts#L515) | 通常 | 「ん♡がぁ♡♡……また飛んじゃう……！」 | 地獄 | 叫2 |
| [398](../../src/data/flavorCatalog.ts#L516) | 通常 | 「ぁ…ぁ……イってるっ……なにも考えられない……♡！」 | 息切れ・満身創痍・興奮 | 柔3 |
| [399](../../src/data/flavorCatalog.ts#L517) | 通常 | 「はぁっ……♡ また……堕ちる……♡♡！」 | 渇望・興奮 | 柔2 |
| [400](../../src/data/flavorCatalog.ts#L518) | 通常 | 「またなのっ……息も……またイく……！」 | 息切れ | 叫2 |
| [401](../../src/data/flavorCatalog.ts#L519) | 通常 | 「あぁっ……体が勝手に……♡♡♡♡！」 | 渇望・興奮・一般 | 叫2 |
| [402](../../src/data/flavorCatalog.ts#L520) | 通常 | 「んんっ……♡♡ 戻ってこられない……！」 | 地獄・息切れ・満身創痍 | 叫2 |
| [403](../../src/data/flavorCatalog.ts#L521) | 通常 | 「また♡、また♡、っまた……♡♡ イぐ……！」 | 渇望・興奮 | 叫2 |

## 連続絶頂　点滅1回（18件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [409](../../src/data/flavorCatalog.ts#L527) | Gagged | 「（あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！）」 | 地獄・息切れ | 柔3 |
| [410](../../src/data/flavorCatalog.ts#L528) | Gagged | 「（んが♡ぁ゛♡……イくのが止まらない……♡！）」 | 地獄 | 柔3 |
| [411](../../src/data/flavorCatalog.ts#L529) | Gagged | 「（はぁ゛……くるしいっ♡ ……もう…おかしく……♡！）」 | 拷問・地獄・息切れ・満身創痍 | 柔3 |
| [412](../../src/data/flavorCatalog.ts#L530) | Gagged | 「（また♡、また♡、っまた……♡♡ イぐ……！）」 | 渇望・興奮・一般 | 柔3 |
| [413](../../src/data/flavorCatalog.ts#L531) | Gagged | 「（あ゛……あぁ～～……壊れる……♡！）」 | 拷問・地獄 | 柔3 |
| [414](../../src/data/flavorCatalog.ts#L532) | Gagged | 「（ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)）」 | 地獄・一般 | 柔3 |
| [415](../../src/data/flavorCatalog.ts#L533) | Gagged | 「（イぐ♡……イぐ♡♡……戻れない……♡！）」 | 地獄・息切れ | 柔3 |
| [416](../../src/data/flavorCatalog.ts#L534) | Gagged | 「（あぁ゛……ずっとイっでるぅ……♡♡♡！）」 | 渇望・興奮 | 柔3 |
| [417](../../src/data/flavorCatalog.ts#L535) | Gagged | 「（……っ♡！ またイく……♡ ……っ♡♡♡！！）」 | 渇望・興奮・一般 | 柔3 |
| [423](../../src/data/flavorCatalog.ts#L541) | 通常 | 「あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！」 | 地獄・息切れ | 叫3 |
| [424](../../src/data/flavorCatalog.ts#L542) | 通常 | 「んが♡ぁ゛♡……イくのが止まらない……♡！」 | 地獄 | 叫3 |
| [425](../../src/data/flavorCatalog.ts#L543) | 通常 | 「はぁ゛……くるしいっ♡ ……もう…おかしく……♡！」 | 拷問・地獄・息切れ・満身創痍 | 柔3 |
| [426](../../src/data/flavorCatalog.ts#L544) | 通常 | 「また♡、また♡、っまた……♡♡ イぐ……！」 | 渇望・興奮・一般 | 叫2 |
| [427](../../src/data/flavorCatalog.ts#L545) | 通常 | 「あ゛……あぁ～～……壊れる……♡！」 | 拷問・地獄 | 叫3 |
| [428](../../src/data/flavorCatalog.ts#L546) | 通常 | 「ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)」 | 地獄・一般 | 叫3 |
| [429](../../src/data/flavorCatalog.ts#L547) | 通常 | 「イぐ♡……イぐ♡♡……戻れない……♡！」 | 地獄・息切れ | 叫2 |
| [430](../../src/data/flavorCatalog.ts#L548) | 通常 | 「あぁ゛……ずっとイっでるぅ……♡♡♡！」 | 渇望・興奮 | 叫3 |
| [431](../../src/data/flavorCatalog.ts#L549) | 通常 | 「……っ♡！ またイく……♡ ……っ♡♡♡！！」 | 渇望・興奮・一般 | 叫3 |

## 連続絶頂　一括（24件）

| 番号 | 元の条件 | 原文 | 提案条件 | 前回の輪郭 |
|---|---|---|---|---|
| [437](../../src/data/flavorCatalog.ts#L555) | Gagged | 「（お゛お゛おぉ゛ぉ♡♡♡♡）」 | 拷問・地獄 | 柔3 |
| [438](../../src/data/flavorCatalog.ts#L556) | Gagged | 「（……っ♡！……っ♡♡♡！！）」 | 全７系統 | 柔3 |
| [439](../../src/data/flavorCatalog.ts#L557) | Gagged | 「（……うっ♡！あぁ～ …………っううっ♡♡♡！！）」 | 地獄・息切れ・満身創痍 | 柔3 |
| [440](../../src/data/flavorCatalog.ts#L558) | Gagged | 「（ぅ゛っ～～～ぁ～～♡♡♡）」 | 地獄・興奮 | 柔3 |
| [441](../../src/data/flavorCatalog.ts#L559) | Gagged | 「（壊れる……♡ 壊れるっ……♡♡）」 | 拷問・地獄 | 柔3 |
| [442](../../src/data/flavorCatalog.ts#L560) | Gagged | 「（もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！）」 | 拷問・地獄・息切れ | 柔3 |
| [443](../../src/data/flavorCatalog.ts#L561) | Gagged | 「（助げでっ♡！ もう無理ぃ……♡♡）」 | 拷問 | 柔3 |
| [444](../../src/data/flavorCatalog.ts#L562) | Gagged | 「（あ゛ぁ♡♡ あ、ぁあ♡♡）」 | 渇望・興奮 | 柔3 |
| [445](../../src/data/flavorCatalog.ts#L563) | Gagged | 「（ん゛ん゛♡♡♡ ……っ♡！）」 | 全７系統 | 柔3 |
| [446](../../src/data/flavorCatalog.ts#L564) | Gagged | 「（イっだ……♡ もぅイっだのに……♡♡ また……♡）」 | 地獄・息切れ | 柔2 |
| [447](../../src/data/flavorCatalog.ts#L565) | Gagged | 「（はぁ゛♡♡ だめ……だめぇ……♡♡）」 | 地獄・息切れ | 柔3 |
| [448](../../src/data/flavorCatalog.ts#L566) | Gagged | 「（あぁ゛ぁ♡♡♡ 戻れな゛い♡）」 | 地獄 | 柔3 |
| [454](../../src/data/flavorCatalog.ts#L572) | 通常 | 「お゛お゛おぉ゛ぉ♡♡♡♡」 | 拷問・地獄 | 叫3 |
| [455](../../src/data/flavorCatalog.ts#L573) | 通常 | 「……っ♡！……っ♡♡♡！！」 | 全７系統 | 叫3 |
| [456](../../src/data/flavorCatalog.ts#L574) | 通常 | 「……うっ♡！あぁ～ …………っううっ♡♡♡！！」 | 地獄・息切れ・満身創痍 | 叫3 |
| [457](../../src/data/flavorCatalog.ts#L575) | 通常 | 「ぅ゛っ～～～ぁ～～♡♡♡」 | 地獄・興奮 | 叫3 |
| [458](../../src/data/flavorCatalog.ts#L576) | 通常 | 「壊れる……♡ 壊れるっ……♡♡」 | 拷問・地獄 | 叫2 |
| [459](../../src/data/flavorCatalog.ts#L577) | 通常 | 「もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！」 | 拷問・地獄・息切れ | 叫2 |
| [460](../../src/data/flavorCatalog.ts#L578) | 通常 | 「助げでっ♡！ もう無理ぃ……♡♡」 | 拷問 | 叫2 |
| [461](../../src/data/flavorCatalog.ts#L579) | 通常 | 「あ゛ぁ♡♡ あ、ぁあ♡♡」 | 渇望・興奮 | 叫3 |
| [462](../../src/data/flavorCatalog.ts#L580) | 通常 | 「ん゛ん゛♡♡♡ ……っ♡！」 | 全７系統 | 叫2 |
| [463](../../src/data/flavorCatalog.ts#L581) | 通常 | 「イっだ……♡ もぅイっだのに……♡♡ また……♡」 | 地獄・息切れ | 柔2 |
| [464](../../src/data/flavorCatalog.ts#L582) | 通常 | 「はぁ゛♡♡ だめ……だめぇ……♡♡」 | 地獄・息切れ | 柔3 |
| [465](../../src/data/flavorCatalog.ts#L583) | 通常 | 「あぁ゛ぁ♡♡♡ 戻れな゛い♡」 | 地獄 | 柔3 |
