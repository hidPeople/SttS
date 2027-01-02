import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,programFor} from '../schema.mjs';
import {inspectModel} from '../semantics.mjs';
import {motionBundle} from '../map-motion.mjs';
import {visualField} from '../public/visual-range.js';
import {existsSync} from 'node:fs';
import {validateMap} from '../map-validation.mjs';
import {mapData} from '../public/map-fields.js';
test('map data: editor reads the real stage, catches invalid bounds and unresolved boss ids',()=>{
  const root=process.cwd(), program=programFor(root);
  const model=analyze(program,root,'src/data/map.ts'), enemies=analyze(program,root,'src/data/enemies.ts');
  const check=()=>validateMap(model,{conversations:[]},enemies);
  assert.deepEqual(inspectModel(model),[]);
  assert.deepEqual(check(),[]);
  const get=(n,key)=>n.entries.find(e=>e.key===key).node;
  const stage=get(model.declarations.find(d=>d.name==='MAP_STAGES').node,'1');
  const theme=get(stage,'theme');
  assert.equal(theme.value,'cave');
  for(const id of ['gallows','flood','cave']){
    theme.value=id;
    assert.equal(mapData(model).MAP_STAGES[1].theme,id);
    assert.deepEqual(inspectModel(model),[]);
  }
  const traps=model.declarations.find(d=>d.name==='MAP_TRAPS').node;
  for(const [id,key] of [['mist','coughDegrees'],['pool','wetMs'],['needle','tremor'],['needle','holdMs'],['needle','fallMs'],['needle','sitMs'],['needle','riseMs']]){
    const n=get(get(traps,id),key),old=n.value;
    assert.ok(visualField('MAP_TRAPS',key));
    n.value=0;
    assert.deepEqual(check(),[]);
    n.value=-1;
    assert.ok(check().length);
    n.value=old;
  }
  const parts=get(get(get(traps,'needle'),'effect'),'epDamageParts');
  assert.deepEqual(mapData(model).MAP_TRAPS.needle.effect.epDamageParts,['B','C']);
  for(const invalid of ['B','X']){
    parts.items[1].value=invalid;
    assert.ok(check().some(issue=>issue.message.includes('記録部位')));
  }
  parts.items[1].value='C';
  assert.deepEqual(check(),[]);
  const low=get(stage,'low'),original=low.value;
  const display=model.declarations.find(d=>d.name==='MAP_DISPLAY').node;
  for(const key of ['rewardHoldMs','rewardFlightMs','changeMs','removeHoldMs','removeVanishMs','restShiftMs','restEnterMs','restExitMs','restPeakMs','restStrainPercent','weakWalkPercent','pokeStepPercent']){
    assert.ok(visualField('MAP_DISPLAY',key));
    const field=get(display,key),value=field.value;
    field.value=0;
    assert.equal(mapData(model).MAP_DISPLAY[key],0);
    assert.deepEqual(check(),[]);
    field.value=-1;
    assert.ok(check().length);
    field.value=value;
  }
  low.value=-1;
  assert.ok(check().length);
  low.value=original;
  assert.equal(mapData(model).MAP_STAGES[1].low,original);
  get(stage,'boss').items[0].value='nonexistent';
  assert.ok(check().length);
});

test('map motion preview bundles the game renderers and resolves all local asset references',async()=>{
  const {code,files}=await motionBundle(process.cwd());
  for(const name of ['animateMapRise','showMapChanges','showRemovedCards','createPilePreview','mapHud','trapStop','trapArt','trapPose','scrollRoute','mapMotion','restArt','weakGait','shiftPose','selectVoicePool'])
    assert.ok(code.includes('function '+name+'('),name);
  assert.doesNotMatch(code,/import\.meta\.glob|virtual:voice|new URL\("\/assets\//);
  assert.ok(files.size>0);
  for(const [url,file] of files){
    assert.ok(url.startsWith('/map-motion/asset/'));
    assert.ok(existsSync(file),file);
  }
});
