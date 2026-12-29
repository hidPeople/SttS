import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {here, dataset, dedicated,stateNames, read,layoutConstants} from './data.mjs';
import fs from 'node:fs';
import {accepts,ellipseDistance,enclosingEllipse,layout,measure,positionAt,hoverBounds,moveCount,forecastPoses,speakerPlan,placementAreas,protectedFrames,bodyZones,writingPlacement} from './placement.mjs';
import {reactionStyles,cryNames} from '../data-editor/public/reaction-labels.js';

const {outputFiles:[compiled]}=await build({
  plugins:[layoutConstants],
  absWorkingDir:fileURLToPath(here),stdin:{resolveDir:fileURLToPath(here),contents:"export * from './tools/reaction-lab/rules.mjs';export * from './tools/reaction-lab/study.mjs';export * from './tools/reaction-lab/simulation.mjs';export * from './src/models/quoteReaction.ts';export * from './tools/reaction-lab/timing.mjs';export * from './tools/reaction-lab/poses.mjs';export * from './src/data/characterPortraits.ts'"},define:{'import.meta.url':JSON.stringify(import.meta.url),__PLAYER_STATES__:JSON.stringify(stateNames())},bundle:true,format:'esm',write:false
});
const {portraitBox,portraitChanges,CHARACTER_PORTRAITS,sample,timeline,cueList,variants,quoteRules,resolveQuoteReaction,withPlanD,contourReport,ruleMatches,lotteryIndices,selectOutcome,restrictionValue,contradictoryFields,registeredFeatures,ruleExamples,ruleTotals,candidates,drawPool,player,gamePatch,importPatch,preset,valid,features,fields,classify,assignLevel,loadPlans,matches,placementLevel,sequence,breakdown,paletteOrder,ruleName,upgradeNames}=await import('data:text/javascript;base64,'+Buffer.from(compiled.contents).toString('base64'));
const rows=dataset();
const {outputFiles:[studyBundle]}=await build({
  plugins:[layoutConstants],absWorkingDir:fileURLToPath(here),
  stdin:{resolveDir:fileURLToPath(here),contents:"export * from './tools/reaction-lab/hand.mjs'; export * from './tools/reaction-lab/timing.mjs'; export * from './tools/reaction-lab/placement-settings.mjs'"},
  define:{'import.meta.url':JSON.stringify(import.meta.url)},bundle:true,format:'esm',write:false
});
const {handLayout,handChanges,handGuard,hoverCutoff,hoverTop,cardRun,playbackEp,defeatPlayback,placementPatch,savePlacements,restorePlacements}=await import('data:text/javascript;base64,'+Buffer.from(studyBundle.contents).toString('base64'));
test('HP zero reserves the regular hover slot for the fatal line and just one later silent thought',()=>{
  const defeatSilence=dedicated().find(r=>r.scope==='SILENT_REACTION');
  for(const count of [1,3,19])for(const fast of [false,true]){
    const options={seed:32,rank:5,states:[],mode:'peak',source:'敵行動',count,defeatSilence};
    const track=timeline(sample(rows,options),null,300,fast);
    defeatPlayback(track,{thoughtLeadMs:190,touchMs:3000});
    const fatal=track.events.find(e=>e.priority==='fatal');
    assert.equal(track.zeroAt,fatal.start+fatal.duration);
    assert.equal(track.fixed.length,count===1?1:2);
    assert.ok(track.fixed[0].line.bubble);
    if(count>1){
      const [first,second]=track.fixed;
      assert.ok(second.start-first.start>=640);
      assert.equal(second.line.bubble,'dizzy');
      assert.equal(second.line.speech,false);
      assert.equal(second.line.text,'…………。');
    }
    for(const s of variants)assert.ok(cueList(track.events,s).every(c=>!c.step.priority&&!c.link?.priority));
    assert.ok(portraitChanges(Object.keys(CHARACTER_PORTRAITS),track.events,options).length);
  }
});
test('tail aim is fixed at first appearance, and a crossing permanently ends it',()=>{
  const pose=(at,x,y)=>({at,target:{mouth:{x,y}}});
  const poses=[pose(0,150,180),pose(200,160,260)];
  const point=(at,x)=>({at,point:{x,y:300}});
  const path=[point(0,80)];
  const plan=()=>speakerPlan(path,poses,200,50,35);
  assert.deepEqual(plan(),{aim:{right:true,x:140,y:-240},hideAt:Infinity});
  path.push(point(300,100));
  assert.equal(plan().hideAt,Infinity);
  path.push(point(600,220),point(1200,80));
  assert.equal(plan().hideAt,700);
  assert.equal(speakerPlan(path,poses,0,50,35).hideAt,600);
  assert.equal(speakerPlan([point(0,220),point(600,100)],poses,200,50,0).hideAt,700);
  assert.equal(speakerPlan([point(0,80)],[...poses,pose(700,20,200)],200,50,35).hideAt,Infinity);
  assert.equal(speakerPlan([],poses,200,50,35),undefined);
  const late=speakerPlan([{at:0,point:null},point(500,260)],poses,200,100,0);
  assert.deepEqual(late.aim,{right:false,x:-100,y:-40});
});
test('playback retains both automatic plans and exports only the edited placement',()=>{
  const {settings,active}=restorePlacements(null);
  assert.equal(active,3);
  settings[0].scale=122;
  for(const s of settings.slice(3))assert.ok(s.behindSameRight&&s.behindUsesSpill&&s.behindIgnoreLog);
  Object.assign(settings[3],{movement:'follow',transparent:44,hoverPolicy:'hide',life:'count',keep:5,behindSameRight:false,behindIgnoreLog:false,horizontalBody:'split'});
  Object.assign(settings[4],{movement:'forecast',stillMs:350,after:true,delay:-40,split:true,spillLeft:17,scale:30,moveMs:0,bodyGuard:0,batchBodyGuard:96,behindUsesSpill:false});
  for(const index of [3,4]){
    const restored=restorePlacements(savePlacements(settings,index));
    assert.equal(restored.active,index);
    assert.deepEqual(restored.settings.slice(3),settings.slice(3));
    assert.deepEqual(restored.settings[0],variants[0]);
    const {name,type,...placement}=settings[index];
    restored.settings[index].trial='heart';
    const patch=JSON.parse(JSON.stringify(placementPatch(restored.settings,index)));
    assert.deepEqual(patch,{format:'stts-reaction-placement',version:1,placement});
  }
  assert.throws(()=>placementPatch(settings,0));
  settings[4]={...variants[4]};
  assert.deepEqual(restorePlacements(savePlacements(settings,4)).settings.slice(3),settings.slice(3));
});
test('old plans inherit the body scale once, then each direction and plan saves independently',()=>{
  const {settings}=restorePlacements(JSON.stringify({plans:[{body:82},{body:0,horizontalBody:'split'}]}));
  assert.equal(writingPlacement(settings[3],false).body,82);
  assert.equal(writingPlacement(settings[4],false).body,0);
  settings[3].horizontalBodyScale=0;
  settings[4].body=125;
  settings[4].horizontalBodyScale=160;
  const restored=restorePlacements(savePlacements(settings,4));
  for(const [index,vertical,horizontal] of [[3,82,0],[4,125,160]]){
    const {placement}=placementPatch(restored.settings,index);
    assert.equal(writingPlacement(placement,false).body,horizontal);
    assert.equal(writingPlacement(placement,true).body,vertical);
    assert.equal(placement.horizontalBodyScale,horizontal);
  }
});
test('partial or malformed local settings fall back to defaults without losing valid fields',()=>{
  assert.deepEqual(restorePlacements('{').settings,variants);
  const {settings,active}=restorePlacements(JSON.stringify({selected:9,plans:[{name:'x',movement:'?',scale:null,join:false,unknown:1}]}));
  assert.equal(active,3);
  assert.deepEqual(settings[3],{...variants[3],join:false});
  assert.deepEqual(settings[4],variants[4]);
});
test('first peak closes only the hover bubble, not the card, regardless of flash length',()=>{
  for(const fast of [true,false]){
    const options={rank:5,states:['Aroused'],count:19,mode:'peak',source:'カード',seed:32,keepHover:true};
    const base=timeline(sample(rows,options),null,620,fast);
    const run=cardRun(base,rows,options,[[0],[1],[2],[3]]);
    assert.equal(hoverCutoff(run,'hide'),run.peakAt);
    assert.equal(hoverCutoff(run,'new'),Infinity);
    assert.equal(hoverCutoff({events:run.events.slice(0,1)},'hide'),Infinity);
    assert.equal(run.hovers[1].end,Infinity);
    assert.deepEqual(handChanges(run.hovers).map(h=>h.count),[5,4]);
    assert.equal(handLayout(run.hovers,run.total,2).at(-1).i,1);
  }
});
test('maximum hover envelope follows the remaining hand, leaving the left open except energy',()=>{
  const hands=handChanges([{end:100},{end:200},{end:300}]);
  assert.deepEqual(hands.map(h=>h.at),[0,100,200,300]);
  assert.deepEqual(hands.map(h=>h.count),[5,4,3,2]);
  assert.deepEqual(hands.map(h=>Math.round(h.masks[1].left)),[232,298,364,430]);
  assert.equal(handGuard(10).masks[1].left,260-20-80*1.36);
  for(const h of hands)assert.equal(h.masks[1].top,hoverTop(2));
  const sampleAt=(x,y)=>{
    const s={...variants[3],body:0,face:0,log:100,left:x-15,right:x+15,top:y-15,bottom:y+15};
    return layout([{start:0,end:1000,step:{seed:3}}],s,[{at:0,guard:{}}],
      [{w:15,h:15,centers:[[0,0]]}],[],hands)[0];
  };
  assert.equal(sampleAt(90,600)[0].point,null);
  assert.deepEqual(sampleAt(90,490)[0].point,{x:90,y:490});
  const path=sampleAt(260,510);
  assert.equal(positionAt(path,99,0),null);
  assert.deepEqual(positionAt(path,100,0),{x:260,y:510});
  assert.equal(positionAt(path,20,0),null);
});
test('placement uses unoccupied space inside the base first, then spill, then overlap',()=>{
  const s={...variants[3],left:0,right:60,top:200,bottom:260,face:0,body:0};
  const poses=[{at:0,guard:{}}],size={w:30,h:30,centers:[[0,0]]};
  const cues=[0,10,20].map(start=>({start,end:1000,step:{seed:988}}));
  const run=options=>layout(cues,{...s,...options},poses,cues.map(()=>size)).map(path=>path[0].point);
  const [inside,spill,overlap]=run({spillRight:60});
  assert.deepEqual(inside,{x:30,y:230});
  assert.deepEqual(spill,{x:90,y:230});
  assert.ok(overlap&&overlap.x>=30&&overlap.x<=90);
  assert.deepEqual(run({spillRight:60,ignorePrevious:true}),[inside,inside,inside]);
  assert.deepEqual(run({spillRight:59})[1],{x:89,y:230});
  // A wider base leaves room for the third frame regardless of the two earlier draws.
  assert.deepEqual(run({right:320}),run({right:320,spillRight:60,spillTop:20}));
});
test('back layer samples the entire expanded area from the first placement, even with room inside',()=>{
  const size={w:30,h:30,centers:[[0,0]]};
  const s={...variants[3],body:0,face:0,left:60,right:120,top:200,bottom:260,spillLeft:60,spillRight:60};
  const run=(seed,behind,options={})=>layout([{start:0,end:1000,behind,step:{seed,f:{flash:0}}}],
    {...s,...options},[{at:0,guard:{}}],[size])[0][0].point.x;
  assert.equal(s.behindUsesSpill,true);
  assert.deepEqual(placementAreas(s,true),[{left:0,right:180,top:200,bottom:260}]);
  const all=new Set();
  for(let seed=1;seed<=128;seed++){
    const x=run(seed,true);
    assert.equal(x,run(seed,true,{left:0,right:180,spillLeft:0,spillRight:0}));
    assert.equal(run(seed,false),90);
    assert.equal(run(seed,true,{behindUsesSpill:false}),90);
    all.add(x);
  }
  assert.ok(all.has(90)&&Math.min(...all)<90&&Math.max(...all)>90);
});
test('only back-layer frames may ignore the log limit, including on previously saved plans',()=>{
  const {settings}=restorePlacements(JSON.stringify({plans:[{log:0},{log:30}]}));
  const size={w:30,h:30,centers:[[0,0]]};
  for(const s of settings.slice(3)){
    const run=(behind,options={})=>layout([{start:0,end:1000,behind,step:{seed:1,f:{flash:0}}}],
      {...s,left:310,right:370,top:200,bottom:260,body:0,face:0,...options},[{at:0,guard:{}}],[size])[0][0].point;
    assert.deepEqual(run(true),{x:340,y:230});
    assert.equal(run(false),null);
    assert.equal(run(true,{behindIgnoreLog:false}),null);
    assert.equal(run(true,{behindSameRight:false}),null);
  }
});
test('back layer log edge cap is independent of the spill order and shared log area limit',()=>{
  const size={w:50,h:30,centers:[[0,0]]};
  for(const behindUsesSpill of [false,true]){
    const shared={...variants[3],behindUsesSpill,spillRight:15,log:49,behindIgnoreLog:false};
    const s={...shared,behindSameRight:false};
    assert.equal(placementAreas(s,true).at(-1).right,315);
    assert.equal(placementAreas(shared,true).at(-1).right,s.right+15);
    assert.ok(!accepts({x:300,y:600},size,[],s,true));
    assert.ok(accepts({x:300,y:600},size,[],shared,true));
    for(const behind of [false,true]){
      assert.ok(accepts({x:299,y:300},size,[],shared,behind));
      assert.ok(!accepts({x:300,y:300},size,[],shared,behind));
      // 60% of the width but only half of the height overlaps the log.
      assert.ok(accepts({x:310,y:498},size,[],{...shared,log:30},behind));
      assert.ok(!accepts({x:310,y:498},size,[],{...shared,log:29},behind));
    }
  }
});
test('body protection rounds the corners without shrinking the horizontal or vertical span',()=>{
  const s={...variants[3],bodyGuard:100,face:0},size={w:50,h:75,centers:[[0,0]]};
  const frame=protectedFrames(size,s,{})[0];
  assert.deepEqual(frame,{x:0,y:0,w:50,h:75,r:35});
  const fits=(x,y)=>accepts({x:100,y:300},size,[{ellipse:{x:100+x,y:300+y,rx:1,ry:1,cos:1,sin:0}}],s);
  assert.ok(fits(41,66));
  assert.ok(!fits(39,64)&&!fits(50,0)&&!fits(0,75));
});
test('second card stays hovered from before the first peak through batch and extended playback',()=>{
  for(const mode of ['peak','stored'])for(const fast of [true,false])for(const count of [1,3,5,11,19]){
    const options={rank:5,states:['Aroused'],count,mode,source:'カード',seed:32,keepHover:true};
    const base=timeline(sample(rows,options),null,620,fast);
    const run=cardRun(base,rows,options,[[0],[1],[2],[3]]);
    const [used,held]=run.hovers;
    assert.equal(used.line,3);
    assert.equal(held.line,2);
    assert.equal(used.end,run.hitAt);
    assert.equal(held.end,Infinity);
    assert.ok(held.start+600<run.peakAt);
    assert.equal(run.events.filter(e=>e.use).length,1);
    assert.equal(run.events[1].start,run.peakAt);
    assert.equal(run.events.length,count+1);
    assert.equal(playbackEp(run,0,undefined,0,0,false),.8);
    assert.equal(Math.floor(run.gain/(10-run.reserve)),count);
    for(const t of [run.peakAt, ...run.events.slice(1).map(e=>e.start),run.total+8000,run.peakAt]){
      const cards=handLayout(run.hovers,t,2);
      assert.equal(cards.length,4);
      assert.equal(cards.at(-1).i,1);
      assert.equal(cards.at(-1).y-cards.at(-1).scale*116,hoverTop(2));
      const e=run.events.findLast(e=>e.start<=t);
      const value=playbackEp(run,t,e,e.peakNo,1,false);
      assert.ok(value>=.8&&value<=1);
    }
    assert.equal(playbackEp(run,run.total,run.events.at(-1),count,1,false),.9);
  }
});
test('card lead-in retains peak timing, hover intervals and the real three card heights',()=>{
  const options={rank:5,states:[],count:19,mode:'peak',source:'カード',seed:32};
  const base=timeline(sample(rows,options),null,620);
  const run=cardRun(base,rows,options,[[0],[1],[2]]);
  assert.deepEqual(run.hovers.map(h=>h.line),[0,1,2]);
  assert.deepEqual(run.events.slice(2).map(e=>e.start-run.hitAt),base.events.map(e=>e.start));
  assert.equal(run.events[3].start,run.peakAt);
  assert.equal(run.events.filter(e=>e.f.flash===0).length,10);
  for(const level of [0,1,2]){
    const cards=handLayout(run.hovers,run.events[0].start+1050,level);
    const top=cards.at(-1);
    assert.equal(top.i,1);
    assert.equal(top.y-top.scale*116,hoverTop(level));
    assert.ok(Math.abs(hoverTop(level)-[435.16,414.32,393.48][level])<.001);
  }
  const poses=portraitChanges(Object.keys(CHARACTER_PORTRAITS),run.events,options);
  assert.equal(poses[0].at,0);
  assert.equal(poses.find(p=>p.id.includes('Aftershocks')).at,run.peakAt);
  const cues=cueList(run.events,{...variants[3],delay:400,join:false});
  for(let i=0;i<3;i++)assert.equal(cues[i].start,run.hovers[i].end);
  assert.equal(cues[3].start,run.peakAt+400);
  assert.ok(cues[0].end>run.hovers[1].start);
});
test('spill is per side and lifted face center is independent of the two body ellipses',()=>{
  const s=variants[3],size={w:30,h:35,centers:[[0,0]]};
  assert.ok(!accepts({x:10,y:202},size,[],s));
  assert.ok(accepts({x:10,y:202},size,[],{...s,spillLeft:20}));
  assert.ok(!accepts({x:10,y:164},size,[],{...s,spillLeft:20}));
  assert.ok(accepts({x:10,y:164},size,[],{...s,spillLeft:20,spillTop:5}));
  assert.ok(!accepts({x:-2,y:202},size,[],{...s,spillLeft:90}));
  const guard={face:{x:130,y:310},ellipse:enclosingEllipse([{x:50,y:210},{x:100,y:200},{x:120,y:315}])};
  const point={x:130,y:205};
  assert.ok(accepts(point,size,[guard],{...s,body:0}));
  assert.ok(!accepts(point,size,[guard],{...s,body:0,faceUp:70}));
});
test('coincident and sparse part coordinates have a round or rotated guard with a visible minimum radius',()=>{
  const a={x:100,y:300},b={x:124,y:332};
  const circle=enclosingEllipse([a,a,a]);
  assert.deepEqual(circle,enclosingEllipse([a]));
  assert.deepEqual([circle.x,circle.y,circle.rx,circle.ry],[100,300,12,12]);
  const e=enclosingEllipse([a,b,a]);
  assert.deepEqual(e,enclosingEllipse([a,b]));
  assert.deepEqual([e.x,e.y,e.rx,e.ry],[112,316,32,12]);
  assert.ok(Math.abs(ellipseDistance({x:112-9.6,y:316+7.2},e)-1)<1e-8);
  for(const points of [[a,b,{x:112,y:316}],[a,b,{x:112,y:316.1}]]){
    const thin=enclosingEllipse(points);
    assert.ok(thin.ry>=12&&thin.rx>=thin.ry);
    for(const point of points)assert.ok(ellipseDistance(point,thin)<=1.00001);
  }
});
test('missing parts do not add phantom points, and both writing directions scale the margin',()=>{
  const p={displayHeight:200,epPoints:{M:{x:.5,y:.2},B1:{x:.5,y:.5},V:{x:.5,y:.7}}};
  const img={naturalWidth:200,naturalHeight:200};
  const {guard}=portraitBox(p,img);
  assert.deepEqual([guard.vac.rx,guard.vac.ry],[12,12]);
  assert.equal(guard.split[0].ry,12);
  assert.equal(guard.split[1].ry,12);
  assert.ok(guard.ellipse.ry>=12);
  const size={w:1,h:1,centers:[[0,0]]};
  for(const vertical of [true,false])for(const behind of [true,false]){
    // Probe the short radius at the relevant ellipse's center.
    const e=vertical?guard.ellipse:guard.vac;
    const pt={x:e.x+9,y:e.y};
    const ok=scale=>accepts(pt,size,[guard],writingPlacement({...variants[3],face:0,
      bodyGuard:0,batchBodyGuard:0,body:scale,horizontalBodyScale:scale},vertical),behind);
    assert.ok(!ok(100));
    assert.ok(ok(50)&&ok(0));
  }
  p.epPoints.A={x:.7,y:.7};
  const {vac}=portraitBox(p,img).guard;
  assert.deepEqual([vac.rx,vac.ry],[32,12]);
  assert.equal(vac.y,guard.vac.y);
  const fallback=portraitBox({displayHeight:200},img).guard;
  assert.equal(fallback.vac.rx,12);
});
test('horizontal protection intersects the two ellipses before testing the caption, and also guards VAC',()=>{
  const zone=(x,y,r)=>({x,y,rx:r,ry:r,cos:1,sin:0,angle:0});
  const guard={ellipse:zone(145,300,100),split:[zone(105,280,50),zone(185,280,50)],vac:zone(145,380,15)};
  const base={...variants[3],face:0,bodyGuard:100,batchBodyGuard:100};
  const horizontal=writingPlacement(base,false);
  const split=writingPlacement({...base,horizontalBody:'split'},false);
  assert.deepEqual(bodyZones(guard,writingPlacement(base,true)),[guard.ellipse]);
  assert.deepEqual(bodyZones(guard,writingPlacement({...base,split:true},true)),guard.split);
  assert.deepEqual(bodyZones(guard,split),guard.split);
  assert.equal(base.horizontalBody,'overlapVac');
  for(const behind of [false,true]){
    const ok=(x,y,s=horizontal,w=1,h=1)=>accepts({x,y},{w,h,centers:[[0,0]]},[guard],s,behind);
    assert.ok(ok(105,280)&&ok(185,280));
    assert.ok(!ok(145,280)&&!ok(145,380));
    assert.ok(!ok(105,280,split)&&ok(145,380,split));
    // Each circle touches this wide box separately, outside the lens.
    assert.ok(ok(145,242,horizontal,45,5));
    assert.ok(!ok(145,242,split,45,5));
    assert.ok(!ok(145,248,horizontal,45,5));
    assert.ok(ok(145,280,{...horizontal,body:70}));
    assert.ok(!ok(145,280,horizontal));
    assert.ok(ok(145,380,{...horizontal,body:0}));
    const linked={w:55,h:8,lobe:{w:5,h:8},lobes:[[-50,0],[50,0]]};
    assert.ok(!accepts({x:195,y:280},linked,[guard],horizontal,behind));
  }
});
test('prologue automatic portrait path and common guards use real asset coordinates',()=>{
  const options={rank:5,states:[],count:19,mode:'peak',source:'敵行動',seed:32};
  const {events}=timeline(sample(rows,options),null,620);
  assert.equal(events.filter(e=>e.f.flash===0).length,10);
  const poses=portraitChanges(Object.keys(CHARACTER_PORTRAITS),events,options);
  assert.deepEqual(poses.map(p=>p.id),['idle','Aftershocks','Aftershocksgte3','Aftershocksgte6'].map(tag=>'Succubus_prologue_'+tag+'_1'));
  for(const p of poses){
    const bytes=fs.readFileSync(new URL('assets/image/character/'+p.id+'.png',here));
    const img={naturalWidth:bytes.readUInt32BE(16),naturalHeight:bytes.readUInt32BE(20)};
    p.guard=portraitBox(CHARACTER_PORTRAITS[p.id],img).guard;
    assert.equal(p.guard.parts.length,6);
    for(const pt of p.guard.parts.slice(3))assert.ok(ellipseDistance(pt,p.guard.vac)<=1.00001);
    const horizontal=writingPlacement({...variants[3],face:0,bodyGuard:0},false);
    for(const pt of p.guard.parts.slice(1)){
      assert.ok(!accepts(pt,{w:1,h:1,centers:[[0,0]]},[p.guard],horizontal));
    }
    for(const pt of p.guard.parts)assert.ok(ellipseDistance(pt,p.guard.ellipse)<=1.00001);
    for(const [i,e] of p.guard.split.entries()){
      for(const pt of i?p.guard.parts.slice(1):p.guard.parts.slice(0,3)){
        assert.ok(ellipseDistance(pt,e)<=1.00001);
        assert.ok(!accepts(pt,{w:1,h:1,centers:[[0,0]]},[p.guard],{...variants[3],face:0,split:true,bottom:720}));
      }
    }
  }
  for(const s of variants.slice(3)){
    const cues=cueList(events,s);
    const sizes=cues.map(c=>measure({scale:1,w:68,h:112,joinX:c.link?-112:0,joinY:c.link?40:0},s));
    const paths=layout(cues,s,poses,sizes);
    assert.deepEqual(layout(cues,s,poses,sizes),paths);
    for(const [i,cue] of cues.entries()){
      const point=positionAt(paths[i],cue.start,0);
      assert.ok(point,'missing placement '+i);
      const guards=s.movement==='common'?poses:[poses.findLast(p=>p.at<=cue.start)];
      assert.ok(accepts(point,sizes[i],guards.map(p=>p.guard),s,cue.behind));
      assert.equal(cue.behind,cue.step.f.flash===0);
    }
  }
});
test('forecast ends with the relevant action even with early, delayed or linked quotes',()=>{
  const events=[0,1000,2300,3500,4700].map((start,i)=>({
    start,peakNo:Math.max(0,i-1),duration:i<2?0:600,card:{bubble:'heart'},f:{flash:null},
  }));
  const s={...variants[4],movement:'forecast',delay:-200,join:false};
  const cues=cueList(events,s);
  assert.deepEqual(cues.map(c=>c.lookUntil),[650,2300,2900,4100,5300]);
  const poses=[0,650,1000,1650,2300,2900,3500,4100].map(at=>({at}));
  const at=i=>forecastPoses(poses,cues[i].start,cues[i]).map(p=>p.at);
  assert.deepEqual(at(0),[0,650]);
  assert.deepEqual(at(1),[1000,1650,2300]);
  assert.deepEqual(at(2),[1650,2300,2900]);
  const late=cueList(events,{...s,after:true,delay:100})[2];
  assert.deepEqual(forecastPoses(poses,late.start,late).map(p=>p.at),[2900]);
  const linked=cueList(events,{...s,join:true});
  assert.equal(linked[1].lookUntil,4100);
  assert.deepEqual(forecastPoses(poses,linked[1].start,linked[1]).map(p=>p.at),[1650,2300,2900,3500,4100]);
});
test('forecast avoids a future pose, then follows later collisions except below 500 ms',()=>{
  const settings={...variants[4],movement:'forecast',face:40,body:0};
  const poses=[{at:0,guard:{face:{x:0,y:0}}}];
  const sizes=[{w:24,h:25,centers:[[0,0]]}];
  const run=(lookUntil,end,s=settings)=>layout([{step:{seed:73},start:0,lookUntil,end}],s,poses,sizes);
  const initial=run(800,2000)[0][0].point;
  poses.push({at:800,guard:{face:initial}});
  const planned=run(800,2000);
  assert.notDeepEqual(planned[0][0].point,initial);
  assert.equal(moveCount(planned),0);
  assert.equal(moveCount(run(800,2000,{...settings,movement:'follow'})),1);
  assert.equal(moveCount(run(799,1300)),1);
  assert.equal(moveCount(run(799,1299)),0);
  assert.equal(moveCount(run(799,Infinity)),1);
  assert.equal(moveCount(run(799,1299,{...settings,stillMs:0})),1);
  assert.deepEqual(positionAt(run(799,1299)[0],1350,180),initial);
});
test('automatic groups expire by time, count or never, without linking across depth changes',()=>{
  const steps=[0,1,2,3,4].map((i)=>({card:{bubble:'milk'},start:i*500,f:{flash:i>=3?0:1}}));
  const s=variants[3];
  assert.equal(s.scale,50);
  const linked=cueList(steps,{...s,life:'count',keep:2});
  assert.equal(linked.length,3);
  assert.equal(linked[0].end,1500);
  assert.equal(linked[1].link,undefined);
  assert.equal(linked[2].link,steps[4]);
  const separate=cueList(steps,{...s,life:'keep',join:false,behind:false});
  assert.equal(separate.length,5);
  assert.ok(separate.every(c=>!c.behind&&!Number.isFinite(c.end)));
  assert.equal(cueList(steps,{...s,hold:300}).length,5);
  assert.equal(cueList(steps,s)[0].end,500+s.hold);
});
test('body protection scales the frame independently of spill, pose mode and the batch layer',()=>{
  const guard={face:{x:0,y:0},ellipse:{x:100,y:300,rx:60,ry:110,cos:1,sin:0}};
  const size={w:50,h:75,centers:[[0,0]]};
  for(const s of variants.slice(3)){
    assert.equal(s.bodyGuard,90);
    assert.equal(s.batchBodyGuard,75);
    const valid=(x,extra={},behind=false)=>accepts({x,y:300},size,[guard],{...s,...extra},behind);
    assert.ok(!valid(161,{spillRight:70}));
    assert.ok(valid(161,{bodyGuard:0}));
    assert.ok(!valid(205));
    assert.ok(valid(206));
    assert.ok(!valid(209,{bodyGuard:100}));
    assert.ok(!valid(197,{},true));
    assert.ok(valid(198,{},true));
    const run=(flash,behind)=>layout([{start:0,end:900,step:{seed:1,f:{flash}},behind}],
      {...s,left:150,right:250,top:225,bottom:375},[{at:0,guard}],[size])[0][0].point;
    assert.equal(run(1,false),null);
    for(const behind of [true,false])assert.deepEqual(run(0,behind),{x:200,y:300});
  }
});
test('rotated body zones exclude both linked frames, including their edges',()=>{
  const guard={ellipse:{x:100,y:260,rx:75,ry:12,cos:Math.SQRT1_2,sin:Math.SQRT1_2}};
  const s={...variants[3],face:0,scale:50};
  const size=measure({w:55,h:75,scale:1,joinX:-100,joinY:40},s);
  const point={x:195,y:291};
  assert.ok(accepts(point,size,[guard],{...s,bodyGuard:0}));
  assert.ok(!accepts(point,size,[guard],s));
  assert.ok(accepts({...point,x:220},size,[guard],s));
});
test('at 0% batch groups skip the face circle but protect body zones and each linked center',()=>{
  const zone=(x,y)=>({x,y,rx:20,ry:35,cos:1,sin:0});
  const guard={face:{x:145,y:200},ellipse:zone(145,300),split:[zone(145,250),zone(145,350)]};
  const size={w:40,h:45,centers:[[0,0]]};
  const ok=(x,y,options={},frame=size)=>accepts({x,y},frame,[guard],{...variants[3],batchBodyGuard:0,...options},true);
  assert.ok(ok(145,200));
  assert.ok(!ok(145,300));
  assert.ok(ok(145,300,{body:0}));
  assert.ok(ok(170,300));
  assert.ok(!ok(170,300,{body:150}));
  assert.ok(!ok(170,300,{}, {...size,centers:[[0,0],[-25,0],[25,0]]}));
  assert.ok(ok(145,300,{split:true}));
  for(const y of [250,350])assert.ok(!ok(145,y,{split:true}));
  const cue={start:0,end:1000,behind:true,step:{seed:1,f:{flash:0}}};
  const s={...variants[3],left:105,right:185,top:255,bottom:345};
  // No placement is preferable to relaxing the body guard as a last resort.
  assert.equal(layout([cue],s,[{at:0,guard}],[size])[0][0].point,null);
});
test('guard edges, joined centers, log allowance and movement across a pose change',()=>{
  const ellipse=enclosingEllipse([{x:52,y:270},{x:120,y:290},{x:136,y:330}]);
  const s=variants[4],size={w:50,h:45,centers:[[0,0],[-30,0],[30,0]]};
  const guard={ellipse,face:{x:160,y:198}};
  assert.ok(!accepts({x:180,y:205},size,[guard],s));
  assert.ok(!accepts({x:300,y:240},size,[],s));
  assert.ok(accepts({x:299,y:240},size,[],s));
  assert.ok(accepts({x:299,y:240},size,[],s,true));
  assert.ok(!accepts({x:299,y:240},size,[],{...s,behindSameRight:false},true));
  assert.ok(accepts({x:160,y:198},size,[guard],s,true));
  const cues=[{start:0,end:2000,step:{seed:328}}],poses=[{at:0,guard}];
  const first=layout(cues,s,poses,[size])[0][0].point;
  poses.push({at:1000,guard:{ellipse,face:first}});
  const [path]=layout(cues,s,poses,[size]);
  assert.equal(path.length,2);
  assert.deepEqual(positionAt(path,1000,200),first);
  assert.notDeepEqual(positionAt(path,1100,200),first);
  assert.deepEqual(positionAt(path,1200,200),path[1].point);
  assert.equal(layout(cues,{...s,face:600},poses,[size])[0][0].point,null);
});
test('hover reservation follows the fitted frame, tail and relative thought dots',()=>{
  const geometry={scale:.8,x:150,y:300,w:50,h:75,strokeWidth:2,dotStroke:2,dots:[{y:-80,radius:10}]};
  const placement={edge:240,x:220,y:145,scale:.5};
  const thought=hoverBounds({geometry,placement});
  assert.equal(thought.left,236);
  assert.equal(thought.top,295-91*.5-4);
  const speech=hoverBounds({geometry:{...geometry,speech:true},placement:{...placement,tip:{y:380}}});
  assert.equal(speech.bottom,384);
  assert.equal(hoverBounds({geometry,placement:{scale:0}}),null);
});
test('hover priority can leave existing groups, move them or ignore the hover entirely',()=>{
  const s={...variants[3],body:0,face:0,ignorePrevious:true};
  const poses=[{at:0,guard:{}}],size={w:40,h:40,centers:[[0,0]]};
  const cues=[0,600].map(start=>({start,end:2400,step:{seed:52}}));
  const run=(hoverPolicy,areas)=>layout(cues,{...s,hoverPolicy},poses,[size,size],areas);
  const baseline=run('overlap',[]);
  const initial=baseline[0][0].point;
  assert.deepEqual(baseline[1][0].point,initial);
  const box={left:initial.x-15,right:initial.x+15,top:initial.y-15,bottom:initial.y+15};
  const areas=[{start:500,end:1000,box}];
  assert.deepEqual(run('overlap',areas),baseline);
  const [first,next]=run('new',areas);
  assert.deepEqual(first,baseline[0]);
  assert.notDeepEqual(next[0].point,initial);
  const [moved]=run('move',areas);
  assert.equal(moved.length,2);
  assert.equal(moved[1].at,500);
  const destination=positionAt(moved,1250,180);
  assert.ok(Math.abs(destination.x-initial.x)>=55||Math.abs(destination.y-initial.y)>=55);
  assert.deepEqual(positionAt(moved,500,180),initial);
  assert.deepEqual(positionAt(moved,680,180),destination);
  const blocked=run('move',[{...areas[0],box:s}]);
  assert.equal(positionAt(blocked[1],800,0),null);
  assert.deepEqual(positionAt(blocked[1],1000,0),initial);
});
test('reaction overlap switch and hover exclusion leave batch positions alone',()=>{
  const s={...variants[4],body:0,face:0},poses=[{at:0,guard:{}}];
  const sizes=Array(2).fill({w:40,h:40,centers:[[0,0]]});
  const cues=[0,200].map(start=>({start,end:2000,step:{seed:10,f:{flash:1}}}));
  const baseline=layout(cues,s,poses,sizes);
  assert.notDeepEqual(baseline[0][0].point,baseline[1][0].point);
  const options={...s,ignorePrevious:true,hoverPolicy:'move'};
  const free=layout(cues,options,poses,sizes);
  assert.deepEqual(free[0][0].point,free[1][0].point);
  for(const behind of [true,false]){
    const batch=cues.map(c=>({...c,behind,step:{seed:10,f:{flash:0}}}));
    assert.deepEqual(layout(batch,options,poses,sizes,[{start:100,end:1200,box:s}]),layout(batch,s,poses,sizes));
  }
});
const cry={...cryNames,normal:'通常'};
test('empty rule names follow live conditions while custom names take precedence',()=>{
  const r={name:'',when:[['scenario','!=','HP 0']]};
  assert.equal(ruleName(r),'状態：HP 0(以外)');
  r.when[0]=['scenario','=','Breathless'];
  assert.equal(ruleName(r),'状態：息も絶え絶え(一致)');
  r.name='手入力';
  r.when.push(['level','>=',3]);
  assert.equal(ruleName(r),'手入力');
  r.name='　';
  assert.equal(ruleName(r),'状態：息も絶え絶え(一致) ＋ 共通強さ：3(以上)');
  r.when=[['state','=','息も絶え絶え']];
  assert.equal(ruleName(r),'台詞の条件：息も絶え絶え(一致)');
  r.when=[];
  assert.equal(ruleName(r),'常に一致');
});
test('upgrade only original A once, preserve outputs, order, other plans and later user names',()=>{
  const a=preset(),b=preset(1),c=preset(2);
  assert.ok(a.style.filter(r=>r.when.length===1&&r.when[0][0]==='scenario').every(r=>r.name===''));
  a.style[0].name='旧名';
  a.contour.unshift({name:'旧名',out:'lean',enabled:true,when:[['scenario','!=','HP 0']]});
  const saved={plans:[a,b,c,structuredClone(a)],index:0,other:1,scene:['Breathless']};
  const next=upgradeNames(saved);
  assert.equal(next.plans[0].style[0].name,'');
  assert.equal(next.plans[0].contour[0].name,'');
  assert.deepEqual(next.plans[0].contour.slice(1),a.contour.slice(1));
  assert.deepEqual(next.plans.slice(1),saved.plans.slice(1));
  assert.equal(a.style[0].name,'旧名');
  assert.equal(breakdown([],next.plans[0],'a')[0].name,'1. 状態：HP 0(以外)');
  for(const r of rows){
    const f=features(r,saved.scene);
    assert.deepEqual(classify(a,f),classify(next.plans[0],f));
  }
  next.plans[0].style[0].name='手入力';
  const reloaded=loadPlans(JSON.parse(JSON.stringify(next)),reactionStyles,cry);
  assert.equal(upgradeNames(reloaded).plans[0].style[0].name,'手入力');
});
const score=plan=>rows.filter(r=>classify(plan,features(r)).cry===r.review).length;
test('review matches all individual definitions and their event conditions',()=>{
  const rows=dataset().filter(r=>r.review);
  assert.deepEqual(['被快感','初回絶頂','連続絶頂'].map(e=>rows.filter(r=>r.event===e).length),[173,20,90]);
  assert.deepEqual(['normal','sharp','twitch','double','loose','waist','lean'].map(c=>rows.filter(r=>r.review===c).length),[27,40,31,14,63,53,55]);
  assert.equal(rows.filter(r=>features(r).mode==='思考').length,153);
  assert.equal(rows.filter(r=>r.limited).length,26);
  assert.equal(rows.filter(r=>r.flash===0).length,24);
  assert.equal(rows.filter(r=>r.gag).length,130);
  assert.ok(rows.every(r=>features(r).level>=1&&features(r).level<=7));
});
test('review and old line numbers never enter the classifier',()=>{
  for(const k of [0,1,2]){
    const p=preset(k);
    for(const row of rows){
      const f=features(row),v=classify(p,f);
      assert.deepEqual(v,classify(p,features({...row,review:null,id:1,row:2})));
      assert.ok(reactionStyles[v.bubble]&&cry[v.cry]);
      if(f.mode==='思考')assert.ok(!['sharp','double','twitch'].includes(v.cry));
    }
    console.log(p.name,score(p),'/',rows.length);
  }
  assert.ok(score(preset())>score(preset(2))&&score(preset(2))>score(preset(1)));
});
test('rules respect order, combined tests, word alternatives and on/off',()=>{
  const p=preset(1),f=features(rows[0]);
  p.contour.unshift({enabled:true,when:[['mode','=','思考'],['contains','=','見本、'+f.contains.slice(0,3)]],out:'lean'});
  assert.equal(classify(p,f).cry,'lean');
  p.contour[0].enabled=false;
  assert.notEqual(classify(p,f).cry,'lean');
  assert.ok(!matches(f,['contains','=','']));
  assert.ok(!matches(f,['flash','<=',1]));
  assert.ok(!matches(f,['band','!=',1]));
});
test('style rules respect per-event adoption, levels, disabled and empty selections',()=>{
  const p=preset(),f=features(rows[0],'満身創痍');
  p.style.unshift({name:'満身創痍',enabled:true,out:'pulse',when:[['scenario','=','満身創痍']]});
  assert.equal(classify(p,f).bubble,'pulse');
  p.peak=p.peak.filter(k=>k!=='pulse');
  assert.notEqual(classify(p,f).bubble,'pulse');
  assert.equal(classify(p,features(rows.find(r=>r.event==='被快感'),'満身創痍')).bubble,'pulse');
  p.peak=[];assert.equal(classify(p,f).bubble,null);
  p.peak=['milk'];p.levels.peak[placementLevel(f)-1]=['milk'];assert.equal(classify(p,f).bubble,'milk');
  p.peak=[];assert.equal(classify(p,f).bubble,null);
  p.peak=['milk'];assert.equal(classify(p,f).bubble,'milk');
});
test('levels allow many-to-many assignment, safe copies, moves and independent events',()=>{
  const p=preset(1),f=features(rows[0]);
  const ep=structuredClone(p.levels.ep);
  p.levels.peak=Array.from({length:5},()=>[]);
  const idx=placementLevel(f)-1;
  assert.equal(classify(p,f).bubble,null);
  assert.ok(assignLevel(p,'peak','heart',idx));
  assert.ok(assignLevel(p,'peak','honey',idx));
  assert.ok(assignLevel(p,'peak','heart',4));
  assert.deepEqual(classify(p,f).pool,['heart','honey']);
  assert.equal(assignLevel(p,'peak','heart',4,idx),false);
  assert.deepEqual(classify(p,f).pool,['heart','honey']);
  assert.ok(assignLevel(p,'peak','honey',4,idx));
  assert.deepEqual(classify(p,f).pool,['heart']);
  assert.deepEqual(classify(p,{...f,level:7}).pool,['heart','honey']);
  assert.deepEqual(p.levels.ep,ep);
  const saved={plans:[p,preset()],index:0,other:1,scene:'追加なし'};
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(saved)),reactionStyles,cry),saved);
  p.levels.peak[4].push('heart');
  assert.equal(loadPlans(saved,reactionStyles,cry),null);
});
test('thresholds use the adjacent candidate pool, including the outermost levels',()=>{
  const p=preset(1);
  p.levels.ep=[[],['milk'],[],['heart','honey'],[],[],['pulse']];
  const pick=(level,draw=.75)=>classify(p,features({...rows[0],event:'被快感',band:level}),draw);
  const sources=()=>p.levels.ep.map((_,i)=>pick(i+1).source);
  p.bounds.ep.fill('<=');
  assert.deepEqual(sources(),[2,2,4,4,7,7,7]);
  assert.equal(pick(3,0).bubble,'heart');
  assert.equal(pick(3).bubble,'honey');
  p.bounds.ep.fill('>=');
  assert.deepEqual(sources(),[2,2,2,4,4,4,7]);
  p.bounds.ep[3]='<=';
  assert.deepEqual(sources(),[2,2,2,4,4,7,7]);
  p.ep=['pulse'];
  assert.deepEqual(sources(),Array(7).fill(7));
  p.ep=[];
  assert.deepEqual(sources(),Array(7).fill(null));
  assert.equal(pick(1).bubble,null);
  assert.deepEqual([4,3,2,1,0].map(flash=>features({...rows[0],event:'連続絶頂',flash,band:null}).level),[4,5,6,7,7]);
});
test('peak placement has five steps and keeps the old rule strength and occupied pools',()=>{
  const p=preset(1);
  delete p.bounds;
  const old=[['overload'],['rupture'],['heart'],['honey'],['nectar'],['pulse'],['burst']];
  p.levels.peak=old;
  const s=loadPlans({plans:[p,preset()],index:0,other:1,scene:'追加なし'},reactionStyles,cry);
  assert.deepEqual(s.plans[0].levels.peak,old.slice(2));
  const stages=new Set();
  for(const row of rows.filter(r=>!r.fixed&&r.event!=='被快感')){
    const f=features(row),v=classify(s.plans[0],f);
    stages.add(v.source);
    assert.deepEqual(v.pool,old[f.level-1]);
    assert.equal(v.source,placementLevel(f));
  }
  assert.deepEqual([...stages].sort(),[1,2,3,4,5]);
  s.plans[0].bounds.peak[0]='>=';
  s.plans[0].levels.peak[1]=[];
  const f=features({...rows[0],event:'連続絶頂',flash:4,band:null});
  assert.equal(classify(s.plans[0],f).source,1);
  assert.equal(f.level,4);
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(s)),reactionStyles,cry),s);
  s.plans[0].bounds.peak[0]='?';
  assert.equal(loadPlans(s,reactionStyles,cry),null);
});
test('peak rank raises both placement and contour, never regular damage quotes',()=>{
  const p=preset(1);
  p.levels.peak=[['heart'],['honey'],['nectar'],['pulse'],['burst']];
  p.contour=[{name:'強さ5以上',enabled:true,when:[['level','>=',5]],out:'double'}];
  const first=rows.find(r=>r.event==='初回絶頂');
  const sequence=[first,...[4,3,2,1,0].map(n=>rows.find(r=>r.flash===n))];
  const selected=sequence.map(r=>features(r,'追加なし',5));
  assert.deepEqual(selected.map(f=>f.level),[5,5,5,6,7,7]);
  assert.deepEqual(selected.map(f=>classify(p,f).bubble),['nectar','nectar','nectar','pulse','burst','burst']);
  assert.equal(classify(p,features(first)).cry,'normal');
  assert.equal(classify(p,selected[0]).cry,'double');
  assert.ok(matches(selected[0],['triggerBand','=',5]));
  assert.ok(!matches(selected[0],['band','=',5]));
  for(const r of rows)for(let rank=1;rank<=7;rank++){
    const f=features(r,'追加なし',rank),original=features(r);
    if(r.event==='被快感'){
      if(['挿入','侵入'].includes(r.state))assert.equal(f.level,Math.max(r.range[0],Math.min(rank,r.range[1])));
      else assert.deepEqual(f,original);
    }
    else{
      assert.equal(f.level,Math.max(original.level,rank));
      assert.equal(f.flash,r.flash??(r.event==='初回絶頂'?5:null));
      assert.equal(classify(p,f).source,r.fixed?null:f.level-2);
    }
  }
  const saved={plans:[p,preset()],index:0,other:1,scene:'追加なし',triggerBand:5};
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(saved)),reactionStyles,cry),saved);
  assert.equal(loadPlans({...saved,triggerBand:8},reactionStyles,cry),null);
});
test('reroll draws equally from active candidates and respects rule overrides',()=>{
  const p=preset(),f=features(rows[0],'満身創痍');
  p.style.unshift({name:'満身創痍',enabled:true,out:'pulse',when:[['scenario','=','満身創痍']]});
  p.levels.peak[placementLevel(f)-1]=['heart','milk','honey','gasp'];
  assert.equal(classify(p,f,.99).bubble,'pulse');
  p.style=[];
  const original=classify(p,f);
  const picks=[0,.32,1/3,.65,2/3,.999].map(draw=>{
    const result=classify(p,f,draw);
    assert.equal(result.cry,original.cry);
    assert.deepEqual(result,classify(structuredClone(p),f,draw));
    return result.bubble;
  });
  assert.deepEqual(picks,['heart','heart','honey','honey','gasp','gasp']);
  assert.deepEqual(classify(p,f),original);
});
test('old order migration preserves the previous pool at every level, including sparse lists',()=>{
  for(let n=0;n<=Object.keys(reactionStyles).length;n++){
    const order=Object.keys(reactionStyles).slice(0,n);
    const p={...preset(1),ep:order,peak:order};delete p.levels;delete p.bounds;
    const saved=loadPlans({plans:[p,preset()],index:0,other:1,scene:'追加なし'},reactionStyles,cry);
    for(let level=1;level<=7;level++){
      const expected=order.filter((_,i)=>(n===1?4:1+Math.round(i*6/(n-1)))===level);
      if(!expected.length&&n)expected.push(order[Math.round((n-1)*(level-1)/6)]);
      for(const event of ['被快感','連続絶頂']){
        if(event==='連続絶頂'&&level<3)continue;
        assert.deepEqual(classify(saved.plans[0],{...features(rows[0]),event,level}).pool,expected);
      }
    }
  }
});
test('settings can round-trip, duplicate styles and unknown outcomes are rejected',()=>{
  const s=JSON.parse(JSON.stringify({plans:[preset(),preset(1)],index:0,other:1,scene:'追加なし'}));
  assert.ok(valid(s,reactionStyles,cry));
  s.plans[1].ep.push(s.plans[1].ep[0]);
  assert.ok(!valid(s,reactionStyles,cry));
  s.plans[1].ep.pop();s.plans[0].contour[0].out='oops';
  assert.ok(!valid(s,reactionStyles,cry));
});
test('all ranks and both mouth states produce complete linked runs without mutating plans',()=>{
  const plans=[preset(),preset(2)],snapshot=structuredClone(plans);
  for(const gag of [true,false])for(let rank=1;rank<=7;rank++){
    const steps=sequence(rows,plans,rank,'追加なし',gag,'',()=>.42);
    assert.equal(steps[0].r.band,rank);
    assert.equal(steps[1].r.event,'初回絶頂');
    assert.deepEqual(steps.slice(2).map(s=>s.r.flash),[4,3,2,1,1,1,1,1,0,0]);
    steps.forEach(({r,f,cards,at},i)=>{
      assert.equal(r.gag,gag);
      assert.equal(f.level,Math.max(f.base??1,rank));
      if(i)assert.equal(at,steps[i-1].at+steps[i-1].duration);
      for(const [j,c] of cards.entries()){
        assert.equal(!!c.continuation,!!steps[i-1]?.cards[j].link);
        if(c.link){
          assert.equal(c.link,steps[i+1].r.text);
          assert.equal(c.bubble,steps[i+1].cards[j].bubble);
          assert.ok(!c.continuation);
        }
      }
    });
  }
  const forced=sequence(rows,plans,5,'追加なし',false,'cloud');
  assert.equal(forced.filter(s=>s.cards.every(c=>c.link)).length,6);
  assert.deepEqual(plans,snapshot);
});
test('catalog accounts for all definitions exactly once and palette order stays separate',()=>{
  const a=preset(),b=preset(2);
  const results=rows.map(r=>{const f=features(r);return {r,f,a:classify(a,f),b:classify(b,f)}});
  for(const side of ['a','b','source']){
    const groups=breakdown(results,side==='a'?a:b,side);
    const ids=groups.flatMap(g=>g.items.map(x=>x.r.id));
    assert.equal(ids.length,rows.length);assert.equal(new Set(ids).size,rows.length);
    for(const g of groups)if(g.rule)assert.ok(g.matches>=g.items.length);
  }
  const order=paletteOrder(reactionStyles,['heart','unknown','heart','milk']);
  assert.equal(order.length,18);
  assert.deepEqual(order.slice(0,2),['heart','milk']);
  const s=loadPlans({plans:[a,b],index:0,other:1,scene:'追加なし',paletteOrder:order},reactionStyles,cry);
  assert.deepEqual(s.paletteOrder,order);
  for(const o of results)assert.deepEqual(classify(s.plans[0],o.f),o.a);
  console.log('A/C contour differences',results.filter(o=>o.a.cry!==o.b.cry).length);
});
test('HTML is directly openable with compiled JS, local assets and no development server',()=>{
  const file=read('docs/outputs/reaction-rule-lab.html');
  assert.ok(rows.every(r=>file.includes(r.text)),'regenerate the lab after editing the catalog');
  const js=file.match(/<script>([\s\S]+)<\/script>/)[1];
  assert.doesNotThrow(()=>new Function(js));
  assert.ok(!file.includes('__ROWS__')&&!file.includes('localhost'));
  assert.ok(file.includes('menu-paper.webp')&&file.includes('Kei_Ji-P.ttf'));
  assert.ok(!js.includes('toDataURL('),'local paper textures must not require pixel export');
  for(const [,id] of read('tools/reaction-lab/app.mjs').matchAll(/\$\('([a-zA-Z]+)'\)/g))assert.ok(file.includes('id="'+id+'"'),id);
});
test('line conditions select the registered roles independently of the simulated state',()=>{
  const list=rows.map(r=>features(r,'快楽渇望'));
  for(const label of fields.state[1]){
    assert.ok(list.some(f=>matches(f,['state','=',label])),label);
    for(const f of list)assert.notEqual(matches(f,['state','=',label]),matches(f,['state','!=',label]));
  }
  for(const [i,r] of rows.entries()){
    const f=list[i];
    assert.equal(matches(f,['state','=','一般']),r.state==='一般');
    assert.equal(matches(f,['state','=','快楽渇望']),!!r.acting?.includes('craving'));
    assert.equal(matches(f,['state','=','イキ地獄']),!!r.acting?.includes('hell'));
    if(r.acting)assert.ok(f.conditions.length>=r.acting.length);
  }
  const a=preset(),b=preset(1);
  a.contour.unshift({name:'組合せ',enabled:true,out:'sharp',when:[['state','=','挿入'],['state','=','快楽渇望']]});
  a.style.unshift({name:'地獄',enabled:true,out:'pulse',when:[['state','=','イキ地獄']]});
  const saved=loadPlans(JSON.parse(JSON.stringify({plans:[a,b],index:0,other:1,scene:'追加なし'})),reactionStyles,cry);
  assert.deepEqual(saved.plans[0],a);
  const hits=list.filter(f=>classify(saved.plans[0],f).contour===0);
  assert.ok(hits.length&&hits.every(f=>f.state==='挿入'&&f.conditions.includes('快楽渇望')));
  const fatal=list.filter(f=>f.state==='HP0直前'&&matches(f,['state','=','快楽渇望']));
  assert.equal(fatal.length,4);
  assert.equal(fatal.filter(f=>matches(f,['state','=','イキ地獄'])).length,2);
  assert.ok(fatal.every(f=>classify(a,f).fixed&&classify(a,f).style===-1));
});
test('a shared line uses only the drawn role during playback, including fallback pools',()=>{
  const plan=preset();
  plan.contour.unshift({name:'拷問',enabled:true,out:'double',when:[['state','=','連続アクメ拷問']]},
    {name:'地獄',enabled:true,out:'twitch',when:[['state','=','イキ地獄']]});
  const play=(data,scene)=>sequence(data,[plan,plan],4,scene,false,'',()=>0)[1];
  const hell=play(rows,'イキ地獄'),torture=play(rows,'連続アクメ拷問');
  assert.equal(hell.r.id,torture.r.id);
  assert.equal(hell.cards[1].cry,'twitch');
  assert.equal(torture.cards[1].cry,'double');
  const fallback=play(rows.filter(r=>r.event!=='初回絶頂'||!r.acting?.includes('torture')),'連続アクメ拷問');
  assert.equal(fallback.f.scenario,'連続アクメ拷問');
  assert.equal(fallback.cards[1].cry,'twitch');
});

test('unreviewed rows and acting decisions survive the lab export',()=>{
  assert.ok(rows.filter(r=>!r.review).length>250);
  assert.equal(rows.filter(r=>r.revised).length,14);
  assert.equal(rows.filter(r=>r.origin==='カード除外').length,16);
  for (const gag of [true,false]) for(const rank of [1,2,3,4,5,6,7]){
    for(const source of ['敵行動','カード','挿入','侵入']){
      const steps=sequence(rows,[preset(),preset(2)],rank,'快楽渇望',gag,'',()=>0,source);
      assert.equal(steps[5].r.state,'渇望解除');
      assert.equal(steps.filter(s=>s.r.state==='渇望解除').length,1);
      assert.ok(steps[6].r.acting.includes('breathless'));
      assert.ok(steps.at(-1).r.acting.includes('hell'));
      assert.equal(steps[0].r.state,rank>3&&['挿入','侵入'].includes(source)?source:'一般');
      assert.notEqual(steps[0].r.epOutcome,'below');
      if(source==='カード')assert.ok(steps.every(s=>s.r.origin!=='カード除外'));
    }
  }
});

test('simulation keeps simultaneous states for rules while choosing one acting pool',()=>{
  const p=player(['満身創痍','Breathless','Aroused']);
  assert.equal(p.role,'breathless');
  assert.ok(!p.states.includes('Aroused'));
  const pool=candidates(rows,p,{rank:3,outcome:'peak'});
  assert.ok(pool.length>0);
  const ep=pool.filter(r=>r.event==='被快感');
  assert.ok(ep.some(r=>r.epOutcome==='peak')&&ep.every(r=>r.epOutcome!=='below'&&r.acting.includes('breathless')));
  const f=features(ep[0],p.states);
  assert.ok(matches(f,['scenario','=','満身創痍'])&&matches(f,['scenario','=','Breathless']));
  assert.ok(!matches(f,['scenario','!=','満身創痍']));
  assert.ok(!matches(f,['state','=','満身創痍']));
  const combo=preset(1);
  combo.style=[{enabled:true,name:'併発',out:'pulse',when:[['scenario','=','満身創痍'],['scenario','=','Breathless']]}];
  assert.equal(classify(combo,f).style,0);
  assert.equal(classify(combo,features(ep[0],['Breathless'])).style,-1);
  for(const state of Object.keys(stateNames()))assert.ok(fields.scenario[1].includes(state==='Battered'?'満身創痍':state));
  assert.ok(loadPlans({plans:[combo,preset()],index:0,other:1,scene:p.states},reactionStyles,cry));
});
test('no spoken pool after HP zero or during faint, fatal groups are a separate draw',()=>{
  for(const state of ['HP 0','失神']){
    for(const outcome of ['both','fatal','release','peak','below'])
      assert.equal(candidates(rows,player([state,'快楽渇望']),{outcome}).length,0);
    assert.deepEqual(sequence(rows,[preset(),preset()],4,[state],true),[]);
  }
  const fatal=(...states)=>candidates(rows,player(states),{outcome:'fatal'});
  assert.equal(fatal().length,4);
  assert.equal(fatal('Gagged').length,2);
  const ids=new Set(fatal().map(r=>r.id));
  for(const gag of [[],['Gagged']])for(const crisis of [[],['イキ地獄'],['連続アクメ拷問']]){
    const pool=fatal('快楽渇望',...gag,...crisis);
    assert.equal(pool.length,1);ids.add(pool[0].id);
    assert.equal(pool[0].gag,!!gag.length);
    assert.equal(pool[0].acting.length,1+crisis.length);
  }
  assert.equal(ids.size,8);
  assert.ok(candidates(rows,player([])).every(r=>r.state!=='HP0直前'&&r.state!=='渇望解除'));
});
test('all fixed definitions can be compared by key, patch omits simulation settings and unchanged lines',()=>{
  const all=dedicated();
  assert.equal(new Set(all.map(r=>r.fixed.key)).size,all.length);
  assert.ok(all.some(r=>r.scope==='SILENT_REACTION'));
  for(const file of ['flavorCatalog.ts','cards.ts','reactions.ts'])assert.ok(all.some(r=>r.file===file));
  const p=preset();
  for(const r of all){
    const item=classify(p,features(r));
    assert.equal(item.bubble,r.fixed.bubble);assert.equal(item.cry,r.fixed.cry);
    assert.ok(reactionStyles[item.bubble]&&cry[item.cry]);
  }
  const r=rows.find(r=>r.state==='HP0直前');
  p.special={[r.fixed.key]:{bubble:'wing',cry:'sharp'}};
  const patch=gamePatch({...p,scene:'HP 0',paletteOrder:['milk']},all);
  const restored=loadPlans(importPatch(JSON.parse(JSON.stringify(patch)),{plans:[preset(),preset(2)],index:1,scene:['Breathless']},all),reactionStyles,cry);
  assert.equal(restored.index,2);
  assert.equal(restored.other,1);
  assert.deepEqual(gamePatch(restored.plans[2],all),patch);
  assert.throws(()=>importPatch(patch,restored,[]));
  assert.equal(patch.overrides.length,1);
  assert.equal(patch.overrides[0].text,r.text);
  assert.ok(!('scene' in patch)&&!('paletteOrder' in patch));
  const saved=loadPlans(JSON.parse(JSON.stringify({plans:[p,preset()],index:0,other:1,scene:['満身創痍','Breathless']})),reactionStyles,cry);
  assert.equal(classify(saved.plans[0],features(r)).bubble,'wing');
  assert.equal(classify(saved.plans[0],features(all.find(x=>x.fixed.key===r.fixed.key))).cry,'sharp');
  assert.equal(classify(saved.plans[1],features(r)).bubble,r.fixed.bubble);
});
test('candidate groups cover both chance branches and follow the same exclusions as a single draw',()=>{
  for(const state of [[],['満身創痍','Breathless'],['快楽渇望'],['イキ地獄'],['連続アクメ拷問'],['飢餓'],['素数'],['極限疲労']]){
    for(const mouth of [[],['Gagged']])for(const source of ['侵入','カード','挿入','敵行動','その他']){
      const p=player([...state,...mouth],source);
      for(const rank of [1,2,3,4,5,6,7]){
        const list=candidates(rows,p,{rank,source});
        assert.ok(list.length>0);
        assert.equal(list.length,new Set(list.map(r=>r.id)).size);
        for(const peak of [true,false])for(const roll of [0,.9999]){
          const choice=drawPool(rows,p,{event:'被快感',rank,source,peak,random:()=>roll});
          if(p.armed&&!peak&&rank>=5){assert.deepEqual(choice,[]);continue}
          assert.ok(choice.length&&choice.every(r=>list.some(x=>x.id===r.id)));
          if(peak&&rank<4)assert.ok(choice.every(r=>!['侵入','挿入'].includes(r.state)));
        }
        if(source==='カード')assert.ok(list.every(r=>r.origin!=='カード除外'));
        if(p.armed)assert.ok(list.every(r=>r.event==='被快感'));
      }
    }
  }
});

test('rule badges and the all-lines drill-down agree independently of any active simulation',()=>{
  const all=rows.map(r=>registeredFeatures(r));
  for(const p of [preset(),preset(1),preset(2)]){
    const results=all.map(f=>(f.registrations??[f]).map(entry=>classify(p,entry)));
    for(const tab of ['style','contour']){
      const totals=ruleTotals(p,tab,all);
      assert.deepEqual(totals,p[tab].map((_,i)=>results.filter(group=>group.some(x=>x[tab]===i)).length));
      for(const f of all){
        for(const [index,example] of ruleExamples(p,tab,f)){
          assert.equal(classify(p,example)[tab],index);
        }
      }
      if(tab==='contour'){
        const compare=(r,f)=>({r,f,a:classify(p,f)});
        const groups=breakdown(all.map((f,i)=>compare(rows[i],f)),p,'a',compare);
        assert.deepEqual(groups.slice(0,p.contour.length).map(g=>g.items.length),totals);
        for(const g of groups){
          assert.equal(new Set(g.items.map(e=>e.r.id)).size,g.items.length);
          if(g.rule)assert.ok(g.items.every(e=>e.a.contour===g.index));
        }
      }
      for(const scene of [[],['HP 0'],['満身創痍','Breathless','Gagged']]){
        for(const r of candidates(rows,player(scene),{rank:7,source:'カード'}))classify(p,features(r,scene,7));
        assert.deepEqual(ruleTotals(p,tab,all),totals);
      }
    }
  }
});
test('shared rows count once per winner, obey priority and do not create fictional combinations',()=>{
  const p=preset(),all=rows.map(r=>registeredFeatures(r));
  const shared=rows.find(r=>r.acting?.includes('aroused')&&r.acting.includes('breathless')&&!r.fixed);
  const f=registeredFeatures({...shared,acting:['aroused','breathless']});
  const rule=(...values)=>({name:'',enabled:true,out:'pulse',when:values.map(v=>['scenario','=',v])});
  p.style=[rule('Breathless','Aroused'),rule('Aroused'),rule('Breathless'),rule()];
  assert.deepEqual(ruleTotals(p,'style',[f]),[0,1,1,0]);
  const examples=ruleExamples(p,'style',f);
  assert.deepEqual(examples.get(1).conditions,['興奮状態',...f.conditions.slice(2)]);
  assert.deepEqual(examples.get(2).conditions,['息も絶え絶え',...f.conditions.slice(2)]);
  p.style[1].out='honey';
  assert.equal(classify(p,examples.get(1)).bubble,'honey');
  assert.equal(classify(p,examples.get(2)).bubble,'pulse');
  assert.deepEqual(ruleTotals({...p,style:[rule(),...p.style]},'style',[f]),[1,0,0,0,0]);
  assert.deepEqual(ruleTotals({...p,style:[rule('Aroused'),rule('Aroused'),rule('Breathless')]},'style',[f]),[1,0,1]);
  assert.deepEqual(ruleTotals({...p,style:[rule('Aroused'),rule('Breathless')].map((r,i)=>({...r,when:[['state','=',i?'息も絶え絶え':'興奮状態']]}))},'style',[f]),[1,1]);
  p.style[1].enabled=false;
  assert.deepEqual(ruleTotals(p,'style',[f]),[0,0,1,1]);
  p.style.reverse();
  assert.deepEqual(ruleTotals(p,'style',all),[rows.filter(r=>!r.fixed).length,0,0,0]);
  p.ep=p.ep.filter(id=>id!=='pulse');
  assert.deepEqual(ruleTotals(p,'style',all),[rows.filter(r=>!r.fixed&&r.event!=='被快感').length,0,0,0]);
});

test('OR within each choice, AND between rows, including the two peak events',()=>{
  const plan=preset(),test={name:'',enabled:true,out:'pulse',when:[
    ['scenario','=', ['連続アクメ拷問','イキ地獄']],['event','=', ['初回絶頂','連続絶頂']]
  ]};
  plan.style=[test];
  plan.contour=[{...test,out:'double'}];
  const events=['初回絶頂','連続絶頂','被快感'];
  assert.equal(ruleName(test),'状態：連続アクメ拷問 または イキ地獄(一致) ＋ 発生場面：初回絶頂 または 連続絶頂(一致)');
  for(const event of events)for(const state of ['連続アクメ拷問','イキ地獄','満身創痍']){
    const line=rows.find(r=>r.event===event&&!r.fixed);
    const f=features(line,player([state]).states);
    const result=classify(plan,f);
    const expected=state!=='満身創痍'&&event!=='被快感'?0:-1;
    assert.equal(result.style,expected);
    assert.equal(result.contour,expected);
    assert.equal(matches(f,['event','!=',events.slice(0,2)]),event==='被快感');
  }
  const f=features(rows[0],['Breathless','満身創痍']);
  for(const [key,values] of Object.entries({mode:['思考','台詞'],gag:['あり','なし'],limited:['あり','なし'],
    scenario:['満身創痍','Aroused'],state:['挿入','侵入'],level:[2,4]})){
    const x={...f,state:'侵入',level:4};
    assert.ok(matches(x,[key,'=',values]));
    assert.ok(!matches(x,[key,'!=',values]));
  }
  assert.ok(!matches({...f,flash:null},['flash','!=',[0,1]]));
  assert.ok(!matches(f,['scenario','!=',['Aroused','Breathless']]));
  assert.ok(matches(f,['scenario','!=',['Aroused','失神']]));
  plan.style[0].when=events.slice(0,2).map(e=>['event','=',e]);
  assert.equal(classify(plan,f).style,-1);
  assert.deepEqual(contradictoryFields(plan.style[0]),['event']);
  assert.deepEqual(contradictoryFields({when:[['event','=',events.slice(0,2)],['event','!=','被快感']]}),[]);
  assert.deepEqual(contradictoryFields({when:[['scenario','=','Breathless'],['scenario','=','満身創痍']]}),[]);
  assert.deepEqual(contradictoryFields({when:[['mode','!=',['台詞','思考']]]}),['mode']);
});
test('multiple choices survive both export formats and preserve per-registration priority',()=>{
  const p=preset(),inventory=dedicated();
  p.style.unshift({name:'',enabled:true,out:'pulse',when:[['event','=', ['初回絶頂','連続絶頂']],['state','!=',['一般時','快楽渇望']]]});
  p.contour.unshift({name:'',enabled:true,out:'lean',when:[['flash','=',[0,1,3]],['mode','=', ['思考','台詞']]]});
  const round=x=>JSON.parse(JSON.stringify(x));
  const save={plans:[p,preset(1)],scene:[],index:0,other:1};
  assert.deepEqual(loadPlans(round(save),reactionStyles,cry),save);
  const patch=round(gamePatch(p,inventory));
  assert.equal(patch.version,2);
  assert.equal(gamePatch(preset(),inventory).version,1);
  const restored=loadPlans(importPatch(patch,save,inventory),reactionStyles,cry);
  const plan=restored.plans[restored.index];
  assert.deepEqual(gamePatch(plan,inventory),patch);
  const all=rows.map(r=>registeredFeatures(r));
  for(const tab of ['style','contour']){
    assert.deepEqual(ruleTotals(p,tab,all),ruleTotals(plan,tab,all));
  }
  for(const f of all)for(const reg of f.registrations??[f])assert.deepEqual(classify(plan,reg),classify(p,reg));
  for(const invalid of [['event','=',[]],['event','=', ['初回絶頂','初回絶頂']],['scenario','=', ['Aroused','unknown']],
    ['level','>=',[1,2]],['flash','=',[2,6]],['contains','=', ['a','b']]]){
    const modified=round(save);
    modified.plans[0].style[0].when=[invalid];
    assert.equal(loadPlans(modified,reactionStyles,cry),null);
  }
});

test('adjacent identical predicates draw once per distinct adopted frame, keeping priority and counts',()=>{
  const p=preset(),row=rows.find(r=>r.event==='被快感'&&!r.fixed),f=features(row);
  const when=[['event','=', ['初回絶頂','被快感']],['mode','=',f.mode]];
  const copy=[['mode','=',f.mode],['event','=', ['被快感','初回絶頂']]];
  const rule=(out,conditions=when,enabled=true)=>({name:out,enabled,out,when:conditions});
  p.style=[rule('heart'),rule('pulse',copy),rule('heart'),rule('honey',when,false),
    rule('milk'),rule('cloud',[['event','=','連続絶頂']]),rule('gasp')];
  p.ep=p.ep.filter(id=>id!=='milk');
  assert.deepEqual([...lotteryIndices(p)],[0,1]);
  assert.deepEqual([...lotteryIndices({...p,peak:['heart','milk']})],[0,1,4]);
  assert.deepEqual(classify(p,f,0).pool,['heart','pulse']);
  assert.deepEqual([0,.499,.5,.999].map(draw=>classify(p,f,draw).style),[0,0,1,1]);
  assert.deepEqual(ruleTotals(p,'style',[registeredFeatures(row)]),[1,1,0,0,0,0,0]);
  p.contour=[rule('loose'),rule('sharp')];
  assert.equal(classify(p,f,.9).cry,'loose');
  p.ep.push('milk');
  assert.deepEqual(classify(p,f,.75).pool,['heart','pulse','milk']);
  assert.equal(classify(p,f,.75).style,4);
  p.style.unshift(rule('gasp',[]));
  assert.deepEqual(classify(p,f,.75).pool,['gasp']);
});
test('status families, infestation, and legacy negative restriction meanings',()=>{
  for(const name of ['ムラムラ','火照り','快楽焦燥']){
    const p=player([name]);
    assert.equal(p.role,'aroused');
    assert.ok(p.states.includes('Desire'));
    const q=player([name,'連続絶頂']);
    assert.equal(q.role,'breathless');
    assert.ok(!q.states.includes('Aroused'));
    for(const v of [name,'連続絶頂']){
      const rule={name:'',enabled:true,out:'pulse',when:[['scenario','=',v]]};
      assert.ok(ruleTotals({...preset(),style:[rule]},'style',rows.map(r=>registeredFeatures(r)))[0]>0);
    }
  }
  assert.ok(player(['Infestation']).states.includes('Invasion'));
  const inserted=player([],'挿入');
  assert.ok(inserted.states.includes('Invasion')&&!inserted.states.includes('Infestation'));
  assert.equal(restrictionValue(['limited','!=','なし']),'あり');
  assert.equal(restrictionValue(['limited','!=','あり']),'なし');
  assert.equal(restrictionValue(['limited','!=',['あり','なし']]),'none');
});
test('actual hold, non-peak, release and consecutive peaks remain distinct from line metadata',()=>{
  const p=preset(),rules=['イキ我慢発動','我慢解放絶頂','非絶頂','絶頂'];
  p.style=rules.map((v,i)=>({name:'',out:['heart','honey','pulse','gasp'][i],enabled:true,when:[['outcome','=',v]]}));
  const simulate=(scene,value)=>{
    const opts=selectOutcome(scene,value),person=player(opts.scene);
    const pool=candidates(rows,person,{rank:2,outcome:opts.outcome});
    assert.ok(pool.length);
    return pool.map(r=>({r,f:features(r,person.states)}));
  };
  const hold=simulate([],'hold');
  assert.ok(hold.every(({r,f})=>!r.limited&&f.event==='被快感'&&classify(p,f).style===(r.holdApproach?2:0)&&matches(f,['outcome','=','非絶頂'])));
  const below=simulate(['イキ我慢'],'below');
  assert.ok(below.some(({r})=>r.limited));
  assert.ok(below.every(({f})=>classify(p,f).style===2));
  assert.ok(simulate(['素数','我慢値あり'],'peak').every(({f})=>classify(p,f).style===3));
  const released=simulate(['イキ我慢'],'heldPeak');
  assert.ok(released.every(({f})=>matches(f,['outcome','=','絶頂'])&&classify(p,f).style===(f.event==='連続絶頂'?3:1)));
  assert.deepEqual(contradictoryFields({when:[['outcome','=','絶頂'],['outcome','=','非絶頂']]}),['outcome']);
  assert.deepEqual(contradictoryFields({when:[['outcome','=','絶頂'],['outcome','=','我慢解放絶頂']]}),[]);
  const steps=scene=>sequence(rows,[p,p],2,scene,false,'',()=>.3);
  assert.deepEqual(steps(['イキ我慢','我慢値あり']).map(s=>s.cards[1].bubble),['pulse','heart']);
  const chain=steps(['我慢値あり']);
  assert.deepEqual(chain.slice(0,3).map(s=>s.cards[1].bubble),['honey','honey','gasp']);
  assert.ok(chain[5].f.scenario.includes('連続絶頂')&&!chain[10].f.scenario.includes('連続絶頂'));
  assert.ok(!steps(['連続絶頂','快楽渇望']).some(s=>s.r.state==='渇望解除'));
  assert.ok(ruleTotals(p,'style',rows.map(r=>registeredFeatures(r))).every(n=>n>0));
});
test('pending hold covers shared and restricted lines, but never ordinary hits or stored EP alone',()=>{
  const test=['outcome','=','イキ我慢未発動'];
  const p=preset();
  p.style=['イキ我慢未発動','イキ我慢発動','非絶頂'].map((v,i)=>({
    name:'',out:['heart','honey','pulse'][i],enabled:true,when:[['outcome','=',v]]
  }));
  const defs=rows.filter(r=>['我慢','素数'].includes(r.state));
  const waiting=defs.filter(r=>!r.holdTrigger),fired=defs.filter(r=>!r.limited);
  assert.deepEqual(ruleTotals(p,'style',defs.map(r=>registeredFeatures(r))),[waiting.length,fired.length,0]);
  const pending=new Set(),triggered=new Set();
  for(const extra of [[],['Gagged'],['素数'],['飢餓'],['極限疲労','Gagged']]){
    for(const [value,index] of [['holdBelow',0],['hold',1],['plainBelow',2]]){
      const opts=selectOutcome([...extra,'我慢値あり'],value),person=player(opts.scene);
      const pool=candidates(rows,person,opts);
      assert.ok(pool.length);
      for(const r of pool){
        const f=features(r,person.states);
        if(r.holdApproach){
          assert.equal(index,1);
          assert.equal(f.outcome,'イキ我慢発動前');
          assert.equal(classify(p,f).style,2);
          continue;
        }
        assert.equal(matches(f,test),index===0);
        assert.equal(matches(f,['outcome','!=',test[2]]),index!==0);
        assert.equal(matches(f,['outcome','=',[test[2],'イキ我慢発動']]),index!==2);
        assert.equal(classify(p,f).style,index);
        const def=rows.find(x=>x.id===r.id);
        assert.ok(ruleExamples(p,'style',registeredFeatures(def)).has(index));
        if(defs.includes(def))(index===0?pending:triggered).add(def);
      }
    }
  }
  assert.deepEqual(pending,new Set(waiting));
  assert.deepEqual(triggered,new Set(fired));
  assert.deepEqual(contradictoryFields({when:[test,['outcome','=','イキ我慢発動']]}),['outcome']);
});
test('version 3 round-trip preserves adjacent frame lottery and combined state/outcome selections',()=>{
  const p=preset(),inventory=dedicated();
  p.style=['heart','honey'].map(out=>({name:'',enabled:true,out,when:[
    ['outcome','=', ['イキ我慢発動','イキ我慢未発動','我慢解放絶頂']],['scenario','=', ['連続絶頂','快楽焦燥','火照り','ムラムラ','イキ我慢','我慢値あり']]
  ]}));
  const patch=JSON.parse(JSON.stringify(gamePatch(p,inventory)));
  assert.equal(patch.version,3);
  const imported=importPatch(patch,{plans:[preset()],index:0,scene:['連続絶頂','我慢値あり']},inventory);
  const saved=loadPlans(imported,reactionStyles,cry);
  assert.deepEqual(gamePatch(saved.plans[saved.index],inventory),patch);
  const f=features({...rows.find(r=>r.event==='被快感'&&!r.fixed),outcome:'イキ我慢発動'},['イキ我慢']);
  assert.deepEqual(classify(saved.plans[saved.index],f).pool,['heart','honey']);
});

test('reviewed hold pools respect the trigger, mouth conditions and prime-only additions',()=>{
  const defs=rows.filter(r=>['我慢','素数'].includes(r.state));
  const p=preset(),all=defs.map(r=>registeredFeatures(r));
  p.style=['発動限定','あり','共通'].map((v,i)=>({name:'',enabled:true,out:['honey','pulse','heart'][i],when:[['limited','=',v]]}));
  assert.deepEqual(ruleTotals(p,'style',all),[71,36,2]);
  assert.equal(all.filter(f=>matches(f,['limited','=','なし'])).length,73);
  const state={plans:[p,preset(1)],scene:[],index:0,other:1};
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(state)),reactionStyles,cry),state);
  for(const gagged of [false,true]){
    const person=player(gagged?['素数','Gagged']:['素数']);
    for(const rank of [1,2,3,4,5,6,7]){
      for(const peak of [true,false])for(const prime of [true,false]){
        const pool=drawPool(rows,person,{event:'被快感',rank,peak,random:()=>prime ? .299999 : .3});
        const counts=prime?(peak?[2,2,2,2,2,2,3]:[2,2,1,1]):(peak?[3,3,3,4,6,7,7]:[4,4,4,4]);
        assert.equal(pool.length,counts[rank-1]??0);
        assert.ok(pool.every(r=>r.state===(prime?'素数':'我慢')&&r.band===rank&&
          (r.sharedMouth||r.gag===gagged)&&(r.holdTrigger===undefined||r.holdTrigger===peak)));
        if(peak&&!prime&&rank>=6)assert.equal(pool.filter(r=>r.sharedMouth).length,4);
      }
    }
  }
});

test('D copies edited A once without sharing editable settings or replacing saved plans',()=>{
  const a=preset();
  a.name='編集中';
  a.ep.reverse();a.peak.pop();a.bounds.ep[0]='>=';
  a.levels.peak[0]=['milk','heart'];
  a.style[0].when=[['event','=', ['初回絶頂','連続絶頂']]];
  a.special={[dedicated()[0].fixed.key]:{cry:'lean',bubble:'heart'}};
  const state={plans:[a,preset(1),preset(2)],scene:['Gagged'],index:0,other:1,paletteOrder:['milk']};
  const old=structuredClone(state);
  const migrated=withPlanD(state),d=migrated.plans[migrated.index];
  assert.equal(migrated.index,3);
  assert.equal(migrated.other,0);
  assert.equal(d.kind,3);
  assert.deepEqual({...d,name:a.name,kind:0,contour:a.contour},a);
  assert.deepEqual(d.contour,preset(3).contour);
  const patch=gamePatch(d,dedicated());
  const restore=importPatch(patch,migrated,dedicated());
  assert.deepEqual(gamePatch(loadPlans(restore,reactionStyles,cry).plans.at(-1),dedicated()),patch);
  d.style[0].when[0][2].pop();d.peak.pop();d.ep.reverse();d.levels.peak[0].pop();
  d.bounds.ep[0]='<=';Object.values(d.special)[0].cry='normal';d.contour[0].name='変更済み';
  assert.deepEqual(state,old);
  const reloaded=loadPlans(JSON.parse(JSON.stringify(migrated)),reactionStyles,cry);
  assert.deepEqual(withPlanD(reloaded),migrated);
  reloaded.plans.pop();reloaded.index=0;reloaded.other=1;
  assert.equal(withPlanD(reloaded).plans.length,3);
});
test('D uses structural cues, separates thought from speech and scales hold releases with rank',()=>{
  const d=preset(3);
  assert.ok(d.contour.every(rule=>rule.when.every(([field])=>field!=='contains')));
  const hold=(band,holdTrigger)=>classify(d,features({state:'我慢',event:'被快感',text:'（……はぁ……。）',band,holdTrigger,limited:!holdTrigger})).cry;
  assert.equal(hold(1,true),'normal');
  assert.equal(hold(2,false),'waist');
  assert.equal(hold(2,true),'loose');
  assert.equal(hold(6,true),'waist');
  assert.equal(hold(7,true),'lean');
  for(const r of rows.filter(r=>!r.fixed)){
    const f=registeredFeatures(r);
    const a=classify(d,f);
    assert.ok(a.contour>=0);
    if(f.mode==='思考')assert.ok(['normal','loose','waist','lean'].includes(a.cry));
  }
});
test('contour report follows the actual priority chain, counting each line once per destination',()=>{
  const plan=preset();
  plan.contour=[
    {enabled:true,out:'sharp',when:[['state','=','興奮状態']]},
    {enabled:false,out:'double',when:[]},
    {enabled:true,out:'waist',when:[['level','>=',2]]},
    {enabled:true,out:'loose',when:[]}
  ];
  const a={level:2,state:'一般',conditions:['興奮状態']},b={...a,conditions:['息も絶え絶え']};
  const defs=[{registrations:[a,a,b,b]},a,{...b,level:1},{...a,fixed:{}}];
  const report=contourReport(plan,defs);
  assert.deepEqual(report.map(x=>x.used),[2,0,1,1]);
  assert.deepEqual(report.map(x=>x.matched),[2,3,2,3]);
  assert.deepEqual(report[2].blocked,new Map([[0,2]]));
  assert.deepEqual(report[0].next,new Map([['waist',2]]));
  assert.deepEqual(report[1].next,new Map());
  assert.deepEqual(report[2].next,new Map([['loose',1]]));
  assert.deepEqual(report[3].next,new Map([['normal',1]]));
});
test('A–D contour counts and deletion previews agree with actual classifications',()=>{
  const defs=rows.map(r=>registeredFeatures(r));
  for(const p of [preset(),preset(1),preset(2),preset(3)]){
    const report=contourReport(p,defs);
    assert.deepEqual(report.map(x=>x.used),ruleTotals(p,'contour',defs));
    for(const [i,rule] of p.contour.entries()){
      assert.equal(report[i].matched,defs.filter(f=>!f.fixed&&ruleMatches(f,rule)).length);
      const without={...p,contour:p.contour.filter((_,j)=>j!==i)};
      const changes=new Map();
      for(const f of defs){
        const outputs=new Set();
        for(const entry of f.registrations??[f]){
          if(classify(p,entry).contour===i)outputs.add(classify(without,entry).cry);
        }
        for(const shape of outputs)changes.set(shape,(changes.get(shape)??0)+1);
      }
      assert.deepEqual(report[i].next,changes);
    }
  }
});

test('editing one predicate immediately after creating a plan only affects that row',()=>{
  for(const p of [preset(),preset(1),preset(2),preset(3)]){
    const conditions=[...p.contour,...p.style].flatMap(r=>r.when);
    assert.equal(new Set(conditions).size,conditions.length);
  }
});

test('shipped JSON loads as a lab plan and preserves every frame and contour decision',()=>{
  const inventory=dedicated(),patch=JSON.parse(read('src/data/reactionRules.json'));
  const state=loadPlans(importPatch(patch,{plans:[preset()],scene:[],index:0},inventory),reactionStyles,cry);
  const imported=state.plans[state.index];
  assert.deepEqual(gamePatch(imported,inventory),patch);
  for(const r of rows)for(const scenario of [[],['Breathless','連続アクメ拷問'],['イキ我慢'],['快楽渇望']]){
    const f=features(r,scenario,6);
    for(const roll of [0,.99]){
      const result=classify(quoteRules,f,roll);
      assert.deepEqual(result,classify(imported,f,roll));
      assert.ok(reactionStyles[result.bubble]);
    }
  }
});
test('battle quote hook uses original hit, natural flash count, actual outcome and player states',()=>{
  const line={text:'',kind:'quote'},group=[{valueKey:'epHoldArmed'}],hit={rank:6,stored:false};
  const ctx={player:{hasStatus:id=>id==='MultipleOrgasmsTorture'},flavorValues:{flashCount:5}};
  const peak=(flashCount,roll)=>resolveQuoteReaction(line,[],'「！」',{...ctx,flavorValues:{flashCount}},{Breathless:1},
    flashCount===5?'battle.playerOrgasmFirstQuote':'battle.playerOrgasmRepeatQuote',hit,roll);
  assert.equal(peak(5,0).level,6);
  assert.equal(peak(5,0).bubble,'overload');
  assert.equal(peak(1,.99).level,7);
  assert.equal(peak(1,0).bubble,'rupture');
  assert.equal(peak(1,.99).bubble,'overload');
  for(const fired of [false,true]){
    const r=resolveQuoteReaction(line,group,'（……）',{player:{hasStatus:()=>false},flavorValues:{epHoldArmed:true,epHoldTriggered:fired}},
      {},'battle.playerEpDamageQuote',{rank:2,stored:false},0);
    assert.equal(r.bubble,fired?'gasp':'cloud');
    assert.equal(r.cry,fired?'loose':'waist');
  }
});

test('playback sample keeps the same lines and original flash strengths across presets and skips',()=>{
  const sampleCase={rank:5,states:[],count:11,mode:'peak',source:'敵行動',seed:32};
  const steps=sample(rows,sampleCase);
  assert.deepEqual(steps,sample(rows,sampleCase));
  assert.equal(steps.length,12);
  assert.deepEqual(steps.map(x=>x.f.level),[5,5,5,5,6,7,7,7,7,7,7,7]);
  const cut={start:100,end:3500,climax:{start:1700,end:3200}};
  const normal=timeline(steps,cut,620),quick=timeline(steps,cut,620,true);
  assert.equal(normal.peakAt,1600);
  assert.ok(quick.total<normal.total);
  assert.deepEqual(quick.events.map(x=>x.card),normal.events.map(x=>x.card));
  const events=normal.events.map(x=>({...x,card:{...x.card,bubble:'pulse'}}));
  const [single,overlap,joined]=variants.map(setting=>cueList(events,{...setting,hold:3000}));
  assert.equal(single[0].end,single[1].start);
  assert.ok(overlap[0].end>overlap[1].start);
  assert.equal(joined[0].joinAt,normal.peakAt);
  assert.equal(joined[0].link.r.text,steps[1].r.text);
  assert.equal(joined.length,6);
  const separate=cueList([{...events[0],card:{bubble:'cloud'}},events[1]],variants[2]);
  assert.equal(separate.length,2);
});
test('preview settings cover selectable scenes without empty or unsupported output',()=>{
  for(const state of ['','Aroused','快楽渇望','Breathless','連続絶頂','イキ地獄','連続アクメ拷問','飢餓','極限疲労'])
  for(const mode of ['peak','below','hold','holdBelow','stored'])
  for(const gag of [true,false])
  for(const source of ['敵行動','カード','挿入','侵入','その他'])
  for(const rank of [1,3,4,5,7]){
    if(mode.toLowerCase().includes('below')&&rank>4)continue;
    const steps=sample(rows,{rank,mode,source,states:[state,...(gag?['Gagged']:[])],count:3,seed:32});
    const split=mode==='hold'&&['我慢','素数'].includes(steps.at(-1).r.state);
    assert.equal(steps.length,mode==='peak'||mode==='stored'?4:split?2:1,JSON.stringify({state,mode,gag,source,rank}));
    if(split){
      assert.deepEqual(steps.map(s=>s.f.outcome),['イキ我慢発動前','イキ我慢発動']);
      const t=timeline(steps,null,300);
      assert.equal(t.events[1].start,t.peakAt);
      assert.equal(t.events[1].cycles,0);
      assert.equal(t.events[1].duration,440);
    }
    assert.ok(steps.every(step=>reactionStyles[step.card.bubble]&&cry[step.card.cry]));
  }
});
