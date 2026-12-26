import { configureFixed } from '../models/reactionOverrides';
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
  // 立ち絵タッチは毎回差し替え。連結は各反応に続きの文があるときだけ。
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
  headExcited: 'heart' as ReactionBubble, // 頭タッチ時に Breathless または Aroused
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
  { when: ['selfOnly', 'held'], tables: ['heldSelf'] },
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
        { en: '"Hey♡♡... I want to come♡"', ja: '「ねぇ♡♡…イきたい♡」', cry: 'twitch' },
        { en: '"Hurry, let me come!♡♡"', ja: '「早くイかせてよお！♡♡」', cry: 'twitch' },
        { en: '(I want to come♡ So badly♡♡)', ja: '（イきたい♡イきたいイきたい♡♡）', cry: 'waist' },
        { en: '(Ruin me♡♡)', ja: '（めちゃくちゃにして♡♡）', cry: 'waist' },
      ],
    },
    {
      when: ['MultipleOrgasmsTorture'],
      bubble: 'pulse',
      quotes: [
        { en: '"I’m... at my limit... I’m going to break..."', ja: '「もぉ゛……限界…… 壊れちゃうよ……」', cry: 'lean' },
        { en: '"Haa♡♡♡ Haa♡♡♡"', ja: '「ふーっ♡♡♡ ふーっ♡♡♡」', cry: 'lean' },
        { en: '(Nnghhh♡♡)', ja: '（ぅ゛う゛ーーっ♡♡）', cry: 'lean' },
        { en: '(Any more...♡ and I’m really in trouble!♡)', ja: '（これ以上、…っ♡、ホントにヤバいっ！♡）', cry: 'lean' },
      ],
    },
    {
      when: ['MultipleOrgasmsTorture'],
      bubble: 'honey',
      quotes: [
        { en: '"I’m losing my mind♡♡"', ja: '「あたまがっ おかしくなるっ♡♡」', cry: 'double' },
        { en: '"Help me♡♡ My body feels so strange!♡♡"', ja: '「たずげでっ♡♡ もぉ゛身体変なのっ！♡♡」', cry: 'double' },
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'dizzy',
      quotes: [
        { en: '(Hah... Hah...)', ja: '（はぁ…、はぁ…。）', cry: 'loose' },
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '(Hah...♡ Hah...♡)', ja: '（はぁ…♡ はぁ…♡）', cry: 'loose' },
      ],
    },
    {
      when: ['arousalLevel'],
      bubble: 'heart',
      quotes: [
        l('"My god♡"', '「淫神さまぁ♡」'),
        { en: '"...Nnh♡"', ja: '「……んっ♡」', cry: 'loose' },
        { en: '"That mark... It’s too much♡"', ja: '「淫紋…やばいよぉ♡」', cry: 'twitch' },
        { en: '(Oh no... I feel so strange...♡♡)', ja: '（ダメ…変な気分……♡♡）', cry: 'loose' },
        { en: '(You got me into this, take responsibility♡♡)', ja: '（こんなにした 責任取ってよぉ♡♡）', cry: 'waist' },
      ],
    },
    {
      when: ['heldFull'],
      bubble: 'honey',
      quotes: [
        l('"Nnh♡ ...If I lose focus, I’ll come..."', '「んっ♡ …気抜いたらイきそう…」'),
        l('"Hold it... Hold it, hold it..."', '「我慢…我慢我慢……」'),
        l('"Don’t come... Hang in there..."', '「イっちゃだめ…耐えなきゃ……」'),
        l('(Oh no... If I move, I might come♡♡)', '（ヤバっ… 動いたらイっちゃうかも♡♡）'),
      ],
      gagged: [
        l('(Nnh♡ ...If I lose focus, I’ll come...)', '（んっ♡ …気抜いたらイきそう…）'),
        l('(Hold it... Hold it, hold it...)', '（我慢…我慢我慢……）'),
        l('(Don’t come... Hang in there...)', '（イっちゃだめ…耐えなきゃ……）'),
        l('(Oh no... If I move, I might come♡♡)', '（ヤバっ… 動いたらイっちゃうかも♡♡）'),
      ],
    },
    {
      when: ['held'],
      bubble: 'milk',
      quotes: [
        l('"It still... feels so good..."', '「まだ…気持ちいいの収まらない……」'),
        l('"I just have to keep from coming..."', '「このままイかないように…」'),
        l('"Did you see that!? I held it in!!"', '「見てた！？ちゃんと我慢したよ！！」'),
      ],
      gagged: [
        l('(It still... feels so good...)', '（まだ…気持ちいいの収まらない……）'),
        l('(I just have to keep from coming...)', '（このままイかないように…）'),
      ],
    },
    {
      when: ['Gagged'],
      bubble: 'pant',
      quotes: [
        { en: '"Mmph..."', ja: '「うぐぅ…」', cry: 'twitch' },
        { en: '(Nnngh...)', ja: '（んんっ……）', cry: 'loose' },
      ],
    },
    {
      pool: 'connected',
      conditions: [{ kind: 'bodyPartStatus', operator: 'has', parts: ['V', 'A'], bodyPartStatusKinds: ['insert'] }],
      bubble: 'milk',
      quotes: [
        l('"Ngh... it’s inside..."', '「んっ…挿入ってる……」'),
        l('"Hah♡ Ngh♡ ...Ah!"', '「はっ♡ んっ♡ …あっ♡」'),
        l('"Uh! Ahh!"', '「うっ！ああっ！」'),
        l('(It’s... too thick♡)', '（これ……太すぎっ♡）'),
        l('(Wait... that’s too rough!)', '（ちょっ…激しいよっ！）'),
      ],
    },
    {
      pool: 'connected',
      conditions: [{ kind: 'bodyPartStatus', operator: 'has', parts: ['V', 'A'], bodyPartStatusKinds: ['intruded'] }],
      bubble: 'pant',
      quotes: [
        l('"My god! Get this out of me!!♡"', '「淫神さまっ！ これ取ってよ！！♡」'),
        l('"Ngh♡♡ It’s moving inside me!"', '「んっ♡♡ 身体の中、勝手にっ！」'),
        l('"No!♡"', '「いやっ！♡」'),
        l('(I hate this♡)', '（こんなのイヤなのにっ♡）'),
        l('(It feels so strange inside... no...)', '（中、変な感じ……やだ…）'),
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
        { en: '"I can’t move... I’m at my limit♡"', ja: '「もう動けない……限界っ♡」', cry: 'twitch' },
        { en: '"Too many times... I can’t breathe..."', ja: '「イきすぎて息が……無理ぃ」', cry: 'lean' },
      ],
      gagged: [
        { en: '(It hurts... I can’t move anymore...)', ja: '（苦しいっ…もう動けない……）', cry: 'waist' },
      ],
    },
    {
      when: ['energy', 'Gagged'],
      bubble: 'dizzy',
      quotes: [
        l('(I can’t move!)', '（もうっ動けないっ）'),
        { en: '(I can’t breathe... Wait a second...)', ja: '（息が苦しくて…ちょっと待って…）', cry: 'waist' },
      ],
    },
    {
      when: ['energy', 'peakedThisTurn'],
      bubble: 'dizzy',
      quotes: [
        { en: '"Wait... Let me rest...!"', ja: '「ちょっと…休ませて…！」', cry: 'loose' },
        { en: '(I just came... I can’t...)', ja: '（イったばっかりで無理ぃ…）', cry: 'waist' },
      ],
    },
    {
      when: ['energy'],
      bubble: 'dizzy',
      quotes: [
        l('"I can’t move anymore!"', '「もう動けないよっ！」'),
        { en: '(I’m a little tired...)', ja: '（ちょっと疲れちゃった…）', cry: 'loose' },
      ],
    },
    {
      when: ['cravingLock'],
      bubble: 'honey',
      quotes: [
        { en: '(I want to come♡ So badly♡♡)', ja: '（イきたい♡イきたいイきたい♡♡）', cry: 'waist' },
        { en: '"Hurry, let me come!♡♡"', ja: '「早くイかせてよお！♡♡」', cry: 'twitch' },
      ],
      gagged: [
        { en: '(I want to come♡ So badly♡♡)', ja: '（イきたい♡イきたいイきたい♡♡）', cry: 'waist' },
        { en: '"Hurry, let me come!♡♡"', ja: '「早くイかせてよお！♡♡」', cry: 'twitch' },
      ],
    },
    {
      when: ['boundLock'],
      bubble: 'honey',
      quotes: [
        { en: '"Help... I can’t move..."', ja: '「助けて……動けないよ……」', cry: 'waist' },
        { en: '"Do something about this!"', ja: '「これ！何とかしてっ！」', cry: 'twitch' },
      ],
      gagged: [
        { en: '(Help... I can’t move...)', ja: '（助けて……動けないよ……）', cry: 'waist' },
        { en: '(I can’t move! Or breathe...)', ja: '（動けないっ！息ももう……）', cry: 'waist' },
      ],
    },
    {
      when: ['mouthLock'],
      bubble: 'dizzy',
      quotes: [
        { en: '(I can’t! My mouth’s blocked...)', ja: '（無理！口が塞がってて……）', cry: 'lean' },
      ],
    },
    {
      when: ['connectionLock'],
      bubble: 'pant',
      quotes: [
        { en: '(Maybe I can’t do that?)', ja: '（ちょっと無理そうかも？）', cry: 'loose' },
        { en: '(I can’t reach!)', ja: '（届かないっ！）', cry: 'loose' },
      ],
    },
    {
      when: ['arousalLock'],
      bubble: 'pant',
      quotes: [
        { en: '(I wouldn’t do that!)', ja: '（あたしそんなこと しないよ！）', cry: 'loose' },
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
        { en: '"No!! I’m breaking♡♡!!"', ja: '「無理！！もうだめ、壊゛れるっ♡♡！！」', cry: 'double' },
        { en: '"No more♡! I can’t come again♡♡!!"', ja: '「もう無理♡！これ以上イぐの無理っ♡♡！！」', cry: 'double' },
        { en: '"Please stop♡ It hurts to come♡♡"', ja: '「もう許しでぇ♡ イぐの辛いぃ♡♡」', cry: 'double' },
      ],
      gagged: [
        { en: '(No more♡! I can’t come again♡♡!!)', ja: '（もう無理♡！これ以上イけない♡♡！！）', cry: 'lean' },
        { en: '(Please stop♡ I can’t breathe♡♡)', ja: '（もう許してぇ♡ 息が、苦しいっ♡♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"I already came! I did♡♡"', ja: '「もうイった！イったってば♡♡」', cry: 'twitch' },
        { en: '"Please♡ It hurts right after♡♡"', ja: '「お願い♡ イった ばっかりは辛いの♡♡」', cry: 'twitch' },
        { en: '"Enough♡! I can’t take any more!"', ja: '「もう無理♡！これ以上は無理です！」', cry: 'twitch' },
        { en: '"No, please...♡♡"', ja: '「ダメ、許してぇ…♡♡」', cry: 'sharp' },
        { en: '(I don’t want to come again...♡)', ja: '（もうイきたく ないよぉ……♡）', cry: 'waist' },
      ],
      gagged: [
        { en: '(No more♡! I can’t...!)', ja: '（もう無理♡！これ以上は……！）', cry: 'lean' },
        { en: '(I don’t want to come again...♡)', ja: '（もうイきたく ないよぉ……♡）', cry: 'waist' },
      ],
    },
    {
      when: ['Battered'],
      bubble: 'pulse',
      quotes: [
        { en: '"Stop... It’s too much..."', ja: '「やめてっ……きつい…」', cry: 'sharp' },
        { en: '(Like this? In my condition...?)', ja: '（こんな状態でそんなの……）', cry: 'waist' },
        { en: '(Wait... I’m hurting...)', ja: '（ちょっと…あたし今辛くて…）', cry: 'waist' },
      ],
      gagged: [
        { en: '"Mmph... (I can’t)"', ja: '「むぐぅ…(できないよぉ)」', cry: 'twitch' },
        { en: '(Like this? In my condition...?)', ja: '（こんな状態でそんなの……）', cry: 'waist' },
        { en: '(My breath... I can’t... Not now...)', ja: '（息が…今は……無理ぃ）', cry: 'lean' },
      ],
    },
  ],
  craving: [
    {
      when: ['DesperateToCum', 'selfOnly', 'sameCardName'],
      bubble: 'heart',
      quotes: [
        { en: '"One more time! Hurry♡♡"', ja: '「もう一回しよ！早くぅ♡♡」', cry: 'sharp' },
        { en: '"I want to come♡ More, more♡♡"', ja: '「イきたい♡ もっと♡もっとっ♡♡」', cry: 'sharp' },
      ],
      gagged: [
        { en: '(Hurry...♡ It’s nowhere near enough...♡♡)', ja: '（早くぅ…♡ 全然足りない……♡♡）', cry: 'waist' },
        { en: '(I want to come♡ More, more♡♡)', ja: '（イきたい♡ もっと♡もっとっ♡♡）', cry: 'waist' },
      ],
    },
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        { en: '"Let’s do that! Hurry♡♡"', ja: '「それしよ！早くぅ♡♡」', cry: 'sharp' },
        { en: '"I want to come♡ So badly♡♡"', ja: '「イきたい♡イきたいイきたい♡♡」', cry: 'sharp' },
      ],
      gagged: [
        { en: '(Hurry...♡ Let me do it...♡♡)', ja: '（早くぅ…♡ 早くやらせて……♡♡）', cry: 'waist' },
        { en: '(I want to come♡ So badly♡♡)', ja: '（イきたい♡イきたいイきたい♡♡）', cry: 'waist' },
      ],
    },
  ],
  remedy: [
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        { en: '"Hurry♡♡ Put it back in after♡♡"', ja: '「早くぅ♡♡ 抜いたらまた入れるのぉ♡♡」', cry: 'sharp' },
        { en: '"I want to come♡ So badly♡♡"', ja: '「イきたい♡イきたいイきたい♡♡」', cry: 'sharp' },
      ],
      gagged: [
        { en: '(Hurry...♡ Let me do it...♡♡)', ja: '（早くぅ…♡ 早くやらせて……♡♡）', cry: 'waist' },
        { en: '(I want to come♡ So badly♡♡)', ja: '（イきたい♡イきたいイきたい♡♡）', cry: 'waist' },
      ],
    },
    {
      when: ['Frustrated'],
      bubble: 'heart',
      quotes: [
        { en: '"But I want to feel more♡"', ja: '「もっと感じたいのにぃ♡」', cry: 'loose' },
        { en: '"Okay?♡ I’m doing it!"', ja: '「いいよね？♡ やっちゃうよ！」', cry: 'sharp' },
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
        { en: '"Do I... have to?"', ja: '「やらなきゃ…ダメ？」', cry: 'loose' },
        { en: '"I’m fine, really!♡"', ja: '「別に！大丈夫だけどねっ？♡」', cry: 'sharp' },
      ],
      gagged: [
        { en: '(It hurts... I have to do something...)', ja: '（苦しい……何とかしなくちゃ…）', cry: 'waist' },
      ],
    },
    {
      bubble: 'pant',
      quotes: [
        { en: '"Focus! I have to do something..."', ja: '「集中して！なんとかしないと……」', cry: 'sharp' },
        { en: '(Hang on... First, this...)', ja: '（耐えるのよ…まずはこれを……）', cry: 'loose' },
      ],
    },
  ],
  escape: [
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Focus! I came too much to get away♡♡"', ja: '「集中しなきゃ！イきすぎて逃げられない♡♡」', cry: 'twitch' },
        { en: '"No more♡! I have to escape!"', ja: '「もう無理♡！逃げないと！」', cry: 'twitch' },
        { en: '(Get away♡! I can’t take more...!)', ja: '（逃げなきゃ♡！これ以上は……！）', cry: 'lean' },
        { en: '(I have to escape... I don’t want to come again!♡)', ja: '（逃げないと…もうイきたくない！♡）', cry: 'lean' },
      ],
    },
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        { en: '"No♡♡ I want to come again!"', ja: '「いやだ♡♡ まだ イかせてもらうのぉ！」', cry: 'twitch' },
        { en: '"I want to come♡ So badly♡♡"', ja: '「イきたい♡イきたいイきたい♡♡」', cry: 'sharp' },
      ],
      gagged: [
        { en: '(No...♡ I want to feel even better♡♡)', ja: '（やだぁ…♡ もっと 気持ちよくなるのぉ♡♡）', cry: 'waist' },
        { en: '(I want to come♡ So badly♡♡)', ja: '（イきたい♡イきたいイきたい♡♡）', cry: 'waist' },
      ],
    },
    {
      when: ['Frustrated'],
      bubble: 'heart',
      quotes: [
        { en: '"I want more♡ Just like this..."', ja: '「もっと感じたい♡ このままもっと…」', cry: 'waist' },
        l('"Okay♡ You want me to run, right?♡♡"', '「は～い♡早く逃げろって 言うんでしょ？♡♡」'),
      ],
      gagged: [
        { en: '(If I escape... it’ll stop feeling good...)', ja: '（今逃げたら…………　気持ちいの終わっちゃう…）', cry: 'waist' },
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'milk',
      quotes: [
        { en: '"Do I have to...?♡"', ja: '「やらなきゃ…ダメ？♡」', cry: 'loose' },
        { en: '"I’m fine, really!♡"', ja: '「別に！大丈夫だけどねっ？♡」', cry: 'sharp' },
        { en: '"Let me come just once first♡"', ja: '「ちょっとだけ イってからにしようよ～♡」', cry: 'loose' },
      ],
      gagged: [
        { en: '(It hurts...♡ But maybe this is fine...)', ja: '（苦しいけど……♡ このままでもいいかも……）', cry: 'waist' },
        { en: '(Wait a little longer♡♡)', ja: '（もうちょっと待ってよぉ♡♡）', cry: 'loose' },
      ],
    },
    {
      bubble: 'pant',
      quotes: [
        { en: '"Focus! I have to escape..."', ja: '「集中して！逃げないと……」', cry: 'sharp' },
        { en: '(Hang on... Get out of here...)', ja: '（耐えるのよ…ここから逃げなきゃ……）', cry: 'loose' },
      ],
    },
  ],
  focus: [
    {
      bubble: 'pant',
      quotes: [
        { en: '"Focus! I have to do something..."', ja: '「集中して！なんとかしないと……」', cry: 'sharp' },
        { en: '(Hang on... First, this...)', ja: '（耐えるのよ…まずはこれを……）', cry: 'loose' },
      ],
    },
  ],
  damage: [
    {
      when: ['sexToy', 'orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"I have to break it... before it breaks me!♡♡"', ja: '「早く…壊さなきゃ…… あたしが壊されるっ♡♡」', cry: 'double' },
        { en: '"At this rate♡♡ I’ll die!♡"', ja: '「このままじゃっ♡♡ 死んじゃうっ♡」', cry: 'double' },
        { en: '(Oh no...♡ This is way too much♡!)', ja: '（これダメだ……♡ これヤバすぎっ♡！）', cry: 'lean' },
      ],
    },
    {
      when: ['sexToy', 'Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Ngh... Before it makes me come again♡!"', ja: '「っ…これ以上 イかされる前にっ♡！」', cry: 'twitch' },
        { en: '"I’ve had enough already...!♡"', ja: '「もう満足したからぁ…！♡」', cry: 'twitch' },
        { en: '(Ugh...! What am I doing...?)', ja: '（もう……！ 何やってるんだあたし…）', cry: 'waist' },
      ],
    },
    {
      when: ['sexToy', 'Aroused'],
      bubble: 'milk',
      quotes: [
        { en: '"Can’t I try it first?♡"', ja: '「ちょっと使ってから じゃだめ？♡」', cry: 'loose' },
        { en: '"Aww, break it?♡"', ja: '「え～壊しちゃうの～？♡」', cry: 'loose' },
        l('(I kind of wanted to try it♡ Just kidding!)', '（ちょっと使ってみたかったな♡ なんてねっ）'),
      ],
    },
    {
      when: ['sexToy'],
      bubble: 'wing',
      quotes: [
        l('"Looks pretty hard, doesn’t it?"', '「ちょっと硬そうじゃない？」'),
        { en: '"Hit it!? Seriously!?"', ja: '「殴るの！？マジ！？」', cry: 'twitch' },
        l('"Getting caught in there would hurt..."', '「挟まれたら痛そう…」'),
        l('(Bare hands? Are you crazy!?)', '（これを素手で？正気か！？）'),
        l('(If I can find the switch...)', '（スイッチを見つければ…）'),
      ],
    },
    {
      when: ['softBody', 'orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"...I’ve got to beat it... I really can’t take any more♡♡"', ja: '「…やっつけなきゃ…… もう…ほんとに無理♡♡」', cry: 'double' },
        { en: '"At this rate♡♡ I’ll die!♡"', ja: '「このままじゃっ♡♡ 死んじゃうっ♡」', cry: 'double' },
        { en: '(Oh no...♡ This is way too much♡!)', ja: '（これダメだ……♡ これヤバすぎっ♡！）', cry: 'lean' },
      ],
    },
    {
      when: ['softBody', 'Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Ngh... Before it makes me come again♡!"', ja: '「っ…これ以上 イかされる前にっ♡！」', cry: 'twitch' },
        { en: '"No more...!♡"', ja: '「もうやだぁ…！♡」', cry: 'twitch' },
        { en: '(I can’t lose to that thing♡)', ja: '（こんなのに 負けたくないっ♡）', cry: 'waist' },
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
        { en: '"Gross! Let’s finish it fast!"', ja: '「きもいっ！早くやっつけちゃお！」', cry: 'twitch' },
        { en: '"Don’t we have a weapon!?"', ja: '「なんか武器ないの！？」', cry: 'sharp' },
        { en: '"I’d rather not touch it..."', ja: '「あんまり触りたく ないけどぉ」', cry: 'loose' },
        { en: '(Will that even work!?)', ja: '（こいつに効くの！？）', cry: 'loose' },
        l('(I’ll show it who’s the higher-ranked monster!)', '（魔物ランクの違い 見せてやるんだから！）'),
      ],
    },
    {
      when: ['male', 'orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"...I’ve got to fight... I really can’t take any more♡♡"', ja: '「…やらなきゃ…… もう…ほんとに無理♡♡」', cry: 'double' },
        { en: '"At this rate♡♡ he’ll make me come to death!♡"', ja: '「このままじゃっ♡♡ イき殺されるっ♡」', cry: 'double' },
        { en: '(No good...♡ I can’t beat him at sex♡!)', ja: '（ダメだ……♡ エッチじゃ勝てないっ♡！）', cry: 'lean' },
      ],
    },
    {
      when: ['male', 'Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Ngh...♡ Enough already♡!"', ja: '「っ……♡ いい加減にっ♡！」', cry: 'twitch' },
        { en: '"No more...!♡"', ja: '「もうやだぁ…！♡」', cry: 'twitch' },
        { en: '(I can’t lose to a guy like him♡)', ja: '（こんなのに 負けたくないっ♡）', cry: 'waist' },
        { en: '(Wait! I haven’t lost yet!)', ja: '（待ってよ！ まだ負けてないっ！）', cry: 'waist' },
      ],
    },
    {
      when: ['male', 'Aroused'],
      bubble: 'milk',
      quotes: [
        l('"What a waste! He looks tasty♡"', '「勿体ないよ？おいしそうだよ？♡」'),
        l('"Waiting for a naughty punishment?♡"', '「エッチなお仕置き待ちってこと？♡」'),
        { en: '(He might teach me a lesson...♡♡)', ja: '（こんなこと…わからせ られちゃう……♡♡）', cry: 'loose' },
      ],
    },
    {
      when: ['male'],
      bubble: 'wing',
      quotes: [
        l('"He looks pretty strong!"', '「ちょっと強そうだよ？」'),
        { en: '"All right! Let’s do it!"', ja: '「よ～し！やるぞ！」', cry: 'sharp' },
        l('(He’s stronger... But I have to try!)', '（力じゃ勝てないけど……やるしかない！）'),
        l('(Will this work?)', '（これ効くかなぁ？）'),
        l('(I’ll do it!)', '（やってやるっ！）'),
      ],
    },
    {
      bubble: 'wing',
      quotes: [
        { en: '"All right! Let’s do it!"', ja: '「よ～し！やるぞ！」', cry: 'sharp' },
        l('(I’ll do it!)', '（やってやるっ！）'),
      ],
    },
  ],
  enemyEp: [
    {
      when: ['sexToy', 'orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"...This won’t do anything♡♡ My brain’s gone to mush♡"', ja: '「…こんなの意味 ないのにっ♡♡ もう… あたまバカになってる♡」', cry: 'double' },
        { en: '(No... I’ve come so much I’m acting weird♡♡!)', ja: '（いやぁ……イきすぎて あたし変かも♡♡！）', cry: 'lean' },
      ],
    },
    {
      when: ['sexToy', 'Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Ngh... I should be running away♡!"', ja: '「っ…そんなことより 逃げなきゃ♡！」', cry: 'twitch' },
        { en: '"That won’t work... I’ll just be an easy target!"', ja: '「無理だよっ……ただ やられるだけじゃんか！」', cry: 'twitch' },
        { en: '(No more...!♡ Why is this happening...?)', ja: '（もうやだぁ…！♡ なんでこんな…）', cry: 'waist' },
      ],
    },
    {
      when: ['sexToy'],
      bubble: 'pant',
      quotes: [
        l('"Huh? I don’t get it."', '「え……、意味が分からないよ？」'),
        { en: '"Tease it!? That thing!?"', ja: '「責めるの！？これを！？」', cry: 'twitch' },
        l('(Does my god have a plan?)', '（淫神さま、何か考えがあるのかな？）'),
      ],
    },
    {
      when: ['softBody', 'orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"...This won’t do anything♡♡ My brain’s gone to mush♡"', ja: '「…こんなの意味 ないのにっ♡♡ もう… あたまバカになってる♡」', cry: 'double' },
        { en: '(No... I’m so sick of this♡♡!)', ja: '（いやぁ……もうこれやなのぉ♡♡！）', cry: 'lean' },
      ],
    },
    {
      when: ['softBody', 'Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Ngh... I should be running away♡!"', ja: '「っ…そんなことより 逃げなきゃ♡！」', cry: 'twitch' },
        { en: '"That won’t work... I’ll just be an easy target!"', ja: '「無理だよっ……ただ やられるだけじゃんか！」', cry: 'twitch' },
        { en: '(No more...!♡ Why is this happening...?)', ja: '（もうやだぁ…！♡ なんでこんな…）', cry: 'waist' },
      ],
    },
    {
      when: ['softBody'],
      bubble: 'pant',
      quotes: [
        { en: '"Gross! I don’t want to touch it!"', ja: '「きもいよ！触りたくないぃ！」', cry: 'twitch' },
        { en: '"Eww, filthy!"', ja: '「うぇ～、ばっちぃ！」', cry: 'sharp' },
        { en: '"I’d rather not touch it..."', ja: '「あんまり触りたく ないけどぉ」', cry: 'loose' },
        { en: '(That can’t possibly work!)', ja: '（絶対意味ないって！）', cry: 'waist' },
        l('(Can it even come?)', '（そもそもイくとかあるの？）'),
      ],
    },
    {
      when: ['male', 'orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"...I’ve got to make him come soon... I can’t take any more♡♡"', ja: '「…早くイかせなきゃ…… もう…ほんとに無理♡♡」', cry: 'double' },
        { en: '(At this rate♡♡ he’ll make me come to death!♡)', ja: '（このままじゃっ♡♡ イき殺されるっ♡）', cry: 'lean' },
      ],
    },
    {
      when: ['male', 'Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Ngh...♡ Enough already♡!"', ja: '「っ……♡ いい加減にっ♡！」', cry: 'twitch' },
        { en: '"Now!♡ It’s my turn!♡"', ja: '「今度はっ！♡ こっちの番っ！♡」', cry: 'twitch' },
        { en: '(I can’t lose like this♡)', ja: '（こんなのに 負けたくないっ♡）', cry: 'waist' },
        { en: '(I haven’t lost yet!)', ja: '（あたしまだ負けてないっ！）', cry: 'waist' },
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
        { en: '"Now... with this...♡♡"', ja: '「今から……これに……っ♡♡」', cry: 'loose' },
        l('"Only because you ordered me to!♡"', '「命令されて仕方なく だからねっ？♡」'),
        { en: '(This... looks good...♡♡)', ja: '（これ…気持ちよさそう……♡♡）', cry: 'loose' },
      ],
      gagged: [
        { en: '(This... looks good...♡♡)', ja: '（これ…気持ちよさそう……♡♡）', cry: 'loose' },
        { en: '(It hurts... but I want to feel good...♡)', ja: '（苦しいのに……気持ちよくなりたい…♡）', cry: 'waist' },
      ],
    },
    {
      when: ['sexToy', 'willPeak'],
      bubble: 'heart',
      quotes: [
        { en: '"Not now♡♡ That’s too dangerous!"', ja: '「今はダメ♡♡ 絶対ヤバイって！」', cry: 'twitch' },
        { en: '"That’ll...♡ make me come right away...♡♡"', ja: '「こんなの……♡ すぐイっちゃうっ……♡♡」', cry: 'twitch' },
        { en: '"My god♡! You want to tease me..."', ja: '「淫神さまっ♡！私をいじめたいんだ……」', cry: 'lean' },
        { en: '(No, no, no! I have to resist!♡)', ja: '（ダメダメダメ！ 抵抗しなくちゃっ！♡）', cry: 'twitch' },
      ],
    },
    {
      when: ['sexToy'],
      bubble: 'pant',
      quotes: [
        { en: '"Why!? Huh?"', ja: '「なんで！？ えっ？」', cry: 'sharp' },
        l('(Does my god have a plan?)', '（淫神さま、何か考えがあるのかな？）'),
      ],
    },
    {
      when: ['softBody', 'Aroused'],
      bubble: 'milk',
      quotes: [
        { en: '"Ugh!♡ You want me to do it, right!?"', ja: '「くっ！♡ やらせたいんでしょっ！？」', cry: 'twitch' },
        { en: '"Gross... but that’s an order...♡"', ja: '「気持ち悪いけど……命令だから……♡」', cry: 'loose' },
        { en: '(This... might be nice...♡♡)', ja: '（これ…ちょっと よさそうかも……♡♡）', cry: 'loose' },
      ],
      gagged: [
        { en: '(Will this... make me feel good...?♡♡)', ja: '（これ…気持ちよくしてくれるのかな……♡♡）', cry: 'loose' },
        { en: '(It hurts... but I want to feel good...♡)', ja: '（苦しいのに……気持ちよくなりたい…♡）', cry: 'waist' },
      ],
    },
    {
      when: ['softBody', 'willPeak'],
      bubble: 'heart',
      quotes: [
        { en: '"Not with that weird thing...♡"', ja: '「こんな変なので イきたくないよぉ…♡」', cry: 'twitch' },
        { en: '"No... If it gets hold of me...♡"', ja: '「ダメ…これに身体 好きにされたらもう…♡」', cry: 'twitch' },
        { en: '(My god, why??♡)', ja: '（淫神さまぁ、なんでぇ？？♡）', cry: 'waist' },
        { en: '(That’ll make me come...)', ja: '（そんなことしたら イかされちゃうよぉ）', cry: 'waist' },
      ],
    },
    {
      when: ['softBody'],
      bubble: 'pant',
      quotes: [
        { en: '"I can’t get that close to it!"', ja: '「これに密着するとかダメだって！」', cry: 'twitch' },
        { en: '"No way! I hate it!"', ja: '「あり得ない！嫌だぁ！」', cry: 'twitch' },
        { en: '"Disgusting... Ugh..."', ja: '「気持ち悪いぃ……ぅええ」', cry: 'waist' },
        { en: '(No, no, no! I have to resist!♡)', ja: '（ダメダメダメ！ 抵抗しなくちゃっ！♡）', cry: 'lean' },
        { en: '(I’m scared... Please stop...)', ja: '（怖いよ…淫神さまやめてぇ…）', cry: 'waist' },
      ],
    },
    {
      when: ['male', 'Aroused'],
      bubble: 'milk',
      quotes: [
        { en: '"Let’s hurry♡♡"', ja: '「早くやろうよ～♡♡」', cry: 'loose' },
        { en: '"This one!!♡ Let me do it♡♡"', ja: '「これがいいっ！！♡ やらせてっ♡♡」', cry: 'twitch' },
      ],
      gagged: [
        { en: '(Now I want it...♡♡)', ja: '（欲しくなっちゃった…♡♡）', cry: 'loose' },
        { en: '(It hurts... but I want to feel good...♡)', ja: '（苦しいのに……気持ちよくなりたい…♡）', cry: 'waist' },
      ],
    },
    {
      when: ['willPeak'],
      bubble: 'wing',
      quotes: [
        { en: '"Wait, I’m close too..."', ja: '「ちょっと待って、あたしも イきそうなんだけど…」', cry: 'loose' },
        { en: '(I can’t come first...)', ja: '（先にイかない様に 我慢しなきゃ…）', cry: 'loose' },
        { en: '(I’m starting to enjoy this too...)', ja: '（あたしも気持ち良く なっちゃいそう…）', cry: 'loose' },
        { en: '(Focus♡ Make him come fast♡)', ja: '（集中っ♡ 早くイかせないとっ♡）', cry: 'loose' },
      ],
    },
    {
      when: ['male', 'Gagged'],
      pool: 'maleMouth',
      bubble: 'wing',
      quotes: [{ en: '(I can do this even with my mouth full!)', ja: '（口が塞がってても これなら！）', cry: 'loose' }],
    },
    {
      when: ['male', 'Gagged'],
      pool: 'maleMouth',
      bubble: 'pant',
      quotes: [{ en: '"Cough... (I can’t breathe... I have to make him come fast...)"', ja: '「けほっ（苦しっ…早くイかせなきゃ…）」', cry: 'sharp' }],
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
  heldSelf: [
    {
      when: ['MultipleOrgasmsTorture'],
      bubble: 'pulse',
      quotes: [
        { en: '"I’m holding back like this!! Why would you do that?!"', ja: '「ごんな状態゛で我慢じでるのにぃ！！なんでぇえ゛え゛！」', cry: 'double' },
        { en: '"I can’t♡ My body’s breaking♡♡"', ja: '「もぉ゛だめ♡ 身゛体ごわれるぅ゛♡♡」', cry: 'double' },
        { en: '(Made to come... made to hold back... ugh♡♡)', ja: '（イかされて…我慢させられて…ぅう♡♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Breathless', 'edgingAddiction'],
      bubble: 'honey',
      quotes: [
        { en: '"Edging now!?♡ My body’s going crazy♡♡"', ja: '「今寸止めっ！？♡ 身体おかしくなっちゃうよぉ♡♡」', cry: 'double' },
        { en: '"I’m breaking...♡♡ I’m going to break...♡♡♡"', ja: '「壊れる…っ♡♡ あたし壊れされる…♡♡♡」', cry: 'double' },
        { en: '(Holding back after coming so much... it’s too much♡♡♡)', ja: '（いっぱいイった後の我慢……ヤバすぎる♡♡♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"I’m still so close...♡ Hold back!? I can’t♡"', ja: '「余韻だけでもイきそうなんだよ…？♡ 我慢！？無理ぃ♡」', cry: 'twitch' },
        { en: '(I’ve already come so much... Now I have to hold back too...)', ja: '（もういっぱいイったのに……今度は我慢しながらとか…）', cry: 'waist' },
      ],
    },
    {
      when: ['DesperateToCum'],
      bubble: 'honey',
      quotes: [
        { en: '"No!♡♡ I can’t hold back!♡♡"', ja: '「嫌だぁ！♡♡ 我慢 できないよぉ！♡♡」', cry: 'double' },
        { en: '"I want to come!♡ I can’t hold it!♡"', ja: '「イきたい！♡  我慢とか無理だってぇ！♡」', cry: 'double' },
        { en: '(I want to come!♡ I’ll do it anyway!♡♡)', ja: '（イきたい！♡ 勝手にイってやるぅ！♡♡）', cry: 'lean' },
        { en: '(No more... I’m not holding back!♡)', ja: '（もう無理……我慢とかありえないっ！♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Battered', 'edgingAddiction'],
      bubble: 'pulse',
      quotes: [
        { en: '(...Even I... can’t anymore♡♡)', ja: '（……流石に…… もうむりぃ♡♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Battered'],
      bubble: 'pulse',
      quotes: [
        { en: '"Stop... It hurts to hold back..."', ja: '「やめてっ……我慢苦しいのに…」', cry: 'sharp' },
        { en: '(In this state...?)', ja: '（こんな状態でそんなの……）', cry: 'waist' },
        { en: '(Wait... I’m hurting...)', ja: '（ちょっと…あたし今辛くて…）', cry: 'waist' },
      ],
    },
    {
      when: ['Aroused', 'edgingAddiction'],
      bubble: 'honey',
      quotes: [
        { en: '(More♡♡ I want to hold back longer!♡♡)', ja: '（もっと♡♡ もっと我慢したい！♡♡）', cry: 'waist' },
        { en: '(A big one’s coming♡ ...Hold on!♡♡)', ja: '（すごいの来るっ♡ …まだ我慢っ！♡♡）', cry: 'waist' },
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'honey',
      quotes: [
        { en: '"No!♡ I can’t stop myself!♡"', ja: '「嫌だっ！♡ 自分で我慢とか無理だよ！♡」', cry: 'twitch' },
        { en: '"Why make me do this?♡"', ja: '「なんでこんなこと させるのぉ？♡」', cry: 'twitch' },
        { en: '(Edge myself?♡♡ I can’t hold it anymore...)', ja: '（寸止めしろってこと？♡♡ もう我慢無理なのに……）', cry: 'waist' },
        { en: '(Please stop this♡)', ja: '（こんなのやめてよぉお♡）', cry: 'waist' },
      ],
    },
    {
      when: ['edgingAddiction'],
      bubble: 'heart',
      quotes: [
        { en: '(Hold back again... longer...♡♡)', ja: '（また我慢する……もっと…♡♡）', cry: 'waist' },
        { en: '(If I hold it this long♡ Again...♡♡♡)', ja: '（こんなに我慢したら♡ また……っ♡♡♡）', cry: 'waist' },
      ],
    },
    {
      bubble: 'cloud',
      quotes: [
        { en: '"No! I’m trying to hold back!"', ja: '「嫌っ！あたし我慢しようとしてるのよ！」', cry: 'twitch' },
        { en: '"Huh? Hold back...? By myself??"', ja: '「えっ？我慢するでしょ…？自分で？？」', cry: 'twitch' },
        { en: '(I don’t get it! Why...)', ja: '（意味わからないっ！なんでよ…）', cry: 'waist' },
      ],
    },
  ],
  selfEp: [
    {
      when: ['Frustrated'],
      bubble: 'heart',
      quotes: [
        { en: '"Please...♡"', ja: '「お願い…♡」', cry: 'loose' },
        { en: '"It’s okay, right?♡ Just a little!"', ja: '「いいよね？♡ ちょっとだけ！」', cry: 'sharp' },
      ],
      gagged: [
        { en: '(No air... My head’s buzzing...)', ja: '（酸欠で…頭がパチパチ…）', cry: 'waist' },
        { en: '(Please...♡)', ja: '（お願い…♡ ）', cry: 'loose' },
        l('(I’ll do it myself, okay?)', '（勝手にやっちゃうよ？）'),
      ],
    },
    {
      when: ['Aroused', 'Gagged', 'willPeak'],
      bubble: 'heart',
      quotes: [
        { en: '(This could do it... My hand’s moving on its own...)', ja: '（これイけそう…… 手が勝手に……）', cry: 'waist' },
      ],
    },
    {
      when: ['Aroused', 'willPeak'],
      bubble: 'heart',
      quotes: [
        { en: '"If I touch myself... I’ll come, you know...?♡"', ja: '「触ったら… イっちゃうよ……？♡」', cry: 'sharp' },
        { en: '(No♡ I’m already so close...)', ja: '（ダメ♡ もう イきそうなのに……）', cry: 'waist' },
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'milk',
      quotes: [
        { en: '"Here? Now? Do I have to...?"', ja: '「今ここで？やらなきゃ…ダメ？」', cry: 'loose' },
        { en: '"Fine! Why not?♡"', ja: '「別に！いいけどっ？♡」', cry: 'sharp' },
      ],
      gagged: [
        l('(Here... really?)', '（ここで……やるの？）'),
        { en: '(It hurts... but I want to feel good...♡)', ja: '（苦しいのに……気持ちよくなりたい…♡）', cry: 'waist' },
      ],
    },
    {
      when: ['Gagged', 'willPeak'],
      bubble: 'milk',
      quotes: [
        { en: '(I can barely breathe... Coming would make it worse...)', ja: '（苦しいのに…… イったらもっと苦しく……）', cry: 'loose' },
      ],
    },
    {
      when: ['willPeak'],
      bubble: 'milk',
      quotes: [
        { en: '"I’ll come if I touch myself now!"', ja: '「今触ったら あたしイっちゃう！」', cry: 'sharp' },
        { en: '(No... Not by my own hand...)', ja: '（やだぁ… 自分でなんて……）', cry: 'loose' },
      ],
    },
    {
      when: ['sameCardName'],
      conditions: [{ kind: 'playerState', operator: 'notHas', playerState: 'Gagged' }],
      bubble: 'milk',
      quotes: [
        { en: '"Again...? I don’t want to anymore..."', ja: '「まだやるの……？ もうやだぁ……」', cry: 'sharp' },
        { en: '(No... Not by myself over and over...)', ja: '（やだよぉ…… 何回もひとりでっ…）', cry: 'loose' },
      ],
    },
    {
      bubble: 'cloud',
      quotes: [
        { en: '"Right here!? No!"', ja: '「いまここで！？嫌だっ！」', cry: 'twitch' },
        { en: '"I can’t do that here!"', ja: '「流石にこんなところで 出来ないよ！」', cry: 'twitch' },
      ],
      gagged: [
        { en: '(I can’t do that here!)', ja: '（こんなところで出来ないよ！）', cry: 'lean' },
        { en: '"Mmph! (I can barely breathe!)"', ja: '「むぐぅ！(苦しくて それどころじゃないっ！)」', cry: 'twitch' },
      ],
    },
  ],
  hold: [
    {
      when: ['orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"...If I could♡♡ ...I’d be doing it alreadyyy!♡♡"', ja: '「…できたらっ♡♡ …… もう…やっでるよぉ゛っ！♡♡」', cry: 'double' },
        { en: '"Don’t ask me to do something so haaarrd♡♡"', ja: '「難しいごどっ 言わないでよぉお゛お゛♡♡」', cry: 'double' },
        { en: '(Even if I can’t♡♡ I have to hold it!♡ Or I’ll come to death♡)', ja: '（無理でも♡♡ 我慢しなきゃ！♡ イき殺されるっ♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"Making me hold back...♡ when I’m like this is so cruel♡!"', ja: '「こんな身体で……♡ 我慢させるとかヒドいよぉ♡！」', cry: 'twitch' },
        { en: '"Hahh♡ Hahh♡ Hahh♡"', ja: '「ふーッ♡ ふーッ♡ ふーッ♡ 」', cry: 'twitch' },
        { en: '(I’m dying♡ I’ve got to hold back...♡)', ja: '（死ぬぅ♡ 我慢しなきゃ…♡）', cry: 'waist' },
      ],
    },
    {
      when: ['held'],
      bubble: 'honey',
      quotes: [
        { en: '"Hold back even more?♡♡"', ja: '「これ以上我慢なんてっ♡♡」', cry: 'twitch' },
        { en: '"Still not allowed to come!?"', ja: '「まだイっちゃ ダメなのっ！？」', cry: 'twitch' },
        { en: '"I can’t...♡ Please let me come...♡♡"', ja: '「無理ぃ……♡ イかせてください……♡♡」', cry: 'double' },
        { en: '(I need to catch my breath...)', ja: '（呼吸を…何とか 整えないとヤバい…）', cry: 'waist' },
        { en: '(I can’t...♡ I can’t hold back...♡♡)', ja: '（無理……♡ 我慢無理……♡♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Aroused'],
      bubble: 'heart',
      quotes: [
        { en: '"I don’t want to wait!! I want to come..."', ja: '「我慢嫌だ！！イきたいのに……」', cry: 'twitch' },
        l('"Would anyone notice if I did...?"', '「こっそりイってもバレないかな…」'),
        { en: '"I’ll try...♡ I might not manage..."', ja: '「頑張るけど……♡ 無理かも……」', cry: 'waist' },
        { en: '(I can’t...♡ I can’t hold back...♡♡)', ja: '（無理……♡ 我慢無理……♡♡）', cry: 'lean' },
        l('(Maybe it’ll feel even better if I wait♡)', '（我慢したらもっと気持ちいいかも♡ ）'),
      ],
    },
    {
      bubble: 'cloud',
      quotes: [
        { en: '"I have to distract myself..."', ja: '「何とか気を そらさなきゃ…」', cry: 'loose' },
        { en: '"Hold back... This is nothing!"', ja: '「我慢……こんなの何ともないっ！」', cry: 'sharp' },
        { en: '(Hold on... Hold on...)', ja: '（我慢……我慢よ……）', cry: 'loose' },
      ],
    },
  ],
  utility: [
    {
      when: ['orgasmCrisis'],
      bubble: 'honey',
      quotes: [
        { en: '"I can’t think straight♡♡"', ja: '「あたまはたらかにゃい♡♡」', cry: 'double' },
        { en: '"What... am I...♡♡ I can’t do that now♡♡"', ja: '「なに…を…♡♡ それどこじゃっ♡♡」', cry: 'double' },
        { en: '(I don’t...♡♡ understand anymore...♡)', ja: '（もう……♡♡ よくわからない……♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"I’ve come too much...♡ Give me a second♡!"', ja: '「イきすぎてっ……♡ ちょっと待って♡！」', cry: 'twitch' },
        { en: '"Will that actually help!?♡"', ja: '「それっ、何とかなるの！？♡」', cry: 'twitch' },
        { en: '(What am I supposed to do now♡)', ja: '（こんなの もうどうしようもっ♡）', cry: 'waist' },
      ],
    },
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
        { en: '(Hah... Hah...)', ja: '（はぁ…、はぁ…。）', cry: 'loose' },
      ],
    },
  ],
  charm: [
    {
      when: ['MultipleOrgasmsTorture'],
      bubble: 'pulse',
      quotes: [
        { en: '"No!! No charming, I’ll break♡♡!!"', ja: '「無理！！誘惑だめ、壊゛れるっ♡♡！！」', cry: 'double' },
        { en: '"No more♡! I can’t take another one♡♡!!"', ja: '「もう無理♡！これ以上 イがざれるの無理っ♡♡！！」', cry: 'double' },
        { en: '"Please stop♡ It hurts so much♡♡"', ja: '「もう許しでぇ♡ イがざれるの辛いぃ♡♡」', cry: 'double' },
      ],
      gagged: [
        { en: '(I can’t♡! Don’t make me come again♡♡!!)', ja: '（もう無理♡！これ以上 イかされたくない♡♡！！）', cry: 'lean' },
        { en: '(Please stop♡ I can’t breathe♡♡)', ja: '（もう許してぇ♡ 息が、苦しいっ♡♡）', cry: 'lean' },
      ],
    },
    {
      when: ['Breathless'],
      bubble: 'honey',
      quotes: [
        { en: '"I already came! He made me♡♡"', ja: '「もうイった！イかされたってば♡♡」', cry: 'twitch' },
        { en: '"Please♡ It still hurts♡♡"', ja: '「お願い♡イかされたばっかで辛いの♡♡」', cry: 'twitch' },
        { en: '"No more♡! I can’t take any more!"', ja: '「もう無理♡！これ以上は無理じゃん！」', cry: 'twitch' },
        { en: '"No, please...♡♡"', ja: '「ダメ、許してぇ…♡♡」', cry: 'sharp' },
        { en: '(I don’t want that again...♡)', ja: '（もうイかされたくないよぉ……♡）', cry: 'waist' },
      ],
      gagged: [
        { en: '(I can’t♡! Don’t provoke him...!)', ja: '（もう無理♡！これ以上 煽るなんて……！）', cry: 'twitch' },
        { en: '(I don’t want that again...♡)', ja: '（もうイかされたくないよぉ……♡）', cry: 'waist' },
      ],
    },
    {
      when: ['Battered'],
      bubble: 'pulse',
      quotes: [
        { en: '"Stop... I’m scared..."', ja: '「やめてっ……怖い…」', cry: 'waist' },
        { en: '(If I provoke him like this...)', ja: '（こんな状態で煽ったら……）', cry: 'waist' },
        { en: '(If he attacks now...)', ja: '（ちょっと…あたし今襲われたら…）', cry: 'waist' },
      ],
      gagged: [
        { en: '"Mmph... (I can’t)"', ja: '「むぐぅ…(できないよぉ)」', cry: 'twitch' },
        { en: '(Like this? In my condition...?)', ja: '（こんな状態でそんなの……）', cry: 'waist' },
        { en: '(My breath... I can’t... Not now...)', ja: '（息が…今は……無理ぃ）', cry: 'lean' },
      ],
    },
    {
      when: ['DesperateToCum'],
      bubble: 'heart',
      quotes: [
        { en: '"Let’s do that! Hurry♡♡"', ja: '「それしよ！早くぅ♡♡」', cry: 'sharp' },
        { en: '"I want to come♡ So badly♡♡"', ja: '「イきたい♡イきたいイきたい♡♡」', cry: 'sharp' },
      ],
      gagged: [
        { en: '(Hurry...♡ Let me do it...♡♡)', ja: '（早くぅ…♡ 早くやらせて……♡♡）', cry: 'waist' },
        { en: '(I want to come♡ So badly♡♡)', ja: '（イきたい♡イきたいイきたい♡♡）', cry: 'waist' },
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
        { en: '"Ugh!♡ You want me to, right!?"', ja: '「くっ！♡ やらせ たいんでしょっ！？」', cry: 'twitch' },
        { en: '"It’s gross... but I have to...♡"', ja: '「気持ち悪いけど……しかたなく……♡」', cry: 'loose' },
        l('(What will it do to me...?♡♡)', '（こいつ…何してくるのかな……♡♡）'),
        { en: '(Oh no... It’ll ruin me...♡♡)', ja: '（やばいよ……滅茶苦茶に　されちゃうんだ……♡♡）', cry: 'loose' },
      ],
      gagged: [
        { en: '(Will this... make me feel good...?♡♡)', ja: '（これ…気持ちよくしてくれるのかな……♡♡）', cry: 'loose' },
        { en: '(It hurts... but I want to feel good...♡)', ja: '（苦しいのに……気持ちよくなりたい…♡）', cry: 'waist' },
      ],
    },
    {
      when: ['softBody'],
      bubble: 'pant',
      quotes: [
        { en: '"Don’t let it do whatever it wants!"', ja: '「これに好き勝手　させるとかダメだって！」', cry: 'twitch' },
        { en: '"No way! I hate it!"', ja: '「あり得ない！嫌だぁ！」', cry: 'twitch' },
        { en: '"Disgusting... Ugh..."', ja: '「気持ち悪いぃ……ぅええ」', cry: 'waist' },
        { en: '(No, no, no! I have to resist!♡)', ja: '（ダメダメダメ！ 抵抗しなくちゃっ！♡）', cry: 'lean' },
        { en: '(No... Please stop...)', ja: '（嫌だよ…淫神さまやめてぇ…）', cry: 'waist' },
      ],
    },
    {
      when: ['male', 'Aroused'],
      bubble: 'milk',
      quotes: [
        { en: '"He’ll make me feel good...♡"', ja: '「気持ちよくしてもらえる……♡」', cry: 'loose' },
        { en: '"Let’s hurry♡♡"', ja: '「早くやろうよ～♡♡」', cry: 'loose' },
        l('"Let me do it♡♡"', '「やらせてっ♡♡」'),
      ],
      gagged: [
        { en: '(Now I want it...♡♡)', ja: '（欲しくなっちゃった…♡♡）', cry: 'loose' },
        { en: '(It hurts... but I want to feel good...♡)', ja: '（苦しいのに……気持ちよくなりたい…♡）', cry: 'waist' },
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

configureFixed({SILENT_REACTION:[SILENT_REACTION],NO_SPEECH:[NO_SPEECH],...REACTION_TABLES});
