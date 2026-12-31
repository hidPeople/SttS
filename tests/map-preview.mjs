import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,generate} from '../tools/map-simulator/graph.mjs';
import {gameData,loadModule} from '../tools/map-simulator/build.mjs';
const {snapshot,surveyView}=await loadModule('projection.mjs');
const {createRun,mergeSample,partialSample}=await loadModule('simulation.mjs');
const {surveyPlan,cameraFrame,extraRows}=await loadModule('survey.mjs');
const {layout,landscape}=await loadModule('stage.mjs');
const game=await gameData();
function stats(config){
  let exits=0,long=0;
  for(let i=0;i<1000;i++){
    const g=generate(config,String(i)),forced={},mass={};
    for(const row of g.rows)for(const n of row){
      const ids=n.parents;
      mass[n.id]=ids.length?ids.reduce((sum,id)=>sum+mass[id]/g.nodes[id].edges.length,0):1;
      const mid=n.d>0&&n.d<g.depth-2;
      if(mid)exits+=mass[n.id]*n.edges.length;
      forced[n.id]=mid&&n.edges.length===1?1+Math.max(...ids.map(id=>forced[id])):0;
      if(n.i){
        const prev=row[n.i-1];
        assert.ok(!n.edges.length||g.nodes[prev.edges.at(-1).to].i<=g.nodes[n.edges[0].to].i);
      }
    }
    if(Math.max(...Object.values(forced))>=4)long++;
  }
  return {long,mean:exits/1000/(config.depth-3)};
}
test('extra branches reduce long corridors without crossing other routes',()=>{
  const a=stats({...defaults,branchHelp:0}),b=stats(defaults);
  assert.ok(b.mean>a.mean+.15);
  assert.ok(b.long<a.long/2);
  console.log('1000 seeds',a,b);
});
test('traces never lose a known enemy through side defeat, return, skipped gate and undo',()=>{
  let returns=0,spurs=0,seen=0,far=0;
  for(let i=0;i<75;i++){
    const c={...defaults,subBoss:i%2===1,mode:['node','attach','mixed'][i%3]};
    const r=createRun(c,'scout-'+i,game),reference=new Map();
    for(let j=0;j<120&&r.s.phase!=='clear';j++){
      const state=structuredClone(r.s),key=r.s.key,g=r.maps[key];
      const v=snapshot(r,c,false,undefined,Infinity);
      assert.equal(v.tiles.at(-1).layer,g.depth-v.now);
      assert.deepEqual(r.s,state);
      const normal=snapshot(r,c);
      for(const t of v.tiles){
        for(const feed of t.feeds){
          assert.ok(!v.byId[feed.from]&&g.nodes[t.id].parents.includes(feed.from));
          assert.ok(Number.isFinite(feed.delta)&&feed.delta!==0);
          spurs++;
        }
        if(!t.layer||t.type!=='battle')continue;
        const id=key+'/'+t.id;
        const earlier=reference.get(id)??[];
        if(earlier.length===t.cues.length)assert.deepEqual(t.cues,earlier);
        else for(const cue of earlier)assert.ok(t.cues.some(c=>c.key===cue.key));
        if(t.layer===1&&r.s.phase==='move'){
          assert.ok(t.cues.length);
          assert.deepEqual(new Set(t.enemies),new Set(r.opponents(g.nodes[t.id])));
        }
        reference.set(id,t.cues);
        if(t.layer<=3)assert.deepEqual(normal.byId[t.id].cues,t.cues);
        if(t.layer>1&&t.cues.length)far++;
      }
      const options=r.actions().filter(a=>!a.disabled);
      const id=r.s.phase==='move'?options[(i+j)%options.length].id:
        r.s.phase==='fight'&&key!=='main'&&i%2?'lose':
        r.s.phase==='lost'?'escape':r.s.phase==='gate'&&i%4===0?'decline':options[0].id;
      assert.ok(r.act(id));
      if(key!=='main'&&r.s.key==='main')returns++;
      if(v.byId[id]?.type==='battle'){
        seen++;
        assert.ok(v.byId[id].enemies.every(enemy=>r.s.fight.ids.includes(enemy)));
        r.undo();assert.deepEqual(snapshot(r,c),normal);assert.ok(r.act(id));
      }
    }
  }
  assert.ok(returns>0&&far>0&&spurs>0&&seen>300);
});
test('partial traces gain the missing enemy without rerolling the shared sword',()=>{
  const c={...defaults,...partialSample.settings},r=createRun(c,partialSample.seed,game);
  r.act('1-0');r.act('win');
  const before=snapshot(r,c).byId['3-1'];
  assert.deepEqual(before.enemies,['grunt']);
  for(const [id,other] of [['2-0','aphrodisiacSlime'],['2-1','slime']]){
    assert.ok(r.act(id));
    const tile=snapshot(r,c).byId['3-1'];
    assert.deepEqual(new Set(tile.enemies),new Set(['grunt',other]));
    assert.equal(tile.cues.length,2);
    assert.deepEqual(tile.cues[1],before.cues[0]);
    r.act('win');r.act('3-1');
    assert.deepEqual(new Set(r.s.fight.ids),new Set(tile.enemies));
    r.undo();r.undo();r.undo();
    assert.deepEqual(snapshot(r,c).byId['3-1'],before);
  }
});
test('look back to the start, distinguishing the two incoming roads of a merge and respecting fog',()=>{
  const c={...defaults,...partialSample.settings},r=createRun(c,partialSample.seed,game);
  for(const id of ['1-0','win','2-0','win','3-1','win'])assert.ok(r.act(id));
  const before=structuredClone(r.s),v=surveyView(r,c);
  assert.equal(v.byId['2-0'].history,'taken');
  assert.equal(v.byId['2-1'].history,'skipped');
  const incoming=v.paths.filter(e=>e.to===v.origin);
  assert.equal(incoming.length,2);
  assert.equal(incoming.find(e=>e.from==='2-0').history,'taken');
  assert.equal(incoming.find(e=>e.from==='2-1').history,'skipped');
  assert.ok(v.byId['2-1'].cues.length);
  const fog=surveyView(r,{...c,layoutSight:1,kindSight:0});
  assert.equal(fog.byId['2-0'].type,'battle');
  assert.equal(fog.byId['2-1'].type,'hidden');
  assert.deepEqual(fog.byId['2-1'].cues,[]);
  assert.ok(!fog.byId['3-2']);
  for(const mode of ['side','gallows','flood']){
    const plan=surveyPlan(mode,v),svg=extraRows(plan,true);
    assert.match(svg,/data-history="skipped"/);
    assert.match(svg,/data-history="skipped"[^>]*mask="url\(#past-road\)"/);
    assert.doesNotMatch(svg,/data-history="taken"[^>]*mask=/);
    assert.match(svg,/data-history="taken"/);
    assert.doesNotMatch(svg,/NaN|undefined|Infinity|<button/);
    assert.equal(cameraFrame(plan,plan.min-100).travel,-v.now);
    assert.equal(cameraFrame(plan,plan.min).pos['0-0'].x,210);
    let prev=cameraFrame(plan,0);
    for(let dx=-8;dx>=plan.min;dx-=8){
      const frame=cameraFrame(plan,dx);
      for(const {id} of v.tiles){
        const a=frame.pos[id],b=prev.pos[id];
        assert.ok(a.x>=b.x&&Math.hypot(a.x-b.x,a.y-b.y)<11&&Math.abs(a.s-b.s)<.02);
      }
      prev=frame;
    }
    const normal=layout(mode,snapshot(r,c));
    const home=cameraFrame(plan,0);
    for(const [id,p] of Object.entries(normal.pos))assert.deepEqual(home.pos[id],p);
  }
  assert.deepEqual(r.s,before);
  assert.deepEqual(v.options,snapshot(r,c,false,undefined,Infinity).options);
  assert.ok(r.act(v.options[0].id));
});
test('crossed swords resolve at the fork, before arrival, and undo reopens both outcomes',()=>{
  const r=createRun(defaults,mergeSample.seed,game);
  r.act('1-0');r.act('win');
  const v=snapshot(r,defaults);
  assert.equal(v.byId['3-1'].type,'battle');
  assert.deepEqual(v.byId['3-1'].cues,[]);
  for(const [id,action,enemy] of [['2-0','win','grunt'],['2-1','pass','slime']]){
    assert.ok(r.act(id));
    const t=snapshot(r,defaults).byId['3-1'];
    assert.deepEqual(t.enemies,[enemy]);
    assert.ok(t.cues.length);
    assert.equal(snapshot(r,{...defaults,cueSight:0}).byId['3-1'].cues.length,0);
    assert.ok(r.act(action));
    assert.deepEqual(snapshot(r,defaults).byId['3-1'].cues,t.cues);
    assert.ok(r.act('3-1'));
    assert.deepEqual([...new Set(r.s.fight.ids)],[enemy]);
    r.undo();r.undo();r.undo();
    assert.deepEqual(snapshot(r,defaults),v);
  }
});
test('camera obeys fog and extends only distant rows, without duplicating normal stage pieces',()=>{
  const r=createRun(defaults,'0059',game);
  r.act('1-0');r.act('win');r.act('2-2');r.act('pass');
  const v=snapshot(r,{...defaults,layoutSight:5,cueSight:1},false,undefined,Infinity);
  assert.equal(v.tiles.at(-1).layer,5);
  assert.ok(v.tiles.every(t=>t.layer<=1||!t.cues.length));
  const plan=surveyPlan('gallows',v);
  assert.ok(plan.max>0);
  const svg=extraRows(plan);
  assert.doesNotMatch(svg,/NaN|undefined|Infinity|<button/);
  for(const t of v.tiles)assert.equal(svg.includes('data-place="'+t.id+'"'),t.layer>3);
  assert.doesNotMatch(svg,/href="#cue-/);
  assert.match(landscape(layout('gallows',snapshot(r,defaults))),/data-incoming=/);
  assert.ok(v.options.every(t=>r.actions().some(a=>t.id===a.id)));
});
test('camera tracks the same nodes continuously to the foreground and back without moving the player',()=>{
  for(const mode of ['side','cells','gallows','flood']){
    const r=createRun({...defaults,width:6},'0059',game);
    r.act('1-0');r.act('win');
    const state=structuredClone(r.s),view=snapshot(r,defaults,false,undefined,Infinity);
    const plan=surveyPlan(mode,view),normal=layout(mode,snapshot(r,defaults));
    const start=cameraFrame(plan,0);
    for(const [id,p] of Object.entries(normal.pos))assert.deepEqual(start.pos[id],p);
    const end=cameraFrame(plan,plan.max+100);
    const final=view.tiles.at(-1);
    assert.equal(end.travel,final.layer-1);
    assert.equal(end.pos[final.id].x,628);
    assert.ok(end.pos[final.id].s>start.pos[final.id].s);
    let prev=start;
    for(let dx=8;dx<=plan.max;dx+=8){
      const {pos,travel}=cameraFrame(plan,dx);
      for(const {id} of view.tiles){
        const a=pos[id],b=prev.pos[id];
        assert.ok(a.x<=b.x&&Math.hypot(a.x-b.x,a.y-b.y)<10&&Math.abs(a.s-b.s)<.02);
      }
      prev={pos,travel};
    }
    assert.deepEqual(cameraFrame(plan,-100),start);
    assert.deepEqual(r.s,state);
    assert.ok(r.act(view.options[0].id));
  }
});
