// Original synthesis, in milliseconds. The fluorescent light reference is not embedded.
// Contact bounce, arc ignition and the final tube resonance have separate envelopes.
export const takes = [
  ['A', '蛍光灯', '細い接点 → 金属の反響 → 短い放電。最後は見本に近い高いガラス音。'],
  ['B', '放電の束', '最初からジジッと強い火花。二度途切れ、澄んだ一音で点き切る。'],
  ['C', '重い安定器', '筐体の低い打音。電気が唸り、厚いガラスが長く響く。'],
  ['D', '古い点灯管', '接点が不規則に跳ねる。細かな空振りを挟んで硬く点灯。'],
  ['E', '電圧上昇', '弱い火花が次第につながる。最後にノイズが消え、ガラスだけが残る。'],
  ['F', '二重ガラス', '太い放電と、わずかにずれた二本の管の澄んだうなり。'],
  ['G', 'ネオン看板', '重いスイッチと荒い短絡音。最後は高く抜けるガラスと低い残響。'],
];

export function renderNeon(id, beats, rate = 44100, sparkLevel = 1, glassLevel = 1) {
  const samples = ms => Math.round(ms * rate / 1000);
  const out = new Float32Array(samples(beats.at(-1) + 1170));
  // Normalize against the original mix, so adjusting one layer never changes the others.
  const mix = new Float32Array(out.length);
  let levelScale = 1;
  let seed = id.charCodeAt(0)*3989;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const tau = Math.PI*2;
  const edge = x => x>=1 ? 1 : x*x*(3-2*x);
  function layer(at, length, level, rise, release, next) {
    const start=samples(at), n=samples(length);
    for(let i=0;i<n;i++){
      const t=i*1000/rate;
      const value=level*edge(t/rise)*edge((length-t)/release)*next(t);
      out[start+i]+=value;
      mix[start+i]+=value*levelScale;
    }
  }
  function ring(at,hz,gain,decay,rise=0.7,hold=0){
    const phase=random()*tau;
    layer(at,Math.min(940,hold+decay*6),gain,rise,decay,t=>
      Math.sin(tau*hz*t/1000+phase)*Math.exp(-Math.max(0,t-hold)/decay));
  }
  function hiss(low,high){
    const a=1-Math.exp(-tau*low/rate), b=1-Math.exp(-tau*high/rate);
    let x=0,y=0;
    return ()=>{
      const v=random()*2-1;
      x+=a*(v-x);y+=b*(v-y);
      return y-x;
    };
  }
  // Each spark is an uneven train of very short arcs riding the mains half-cycles.
  // Cut both the noisy and pitched components before the final glass tail.
  function arc(at,length,level,period=9.8){
    levelScale=sparkLevel;
    const fizz=hiss(680,7100), low=hiss(140,1700);
    const pulses=[];
    for(let t=0;t<length;t+=period*(.87+random()*.24)){
      pulses.push([t,.8+random()*3.7,.25+random()*.9]);
    }
    let index=0;
    layer(at,length,level,.48,Math.min(6,length*.21),t=>{
      if(index+1<pulses.length&&t>=pulses[index+1][0])index++;
      const [start,span,power]=pulses[index];
      const u=t-start;
      const crack=power*Math.exp(-u/span)*edge(u/.23);
      const buzz=Math.tanh(3.5*Math.sin(tau*t/period)+.63*Math.sin(tau*t/1.81));
      return (.075+crack)*(.86*fizz()+.64*low()+.23*buzz)+.052*buzz;
    });
    for(const [t,span,power] of pulses){
      if(t+2>length)continue;
      const noise=hiss(1700,10400);
      layer(at+t,1.2+span*.4,level*power,.09,1.1,noise);
    }
    levelScale=1;
  }
  // Weight of the switch and the much lighter metal leaves bouncing apart.
  function switchHit(at,g,k=1){
    const rattle=hiss(260,3200);
    layer(at,24,.88*g,.36,8,t=>rattle()*Math.exp(-t/6));
    for(const [f,v,d] of [[152,.64,23],[351,.54,15],[411,.29,19],[879,.25,9],[1250,.33,6],[2617,.18,8]]){
      ring(at+random(),f*k,v*g,d);
    }
  }
  function tick(at,g,k=1){
    const click=hiss(2400,11600);
    layer(at,13,1.1*g,.15,6,t=>click()*Math.exp(-t/3.8));
    for(const [f,v,d] of [[1343,.19,6],[2590,.33,10],[3381,.18,5],[5860,.19,6],[6048,.14,9],[6444,.22,15],[7946,.08,6]]){
      ring(at+random()*.6,f*k,v*g,d,.26);
    }
  }
  function clink(at,g,len,k=1){
    tick(at,g*.64,k);
    ring(at+1,1874*k,.61*g,len*.28,1.2,len*.4);
    ring(at,2583*k,.29*g,len*.42,.8,len*.21);
    ring(at+3,2616*k,.14*g,len*.24);
    ring(at+1,1121*k,.23*g,8);
    ring(at+len*.6,3395*k,.19*g,5);
  }
  function core(at,len,g,hz=100){
    for(const [n,v] of [[1,.46],[2,.74],[3,.31],[4,.22],[6,.12],[9,.07]]){
      layer(at,len,g*v,6,Math.min(65,len*.27),t=>
        Math.sin(tau*hz*n*t/1000)*(.86+.14*Math.sin(t*.17)));
    }
  }
  // Reference attack peaks near 1.88 and 2.59 kHz. The upper partials die out first.
  // Use a faster initial decay and a quiet long ring from the same vibrating tube.
  function glass(at,g,k=1,life=1){
    levelScale=glassLevel;
    tick(at,g*.48,k);
    const modes=[
      [1881,1,84,167,32],[2589,.47,52,136,16],[2619,.14,31,59,10],
      [7946,.098,47,113,12],[3760,.073,48,108,8],[1311,.11,14,35,4],
      [1244,.085,12,26,3],[522,.14,28,48,3],[937,.115,42,84,11]
    ];
    for(const [f,v,fast,slow,hold] of modes){
      const phase=random()*tau;
      layer(at+random()*1.6,Math.min(940,slow*life*5.5),v*g,2.8,slow*.75,t=>{
        const u=Math.max(0,t-hold)/life;
        return Math.sin(tau*f*k*t/1000+phase)*(.88*Math.exp(-u/fast)+.12*Math.exp(-u/slow));
      });
    }
    levelScale=1;
  }
  const [a,b,c,d,e]=beats;
  switch(id){
    case 'A':
      tick(a,.51);tick(a+8,.16);arc(a+13,24,.43);
      switchHit(b,.26);clink(b+2,.86,56);tick(b+41,.26);
      clink(c,.79,40);arc(c+9,35,.66);switchHit(c+60,.18);
      tick(d,.51,.97);tick(d+14,.27);arc(d+20,37,.48);
      glass(e,1);break;
    case 'B':
      switchHit(a,.47);arc(a+1,61,1.65);tick(a+65,.38);
      arc(b,29,1.32);clink(b+18,.41,26);arc(b+63,39,.83);
      tick(c,.51);arc(c+2,57,1.7,8.32);
      switchHit(d,.31);arc(d,22,1.36);arc(d+46,41,1.12);
      tick(e,.42);glass(e+2,.96,.995);break;
    case 'C':
      switchHit(a,.86,.83);tick(a+17,.46);core(a+3,93,.29);
      tick(b,.53,.89);arc(b+3,44,1.24);core(b+8,124,.22);
      switchHit(c,.52,.95);clink(c+5,.37,32,.8);
      arc(d,51,.93,8.32);tick(d+22,.36);core(d,126,.24);
      switchHit(e,.46,.81);glass(e+3,.87,.765,1.27);core(e+4,334,.21);break;
    case 'D':
      tick(a,.48);tick(a+6,.19);switchHit(a+23,.29);arc(a+31,13,.71);
      clink(b,.74,31);tick(b+33,.35,.91);arc(b+42,27,1.01);tick(b+89,.18);
      switchHit(c,.35);tick(c+4,.59);tick(c+19,.31);arc(c+33,29,.71);
      clink(d,.55,18);tick(d+12,.31);arc(d+31,28,1.33);tick(d+71,.24);
      switchHit(e,.22);glass(e+1,.94,1.08,.89);break;
    case 'E':
      tick(a,.38);arc(a+1,19,.83);
      switchHit(b,.34);arc(b+5,66,1.02);tick(b+72,.24);
      clink(c,.51,29);core(c,210,.24);arc(c+6,76,1.18);
      tick(d,.68);arc(d+1,93,1.61,8.32);
      glass(e,.99,.95,1.21);break;
    case 'F':
      clink(a,.61,20,.87);switchHit(a+9,.35);
      arc(b,62,1.45);tick(b+13,.55);core(b+7,74,.19);
      tick(c,.39);clink(c+7,.64,33);arc(c+19,24,.67);
      switchHit(d,.49);arc(d+6,62,1.19);
      glass(e,.82,.91,1.18);glass(e+9,.39,.913,1.04);break;
    case 'G':
      switchHit(a,.75,.88);tick(a+8,.44);arc(a+14,38,.91);
      clink(b,.69,38);arc(b+8,70,1.11);tick(b+84,.25);
      arc(c,28,1.61,8.32);tick(c+26,.34);
      switchHit(d,.4,.9);arc(d+4,60,1.34);core(d,137,.24);
      switchHit(e,.34);glass(e+2,.96,1,1.09);ring(e+6,465,.28,109,6);break;
    default: throw Error('Unknown take '+id);
  }
  // Subtle early reflections only. Match the loudest 40 ms across all choices.
  for(const [delay,gain] of [[23,.083],[41,.052],[79,.035]]) {
    const lag=samples(delay);
    for(let i=out.length-1;i>=lag;i--){
      out[i]+=out[i-lag]*gain;
      mix[i]+=mix[i-lag]*gain;
    }
  }
  const windowSize=samples(40);
  let peak=0, energy=0, maxEnergy=0;
  for(let i=0;i<out.length;i++){
    peak=Math.max(peak,Math.abs(mix[i]));
    energy+=out[i]**2-(i>=windowSize?out[i-windowSize]**2:0);
    maxEnergy=Math.max(maxEnergy,energy);
  }
  const gain=Math.min(.72/peak,.126/Math.sqrt(maxEnergy/windowSize));
  return mix.map(x=>x*gain);
}
