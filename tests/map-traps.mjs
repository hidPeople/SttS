import test from 'node:test';
import {snapshot} from '../src/map/projection.mjs';
import {poolDepth,poolPaths,tileDepth,trapSurface,waterClip,surfaceMotion} from '../src/map/trap-surface.mjs';
import {curve,along} from '../src/map/road-curve.mjs';
import {travelClock,scrollRoute} from '../src/map/scroll-route.mjs';
import {trapStop,releasePose,holdPose,waitAtTrap} from '../src/map/trap-motion.mjs';
import assert from 'node:assert/strict';
import {trapPose,arrival,departure,duration,scale} from '../src/map/trap-pose.mjs';
import {unit,resting} from '../src/map/walker/sequence.mjs';
import {transforms} from '../src/map/walker/rig.mjs';

test('trap art only marks the next roads and destinations, even without name labels',()=>{
  const nodes={
    a:{id:'a',d:0,kind:'start',edges:[{to:'b',trap:'pool'}],parents:[]},
    b:{id:'b',d:1,kind:'trap',trap:'mist',edges:[{to:'c',trap:'needle'}],parents:['a']},
    c:{id:'c',d:2,kind:'trap',trap:'pool',edges:[],parents:['b']}
  };
  const s={path:['a'],key:'main',log:[],visited:{}};
  const c={layoutSight:3,kindSight:3,roadSight:3,revealTrap:false,
    traps:{pool:{animation:'pool'},mist:{animation:'mist'},needle:{animation:'vine'}}};
  const take=()=>snapshot({s,here:()=>nodes[s.path.at(-1)],maps:{main:{nodes}}},c);
  const before=take();
  assert.deepEqual(before.paths.map(e=>e.hazard),['pool',undefined]);
  assert.equal(before.byId.b.hazard,'mist');
  assert.equal(before.byId.b.trap,null);
  assert.equal(before.byId.c.hazard,undefined);
  s.path.push('b');
  const after=take();
  assert.equal(after.byId.b.hazard,undefined);
  assert.equal(after.paths[0].hazard,'vine');
  assert.equal(after.byId.c.hazard,'pool');
  assert.equal(trapSurface('none'),'');
});

test('the pool banks follow the paving and the local waterline follows its slope',()=>{
  for(const y of [222,466,588]){
    const arc=curve('side',{x:210,y:466},{x:628,y});
    const [bank]=poolPaths(arc);
    assert.ok(trapSurface('pool',arc).includes(bank));
    for(const p of [.25,.5,.75]){
      const foot={...along(arc,p),s:1.13};
      const clip=waterClip(arc,foot,482,scale);
      assert.match(clip,/ L0\.00 -40\.00 /);
      assert.doesNotMatch(clip,/NaN|Infinity/);
      assert.equal(poolPaths(arc)[0],bank);
    }
  }
  assert.deepEqual([0,.5,1].map(poolDepth),[0,1,0]);
});

// Run the actual animation callback: the movement clock alone cannot catch
// failures in the render path when two frames have the same progress.
test('repeated frames at a stop still draw the reaction and schedule arrival',()=>{
  const queue=[],frames=[];
  const el={dataset:{place:'b'},style:{},setAttribute(){},querySelector(){return null;},
    querySelectorAll(){return [];},after(){},append(){},replaceWith(){}};
  const world={...el,querySelector:()=>el,querySelectorAll:key=>key==='.place'?[el]:[]};
  const before={view:{origin:'a',byId:{b:{layer:1,route:['b']}}},
    pos:{a:{x:210,y:466,s:1},b:{x:628,y:405,s:1}}};
  const after={view:{origin:'b',byId:{}},pos:{b:before.pos.a}};
  const root={...el,displayed:before.view,querySelector:key=>key==='.world'?world:key==='.actor'?el:null,
    trapStops:[{at:.42,advance:()=>frames.length>=5,draw:(_a,_p,_c,_pose,t)=>{if(t===.42)frames.push(t);},
      walk(){},dispose(){}}]};
  const globals=['document','requestAnimationFrame'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  try{
    globalThis.document={createElementNS:()=>({firstElementChild:{...el,querySelector:()=>el}})};
    globalThis.requestAnimationFrame=fn=>queue.push(fn);
    let arrivals=0;
    scrollRoute(root,before,after,1,3,()=>arrivals++,{pageArt:()=>'',setFocus(){}});
    let time=performance.now();
    for(let i=0;i<100&&queue.length;i++)queue.shift()(time+=100);
    assert.ok(frames.length>=5);
    assert.equal(arrivals,1);
    assert.equal(queue.length,0);
  }finally{
    for(const [k,d] of globals)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];
  }
});

test('route particles and strands retain their animation phase through handoff',()=>{
  for(const kind of ['mist','vine']){
    const svg=trapSurface(kind);
    const key=kind==='mist'?'jet':'strand';
    const numbers=Array.from(svg.matchAll(new RegExp('data-'+key+'="([0-9]+)"','g')),m=>+m[1]);
    assert.equal(numbers.length,kind==='mist'?24:8);
    const groups=numbers.map(i=>{
      const attrs={},path={setAttribute:(k,v)=>attrs[k]=v};
      return {...path,children:[path],attrs,dataset:{[key]:i}};
    });
    const surface={querySelectorAll:q=>q==='[data-'+key+']'?groups:[]};
    const draw=surfaceMotion(surface);
    draw(580);
    const first=JSON.stringify(groups.map(g=>g.attrs));
    surface.querySelectorAll=()=>[];
    surfaceMotion(surface)(580,30,0,110);
    assert.equal(JSON.stringify(groups.map(g=>g.attrs)),first);
    surfaceMotion(surface)(620,30,.8,110);
    assert.notEqual(JSON.stringify(groups.map(g=>g.attrs)),first);
  }
});

test('arrival posture survives idle and panning, and only departure plays the rise',()=>{
  assert.equal(tileDepth(0),1);
  assert.ok(tileDepth(95)>0&&tileDepth(95)<.5);
  assert.equal(tileDepth(145),0);
  for(const animation of ['vine','mist','pool']){
    const trap={animation,fallMs:230,sitMs:700,riseMs:750};
    let frame,point;
    const wait=waitAtTrap(trap,null,{x:210,y:466,s:1},{draw:(_t,f,p)=>{frame=f;point=p;}});
    wait.idle({x:70,y:360,s:.8},.7);
    wait.idle();
    assert.equal(point.x,70);
    assert.equal(frame.opacity,.7);
    assert.equal(frame.fold,animation==='vine'?1:0);
    assert.equal(frame.depth,animation==='pool'?1:0);
    assert.equal(frame.breath,animation==='mist');
    assert.equal(wait.prepare(400),animation==='vine'?0:400);
    const base={x:210,y:466,s:1};
    wait.walk({...base,s:1.13},base,resting(0),0,1000,false);
    if(animation==='vine')assert.ok(frame.fold>0&&frame.fold<1);
    assert.equal(wait.prepare(600),animation==='vine'?110:600);
    assert.equal(wait.walk({x:390,y:450,s:1.13},base,resting(0),.84,1600,false),true);
    assert.equal(frame.fold+frame.depth,0);
  }
});

test('a vine tile resolves after landing without consuming the next departure',async()=>{
  let hits=0;
  const stop=trapStop({animation:'vine',effect:{ep:6},holdMs:100,fallMs:230,sitMs:700,riseMs:750},
    async()=>{hits++;},true);
  assert.equal(stop.advance(0),false);
  await stop.finish();
  assert.equal(stop.advance(100),false);
  assert.equal(stop.advance(849),false);
  assert.equal(stop.advance(1),true);
  assert.equal(hits,1);
});

test('all trap poses can be sampled out of order and keep the reaction through arrival',()=>{
  const keys=Object.keys(transforms(resting(0))).sort();
  for(const kind of ['mist','pool','vine']){
    const end=arrival(kind),last=trapPose(kind,end);
    assert.equal(last.x,980);
    assert.equal(trapPose(kind,0).reaction,0);
    assert.equal(trapPose(kind,duration(kind)).reaction,0);
    for(let t=duration(kind);t>=0;t-=20){
      const {x,y,j,reaction}=trapPose(kind,t);
      assert.ok(Number.isFinite(x+y));
      assert.deepEqual(Object.keys(j).sort(),keys);
      assert.doesNotMatch(Object.values(j).join(' '),/NaN|Infinity|undefined/);
      if(t>=2200&&t<=end+300)assert.equal(reaction,1);
    }
    assert.deepEqual(last,trapPose(kind,end));
  }
});
test('mist keeps the far arm pinned and only brings the lower piece across',()=>{
  assert.equal(trapPose('mist',1600).front,false);
  for(let t=1750;t<arrival('mist');t+=10){
    const {j,front}=trapPose('mist',t);
    assert.match(j.farArm,/^translate\(59 -246\)/);
    assert.match(j.farHand,/^translate\(13 191\)/);
    assert.equal(j.back,j.torso);
    if(t>=3400)assert.ok(front);
  }
});
test('pool arm choices share the same waterline, legs and exit',()=>{
  assert.equal(trapPose('pool',3000).depth,1);
  assert.equal(trapPose('pool',5000).depth,0);
  for(const t of [1600,2600,4200,4850]){
    const a=trapPose('pool',t),b=trapPose('pool',t,'sweep');
    assert.deepEqual(a.legs,b.legs);
    assert.equal(a.y,b.y);
    assert.notEqual(a.j.nearArm,b.j.nearArm);
  }
});
test('vine lets go before impact, pauses on knees, then stands before walking',()=>{
  const at=t=>trapPose('vine',t);
  const hip=t=>{
    const {y,j}=at(t);
    return y+(Number(j.root.match(/875 ([^)]+)/)[1])-1460)*unit*scale;
  };
  assert.equal(at(3300).bind,1);
  assert.equal(at(3300).grimace,false);
  assert.equal(at(arrival('vine')).grimace,true);
  assert.equal(at(3670).bind,0);
  assert.ok(hip(3790)-hip(3670)>hip(3670)-hip(3550));
  for(const t of [3800,4210,4710])assert.equal(at(t).fold,1);
  assert.equal(at(departure('vine')).fold,0);
  assert.equal(at(departure('vine')).x,640);
});
test('pool contact is immediate and its short pause overlaps the notification',async()=>{
  let hits=0,notify;
  const stop=trapStop({animation:'pool',effect:{status:'Aphrodisiac'},holdMs:340},async()=>{
    hits++;
    await new Promise(resolve=>notify=resolve);
  });
  const time=travelClock(1500,[stop]);
  assert.ok(time(700)<.42);
  assert.equal(hits,0);
  assert.equal(time(200),.42);
  assert.equal(hits,1);
  assert.equal(time(339),.42);
  assert.equal(time(1),.42);
  assert.ok(time(10)>.42);
  notify();
  await stop.finish();
  assert.equal(hits,1);
});
test('a long peak delays release, then a destination trap still triggers exactly once',async()=>{
  const calls=[];
  let end;
  const trap={animation:'vine',effect:{ep:6},holdMs:1150};
  const road=trapStop(trap,async tremble=>{
    calls.push('road');
    tremble(1);
    await new Promise(resolve=>end=resolve);
  });
  const tile=trapStop({animation:'mist',effect:{status:'TurnedOn'},holdMs:1000},async()=>{calls.push('tile');},true);
  const time=travelClock(1350,[road,tile]);
  assert.equal(time(5000),.42);
  assert.equal(time(5000),.42);
  const held=holdPose(trap,5000);
  assert.equal(trapPose('vine',held).bind,1);
  assert.notEqual(trapPose('vine',held).j.head,trapPose('vine',held,'hug',{shake:1}).j.head);
  assert.deepEqual(calls,['road']);
  end();
  await road.finish();
  assert.equal(time(265),.42);
  assert.equal(trapPose('vine',releasePose(trap,265)).fold,1);
  assert.equal(time(925),.42);
  assert.equal(time(910),.42);
  assert.equal(time(5000),.84);
  await tile.finish();
  assert.equal(time(1000),.84);
  assert.equal(time(5000),1);
  assert.deepEqual(calls,['road','tile']);
});
test('falls and seated holds can be changed separately and disabled',()=>{
  assert.equal(releasePose({animation:'vine',fallMs:500,sitMs:700},520),3795);
  assert.equal(releasePose({animation:'vine',fallMs:500,sitMs:700},1220),4720);
  assert.equal(releasePose({animation:'vine',fallMs:0,sitMs:0,riseMs:0},160),5630);
  assert.equal(travelClock(1500,[])(2000),1);
});
