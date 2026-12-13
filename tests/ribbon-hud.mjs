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
const motion=load('src/ui/ribbonMotion.ts',['enemyRelease','createPlayerOverflow','clamp','mix','idleCompression','ejectionBend','flashBend','riseBend'],{RIBBON_HUD:STYLE});
const {peakRiseTail}=load('src/models/peakTiming.ts',['peakRiseTail']);
const {ribbonPath,frameBend}=load('src/ui/ribbonDrawing.ts',['ribbonPath','frameBend'],{RIBBON_HUD:STYLE,...motion});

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
const drawing={ribbon:(...args)=>calls.push(args),ribbonPath:noop,reserve:noop,reserveMarker:noop,shield:noop,gradient:()=>'',playerDrain:noop,enemyEjection:(...args)=>ejections.push(args)};
const {PresentationDelay}=load('src/models/presentationDelay.ts',['PresentationDelay']);
const {ignorePortraitHoverOcclusion,portraitIsExposed}=load('src/ui/portraitHover.ts',['ignorePortraitHoverOcclusion','portraitIsExposed']);
const hudMath=Object.create(Math);
const {RibbonHud}=load('src/ui/ribbonHud.ts',['RibbonHud'],{Math:hudMath,STYLE,PresentationDelay,ignorePortraitHoverOcclusion,GAME_FONT:'sans-serif',paintCanvasText:noop,...motion,...drawing});
function fresh(blocked=()=>false,delay=0,baseRhythm){
 const events=new EventEmitter(),textures=new Map(),tweens=[];
 const scene={events,add:{image:()=>new Shape()},textures:{createCanvas(key,width,height){const t={key,width,height,context,refreshCount:0,refresh(){this.refreshCount++;}};textures.set(key,t);return t;},remove:key=>textures.delete(key)},tweens:{killTweensOf:noop,add:t=>tweens.push(t)}};
 const sources={hpBg:new Shape(),hpFill:new Shape(),epBg:new Shape(28,79),epFill:new Shape(),epReserveFill:new Shape()};
 const hud=new RibbonHud(scene,sources,!!baseRhythm,blocked,delay,baseRhythm);
 return {hud,scene,sources,textures,tweens,tick:delta=>events.emit('update',0,delta)};
}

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
 const {hud,tick}=fresh();const stopFirst=hud.startOverflow(400,true);
 const stopSecond=hud.startOverflow(600,true);stopFirst();assert.ok(hud.overflow);
 tick(STYLE.playerDrain.minDuration+50);assert.equal(hud.overflow.elapsed,0);stopSecond();assert.ok(hud.overflow);
 tick(STYLE.playerDrain.minDuration);assert.equal(hud.overflow,undefined);
 hud.impactBlock(5,0,false);assert.equal(hud.blockHit.broken,false);
 tick(STYLE.blockDuration+STYLE.blockBreakDuration);assert.equal(hud.block,0);assert.equal(hud.blockHit,undefined);
 hud.impactBlock(5,0,true);assert.equal(hud.blockHit.broken,true);hud.destroy();
});

test('a one-flash overflow outlives the flash and EP reset without blocking; next climax replaces it',()=>{
 const {hud,sources,tick}=fresh();hud.startOverflow(160);
 const first=hud.overflow;assert.equal(first.duration,STYLE.playerDrain.minDuration);
 tick(160);sources.epFill.displayWidth=95;tick(40);assert.equal(hud.overflow,first);
 hud.startOverflow(160);assert.notEqual(hud.overflow,first);assert.equal(hud.overflow.elapsed,0);
 tick(STYLE.playerDrain.minDuration-1);assert.ok(hud.overflow);
 tick(1);assert.equal(hud.overflow,undefined);assert.equal(sources.epFill.displayWidth,95);hud.destroy();
});

test('important waits finish existing overflow but suspend new cycles until every wait ends',()=>{
 const {hud,tick}=fresh();hud.startOverflow(160,true);const run=hud.overflow;
 tick(100);const resume=hud.pauseOverflowStarts(),resumeNested=hud.pauseOverflowStarts();
 tick(100);assert.equal(run.elapsed,200,'in-flight droplets continue');
 const outlets=run.outlets;tick(run.duration);assert.equal(run.elapsed,run.duration);assert.equal(run.outlets,outlets);
 resume();resume();tick(run.duration);assert.equal(run.outlets,outlets,'nested wait still blocks restart');
 resumeNested();tick(40);assert.equal(run.elapsed,0);assert.notEqual(run.outlets,outlets);hud.destroy();
});

test('modal pauses stop new cycles, and ending continuous mode during a pause does not restart it',()=>{
 let blocked=true;const {hud,tick}=fresh(()=>blocked);const stop=hud.startOverflow(160,true);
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
