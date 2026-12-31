import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {defaults} from '../tools/map-simulator/graph.mjs';
import {gameData,loadModule} from '../tools/map-simulator/build.mjs';
import {themes,offset,stageThemes} from '../tools/map-simulator/prison-art.mjs';
import {chooseCues,cueTypes,cueWeights} from '../tools/map-simulator/encounter-cues.mjs';
const {createRun,battleSample,mixedSample}=await loadModule('simulation.mjs');
const {snapshot}=await loadModule('projection.mjs');
const {layout,landscape}=await loadModule('stage.mjs');
const {tracks,scrollFrame}=await loadModule('scroll-route.mjs');
const {badges}=await loadModule('hud.mjs');
const game=await gameData();
const config={...defaults,...battleSample.settings};
function sample(){
  const run=createRun(config,battleSample.seed,game);
  assert.ok(run.act('1-0')&&run.act('win'));
  return run;
}
test('three single opponents are actual seeded rolls, not decorations',()=>{
  const run=sample(),before=structuredClone(run.s);
  const view=snapshot(run,config);
  assert.deepEqual(view.options.map(t=>t.enemies),[['aphrodisiacSlime'],['slime'],['grunt']]);
  assert.deepEqual(run.s,before);
  for(const mode of Object.keys(themes)){
    const art=landscape(layout(mode,view));
    assert.doesNotMatch(art,/foe-|aphrodisiacSlime|grunt/);
    for(const t of view.options)assert.ok(art.includes('href="#cue-'+t.cues[0].key+'"'));
  }
  for(const t of view.options){
    run.act(t.id);
    assert.deepEqual(run.s.fight.ids,t.enemies);
    run.undo();
  }
  for(const key of ['kindSight','dangerSight']){
    assert.ok(snapshot(run,{...config,[key]:0}).options.every(t=>!t.enemies.length&&!t.cues.length));
  }
});
test('cavern has only projected bars and torch pools, while the castle keeps its cages',()=>{
  const view=snapshot(sample(),defaults);
  const art=mode=>landscape(layout(mode,view));
  const cave=art('cave'),castle=art('gallows');
  assert.deepEqual(themes.cave.stone,{road:1,floor:2,depth:2});
  assert.match(cave,/id="pavers"/);
  assert.match(cave,/id="tile-ledge"/);
  assert.match(cave,/id="basalt" width="960" height="720"/);
  assert.match(cave,/data-scroll="34" data-period="1920"/);
  assert.equal(cave.match(/url\(#bar-light\)/g).length,2);
  assert.equal(cave.match(/url\(#firelight\)/g).length,2);
  assert.doesNotMatch(cave,/tile-(cages|hooks|bridge)/);
  assert.match(castle,/id="tile-cages"/);
  assert.match(castle,/id="tile-hooks"/);
  for(const other of [castle,art('flood')])assert.doesNotMatch(other,/stone-atlas|firelight|bar-light/);
});
test('mixed sample layers the two stains beneath one blade and preserves the real roll',()=>{
  const c={...defaults,...mixedSample.settings};
  const run=createRun(c,mixedSample.seed,game);
  run.act('1-0');run.act('win');
  const before=structuredClone(run.s);
  const view=snapshot(run,c),middle=view.options[1];
  assert.deepEqual(view.options.map(t=>t.cues.map(cue=>cueTypes[cue.key].slot)),[
    ['blue','pink'],['blue','pink','blade'],['pink','blade']
  ]);
  assert.equal(stageThemes[1],'cave');
  assert.equal(stageThemes[2],'flood');
  assert.equal(middle.risk,6);
  assert.equal(middle.cues[0].x,-middle.cues[1].x);
  assert.deepEqual(snapshot(run,c).options,view.options);
  for(const theme of Object.values(stageThemes)){
    const svg=landscape(layout(theme,view));
    const group=svg.split('data-place="'+middle.id+'"')[1].split('data-place=')[0];
    for(const {key} of middle.cues)assert.ok(group.includes('href="#cue-'+key+'"'));
  }
  assert.ok(snapshot(run,c,false,{}).options.every(t=>!t.cues.length));
  assert.deepEqual(before,run.s);
  run.act(middle.id);
  assert.deepEqual(run.s.fight.ids,middle.enemies);
  run.undo();
  assert.deepEqual(snapshot(run,c),view);
});
test('cue selection is independent of enemy ordering, multiplicity and other enemy weights',()=>{
  const ids=['slime','grunt','aphrodisiacSlime'];
  const seen=new Set();
  for(let i=0;i<120;i++){
    const seed='node-'+i,group=chooseCues(ids,seed);
    assert.deepEqual(chooseCues(['grunt','grunt','slime','aphrodisiacSlime'],seed),group);
    const changed=chooseCues(ids,seed,{...cueWeights,grunt:{sword:0,banner:1}});
    assert.equal(changed[2].key,'banner');
    assert.deepEqual(changed.slice(0,2),group.slice(0,2));
    group.forEach(cue=>seen.add(cue.key));
  }
  const colony=chooseCues(['slimeColony'],'stage');
  assert.deepEqual(colony.map(c=>c.key),['cluster']);
  assert.deepEqual(new Set([...seen,colony[0].key]),new Set(Object.keys(cueTypes)));
  assert.deepEqual(chooseCues(['newEnemy'],'stage'),[]);
  assert.equal(chooseCues(['slime','slimeColony'],'stage').length,2);
  assert.deepEqual(chooseCues(['slime'],'stage',{slime:{sword:1}}),[]);
});
test('common nodes keep one continuous trajectory, all road endpoints stay attached and every plane wraps',()=>{
  const run=sample(),view=snapshot(run,config);
  for(const move of view.options){
    run.act(move.id);
    for(const [mode,theme] of Object.entries(themes)){
      const before=layout(mode,view),after=layout(mode,snapshot(run,config));
      const paths=tracks(before,after);
      assert.equal(paths.length,new Set(paths.map(n=>n.id)).size);
      const start=scrollFrame(paths,before,after,0),end=scrollFrame(paths,before,after,1);
      const near=(a,b)=>assert.ok(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<1e-6);
      for(const [id,p] of Object.entries(before.pos))near(p,start.pos[id]);
      for(const [id,p] of Object.entries(after.pos))near(p,end.pos[id]);
      near(before.pos[view.origin],start.actor);near(after.pos[move.id],end.actor);
      assert.equal(start.walk,0);
      assert.equal(end.walk,1);
      let prev=start;
      for(let i=1;i<=90;i++){
        const next=scrollFrame(paths,before,after,i/90);
        assert.ok(next.walk>=prev.walk&&next.walk<=1);
        if(i/90>=.84)near(next.actor,next.pos[move.id]);
        for(const e of [...before.roads,...after.roads])assert.ok(next.pos[e.from]&&next.pos[e.to]);
        for(const {id} of paths)assert.ok(Math.hypot(next.pos[id].x-prev.pos[id].x,next.pos[id].y-prev.pos[id].y)<24);
        assert.ok(Math.abs(next.actor.y-prev.actor.y)<20);
        prev=next;
      }
      for(const [,speed] of theme.planes)for(let d=0;d<20;d++){
        assert.ok((offset(d,speed)-speed-offset(d+1,speed))%960===0);
      }
    }
    run.undo();
  }
});
test('battle preview respects the last resolved team and rerolls no game state',()=>{
  for(let i=0;i<80;i++){
    const run=createRun(defaults,'team-'+i,game);
    for(let j=0;j<100&&run.s.phase!=='clear';j++){
      const before=snapshot(run,defaults);
      const {id}=run.actions().find(a=>!a.disabled);
      const t=before.byId[id];
      const roll=t?.type==='battle'?run.opponents(run.maps[run.s.key].nodes[id]):null;
      assert.ok(run.act(id));
      if(t?.type==='battle'){
        assert.deepEqual(run.s.fight.ids,roll);
        assert.ok(t.enemies.every(enemy=>roll.includes(enemy)));
        assert.ok(t.enemies.every(id=>cueWeights[id]));
        const forecast=snapshot(run,defaults).options;
        run.act('win');
        assert.deepEqual(snapshot(run,defaults).options,forecast);
      }
    }
  }
});
test('all HUD samples resolve and wrap before the settings button',async()=>{
  const html=badges('Relic',32)+badges('Status',16);
  const images=Array.from(html.matchAll(/left:([\d.]+)px;top:([\d.]+)px;width:([\d.]+)px;[^>]*src="([^"]+)"/g));
  assert.equal(images.length,48);
  for(const [,x,,size,path] of images){
    assert.ok(+x+(+size)<1170);
    await access(new URL('../docs/outputs/'+path,import.meta.url));
  }
});
