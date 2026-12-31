import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { accepts, positionAt } from '../src/models/reactionPlacement.mjs';

const {placement:config}=JSON.parse(readFileSync('src/data/reactionPlacement.json','utf8'));
// Exercise the live scheduler without a WebGL context. Only the painter is
// substituted; both portrait guards and the placement search are real.
const result=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * from './src/ui/automaticReactions.ts';
  export * from './src/models/quoteReaction.ts';
`},bundle:true,write:false,format:'esm',
  plugins:[{name:'test-painter',setup(build){
    build.onLoad({filter:/reactionDecor\.ts$/},()=>({contents:`
      export const surface=(width,height)=>({canvas:{width,height,draws:0},scale(){},translate(){},clearRect(){this.canvas.draws++}});
    `}));
    build.onLoad({filter:/reactionArt\.ts$/},()=>({contents:`
      export const reactionLayers=()=>()=>{};
      export const reactionSurface=()=>({width:532,height:596,left:24,top:64});
      export function reactionPainter(ctx,images,bubble,speech,text,font,lead,width,layer,shape,view,ui,seed,format){
        const v=format.vertical;
        return {wait:lead,exitMs:145,geometry:{x:0,y:0,w:format.link==='oversize'?330:v?45:90,h:v?90:45,scale:1,tail:true,speech,duration:310,
          pairX:v?-65:40,pairY:v?15:60,project:()=>({scale:1}),
          joinX:format.link?(v?-65:40):0,joinY:format.link?(v?15:60):0},
          draw(ms){ctx.last={shape,format,text,ms};ctx.canvas&&(ctx.canvas.text=text)}};
      }`}));
  }}]});
const {AutomaticReactions,peakJoinChance,createPeakForecast,quoteRules}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));

test('forecast respects enabled styles, event, first-peak override and adjacent random rules',()=>{
  const first={first:true,flash:5,rank:6,stored:false,mayRelease:false};
  // The live Starvation override is evaluated before the chain and cannot be ruled out from peak facts.
  assert.equal(peakJoinChance('pulse', first),'possible');
  const forecast=createPeakForecast({...quoteRules,style:quoteRules.style.filter(rule=>!rule.when.some(([key,,v])=>key==='scenario'&&v==='飢餓'))});
  const repeat={...first,first:false,flash:3,chain:'MultipleOrgasmsTorture'};
  for(const id of ['milk','cloud','dizzy','pant','heart']){
    assert.equal(peakJoinChance(id,{...first,rank:1}),'none');
  }
  assert.equal(forecast('overload',first),'certain');
  assert.equal(forecast('burst',first),'none');
  assert.equal(forecast('overload',repeat),'possible');
  assert.equal(peakJoinChance('rupture',repeat),'possible');
  assert.equal(forecast('overload',{...repeat,chain:'OrgasmsHell'}),'certain');
  assert.equal(forecast('burst',{...repeat,chain:'MultipleOrgasms'}),'certain');
  assert.equal(forecast('burst',{...repeat,chain:'MultipleOrgasms',mayRelease:true}),'possible');
});

test('unknown text retains the fallback, disabled and inactive rules never reserve space',()=>{
  const next={first:false,flash:4,rank:2,stored:false,mayRelease:false};
  const plan={...quoteRules,peak:['heart','milk','honey'],levels:{...quoteRules.levels,peak:[[],['heart'],['milk'],[],[]]},
    style:[{enabled:false,when:[],out:'milk'},{enabled:true,when:[],out:'pulse'},
      {enabled:true,when:[['contains','=','word']],out:'honey'}]};
  const predict=createPeakForecast(plan);
  assert.equal(predict('pulse',next),'none');
  assert.equal(predict('honey',next),'possible');
  assert.equal(predict('heart',next),'possible');
  assert.equal(predict('milk',next),'none');
  assert.equal(predict('milk',{...next,flash:3}),'possible');
});

function setup(vertical=true){
  const stage={portrait:'left',vertical,hand:5,log:{left:300,top:150,right:580,bottom:498}};
  const left={textureKey:'a',displayHeight:600,epPoints:{M:{x:.32,y:.2},B1:{x:.26,y:.36},B2:{x:.38,y:.36},V:{x:.32,y:.64}}};
  const right={...left,offsetX:100};
  const context={scale(){},save(){},restore(){},clearRect(){this.stack=[]},translate(){},
    drawImage(canvas){this.stack.push(canvas.text)}};
  let shutdown;
  const scene={
    events:{once(name,fn){shutdown=fn}},
    textures:{exists:()=>true,get:()=>({getSourceImage:()=>({})}),getFrame:()=>({realWidth:300,realHeight:600}),
      createCanvas:key=>({context:{...context},uploads:0,refresh(){this.uploads++},key}),remove(){}},
    add:{image:()=>({setOrigin(){return this},setScale(){return this},setDepth(d){this.depth=d;return this},
      setVisible(v){this.visible=v;return this},setAlpha(a){this.alpha=a;return this}})}
  };
  const ui=new AutomaticReactions(scene,{left,right},()=>({...stage}),160,220);
  const show=(text,flash=null,bubble='cloud',forecast=[],chance='none')=>ui.show({speech:true,bubble,text},flash,forecast,false,chance);
  return {ui,show,stage,shutdown};
}

for(const vertical of [true,false]) test('live quote layout, joins and layer changes, vertical='+vertical,()=>{
  const {ui,show,shutdown}=setup(vertical);
  show('one',null,'cloud',['right'],'certain');
  ui.update(80,false);
  const front=ui.planes.get(false);
  assert.equal(front.image.visible,true);
  assert.equal(front.texture.context.last.shape.transparency,config.transparent);
  assert.equal(front.texture.context.last.shape.textTransparency,0);
  assert.equal(front.texture.context.last.format.vertical,vertical);
  const first=ui.cues[0],point=positionAt(first.path,ui.now,config.moveMs);
  assert.ok(accepts(point,first.size,[ui.current,ui.guard('right')],ui.options));
  assert.equal(ui.options.intersectBody??false,!vertical);
  ui.beginPeak();
  assert.equal(ui.hideHover,true);
  show('two',5);
  ui.update(100,false);
  assert.equal(ui.cues.length,1);
  assert.equal(front.texture.context.last.format.link,'two');
  assert.equal(front.texture.context.last.format.joinDelay,80);
  const pair=ui.cues[0],center=positionAt(pair.path,ui.now,config.moveMs);
  const [dx,dy]=pair.size.lobes[0];
  assert.equal(pair.path.length,1);
  assert.ok(Math.hypot(center.x+dx-point.x,center.y+dy-point.y)<1e-6);
  show('third',1);
  show('batch',0);
  ui.finishBatch();
  ui.update(100,false);
  assert.equal(ui.cues.length,3);
  assert.equal(ui.cues[1].behind,false);
  assert.equal(ui.cues[2].behind,true);
  assert.ok(ui.planes.get(true).image.depth<0 && front.image.depth>0);
  ui.endHit();
  assert.equal(ui.hideHover,false);
  ui.fade();
  ui.update(80,false);
  show('blocked');
  assert.equal(ui.cues.length,3);
  for(const {image} of ui.planes.values())assert.equal(image.alpha,.5);
  ui.update(81,false);
  assert.equal(ui.cues.length,0);
  shutdown();
  assert.equal(ui.planes.size,0);
});

for(const vertical of [true,false])test('unexpected length keeps the visible original and places the second independently, vertical='+vertical,()=>{
  const {ui,show}=setup(vertical);
  show('single',null,'heart',[],'possible');
  ui.update(100,false);
  const original=ui.cues[0],path=structuredClone(original.path);
  assert.equal(ui.planes.get(false).texture.context.last.text,'single');
  show('oversize',5,'heart');
  ui.update(200,false);
  assert.equal(ui.cues.length,2);
  assert.equal(ui.cues[0],original);
  assert.deepEqual(original.path,path);
  assert.equal(original.link,undefined);
  assert.equal(ui.cues[1].step.line.text,'oversize');
});

test('only late repeats are cached, with the higher detail kept across a join',()=>{
  const {ui,show}=setup();
  for(const [flash,first,light] of [[null,false,false],[1,true,false],[5,true,false],[3,false,false],[2,false,true],[1,false,true],[0,false,true]]){
    ui.show({speech:true,bubble:'cloud',text:'quote'},flash,[],first);
    ui.finishBatch();
    ui.update(80,false);
    const cue=ui.cues[0];
    assert.equal(!!cue.frame,light);
    const ctx=cue.frame?.ctx??ui.planes.get(false).texture.context;
    assert.equal(ctx.last.format.light,light);
    assert.equal(ctx.last.format.automatic,true);
    ui.clear();
  }
  for(const [a,b] of [[3,2],[1,null],[2,1]]){
    show('one',a,'cloud',[],'certain');
    ui.update(80,false);
    show('two',b);
    ui.update(80,false);
    assert.equal(ui.cues.length,1);
    assert.equal(!!ui.cues[0].frame,a===2);
    ui.clear();
  }
});

test('batch singles animate from one raster, late repeats reuse settled ink through exit',()=>{
  const {ui,show}=setup();
  for(const flash of [0,2]){
    show('line',flash);
    ui.finishBatch();
    ui.update(100,false);
    const frame=ui.cues[0].frame;
    const before=frame.ctx.canvas.draws;
    for(let i=0;i<15;i++)ui.update(100,false);
    const settled=frame.ctx.canvas.draws;
    assert.equal(before===settled,flash===0);
    const plane=ui.planes.get(flash===0);
    const uploads=plane.texture.uploads;
    ui.update(100,false);
    assert.equal(plane.texture.uploads,uploads);
    ui.update(config.hold-1600,false);
    assert.ok(plane.texture.uploads>uploads);
    assert.equal(frame.ctx.canvas.draws,settled);
    assert.ok(ui.planes.get(flash===0).image.visible);
    ui.update(250,false);
    assert.ok(!ui.planes.get(flash===0).image.visible);
  }
});

test('near expiry keeps its position and rewind clears all layers',()=>{
  const {ui,show,stage}=setup();
  show('short');
  ui.update(config.hold-300,false);
  stage.portrait='right';
  ui.update(50,false);
  assert.equal(ui.cues[0].path.length,1);
  ui.update(500,false);
  assert.equal(ui.cues.length,0);
  show('again');
  ui.update(60,false);
  assert.ok(ui.planes.get(false).image.visible);
  ui.update(1,true);
  assert.equal(ui.cues.length,0);
  assert.equal(ui.planes.get(false).image.visible,false);
});

test('dense batch reuses completed frames, keeps every line in order and frees buffers',()=>{
  const {ui,show,shutdown}=setup();
  const frames=new Set(), displayed=new Set();
  let uncached=0;
  for(let i=0;i<360;i++){
    if(i%6===0)show('line'+i,0,i%12?'heart':'milk');
    if(i===354)ui.endHit();
    ui.update(1000/60,false);
    for(const cue of ui.cues){
      frames.add(cue.frame);
      const age=ui.now-cue.start;
      if(age>=cue.art.wait && ui.now<cue.end+cue.art.exitMs)uncached++;
    }
    const stack=ui.planes.get(true)?.texture.context.stack??[];
    assert.equal(new Set(stack).size,stack.length);
    for(const text of stack)displayed.add(text);
    assert.deepEqual(stack,[...stack].sort((a,b)=>Number(a.slice(4))-Number(b.slice(4))));
  }
  assert.equal(displayed.size,60);
  const draws=[...frames].reduce((n,f)=>n+f.ctx.canvas.draws,0);
  assert.ok(draws<=displayed.size,JSON.stringify({draws,uncached}));
  assert.ok(draws<uncached*.02,JSON.stringify({draws,uncached}));
  assert.ok(ui.planes.get(true).texture.uploads<210);
  assert.ok(frames.size<32);
  ui.update(config.hold+300,false);
  assert.ok(!ui.planes.get(true).image.visible);
  assert.ok(ui.freeFrames.length<=3);
  shutdown();
  assert.equal(ui.freeFrames.length,0);
});

for(const vertical of [true,false]) test('batch reserves both lobes in one search before painting, vertical='+vertical,()=>{
  const {ui,show}=setup(vertical);
  const place=ui.place.bind(ui);
  let probes=0;
  ui.place=(...args)=>{probes++;return place(...args)};
  show('first',0);
  ui.update(300,false);
  assert.equal(ui.cues.length,0);
  assert.equal(probes,0);
  show('second',0);
  assert.equal(ui.cues.length,1);
  const [cue]=ui.cues,origin=cue.path[0].point;
  assert.equal(cue.size.lobes.length,2);
  assert.ok(accepts(origin,cue.size,[ui.current],ui.options,true));
  ui.update(80,false);
  const first=cue.frame.ctx.last;
  assert.equal(first.format.link,'second');
  assert.ok(first.ms<first.format.joinDelay);
  ui.update(200,false);
  assert.ok(cue.frame.ctx.last.ms>first.format.joinDelay+35);
  assert.equal(positionAt(cue.path,ui.now,config.moveMs),origin);
  assert.equal(cue.path.length,1);
  assert.equal(probes,1);
  ui.endHit();
  assert.equal(ui.cues.length,1);
});

test('unplaceable pair falls back to separate lines and the final single flushes once',()=>{
  const {ui,show}=setup();
  const place=ui.place.bind(ui);
  ui.place=(cue,...args)=>cue.link?null:place(cue,...args);
  show('new',0);
  show('separate',0);
  ui.finishBatch();
  ui.endHit();
  ui.update(100,false);
  assert.deepEqual(ui.planes.get(true).texture.context.stack,['new','separate']);
  assert.notEqual(ui.cues[0].frame,ui.cues[1].frame);
  assert.equal(ui.cues[0].frame.ctx.last.format.link,undefined);
});

test('batch queue ends on defeat, skip, hidden UI, clear or change of hit',()=>{
  const {ui,show}=setup();
  for(const stop of [()=>ui.fade(),()=>ui.endHit(true),()=>ui.update(35,true),()=>ui.clear()]){
    show('pending',0);
    stop();
    ui.endHit();
    assert.equal(ui.cues.length,0);
  }
  show('last',0);
  ui.endHit();
  show('other hit',0);
  ui.endHit();
  assert.deepEqual(ui.cues.map(c=>c.step.line.text),['last','other hit']);
  assert.ok(ui.cues.every(c=>!c.link));
});
