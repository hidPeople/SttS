import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {snapshot,surveyView} from '../src/map/projection.mjs';
import {layout,landscape} from '../src/map/stage.mjs';
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const load=id=>server.ssrLoadModule('/src/'+id+'.ts');
const {newJourney,mapConfig,offerCards,mapRewardPolicy,here,advance,projection,resolveTile,gate,leaveSide,isJourney,mainBoss}=await load('map/run');
const {MapEffects}=await load('map/effects');
const {createInitialRunState,RUN_STATE,restoreRunState,setCurrentEncounterEnemyIds,resetRunState}=await load('models/RunState');
const {normalizeSave,SAVE_VERSION}=await load('models/saveCompatibility');
const {CARD_DEFINITIONS}=await load('data/cards');
const {MAP_STAGES,MAP_CUES,MAP_TRAPS,MAP_REST,MAP_EVENTS}=await load('data/map');
await server.close();

test('stage routes: avoid every adjacent rest, including merges, tent and pre-boss',()=>{
  assert.equal(MAP_STAGES[1].next,2);
  assert.equal(MAP_STAGES[2].theme,'flood');
  let water=0,entrances=0,optional=false;
  for(const stage of [1,2]){
    assert.equal(MAP_STAGES[stage].rest,21);
    for(let i=0;i<500;i++){
      const j=newJourney(stage,'side-'+i);
      assert.ok(isJourney(j));
      const r=projection(j,stage);
      for(const [key,g] of Object.entries(r.maps)){
        if(g.side)entrances++;
        if(key==='sewer')water++;
        for(const n of Object.values(g.nodes)){
          if(n.kind==='rest')assert.ok(n.parents.every(id=>g.nodes[id].kind!=='rest'));
          if(key==='pit'){
            assert.ok(!['battle','boss'].includes(n.kind));
            if(n.d===g.depth)assert.ok(n.camp&&n.kind==='rest');
            optional||=!!n.mayFight;
          }
          if(key==='mire'){
            for(const edge of n.edges)assert.ok(['mist','pool'].includes(edge.trap));
            r.s.key=key;
            if(n.kind==='battle'){
              const ids=r.opponents(n);
              assert.ok(ids.length&&!ids.includes('slime'));
              r.s.previous={ids,threat:n.threat};
              assert.deepEqual(r.opponents(n),ids);
            }
            if(n.d===g.depth){
              assert.equal(n.kind,'boss');
              assert.deepEqual(r.opponents(n),Array(3).fill('aphrodisiacSlime'));
            }
          }
          if(n.mayFight){
            assert.deepEqual(n.team,Array(3).fill('prologueGrunt'));
            assert.deepEqual(r.opponents(n),n.team);
          }
        }
      }
    }
  }
  assert.ok(optional);
  assert.ok(water/entrances>.17&&water/entrances<.23);
  console.log('waterway entrances',water,entrances);
});
test('grave offers stay unique, match the prayer and survive save/load',()=>{
  for(const [choice,category] of ['caress','attack'].entries()){
    const run=fresh(),j=run.map=newJourney(1,'graves');
    const n=here(j);
    n.kind='event';n.event='altar';j.phase='event';
    offerCards(j,choice);
    assert.equal(new Set(j.offer.ids).size,3);
    assert.ok(j.offer.ids.every(id=>CARD_DEFINITIONS[id].categories.includes(category)));
    const saved=restore(run).map;
    offerCards(saved,1-choice);
    assert.deepEqual(saved.offer,j.offer);
    resolveTile(saved);
    assert.equal(saved.offer,undefined);
    assert.equal(MAP_EVENTS.altar.choices[choice].chooseCard.category,category);
  }
});
test('side rewards and saved camp actions stay local to the side route',()=>{
  for(const key of ['pit','mire','sewer']){
    const run=fresh();
    for(let i=0;i<50;i++){
      run.map=newJourney(1,'zones-'+i);
      if(run.map.graphs[key])break;
    }
    const j=run.map;
    j.key=key;j.parent=['0-0'];
    const g=j.graphs[key];
    j.path=['0-0'];
    while(here(j).edges.length)j.path.push(here(j).edges[0].to);
    if(key==='pit'){
      j.phase='rest';j.campUsed=['sleep','deck'];
      const saved=restore(run).map;
      assert.deepEqual(saved.campUsed,j.campUsed);
      leaveSide(saved);
      assert.equal(saved.campUsed,undefined);
    }else{
      j.phase='battle';
      if(key==='sewer'){
        j.path=j.path.slice(0,2);
        const n=here(j);
        j.previous={ids:projection(j,1).opponents(n),threat:n.threat};
      }
      assert.equal(isJourney(j),true);
      if(key==='sewer')assert.equal(mapRewardPolicy(j).rare,20);
      else assert.equal(mapRewardPolicy(j),'rare');
      leaveSide(j);
      assert.equal(mapRewardPolicy(j),undefined);
    }
  }
});
test('map: all three trap payloads survive saving and EP overflow is resolved before release',async()=>{
  assert.deepEqual(MAP_STAGES[1].trapPool,['mist','pool','needle']);
  const run=fresh(),peaks=[];
  const f=new MapEffects(run,async(a,b,max,part,peak)=>peaks.push(peak));
  await f.apply(MAP_TRAPS.mist.effect);
  await f.apply(MAP_TRAPS.pool.effect);
  const loaded=new MapEffects(restore(run));
  assert.ok(loaded.player.hasStatus('TurnedOn'));
  assert.equal(loaded.player.statuses.get('Aphrodisiac'),3);
  f.player.ep=f.player.effectiveMaxEp-1;
  await f.apply(MAP_TRAPS.needle.effect);
  assert.ok(peaks[0]);
  assert.ok(f.player.hasStatus('Aftershocks'));
  assert.equal(f.player.hasStatus('TurnedOn'),false);
  assert.ok(new MapEffects(restore(run)).player.hasStatus('Aftershocks'));
});
const fresh=()=>({...createInitialRunState(),map:newJourney(1,'test')});
const restore=run=>normalizeSave(JSON.parse(JSON.stringify({slot:1,scene:'map',version:SAVE_VERSION,run}))).save.run;

test('map: paths survive save/load, hints stay true and the shared rest leads to an unnumbered boss',()=>{
  const c=mapConfig(MAP_STAGES[1]);
  let sideCount=0;
  for(let i=0;i<100;i++){
    const run=fresh();
    const j=run.map=newJourney(1,String(i));
    assert.ok(isJourney(j));
    assert.equal(Object.keys(j.graphs).length,3);
    assert.equal(here(j).edges.some(e=>e.trap),false);
    assert.ok(j.graphs.main.rows[1].every(n=>n.kind==='battle'));
    while(!mainBoss(j)){
      const n=here(j);
      const edge=n.edges[i%n.edges.length];
      const r=projection(j,1);
      const next=r.maps.main.nodes[edge.to];
      if(i<4){
        const view=snapshot(r,c,false,MAP_CUES);
        assert.ok(view.options.some(t=>t.id===edge.to));
        assert.ok(landscape(layout(c.theme,view)).includes('walker-sheet'));
        surveyView(r,c,false,MAP_CUES);
      }
      if(next.kind==='battle'){
        const ids=r.opponents(next);
        assert.ok(ids.length);
        assert.ok(r.guaranteed(next).every(id=>ids.includes(id)));
        j.previous={ids,threat:next.threat};
      }
      advance(j,edge.to);
      if(mainBoss(j)){
        assert.equal(n.kind,'rest');
        assert.equal(here(j).threat,undefined);
        assert.deepEqual(projection(j,1).opponents(here(j)),c.boss);
        break;
      }
      resolveTile(j);
      if(j.phase==='gate'){
        const entry=here(j).id;
        gate(j,true);
        const loaded=restore(run);
        assert.deepEqual(loaded.map,JSON.parse(JSON.stringify(j)));
        leaveSide(loaded.map);
        assert.equal(here(loaded.map).id,entry);
        resolveTile(loaded.map);
        assert.equal(loaded.map.phase,'move');
        leaveSide(j);sideCount++;
      }
    }
  }
  assert.ok(sideCount);
  const run=fresh();
  run.map.path.push('no-such-tile');
  assert.equal(restore(run).map,undefined);
});
test('map: sleep rounds the heal up and halves both EP values, removal uses deck indices',()=>{
  const run=fresh();
  Object.assign(run,{playerHp:1,playerEp:9,playerEpReserveValue:7,deckIds:['a','b','a','c']});
  const f=new MapEffects(run);
  f.sleep();
  assert.equal(run.playerHp,1+Math.ceil(f.player.maxHp*.30));
  assert.deepEqual([run.playerEp,run.playerEpReserveValue],[4,3]);
  assert.equal(f.remove([0,0]),false);
  assert.equal(f.remove([0,1,2]),false);
  assert.equal(f.remove([2,1]),true);
  assert.deepEqual(run.deckIds,['a','c']);
});
test('map: feedback counts new cards by copy, reports only effective healing and does not award an owned relic twice',async()=>{
  const run=fresh(),f=new MapEffects(run);
  f.player.hp=f.player.maxHp-2;
  const reward={heal:8,card:'crescentSlash',relic:'extremeYoga',status:'Aphrodisiac',stacks:3};
  const before=f.beforeChange();
  await f.apply(reward);
  const result=f.changesSince(before,reward);
  assert.equal(result.hp,2);
  assert.equal(result.full,false);
  assert.equal(result.deck,run.deckIds.length-1);
  assert.deepEqual(result.cards,[reward.card]);
  assert.deepEqual(result.relics,[reward.relic]);
  assert.equal(result.owned,undefined);
  assert.deepEqual(result.statuses,[{id:reward.status,from:0,to:3}]);
  const again=f.beforeChange();
  await f.apply(reward);
  const repeat=f.changesSince(again,reward);
  assert.equal(repeat.hp,0);
  assert.equal(repeat.full,true);
  assert.deepEqual(repeat.cards,[reward.card]);
  assert.deepEqual(repeat.relics,[]);
  assert.equal(repeat.owned,reward.relic);
  assert.deepEqual(repeat.statuses,[{id:reward.status,from:3,to:3}]);
  assert.equal(run.relicIds.filter(id=>id===reward.relic).length,1);
});
test('map: rest recovers both gauges and identifies the exact stack removed',async()=>{
  const run=fresh();
  Object.assign(run,{playerHp:1,playerEp:9,playerEpReserveValue:7});
  const f=new MapEffects(run),before=f.beforeChange();
  f.sleep();
  const delta=f.changesSince(before);
  assert.deepEqual([delta.hp,delta.ep,delta.floor],[f.player.hp-1,-5,-4]);
  await f.apply({status:'InfestedV_Slime',stacks:2});
  const infested=f.beforeChange();
  await f.stir('V',async()=>true);
  f.pull(()=>0);
  assert.deepEqual(f.changesSince(infested).statuses.find(s=>s.id==='InfestedV_Slime'),{id:'InfestedV_Slime',from:2,to:1});
});
test('map: parts get full credit without doubling the gauge or run count, including overflow and reload',async()=>{
  const run=fresh(),hits=[];
  const f=new MapEffects(run,async(...args)=>hits.push(args));
  const max=f.player.effectiveMaxEp;
  f.player.ep=max-1;
  const {effect}=MAP_TRAPS.needle;
  const start=structuredClone(run);
  await f.apply(effect);
  assert.ok(hits.every(hit=>hit[3].join()==='B,C'));
  assert.equal(hits.reduce((sum,[a,b])=>sum+b-a,0),effect.ep);
  assert.equal(run.playerOrgasmCount-start.playerOrgasmCount,1);
  const loaded=new MapEffects(restore(run)).player;
  for(const part of ['M','B','C','V','A']){
    const used=['B','C'].includes(part);
    assert.equal(loaded.epDamageByPart[part]-start.playerEpDamageByPart[part],used?effect.ep:0);
    assert.equal(loaded.orgasmByPart[part]-start.playerOrgasmByPart[part],used?1:0);
    assert.equal(loaded.recentOrgasmByPart[part]-start.playerRecentOrgasmByPart[part],used?1:0);
  }
  const before=run.playerEpDamageByPart.C;
  await f.apply({ep:3});
  assert.equal(run.playerEpDamageByPart.C-before,3);
});

test('map: calm uses the exact gap, removes TurnedOn and carries Aftershocks into the next scene',async()=>{
  const run=fresh(),rises=[];
  const f=new MapEffects(run,async(...args)=>{rises.push(args)});
  assert.equal(f.canCalm,false);
  await f.apply({status:'TurnedOn'});
  const before=structuredClone(run);
  const delta=f.player.effectiveMaxEp-f.player.ep;
  assert.ok(await f.calm());
  const hit=CARD_DEFINITIONS.rubOneOut.effects.find(e=>e.kind==='epDamage'&&e.target==='player');
  assert.deepEqual(rises[0][3],hit.epDamageParts);
  for(const part of hit.epDamageParts){
    assert.equal(run.playerEpDamageByPart[part]-before.playerEpDamageByPart[part],delta);
    assert.equal(run.playerOrgasmByPart[part]-before.playerOrgasmByPart[part],1);
  }
  assert.equal(rises.length,1);
  assert.equal(rises[0][1],f.player.effectiveMaxEp);
  assert.equal(run.playerOrgasmCount,1);
  assert.equal(f.player.hasStatus('TurnedOn'),false);
  assert.ok(new MapEffects(restore(run)).player.hasStatus('Aftershocks'));
});
test('map: pulling failure text follows the displayed odds including both boundaries',()=>{
  const f=new MapEffects(fresh());
  for(const [value,key] of [[90,'pullFailure'],[50,'pullFailure'],[49,'pullTooDeep'],[20,'pullTooDeep'],[19,'pullExhausted'],[0,'pullExhausted']]){
    Object.defineProperty(f,'pullChance',{configurable:true,value});
    assert.equal(f.pullFailureMessage,MAP_REST[key]);
    for(const lang of ['ja','en'])assert.match(f.pullFailureMessage[lang],/\{parasite\}/);
  }
});
test('map: stir before pulling, odds use post-charge count, even at zero percent',async()=>{
  const run=fresh();run.playerHp=1;
  const f=new MapEffects(run);
  await f.apply({status:'InfestedV_Slime',stacks:2});
  await f.apply({status:'InfestedA_Slime',stacks:2});
  const initial=structuredClone(run);
  const cost=Math.ceil(f.player.effectiveMaxEp*1.5);
  assert.equal(f.purgeCost,cost);
  assert.equal(await f.stir('V',async id=>{assert.equal(id,'InfestedV_Slime');return false;}),false);
  assert.equal(run.playerOrgasmCount,0);
  assert.ok(await f.stir('V',async()=>true));
  assert.equal(run.playerEpDamageByPart.V-initial.playerEpDamageByPart.V,cost);
  assert.equal(run.playerOrgasmByPart.V-initial.playerOrgasmByPart.V,1);
  assert.equal(run.playerOrgasmByPart.A-initial.playerOrgasmByPart.A,0);
  assert.equal(f.pullChance,90);
  assert.equal(f.canPurge('A'),false);
  assert.equal(f.pull(()=>0.49),true);
  assert.equal(f.pull(()=>0),false);
  assert.equal(f.player.statuses.get('InfestedV_Slime'),1);
  assert.ok(await f.stir('A',async()=>true));
  assert.equal(f.pull(()=>.9999),false);
  assert.equal(f.player.statuses.get('InfestedA_Slime'),2);
  assert.equal(run.playerEpDamageByPart.A-initial.playerEpDamageByPart.A,cost);
  assert.equal(run.playerEpDamageByPart.V-initial.playerEpDamageByPart.V,cost);
  assert.equal(run.playerOrgasmByPart.A-initial.playerOrgasmByPart.A,run.playerOrgasmCount-1);
  await f.apply({ep:cost*4});
  assert.ok(run.map.cycle>=5);
  assert.ok(f.pullChance>0);
  run.map.restClimaxes=9;
  assert.ok(await f.stir('A',async()=>true));
  assert.equal(f.pullChance,0);
  assert.equal(f.pull(()=>0),false);
  assert.ok(f.canPurge('A'));
  assert.equal(run.playerHp,1);
});

test('map: a repeatable rest choice stays locked after reload, and the final encounter never acquires a number',async()=>{
  const run=fresh(),j=run.map;
  while(here(j).d<j.graphs.main.depth-1){
    resolveTile(j);
    if(j.phase==='gate')gate(j,false);
    advance(j,here(j).edges[0].to);
  }
  assert.equal(j.phase,'rest');
  for(const phase of ['calm','purge']){
    j.phase=phase;
    if(phase==='calm')j.calmCount=2;
    const after=restore(run).map;
    assert.equal(after.phase,phase);
    assert.throws(()=>advance(after,here(after).edges[0].to));
    if(phase==='calm'){
      assert.equal(after.calmCount,2);
      resolveTile(after);
      assert.equal(after.calmCount,undefined);
      delete j.calmCount;
    }
  }
  const f=new MapEffects(run);
  f.player.orgasmCount=100;
  await f.apply({status:'InfestedA_Slime',stacks:2});
  assert.ok(await f.stir('A',async()=>true));
  const saved=restore(run),again=new MapEffects(saved);
  assert.equal(again.restClimaxes,1);
  assert.equal(again.pullChance,90);
  assert.equal(saved.map.purgeTarget,'InfestedA_Slime');
  assert.equal(again.pull(()=>.9),false);
  assert.equal(again.player.orgasmCount,101);
  resolveTile(j);
  assert.equal(f.restClimaxes,0);
  assert.equal(j.purgeTarget,undefined);
  advance(j,here(j).edges[0].to);
  j.phase='battle';
  try {
    restoreRunState(run);
    setCurrentEncounterEnemyIds([...MAP_STAGES[1].boss]);
    assert.equal(RUN_STATE.encounterThreat,undefined);
    assert.ok(mainBoss(RUN_STATE.map));
    assert.ok(isJourney(RUN_STATE.map));
  }finally{resetRunState();}
});
test('map: saved conversations retain the before/after decision and pending event fight separately',()=>{
  const run=fresh();
  for(let i=0;i<100;i++){
    const j=run.map=newJourney(1,'event'+i);
    while(here(j).edges.length){
      resolveTile(j);if(j.phase==='gate')gate(j,false);
      advance(j,here(j).edges[0].to);
      if(here(j).mayFight)break;
    }
    if(!here(j).mayFight)continue;
    for(const phase of ['event','fight','move']){
      j.phase=phase;
      const {save}=normalizeSave({slot:1,scene:'novel',run,sceneState:{conversationId:'prologueAfterBattle',completion:'map',pageIndex:0}});
      assert.equal(save.scene,'novel');
      assert.equal(save.sceneState.completion,'map');
      assert.equal(save.run.map.phase,phase);
      assert.ok(projection(save.run.map,1).opponents(here(save.run.map)).length>0);
    }
    return;
  }
  assert.fail('no event battles');
});
