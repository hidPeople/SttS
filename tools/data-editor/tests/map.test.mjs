import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,programFor} from '../schema.mjs';
import {inspectModel} from '../semantics.mjs';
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
  const low=get(stage,'low'),original=low.value;
  low.value=-1;
  assert.ok(check().length);
  low.value=original;
  assert.equal(mapData(model).MAP_STAGES[1].low,original);
  get(stage,'boss').items[0].value='nonexistent';
  assert.ok(check().length);
});
