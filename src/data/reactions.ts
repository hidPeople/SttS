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

// 各表の先頭から一致する行を選ぶ。idle は先頭の一致グループと該当する idleFor の追加分、portrait は同じ優先度の行をまとめて抽選。
export const REACTION_TABLES: Record<ReactionTable, ReactionRule[]> = {
  idle: [
    {
      pool: '飢餓', when: ['Starvation'], bubble: 'bleed',
      quotes: [
        { en: '"What do I do...?"', ja: '「どうすれば……」', cry: 'loose' },
        { en: '"...I’ve lost my voice..."', ja: '「……声、出ない……」', cry: 'waist' },
        { en: '"Ngh... I can’t fall yet..."', ja: '「っ……まだ、倒れられない……」', cry: 'sharp' },
        { en: '(Water... I’m so thirsty...)', ja: '（水……喉が渇いて……）', cry: 'loose' },
        { en: '(I have to get some energy... somehow...)', ja: '（何とかして……精力をもらわないと……）' },
        { en: '(If I close my eyes... I might never open them again...)', ja: '（目を閉じたら……もう開かない気がする……）', cry: 'waist' },
        { en: '(Am I... still here...?)', ja: '（あたし……まだ、ここにいる……？）', cry: 'lean' },
      ],
    },
    {
      idleFor: ['飢餓'], when: ['prologue'], bubble: 'bleed',
      quotes: [
        { en: '"Is that... my god...?"', ja: '「淫神さま……なの……？」' },
        { en: '"...Can you still hear me...?"', ja: '「……まだ、聞こえてる……？」', cry: 'loose' },
        { en: '(That voice... I didn’t dream it, did I...?)', ja: '（あの声……夢じゃ、ないよね……？）', cry: 'loose' },
        { en: '(Do I want power...? Of course I do...!)', ja: '（力が欲しいかって……欲しいよ……！）', cry: 'waist' },
        { en: '(...That mist... like in the story...?)', ja: '（……霧……おとぎ話の、あの……？）' },
      ],
    },
    {
      pool: '満身創痍', when: ['Battered'], bubble: 'pulse',
      quotes: [
        { en: '"Come on, knees... do as I say...!"', ja: '「っ……膝、言うこときいてよ……！」', cry: 'twitch' },
        { en: '"I’m standing... See? Still standing..."', ja: '「た、立ってる……ちゃんと、立ってるって……」', bubble: 'dizzy', cry: 'waist' },
        { en: '"Hah... everything’s gone dark..."', ja: '「はぁっ……目の前、真っ暗……」', bubble: 'dizzy', cry: 'lean' },
        { en: '"...No. I won’t let it end here...!"', ja: '「……やだ。ここで終わるの、やだ……！」', cry: 'sharp' },
        { en: '(My legs... no strength left...)', ja: '（足に……力、入んない……）', bubble: 'gasp', cry: 'waist' },
        { en: '(If I sit down... I’ll never get back up...)', ja: '（座ったら最後だ……もう立てない……）', cry: 'loose' },
        { en: '(...Huh? How long have I been holding my breath...?)', ja: '（……あれ？ いつから息、止めてた……？）', bubble: 'bleed', cry: 'waist' },
        { en: '(Hands, quit shaking... just for a second!)', ja: '（手、震えるなっ……今だけでいいから！）', cry: 'waist' },
        { en: '(I haven’t... lost yet...!)', ja: '（まだ……あたし、負けてない……！）', bubble: 'wing' },
      ],
    },
    {
      pool: '連続アクメ拷問', when: ['MultipleOrgasmsTorture'], bubble: 'bleed',
      quotes: [
        { en: '"Ngh... how many...? I’ve lost count..."', ja: '「もぉ゛……何回……っ、数えらんない……」', cry: 'lean' },
        { en: '"Hah, hah... air... can’t breathe...!"', ja: '「はっ、はっ……息っ……吸えな……！」', bubble: 'gasp', cry: 'lean' },
        { en: '"Did I... just black out...?"', ja: '「あたし……今、気ぃ失ってた……？」', bubble: 'dizzy', cry: 'waist' },
        { en: '"No, my eyes are open... why can’t I see...?"', ja: '「やだ、目が……開けてるのに、見えな……」', cry: 'lean' },
        { en: '"Ahh... I can’t stay on my feet..."', ja: '「あ゛……もう、立ってるの、むり……っ」', bubble: 'pulse', cry: 'lean' },
        { en: '"...Hey... can you hear me...?"', ja: '「……ねぇ……あたしの声、聞こえてる……？」', bubble: 'gasp', cry: 'waist' },
        { en: '(It’s stopped... why am I still jerking...?!)', ja: '（止まってるのに……まだ身体が跳ねるっ……！）', bubble: 'overload', cry: 'lean' },
        { en: '(How much of that... do I even remember...?)', ja: '（あたし……どこまで、ちゃんと覚えてる……？）', cry: 'waist' },
        { en: '(I’m breathing... but it’s nowhere near enough...!)', ja: '（息っ……吸ってるのに、全然足りない……！）', bubble: 'gasp', cry: 'lean' },
        { en: '(...One finger... I can’t even move that...?)', ja: '（……指、一本……それすら動かせないの……？）', bubble: 'pulse', cry: 'waist' },
        { en: '(Oh no... I’m slipping away again...)', ja: '（やだ……また、意識……飛んじゃう……）', cry: 'lean' },
        { en: '(I’m so far... past my limit...)', ja: '（もうとっくに……限界、超えてるよぉ……）', bubble: 'overload', cry: 'lean' },
        { en: '(...Keep my eyes open... keep them...)', ja: '（……目、閉じちゃダメ……閉じちゃ……）', bubble: 'dizzy', cry: 'lean' },
      ],
    },
    {
      pool: 'イキ地獄', when: ['OrgasmsHell'], bubble: 'overload',
      quotes: [
        { en: '"I just came... and again, and again..."', ja: '「イったばっかりなのに……また、何回も……っ」', cry: 'waist' },
        { en: '"E-enough... just stop for a bit..."', ja: '「も、もういいっ……少し、止まってて……」', bubble: 'pulse', cry: 'twitch' },
        { en: '"Hah... the floor’s swaying...!"', ja: '「はぁっ……床、ぐらぐらする……！」', bubble: 'dizzy', cry: 'twitch' },
        { en: '"...How do I breathe properly again...?"', ja: '「……ちゃんと息するの、どうやるんだっけ……？」', bubble: 'bleed', cry: 'waist' },
        { en: '"Hoo... hoo... I can’t get it back..."', ja: '「ふーっ……ふーっ……だめ、戻んない……」', bubble: 'gasp', cry: 'waist' },
        { en: '(The next one hits before it’s over... I can’t think...)', ja: '（ひとつ終わる前に、次が来て……頭、ぐちゃぐちゃ……）', cry: 'lean' },
        { en: '(...Huh? Am I standing up...?)', ja: '（……あれ？ あたし、今立ってる……？）', bubble: 'dizzy', cry: 'waist' },
        { en: '(It’s finally quiet... right...?)', ja: '（やっと静かに……なった、よね……？）', bubble: 'bleed', cry: 'loose' },
        { en: '(So many times... how could my body take that...?!)', ja: '（あんなに何度も……身体、もつわけないよ……！）', bubble: 'pulse', cry: 'waist' },
        { en: '(It’s going black around the edges...)', ja: '（視界の端、黒くなってきた……）', bubble: 'dizzy', cry: 'lean' },
        { en: '(My heartbeat’s ringing in my ears...)', ja: '（心臓の音、耳の中まで響いてる……）', bubble: 'rupture', cry: 'waist' },
      ],
    },
    {
      pool: '息も絶え絶え', when: ['Breathless'], bubble: 'pant',
      quotes: [
        { en: '"Hah... hah... wait a little longer..."', ja: '「はぁっ……はぁっ……まだ、待って……」', cry: 'waist' },
        { en: '"At least... let me catch my breath..."', ja: '「っ……息くらい、整えさせてよぉ……」', bubble: 'gasp', cry: 'sharp' },
        { en: '"My legs... they’re shaking so hard...!"', ja: '「もう……足、がくがくなんだけど……！」', bubble: 'dizzy', cry: 'loose' },
        { en: '"Eek... th-that startled me... another shiver..."', ja: '「ひゃっ……び、びっくりした……また震えた……」', cry: 'sharp' },
        { en: '"Phew... maybe now... no, not yet..."', ja: '「ふぅ……今なら……ううん、まだ無理っ……」', bubble: 'gasp', cry: 'waist' },
        { en: '(Slowly... in, out... once more...)', ja: '（ゆっくり……吸って、吐いて……もう一回……）' },
        { en: '(One wrong move... my knees might buckle again...)', ja: '（力入れたら……また膝、抜けそう……）', bubble: 'dizzy', cry: 'loose' },
        { en: '(...Too winded to think straight...)', ja: '（……息が上がって、考えがまとまんない……）', bubble: 'bleed', cry: 'waist' },
        { en: '(I’ve come plenty already... still shaking...)', ja: '（もういっぱいイったってば……まだ震えてる……）', bubble: 'overload', cry: 'waist' },
        { en: '(My heart’s still pounding...)', ja: '（まだ、胸がどきどきしてる……）', bubble: 'pulse', cry: 'loose' },
      ],
    },
    {
      pool: '我慢値多め', when: ['heldFull'], bubble: 'honey',
      quotes: [
        { en: '"Ngh♡ If I slip I’ll come..."', ja: '「んっ♡ …気抜いたらイきそう…」', cry: 'waist' },
        { en: '"Hold it... hold it, hold it..."', ja: '「我慢…我慢我慢……」' },
        { en: '"Can’t come... gotta hold on..."', ja: '「イっちゃだめ…耐えなきゃ……」', bubble: 'pulse', cry: 'sharp' },
        { en: '"Wait... just breathing is enough...♡"', ja: '「ちょっ……息するだけで……っ♡」', bubble: 'nectar', cry: 'waist' },
        { en: '"I won’t move... please, settle down..."', ja: '「もう……動かないからっ……お願い、収まってぇ……」', bubble: 'gasp', cry: 'waist' },
        { en: '(Oh no... if I move I might come♡♡)', ja: '（ヤバっ… 動いたらイっちゃうかも♡♡）', cry: 'waist' },
        { en: '(Just keeping still... takes everything...!)', ja: '（じっとしてるだけで……精いっぱい……！）', bubble: 'pulse', cry: 'loose' },
        { en: '(If anyone spoke to me now... that alone...)', ja: '（今、誰かに声かけられたら……それだけでっ……）', cry: 'waist' },
        { en: '(No, no... just a little longer...!)', ja: '（だめだめっ……あと、ちょっとだけ……！）', bubble: 'heart', cry: 'waist' },
        { en: '(Holding my breath... only makes it worse...)', ja: '（息止めたら……よけい苦しいっ……）', bubble: 'pant', cry: 'loose' },
        { en: '(...That was close...♡)', ja: '（……今の、危なかったぁ……♡）', bubble: 'nectar', cry: 'loose' },
      ],
    },
    {
      pool: '我慢値少なめ', when: ['held'], bubble: 'nectar',
      quotes: [
        { en: '"It still... feels too good..."', ja: '「まだ…気持ちいいの収まらない……」', cry: 'loose' },
        { en: '"Just don’t come..."', ja: '「このままイかないように…」', bubble: 'milk', cry: 'loose' },
        { en: '"Phew... all right... oh, maybe not yet..."', ja: '「ふぅ……よしっ……あ、まだダメかも……」', bubble: 'milk' },
        { en: '"Mm... I’m okay. I’m holding on..."', ja: '「ん……大丈夫。あたし、我慢できてる……」', bubble: 'cloud' },
        { en: '"Little by little... yeah, little by little..."', ja: '「少しずつ……うん、少しずつね……」', bubble: 'pant', cry: 'loose' },
        { en: '(Just until... I calm down a little...)', ja: '（もう少し……落ち着くまで……）', bubble: 'milk', cry: 'loose' },
        { en: '(...Think of nothing. Nothing at all...)', ja: '（……何も考えない。なーんにも……）', bubble: 'cloud' },
        { en: '(As soon as I forget, it creeps back...♡)', ja: '（忘れた頃に、またじわって来る……♡）', cry: 'waist' },
        { en: '(Better catch my breath... while I can...)', ja: '（今のうちに……息、整えとこ……）', bubble: 'pant' },
        { en: '(Maybe I’m better at this than I thought...?)', ja: '（あたし、意外と我慢強いんじゃ……？）', bubble: 'wing' },
      ],
    },
    {
      pool: '快楽渇望', when: ['DesperateToCum'], bubble: 'burst',
      quotes: [
        { en: '"I can’t wait♡ Hey, I know you hear me!"', ja: '「もう待てないっ♡ ……ねぇ、聞こえてるでしょおっ！」', cry: 'twitch' },
        { en: '"I’ll do anything... please, one more time♡♡"', ja: '「あたし、何でもするから……お願い、もう一回っ♡♡」', bubble: 'heart', cry: 'lean' },
        { en: '"We can think later... I want it now!"', ja: '「考えるの、あとでいいじゃんっ……今がいいのぉ……！」', bubble: 'avalanche', cry: 'twitch' },
        { en: '"H-hey... even if you tell me no, I...♡"', ja: '「ね、ねぇ……ダメって言われても、あたし……っ♡」', bubble: 'nectar', cry: 'waist' },
        { en: '"That’s it... I’m going first, okay?!"', ja: '「もういいっ……あたしから、行っちゃうよっ！？」', bubble: 'wing', cry: 'twitch' },
        { en: '"I’ll wait, I will... I can’t after all♡♡"', ja: '「待つ、待つから……っ、やっぱ無理ぃ……♡♡」', bubble: 'breach', cry: 'twitch' },
        { en: '(I should run... why? I want more...♡)', ja: '（逃げなきゃ……って、何で？ もっと欲しいのに……♡）', bubble: 'bleed', cry: 'waist' },
        { en: '(Oh no... was I about to beg...?)', ja: '（だめ……今、あたし、お願いしようとした……？）', bubble: 'milk', cry: 'loose' },
        { en: '(Anything... just hurry... hurry...!)', ja: '（何でもいいから、早く……早くぅ……！）', bubble: 'avalanche', cry: 'lean' },
        { en: '(...Maybe I’ll go ahead on my own...♡)', ja: '（……もう、勝手にやっちゃおうかな……♡）', bubble: 'wing' },
        { en: '(Hold back... why should I have to?!)', ja: '（我慢なんて……何でしなきゃいけないのっ！？）', bubble: 'heart', cry: 'waist' },
        { en: '(It’s all I can think about... fine by me♡♡)', ja: '（頭の中、そればっかり……もう、それでいいや……♡♡）', bubble: 'avalanche', cry: 'lean' },
        { en: '(...Was I always this impatient...?)', ja: '（……あたし、こんなに待てない子だったっけ……？）', bubble: 'heart', cry: 'loose' },
      ],
    },
    {
      pool: '快楽焦燥', when: ['Frustrated'], bubble: 'heart',
      quotes: [
        { en: '"Ugh... sitting still is worse...!"', ja: '「もぉっ……じっとしてる方が、つらいってぇ……！」', cry: 'twitch' },
        { en: '"Hey, just a little... just a little bit♡"', ja: '「ねぇ、ちょっとだけ……ちょっとだけでいいからぁ♡」', bubble: 'milk', cry: 'waist' },
        { en: '"Oh, come on! I can’t get anything done!"', ja: '「あぁもうっ！ 気になって、何にも手につかないっ」', bubble: 'wing', cry: 'sharp' },
        { en: '"...How long do I have to wait...?"', ja: '「……あたし、いつまで待てばいいのぉ……？」', cry: 'loose' },
        { en: '"I can hold back... I can, but...!"', ja: '「我慢できるもん……っ、できる、けどぉ……！」', bubble: 'honey', cry: 'waist' },
        { en: '(Calm down... come on, calm down...!)', ja: '（落ち着け……落ち着けってば、あたしっ……！）', bubble: 'pulse', cry: 'loose' },
        { en: '(Not yet? ...Now? ...Still no...?)', ja: '（まだ？ ……もういい？ ……まだぁ……？）', bubble: 'milk', cry: 'waist' },
        { en: '(Just a little... no one would notice, right?♡)', ja: '（今なら、ちょっとくらい……バレないよね？♡）', bubble: 'wing' },
        { en: '(I can’t distract myself much longer...)', ja: '（気をそらすの、もう限界かも……）', bubble: 'gasp', cry: 'loose' },
        { en: '(The less I think about it, the more I want it...)', ja: '（考えないようにするほど、欲しくなる……っ）', cry: 'waist' },
        { en: '(Ugh... quit getting your hopes up, girl...!)', ja: '（もうっ……勝手に期待しないでよ、あたし……！）', bubble: 'milk', cry: 'loose' },
      ],
    },
    {
      pool: '火照り', when: ['InHeat'], bubble: 'milk',
      quotes: [
        { en: '"...Hot! Even my cheeks are burning..."', ja: '「……あつっ。ほっぺまで熱いよぉ……」', cry: 'loose' },
        { en: '"Hey... am I making a weird face...?"', ja: '「ね、あたし今……変な顔してない……？」' },
        { en: '"Hoo...♡ Pretend you didn’t hear that!"', ja: '「ふぅ……っ♡ ……今の、聞かなかったことにして！」', bubble: 'splash', cry: 'sharp' },
        { en: '"N-no... it’s just hot in here!"', ja: '「ち、ちがうってば……暑いだけっ！」', bubble: 'wing', cry: 'sharp' },
        { en: '(Fanning myself isn’t helping at all...)', ja: '（手であおいでも、全然涼しくならない……）' },
        { en: '(Even my neck’s hot... am I blushing...?)', ja: '（首まで熱い……赤くなってるかな……）', cry: 'loose' },
        { en: '(Mm... thinking about it makes it worse...♡)', ja: '（んっ……意識すると、余計に……♡）', bubble: 'nectar', cry: 'loose' },
        { en: '(...Why am I grinning?!)', ja: '（……何であたし、にやけてんの！？）', bubble: 'wing' },
        { en: '(...Deep breath. Don’t make any funny noises...)', ja: '（……深呼吸。変な声、出さないように……）', bubble: 'pant' },
      ],
    },
    {
      pool: 'ムラムラ', when: ['Horny'], bubble: 'cloud',
      quotes: [
        { en: '"Hmm... I feel restless..."', ja: '「んー……何か、そわそわする……」', cry: 'loose' },
        { en: '"...Hehe. Oh, it’s nothing!"', ja: '「……えへへ。や、何でもないよっ」', bubble: 'milk' },
        { en: '"I might be a little distracted..."', ja: '「あたし、ちょっと気が散ってるかも……」' },
        { en: '"...Pull yourself together, girl!"', ja: '「……もぉ、しっかりしろっ、あたし！」', bubble: 'wing', cry: 'sharp' },
        { en: '(...What was I just thinking about...?)', ja: '（……今、何考えてたの、あたし……？）', bubble: 'bleed', cry: 'loose' },
        { en: '(It’s in my head... probably...)', ja: '（気のせい、気のせいっ……たぶん……）' },
        { en: '(Think about something else. Let’s see...)', ja: '（ほかのこと考えよ。えーっと……）', cry: 'loose' },
        { en: '(...Just a little wouldn’t hurt, would it...♡)', ja: '（……ちょっとだけなら、いいかなぁ……♡）', bubble: 'milk', cry: 'loose' },
        { en: '(Focus! ...On what, again...?)', ja: '（集中っ！ ……って、何にだっけ……？）', bubble: 'wing' },
      ],
    },
    {
      pool: '接続', when: ['defensiveInsert'], bubble: 'pant',
      quotes: [
        { en: '"...I can barely move like this..."', ja: '「……これじゃ、身動き取れないよ……」', cry: 'loose' },
        { en: '"Ngh... I’m stuck..."', ja: '「んっ……抜けない……」', bubble: 'gasp', cry: 'loose' },
        { en: '"Hey, how do I get away?!"', ja: '「ねぇ、どうやって離れたらいいのっ？」', bubble: 'cloud', cry: 'sharp' },
        { en: '"Come on... stay still for a second..."', ja: '「もうっ……少しは大人しくしててよぉ……」', bubble: 'milk', cry: 'loose' },
        { en: '(I’m trying not to move...)', ja: '（動かないようにしてるのに……）', cry: 'loose' },
        { en: '(How do I get loose...?)', ja: '（どうやって、離れよう……）', bubble: 'cloud' },
        { en: '(Now’s my chance... nice and slow...)', ja: '（今のうちに……そーっと……）', bubble: 'cloud', cry: 'loose' },
        { en: '(If I move, they’ll notice too...)', ja: '（こっちが動いたら、向こうも気づくよね……）', bubble: 'wing' },
        { en: '(Even staying still, I can’t ignore it...!)', ja: '（じっとしてても、気になる……！）', bubble: 'milk', cry: 'loose' },
      ],
    },
    {
      pool: '接続', when: ['maleInsert'], bubble: 'wing',
      quotes: [
        { en: '"Hehe, making that face already?"', ja: '「ふふっ、もうそんな顔しちゃうの？」' },
        { en: '"Hey, do you like it rougher?♡"', ja: '「ね、もっと激しい方が好き？♡」', bubble: 'milk' },
        { en: '"Watch me, my god! I’ll make him come in no time♡"', ja: '「淫神さま、見ててねっ！ すぐイかせちゃうから♡」', cry: 'sharp' },
        { en: '"Oh my, giving up already?"', ja: '「あれれ～？ もう降参しちゃう～？」', cry: 'loose' },
        { en: '"I haven’t even gotten serious yet♡"', ja: '「まだ本気出してないんだけどな～♡」', bubble: 'milk', cry: 'loose' },
        { en: '"Let’s see, how many more seconds can you last?"', ja: '「さぁて、あと何秒もつかなっ？」' },
        { en: '(Right, let’s finish him off and take his energy!)', ja: '（よしっ、さっさとイかせて 精力もらっちゃお！）' },
        { en: '(A little harder... or maybe slower?)', ja: '（もうちょっと激しく……んー、逆にゆっくりかな？）', bubble: 'cloud' },
        { en: '(...That face! So that’s what he likes♡)', ja: '（……今の顔！ そっか、あれがいいんだ♡）', bubble: 'milk' },
        { en: '(Let’s stop right here... hehe, it’s working♡)', ja: '（ここで一回、止まってみよ。……ふふっ、効いてる♡）' },
        { en: '(With my skills, this’ll be over in a flash!)', ja: '（あたしにかかれば、こんなの一瞬よっ！）' },
        { en: '(...Huh? He should’ve finished by now...)', ja: '（……あれ？ とっくにイってるはずなんだけど……）', bubble: 'cloud', cry: 'loose' },
        { en: '(Okay, next one’s the winner! ...Probably!)', ja: '（よーし、次で決める！ ……たぶん！）' },
        { en: '(If I finish him off now, I win♡)', ja: '（今のうちに決めちゃえば、あたしの勝ちっ♡）' },
        { en: '(I’m a genius... can’t wait to tell everyone!)', ja: '（あたしってば天才かも……帰ったら自慢しよっと！）', bubble: 'cloud' },
        { en: '(Act tough all you want... it’s all over your face♡)', ja: '（強がっちゃってぇ……顔に出てるってば♡）', bubble: 'milk', cry: 'loose' },
      ],
    },
    {
      pool: '接続', when: ['intrusion'], bubble: 'pant',
      quotes: [
        { en: '"Ugh... it’s still in there..."', ja: '「うぅ……まだ中にいる……」', cry: 'waist' },
        { en: '"Wait... that moved, didn’t it?!"', ja: '「ちょっと……今、動いたよねっ！？」', bubble: 'dizzy', cry: 'sharp' },
        { en: '"Come on... get out already...!"', ja: '「もぉ……早く出てってよぉ……！」', cry: 'sharp' },
        { en: '"...Ew, this feels awful..."', ja: '「……やだ、気持ち悪い……」', bubble: 'gasp', cry: 'waist' },
        { en: '(Maybe I can get it out now...)', ja: '（今のうちに、出せないかな……）', bubble: 'cloud' },
        { en: '(...It moved again...!)', ja: '（……また動いた……！）', bubble: 'dizzy', cry: 'loose' },
        { en: '(No... how long is it staying there...?)', ja: '（やだ……これ、いつまでいるの……？）', cry: 'loose' },
        { en: '(I can feel it even more when it’s quiet...)', ja: '（静かになると、余計にわかる……）', bubble: 'bleed', cry: 'loose' },
        { en: '(Ugh... just thinking about it gives me chills...)', ja: '（うぅ……考えたら鳥肌立ってきた……）', bubble: 'gasp', cry: 'waist' },
      ],
    },
    {
      pool: '口が塞がっている', when: ['Gagged'], bubble: 'pant',
      quotes: [
        { en: '(...You can’t hear me, can you...?)', ja: '（……声、届かないよね……）', cry: 'loose' },
        { en: '(Could I signal with my eyes...?)', ja: '（目で合図したら、わかるかな……？）', bubble: 'cloud' },
        { en: '(Mmph! ...Come on, notice me!)', ja: '（んーっ！ ……もう、気づいてよぉ！）', bubble: 'wing' },
        { en: '(...I have so much to say...)', ja: '（……言いたいこと、いっぱいあるのに……）', bubble: 'cloud', cry: 'loose' },
        { en: '(Slowly, through my nose... phew...)', ja: '（鼻で、ゆっくり……ふぅ……）', cry: 'loose' },
        { en: '(...Can’t I at least free my mouth...?)', ja: '（……何とか、口だけでも自由にならないかな……？）', bubble: 'cloud' },
        { en: '(Please, look this way...!)', ja: '（お願い、こっち見て……！）', bubble: 'gasp', cry: 'waist' },
      ],
    },
    {
      idleFor: ['満身創痍'], when: ['orgasmCrisis'], bubble: 'dizzy',
      quotes: [
        { en: '"Am I... still standing...?"', ja: '「あたし……まだ、倒れてない……？」', cry: 'waist' },
        { en: '"Everything’s gone black... so many times..."', ja: '「もう……何回も、目の前……真っ暗に……」', bubble: 'bleed', cry: 'lean' },
        { en: '(My body... gave out ages ago...)', ja: '（身体が……とっくに、ついていけてない……）', bubble: 'pulse', cry: 'lean' },
        { en: '(One more... I really won’t last...!)', ja: '（もう一回なんて……ほんとに、もたない……！）', bubble: 'rupture', cry: 'waist' },
      ],
    },
    {
      idleFor: ['満身創痍'], when: ['vaConnected'], bubble: 'gasp',
      quotes: [
        { en: '"I want to get away... but I’m too weak..."', ja: '「離れたいのに……力、入んない……」', cry: 'waist' },
        { en: '(I need to run... but my legs...)', ja: '（逃げなきゃ……なのに、足が……）', bubble: 'dizzy', cry: 'waist' },
        { en: '(No strength left to push back...)', ja: '（もう、押し返す力も……）', bubble: 'pulse', cry: 'waist' },
      ],
    },
    {
      idleFor: ['満身創痍'], when: ['held'], bubble: 'pulse',
      quotes: [
        { en: '"Just holding on... I might fall..."', ja: '「こらえるだけで……倒れそう……っ」', cry: 'waist' },
        { en: '(Where am I supposed to find the strength...?)', ja: '（これ以上、どこに力入れろっていうの……）', bubble: 'gasp', cry: 'waist' },
      ],
    },
    {
      idleFor: ['連続アクメ拷問'], when: ['vaInserted'], bubble: 'gasp',
      quotes: [
        { en: '"P-please... pull out... I can’t stand..."', ja: '「も、もう……抜いて……っ、立てな……」', cry: 'lean' },
        { en: '"...If you pull out... I might fall..."', ja: '「……抜けたら、あたし……倒れるかも……」', bubble: 'dizzy', cry: 'waist' },
        { en: '(Still connected...? I can’t feel...)', ja: '（まだ繋がってる……？ 感覚、もう……）', bubble: 'bleed', cry: 'lean' },
        { en: '(Gotta get away... where are my feet...?)', ja: '（離れなきゃ……でも、足、どこに……？）', bubble: 'dizzy', cry: 'lean' },
      ],
    },
    {
      idleFor: ['連続アクメ拷問'], when: ['intrusion'], bubble: 'bleed',
      quotes: [
        { en: '"Still... there...? No way..."', ja: '「まだ……いるの……？ うそ……」', cry: 'waist' },
        { en: '"Please... get out already..."', ja: '「お願い……もう、出てって……っ」', bubble: 'gasp', cry: 'lean' },
        { en: '(Every time it moves... I nearly black out...!)', ja: '（中のが動くたび……意識、飛びそう……！）', bubble: 'overload', cry: 'lean' },
        { en: '(Get out... I don’t want anything in there...)', ja: '（出てって……もう、何にも入っててほしくない……）', bubble: 'pant', cry: 'lean' },
      ],
    },
    {
      idleFor: ['連続アクメ拷問'], when: ['held'], bubble: 'pulse',
      quotes: [
        { en: '"I have nothing left to hold on with..."', ja: '「もぉ゛……こらえる力、残ってないよぉ……」', cry: 'lean' },
        { en: '(If I black out... I can’t hold...)', ja: '（気、失ったら……我慢、できな……）', bubble: 'bleed', cry: 'lean' },
        { en: '(Please... just for now... stop shaking...!)', ja: '（お願い、今だけ……震え、止まって……！）', bubble: 'rupture', cry: 'waist' },
      ],
    },
    {
      idleFor: ['イキ地獄'], when: ['vaInserted'], bubble: 'pulse',
      quotes: [
        { en: '"No, don’t move...! Pull out..."', ja: '「や、もう動かないで……っ！ 抜いてよぉ……」', cry: 'twitch' },
        { en: '(If they move now... it’ll start again...!)', ja: '（今、動かれたら……また、あれが……！）', bubble: 'overload', cry: 'waist' },
        { en: '(Please... come loose... I can’t...)', ja: '（お願い……抜けて……もう無理……）', bubble: 'gasp', cry: 'waist' },
      ],
    },
    {
      idleFor: ['イキ地獄'], when: ['intrusion'], bubble: 'gasp',
      quotes: [
        { en: '"Still in there... I hate this...!"', ja: '「まだ中で……っ、もうやだぁ……！」', cry: 'twitch' },
        { en: '(After coming so many times, it’s still in there...)', ja: '（あれだけイったのに、まだ出てってくれない……）', bubble: 'overload', cry: 'waist' },
        { en: '(...I’m scared it’ll move again...)', ja: '（……また動くの、怖い……）', bubble: 'dizzy', cry: 'waist' },
      ],
    },
    {
      idleFor: ['イキ地獄'], when: ['held'], bubble: 'overload',
      quotes: [
        { en: '"After all that... I still have to hold back...?"', ja: '「何回もイったのに……まだ、我慢しなきゃ……？」', cry: 'waist' },
        { en: '(No more... absolutely no more...!)', ja: '（もう、これ以上は……絶対、ダメ……！）', bubble: 'pulse', cry: 'waist' },
        { en: '(...If I relax, it won’t stop again...)', ja: '（……力抜いたら、また止まらなくなる……）', bubble: 'honey', cry: 'waist' },
      ],
    },
    {
      idleFor: ['息も絶え絶え'], when: ['vaInserted'], bubble: 'pant',
      quotes: [
        { en: '"Pull out... let me catch my breath..."', ja: '「一回……抜いてぇ……息、整えるから……」', cry: 'waist' },
        { en: '(I can’t get my breath back like this...)', ja: '（このままじゃ、息……戻んないよぉ……）', bubble: 'gasp', cry: 'waist' },
        { en: '(If I could just get away for a bit...)', ja: '（ちょっとでも離れられたら……）', cry: 'loose' },
      ],
    },
    {
      idleFor: ['息も絶え絶え'], when: ['intrusion'], bubble: 'gasp',
      quotes: [
        { en: '"...Ugh, don’t... don’t move now...!"', ja: '「……うっ、今はっ……動かないで……！」', cry: 'sharp' },
        { en: '(Every breath reminds me it’s in there...)', ja: '（息吸うたびに、中のが気になる……）', bubble: 'pant', cry: 'loose' },
        { en: '(Please... get out while you can...)', ja: '（今のうちに出てってよ……お願い……）', cry: 'waist' },
      ],
    },
    {
      idleFor: ['息も絶え絶え'], when: ['held'], bubble: 'pant',
      quotes: [
        { en: '"Hah... I keep holding my breath to hold back...!"', ja: '「はぁっ……我慢するのに、息止めちゃう……！」', cry: 'sharp' },
        { en: '(...I need air. But if I relax...)', ja: '（……息しなきゃ。でも、力抜いたら……っ）', bubble: 'gasp', cry: 'waist' },
        { en: '(Slowly... I can still hold on...)', ja: '（ゆっくり……まだ、我慢できるから……）', bubble: 'honey', cry: 'loose' },
      ],
    },
    {
      idleFor: ['連続アクメ拷問', 'イキ地獄', '息も絶え絶え'], when: ['Gagged'], bubble: 'gasp',
      quotes: [
        { en: '(Hah... through my nose... I can’t...!)', ja: '（はっ……鼻から……吸え、ないっ……！）', cry: 'lean' },
        { en: '(Can’t even speak... how can I ask for help...)', ja: '（声も……出せないのに……どうやって、助け……）', bubble: 'bleed', cry: 'waist' },
      ],
    },
    {
      idleFor: ['我慢値多め'], when: ['vaInserted'], bubble: 'pulse',
      quotes: [
        { en: '(If either of us moves... I can’t hold on...!)', ja: '（このままじゃ……どっちが動いても耐えられない……！）', cry: 'waist' },
      ],
    },
    {
      idleFor: ['我慢値多め'], when: ['defensiveInsert'], bubble: 'honey',
      quotes: [
        { en: '"Ngh, pull out...! Wait, don’t move now!"', ja: '「んっ、抜いて……！ ……あっ、今動かしたらダメっ！」', cry: 'twitch' },
      ],
    },
    {
      idleFor: ['我慢値多め'], when: ['defensiveInsert'], bubble: 'heart',
      quotes: [
        { en: '(Please... even the slightest move...♡)', ja: '（お願いっ……ちょっとでも動いたら……♡）', cry: 'waist' },
      ],
    },
    {
      idleFor: ['我慢値多め'], when: ['intrusion'], bubble: 'splash',
      quotes: [
        { en: '"W-why are you moving in there now...?!"', ja: '「な、何で今、中で動くのぉっ……！」', cry: 'twitch' },
        { en: '(I’m keeping so still...!)', ja: '（こっちはじっとしてるのにっ……！）', bubble: 'honey', cry: 'waist' },
        { en: '(Just for now... stay still in there...!)', ja: '（今だけでいいから……中で大人しくしてて……！）', bubble: 'pant', cry: 'waist' },
      ],
    },
    {
      idleFor: ['我慢値多め'], when: ['maleInsert'], bubble: 'wing',
      quotes: [
        { en: '"I-I’m still fine! How about you?!"', ja: '「あ、あたしはまだ平気だもんっ！ そっちは！？」', cry: 'twitch' },
        { en: '(First... I just have to make him come first!)', ja: '（先に……先にイかせればいいんだっ！）', bubble: 'honey', cry: 'waist' },
        { en: '(One more chance... I can’t last much longer...!)', ja: '（あと一回で決めなきゃ……あたしがもたないっ……！）', bubble: 'pulse', cry: 'waist' },
        { en: '(Better stop for now... I’ll call it teasing!)', ja: '（今は止まっとこ……焦らしてるってことにしよっ！）' },
      ],
    },
    {
      idleFor: ['我慢値少なめ'], when: ['defensiveInsert'], bubble: 'milk',
      quotes: [
        { en: '"Phew... can we ease apart, nice and slow...?"', ja: '「ふぅ……このまま、そーっと離れられない……？」', cry: 'loose' },
        { en: '(Until it’s out... hold on, hold on...)', ja: '（抜けるまで……我慢、我慢……）', bubble: 'honey' },
        { en: '(If I don’t move... I’ll be okay, right...?)', ja: '（動かなければ……何とかなる、よね……？）', cry: 'loose' },
      ],
    },
    {
      idleFor: ['我慢値少なめ'], when: ['intrusion'], bubble: 'wing',
      quotes: [
        { en: '"Hey... I was finally calming down...!"', ja: '「ちょっとぉ……せっかく落ち着いてきたのに……！」', cry: 'sharp' },
        { en: '(...Did it move? I imagined that, right...?)', ja: '（……今、中で動いた？ 気のせいだよね……？）', bubble: 'dizzy', cry: 'loose' },
        { en: '(Can’t it tell I’m holding on...?)', ja: '（こらえてるの、わかんないのかな……）', bubble: 'pant', cry: 'loose' },
      ],
    },
    {
      idleFor: ['我慢値少なめ'], when: ['maleInsert'], bubble: 'wing',
      quotes: [
        { en: '"Hehe, wanna see who can hold out longer?"', ja: '「ふふっ、どっちが長く我慢できるか 勝負する？」' },
        { en: '(At this rate... yeah, I’ve got more to spare!)', ja: '（このくらいなら……うん、あたしの方が余裕あるっ！）', bubble: 'cloud' },
        { en: '(If I suddenly go harder... who’ll come first...?)', ja: '（ここで急に激しくしたら……先にイくの、どっちだろ……？）', bubble: 'milk', cry: 'loose' },
        { en: '(Once I calm down, I’ll end this in one go. Right!)', ja: '（落ち着いたら一気に決めよ。……よしっ！）', bubble: 'honey' },
      ],
    },
    {
      idleFor: ['快楽渇望'], when: ['defensiveInsert'], bubble: 'burst',
      quotes: [
        { en: '"Hey, why’d you stop...? I can’t wait♡"', ja: '「ねぇ、何で止まってるの……待てないってばぁっ♡」', cry: 'twitch' },
        { en: '"Move... please...!"', ja: '「動いてよぉ……もう、お願いっ……！」', bubble: 'heart', cry: 'waist' },
        { en: '(...Maybe I could move first...♡)', ja: '（……こっちから動いたら、ダメかな……♡）', bubble: 'wing' },
        { en: '(I can’t make myself want to leave...)', ja: '（離れなきゃって……思えないよぉ……）', bubble: 'nectar', cry: 'waist' },
      ],
    },
    {
      idleFor: ['快楽渇望'], when: ['intrusion'], bubble: 'wing',
      quotes: [
        { en: '"N-no! I want YOU out of there!"', ja: '「ちっ、違うっ！ あんたには早く出てってほしいのっ！」', cry: 'twitch' },
        { en: '(No matter how badly I want it... not this!)', ja: '（いくらあたしが我慢できなくたって……これはイヤっ！）', bubble: 'bleed', cry: 'waist' },
        { en: '(Get it out... I want to do things my way...!)', ja: '（もうっ、今すぐ追い出して……あたしの好きにしたいのにぃ……！）', bubble: 'pant', cry: 'waist' },
      ],
    },
    {
      idleFor: ['快楽渇望'], when: ['maleInsert'], bubble: 'burst',
      quotes: [
        { en: '"I’m going first♡ I can’t wait!"', ja: '「もぉっ、あたしからいっちゃうよっ♡ 待てないもん！」', cry: 'twitch' },
        { en: '(I should finish him off... but just a little longer...♡)', ja: '（早くイかせなきゃ……でも、もうちょっとだけ……♡）', bubble: 'heart', cry: 'waist' },
        { en: '(Let’s go harder♡ Because I want to!)', ja: '（もっと激しくしよっ♡ ……あたしがそうしたいの！）', bubble: 'avalanche', cry: 'waist' },
        { en: '(Even if I come first... I’ll make him catch up♡)', ja: '（あたしが先でも……すぐ追いつかせればいいよねっ♡）', bubble: 'wing' },
      ],
    },
    {
      idleFor: ['快楽焦燥'], when: ['defensiveInsert'], bubble: 'heart',
      quotes: [
        { en: '"Making me wait like this... no fair...!"', ja: '「そのまま待つとか……ずるいってぇ……！」', cry: 'sharp' },
        { en: '(I’m the only one getting restless... ugh!)', ja: '（こっちばっかり、そわそわして……もうっ！）', bubble: 'milk', cry: 'loose' },
        { en: '(Will they move...? Why am I hoping they will?!)', ja: '（動くかな……？ ……って、期待してどうすんのっ！）', bubble: 'wing' },
      ],
    },
    {
      idleFor: ['快楽焦燥'], when: ['intrusion'], bubble: 'pant',
      quotes: [
        { en: '"It’s even harder to ignore when it’s quiet...!"', ja: '「静かになると……よけい気になるんだけどっ……！」', cry: 'sharp' },
        { en: '(When will it move again...?)', ja: '（次、いつ動くんだろ……）', bubble: 'bleed', cry: 'loose' },
        { en: '(Ugh... it won’t leave if I just wait...)', ja: '（やだ……じっと待ってたって、出てってくれないよね……）', bubble: 'gasp', cry: 'loose' },
      ],
    },
    {
      idleFor: ['快楽焦燥'], when: ['maleInsert'], bubble: 'wing',
      quotes: [
        { en: '"Hey, still not yet? I’m done waiting for you!"', ja: '「ねぇ、まだぁ？ あたし、もう待ってあげないよっ！」', cry: 'sharp' },
        { en: '(I meant to tease him... why am I more impatient?!)', ja: '（焦らすつもりだったのに……あたしの方が焦ってない！？）', bubble: 'milk', cry: 'loose' },
        { en: '(This is taking forever... faster next time!)', ja: '（じれったいなぁ……次、もうちょっと速くしちゃえ！）' },
        { en: '(I want to finish him off... why am I so restless...?)', ja: '（早くイかせたいのにっ……何であたしがそわそわしてんのぉ……）', bubble: 'heart', cry: 'waist' },
      ],
    },
    {
      idleFor: ['火照り', 'ムラムラ'], when: ['defensiveInsert'], bubble: 'milk',
      quotes: [
        { en: '"Mm... don’t look at my face..."', ja: '「んっ……顔、見ないでよぉ……」', cry: 'loose' },
        { en: '(...Just thinking we’re connected makes me blush...)', ja: '（……繋がってるって考えただけで、顔、熱っ……）', bubble: 'nectar', cry: 'loose' },
        { en: '(I should hurry and get away... right...?)', ja: '（早く離れなきゃ……だよね……？）', bubble: 'cloud' },
      ],
    },
    {
      idleFor: ['火照り', 'ムラムラ'], when: ['intrusion'], bubble: 'gasp',
      quotes: [
        { en: '"...Ugh, did that thing just move...?"', ja: '「……うっ、中のやつ……今、動いた……？」', cry: 'loose' },
        { en: '(It’s gross, but I can’t ignore it...)', ja: '（気持ち悪いのに、気になってしょうがない……）', bubble: 'milk', cry: 'loose' },
        { en: '(Don’t think about it... oh, I can’t...!)', ja: '（意識しちゃダメ……あぁもう、無理っ……）', bubble: 'bleed', cry: 'loose' },
      ],
    },
    {
      idleFor: ['火照り', 'ムラムラ'], when: ['maleInsert'], bubble: 'milk',
      quotes: [
        { en: '"Hey, you like that, don’t you? ...You’re blushing♡"', ja: '「ねっ、こういうの好きでしょ？ ……顔、赤いよっ♡」' },
        { en: '(...He can’t tell I’m blushing too, right?)', ja: '（……あたしまで赤くなってるの、バレてないよね？）', cry: 'loose' },
        { en: '(Let’s try that again... his reaction’s so funny♡)', ja: '（今の、もう一回やってみよっ。……反応が面白いんだもん♡）', bubble: 'wing' },
        { en: '(Hehe, that’s what a succubus can do!)', ja: '（ふふんっ、これがサキュバスの実力よ！）', bubble: 'wing' },
      ],
    },
    {
      idleFor: ['我慢値多め', '我慢値少なめ'], when: ['mildDesire'], bubble: 'milk',
      quotes: [
        { en: '"...Why am I grinning when I’m holding back...♡"', ja: '「……我慢してるのに、何でにやけちゃうのぉ……♡」', cry: 'loose' },
        { en: '(Funny... holding back makes me notice it more...)', ja: '（変だな……我慢してると、余計、気になって……）', bubble: 'nectar', cry: 'loose' },
        { en: '(So hot... was holding back always like this...?)', ja: '（身体、熱っ……我慢するのって、こんなだっけ……？）', bubble: 'honey', cry: 'loose' },
      ],
    },
    {
      idleFor: ['我慢値多め', '我慢値少なめ'], when: ['Frustrated'], bubble: 'heart',
      quotes: [
        { en: '"Ugh... I promised myself I’d hold back...!"', ja: '「もうっ……我慢するって決めたのにぃ……！」', cry: 'sharp' },
        { en: '"Hey, how many seconds...? How long is enough?"', ja: '「ねぇ、あと何秒？ ……何秒ならいいのっ？」', bubble: 'wing', cry: 'twitch' },
        { en: '(...Just a little longer. How many times now?!)', ja: '（……あとちょっと。あとちょっとって何回目よっ！）', bubble: 'honey', cry: 'waist' },
        { en: '(I want someone to tell me it’s okay...♡)', ja: '（あたし、早くいいよって言ってほしいんだ……♡）', bubble: 'milk', cry: 'loose' },
      ],
    },
    {
      idleFor: ['我慢値多め', '我慢値少なめ'], when: ['DesperateToCum'], bubble: 'breach',
      quotes: [
        { en: '"I’ll hold back... I will... I don’t want to♡♡"', ja: '「我慢するっ……するから……っ、やっぱやだぁっ♡♡」', cry: 'twitch' },
        { en: '"Tell me I can stop... right now...!"', ja: '「もういいって言ってよぉ……今すぐぅ……！」', bubble: 'heart', cry: 'lean' },
        { en: '(...Why am I holding back? That’s enough♡)', ja: '（……あたし、何で我慢してるの？ もういいじゃんっ♡）', bubble: 'avalanche', cry: 'waist' },
        { en: '(Not next time... next... no, right now...!)', ja: '（次は我慢しない……次……ううん、今、もうっ……！）', bubble: 'heart', cry: 'lean' },
        { en: '(Please, someone... decide for me...♡)', ja: '（お願い、誰か……あたしの代わりに決めてぇ……♡）', bubble: 'nectar', cry: 'waist' },
      ],
    },
    {
      idleFor: ['我慢値多め', '我慢値少なめ'], when: ['Gagged'], bubble: 'pant',
      quotes: [
        { en: '(Mmph... I want to say I’m holding on...!)', ja: '（んんっ……我慢してるって、伝えたいのに……！）', cry: 'waist' },
        { en: '(...Don’t hold my breath. Slowly, through my nose...)', ja: '（……息、詰めちゃダメ。鼻で、ゆっくり……）', bubble: 'gasp', cry: 'loose' },
      ],
    },
    {
      idleFor: ['快楽渇望', '快楽焦燥'], when: ['Gagged'], bubble: 'heart',
      quotes: [
        { en: '(Mmph! ...I can’t wait anymore!)', ja: '（んんっ！ ……もう、待てないってばぁ！）', cry: 'waist' },
        { en: '(I can’t say it... please notice...♡)', ja: '（言えないよぉ……気づいてよぉ……♡）', bubble: 'nectar', cry: 'waist' },
      ],
    },
    {
      idleFor: ['接続'], when: ['slimeIntrusion'], bubble: 'gasp',
      quotes: [
        { en: '"Ew... still so slimy..."', ja: '「うぇ……まだあのぬるぬるが……」', cry: 'waist' },
        { en: '"Ugh... just thinking about it gives me chills...!"', ja: '「やだっ……考えたら、ぞわってしたぁ……！」', bubble: 'dizzy', cry: 'sharp' },
        { en: '(That awful slime is inside me...)', ja: '（あの気持ち悪いスライムが体の中に…）', bubble: 'bleed', cry: 'waist' },
        { en: '(Ugh... how do I get that thing out...?)', ja: '（うぅ……あれ、どうやって追い出すの……？）', bubble: 'pant', cry: 'loose' },
        { en: '(I can barely look at it... and it’s in there...!)', ja: '（見た目だけでも無理なのに……それが、中に……！）', cry: 'waist' },
      ],
    },
    {
      idleFor: ['接続'], when: ['defensiveConnection', 'Gagged'], bubble: 'pant',
      quotes: [
        { en: '(Ngh... I can’t tell them to let go...!)', ja: '（んっ……離してって、言えない……！）', cry: 'waist' },
        { en: '(Please... look at my eyes. Notice me...!)', ja: '（お願い……目、見て。気づいてよぉ……！）', bubble: 'gasp', cry: 'loose' },
      ],
    },
    {
      idleFor: ['接続'], when: ['maleInsert', 'Gagged'], bubble: 'wing',
      quotes: [
        { en: '(Even if I can’t talk, this is easy!)', ja: '（喋れなくたって、これくらい余裕だもんっ！）' },
        { en: '(Hehe... all that just from meeting my eyes♡)', ja: '（ふふっ……目が合っただけで、そんな顔するんだ♡）', bubble: 'milk' },
      ],
    },
    // 通常時のヒントと雑談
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
        { en: '(Power’s welling up... Wait till everyone hears about this!)', ja: '（力が湧いてくる……ここを出たらみんなに　自慢しなきゃっ！）', bubble: 'wing' },
        l('"Hey, my god... Are you there?"', '「ねぇ、淫神様……いる？」'),
        l('"What should I do next?"', '「次はなにを すればいいの？」'),
        l('"Where does that pink smoke come from?"', '「そのピンクの煙って どこから出してるの？」'),
      ],
    },
    {
      bubble: 'milk',
      quotes: [
        { en: '(If only I could stop that constant ache in my womb...)', ja: '（ずっと子宮が疼くのだけ何とかならないかな……）', cry: 'loose' },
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
