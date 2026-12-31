import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import EventEmitter from 'eventemitter3';

const load=(file,names,dependencies={})=>{
 const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const code=source.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(source).replace(/^export\s+/, '')).join('\n');
 const js=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 return new Function(...Object.keys(dependencies),js+';return {'+names.join(',')+'};')(...Object.values(dependencies));
};
const {RIBBON_HUD:STYLE}=load('src/data/ui.ts',['RIBBON_HUD']);
const motion=load('src/ui/ribbonMotion.ts',['liquidWave','enemyRelease','enemyPulseTimes','createPlayerOverflow','createSoakedRim','clamp','mix','idleCompression','ejectionBend','flashBend','riseBend','damageBend','ageResidue','residueAlpha','outletMouth','stainRim','settleRim','restoreRim','rimDropPose'],{RIBBON_HUD:STYLE});
const {peakRiseTail}=load('src/models/peakTiming.ts',['peakRiseTail']);
class Path2D {
 curves=[];
 flares=[];
 moveTo(x,y){this.start=[x,y];this.segments=[];}
 quadraticCurveTo(...args){this.segments.push(args);}
 lineTo(...args){this.segments.push(args);}
 closePath(){
  if(this.segments.length>1){this.flares.push(this.segments);return;}
  const [cx,cy,x,y]=this.segments[0];
  const [left,top]=this.start;
  this.curves.push({left,width:x-left,tip:(top+2*cy+y)/4,center:(left+2*cx+x)/4});
 }
}
const {ribbonPath,frameBend,ribbon,beadPositions,restoreBeads}=load('src/ui/ribbonDrawing.ts',['ribbonPath','frameBend','ribbon','beadPositions','restoreBeads'],{RIBBON_HUD:STYLE,...motion,Path2D});

test('streaks mix broad and fine marks with shallow tips, clipped tips and overlapping layers',()=>{
 let seed=42;
 const math=Object.create(Math);
 math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
 const {residuePattern}=load('src/ui/ribbonDrawing.ts',['residuePattern'],{RIBBON_HUD:STYLE,...motion,Path2D,Math:math});
 const patterns=Array.from({length:100},()=>residuePattern(190,16));
 const layers=patterns.flatMap(p=>[p.streaks,p.wisps]);
 const marks=layers.flatMap(p=>p.curves);
 assert.ok(marks.some(m=>m.width<3)&&marks.some(m=>m.width>12));
 assert.ok(marks.some(m=>m.tip<6)&&marks.some(m=>m.tip>22));
 assert.ok(patterns.some(({streaks,wisps})=>streaks.curves.some(a=>wisps.curves.some(b=>Math.abs(a.center-b.center)<1))));
 const flares=layers.flatMap(p=>p.flares);
 const total=marks.length+flares.length;
 assert.ok(Math.abs(flares.length/total-.2)<.025);
 const heights=new Set();
 for(const [left,baseLeft,baseRight,right] of flares){
  assert.equal(left[3],right[3]);
  heights.add(Math.floor(left[3]));
  assert.ok(baseLeft[2]<left[2]&&baseRight[0]>right[2]);
  assert.equal(baseLeft[3],baseRight[1]);
  assert.ok(baseLeft[3]>16+STYLE.epFlex.liquid+1);
 }
 assert.ok(heights.size>=6);
});

test('three coats share fixed parabolas and the beads follow half the lip displacement',()=>{
 const rects=[],beads=[],coats=[],paths=[];
 // Record only the trace passes. Empty bars have no liquid or bubbles on top.
 const pen=new Proxy({}, {get:(target,key)=>{
  if(key==='rect')return (x,y,w)=>rects.push([x,w]);
  if(key==='ellipse')return (x,y)=>beads.push([x,y]);
  if(key==='fill')return path=>{if(path)paths.push(path);};
  if(key==='createLinearGradient')return ()=>({addColorStop:noop});
  if(key==='fillRect')return ()=>coats.push([pen.fillStyle,pen.globalAlpha]);
  return target[key]??noop;
 }});
 const {fresh,faded,faint}=STYLE.epResidue;
 const paint=bend=>ribbon(pen,190,16,0,STYLE.epColors,0,true,false,1,bend,{
  wet:.25,fade:1,bands:[{end:.5,age:2,from:fresh,to:faded},{end:1,age:3,from:faded,to:faint}]
 });
 paint(0);
 assert.deepEqual(rects,[[0,47.5],[47.5,47.5],[95,95]]);
 assert.deepEqual(coats.map(c=>c[1]),[fresh,faded,faint]);
 const before=beads.splice(0);
 paint(-.75);
 assert.equal(paths.length,12,'two passes per coat on both frames');
 assert.notEqual(paths[0],paths[1]);
 assert.ok(paths.every((p,i)=>p===paths[i%2]));
 assert.ok(beads.length>0);
 assert.deepEqual(beads.map(b=>b[0]),before.map(b=>b[0]));
 assert.ok(beads.every((b,i)=>b[1]<before[i][1]&&before[i][1]-b[1]<=.75*STYLE.epFlex.liquid*.5));
 assert.ok(beads.some((b,i)=>before[i][1]-b[1]>.75*STYLE.epFlex.liquid*.45));
 rects.length=0;
 ribbon(pen,190,16,.5,STYLE.epColors,0,true,true,1,0,{wet:1,bands:[],fade:1});
 assert.deepEqual(rects,[[0,95],[0,95]]);
});

test('inner beads ignore fading and idle stretch, changing only where the fill rose',()=>{
 const {ribbon,residuePatterns}=load('src/ui/ribbonDrawing.ts',['ribbon','residuePatterns'],{RIBBON_HUD:STYLE,...motion,Path2D});
 const alphas=[];
 const pen=new Proxy({}, {get:(target,key)=>{
  if(key==='createLinearGradient')return ()=>({addColorStop:noop});
  if(key==='ellipse')return ()=>alphas.push(pen.globalAlpha);
  return target[key]??noop;
 }});
 const draw=(level,fade=0,spread=0)=>ribbon(pen,190,16,level+spread,STYLE.epColors,0,true,false,1,0,{
  width:level*190,wet:level,fade,bands:[{end:1,age:3,from:.18,to:.06}]
 });
 draw(0);
 const beads=residuePatterns.get(pen).beads,before=beads.slice(),first=alphas.splice(0);
 draw(0,1);
 assert.ok(first.length>0);
 assert.deepEqual(alphas,first);
 draw(0,1,.09);draw(0,1);
 assert.deepEqual(beads,before);
 draw(.25);draw(.5);draw(.3);draw(0);
 for(const [i,b] of beads.entries()){
  assert.equal(b!==before[i],before[i].t<=.5);
  if(b!==before[i])assert.ok(b.t<=.5);
 }
 const partial=beads.slice();
 draw(1);draw(0);
 assert.ok(beads.every((b,i)=>b!==partial[i]));
});

test('frame and liquid keep fixed ends and a visible rim at full expansion',()=>{
 function edges(pad,bend){
  const curves=[];
  let y;
  const line=(_,v)=>{y=v;};
  ribbonPath({beginPath(){},moveTo:line,lineTo:line,closePath(){},
    bezierCurveTo:(_,a,_x,b,_end,c)=>curves.push([y,a,b,c])},-pad,-pad,190+2*pad,16+2*pad,bend);
  return curves.map(([a,b,c,d])=>t=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3);
 }
 for(const sign of [-1,1]){
  const outer=edges(4,frameBend(sign)),inner=edges(0,sign*STYLE.epFlex.liquid);
  for(let i=0;i<2;i++){
   const neutral=edges(0,0)[i];
   assert.equal(inner[i](0),neutral(0));assert.equal(inner[i](1),neutral(1));
   assert.ok(Math.abs(inner[i](.5)-neutral(.5))>Math.abs(frameBend(sign)));
   for(let j=0;j<=100;j++)assert.ok((inner[i](j/100)-outer[i](j/100))*(i===0?1:-1)>1);
  }
 }
});

test('slower beats deepen the idle motion while track 34 keeps its former frame travel',()=>{
 const {BASE_VOICE_PROFILES}=load('src/data/baseVoice.ts',['BASE_VOICE_PROFILES']);
 const peak=({bpm,intensity})=>motion.idleCompression({bpm,intensity,elapsed:.38*60000/bpm});
 const track=id=>BASE_VOICE_PROFILES[Object.keys(BASE_VOICE_PROFILES).find(file=>file.startsWith(id+'_'))];
 const high=peak(track('34'));
 assert.ok(high<=.29&&high>=.29*.89);
 assert.ok(Math.abs(frameBend(-high)+.29*1.4)<.01);
 assert.ok(frameBend(-1)<-1.4);
 assert.equal(frameBend(1),1.4);
 assert.ok(peak(track('29'))>peak(track('28'))); // Same intensity, 55.1 vs 126.9 BPM.
 assert.ok(peak(track('30'))>high);
 assert.ok(peak({bpm:300,intensity:100})>0);
});

test('EP pressure follows the timed retreat, flash cadence and the two ejection stages',()=>{
 const {riseBend,flashBend,ejectionBend}=motion;
 const tail=peakRiseTail(160,3500,620);
 const at=ms=>riseBend(ms/tail.duration,tail);
 assert.equal(riseBend(1),at(0));
 assert.ok(at(65)<at(0));
 assert.ok(at(tail.pass)<at(tail.pass*1.5));
 assert.equal(Math.abs(at(tail.pass*2)),0);
 assert.ok(at(tail.pass*3)<at(tail.pass*2.5));
 assert.equal(at(tail.duration),riseBend(1));
 assert.equal(flashBend(.35,0),1);
 assert.ok(flashBend(.35,1)<flashBend(.675,1));
 assert.ok(flashBend(.35,2)>flashBend(.675,2));
 const [a,b]=STYLE.enemyPulses;
 const release=t=>ejectionBend((t-a.start)*STYLE.enemyReleaseDuration);
 assert.ok(release((a.start+a.end)/2)<release(b.start));
 assert.ok(release((b.start+b.end)/2)<release((a.start+a.end)/2));
 assert.equal(release(1),0);
});

test('enemy release starts at MAX, has two separated stages and overlaps the original drain start',()=>{
 const {enemyRelease:release}=motion;
 const elapsed=progress=>(progress-STYLE.enemyPulses[0].start)*STYLE.enemyReleaseDuration;
 assert.equal(release(0).value,1);assert.equal(release(0).pulses.length,1);
 assert.ok(release(200).value<1);
 assert.equal(release(elapsed(.45)).value,.48);
 assert.ok(release(elapsed(.7)).value<.48);assert.ok(release(elapsed(.7)).value>0);
 assert.equal(release(STYLE.enemyReleaseDuration).value,0);assert.equal(release(STYLE.enemyReleaseDuration).complete,true);
 let last=1;for(let t=0;t<2000;t+=10){const value=release(t).value;assert.ok(value<=last);last=value;}
});

test('random overflow plans stay within their configurable ranges and vary between cycles',()=>{
 const a=motion.createPlayerOverflow(()=>.1),b=motion.createPlayerOverflow(()=>.9),s=STYLE.playerDrain;
 assert.notDeepEqual(a,b);assert.equal(a.length,s.outletCount);
 for(const plan of [a,b]) for(const outlet of plan){
  assert.ok(outlet.position>=0&&outlet.position<=1);
  for(const key of ['delay','cycle','radius','drift'])assert.ok(outlet[key]>=s[key][0]&&outlet[key]<=s[key][1]);
 }
 assert.ok(a.reduce((n,o)=>n+o.position,0)/a.length>.5);
});

class Shape extends EventEmitter {
 visible=true; active=true; width=190; height=16; displayWidth=190; scaleX=0; alpha=1; fillColor=0;
 constructor(x=28,y=52){super();this.x=x;this.y=y;}
 setVisible(v){this.visible=v;return this;}
 setOrigin(){return this;} setScale(){return this;} setDepth(){return this;}
 destroy(){if(!this.active)return;this.active=false;this.emit('destroy');}
}
const noop=()=>{};
const fills=[];
const context=new Proxy({},{get:(_o,key)=>key==='createLinearGradient'?()=>({addColorStop:noop}):noop,set:(_o,key,value)=>{if(key==='fillStyle')fills.push(value);return true;}});
const calls=[];
const ejections=[];
const drawing={beadPositions,restoreBeads,ribbon:(...args)=>calls.push(args),ribbonPath:noop,reserve:noop,reserveMarker:noop,shield:noop,gradient:()=>'',playerDrain:noop,paintRimDrops:noop,enemyEjection:(...args)=>ejections.push(args)};
const {PresentationDelay}=load('src/models/presentationDelay.ts',['PresentationDelay']);
const {ignorePortraitHoverOcclusion,portraitIsExposed}=load('src/ui/portraitHover.ts',['ignorePortraitHoverOcclusion','portraitIsExposed']);
const hudMath=Object.create(Math);
const overflowSounds=[];
const hold=load('src/models/epHold.ts',['HOLD_PULSE_MS','holdBend']);
class TestSign {
 surface(time,lift){this.lift=lift;this.time=time;}
 show(amount,maxEp,armed){this.amount=amount;this.armed=armed;}
 fold(progress){this.progress=progress;}
 setVisible(){}
 destroy(){this.destroyed=true;}
}
const {RibbonHud}=load('src/ui/ribbonHud.ts',['RibbonHud'],{EpHoldSign:TestSign,...hold,playSe:key=>overflowSounds.push(key),Math:hudMath,STYLE,PresentationDelay,ignorePortraitHoverOcclusion,GAME_FONT:'sans-serif',paintCanvasText:noop,...motion,...drawing});
function fresh(blocked=()=>false,delay=0,baseRhythm){
 const events=new EventEmitter(),textures=new Map(),tweens=[];
 const scene={events,add:{image:(_x,_y,texture)=>Object.assign(new Shape(),{texture,setTexture(key){this.texture=textures.get(key);return this;}})},textures:{createCanvas(key,width,height){const t={key,width,height,context,refreshCount:0,refresh(){this.refreshCount++;}};textures.set(key,t);return t;},remove:key=>textures.delete(key)},tweens:{killTweensOf:noop,add:t=>tweens.push(t)}};
 const sources={hpBg:new Shape(),hpFill:new Shape(),epBg:new Shape(28,79),epFill:new Shape(),epReserveFill:new Shape()};
 const hud=new RibbonHud(scene,sources,!!baseRhythm,blocked,delay,baseRhythm);
 return {hud,scene,sources,textures,tweens,tick:delta=>events.emit('update',0,delta)};
}

test('rearming without changing the amount paints STOP behind the stored number', () => {
 const labels=[],fonts=[];
 const ctx=new Proxy(context,{
   get:(obj,key)=>key==='fillText'?text=>labels.push(text):obj[key],
   set:(obj,key,value)=>{if(key==='font')fonts.push(value);obj[key]=value;return true;}
 });
 const {EpHoldSign}=load('src/ui/epHoldSign.ts',['EpHoldSign'],{
   GAME_FONT:'test-game-font',liquidWave:motion.liquidWave,
   document:{createElement:()=>({getContext:()=>ctx})},
   ...load('src/models/epHold.ts',['epHoldFill'])
 });
 const {scene,hud}=fresh();
 const sign=new EpHoldSign(scene,'sign',0,0);
 sign.image.setAlpha=noop;
 sign.show(25,10,false);
 sign.show(25,10,true);
 sign.show(25,10,true);
 sign.show(25,10,false);
 sign.show(0,10,true);
 assert.deepEqual(labels,['25','STOP','25','25','STOP']);
 assert.deepEqual(fonts,labels.map(text=>text==='STOP'?'900 11px Arial, sans-serif':'17px test-game-font'));
 sign.destroy();hud.destroy();
});

test('the hold sign and release number follow delayed EP presentation exactly once', () => {
 const {hud,tick}=fresh(undefined,100,()=>undefined);
 hud.setHold(0,10,true);
 tick(1);tick(100);
 const sign=hud.holdSign;
 assert.equal(sign.amount,0);
 assert.equal(sign.armed,true);
 hud.setHold(25,10,false);
 tick(1);
 assert.equal(sign.amount,0);
 tick(100);
 assert.equal(sign.amount,25);
 assert.equal(sign.armed,false);
 hud.setHold(25,10,true);
 tick(1);tick(100);
 assert.equal(sign.amount,25);
 assert.equal(sign.armed,true);
 let releases=0;
 hud.clearHold(()=>releases++);
 tick(1);tick(98);
 assert.equal(releases,0);
 tick(3);
 assert.equal(releases,1);
 tick(90);
 assert.ok(sign.progress>0 && sign.progress<1);
 tick(160);
 assert.ok(sign.destroyed);
 tick(300);
 assert.equal(releases,1);
 hud.destroy();
});

test('held gauge produces two smaller pulses and no overflow', () => {
 const {hud,tick}=fresh(undefined,0,()=>undefined);
 hud.pulseHold();
 tick(hold.HOLD_PULSE_MS/4);
 const first=hud.playerBend();
 assert.ok(first>0 && first<1);
 tick(hold.HOLD_PULSE_MS/4);
 assert.ok(Math.abs(hud.playerBend())<1e-8);
 tick(hold.HOLD_PULSE_MS/4);
 assert.ok(hud.playerBend()>0 && hud.playerBend()<first);
 tick(hold.HOLD_PULSE_MS/4);
 assert.equal(hud.playerBend(),0);
 assert.equal(hud.overflow,undefined);
 hud.destroy();
});

test('only continuous flashes can skip a twitch, rerolling once per cycle',t=>{
 const {hud}=fresh();
 t.after(()=>hud.destroy());
 const random=t.mock.method(hudMath,'random',()=>.1);
 for(const [mode,low,high] of [['normal',2,1],['single',1,1],['continuous',0,1]]){
  random.mock.mockImplementation(()=>.1);
  hud.beginFlash(mode);assert.equal(hud.pulses,low);
  random.mock.mockImplementation(()=>.9);
  hud.beginFlash(mode);assert.equal(hud.pulses,high);
 }
});

test('held liquid follows the base beat even with the EP bar pinned at MAX', t=>{
 const beat={bpm:60,elapsed:0,intensity:100};
 const {hud,sources,tick}=fresh(()=>false,0,()=>beat);
 t.after(()=>hud.destroy());
 sources.epFill.displayWidth=190;
 hud.setHold(10,10,false);
 tick(40);
 assert.equal(hud.holdSign.lift,0);
 const start=hud.holdSign.time;
 beat.elapsed=380;
 tick(40);
 assert.ok(hud.holdSign.time>start);
 assert.ok(hud.holdSign.lift>0);
 assert.equal(calls.at(-1)[3],1);
 beat.elapsed=1000;
 tick(40);
 assert.equal(hud.holdSign.lift,0);
});

test('each base beat scales both axes together, even where horizontal spread is capped',t=>{
 const random=t.mock.method(hudMath,'random',()=>0);
 const beat={bpm:60,elapsed:380,intensity:100};
 const {hud,sources,tick}=fresh(()=>false,0,()=>beat);
 t.after(()=>hud.destroy());
 sources.epFill.displayWidth=95;tick(40);
 assert.ok(Math.abs(calls.at(-1)[3]*190-95-STYLE.epFlex.idleSpread)<1e-9);
 sources.epFill.displayWidth=189;
 const measure=()=>{
  tick(40);
  const args=calls.at(-1);
  return [-args[9]/motion.idleCompression(beat),(args[3]*190-189)/.5];
 };
 assert.deepEqual(measure(),[1,1]);
 random.mock.mockImplementation(()=>1);
 assert.deepEqual(measure(),[1,1]);
 beat.elapsed+=1000;
 for(const ratio of measure())assert.ok(Math.abs(ratio-.7)<1e-9);
 assert.equal(random.mock.callCount(),2);
});

test('portrait phases use the visible ribbon clock, including a split rise, holds and continuous flashes',()=>{
 const {hud,sources,tick}=fresh(()=>false,620,()=>undefined);
 tick(20);
 hud.damageRise(.5,9);tick(20);tick(620);
 assert.equal(hud.presentedPeak,undefined);
 hud.peakRise(.8,'head');tick(20);
 assert.equal(hud.presentedPeak,undefined);
 tick(620);assert.equal(hud.presentedPeak,.4);
 hud.peakRise(.5,{duration:760,extra:600,pass:600});tick(20);tick(620);
 assert.equal(hud.presentedPeak,.75);
 hud.peakRise(0);hud.pulseHold();tick(20);tick(620);
 assert.equal(hud.presentedPeak,undefined);
 hud.peakRise(.9);tick(20);tick(620);
 assert.equal(hud.presentedPeak,.9);
 hud.peakRise(0);hud.beginFlash('continuous');sources.epFill.fillColor=0xffd1ea;tick(20);
 assert.equal(hud.presentedPeak,.9);
 tick(620);assert.equal(hud.presentedPeak,'flash');
 sources.epFill.fillColor=0;tick(20);tick(620);
 assert.equal(hud.presentedPeak,undefined);
 hud.destroy();
});

test('skipping EP presentation drops queued resistance and flashes without speeding up later hits',()=>{
 const {hud,sources,tick}=fresh(()=>false,620,()=>undefined);
 hud.peakRise(.5,{duration:760,extra:600,pass:600});tick(20);
 hud.peakRise(0);sources.epFill.fillColor=0xffd1ea;tick(20);
 sources.epFill.fillColor=0;
 hud.skipEpHistory();tick(20);
 assert.equal(hud.presentedPeak,undefined);
 hud.peakRise(.9);tick(20);
 for(let n=0;n<30;n++){tick(20);assert.equal(hud.presentedPeak,undefined);}
 tick(20);assert.equal(hud.presentedPeak,.9);
 hud.destroy();
});

test('idle compression uses live voice time, peak motion follows delayed EP, model width never changes',()=>{
 const beat={bpm:60,elapsed:380,intensity:20};
 const light=motion.idleCompression(beat);
 beat.intensity=95;
 assert.ok(motion.idleCompression(beat)>light);
 assert.equal(motion.idleCompression({...beat,elapsed:1380}),motion.idleCompression(beat));
 assert.equal(motion.idleCompression({...beat,bpm:120,elapsed:500}),0);
 const {hud,sources,tick}=fresh(()=>false,620,()=>beat);
 sources.epFill.displayWidth=95;tick(40);tick(620);
 assert.ok(calls.at(-1)[3]>.5&&calls.at(-1)[3]<.51);
 assert.ok(calls.at(-1)[9]<0);
 beat.elapsed=1000;tick(40);
 assert.equal(calls.at(-1)[3],.5);
 hud.peakRise(1);tick(40);
 assert.equal(calls.at(-1)[9],0);
 tick(620);assert.equal(calls.at(-1)[9],-STYLE.epFlex.rise);
 hud.peakRise(0);hud.beginFlash('single');sources.epFill.fillColor=0xffd1ea;sources.epFill.displayWidth=190;
 tick(40);tick(620);assert.equal(calls.at(-1)[9],1);
 sources.epFill.fillColor=0;tick(100);tick(620);
 assert.equal(calls.at(-1)[9],1,'hold until EP drops');
 sources.epFill.displayWidth=95;tick(40);tick(100);tick(620);
 assert.equal(calls.at(-1)[9],0);
 assert.equal(sources.epFill.displayWidth,95);
 hud.destroy();
});

test('non-peak compression scales from one third to full at 9, then releases on both delayed bars',()=>{
 const amount=n=>-motion.damageBend(.4,n);
 assert.ok(amount(9)>0&&amount(9)<-motion.riseBend(1));
 assert.ok(Math.abs(amount(1)*3-amount(9))<1e-8);
 for(let i=1;i<9;i++)assert.ok(amount(i)<amount(i+1));
 assert.equal(amount(15),amount(9));
 assert.equal(motion.damageBend(1,9),0);
 for(const player of [true,false]){
  const {hud,tick}=fresh(()=>false,620,player?()=>undefined:undefined);
  hud.damageRise(.4,5);tick(40);
  assert.equal(hud.epFrame.bend,0);
  hud.damageRise(0,5);tick(620);
  assert.equal(hud.epFrame.bend,-amount(5));
  tick(620);assert.equal(hud.epFrame.bend,0);
  hud.destroy();
 }
});

test('opening residue fills the background from the first frame with four drops sampled from twenty marks',()=>{
 const {hud,sources,tick}=fresh(()=>false,620,()=>undefined);
 sources.epFill.displayWidth=38;
 assert.equal(hud.epFrame.rim,undefined);
 hud.seedFullResidue();
 const {wet,width,rim,rimElapsed}=hud.epFrame;
 assert.equal(wet,1);assert.equal(width,38);
 assert.equal(rimElapsed,STYLE.epRim.appearMs);
 assert.equal(rim.marks.length,20);
 assert.equal(new Set(rim.marks.map(m=>m.x)).size,20);
 assert.equal(new Set(rim.drops.map(d=>d.x)).size,4);
 assert.ok(rim.drops.every(d=>rim.marks.some(m=>m.x===d.x&&m.radius===d.radius)));
 hud.setVitals(50,50,0,false,false,1);tick(40);tick(620);
 assert.equal(hud.epFrame.bands[0].end,1);
 assert.equal(hud.epFrame.bands[0].to,STYLE.epResidue.fresh);
 assert.equal(hud.epFrame.rim,rim);
 assert.equal(sources.epFill.displayWidth,38);
 hud.destroy();
});

test('EP residue round-trips through JSON without aging on load or restarting the rim animation',()=>{
 const make=()=>{
  const view=fresh(()=>false,620,()=>undefined);
  view.sources.epFill.displayWidth=38;
  view.hud.epTexture.context=Object.create(context);
  return view;
 };
 const a=make(),b=make();
 a.hud.seedFullResidue();
 const turn=(view,n)=>view.hud.setVitals(50,50,0,false,false,n);
 turn(a,1);turn(a,2);a.tick(STYLE.epResidue.fadeMs/2);
 ribbon(a.hud.epTexture.context,190,16,.2,STYLE.epColors,0,true,false,1,0,{wet:1,bands:[],fade:1});
 const saved=JSON.parse(JSON.stringify(a.hud.snapshotResidue()));
 assert.equal(saved.fade,.5);
 assert.equal(saved.marks.length,20);
 assert.equal(saved.drops.length,4);
 assert.ok(saved.beads.length>0);
 b.hud.restoreResidue(saved,2);
 turn(b,2);
 assert.equal(b.hud.epFrame.rimElapsed,STYLE.epRim.appearMs);
 assert.equal(b.hud.epFrame.fade,.5);
 assert.equal(b.hud.epFrame.width,38);
 assert.deepEqual(b.hud.snapshotResidue(),saved);
 assert.notEqual(b.hud.bands,saved.bands);
 a.tick(900);b.tick(900);
 turn(a,3);turn(b,3);
 assert.deepEqual(b.hud.snapshotResidue(),a.hud.snapshotResidue());
 assert.equal(saved.bands.at(-1).age,2);
 a.hud.destroy();b.hud.destroy();
});

test('saving during the trailing overflow records its resting positions without mutating the live HUD',()=>{
 const {hud,tick}=fresh(()=>false,620,()=>undefined);
 const finish=hud.startOverflow(160,'last');
 tick(160);finish();
 const run=hud.overflow,saved=hud.snapshotResidue();
 assert.deepEqual(saved.drops.map(d=>d.x),run.outlets.map(o=>motion.outletMouth(o,190,0).x/190));
 assert.equal(hud.rim,undefined);
 assert.equal(hud.overflow,run);
 tick(800);
 assert.deepEqual(hud.snapshotResidue().marks,saved.marks);
 hud.destroy();
});

test('EP residue stays fresh through next turn, fades twice and persists behind re-wetted sections',()=>{
 const {hud,sources,tick}=fresh(()=>false,620,()=>undefined);
 const turn=n=>hud.setVitals(50,50,0,false,false,n);
 const show=width=>{sources.epFill.displayWidth=width;tick(40);tick(620);};
 const {fresh:full,faded,faint,fadeMs}=STYLE.epResidue;
 const alpha=x=>{
  const {wet,bands,fade}=hud.epFrame;
  if(x<=wet)return full;
  const band=bands.find(b=>b.end>=x);
  return band?motion.residueAlpha(band,fade):0;
 };
 turn(1);
 show(190);show(76);
 assert.equal(alpha(.9),full);
 turn(2);
 sources.epFill.displayWidth=57;tick(40);
 assert.equal(hud.epFrame.width,76);
 tick(620);
 assert.equal(hud.epFrame.width,57);
 turn(2);show(57);
 assert.equal(alpha(.9),full);
 turn(3);tick(fadeMs/2);tick(620);
 assert.ok(alpha(.9)<full&&alpha(.9)>faded);
 assert.equal(alpha(.35),full);
 tick(fadeMs);tick(620);
 assert.equal(alpha(.9),faded);
 turn(4);tick(fadeMs);tick(620);
 assert.equal(alpha(.9),faint);
 assert.equal(alpha(.35),faded);
 for(let i=5;i<15;i++){turn(i);tick(fadeMs);tick(620);}
 assert.equal(alpha(.9),faint);
 assert.equal(alpha(.35),faint);
 assert.equal(hud.epFrame.bands.length,2);
 show(114);show(57);
 assert.equal(alpha(.55),full);
 assert.equal(alpha(.9),faint);
 hud.destroy();
});

test('EP overflow padding exposes the portrait while the gauge and other foreground UI still block it',()=>{
 const {hud}=fresh(),portrait={visible:true};
 hud.ep.getBounds=()=>({contains:(x,y)=>x>=-8&&x<302&&y>=55&&y<181});
 for(const x of [147,164,209]) assert.equal(portraitIsExposed([[portrait,hud.ep]],portrait,x,136),true);
 assert.equal(portraitIsExposed([[portrait,hud.ep]],portrait,147,79),false);
 const icon={getBounds:()=>({contains:()=>true})};
 assert.equal(portraitIsExposed([[portrait,hud.ep,icon]],portrait,147,136),false);
 hud.destroy();
});

test('idle empty EP textures are reused, while fills, flashes and delayed releases still repaint',()=>{
 const {hud,sources,textures,tick}=fresh(()=>false,620);
 const texture=[...textures.values()].find(t=>t.key.startsWith('ribbon-ep-'));
 sources.epFill.displayWidth=0;tick(700);tick(700);
 const before=texture.refreshCount;
 for(let i=0;i<300;i++){tick(1000/60);hud.setVitals(50,50,0,false,false);}
 assert.equal(texture.refreshCount,before,'five idle seconds and HUD updates need no EP upload');
 sources.epFill.displayWidth=95;tick(40);
 assert.equal(texture.refreshCount,before,'heart delay remains active');
 tick(620);assert.ok(texture.refreshCount>before);
 const filled=texture.refreshCount;for(let i=0;i<10;i++)hud.setVitals(50,50,0,false,false);
 assert.equal(texture.refreshCount,filled,'unchanged same-frame HUD updates reuse the liquid frame');
 tick(40);assert.ok(texture.refreshCount>filled,'liquid animation continues');
 sources.epFill.fillColor=0xffd1ea;tick(40);tick(620);
 assert.deepEqual(calls.at(-1)[4],['#ffc0e0','#ffd1ea','#fff1f9']);
 hud.startEnemyRelease();tick(40);tick(660);assert.ok(ejections.at(-1)[5].length);
 hud.destroy();
});

test('only overflow and ejection use overscan, reusing both surfaces and the same residue owner',()=>{
 const {hud,tick,textures}=fresh();
 tick(40);
 const strip=hud.ep.texture;
 assert.equal(textures.size,2);
 assert.equal(strip.width*strip.height,492*112);
 hud.startOverflow(800);
 tick(40);
 const full=hud.ep.texture;
 assert.equal(full.width*full.height,620*252);
 assert.equal(calls.at(-1)[11],strip.context);
 tick(820);
 assert.equal(hud.ep.texture,strip);
 hud.startEnemyRelease();tick(200);
 assert.equal(hud.ep.texture,full);
 tick(STYLE.enemyReleaseDuration);
 assert.equal(hud.ep.texture,strip);
 hud.destroy();assert.equal(textures.size,0);
});

test('presentation clock drains independently, never changes model fills and holds empty through a delayed hook',()=>{
 const {hud,sources,tick}=fresh();hud.startEnemyRelease();tick(200);
 assert.equal(sources.epFill.displayWidth,190);
 assert.ok(calls.at(-1)[3]<1);assert.equal(calls.at(-1)[7],true,'remaining liquid is right-aligned');
 tick(1800);assert.equal(calls.at(-1)[3],0);tick(1000);assert.equal(calls.at(-1)[3],0);
 sources.epFill.displayWidth=0;tick(40);assert.equal(hud.releaseElapsed,undefined);
 hud.startEnemyRelease();hud.cancelEnemyRelease();sources.epFill.displayWidth=95;tick(40);
 assert.equal(calls.at(-1)[3],.5);hud.destroy();
});

test('ending repeated overflow finishes the current cycle and is token-safe; full guard does not fracture',()=>{
 const {hud,tick}=fresh();const stopFirst=hud.startOverflow(400,'continuous');
 const stopSecond=hud.startOverflow(600,'continuous');stopFirst();assert.ok(hud.overflow);
 tick(STYLE.playerDrain.minDuration+50);assert.equal(hud.overflow.elapsed,0);stopSecond();assert.ok(hud.overflow);
 tick(STYLE.playerDrain.minDuration);assert.equal(hud.overflow,undefined);
 hud.impactBlock(5,0,false);assert.equal(hud.blockHit.broken,false);
 tick(STYLE.blockDuration+STYLE.blockBreakDuration);assert.equal(hud.block,0);assert.equal(hud.blockHit,undefined);
 hud.impactBlock(5,0,true);assert.equal(hud.blockHit.broken,true);hud.destroy();
});

test('all overflow cycles stain the rim, but only the last leaves hanging drops after the HUD delay',()=>{
 const {hud,sources,tick}=fresh(()=>false,620,()=>undefined);
 const cycle=(position,ms=800)=>{
  const outlet={position,radius:4,drift:0,delay:0,cycle:1};
  hud.overflow.outlets=[outlet];
  tick(ms);
  assert.equal(hud.rim.drops.length,0);
  return motion.outletMouth(outlet,190,0).x;
 };
 hud.startOverflow(160);
 const marks=[cycle(.1)];
 const stopLoop=hud.startOverflow(800,'continuous');
 marks.push(cycle(.2));stopLoop();marks.push(cycle(.3));
 const stop=hud.startOverflow(800,'last');
 marks.push(cycle(.4)); // extension with a new set of mouths
 assert.deepEqual(hud.rim.marks.map(m=>m.x),marks);
 const outlets=hud.overflow.outlets;
 sources.epReserveFill.scaleX=.9;
 tick(600);stop();tick(200);
 assert.deepEqual(hud.epFrame.rim.marks.map(m=>m.x),marks);
 assert.equal(hud.epFrame.rim.drops.length,0);
 tick(620);
 const rim=hud.epFrame.rim;
 assert.deepEqual(rim.marks.slice(0,4).map(m=>m.x),marks);
 assert.ok(rim.marks.length>4);
 assert.equal(rim.drops.length,4);
 assert.deepEqual(rim.drops.map(d=>d.x),outlets.map(o=>motion.outletMouth(o,190,.9).x));
 assert.equal(hud.epFrame.rimElapsed,0);
 tick(620);assert.equal(hud.epFrame.rimElapsed,STYLE.epRim.appearMs);
 hud.peakRise(1);
 hud.startOverflow(160);
 assert.ok(hud.rim.release.outward>0);
 assert.equal(rim.release,undefined,'delayed frames are immutable');
 tick(160+STYLE.epRim.fallMs);
 const kept=rim.drops.filter(d=>!d.falls);
 assert.deepEqual(hud.rim.drops.map(d=>d.x),kept.map(d=>d.target));
 assert.equal(hud.rim.marks,rim.marks);
 hud.setVitals(50,50,0,false,false,8);
 sources.epReserveFill.scaleX=0;
 const finish=hud.startOverflow(800,'last');
 const stillHeld=hud.rim.drops.filter(d=>!d.falls);
 hud.overflow.outlets=motion.createPlayerOverflow(()=>.5);
 finish();tick(800);
 assert.equal(hud.rim.drops.length,4+stillHeld.length);
 assert.ok(hud.rim.marks.length>rim.marks.length);
 assert.deepEqual(hud.rim.marks.slice(0,rim.marks.length),rim.marks);
 hud.destroy();
});

test('rim drops pan out, move away from center, ease inward and detach within the flash',()=>{
 const w=190;
 const outlets=[0,.45,.55,1].map(position=>({position,radius:4,drift:0,delay:0,cycle:1}));
 const rim=motion.stainRim(undefined,outlets,w,0,0,true,()=>.5);
 for(const d of rim.drops){
  const pose=(ms,pull=0,release)=>motion.rimDropPose(d,w,ms,pull,release);
  assert.equal(pose(0).pan,0);
  assert.equal(pose(STYLE.epRim.appearMs).pan,1);
  const far=pose(500,.8);
  assert.ok(Math.abs(far.x-95)>Math.abs(d.x-95));
  const release={duration:160,outward:.8,pan:1};
  const at=t=>pose(t*release.duration*d.moveFraction,0,release);
  assert.equal(at(0).x,far.x);
  assert.ok(at(.25).pull<.25&&at(.75).pull>.75);
  assert.ok(Math.abs(at(1).x-95)<Math.abs(d.x-95));
  assert.ok(Math.abs(at(1).x-d.x)<=w*.32);
  assert.ok((at(1).x-95)*(d.x-95)>0);
  assert.ok(pose(160,0,release).fall>0);
  assert.equal(pose(460,0,release).fall,1);
 }
 let state=rim;
 for(let n=1;n<=200;n++)state=motion.stainRim(state,outlets,w,n/220,n,true,()=>.5);
 assert.ok(state.marks.length<=w);
});

test('outer drops stagger their fall and short pulls recover at the new position across batches',()=>{
 const w=190,release={duration:500,outward:1,pan:1};
 const outlets=[0,.47,.68,1].map(position=>({position,radius:4,drift:0,delay:0,cycle:1}));
 const rim=motion.stainRim(undefined,outlets,w,0,0,true,()=>.1);
 const [left,near,far,right]=rim.drops;
 assert.equal(near.falls&&far.falls,true);
 const t=(near.moveFraction+far.moveFraction)*release.duration/2;
 const pose=(d,ms)=>motion.rimDropPose(d,w,ms,0,release);
 assert.ok(pose(near,t).fall>0&&pose(far,t).fall===0);
 for(const d of [left,right]){
  assert.equal(d.falls,false);
  assert.equal(pose(d,d.moveFraction*release.duration).pull,1);
  assert.deepEqual(pose(d,800),{x:d.target,pan:1,pull:0,fall:0});
 }
 const intermediate=motion.stainRim({...rim,release},outlets,w,.35,250,false);
 assert.ok(intermediate.marks.length>rim.marks.length);
 assert.equal(intermediate.drops,rim.drops);
 assert.equal(intermediate.start,rim.start);
 assert.equal(intermediate.release,release);
 const next=motion.stainRim(intermediate,outlets,w,0,800,true,()=>.1);
 assert.equal(next.drops.length,6);
 assert.deepEqual(next.drops.slice(0,2).map(d=>d.x),[left.target,right.target]);
 assert.deepEqual(next.drops.map(d=>motion.rimDropPose(d,w,0,0).pan),[1,1,0,0,0,0]);
 assert.deepEqual(next.drops.slice(0,2).map(d=>d.height),[left.height,right.height]);
});

test('about 30% of real outlets in each outer tenth leave beads behind',()=>{
 let seed=42;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
 const edges=[{count:0,kept:0},{count:0,kept:0}];
 for(let i=0;i<25000;i++){
  const outlets=motion.createPlayerOverflow(random);
  for(const d of motion.stainRim(undefined,outlets,190,0,0,true,random).drops){
   const edge=d.x<=19?edges[0]:d.x>=171?edges[1]:null;
   if(edge){edge.count++;if(!d.falls)edge.kept++;}
  }
 }
 for(const {count,kept} of edges){
  assert.ok(count>1000&&Math.abs(kept/count-.30)<.02,kept+'/'+count);
 }
});

test('drop sounds follow the delayed visible frame and never repeat the previous take',()=>{
 const {hud,tick}=fresh(()=>false,280);
 overflowSounds.length=0;
 tick(40);
 for(let i=0;i<5;i++){
   hud.startOverflow(160);
   for(const outlet of hud.overflow.outlets)outlet.delay=.05;
   tick(80);tick(120);
   assert.equal(overflowSounds.length,i);
   tick(80);tick(80);tick(80);
   assert.equal(overflowSounds.length,i+1);
   if(i)assert.notEqual(overflowSounds[i],overflowSounds[i-1]);
 }
 hud.destroy();
});

test('a one-flash overflow outlives the flash and EP reset without blocking; next climax replaces it',()=>{
 const {hud,sources,tick}=fresh();
 overflowSounds.length=0;hud.startOverflow(160);
 assert.deepEqual(overflowSounds,[],'no sound before the first outlet is drawn');
 const first=hud.overflow;assert.equal(first.duration,STYLE.playerDrain.minDuration);
 first.outlets=[.1,.27].map(delay=>({position:delay,radius:4,drift:0,delay,cycle:1}));
 tick(160);sources.epFill.displayWidth=95;tick(40);assert.equal(hud.overflow,first);
 assert.equal(overflowSounds.length,1);assert.ok(['overflowA','overflow','overflowD'].includes(overflowSounds[0]));
 hud.startOverflow(160);assert.notEqual(hud.overflow,first);assert.equal(hud.overflow.elapsed,0);
 assert.deepEqual(hud.rim.marks,[motion.outletMouth(first.outlets[0],190,0)]);
 assert.equal(hud.rim.drops.length,0);
 tick(STYLE.playerDrain.minDuration-1);assert.ok(hud.overflow);
 tick(1);assert.equal(hud.overflow,undefined);assert.equal(sources.epFill.displayWidth,95);hud.destroy();
});

test('important waits finish existing overflow but suspend new cycles until every wait ends',()=>{
 const {hud,tick}=fresh();hud.startOverflow(160,'continuous');const run=hud.overflow;
 tick(100);const resume=hud.pauseOverflowStarts(),resumeNested=hud.pauseOverflowStarts();
 tick(100);assert.equal(run.elapsed,200,'in-flight droplets continue');
 const outlets=run.outlets;tick(run.duration);assert.equal(run.elapsed,run.duration);assert.equal(run.outlets,outlets);
 const stained=hud.rim;
 assert.ok(stained.marks.length);
 resume();resume();tick(run.duration);assert.equal(run.outlets,outlets,'nested wait still blocks restart');
 assert.equal(hud.rim,stained);
 resumeNested();tick(40);assert.equal(run.elapsed,0);assert.notEqual(run.outlets,outlets);hud.destroy();
});

test('modal pauses stop new cycles, and ending continuous mode during a pause does not restart it',()=>{
 let blocked=true;const {hud,tick}=fresh(()=>blocked);const stop=hud.startOverflow(160,'continuous');
 tick(STYLE.playerDrain.minDuration);assert.equal(hud.overflow.elapsed,hud.overflow.duration);
 blocked=false;tick(40);assert.equal(hud.overflow.elapsed,0);
 blocked=true;tick(STYLE.playerDrain.minDuration);stop();tick(40);assert.equal(hud.overflow,undefined);
 blocked=false;tick(40);assert.equal(hud.overflow,undefined);hud.destroy();
});

test('healing grows in HP colors without a damage trail, including during an unfinished damage tween',()=>{
 const {hud,sources,tick}=fresh();sources.hpFill.displayWidth=76;hud.setVitals(20,50,0,false,false);
 fills.length=0;hud.setVitals(40,50,0,false,true);sources.hpFill.displayWidth=110;tick(40);
 assert.ok(!fills.includes('#e4bd7a'));assert.ok(!fills.includes('#ff656e'));
 hud.setVitals(10,50,0,false,true);sources.hpFill.displayWidth=90;tick(40);assert.ok(fills.includes('#e4bd7a'));
 fills.length=0;hud.setVitals(15,50,0,false,true);tick(40);
 assert.ok(!fills.includes('#e4bd7a'));assert.ok(!fills.includes('#ff656e'));hud.destroy();
});

test('new EP hits and defeat do not cut off the second ejection; no delay is added to the gauge',()=>{
 const {hud,sources,tick}=fresh();hud.startEnemyRelease();tick(500);
 hud.cancelEnemyRelease();sources.epFill.displayWidth=95;tick(200);
 assert.equal(calls.at(-1)[3],.5);assert.equal(calls.at(-1)[7],false);
 assert.ok(ejections.at(-1)[5].length>0,'second ejection is still active');
 assert.ok(calls.at(-1)[9]<0,'the frame still contracts with the second stream');
 sources.epBg.visible=false;const count=calls.length;tick(40);
 assert.equal(hud.ep.visible,true);assert.equal(calls.length,count,'only particles remain after defeat');
 tick(STYLE.enemyReleaseDuration);assert.equal(hud.releaseElapsed,undefined);assert.equal(hud.ep.visible,false);
 hud.destroy();
});

test('debug removal and scene shutdown release textures, detached tween targets and update listeners exactly once',()=>{
 for(const event of ['remove','shutdown']){
  const {hud,scene,sources,textures}=fresh();assert.equal(textures.size,2);
  if(event==='remove')sources.hpBg.destroy();else scene.events.emit('shutdown');
  hud.destroy();assert.equal(textures.size,0);assert.equal(scene.events.listenerCount('update'),0);
  assert.equal(scene.events.listenerCount('shutdown'),0);
  for(const key of ['hpFill','epFill','epReserveFill'])assert.equal(sources[key].active,false);
 }
});

 test('EP presentation delay shifts the complete curve and flash without changing model timing',()=>{
   const {hud,sources,tick}=fresh(()=>false,280);sources.epFill.displayWidth=0;tick(10);
   const observed=[];const text=[];
   hud.setEpText('0',()=>text.push(0));tick(280);
   for(let t=0;t<=320;t+=40){
     sources.epFill.displayWidth=190*Math.sin(t/320*Math.PI/2);
     if(t===320){sources.epFill.fillColor=0xffd1ea;hud.startEnemyRelease();hud.setEpText('MAX',()=>text.push(1));}
     tick(40);observed.push(calls.at(-1)[3]);
   }
   assert.equal(sources.epFill.displayWidth,190);assert.equal(observed[6],0);
   assert.ok(Math.abs(observed[8]-Math.sin(40/320*Math.PI/2))<1e-8);
   assert.deepEqual(text,[0]);
   tick(280);assert.deepEqual(text,[0,1]);assert.deepEqual(calls.at(-1)[4],['#ffc0e0','#ffd1ea','#fff1f9']);
   assert.ok(hud.epHistory.history.length<=10);hud.destroy();
 });

 test('long heart flights shift repeated EP rises uniformly without accumulating delay',()=>{
   const delay=new PresentationDelay(620),values=[],outputs=[];
   for(let time=0;time<=4000;time+=20){
     const value=Math.sin((time%400)/400*Math.PI/2);values.push(value);
     outputs.push(delay.sample(time,value));
   }
   for(let i=31;i<outputs.length;i++)assert.equal(outputs[i],values[i-31]);
   assert.ok(delay.history.length<=32);
 });

test('swallow follows each stream including the spray tail and the EP display delay',()=>{
 for(const delay of [0,200,620]){
   const {hud,tick,sources}=fresh(()=>false,delay);
   const start=overflowSounds.length;
   for(let i=0;i<8;i++)tick(40);
   hud.startEnemyRelease(true);
   for(let t=40;t<=1600+delay;t+=40){
     if(t===800){hud.cancelEnemyRelease();sources.epFill.displayWidth=0;}
     tick(40);
     const elapsed=t-delay;
     assert.deepEqual(overflowSounds.slice(start),[[0,'enemyRelease'],[462,'swallow'],[644,'enemyRelease'],[1204,'swallow']]
       .filter(([ms])=>elapsed>=ms).map(([,cue])=>cue));
   }
   hud.startEnemyRelease();
   for(let i=0;i<45;i++)tick(40);
   assert.deepEqual(overflowSounds.slice(start),['enemyRelease','swallow','enemyRelease','swallow','enemyRelease','enemyRelease']);
   hud.destroy();
 }
});

test('another release does not cancel the previous delayed reaction',()=>{
 const {hud,tick}=fresh(()=>false,620);
 const start=overflowSounds.length;
 hud.startEnemyRelease(true);
 for(let t=40;t<=2800;t+=40){
   tick(40);
   if(t===800)hud.startEnemyRelease(true);
   assert.equal(overflowSounds.slice(start).filter(s=>s==='swallow').length,[1082,1824,1882,2624].filter(ms=>ms<=t).length);
 }
 hud.destroy();
});

test('map EP starts at the saved fill, with no residue beyond it until the level actually rises',()=>{
 class Rect extends Shape{
   setInteractive(){this.input={enabled:true};return this;}
   setScale(v){this.scaleX=v;this.displayWidth=this.width*v;return this;}
   setAlpha(){return this;}
   setFillStyle(){return this;}
 }
 const text=()=>Object.assign(new Shape(),{setText(){return this;}});
 const {mapHud}=load('src/map/hud.ts',['mapHud'],{
   Phaser:{GameObjects:{Rectangle:Rect}}, RibbonHud, GAME_FONT:'test',
   HoverTooltip:class {bind(){} refreshVisible(){}},TipPanel:class extends Shape{hide(){}},localize:()=>'',relicGrid:()=>({}),R:{},I:{}
 });
 for(const ep of [0,4]){
   const {scene,hud,tick}=fresh();
   hud.destroy();
   Object.assign(scene.add,{text,rectangle:()=>new Rect(),container:()=>Object.assign(new Shape(),{removeAll:noop})});
   const player={hp:20,maxHp:20,ep,effectiveMaxEp:10,definition:{},statuses:new Map(),relicIds:[]};
   const map=mapHud(scene,{player,run:{playerEpReserveValue:ep/2}});
   assert.ok(map.bars.hpBg.input.enabled&&map.bars.epBg.input.enabled);
   tick(16);
   assert.equal(map.ribbon.snapshotResidue().wet,ep/10);
   assert.equal(map.ribbon.epFrame.floor,ep/20);
   map.setEp(8,10);tick(16);map.refresh();tick(16);
   assert.equal(map.ribbon.snapshotResidue().wet,.8);
   map.ribbon.destroy();
 }
});
