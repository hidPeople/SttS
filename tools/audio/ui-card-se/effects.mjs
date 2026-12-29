// Four alternatives per effect. The final value is the loudest 40 ms in dB RMS.
export const effectRows=[
  ['epDrops','EPの雫',['きゅっ、ぽた',802],['布を絞る',834],['細い水筋',790],['粒の連なり',815],-29],
  ['sigil','淫紋の広がり',['淡い共鳴',930],['花開く音',870],['薄いヴェール',997],['遠い鈴',955],-33],
  ['mucus','スライムの攻撃',['ぺちゃっ',335],['水のかたまり',462],['粘る飛沫',495],['重い着弾',380],-24],
  ['aphrodisiacMucus','媚毒スライムの攻撃',['泡の弾け',439],['甘い余韻',560],['とろみ',524],['魔力の飛沫',476],-25],
  ['love','Love',['小さな鼓動',417],['ハートの粒',485],['光の波',595],['ふわり',505],-29],
  ['blackLove','BlackLove',['沈む鼓動',490],['ひびの響き',464],['翳る光',611],['吸い込み',532],-27],
];

export function makeEffect(id,j,{random,bend,swipe,rush,glass,bubble},{dryHeartbeat=false,beats}={}){
  // Sparse, upward-bending resonances in a bed of narrow, uneven water noise.
  function drop(at,hz,gain,length=54,sweep=1.95){
    bend(at,length,hz*.68,hz*sweep,gain,1.8,5.2,2.3);
    bend(at+2,length*.69,hz*1.5,hz*2.45,.14*gain,2,6,3.2);
    swipe(at,length*.4,hz*3.5,hz*1.4,gain*.47,1.15,.17,2);
  }
  function spray(start,length,count,base,gain,falloff=1.2){
    for(let i=0;i<count;i++){
      const u=(i+random())/count;
      const hz=base*(.65+random()**2*2.2);
      const g=gain*(.25+random()**2)*Math.pow(1-u,falloff);
      const t=start+length*u;
      drop(t,hz,g,16+random()*46,1.25+random()*1.35);
      swipe(t,3+random()*18,1800+random()*4600,650,g*.87,1.7,.21,1.7);
    }
  }
  function squeeze(t,d,f,g){
    swipe(t,d,f*.66,f*2.1,g*.31,1.6,.56,3.4);
    swipe(t+d*.14,d*.9,f*2.5,f*.72,g*.4,1.9,.7,2.1);
    for(let i=0;i<42;i++){
      const u=random(), hz=f*(.5+random()*1.65);
      drop(t+u*d,hz,g*(.03+.24*random())*Math.sin(u*Math.PI),19+random()*30,1.2+random());
    }
  }
  // Soft attacks let the sigil bloom without competing with a voiced line.
  function halo(t,d,hz,end,g,attack=135){
    for(const [ratio,strength,detune] of [[1,1,0],[1,.32,2.6],[2,.15,-1.2],[3,.055,.4]]){
      bend(t,d,hz*ratio+detune,end*ratio+detune,strength*g,attack,3.4,5);
    }
    swipe(t,d*.78,hz*2,hz*4,.12*g,2,.35);
  }
  function splash(hz,g,density){
    swipe(0,121,3200,458,.86*g,.95,.14,2.6);
    bend(2,108,hz*1.34,hz*.42,.51*g,2,5,5);
    spray(4,210,density,hz*2.2,g*.55);
    drop(33,hz*1.53,g*.55,98,1.22);
  }
  const bank={
    epDrops:[
      ()=>{squeeze(18,372,722,.78);squeeze(265,190,990,.45);
        drop(422,625,.38,86);drop(476,822,.24);drop(567,481,.47,94);drop(638,885,.2);spray(413,345,18,774,.16)},
      ()=>{squeeze(5,445,531,.72);squeeze(164,425,886,.81);spray(360,392,48,692,.3,.65);
        for(const t of [412,456,538,569,652])drop(t,380+random()*300,.17,82)},
      ()=>{swipe(0,570,700,2780,.37,1.6,.68,3.8);squeeze(90,343,1320,.52);
        spray(312,430,73,1170,.18);spray(447,253,28,494,.3);drop(561,541,.26,89)},
      ()=>{squeeze(67,260,528,.45);for(const t of [159,221,257,303,397,444,485,544,651]){
        drop(t,410+random()*550,.16+random()*.19,68+random()*64);spray(t,96,6,1010,.13)}}
    ],
    sigil:[
      ()=>{halo(0,908,251,352,.67);halo(82,720,387,523,.24,153)},
      ()=>{halo(0,801,398,523,.65,110);halo(81,748,579,784,.23,141);bend(34,660,222,261,.4,108,4,6)},
      ()=>{swipe(0,864,460,2100,.43,1.2,.28);halo(6,960,294,330,.34,196);halo(124,762,418,494,.21,184)},
      ()=>{halo(3,897,271,392,.52,86);halo(106,822,724,784,.12,126);bend(90,821,1164,1175,.12,95,3.1,4)}
    ],
    mucus:[
      ()=>{splash(241,.93,27);spray(109,160,15,1132,.34);drop(148,374,.39,94)},
      ()=>{splash(164,.7,16);squeeze(24,224,370,.87);drop(89,195,.56,163);spray(149,250,21,620,.33)},
      ()=>{splash(252,.76,18);squeeze(56,352,440,.88);drop(201,372,.43,105);drop(334,584,.24,93)},
      ()=>{splash(186,.85,33);bend(7,177,205,57,.82,3,5,4);swipe(7,192,961,212,1.1,.9,.26,3);spray(81,260,24,719,.41)}
    ],
    aphrodisiacMucus:[
      ()=>{splash(314,.73,22);[53,92,135,203,288].forEach((t,i)=>bubble(t,421+i*85,.33-i*.035,108));spray(96,263,22,978,.28)},
      ()=>{splash(251,.89,23);halo(41,488,371,554,.27,68);drop(114,440,.26,97);spray(103,282,24,830,.24)},
      ()=>{splash(202,.8,26);squeeze(34,303,375,1.1);bubble(116,477,.44,210,false);drop(357,739,.24,78)},
      ()=>{splash(261,.84,23);rush(9,306,845,2490,.29);glass(57,1318,.108,358,26);glass(119,1976,.075,335,20);spray(75,276,48,1250,.23)}
    ],
    love:[
      ()=>{bend(9,121,318,167,.59,11,4,4);bend(117,239,400,260,.49,15,5,4);halo(89,315,505,665,.19,73)},
      ()=>{[12,73,142,236].forEach((t,i)=>bubble(t,[446,568,681,892][i],.38-i*.049,143))},
      ()=>{halo(7,572,415,622,.41,84);glass(74,1244,.093,359,24);glass(173,1568,.064,334,36)},
      ()=>{swipe(0,341,523,2301,.39,1.8,.41);bend(13,468,307,685,.34,72,4,4);drop(142,704,.09,85)}
    ],
    blackLove:[
      ()=>{
        for(const pulse of beats??[[0,143,217,83,.95,6,4,4],[122,225,178,61,.8,10,4,3]])bend(...pulse);
        if(!dryHeartbeat)swipe(109,200,1280,230,.13);
      },
      ()=>{glass(19,839,.35,295,4);glass(42,871,.19,224,3);glass(118,444,.23,335,13);swipe(0,236,3190,250,.75,1.1,.23,2)},
      ()=>{halo(8,592,446,227,.47,63);halo(87,490,629,329,.17,71);bend(0,291,238,113,.38,4,6,2)},
      ()=>{rush(0,234,444,3150,.57);bend(176,324,255,76,.54,3,5,4);bubble(186,372,.29,216,false)}
    ]
  };
  bank[id][j]();
}
