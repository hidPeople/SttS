// Each row explores one action. Letters are local to a row, not timbre presets.
// Duration in ms; final number is the target for the loudest 40 ms, in dB RMS.
export const encounterRows = [
  ['restore','HP回復',['残るきらめき',785],['星のしずく',950],['光のさざ波',1110],null,-34],
  ['dissolve','状態解除',['砂ひとすじ',412],['風にほどける',567],['砂時計',473],null,-37],
  ['armor','ブロック獲得',['銀板の反射',735],['薄鋼の返し',780],['鎧の鳴り',820],null,-31],
  ['parry','ブロック成功',['刃を弾く',320],['鉄盾',378],['硬い反響',278],null,-28],
  ['fracture','ブロック破壊',['盾の破断',496],['水晶の破砕',548],['硬い亀裂',361],null,-28],
  ['healingTone','HP回復',['一粒の光',970],['水晶の余韻',1140],['温かな響き',1220],null,-34],
  ['wind','状態解除',['かすかな風',575],['舞い去る砂',696],['薄い砂煙',632],null,-40],
  ['steelSweep','ブロック獲得',['鋼の擦過',821],['銀の刃',821],['鉄の鳴り',821],null,-31],
  ['glints','HP回復',['残光 1568Hz',895],['細粒 2349Hz',780],['光の重なり',1020],null,-34],
  ['breeze','状態解除',['ひと吹き',240],['砂のひと舞い',305],['薄い風',268],null,-40],
  ['steelBlend','ブロック獲得',['A＋B 同量',821],['A半分＋B',821],['A¼＋B',821],null,-31],
  ['windChime','HP回復',['風に揺れる小管',1260],['きらめきの雨',1190],['響き合う銀管',1480],null,-34],
  ['sandBubble','状態解除',['ひと粒の泡',305],['沈む泡を重ねる',305],['遠のく泡',345],null,-42],
  ['turnStart','ターン開始',['軽い返し塗り',255],['長いひと払い',256],['光を引く線',335],null,-34],
  ['queueCard','カード予約',['紙の爪',94],['木の留め具',118],['浮かぶしずく',138],null,-36],
  ['unqueueCard','予約解除',['紙を戻す',113],['木の留め具を外す',112],['ほどけるしずく',146],null,-36],
];

export function makeEncounter(id,j,{bend,bubble,crayon,glass,paper,random,swipe,wood},block){
  if(id==='turnStart'){
    // The orange repaint takes 250 ms. Finish on an upstroke, opposite to End Turn A2.
    if(j===0)crayon([0,62,125,188,250],[824,2110,1010,2370,2850],[.6,.84,1,.57],.93);
    if(j===1)crayon([0,146,249],[940,2540,1570],[.94,.62],.68);
    if(j===2){
      crayon([0,92,164,247],[925,2120,1220,2420],[.78,.97,.58],.72);
      glass(133,1175,.18,198,12);
    }
    return;
  }
  if(id==='queueCard' || id==='unqueueCard'){
    const add=id==='queueCard';
    if(j===0){
      if(add){
        paper(0,69,1100,3230,.68,1.25);
        bend(36,53,698,642,.16,3,4);
      }else{
        paper(0,103,2580,874,.53,.92);
        bend(6,69,610,338,.09,4,5);
      }
    }else if(j===1){
      wood(0,add?480:763,.45,64);
      wood(add?36:29,add?763:480,.69,77);
    }else{
      bubble(0,add?671:573,.63,add?127:136,add);
    }
    return;
  }
  if(id==='windChime'){
    // A gust touches neighbouring tubes in clusters. Each tube rings at fixed frequencies.
    const [length,hits]=[
      [810,[[0,1556,.55],[34,1866,.81],[52,2067,.4],[104,2343,.58],
        [181,1866,.45],[204,1556,.32],[338,2067,.28],[434,2343,.14]]],
      [650,[[0,1525,.37],[19,1694,.44],[46,1788,.62],[54,2048,.51],[70,2138,.39],
        [108,2332,.75],[130,2528,.53],[136,2734,.58],[167,2953,.43],[192,3120,.32],
        [249,2734,.35],[263,2953,.26],[312,2528,.28],[388,2332,.2],[408,2138,.16],[517,2528,.1]]],
      [1030,[[0,1173,.63],[14,1758,.39],[83,1566,.78],[117,2351,.35],
        [228,1758,.48],[241,1173,.28],[396,2351,.23],[435,1566,.15]]],
    ][j];
    for(const [at,hz,g] of hits){
      const d=length*(1-.16*(hz-1100)/2100);
      // Slightly split fundamental, then shorter bending modes of the metal tube.
      bend(at,d,hz,hz,g,4,3.6);
      bend(at,d*.93,hz*1.002,hz*1.002,g*.23,7,3.5);
      bend(at,d*.39,hz*2.756,hz*2.756,g*.16,2,4.4);
      if(hz<2250)bend(at,d*.16,hz*5.404,hz*5.404,g*.043,1.7,5);
    }
    return;
  }
  if(id==='sandBubble'){
    // Only the falling notes here. The original sand envelope is mixed in after levelling.
    if(j===0){
      bubble(144,506,.56,147,false);
    }else if(j===1){
      bubble(113,702,.71,86,false);
      bubble(172,394,.45,114,false);
    }else{
      bubble(124,618,.61,117,false);
      bubble(194,418,.35,108,false);
      bubble(247,278,.16,93,false);
    }
    return;
  }
  if(id==='healingTone'){
    // A single sustained pitch per take. No stepped melody, pitch bend or noise bed.
    const note=(t,d,hz,g,attack,decay)=>bend(t,d,hz,hz,g,attack,decay);
    if(j===0){
      note(0,950,523.25,1,80,3.4);
    }else if(j===1){
      note(0,1110,659.25,.83,52,3.5);
      note(12,900,1318.5,.15,67,3.7);
      // Faint highlights on a sustained note, always the same harmonic.
      for(const [at,g] of [[18,.085],[211,.048],[425,.024]])note(at,475,1977.75,g,28,4);
    }else{
      note(0,1200,392,1,122,3.1);
      note(28,1070,784,.31,140,3.4);
      note(110,956,1176,.065,164,3.9);
    }
    return;
  }
  if(id==='breeze'){
    // Shorten the envelopes, not the playback rate. Preserve the bands and the gradual attack.
    const factor=[240/575,305/696,268/632][j];
    const shortSwipe=(at,d,...rest)=>swipe(at*factor,d*factor,...rest);
    return makeEncounter('wind',j,{swipe:shortSwipe,random},block);
  }
  if(id==='wind'){
    // Each layer swells from silence. There are no individual grains in the attack.
    if(j===0){
      swipe(0,565,2350,1060,.19,1.3,.46);
      swipe(37,481,4980,2360,.056,1.6,.37);
    }else if(j===1){
      swipe(0,678,1420,2860,.15,1.35,.51);
      swipe(103,529,3890,1730,.113,1.9,.43);
      for(let i=0;i<48;i++){
        const u=random(), f=2300+random()*2800;
        swipe(172+u*395,29+random()*49,f,f*.73,.035*Math.sin(Math.PI*u)**2,3.8,.47);
      }
    }else{
      swipe(0,607,3110,1630,.19,1.9,.36);
      swipe(132,480,2440,865,.12,1.4,.46);
      swipe(28,466,6360,3450,.055,1.6,.46);
    }
    return;
  }
  if(id==='steelSweep'){
    // Friction follows the moving highlight. The ringing modes outlast contact.
    const [base,low,high,pressure,ratios]=[
      [1068,1240,4210,.58,[1,1.81,2.77,4.07]],
      [1484,2250,6190,.27,[1,1.57,2.43,3.21]],
      [784,796,3200,.77,[1,2.21,3.42,4.56]],
    ][j];
    for(const pass of [0,1]){
      const t=block.gainDuration*(pass+.5)/2;
      const f=base*(pass===0?1:[1.018,1,.974][j]);
      const level=pass===0 ? .93 : 1;
      // Two narrow bands of sliding contact, then a short bright release.
      swipe(t-113,138,low,high,pressure*level,7,.79);
      swipe(t-76,121,low*1.61,high*.69,pressure*.62*level,12,.66);
      bend(t-67,87,f*.81,f,.073*level,48,.6,1.4);
      for(const [i,ratio] of ratios.entries()){
        const hz=f*ratio;
        bend(t,([285,326,316][j])*(1-.16*i),hz*1.005,hz,[.51,.42,.19,.086][i]*level,1.35,4.35,19);
      }
      if(j===2)bend(t+3,223,f*.52,f*.51,.29*level,1.8,5.6,6);
    }
    return;
  }
  // Healing keeps the little glass notes, but lets them ring into one another.
  function sparkle(at,hz,level,ms){
    glass(at,hz,level,ms,12);
    bend(at+4,ms*.91,hz*.5,hz*.5,level*.25,22,3.2);
  }
  if(id==='glints'){
    // Reuse the last three pitches of 残るきらめき. Every repeat has the same spectrum.
    const [gap,repeats,decay,length,partials]=[
      [142,5,.67,315,[[1568,1]]],
      [100,6,.69,270,[[2349,1]]],
      [154,5,.65,396,[[1568,1],[2349,.55],[3136,.45]]],
    ][j];
    for(let i=0;i<repeats;i++){
      for(const [hz,weight] of partials)sparkle(i*gap,hz,weight*decay**i,length);
    }
    return;
  }
  if(id==='restore'){
    const phrases=[
      [[0,1568],[38,2093],[86,2637],[159,1175],[227,2349],[293,3136],[356,1568]],
      [[0,784],[72,1175],[146,1568],[213,1976],[317,2349],[434,1568]],
      [[0,1175],[28,1760],[81,2349],[169,2960],[315,1760],[362,2349],[451,3520],[538,2349]]
    ];
    const length=encounterRows[0][j+2][1];
    phrases[j].forEach(([at,hz],i)=>{
      const level=(hz>2150 ? .64 : 1)*(.88-.06*i);
      sparkle(at,hz,level,Math.min(length-at-8,[460,620,700][j]));
    });
    return;
  }
  if(id==='dissolve'){
    // Faint, deliberately granular wash. Thin the grains out before the air dies away.
    const length=encounterRows[1][j+2][1];
    const start=[3850,2180,5100][j];
    swipe(0,length-12,start,[1260,800,1840][j],.16,1.3,.24);
    swipe(9,length*.75,940,1670,.07,1.8,.39);
    const count=[37,65,24][j];
    for(let i=0;i<count;i++){
      const u=(i+random())/count, t=length*.79*u;
      const f=(.57+random())*start*(1-.53*u);
      const g=(.12+random()*.49)*(1-u)**1.8;
      swipe(t,6+random()*13,f,f*.72,g,3,.24);
      if(j===2)bend(t,13,f,f*.84,g*.19,1,6);
    }
    return;
  }

  // Inharmonic resonances; a very short impact, then only decaying partials.
  function steel(at,hz,g,d,ratios){
    for(const [i,ratio] of ratios.entries()){
      const f=hz*ratio;
      bend(at,d*[1,.86,.61,.43,.27][i],f*1.028,f,g*[.72,1,.51,.28,.15][i],1.2,4.9,19);
    }
    bend(at,35,hz*2.3,hz*.49,g*.66,.7,5.7,6);
  }
  const plate=[1,1.643,2.923,4.51,6.76],edge=[1,2.27,3.78,5.38,7.19],shield=[1,1.49,2.14,3.53,4.96];
  if(id==='armor'){
    const f=[622,801,394][j], shape=[plate,edge,shield][j];
    const duration=[239,282,334][j];
    // Each diagonal reflection crosses the portrait centre halfway through the pass.
    steel(block.gainDuration*.25,f,.76,duration,shape);
    steel(block.gainDuration*.75,f*[1.122,.932,1.26][j],1,duration,shape);
    return;
  }
  if(id==='parry'){
    const f=[735,335,543][j];
    steel(0,f,1,[311,371,270][j],[edge,shield,plate][j]);
    bend(0,103,f*.72,123,[.48,1.14,.72][j],1.3,5.5,6);
    if(j===1)steel(4,558,.31,112,plate);
    return;
  }

  function crack(at,f,g){
    bend(at,35,f*2.1,f*.47,g,.55,5,7);
    swipe(at,15,4900,770,g*1.1,1.1,.18);
  }
  if(j===0){
    crack(0,582,1); steel(2,271,.49,219,plate);
    crack(39,324,.86); steel(44,447,.39,345,edge);
    [73,102,161,191,268,341].forEach((t,i)=>steel(t,[582,345,789,382,521,435][i],.24*.77**i,144,plate));
  }else if(j===1){
    crack(0,1340,.9); glass(3,1670,.55,173,1);
    [9,16,30,48,69,110,164,183,236,312,396].forEach((t,i)=>{
      glass(t,[2390,3170,1340,2637,1841,2903,1395,2260,3111,2083,1703][i],.53*.81**i,i<7?223:141,1.5);
    });
  }else{
    crack(0,753,1); crack(17,401,.72); crack(49,266,.9);
    bend(36,191,219,83,.61,3.2,4.8,3);
    [66,107,169,224].forEach((t,i)=>steel(t,651-106*i,.18*.69**i,116,shield));
  }
}
