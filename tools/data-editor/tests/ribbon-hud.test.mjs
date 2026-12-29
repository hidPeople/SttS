import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, programFor } from '../schema.mjs';
import { fieldsOf, inspectModel } from '../semantics.mjs';
import { numericPolicy, numericWarnings } from '../public/field-policy.js';
import { REFERENCE_FIELDS } from '../public/reference-fields.js';
import { help, explain } from '../public/help.js';
import { editLiteral } from '../literal-edit.mjs';

const root=process.cwd(),model=analyze(programFor(root),root,'src/data/ui.ts');
const definition=m=>fieldsOf(m.declarations.find(d=>d.name==='RIBBON_HUD').node);
test('ribbon configuration is editable with relic references and parameter guidance',()=>{
 const config=definition(model);
 assert.equal(config.hpColors.kind,'array');assert.equal(config.enemyPulses.kind,'array');
 assert.equal(config.playerDrain.kind,'object');assert.ok(help.RIBBON_HUD);
 assert.deepEqual(REFERENCE_FIELDS.retainedBlockRelicIds,['relics','key']);
 assert.deepEqual(inspectModel(model).filter(e=>e.path.startsWith('RIBBON_HUD')),[]);
 const policy=key=>numericPolicy(key,{declaration:'RIBBON_HUD'});
 for(const [key,value] of [['resolution',0],['fps',0],['outletCount',1.5],['remaining',1.1],['blockDuration',0]])assert.ok(numericWarnings(value,policy(key)).length,key);
 assert.deepEqual(numericWarnings(-15,policy('shieldOffsetX')),[]);
 assert.deepEqual(numericWarnings(.25,policy('delay')),[]);
 assert.ok(numericWarnings(0,policy('minDuration')).length);assert.ok(help.minDuration);
});
test('invalid palettes, reversed random ranges and incomplete release sequences have located diagnostics',()=>{
 const draft=structuredClone(model),config=definition(draft);
 config.hpColors.items.pop();fieldsOf(config.playerDrain).radius.items.reverse();
 fieldsOf(config.enemyPulses.items.at(-1)).remaining.value=.2;
 const paths=inspectModel(draft).map(e=>e.path);
 for(const path of ['RIBBON_HUD.hpColors','RIBBON_HUD.playerDrain.radius','RIBBON_HUD.enemyPulses'])assert.ok(paths.includes(path),path);
 config.enemyPulses.items=[];
 assert.ok(inspectModel(draft).some(e=>e.path==='RIBBON_HUD.enemyPulses'));
});
test('EP groups use required numeric controls, scoped tips and units for all nested values',()=>{
 const config=definition(model);
 const policy=key=>numericPolicy(key,{declaration:'RIBBON_HUD'});
 function check(group) {
  for(const {key,node} of group.entries){
   const property=model.schemas[group.schema].properties.find(p=>p.name===key);
   assert.equal(property?.optional,false,key);
   assert.doesNotMatch(explain(key,undefined,undefined,'RIBBON_HUD'),/自動取得/,key);
   if(node.kind==='object'){check(node);continue;}
   for(const value of node.items??[node]){
    assert.equal(value.kind,'number',key);
    assert.deepEqual(numericWarnings(value.value,policy(key)),[],key);
   }
  }
 }
 for(const key of ['epResidue','epRim','epFlex']){
  assert.equal(config[key].kind,'object');
  assert.equal(model.schemas[model.declarations.find(d=>d.name==='RIBBON_HUD').node.schema].properties.find(p=>p.name===key).optional,false);
  assert.doesNotMatch(explain(key,undefined,undefined,'RIBBON_HUD'),/自動取得/);
  check(config[key]);
 }
 assert.doesNotMatch(explain('height',undefined,undefined,'OTHER'),/黒枠下/);
 for(const key of ['fresh','dropFollow','flareChance','travel','idleVariation','firstEjection'])assert.equal(policy(key).step,.01,key);
 for(const [key,value] of [['fresh',1.1],['idleVariation',-1],['dropFollow',1.1],['travel',.501],['travel',0],['height',0],['tremorPeriod',0],['fastBpm',0]])
  assert.ok(numericWarnings(value,policy(key)).length,key);
 assert.deepEqual(numericWarnings(.5,policy('travel')),[]);
});
test('invalid EP ranges, zero divisors and incomplete ejection are reported at their source',()=>{
 const draft=structuredClone(model),config=definition(draft);
 const residue=fieldsOf(config.epResidue),rim=fieldsOf(config.epRim),flex=fieldsOf(config.epFlex);
 residue.faint.value=.19;residue.dropSpacing.value=0;
 rim.travel.items.reverse();rim.height.items.pop();rim.fallMs.value=0;
 flex.idleMin.value=.9;flex.tremorPeriod.value=0;fieldsOf(flex.idleTempo).fastBpm.value=0;
 config.enemyPulses.items.shift();
 const paths=inspectModel(draft).map(e=>e.path);
 for(const path of ['epResidue','epResidue.dropSpacing','epRim.travel','epRim.height','epRim.fallMs','epFlex.idleMax','epFlex.tremorPeriod','epFlex.idleTempo.fastBpm','enemyPulses'])
  assert.ok(paths.includes('RIBBON_HUD.'+path),path);
});
test('numeric edits to EP settings round-trip through TypeScript without rewriting adjacent content',()=>{
 const targets=m=>{
  const hud=definition(m);
  return [fieldsOf(hud.epResidue).fresh,fieldsOf(hud.epRim).travel.items[0],fieldsOf(fieldsOf(hud.epFlex).idleTempo).fast];
 };
 const values=[.24,.12,.85];
 let source=model.source;
 targets(model).map((node,i)=>({...node,original:node.source,replacement:String(values[i])}))
  .sort((a,b)=>b.start-a.start).forEach(edit=>{source=editLiteral(source,edit)});
 const next=analyze(programFor(root,{[model.file]:source}),root,model.file);
 assert.deepEqual(targets(next).map(n=>n.value),values);
 assert.deepEqual(inspectModel(next).filter(e=>e.path.startsWith('RIBBON_HUD')),[]);
 assert.deepEqual(next.source.match(/\/\/.*/g),model.source.match(/\/\/.*/g));
});
