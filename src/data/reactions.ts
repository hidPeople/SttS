import type { ReactionBubble, ReactionRoute, ReactionRule, ReactionTable } from '../models/types';
import { text as l } from '../models/localization';

import type { ReactionShapes } from '../models/reactionShape';

export const REACTION_UI = {
  thoughtLeadMs: 190, // 思考の小丸 → 中丸 → 本体。台詞も同じ時間待つ。
  touchMs: 3000,
  idleMs: 15000,
  idleIntensityBelow: 22,
  fontSize: 20,
  verticalJa: true,
  linkTouches: true, // 同じ枠・同じ発話形式でタッチが重なったら、直近の2件を連結
  left: 258, // 部位未設定時の本体左端。改行幅の基準にも使用。
  cardGap: 16,
  touchGap: 4, // 部位の円の右端から、丸・しっぽを含む輪郭までの間隔（px）。負で重ねる。
  enemyLimit: true, // 右端をログ右端から、最も左の生存敵のスプライト左端に変更。
  thoughtFollow: 100, // M方向への自動追尾（%）。各形状の follow があれば優先
  speechFollow: 100,
  thoughtTransparency: 0, // 思考の枠・しっぽ・装飾の透明度（%）。0で不透明、100で非表示。形状ごとの transparency を優先
  speechTransparency: 0, // 台詞の枠・しっぽ・装飾の透明度（%）
  thoughtTextTransparency: 0, // 思考の文字の透明度（%）。形状ごとの textTransparency を優先
  speechTextTransparency: 0, // 台詞の文字の透明度（%）
  thoughtLength: 100, // 思考の2区間全体の長さ（%）
  bodyToMiddle: 28, // 本体基準から中丸の中心まで（px）
  middleToSmall: 22, // 中丸と小丸の中心間（px）
  speechLength: 34, // 台詞の基準長（px）。各デザインの元の長さに対して34からの差分を加算。
  touchHeartFrom: 3,
  head: 'cloud' as ReactionBubble,
  body: 'milk' as ReactionBubble,
  repeated: 'heart' as ReactionBubble,
};

// Empty overrides retain the original artwork and text-dependent proportions.
export const REACTION_SHAPES: ReactionShapes = {
  cloud: { thought: { swell: 8, dots: [{ radius: 6.4, x: 44.4, y: 15, aspect: 1, delay: 0 }, { radius: 10.5, x: 66.5, y: 5, aspect: 1, delay: 50 }] }, speech: { upper: -10, lower: 15 }, cry: {} },
  wing: { thought: { swell: 9, height: -3, dots: [{ radius: 6.4, x: 42.4, y: 15, aspect: 1, delay: 0 }, { radius: 10.5, x: 65.5, y: 5, aspect: 1, delay: 50 }] }, speech: { height: -6 }, cry: {} },
  milk: { thought: {}, speech: { upper: -10, lower: 15 }, cry: {} },
  heart: { thought: { height: -8, textX: 0, textY: 3, dots: [{ radius: 6.4, x: 47.4, y: 15, aspect: 1, delay: 0 }, { radius: 10.5, x: 70.5, y: 5, aspect: 1, delay: 50 }] }, speech: { height: -8, width: -12 }, cry: {} },
  honey: { thought: { height: -6 }, speech: { height: -4 }, cry: {} },
  memo: { thought: {}, speech: {}, cry: {} },
  pant: { thought: { height: -6, swell: 9 }, speech: { upper: -10 }, cry: {} },
  dizzy: { thought: { height: -5 }, speech: { height: -3 }, cry: {} },
  pulse: { thought: { height: -3 }, speech: {}, cry: {} },
  splash: { thought: {}, speech: {}, cry: {} },
  avalanche: { thought: {}, speech: {}, cry: {} },
  breach: { thought: {}, speech: {}, cry: {} },
  overload: { thought: {}, speech: {}, cry: {} },
  rupture: { thought: {}, speech: {}, cry: {} },
  bleed: { thought: {}, speech: {}, cry: {} },
  nectar: { thought: {}, speech: {}, cry: {} },
  burst: { thought: {}, speech: {}, cry: {} },
  gasp: { thought: {}, speech: {}, cry: {} },
};

export const SILENT_REACTION: ReactionRule = { bubble: 'dizzy', quotes: [l('(...)', '（…………。）')] };
export const NO_SPEECH: ReactionRule = { bubble: 'pant', quotes: [l('(...)', '（……。）')] };

// 最初に一致する経路を使用。その中の表を左から順に調べる。
export const REACTION_ROUTES: ReactionRoute[] = [
  { when: ['remedy', 'selfEp'], tables: ['exhaustion', 'remedy'] },
  { when: ['remedy', 'escape'], tables: ['escape'] },
  { when: ['remedy'], tables: ['focus'] },
  { when: ['enemyHp'], tables: ['damage'] },
  { when: ['enemyEp', 'selfEp'], tables: ['exhaustion', 'craving', 'bothEp'] },
  { when: ['enemyEp'], tables: ['enemyEp'] },
  { when: ['selfEp'], tables: ['exhaustion', 'craving', 'selfEp'] },
  { when: ['utility', 'hold'], tables: ['hold'] },
  { when: ['utility', 'charm'], tables: ['charm'] },
  { when: ['utility'], tables: ['utility'] },
  { when: ['physiology'], tables: ['physiology'] },
  { when: ['charm'], tables: ['charm'] },
  { when: [], tables: ['utility'] },
];

// 各表の先頭から一致する行を選ぶ。idle は全行、portrait は同じ優先度の行をまとめて抽選。
export const REACTION_TABLES: Record<ReactionTable, ReactionRule[]> = {
  idle: [
    {
      bubble: 'memo',
      quotes: [
        l('(What’s this...? Hold Ctrl to speed things up...?)', '（なになに…？Ctrlキーで 演出速度UP……？）'),
        l('(My god can do all sorts of things! Even turn back time, maybe?)', '（淫神様って色々できるんだって！時間も操れちゃったりして？）'),
        l('(Even if I lose, my god will rescue me again! That’s a relief.)', '（もし負けちゃっても、淫神様がまた助けてくれるらしい！ちょっと安心。）'),
      ],
    },
    {
      bubble: 'cloud',
      quotes: [
        l('(Sometimes I feel a touch... What is that?)', '（たまに触られてる感じするんだけど、あれってなんだろ？）'),
        l('(I feel like I could do anything right now!)', '（あたし、今なら何でもできそう！）'),
        l('(Power’s welling up... Wait till everyone hears about this!)', '（力が湧いてくる……ここを出たらみんなに　自慢しなきゃっ！）'),
        l('"Hey, my god... Are you there?"', '「ねぇ、淫神様……いる？」'),
        l('"What should I do next?"', '「次はなにを すればいいの？」'),
        l('"Where does that pink smoke come from?"', '「そのピンクの煙って どこから出してるの？」'),
      ],
    },
    {
      bubble: 'milk',
      quotes: [
        l('(If only I could stop that constant ache in my womb...)', '（ずっと子宮が疼くのだけ何とかならないかな……）'),
      ],
    },
  ],
  portrait: [
    {
      when: ['Battered'],
      bubble: 'pulse',
      quotes: [
        l('(...)', '（……。）'),
      ],
    },
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        l('"My god♡♡"', '「淫神さまぁ♡♡」'),
        l('"Hey♡♡... I want to come♡"', '「ねぇ♡♡…イきたい♡」'),
        l('"Hurry, let me come!♡♡"', '「早くイかせてよお！♡♡」'),
        l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）'),
        l('(Ruin me♡♡)', '（めちゃくちゃにして♡♡）'),
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'heart',
      quotes: [
        l('"My god♡"', '「淫神さまぁ♡」'),
        l('"...Nnh♡"', '「……んっ♡」'),
        l('"That mark... It’s too much♡"', '「淫紋…やばいよぉ♡」'),
        l('(Oh no... I feel so strange...♡♡)', '（ダメ…変な気分……♡♡）'),
        l('(You got me into this, take responsibility♡♡)', '（こんなにした 責任取ってよぉ♡♡）'),
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'dizzy',
      quotes: [
        l('(Hah... Hah...)', '（はぁ…、はぁ…。）'),
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        l('(Hah...♡ Hah...♡)', '（はぁ…♡ はぁ…♡）'),
      ],
    },
    {
      when: ['Gagged'],
      bubble: 'pant',
      quotes: [
        l('"Mmph..."', '「うぐぅ…」'),
        l('(Nnngh...)', '（んんっ……）'),
      ],
    },
    {
      bubble: 'cloud',
      quotes: [
        l('"Are you... looking at me?"', '「もしかして……こっち見てる？」'),
        l('"Hehe..."', '「えへへ…」'),
        l('"What’s going to happen next...?"', '「これからどう なっちゃうんだろ…」'),
        l('(Hm?)', '（んっ？）'),
        l('(Something up...?)', '（なんか……？）'),
      ],
    },
  ],
  blocked: [
    {
      when: ['energy', 'paidAftershocks'],
      bubble: 'honey',
      quotes: [
        l('"I can’t move... I’m at my limit♡"', '「もう動けない……限界っ♡」'),
        l('"Too many times... I can’t breathe..."', '「イきすぎて息が……無理ぃ」'),
      ],
      gagged: [
        l('(It hurts... I can’t move anymore...)', '（苦しいっ…もう動けない……）'),
      ],
    },
    {
      when: ['energy', 'Gagged'],
      bubble: 'dizzy',
      quotes: [
        l('(I can’t move!)', '（もうっ動けないっ）'),
        l('(I can’t breathe... Wait a second...)', '（息が苦しくて…ちょっと待って…）'),
      ],
    },
    {
      when: ['energy', 'peakedThisTurn'],
      bubble: 'dizzy',
      quotes: [
        l('"Wait... Let me rest...!"', '「ちょっと…休ませて…！」'),
        l('(I just came... I can’t...)', '（イったばっかりで無理ぃ…）'),
      ],
    },
    {
      when: ['energy'],
      bubble: 'dizzy',
      quotes: [
        l('"I can’t move anymore!"', '「もう動けないよっ！」'),
        l('(I’m a little tired...)', '（ちょっと疲れちゃった…）'),
      ],
    },
    {
      when: ['cravingLock'],
      bubble: 'honey',
      quotes: [
        l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）'),
        l('"Hurry, let me come!♡♡"', '「早くイかせてよお！♡♡」'),
      ],
      gagged: [
        l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）'),
        l('"Hurry, let me come!♡♡"', '「早くイかせてよお！♡♡」'),
      ],
    },
    {
      when: ['boundLock'],
      bubble: 'honey',
      quotes: [
        l('"Help... I can’t move..."', '「助けて……動けないよ……」'),
        l('"Do something about this!"', '「これ！何とかしてっ！」'),
      ],
      gagged: [
        l('(Help... I can’t move...)', '（助けて……動けないよ……）'),
        l('(I can’t move! Or breathe...)', '（動けないっ！息ももう……）'),
      ],
    },
    {
      when: ['mouthLock'],
      bubble: 'dizzy',
      quotes: [
        l('(I can’t! My mouth’s blocked...)', '（無理！口が塞がってて……）'),
      ],
    },
    {
      when: ['connectionLock'],
      bubble: 'pant',
      quotes: [
        l('(Maybe I can’t do that?)', '（ちょっと無理そうかも？）'),
        l('(I can’t reach!)', '（届かないっ！）'),
      ],
    },
    {
      when: ['arousalLock'],
      bubble: 'pant',
      quotes: [
        l('(I wouldn’t do that!)', '（あたしそんなこと しないよ！）'),
      ],
    },
    {
      bubble: 'pant',
      quotes: [
        l('(...)', '（……。）'),
      ],
    },
  ],
  exhaustion: [
    {
      when: ['MultipleOrgasmsTorture'],
      bubble: 'pulse',
      quotes: [
        l('"No!! I’m breaking♡♡!!"', '「無理！！もうだめ、壊゛れるっ♡♡！！」'),
        l('"No more♡! I can’t come again♡♡!!"', '「もう無理♡！これ以上イぐの無理っ♡♡！！」'),
        l('"Please stop♡ It hurts to come♡♡"', '「もう許しでぇ♡ イぐの辛いぃ♡♡」'),
      ],
      gagged: [
        l('(No more♡! I can’t come again♡♡!!)', '（もう無理♡！これ以上イけない♡♡！！）'),
        l('(Please stop♡ I can’t breathe♡♡)', '（もう許してぇ♡ 息が、苦しいっ♡♡）'),
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        l('"I already came! I did♡♡"', '「もうイった！イったってば♡♡」'),
        l('"Please♡ It hurts right after♡♡"', '「お願い♡ イった ばっかりは辛いの♡♡」'),
        l('"Enough♡! I can’t take any more!"', '「もう無理♡！これ以上は無理です！」'),
        l('"No, please...♡♡"', '「ダメ、許してぇ…♡♡」'),
        l('(I don’t want to come again...♡)', '（もうイきたく ないよぉ……♡）'),
      ],
      gagged: [
        l('(No more♡! I can’t...!)', '（もう無理♡！これ以上は……！）'),
        l('(I don’t want to come again...♡)', '（もうイきたく ないよぉ……♡）'),
      ],
    },
    {
      when: ['Battered'],
      bubble: 'pulse',
      quotes: [
        l('"Stop... It’s too much..."', '「やめてっ……きつい…」'),
        l('(Like this? In my condition...?)', '（こんな状態でそんなの……）'),
        l('(Wait... I’m hurting...)', '（ちょっと…あたし今辛くて…）'),
      ],
      gagged: [
        l('"Mmph... (I can’t)"', '「むぐぅ…(できないよぉ)」'),
        l('(Like this? In my condition...?)', '（こんな状態でそんなの……）'),
        l('(My breath... I can’t... Not now...)', '（息が…今は……無理ぃ）'),
      ],
    },
  ],
  craving: [
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        l('"Let’s do that! Hurry♡♡"', '「それしよ！早くぅ♡♡」'),
        l('"I want to come♡ So badly♡♡"', '「イきたい♡イきたいイきたい♡♡」'),
      ],
      gagged: [
        l('(Hurry...♡ Let me do it...♡♡)', '（早くぅ…♡ 早くやらせて……♡♡）'),
        l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）'),
      ],
    },
  ],
  remedy: [
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        l('"Hurry♡♡ Put it back in after♡♡"', '「早くぅ♡♡ 抜いたらまた入れるのぉ♡♡」'),
        l('"I want to come♡ So badly♡♡"', '「イきたい♡イきたいイきたい♡♡」'),
      ],
      gagged: [
        l('(Hurry...♡ Let me do it...♡♡)', '（早くぅ…♡ 早くやらせて……♡♡）'),
        l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）'),
      ],
    },
    {
      when: ['Frustrated'],
      bubble: 'heart',
      quotes: [
        l('"But I want to feel more♡"', '「もっと感じたいのにぃ♡」'),
        l('"Okay?♡ I’m doing it!"', '「いいよね？♡ やっちゃうよ！」'),
      ],
      gagged: [
        l('(Will that... make the feeling go away...?)', '（これしたら……気持ちいの 終わっちゃうのかな…）'),
        l('(This might feel good too...)', '（これも気持ちよさそう……）'),
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Do I... have to?"', '「やらなきゃ…ダメ？」'),
        l('"I’m fine, really!♡"', '「別に！大丈夫だけどねっ？♡」'),
      ],
      gagged: [
        l('(It hurts... I have to do something...)', '（苦しい……何とかしなくちゃ…）'),
      ],
    },
    {
      bubble: 'pant',
      quotes: [
        l('"Focus! I have to do something..."', '「集中して！なんとかしないと……」'),
        l('(Hang on... First, this...)', '（耐えるのよ…まずはこれを……）'),
      ],
    },
  ],
  escape: [
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        l('"Focus! I came too much to get away♡♡"', '「集中しなきゃ！イきすぎて逃げられない♡♡」'),
        l('"No more♡! I have to escape!"', '「もう無理♡！逃げないと！」'),
        l('(Get away♡! I can’t take more...!)', '（逃げなきゃ♡！これ以上は……！）'),
        l('(I have to escape... I don’t want to come again!♡)', '（逃げないと…もうイきたくない！♡）'),
      ],
    },
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        l('"No♡♡ I want to come again!"', '「いやだ♡♡ まだ イかせてもらうのぉ！」'),
        l('"I want to come♡ So badly♡♡"', '「イきたい♡イきたいイきたい♡♡」'),
      ],
      gagged: [
        l('(No...♡ I want to feel even better♡♡)', '（やだぁ…♡ もっと 気持ちよくなるのぉ♡♡）'),
        l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）'),
      ],
    },
    {
      when: ['Frustrated'],
      bubble: 'heart',
      quotes: [
        l('"I want more♡ Just like this..."', '「もっと感じたい♡ このままもっと…」'),
        l('"Okay♡ You want me to run, right?♡♡"', '「は～い♡早く逃げろって 言うんでしょ？♡♡」'),
      ],
      gagged: [
        l('(If I escape... it’ll stop feeling good...)', '（今逃げたら…………　気持ちいの終わっちゃう…）'),
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Do I have to...?♡"', '「やらなきゃ…ダメ？♡」'),
        l('"I’m fine, really!♡"', '「別に！大丈夫だけどねっ？♡」'),
        l('"Let me come just once first♡"', '「ちょっとだけ イってからにしようよ～♡」'),
      ],
      gagged: [
        l('(It hurts...♡ But maybe this is fine...)', '（苦しいけど……♡ このままでもいいかも……）'),
        l('(Wait a little longer♡♡)', '（もうちょっと待ってよぉ♡♡）'),
      ],
    },
    {
      bubble: 'pant',
      quotes: [
        l('"Focus! I have to escape..."', '「集中して！逃げないと……」'),
        l('(Hang on... Get out of here...)', '（耐えるのよ…ここから逃げなきゃ……）'),
      ],
    },
  ],
  focus: [
    {
      bubble: 'pant',
      quotes: [
        l('"Focus! I have to do something..."', '「集中して！なんとかしないと……」'),
        l('(Hang on... First, this...)', '（耐えるのよ…まずはこれを……）'),
      ],
    },
  ],
  damage: [
    {
      when: ['sexToy', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Can’t I try it first?♡"', '「ちょっと使ってから じゃだめ？♡」'),
        l('"Aww, break it?♡"', '「え～壊しちゃうの～？♡」'),
        l('(I kind of wanted to try it♡ Just kidding!)', '（ちょっと使ってみたかったな♡ なんてねっ）'),
      ],
    },
    {
      when: ['sexToy'],
      bubble: 'wing',
      quotes: [
        l('"Looks pretty hard, doesn’t it?"', '「ちょっと硬そうじゃない？」'),
        l('"Hit it!? Seriously!?"', '「殴るの！？マジ！？」'),
        l('"Getting caught in there would hurt..."', '「挟まれたら痛そう…」'),
        l('(Bare hands? Are you crazy!?)', '（これを素手で？正気か！？）'),
        l('(If I can find the switch...)', '（スイッチを見つければ…）'),
      ],
    },
    {
      when: ['softBody', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Is this a little naughty...?"', '「ちょっとエッチかも……？」'),
        l('"What happens if it gets mad?♡"', '「怒ったらどうなるんだろ？♡」'),
        l('(I have to beat it... right?♡)', '（倒さなきゃ…いけないよね？♡）'),
      ],
    },
    {
      when: ['softBody'],
      bubble: 'wing',
      quotes: [
        l('"Gross! Let’s finish it fast!"', '「きもいっ！早くやっつけちゃお！」'),
        l('"Don’t we have a weapon!?"', '「なんか武器ないの！？」'),
        l('"I’d rather not touch it..."', '「あんまり触りたく ないけどぉ」'),
        l('(Will that even work!?)', '（こいつに効くの！？）'),
        l('(I’ll show it who’s the higher-ranked monster!)', '（魔物ランクの違い 見せてやるんだから！）'),
      ],
    },
    {
      when: ['male', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"What a waste! He looks tasty♡"', '「勿体ないよ？おいしそうだよ？♡」'),
        l('"Waiting for a naughty punishment?♡"', '「エッチなお仕置き待ちってこと？♡」'),
        l('(He might teach me a lesson...♡♡)', '（こんなこと…わからせ られちゃう……♡♡）'),
      ],
    },
    {
      when: ['male'],
      bubble: 'wing',
      quotes: [
        l('"He looks pretty strong!"', '「ちょっと強そうだよ？」'),
        l('"All right! Let’s do it!"', '「よ～し！やるぞ！」'),
        l('(He’s stronger... But I have to try!)', '（力じゃ勝てないけど……やるしかない！）'),
        l('(Will this work?)', '（これ効くかなぁ？）'),
        l('(I’ll do it!)', '（やってやるっ！）'),
      ],
    },
    {
      bubble: 'wing',
      quotes: [
        l('"All right! Let’s do it!"', '「よ～し！やるぞ！」'),
        l('(I’ll do it!)', '（やってやるっ！）'),
      ],
    },
  ],
  enemyEp: [
    {
      when: ['sexToy'],
      bubble: 'pant',
      quotes: [
        l('"Huh? I don’t get it."', '「え、意味が分からないよ？」'),
        l('"Tease it!? That thing!?"', '「責めるの！？これを！？」'),
        l('(Does my god have a plan?)', '（淫神さま、何か考えがあるのかな？）'),
      ],
    },
    {
      when: ['softBody'],
      bubble: 'pant',
      quotes: [
        l('"Gross! I don’t want to touch it!"', '「きもいよ！触りたくないぃ！」'),
        l('"Eww, filthy!"', '「うぇ～、ばっちぃ！」'),
        l('"I’d rather not touch it..."', '「あんまり触りたく ないけどぉ」'),
        l('(That can’t possibly work!)', '（絶対意味ないって！）'),
        l('(Can it even come?)', '（そもそもイくとかあるの？）'),
      ],
    },
    {
      when: ['male'],
      bubble: 'wing',
      quotes: [
        l('"Leave it to me♡"', '「任せて♡」'),
        l('"This is my specialty!"', '「あたしの得意分野っ！」'),
        l('(Watch me, my god!)', '（淫神さま、見ててね）'),
        l('(I’ll make him come in no time!)', '（すぐイかせちゃう んだから！）'),
      ],
    },
    {
      bubble: 'wing',
      quotes: [
        l('"I’ll try!"', '「やってみるね！」'),
        l('(Is there any point...?)', '（意味あるのかな…？）'),
      ],
    },
  ],
  bothEp: [
    {
      when: ['sexToy', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Now... with this...♡♡"', '「今から……これに……っ♡♡」'),
        l('"Only because you ordered me to!♡"', '「命令されて仕方なく だからねっ？♡」'),
        l('(This... looks good...♡♡)', '（これ…気持ちよさそう……♡♡）'),
      ],
      gagged: [
        l('(This... looks good...♡♡)', '（これ…気持ちよさそう……♡♡）'),
        l('(It hurts... but I want to feel good...♡)', '（苦しいのに……気持ちよくなりたい…♡）'),
      ],
    },
    {
      when: ['sexToy', 'willPeak'],
      bubble: 'heart',
      quotes: [
        l('"Not now♡♡ That’s too dangerous!"', '「今はダメ♡♡ 絶対ヤバイって！」'),
        l('"That’ll...♡ make me come right away...♡♡"', '「こんなの……♡ すぐイっちゃうっ……♡♡」'),
        l('"My god♡! You want to tease me..."', '「淫神さまっ♡！私をいじめたいんだ……」'),
        l('(No, no, no! I have to resist!♡)', '（ダメダメダメ！ 抵抗しなくちゃっ！♡）'),
      ],
    },
    {
      when: ['sexToy'],
      bubble: 'pant',
      quotes: [
        l('"Why!? Huh?"', '「なんで！？ えっ？」'),
        l('(Does my god have a plan?)', '（淫神さま、何か考えがあるのかな？）'),
      ],
    },
    {
      when: ['softBody', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Ugh!♡ You want me to do it, right!?"', '「くっ！♡ やらせたいんでしょっ！？」'),
        l('"Gross... but that’s an order...♡"', '「気持ち悪いけど……命令だから……♡」'),
        l('(This... might be nice...♡♡)', '（これ…ちょっと よさそうかも……♡♡）'),
      ],
      gagged: [
        l('(Will this... make me feel good...?♡♡)', '（これ…気持ちよくしてくれるのかな……♡♡）'),
        l('(It hurts... but I want to feel good...♡)', '（苦しいのに……気持ちよくなりたい…♡）'),
      ],
    },
    {
      when: ['softBody', 'willPeak'],
      bubble: 'heart',
      quotes: [
        l('"Not with that weird thing...♡"', '「こんな変なので イきたくないよぉ…♡」'),
        l('"No... If it gets hold of me...♡"', '「ダメ…これに身体 好きにされたらもう…♡」'),
        l('(My god, why??♡)', '（淫神さまぁ、なんでぇ？？♡）'),
        l('(That’ll make me come...)', '（そんなことしたら イかされちゃうよぉ）'),
      ],
    },
    {
      when: ['softBody'],
      bubble: 'pant',
      quotes: [
        l('"I can’t get that close to it!"', '「これに密着するとかダメだって！」'),
        l('"No way! I hate it!"', '「あり得ない！嫌だぁ！」'),
        l('"Disgusting... Ugh..."', '「気持ち悪いぃ……ぅええ」'),
        l('(No, no, no! I have to resist!♡)', '（ダメダメダメ！ 抵抗しなくちゃっ！♡）'),
        l('(I’m scared... Please stop...)', '（怖いよ…淫神さまやめてぇ…）'),
      ],
    },
    {
      when: ['male', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Let’s hurry♡♡"', '「早くやろうよ～♡♡」'),
        l('"This one!!♡ Let me do it♡♡"', '「これがいいっ！！♡ やらせてっ♡♡」'),
      ],
      gagged: [
        l('(Now I want it...♡♡)', '（欲しくなっちゃった…♡♡）'),
        l('(It hurts... but I want to feel good...♡)', '（苦しいのに……気持ちよくなりたい…♡）'),
      ],
    },
    {
      when: ['willPeak'],
      bubble: 'wing',
      quotes: [
        l('"Wait, I’m close too..."', '「ちょっと待って、あたしも イきそうなんだけど…」'),
        l('(I can’t come first...)', '（先にイかない様に 我慢しなきゃ…）'),
        l('(I’m starting to enjoy this too...)', '（あたしも気持ち良く なっちゃいそう…）'),
        l('(Focus♡ Make him come fast♡)', '（集中っ♡ 早くイかせないとっ♡）'),
      ],
    },
    {
      when: ['male', 'Gagged'],
      pool: 'maleMouth',
      bubble: 'wing',
      quotes: [l('(I can do this even with my mouth full!)', '（口が塞がってても これなら！）')],
    },
    {
      when: ['male', 'Gagged'],
      pool: 'maleMouth',
      bubble: 'pant',
      quotes: [l('"Cough... (I can’t breathe... I have to make him come fast...)"', '「けほっ（苦しっ…早くイかせなきゃ…）」')],
    },
    {
      when: ['male'],
      bubble: 'wing',
      quotes: [
        l('"Watch me! I’ll do my best♡"', '「見てて！あたし頑張る♡」'),
        l('"Time to show my skills!"', '「あたしの技術を見せる時だ！」'),
      ],
    },
    {
      bubble: 'wing',
      quotes: [
        l('"I’ll try!"', '「やってみるね！」'),
        l('(Is there any point...?)', '（意味あるのかな…？）'),
      ],
    },
  ],
  selfEp: [
    {
      when: ['Frustrated'],
      bubble: 'heart',
      quotes: [
        l('"Please...♡"', '「お願い…♡」'),
        l('"It’s okay, right?♡ Just a little!"', '「いいよね？♡ ちょっとだけ！」'),
      ],
      gagged: [
        l('(No air... My head’s buzzing...)', '（酸欠で…頭がパチパチ…）'),
        l('(Please...♡)', '（お願い…♡ ）'),
        l('(I’ll do it myself, okay?)', '（勝手にやっちゃうよ？）'),
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Here? Now? Do I have to...?"', '「今ここで？やらなきゃ…ダメ？」'),
        l('"Fine! Why not?♡"', '「別に！いいけどっ？♡」'),
      ],
      gagged: [
        l('(Here... really?)', '（ここで……やるの？）'),
        l('(It hurts... but I want to feel good...♡)', '（苦しいのに……気持ちよくなりたい…♡）'),
      ],
    },
    {
      bubble: 'cloud',
      quotes: [
        l('"Right here!? No!"', '「いまここで！？嫌だっ！」'),
        l('"I can’t do that here!"', '「流石にこんなところで 出来ないよ！」'),
      ],
      gagged: [
        l('(I can’t do that here!)', '（こんなところで出来ないよ！）'),
        l('"Mmph! (I can barely breathe!)"', '「むぐぅ！(苦しくて それどころじゃないっ！)」'),
      ],
    },
  ],
  hold: [
    {
      when: ['held'],
      bubble: 'honey',
      quotes: [
        l('"Hold back even more?♡♡"', '「これ以上我慢なんてっ♡♡」'),
        l('"Still not allowed to come!?"', '「まだイっちゃ ダメなのっ！？」'),
        l('"I can’t...♡ Please let me come...♡♡"', '「無理ぃ……♡ イかせてください……♡♡」'),
        l('(I need to catch my breath...)', '（呼吸を…何とか 整えないとヤバい…）'),
        l('(I can’t...♡ I can’t hold back...♡♡)', '（無理……♡ 我慢無理……♡♡）'),
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'heart',
      quotes: [
        l('"I don’t want to wait!! I want to come..."', '「我慢嫌だ！！イきたいのに……」'),
        l('"Would anyone notice if I did...?"', '「こっそりイってもバレないかな…」'),
        l('"I’ll try...♡ I might not manage..."', '「頑張るけど……♡ 無理かも……」'),
        l('(I can’t...♡ I can’t hold back...♡♡)', '（無理……♡ 我慢無理……♡♡）'),
        l('(Maybe it’ll feel even better if I wait♡)', '（我慢したらもっと気持ちいいかも♡ ）'),
      ],
    },
    {
      bubble: 'cloud',
      quotes: [
        l('"I have to distract myself..."', '「何とか気を そらさなきゃ…」'),
        l('"Hold back... This is nothing!"', '「我慢……こんなの何ともないっ！」'),
        l('(Hold on... Hold on...)', '（我慢……我慢よ……）'),
      ],
    },
  ],
  utility: [
    {
      bubble: 'cloud',
      quotes: [
        l('"I see, I see."', '「ふむふむ」'),
        l('"Um...?"', '「えっと……？」'),
        l('"Genius!"', '「天才じゃん！」'),
        l('(What should I do?)', '（どうすればいいの？）'),
        l('(I don’t get it, but okay!)', '（よくわかんないけど分かった！）'),
      ],
    },
  ],
  physiology: [
    {
      bubble: 'dizzy',
      quotes: [
        l('(Hah... Hah...)', '（はぁ…、はぁ…。）'),
      ],
    },
  ],
  charm: [
    {
      when: ['MultipleOrgasmsTorture'],
      bubble: 'pulse',
      quotes: [
        l('"No!! No charming, I’ll break♡♡!!"', '「無理！！誘惑だめ、壊゛れるっ♡♡！！」'),
        l('"No more♡! I can’t take another one♡♡!!"', '「もう無理♡！これ以上 イがざれるの無理っ♡♡！！」'),
        l('"Please stop♡ It hurts so much♡♡"', '「もう許しでぇ♡ イがざれるの辛いぃ♡♡」'),
      ],
      gagged: [
        l('(I can’t♡! Don’t make me come again♡♡!!)', '（もう無理♡！これ以上 イかされたくない♡♡！！）'),
        l('(Please stop♡ I can’t breathe♡♡)', '（もう許してぇ♡ 息が、苦しいっ♡♡）'),
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        l('"I already came! He made me♡♡"', '「もうイった！イかされたってば♡♡」'),
        l('"Please♡ It still hurts♡♡"', '「お願い♡イかされたばっかで辛いの♡♡」'),
        l('"No more♡! I can’t take any more!"', '「もう無理♡！これ以上は無理じゃん！」'),
        l('"No, please...♡♡"', '「ダメ、許してぇ…♡♡」'),
        l('(I don’t want that again...♡)', '（もうイかされたくないよぉ……♡）'),
      ],
      gagged: [
        l('(I can’t♡! Don’t provoke him...!)', '（もう無理♡！これ以上 煽るなんて……！）'),
        l('(I don’t want that again...♡)', '（もうイかされたくないよぉ……♡）'),
      ],
    },
    {
      when: ['Battered'],
      bubble: 'pulse',
      quotes: [
        l('"Stop... I’m scared..."', '「やめてっ……怖い…」'),
        l('(If I provoke him like this...)', '（こんな状態で煽ったら……）'),
        l('(If he attacks now...)', '（ちょっと…あたし今襲われたら…）'),
      ],
      gagged: [
        l('"Mmph... (I can’t)"', '「むぐぅ…(できないよぉ)」'),
        l('(Like this? In my condition...?)', '（こんな状態でそんなの……）'),
        l('(My breath... I can’t... Not now...)', '（息が…今は……無理ぃ）'),
      ],
    },
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        l('"Let’s do that! Hurry♡♡"', '「それしよ！早くぅ♡♡」'),
        l('"I want to come♡ So badly♡♡"', '「イきたい♡イきたいイきたい♡♡」'),
      ],
      gagged: [
        l('(Hurry...♡ Let me do it...♡♡)', '（早くぅ…♡ 早くやらせて……♡♡）'),
        l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）'),
      ],
    },
    {
      when: ['sexToy'],
      bubble: 'pant',
      quotes: [
        l('"I don’t think it has eyes or ears..."', '「多分、目も耳も 無いと思うけど……」'),
        l('"Charming a machine is weird..."', '「道具に誘惑とか変だよぉ」'),
        l('(Does my god have a plan?)', '（淫神さま、何か考えがあるのかな？）'),
      ],
    },
    {
      when: ['softBody', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"Ugh!♡ You want me to, right!?"', '「くっ！♡ やらせ たいんでしょっ！？」'),
        l('"It’s gross... but I have to...♡"', '「気持ち悪いけど……しかたなく……♡」'),
        l('(What will it do to me...?♡♡)', '（こいつ…何してくるのかな……♡♡）'),
        l('(Oh no... It’ll ruin me...♡♡)', '（やばいよ……滅茶苦茶に　されちゃうんだ……♡♡）'),
      ],
      gagged: [
        l('(Will this... make me feel good...?♡♡)', '（これ…気持ちよくしてくれるのかな……♡♡）'),
        l('(It hurts... but I want to feel good...♡)', '（苦しいのに……気持ちよくなりたい…♡）'),
      ],
    },
    {
      when: ['softBody'],
      bubble: 'pant',
      quotes: [
        l('"Don’t let it do whatever it wants!"', '「これに好き勝手　させるとかダメだって！」'),
        l('"No way! I hate it!"', '「あり得ない！嫌だぁ！」'),
        l('"Disgusting... Ugh..."', '「気持ち悪いぃ……ぅええ」'),
        l('(No, no, no! I have to resist!♡)', '（ダメダメダメ！ 抵抗しなくちゃっ！♡）'),
        l('(No... Please stop...)', '（嫌だよ…淫神さまやめてぇ…）'),
      ],
    },
    {
      when: ['male', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"He’ll make me feel good...♡"', '「気持ちよくしてもらえる……♡」'),
        l('"Let’s hurry♡♡"', '「早くやろうよ～♡♡」'),
        l('"Let me do it♡♡"', '「やらせてっ♡♡」'),
      ],
      gagged: [
        l('(Now I want it...♡♡)', '（欲しくなっちゃった…♡♡）'),
        l('(It hurts... but I want to feel good...♡)', '（苦しいのに……気持ちよくなりたい…♡）'),
      ],
    },
    {
      when: ['male'],
      bubble: 'wing',
      quotes: [
        l('"Watch! My charm will win him over♡"', '「見てて！あたしの魅力で イチコロなんだから♡」'),
        l('"No man can resist a succubus♡"', '「サキュバスに逆らえるオスはいないのよ♡」'),
        l('(I can captivate him too!)', '（あたしだって夢中に させられるんだ！）'),
      ],
    },
    {
      bubble: 'wing',
      quotes: [
        l('"I’ll try!"', '「やってみるね！」'),
        l('(Is there any point...?)', '（意味あるのかな…？）'),
      ],
    },
  ],
};
