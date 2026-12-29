import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const load=path=>server.ssrLoadModule('/src/'+path+'.ts');
const {encounterPool,formationKey}=await load('models/encounter');
const {ENEMY_DEFINITIONS,ENCOUNTER_RULES}=await load('data/enemies');
const run=await load('models/RunState');
const enemies=Object.values(ENEMY_DEFINITIONS);
await server.close();

test('first pick is weighted by threat squared. A forced repeated roll uses the remaining odds',()=>{
  const pool=encounterPool(enemies,1,2,ENCOUNTER_RULES);
  assert.deepEqual(pool.outcomes().map(o=>o.chance),[.8,.2]);
  const next=encounterPool(enemies,1,2,ENCOUNTER_RULES,{threat:2,ids:['slime']});
  assert.deepEqual(next.roll(()=>0).map(e=>e.id),['grunt','grunt']);
  assert.equal(next.outcomes()[0].chance,1);
  assert.equal(encounterPool(enemies,1,2,{threatPower:0,maxEnemies:1}).outcomes()[0].chance,.5);
});
test('exclude every ordering, retain multiplicities and allow a sole formation',()=>{
  const ids=['slime','grunt'];
  const prev={threat:3,ids};
  for(const o of encounterPool(enemies,1,3,ENCOUNTER_RULES,prev).outcomes())assert.notEqual(o.key,formationKey(ids));
  assert.notEqual(formationKey([...ids,'grunt']),formationKey([...ids,'slime']));
  const single=encounterPool(enemies,1,1,ENCOUNTER_RULES,{threat:1,ids:['grunt']});
  assert.equal(single.roll(()=>0)[0].id,'grunt');
  assert.equal(encounterPool(enemies,1,3,ENCOUNTER_RULES,{...prev,threat:2}).outcomes().length,4);
  for(const {team} of encounterPool(enemies,1,5,ENCOUNTER_RULES).outcomes()){
    assert.ok(team.length<=3&&team.every(e=>e.stages.includes(1)));
    if(team.some(e=>e.isGiant))assert.equal(team.length,1);
  }
});
test('reward and defeat carry the last formation once, a restart or new game does not reroll',()=>{
  run.resetRunState();run.RUN_STATE.battleIndex=4;
  run.setCurrentEncounterEnemyIds(['slimeColony']);
  const snap=run.snapshotRunState();
  run.advanceRunBattle();
  assert.deepEqual(run.previousEncounter(),{ids:['slimeColony'],threat:5});
  delete snap.encounterThreat; // Older saves only have the battle index.
  run.restoreRunState(snap);
  assert.deepEqual(run.RUN_STATE.encounterEnemyIds,['slimeColony']);
  assert.equal(run.previousEncounter(),undefined);
  run.clearCurrentEncounterEnemyIds();
  assert.equal(run.previousEncounter().threat,5);
  run.resetRunState();assert.equal(run.previousEncounter(),undefined);
});
