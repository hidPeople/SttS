// Keep these rows after the original gestures so their seeded textures do not change.
// The last column sets the loudest 40 ms in dB RMS before MP3 encoding.
export const battleFamilies=[
  ['A','泡と雫','丸く弾む水音','D'],
  ['B','結晶','短いガラスの響き','C'],
  ['C','魔法','柔らかく広がる和音','moon'],
  ['D','弦','指で弾いたような余韻','flash'],
];
export const battleRows=[
  ['buff','バフ付与',['浮き上がる泡',310],['焦点',365],['静かな覚醒',540],['張り弦',395],-31],
  ['debuff','弱体付与',['深みに沈む',364],['曇り硝子',348],['影の波',516],['緩む弦',367],-31],
  ['cleanse','状態解除',['泡がほどける',356],['薄氷',351],['月明かり',530],['結び目',397],-32],
  ['guard','ブロック獲得',['水の膜',302],['結晶の盾',309],['薄い結界',404],['弦の構え',314],-30],
  ['shatter','ブロック破壊',['水球の破裂',322],['砕けるガラス',401],['結界崩壊',405],['弦切れ',266],-29],
  ['heal','HP回復',['泉のしずく',510],['光の雫',497],['木漏れ日',620],['小さな竪琴',542],-31],
];

// Only pitched, decaying modes. No continuous noise bed, even in the shatter tails.
export function makeBattle(id,j,{bend,bubble,glass,risingBubbles,shards}){
  const bell=(at,hz,g,d)=>glass(at,hz,g,d,4);
  const bloom=(at,hz,g,d,attack=58)=>{
    bend(at,d,hz*.969,hz,g,attack,2.9,7);
    bend(at+6,d*.85,hz*2.04,hz*2,g*.16,attack*.8,4,8);
    bend(at+15,d*.77,hz*3,hz*3,g*.045,attack,4,6);
  };
  const pluck=(at,hz,g,d,release=1)=>{
    // Higher string modes lose energy earlier than the fundamental.
    for(const [ratio,level,time] of [[1,1,1],[2.002,.46,.71],[3.009,.29,.48],[4.02,.085,.29],[5.04,.065,.23]]){
      bend(at,d*time,hz*ratio*1.018,hz*ratio*release,g*level,1.65,4.6,release===1?12:1.55);
    }
    bend(at,34,hz*.94,hz*.53,g*.22,1,6,3);
  };
  const thud=(hz,g)=>bend(0,104,hz*1.82,hz*.65,g,2.7,5.6,4);
  const takes={
    buff:[
      risingBubbles,
      ()=>{bell(0,659,.35,159);bell(71,988,.48,288);bell(77,1318,.11,210)},
      ()=>{bloom(0,294,.54,423);bloom(48,440,.31,420);bloom(115,587,.2,410,68)},
      ()=>{pluck(0,330,.47,179);pluck(48,494,.44,192);pluck(98,659,.57,290)}
    ],
    debuff:[
      ()=>{bubble(0,661,.55,115,false);bubble(83,435,.52,142,false);bubble(174,245,.38,173,false)},
      ()=>{bell(0,932,.34,135);bell(48,698,.51,178);bell(102,466,.42,236)},
      ()=>{bloom(0,370,.42,355,27);bloom(79,247,.55,425);bend(10,447,507,220,.18,35,3,2)},
      ()=>{pluck(0,440,.5,174,.86);pluck(64,311,.45,152,.85);pluck(123,220,.52,235,.74)}
    ],
    cleanse:[
      ()=>{bubble(0,595,.37,110,false);bubble(85,458,.34,95);bubble(113,696,.29,110);bubble(181,933,.2,138)},
      ()=>{bell(0,1046,.52,118);bell(27,1568,.23,124);bell(94,2093,.17,249);bell(98,1046,.15,247)},
      ()=>{bend(0,223,466,392,.38,17,3,3);bloom(74,523,.41,450,48);bloom(124,784,.15,385)},
      ()=>{pluck(0,370,.35,116);pluck(33,349,.21,83);pluck(98,523,.52,292);pluck(102,784,.22,256)}
    ],
    guard:[
      ()=>{thud(198,.27);bubble(0,320,.52,150);bubble(52,482,.31,141);bend(36,251,328,330,.25,24,3)},
      ()=>{thud(285,.44);bell(9,523,.46,181);bell(55,784,.37,244);bell(58,1046,.12,201)},
      ()=>{bloom(0,330,.4,382,32);bloom(14,494,.3,366,31);bend(63,197,256,165,.52,3,4,6)},
      ()=>{pluck(0,196,.63,196);pluck(29,294,.43,265);pluck(34,392,.3,270)}
    ],
    shatter:[
      ()=>{thud(203,.46);[0,17,41,69,121,175].forEach((at,i)=>bubble(at,[555,880,318,640,445,286][i],.44-i*.047,115,false))},
      shards,
      ()=>{thud(231,.52);bend(1,210,815,203,.33,5,3,2);bloom(44,196,.38,355,22);bloom(81,294,.21,313,21)},
      ()=>{pluck(0,698,.39,74,.56);pluck(14,494,.44,135,.51);pluck(31,330,.35,224,.46);thud(174,.32)}
    ],
    heal:[
      ()=>{bubble(0,366,.38,120);bubble(93,554,.33,158);bubble(204,729,.25,181);bloom(181,523,.15,318,51)},
      ()=>{bell(0,523,.42,194);bell(97,659,.35,261);bell(182,784,.33,305);bell(191,1046,.085,267)},
      ()=>{bloom(0,262,.49,539,57);bloom(71,330,.35,518,68);bloom(135,392,.33,476,80);bloom(165,523,.13,432,72)},
      ()=>{pluck(0,262,.46,244);pluck(61,392,.33,255);pluck(125,523,.32,276);pluck(221,659,.32,309)}
    ]
  };
  takes[id][j]();
}
