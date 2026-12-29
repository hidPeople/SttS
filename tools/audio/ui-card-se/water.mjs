// Procedural water sounds for the slime audition. No sample playback or source audio required.
// Each row has its own four gestures. Durations in ms, levels in loudest 40 ms RMS dB.
export const waterRows=[
  ['gurgle','泡の声',['喉の泡',700],['ころっと弾ける',528],['深い濁り',788],['二度鳴く泡',810],-27],
  ['wobble','蠢き',['水袋の揺れ',510],['小泡のうねり',415],['底からごぼり',604],['ぷるんと戻る',379],-30],
  ['adhere','まとわりつき',['濡れた吸盤',446],['糸を引く膜',576],['ぴたぴた',335],['剥がれる粘液',607],-28],
  ['soak','寄生',['水の吸い込み',433],['じわっと浸透',629],['泡を噛む',389],['水脈の鼓動',544],-28],
  ['slip','侵入',['細い水流',441],['ぬるりと滑る',559],['一気に流れる',383],['こもった渦',673],-28],
  ['pounce','飛びつき',['水風船',385],['べちゃっ',341],['跳ねる水塊',471],['重い腹打ち',509],-25],
  ['spit','粘液',['飛び出す泡',399],['水鉄砲',346],['三粒の飛沫',466],['大きな水玉',523],-26],
  ['corrode','酸性粘液',['沸き立つ滴',544],['溶ける膜',488],['泡立つ着弾',606],['細かな沸騰',404],-26],
  ['syrup','媚毒粘液',['とろりと落ちる',580],['蜜の糸',501],['甘い気泡',650],['重なる雫',492],-27],
  ['deluge','覆いかぶさる',['崩れる水壁',708],['滝の着弾',679],['大波二段',823],['深く呑み込む',774],-25],
  ['twin','両穴寄生',['左右の吸着',633],['二重の渦',712],['弾ける双泡',492],['深さの違う泡',713],-27],
  ['surf','酸性粘液の海',['沸き返る水面',882],['泡の波頭',760],['噴き上がる泉',818],['引いて返す波',952],-25],
];

export function makeWater(id,j,{random,swipe,bend,layer}){
  const tau=2*Math.PI;
  // Damped air pockets ring upwards as they detach. A quieter second mode loses
  // energy first, so the end of a burst is liquid rather than a broadband hiss.
  function drop(at,hz,g,d=56,ratio=1.32){
    const f=hz*(.96+.08*random());
    const peak=f*(1+(ratio-1)*.56);
    bend(at,d*.86,f,peak,g*.68,.62,5.4,1.27);
    bend(at+.35,d*.48,f*2.12,peak*1.95,g*.11,.75,5.2,2);
    swipe(at,d*.31,f*.76,f*1.54,g*.81,3.8,.14);
    if(d>57)crackle(at,d*.53,f,g*.65);
  }
  // The film tears in uneven steps. Each tiny burst excites several neighbours.
  function crackle(at,d,f,g){
    for(let i=0;i<12;i++){
      const t=at+random()**2*d, hz=f*(.82+random()*.83);
      const a=g*(.19+.67*random());
      swipe(t,4+random()*13,hz,hz*1.16,a*1.8,5.5,.16);
      bend(t,7+random()*14,hz,hz*1.14,a*.43,.5,3.6);
    }
  }
  // Scattered radii, near-simultaneous pairs and a few larger pockets. Negative
  // count reverses the density envelope for a suction sound.
  function foam(at,d,hz,g,count){
    for(let i=0;i<Math.abs(count);i++){
      const u=random()**1.55, t=at+d*(count<0?1-u:u);
      const f=hz*(.64+1.1*random()**2), a=g*(.26+.74*random())*(1-.74*u);
      const ms=(20+random()*37)*Math.min(1.5,1200/f+.44);
      drop(t,f,a,ms,1.07+.43*random());
      if(random()<.27)drop(t+3+random()*7,f*.82,a*.47,ms*.83,1.24);
    }
  }
  // Short, correlated pressure pulses excite narrow moving bands. Their centres
  // wander together like a throat full of water, with an uneven valve rhythm.
  function gargle(at,d,hz,end,g,pulses){
    const phase=random()*tau;
    layer(at,d,g,(t,u)=>{
      const wobble=Math.sin(tau*(pulses*u+.16*Math.sin(tau*u))+phase);
      const p=tau*(t*(hz+.5*(end-hz)*u))+1.6*wobble+.54*Math.sin(tau*79*t+phase)+.25*Math.sin(tau*247*t);
      const voice=Math.sin(p)+.26*Math.sin(.84*p+.65*wobble)+.1*Math.sin(p*1.71);
      return voice*(.59+.41*wobble)*(.81+.19*Math.sin(tau*95*t+phase))*Math.sin(Math.PI*u)**.8;
    });
    swipe(at,d,hz*.94,end*1.06,g*1.91,13,.54);
    for(let i=1;i<pulses;i++)crackle(at+d*i/(pulses+1),d/(pulses+1),hz*.76,g*.51);
    foam(at+.09*d,.72*d,hz*.77,g*.34,Math.ceil(pulses*1.7));
  }
  function splash(at,hz,g,d=130){
    swipe(at,d,hz*.75,hz*1.37,g*.86,3.2,.12);
    swipe(at+2,d*.76,hz*1.77,hz*1.1,g*.48,4.1,.1);
    foam(at,d*.76,hz*.91,g*.57,20);
    crackle(at+2,d*.22,hz*.91,g*1.21);
    crackle(at+d*.13,d*.28,hz,g*.63);
    drop(at+3,hz*.72,g,d*.74,1.55);
  }
  function mass(at,hz,g,d=210){
    bend(at,d,hz*1.45,hz*.66,g,5,4.5,3);
    swipe(at,d*.9,hz*2.1,hz*.9,g*1.76,2,.15);
    crackle(at+6,d*.58,hz*3.72,g*.51);
    drop(at+9,hz*2,.39*g,d*.78,1.22);
  }
  function draw(at,d,hz,g){
    swipe(at,d,hz*.5,hz*1.3,g*1.15,4,.86);
    foam(at,d*.86,hz*.78,g*.61,-19);
    crackle(at+d*.6,d*.38,hz*1.77,g*.49);
    drop(at+d*.87,hz*.75,g,d*.29,1.65);
  }
  function spray(at,d,g){
    // A diffuse sheet of tiny jets. Individual streaks die out before the wet tail.
    for(let i=0;i<17;i++){
      const u=random(), f=3150+random()*1170;
      swipe(at+u*d*.8,d*(.1+.19*random()),f,f*(.93+.15*random()),g*(.38+.62*random()),7,.35);
    }
    foam(at,d*.81,2220,g*.31,24);
  }
  function gulp(at,f,g){
    draw(at,103,f,g*.65);
    gargle(at+81,107,f*1.22,f*.86,g,3.4);
    drop(at+170,f*.54,g*.86,91,1.41);
  }
  function wave(at,d,f,g){
    swipe(at,d,f*1.73,f*.58,g*1.02,1.1,.31);
    mass(at+d*.21,f*.25,g*.8,d*.71);
    foam(at+12,d*.76,f,g*.56,62);
    spray(at+12,d*.55,g*.39);
  }
  const takes={
    gurgle:[
      ()=>{gargle(12,264,1170,1230,.52,7);spray(225,236,1.16);crackle(381,69,1564,.32);splash(497,1320,1.36,107);crackle(538,55,1480,.59)},
      ()=>{gargle(0,163,984,1310,.61,4);spray(112,161,.44);splash(274,1170,.97,119);drop(377,932,.42,94)},
      ()=>{mass(1,172,.44,324);gargle(15,305,633,824,.63,7);foam(257,169,895,.4,-24);spray(298,198,.36);splash(503,772,1,165);drop(636,410,.47,115)},
      ()=>{gargle(0,163,1070,1270,.65,4);splash(184,1488,.65,86);gargle(292,189,1210,868,.56,5);spray(426,152,.56);splash(597,1230,1,122)},
    ],
    wobble:[
      ()=>{mass(0,253,.9);foam(16,130,664,.48,14);mass(197,164,.71,253);drop(277,573,.65,129)},
      ()=>{foam(0,194,991,.48,-21);gargle(81,193,888,754,.49,4);foam(210,113,1390,.37,17)},
      ()=>{draw(0,220,452,.7);gulp(215,522,.86);drop(478,342,.47,96)},
      ()=>{drop(2,368,.75,141,1.84);mass(33,188,.72);foam(66,82,1103,.38,10);drop(216,495,.84,117,1.27)},
    ],
    adhere:[
      ()=>{splash(0,835,.56,89);draw(62,238,750,.82);drop(303,357,1,104,1.16)},
      ()=>{mass(0,245,.48);gargle(16,348,493,1001,.67,7.5);foam(217,165,1455,.39,-18);drop(389,1306,.68,84);drop(457,787,.37,69)},
      ()=>{splash(2,1131,.69,79);mass(6,251,.64,103);splash(141,783,1,85);mass(142,196,.58,169)},
      ()=>{draw(0,215,801,.6);draw(186,147,1311,.69);splash(321,1470,.81,80);foam(390,138,967,.49,17)},
    ],
    soak:[
      ()=>{draw(3,295,925,.85);mass(252,165,.7,164)},
      ()=>{foam(0,410,1492,.37,42);gargle(91,328,847,418,.35,9);drop(476,496,.49,103)},
      ()=>{gargle(0,164,1190,963,.53,5);spray(98,107,.43);splash(197,939,.94,122);drop(292,626,.45,83)},
      ()=>{mass(0,150,.66);drop(49,521,.51,84);mass(201,190,.76,252);gulp(225,788,.62)},
    ],
    slip:[
      ()=>{swipe(0,286,853,2790,.61,6,.71);foam(3,227,1682,.27,-32);drop(247,883,.78,167,1.63)},
      ()=>{gargle(0,285,526,1187,.62,5);draw(88,241,944,.57);mass(322,209,.79);drop(363,583,.68,138)},
      ()=>{spray(2,182,.49);splash(64,1023,.86,163);gargle(124,188,822,497,.54,4)},
      ()=>{mass(1,227,.55,301);foam(0,285,659,.42,-29);gulp(208,655,.82);drop(477,378,.62,159,1.31)},
    ],
    pounce:[
      ()=>{draw(1,91,1080,.41);mass(88,165,.98);splash(88,1341,1);spray(97,170,.64)},
      ()=>{splash(1,1084,1,92);mass(4,248,.82,161);splash(58,1901,.45,107);foam(131,125,1260,.27,14)},
      ()=>{mass(0,145,.73);splash(13,855,.79,144);mass(226,222,.57,165);splash(235,1333,.61,102);drop(342,853,.34,84)},
      ()=>{mass(0,112,1,353);mass(32,197,.68,207);wave(41,328,816,.66);drop(341,531,.33,127)},
    ],
    spit:[
      ()=>{gargle(0,116,1236,1361,.58,3);spray(87,98,.51);splash(175,1485,1,93);drop(284,1110,.36,71)},
      ()=>{draw(0,78,1605,.74);swipe(50,145,2525,1043,.97,3,.49);splash(164,1150,.87,112)},
      ()=>{[0,107,226].forEach((t,i)=>{drop(t,750+i*212,.85,82,1.56);splash(t+37,1575-i*184,.64,94)})},
      ()=>{drop(0,392,.8,116,1.71);foam(64,89,1433,.27,15);mass(186,182,.91);splash(190,936,1,167);spray(218,209,.45)},
    ],
    corrode:[
      ()=>{splash(0,987,.97);spray(50,154,.61);foam(64,393,1753,.39,95)},
      ()=>{gargle(0,121,1305,938,.54,3);splash(105,1644,.86,134);spray(111,249,.68);drop(378,883,.35,78)},
      ()=>{mass(1,171,.87);wave(8,285,1204,.68);foam(242,271,1283,.53,58);drop(431,694,.41,101)},
      ()=>{foam(0,170,1621,.42,-44);spray(53,199,.74);splash(175,2214,.77,73);foam(199,121,1924,.33,38)},
    ],
    syrup:[
      ()=>{gargle(0,262,698,462,.43,4);draw(101,216,807,.53);splash(315,793,.93,158);drop(434,557,.34,126)},
      ()=>{drop(0,674,.76,153,1.47);gargle(41,264,856,1314,.4,5);drop(313,1344,.66,67);drop(379,814,.55,82)},
      ()=>{foam(2,193,1388,.42,19);gulp(145,1001,.72);drop(406,925,.54,126);drop(503,1330,.31,91)},
      ()=>{splash(1,904,.87,151);mass(7,245,.61);drop(168,716,.69,146,1.64);drop(211,1030,.52,139,1.47);foam(266,126,1472,.27,19)},
    ],
    deluge:[
      ()=>{mass(0,110,1,378);wave(21,491,612,.79);splash(89,1234,.7,181);foam(414,188,807,.35,31)},
      ()=>{spray(0,159,.52);wave(77,463,1109,.76);splash(107,1931,.94,103);mass(122,139,.88,326);drop(531,539,.42,115)},
      ()=>{wave(3,328,1130,.68);splash(55,1080,.71);wave(303,454,692,1);mass(333,104,.98,386)},
      ()=>{draw(0,237,771,.68);mass(206,118,1,430);splash(227,747,.71,216);gargle(332,323,500,323,.56,6);drop(633,242,.4,111)},
    ],
    twin:[
      ()=>{gulp(0,851,.81);gulp(154,593,.93);mass(355,145,.63,252)},
      ()=>{draw(0,352,770,.81);draw(137,339,1160,.71);foam(430,184,970,.36,27)},
      ()=>{spray(4,218,.51);splash(81,1290,.97,112);splash(204,773,.83,146);drop(355,622,.45,99)},
      ()=>{gargle(0,230,1105,903,.58,6);mass(120,168,.62,259);gargle(183,288,702,411,.65,6);gulp(417,458,.82)},
    ],
    surf:[
      ()=>{wave(0,537,734,.79);splash(76,1327,.95);foam(206,516,1242,.51,112);spray(266,329,.54);drop(745,750,.33,98)},
      ()=>{draw(0,154,894,.67);wave(98,490,1172,.88);spray(142,276,.76);foam(461,201,1802,.46,51)},
      ()=>{mass(4,149,.7,302);foam(0,293,985,.56,-59);splash(262,1415,1,172);spray(262,242,.65);foam(399,316,1655,.53,93)},
      ()=>{wave(1,324,668,.54);draw(203,222,847,.59);wave(375,505,946,1);splash(456,1782,.75,161)},
    ],
  };
  takes[id][j]();
}
