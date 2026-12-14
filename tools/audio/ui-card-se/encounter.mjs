// Each row explores one action. Letters are local to a row, not timbre presets.
// Duration in ms; final number is the target for the loudest 40 ms, in dB RMS.
export const encounterRows = [
  ['restore','HP回復',['残るきらめき',785],['星のしずく',950],['光のさざ波',1110],null,-34],
  ['dissolve','状態解除',['砂ひとすじ',412],['風にほどける',567],['砂時計',473],null,-37],
  ['armor','ブロック獲得',['銀板の反射',735],['薄鋼の返し',780],['鎧の鳴り',820],null,-31],
  ['parry','ブロック成功',['刃を弾く',320],['鉄盾',378],['硬い反響',278],null,-28],
  ['fracture','ブロック破壊',['盾の破断',496],['水晶の破砕',548],['硬い亀裂',361],null,-28],
];

export function makeEncounter(id,j,{bend,glass,random,swipe},block){
  // Healing keeps the little glass notes, but lets them ring into one another.
  function sparkle(at,hz,level,ms){
    glass(at,hz,level,ms,12);
    bend(at+4,ms*.91,hz*.5,hz*.5,level*.25,22,3.2);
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
