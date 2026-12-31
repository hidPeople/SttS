import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults as c, generate, routes, visible, reachable, sides} from '../tools/map-simulator/graph.mjs';
import {loadModule,gameData,page} from '../tools/map-simulator/build.mjs';
const {createRun}=await loadModule('simulation.mjs');
const game=await gameData();

test('standalone simulator embeds a single self-contained script & the actual enemy catalog',async()=>{
  const html=await page();
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  assert.doesNotThrow(()=>new Function(scripts[0][1]));
  assert.doesNotMatch(html,/<script src=|<link rel="stylesheet"|__GAME__/);
  assert.ok(game.enemies.every(e=>html.includes(e.name)));
  assert.ok(game.enemies.some(e=>e.id===game.boss[0]));
});

test('all routes obey depth, edge, battle and guaranteed gate constraints over 1000 seeds',()=>{
  for(let i=0;i<1000;i++){
    const cfg={...c,forks:i%3+1,width:i%6+1,mode:['node','attach','mixed'][i%3],branching:i%101};
    const g=generate(cfg,String(i)), all=Object.values(g.nodes), r=routes(g);
    assert.equal(reachable(g,'0-0').size,all.length);
    assert.equal(g.rows[1][0].kind,'battle');
    assert.deepEqual(g.rows.at(-2).map(n=>n.kind),['rest']);
    assert.deepEqual(g.rows.at(-1).map(n=>n.kind),['boss']);
    assert.equal(g.rows.at(-2)[0].edges[0].trap,undefined);
    assert.equal(r.gate[1],2);
    assert.ok(r.battle[0]>=cfg.minimum);
    const gates=all.filter(n=>n.gate);
    assert.equal(gates.length,2);
    assert.notEqual(gates[0].gate,gates[1].gate);
    assert.ok(gates[1].d-gates[0].d>=cfg.gap);
    const streak={};
    for(const n of all){
      assert.equal(!n.edges.length,n.d===g.depth);
      assert.equal(!n.parents.length,n.d===0);
      assert.ok(n.edges.length<=cfg.forks&&n.parents.length<=cfg.forks);
      assert.ok(g.rows[n.d].length<=cfg.width);
      streak[n.id]=n.kind==='battle'?1+Math.max(0,...n.parents.map(k=>streak[k])):0;
      assert.ok(streak[n.id]<=cfg.streak);
      if(n.threat) assert.ok(n.threat>=c.low&&n.threat<=c.high);
      for(const e of n.edges){
        const next=g.nodes[e.to];
        assert.equal(next.d,n.d+1);
        assert.ok(next.parents.includes(n.id));
        if(e.trap) {
          assert.ok(!n.trap&&!next.trap);
          assert.ok(!next.edges.some(f=>f.trap));
        }
      }
    }
  }
});
test('visibility only changes disclosed information, not the generated map',()=>{
  const fog={...c,layoutSight:2,kindSight:1,dangerSight:0,gateSight:0,roadSight:1};
  const g=generate(c,'0059');
  assert.deepEqual(generate(fog,'0059'),g);
  const gate=g.rows[2].find(n=>n.gate);
  assert.equal(visible(gate,0,fog).gate,false);
  assert.equal(visible(gate,2,fog).gate,true);
  assert.equal(visible(gate,0,fog,true).gate,true);
  assert.equal(visible(g.rows[3][0],0,fog).layout,false);
  assert.equal(visible(g.rows[2][0],0,fog).type,false);
  assert.equal(visible(g.rows[2][0],0,fog).road,false);
  assert.equal(visible(g.rows[1][0],0,fog).risk,false);
  assert.equal(visible(g.rows[1][0],0,fog).type,true);
});
test('conflicting settings fail before play instead of silently removing entrances',()=>{
  assert.throws(()=>generate({...c,gateFrom:9},'a'),/入口/);
  assert.throws(()=>generate({...c,sidePool:['pit']},'a'),/種類/);
  assert.throws(()=>generate({...c,low:5,high:3},'a'),/危険度/);
  assert.throws(()=>generate({...c,minimum:16},'a'),/最低戦闘/);
  assert.throws(()=>generate({...c,streak:1,battle:100,rest:0,event:0,trap:0},'a'),/連戦/);
});
function act(r,id){
  assert.ok(r.act(id),r.s.phase+' cannot use '+id);
}
function until(r,phase){
  for(let i=0;r.s.phase!==phase;i++){
    assert.ok(i<150 && r.actions().length>0,'unreachable '+phase);
    if(r.s.phase==='move') {
      const g=r.maps[r.s.key];
      const best=r.actions().sort((a,b)=>routes(g,b.id).gate[1]-routes(g,a.id).gate[1])[0];
      act(r,best.id);
    }else act(r,r.actions().find(a=>!a.disabled).id);
  }
}
test('moves resolve the trap once, preserve a retry and restore on undo',()=>{
  const r=createRun({...c,road:100},'x',game);
  const initial=structuredClone(r.s);
  act(r,'1-0');
  assert.equal(r.s.log.filter(t=>t.includes('道中の罠')).length,1);
  const fight=structuredClone(r.s);
  act(r,'lose');act(r,'retry');
  assert.deepEqual(r.s.fight,fight.fight);
  assert.equal(r.s.hp,fight.hp);
  assert.equal(r.s.log.filter(t=>t.includes('道中の罠')).length,1);
  r.undo();r.undo();r.undo();
  assert.deepEqual(r.s,initial);
  act(r,'1-0');
  assert.deepEqual(r.s,fight);
  act(r,'lose');act(r,'escape');
  assert.equal(r.s.hp,Math.ceil(game.maxHp/2));
  assert.equal(r.s.loot,0);
  assert.equal(r.s.phase,'move');
  assert.equal(r.here().id,'1-0');
});
test('the first demonstration route can enter, lose, retry via undo, exit, and visit the second entrance',()=>{
  const r=createRun(c,'0059',game);
  act(r,'1-0');act(r,'win');act(r,'2-1');
  assert.equal(r.s.phase,'gate');
  const id=r.here().id;
  act(r,'enter');
  const side=r.s.key;
  assert.equal(side,'pit');
  act(r,'1-0');act(r,'lose');act(r,'escape');
  assert.equal(r.here().id,id);
  assert.equal(r.s.key,'main');
  assert.equal(r.s.visited[id],'敗北帰還');
  assert.ok(r.s.wounds);
  assert.ok(!r.act('enter'));
  r.undo();assert.equal(r.s.key,side);
  act(r,'retry');act(r,'win');until(r,'exit');
  const loot=r.s.loot;
  act(r,'return');
  assert.equal(r.s.loot,loot+sides[side].reward);
  assert.equal(r.s.key,'main');assert.equal(r.here().id,id);
  assert.ok(!r.act('enter'));
  until(r,'gate');assert.equal(r.here().gate,'well');
  act(r,'decline');
  assert.equal(r.s.visited[r.here().id],'見送り');
  assert.ok(!r.act('enter'));
});
test('attached gates follow node resolution; sub boss allows retreat, main boss blocks it',()=>{
  const r=createRun({...c,subBoss:true,mode:'attach'},'b',game);
  until(r,'gate');
  assert.notEqual(r.here().kind,'gate');
  const id=r.here().id;
  act(r,'enter');
  until(r,'clear');
  assert.equal(r.s.visited[id],'踏破');
  assert.equal(r.s.key,'main');
  r.undo();act(r,'lose');
  assert.equal(r.s.phase,'lost');assert.equal(r.act('escape'),false);
  act(r,'retry');act(r,'win');
  assert.equal(r.s.phase,'clear');
  r.undo();
  while(!(r.s.key!=='main' && r.s.fight?.boss)){
    assert.ok(r.history.length);
    r.undo();
  }
  act(r,'lose');act(r,'escape');
  assert.equal(r.s.key,'main');assert.equal(r.s.phase,'move');
});
test('no gates and all road traps except the protected last step; no implicit movement cost',()=>{
  const r=createRun({...c,entrances:0,road:100,consecutive:true,loss:0},'test',game);
  assert.deepEqual(routes(r.maps.main).road,[c.depth-1,c.depth-1]);
  assert.equal(Object.keys(r.maps).length,1);
  const s=createRun({...c,road:0,loss:0},'0059',game);
  act(s,'1-0');act(s,'win');act(s,'2-1');
  assert.equal(s.s.hp,game.maxHp);
});

test('normal battle probabilities include exclusion without rolling an extra combat',()=>{
  const r=createRun({...c,width:1,low:2,high:2,spread:0,entrances:0,battle:100,event:0,trap:0,rest:0,streak:8,depth:8},'x',game);
  act(r,'1-0');
  const before=structuredClone(r.s);
  const chances=r.formations();
  assert.deepEqual(chances.map(v=>v.chance),[0.8,0.2]);
  assert.deepEqual(r.s,before);
  act(r,'win');act(r,'2-0');
  assert.equal(r.formations().length,1);
  assert.equal(r.formations()[0].chance,1);
  assert.notDeepEqual(r.s.fight.ids,before.fight.ids);
});
