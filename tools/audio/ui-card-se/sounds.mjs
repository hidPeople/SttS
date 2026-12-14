import {wetRows,makeWet} from './wet.mjs';
import {waterRows,makeWater} from './water.mjs';
import {encounterRows,makeEncounter} from './encounter.mjs';
import {battleRows,makeBattle} from './battle.mjs';
import {effectRows,makeEffect} from './effects.mjs';
// Original procedural sounds. Times are milliseconds, frequencies Hz.
export const rate = 44100;
export const families = [
  ['A','紙とクレヨン','乾いた摩擦と紙のしなり'],
  ['B','木と革','低めの打音と軽い弾み'],
  ['C','ガラスと魔法','澄んだ音程と短い余韻'],
  ['D','雫と泡','丸い音の立ち上がりと弾ける音'],
];
// id, gesture, four takes [name, duration], loudest 40 ms (dB RMS)
export const gestures = [
  ['hover','ボタンホバー',['芯の先',65],['木の粒',69],['光の粒',105],['小さな泡',79],-30],
  ['ok','決定',['紙を弾く',138],['留め具',152],['双晶',268],['水玉',184],-22],
  ['back','戻る・キャンセル',['逆なで',145],['木蓋',151],['消えゆく光',246],['沈む泡',180],-24],
  ['open','メニューを開く',['紙を広げる',270],['革表紙',260],['星の扉',380],['浮き上がる泡',310],-25],
  ['end','ターン終了',['太い描き線',252],['木印',245],['小さな鐘',382],['雫の和音',310],-21],
  ['draw','ドロー',['一枚めくる',152],['束から抜く',135],['光の切れ端',174],['水面を切る',137],-26],
  ['lift','手札ホバー',['紙の角',80],['薄い爪音',77],['瞬き',110],['浮く雫',98],-30],
  ['use','カード使用',['紙の風切り',124],['革のしなり',115],['光の軌跡',141],['水の弧',130],-23],
  ['discard','捨て札へ',['滑り込む紙',171],['革のポケット',150],['星屑',175],['波紋',165],-27],
  ['vanish','消滅・除外',['紙吹雪',310],['解ける糸',287],['砕けるガラス',401],['泡沫',332],-25],
  ['deny','使用不可',['引っかかり',156],['二度打ち',175],['曇った響き',203],['空振り',186],-25],
  ['strike','ストライク',['引っかかり・三連',305],['重い三打目',362],null,null,-23],
  ...effectRows,
  ...battleRows,
  ...encounterRows,
  ...waterRows,
  ...wetRows,
];

// Attenuate the single files as well as reducing repetition in the player.
// The tips / attack aliases use the original unmodified recordings.
export const softLevels={hover:-10,lift:-10,draw:-8,discard:-9,vanish:-6};

// Keep the original two takes intact. The second heartbeat is at 122 ms,
// close to the sigil's brightest moment at 150 ms.
export const sigilBlends=[
  {key:'E',title:'共鳴する鼓動',beat:.36,halo:.82,delay:0},
  {key:'F',title:'淡い鼓動',beat:.22,halo:.98,delay:0},
  {key:'G',title:'深い鼓動',beat:.49,halo:.70,delay:54},
  {key:'H',title:'鼓動の余韻',tailOnly:true},
];
export function mixSigil({beat,halo,delay,tailOnly}){
  const heart=synthesize('blackLove',0), light=makeSound('sigil',0);
  if(tailOnly){
    // Keep the original attacks. Fade only the noise layer after the
    // second beat, then ease into the decaying part of the halo.
    const dry=synthesize('blackLove',0,{dryHeartbeat:true});
    const out=Buffer.alloc(light.length);
    const fade=(k,start,end)=>.5-.5*Math.cos(Math.PI*limit((k-n(start))/(n(end)-n(start))));
    for(let k=0;k<out.length/2;k++){
      const i=k*2, clean=fade(k,150,195);
      const pulse=i<heart.length?heart.readInt16LE(i)*(1-clean)+dry.readInt16LE(i)*clean:0;
      const tail=light.readInt16LE(i)*fade(k,175,295)*.38;
      out.writeInt16LE(Math.round(pulse*1.12+tail),i);
    }
    return emphasizeBeats(out,dry,1.12);
  }
  const shift=n(delay)*2;
  const mixed=Buffer.alloc(Math.max(heart.length,light.length+shift));
  for(let i=0;i<mixed.length;i+=2){
    const a=i<heart.length?heart.readInt16LE(i)*beat:0;
    const b=i>=shift?light.readInt16LE(i-shift)*halo:0;
    mixed.writeInt16LE(Math.round(a+b),i);
  }
  return mixed;
}
export function soften(pcm,db){
  const out=Buffer.alloc(pcm.length);
  const gain=10**(db/20);
  let low=0;
  for(let i=0;i<pcm.length;i+=2){
    const x=pcm.readInt16LE(i);
    low+=.34*(x-low);
    out.writeInt16LE(Math.round(gain*(.48*x+.52*low)),i);
  }
  return out;
}

// End Turn alternates direction across the 250 ms repaint.
// code, title, duration, loudest 40 ms (dB RMS), description, palette
export const turnVariants = [
  ['A1','やわらかい往復',260,-27,'太い描き線を軽く。大きく一往復して、短く払う。','a'],
  ['A2','重ね塗り',268,-28,'芯を寝かせ、紙から離さずに細かく二往復。','a'],
  ['B1','木印の返し',324,-25,'低い打音を二度。間を革の擦れでつなぎ、余韻を残す。','b'],
  ['AB','木軸のクレヨン',286,-26,'小さな木の接触音から三筆。最後は軽く止める。','b']
];

// Keep the original takes available for matched comparisons in the catalog.
export const polished={open:3,vanish:2,lift:2};
const pi = Math.PI, tau = 2*pi, n = ms => Math.round(ms*rate/1000);
const limit = x => Math.max(0,Math.min(1,x));

// Add only the two dry beats (0 and 122 ms). Leave the swipe and halo at their original levels.
export function emphasizeBeats(pcm,dry,level=1) {
  const start=n(175), end=n(225);
  for(let k=0;k<end;k++){
    const extra=1.35*level*(.5+.5*Math.cos(Math.PI*limit((k-start)/(end-start))));
    const i=2*k;
    pcm.writeInt16LE(Math.round(pcm.readInt16LE(i)+extra*dry.readInt16LE(i)),i);
  }
  return pcm;
}

export function makeSound(id, family, options) {
  if(id==='steelBlend'){
    // Mix the exact two previous takes, including their individual friction textures.
    const a=synthesize('steelSweep',0,options), b=synthesize('steelSweep',1,options);
    const weight=[1,.5,.25][family];
    const mix=Float64Array.from({length:b.length/2},(_,i)=>weight*a.readInt16LE(i*2)+b.readInt16LE(i*2));
    return normalize(mix,gestures.find(row=>row[0]===id)[6]);
  }
  const pcm=synthesize(id,family,options);
  if(id==='sandBubble'){
    const sand=synthesize('breeze',1,options);
    for(let i=0;i<sand.length;i+=2)pcm.writeInt16LE(sand.readInt16LE(i)+pcm.readInt16LE(i),i);
    return pcm;
  }
  return id==='blackLove' && family===0 && !options?.dryHeartbeat
    ? emphasizeBeats(pcm,synthesize(id,family,{dryHeartbeat:true})) : pcm;
}

function synthesize(id, family, options) {
  const row=gestures.find(g=>g[0]===id);
  const variant=id==='end' && turnVariants[family-4];
  const encounter=encounterRows.includes(row);
  const duration=variant?variant[2]:row[family+2][1];
  const battle=battleRows.includes(row);
  const tonal=encounter || battle || (polished[id]===family && !options?.previous);
  let seed=3879+139*gestures.indexOf(row)+family*37;
  const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const audio=new Float64Array(n(duration));
  function layer(t,d,g,fn) {
    const start=n(t), length=n(d), end=Math.min(length,audio.length-start);
    for(let i=0;i<end;i++) audio[start+i]+=g*fn(i/rate,i/length);
  }
  // A variable two-pole band pass gives the swipe a moving centre of gravity.
  function swipe(t,d,f0,f1,g,q=1.05,shape=.43,grit=0) {
    let x1=0,x2=0,y1=0,y2=0,tex=0;
    layer(t,d,g,(_,u)=>{
      const w=tau*f0*Math.pow(f1/f0,u)/rate, a=Math.sin(w)/(2*q);
      const x=random()*2-1, y=(a*(x-x2)+2*Math.cos(w)*y1-(1-a)*y2)/(1+a);
      x2=x1;x1=x;y2=y1;y1=y;
      tex=tex*.92+.08*(random()*2-1);
      const env=Math.sin(pi/2*(u<shape?u/shape:(1-u)/(1-shape)))**1.6;
      return y*env*Math.max(0,1+tex*grit);
    });
  }
  // Grain clusters follow the stroke, with a few harder contacts between fibres.
  function paper(t,d,from,to,g,density=1,peak=.42) {
    swipe(t,d,from,to,.53*g,1.1,peak,3.4);
    swipe(t,d,from*.37,to*.33,.32*g,.84,peak);
    for(let i=0;i<d*density*.44;i++) {
      const u=random()*.89, f=(from+(to-from)*u)*(.52+random()*1.65);
      swipe(t+d*u,1.3+random()**2*12,Math.min(f,8500),f*.63,
        g*(.07+.57*random()**3)*Math.sin(pi*u)**.7,1+random()*2,.22);
    }
  }
  function bend(t,d,f0,f1,g,attack=2,decay=4,curve=1) {
    let phase=0;
    layer(t,d,g,(sec,u)=>{
      phase+=tau/rate*(f1+(f0-f1)*(1-u)**curve);
      return Math.sin(phase)*Math.sin(pi*.5*limit(1000*sec/attack))*Math.exp(-decay*u)*limit((1-u)*8);
    });
  }
  function wood(t,f,g,d=75) {
    swipe(t,6,4400,1100,.55*g,1,.12);
    for(const [m,v,k] of [[1,1,1],[1.61,.48,.72],[2.71,.32,.46],[4.26,.17,.32]])
      bend(t,d*k,f*m*1.04,f*m,g*v,.7,5,6);
    bend(t,26,f*.62,f*.41,.28*g,1,3);
  }
  function flick(t,f,g) {
    bend(t,22,f*1.9,f*.5,g*.4,.85,5,5);
    swipe(t,9,5500,1800,g*1.12,1.4,.19,1.8);
    swipe(t+3,18,f*2,f*.65,g*.9,1.25,.21,1.3);
  }
  function glass(t,f,g,d,attack=3) {
    for(const [m,v,k] of [[1,1,1],[2.01,.19,.68],[2.74,.097,.55],[4.09,.045,.28]])
      bend(t,d*k,f*m*1.001,f*m,v*g,attack,3.95);
    if(!tonal)swipe(t,Math.min(d/2,24),6100,3300,g*.2,1,.24);
  }
  function bubble(t,f,g,d=68,up=true) {
    const [a,b]=up?[.5,1.65]:[1.35,.52];
    bend(t,d,f*a,f*b,g,3,4,2.65);
    bend(t,d*.77,2.05*f*a,1.95*f*b,.115*g,3,4,2.25);
    if(!tonal)swipe(t,d*.61,1800,720,g*.32,1,.25);
  }
  function rush(t,d,f0,f1,g) {
    swipe(t,d,f0,f1,g,.87,.43);
    swipe(t+3,d*.92,f0*.32,f1*.35,g*1.45,.8,.44);
    swipe(t,d,.7*f0,.71*f1,g*.48,2.7,.55);
  }
  // A quiet continuous layer keeps the tip in contact as each stroke turns.
  function crayon(times,frequencies,weights,grain) {
    const length=times.at(-1);
    swipe(0,length,620,940,.35,.85,.38,1.1);
    swipe(4,length-5,1600,1050,.17,1.2,.54,2);
    for(let i=0;i<weights.length;i++){
      const at=times[i], d=times[i+1]-at;
      const overlap=Math.min(15, d*.21);
      const start=Math.max(0,at-overlap);
      const width=times[i+1]-start+(i===weights.length-1?0:overlap);
      paper(start,width,frequencies[i],frequencies[i+1],weights[i],grain,i%2 ? .47 : .42);
      swipe(start,width,490,1090,weights[i]*.23,1.22,.34,1);
    }
  }
  function threeHits(heavy){
    // The three rings first appear on frames 1, 4 and 6 of strike.png (24 fps).
    const second=3000/24, last=5000/24;
    paper(0,80,3520,690,1.1,1.6,.38);
    flick(4,376,.36);
    paper(second,80,1794,741,.81,1.7,.22);
    paper(last,88,2520,493,1.25,1.7,.24);
    flick(last+3,328,.42);
    if(heavy){
      for(const [at,hz,g] of [[0,280,.48],[second,228,.43],[last,194,.83]]){
        bend(at,at===last?149:81,hz,81,g,2,5,4);
        swipe(at,38,1350,390,g*1.45,.83,.16);
      }
    }
  }
  function risingBubbles(){
    if(!tonal)swipe(0,270,300,2900,.6,1.5,.65);
    [350,521,665,902].forEach((f,i)=>bubble(i*48,f,.34+i*.04,118));
  }
  function shards(){
    if(!tonal)rush(4,241,1490,6000,.49);
    [1568,2093,2637,1175,2349,3136,1568].forEach((f,i)=>glass([0,27,46,93,161,190,237][i],f,.29*(1-i/8),163));
  }
  const take={
    strike:[()=>threeHits(false),()=>threeHits(true)],
    hover:[
      ()=>{paper(0,53,2350,4810,.47,1.3);flick(9,1020,.18)},
      ()=>{wood(0,792,.66,47);swipe(3,30,2600,950,.49)},
      ()=>glass(0,1568,.48,102,4),
      ()=>bubble(0,892,.47,64)],
    ok:[
      ()=>{paper(0,55,1800,3950,.69);flick(39,875,.91);paper(47,84,3530,875,.55);bend(40,58,314,195,.21)},
      ()=>{wood(0,446,.53,55);wood(44,672,.94,94);swipe(37,47,1550,390,.9)},
      ()=>{glass(0,784,.56,138);glass(52,1174.7,.7,211);glass(55,1568,.11,160)},
      ()=>{bubble(0,515,.61);bubble(58,886,.82,113);swipe(22,102,660,2400,.4)}],
    back:[
      ()=>{flick(1,750,.42);paper(0,133,4450,665,.88,1.04,.23)},
      ()=>{wood(0,570,.5,57);wood(48,301,.83,100);rush(0,105,1600,411,.71)},
      ()=>{glass(0,988,.54,124);glass(58,659,.68,180);rush(9,173,1500,410,.22)},
      ()=>{bubble(0,702,.71,86,false);bubble(59,394,.45,114,false)}],
    open:[
      ()=>{paper(0,105,1140,3690,.63,.93,.6);flick(79,693,.52);paper(76,188,3540,766,.69,.8,.25);rush(4,233,500,1650,.41)},
      ()=>{wood(0,327,.51);swipe(10,185,308,1980,1.1,2,.6,3);wood(167,263,.33,86);flick(175,670,.31)},
      ()=>{rush(0,215,507,4900,.45);glass(0,523,.31,205,9);glass(45,784,.36,255,7);glass(99,1046,.29,273,11)},
      risingBubbles],
    end:[
      ()=>{paper(1,111,900,2720,.8,2);paper(84,111,3340,1000,.93,1.7);flick(177,561,.59);bend(177,72,264,123,.28)},
      ()=>{rush(0,108,460,1460,.86);wood(62,254,.9,155);wood(89,458,.41,78);bend(62,164,129,93,.46)},
      ()=>{glass(0,523.25,.62,354);glass(14,784,.38,289);glass(92,1046.5,.43,285);swipe(59,245,4000,700,.21)},
      ()=>{bubble(0,417,.5,93);bubble(66,633,.6,117);bubble(121,858,.5,167);glass(121,525,.24,180)},
      ()=>{crayon([0,96,182,252],[870,2600,1070,1950],[.88,1,.55],1.6);bend(181,68,227,147,.1,6)},
      ()=>{crayon([0,64,127,185,263],[1130,2470,1020,2230,805],[.92,.81,.97,.64],1.1)},
      ()=>{rush(0,161,430,1370,.78);wood(24,251,.52,136);swipe(53,208,1630,420,.74,1.28,.55,2.8);
        wood(182,311,.58,134);bend(182,142,151,98,.26,4);swipe(185,110,1020,320,.53)},
      ()=>{wood(1,332,.25,72);crayon([0,83,155,248],[1010,2450,965,2200],[.94,.8,.91],1.4);
        wood(84,421,.12,62);wood(211,265,.32,75);bend(215,70,193,110,.12,2)}],
    draw:[
      ()=>{paper(0,125,1350,5350,.76,1.3,.6);flick(75,891,.42);paper(87,59,3400,970,.5)},
      ()=>{flick(0,540,.61);swipe(3,113,750,2840,1.33,1.7,.43,3);wood(69,503,.32,62)},
      ()=>{rush(0,131,1020,5090,.8);glass(39,1319,.18,129);paper(5,86,3000,4680,.21)},
      ()=>{swipe(0,119,470,2380,1,1.8,.48);bubble(35,708,.26,82);paper(9,87,1540,3910,.37)}],
    lift:[
      ()=>{paper(0,69,1830,3760,.76,1.3);flick(29,978,.29)},
      ()=>{swipe(0,62,1060,2270,1,1.6,.67);wood(21,607,.47,49)},
      ()=>{glass(0,1175,.45,106,6);if(!tonal)swipe(0,70,5100,2900,.51)},
      ()=>{swipe(0,78,488,2079,.64);bubble(9,588,.34,80)}],
    use:[
      ()=>{rush(0,122,850,4670,.99);paper(4,95,1500,5360,.68,1.5,.35);flick(33,628,.51)},
      ()=>{rush(0,112,2750,410,1.36);wood(34,303,.3,74);flick(29,457,.87)},
      ()=>{rush(0,135,5300,1010,.99);bend(4,113,640,2350,.19,30,1.7);glass(65,1975,.063,73)},
      ()=>{rush(0,122,640,2940,1);bubble(17,424,.29,104);swipe(3,95,2850,650,.51,3,.58)}],
    discard:[
      ()=>{paper(0,159,3560,840,.78,1,.59);flick(111,489,.32)},
      ()=>{swipe(0,140,2020,517,1.5,1.3,.45,2);wood(80,265,.41,70)},
      ()=>{rush(0,157,4900,640,1);glass(44,784,.18,125);glass(66,523,.12,100)},
      ()=>{rush(0,143,3240,720,.85);bubble(39,431,.36,109,false)}],
    vanish:[
      ()=>{rush(0,245,1130,5240,.49);paper(0,155,970,4850,.77,1.9);for(let i=0;i<24;i++)flick(42+random()*224,750+random()*1800,.23*(1-i/32))},
      ()=>{swipe(0,246,806,3030,.92,1.24,.21,4);[0,25,66,113,168,212].forEach((t,i)=>wood(t,420+i*131,.41*(1-i/7),60))},
      shards,
      ()=>{rush(0,284,541,3180,.5);[0,26,45,97,153,173,232,264].forEach((t,i)=>bubble(t,346+random()*490+i*46,.44-i*.035,65))}],
    deny:[
      ()=>{paper(0,80,3520,690,1.1,1.6,.38);paper(72,80,1794,741,.81,1.7,.22);flick(4,376,.36)},
      ()=>{wood(0,265,.76,77);wood(84,241,.57,86);swipe(0,124,1300,520,.51)},
      ()=>{glass(0,466,.61,129);glass(9,493.88,.32,113);glass(67,349,.5,129)},
      ()=>{bubble(0,362,.6,83,false);bubble(73,284,.58,103,false)}]
  };
  if(take[id])take[id][family]();
  else if(wetRows.includes(row))makeWet(id,family,{random,swipe,layer},options?.wetTone);
  else if(waterRows.includes(row))makeWater(id,family,{random,swipe,bend,layer});
  else if(encounter)makeEncounter(id,family,{bend,bubble,crayon,glass,paper,random,swipe,wood},options.block);
  else if(battle)makeBattle(id,family,{bend,bubble,glass,risingBubbles,shards});
  else makeEffect(id,family,{random,bend,swipe,rush,glass,bubble},options);
  // Small early reflections, DC removal, and soft ends. Leave headroom for overlapping draws.
  let previous=0,hp=0;
  for(let i=0;i<audio.length;i++){
    const x=audio[i]+.064*(audio[i-n(8)]||0)+.035*(audio[i-n(15)]||0);
    hp=x-previous+.991*hp;previous=x;
    audio[i]=hp*limit(i/n(.7))*limit((audio.length-1-i)/n(6));
  }
  return normalize(audio,variant?variant[3]:row[6],id==='blackLove' && family===0 ? 1.24 : 1);
}

function normalize(audio,db,level=1){
  let max=0,sum=0,top=0;
  const window=n(40);
  for(let i=0;i<audio.length;i++){
    const v=audio[i];
    max=Math.max(max,Math.abs(v));
    sum+=v*v-(i<window?0:audio[i-window]**2);
    top=Math.max(top,sum);
  }
  const gain=Math.min(.57/max,10**(db/20)/Math.sqrt(top/window));
  const samples=Buffer.alloc(audio.length*2);
  audio.forEach((x,i)=>samples.writeInt16LE(Math.round(gain*x*32767*level),i*2));
  return samples;
}
