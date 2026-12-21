import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze, programFor, diagnostics, dataFiles, contracts, contractChanges, mergeProperties } from '../schema.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const program = programFor(root);

test('portrait percentage choices include the Pleasure floor', () => {
  const model = analyze(program, root, 'src/data/portraitFactors.ts');
  assert.ok(Object.values(model.schemas).some(schema =>
    ['HP', 'EP', 'EPReserve'].every(value => schema.values?.includes(value))));
});

test('EP ratio bases are optional and expose all three choices to the editor', () => {
  const model = analyze(program, root, 'src/data/cards.ts');
  const field = Object.values(model.schemas).flatMap(s => s.properties ?? []).find(p => p.name === 'ratioBase');
  assert.ok(field?.optional);
  const schema = model.schemas[field.schema];
  const values = schema.values ?? schema.variants.flatMap(id => model.schemas[id].values ?? []);
  assert.deepEqual(values, ['playerMaxEp', 'playerCurrentEp', 'playerEpReserve']);
});

test('status trigger stack consumption is an editable optional number', () => {
  const model = analyze(program, root, 'src/data/statuses.ts');
  const properties = Object.values(model.schemas).flatMap(s => s.properties ?? []);
  for (const name of ['stacksPerEnergy', 'initialFreeStacks']) {
    const field = properties.find(p => p.name === name);
    assert.ok(field.optional);
    const schema = model.schemas[field.schema];
    assert.ok(schema.kind === 'number' || schema.variants?.some(id => model.schemas[id].kind === 'number'));
  }
  assert.ok(properties.find(p => p.name === 'initialVisuals').optional);
  assert.ok(Object.values(model.schemas).some(schema => schema.values?.includes('playerTremble')));
});

test('player initial EP progress exposes all parts and numeric fields', () => {
  const model = analyze(program, root, 'src/data/player.ts');
  const player = model.declarations.find(d => d.name === 'PLAYER_DEFINITION').node;
  const progress = player.entries.find(e => e.key === 'initialEpProgress').node;
  assert.deepEqual(progress.entries.map(e => e.key), ['A', 'B', 'C', 'V', 'M']);
  for (const part of progress.entries) {
    const fields = model.schemas[part.node.schema].properties;
    for (const name of ['epDamage', 'orgasmCount']) {
      const field = fields.find(p => p.name === name);
      assert.equal(field.optional, false);
      assert.equal(model.schemas[field.schema].kind, 'number');
    }
  }
});

test('sensitivity thresholds expose five required levels and editable numeric counts', () => {
  const model = analyze(program, root, 'src/data/statuses.ts');
  const overflow = model.declarations.find(d => d.name === 'MARKED_SENSITIVITY_MULTIPLIER');
  assert.equal(overflow.node.kind, 'number');
  const config = model.declarations.find(d => d.name === 'PART_SENSITIVITY_LEVELS').node;
  assert.deepEqual(config.entries.map(e => e.key), ['1', '2', '3', '4', '5']);
  assert.ok(model.schemas[config.schema].properties.every(p => !p.optional));
  for (const entry of config.entries) {
    const fields = model.schemas[entry.node.schema].properties;
    for (const name of ['requiredOrgasmCount', 'requiredEpDamage', 'epDamageMultiplier']) {
      const field = fields.find(p => p.name === name);
      assert.equal(field.optional, false);
      assert.equal(model.schemas[field.schema].kind, 'number');
    }
    const mode = fields.find(p => p.name === 'conditionMode');
    assert.equal(mode.optional, false);
    assert.deepEqual(model.schemas[mode.schema].values, ['or', 'and']);
  }
});
test('every data module and generated template is readable without executing source', () => {
  for (const file of dataFiles(root)) {
    const model = analyze(program, root, file);
    assert.ok(model.declarations.length, file);
    assert.deepEqual(model.issues, [], file);
  }
  const statuses = analyze(program, root, 'src/data/statuses.ts');
  assert.ok(statuses.declarations.some(d => d.name.startsWith('defineSensitivityStatuses /')));
  assert.deepEqual(diagnostics(program, root), []);
});
test('builder parameters preserve all optional fields and finite choices', () => {
  const result = analyze(program, root, 'src/data/cards.ts');
  const card = result.declarations[0].node.entries[0].node.args[0];
  const fields = result.schemas[card.schema].properties;
  assert.equal(fields.find(p => p.name === 'conditions').optional, true);
  assert.equal(fields.some(p => p.name === 'id'), false);
  assert.deepEqual(result.schemas[fields.find(p => p.name === 'rarity').schema].values, ['starter','common','uncommon','rare','event']);
  assert.ok(result.constructors.some(c => c.name === 'condition'));
  const flavor = card.entries.find(e => e.key === 'flavors').node;
  assert.equal(flavor.entries[0].key, 'card.play');
  const statusResult = analyze(program, root, 'src/data/statuses.ts');
  const timingFields = Object.values(statusResult.schemas).flatMap(s => s.properties ?? []).filter(p => p.name === 'timing');
  assert.ok(timingFields.length);
});
test('new union options and structural changes are detected from unsaved source', () => {
  const original = fs.readFileSync(path.join(root, 'src/models/types.ts'), 'utf8');
  const updated = original.replace("'starter' | 'common' | 'uncommon' | 'rare' | 'event'", "'starter' | 'common' | 'uncommon' | 'rare' | 'event' | 'legendary'").replace('export interface StatusDefinition {', 'export interface StatusDefinition {\n  editorExample?: number;');
  const next = programFor(root, { 'src/models/types.ts': updated });
  const a = analyze(next, root, 'src/data/cards.ts');
  assert.ok(Object.values(a.schemas).some(s => s.values?.includes('legendary')));
  const changes = contractChanges(contracts(program, root), contracts(next, root));
  assert.ok(changes.some(c => c.name === 'Rarity' && c.message.includes('src/models/types.ts')));
  assert.ok(changes.some(c => c.name === 'StatusDefinition' && c.current.includes('editorExample')));
});
test('property snippets merge and preserve unrelated fields', () => {
  const result = mergeProperties("{ id: 'test', cost: 1, categories: ['attack'] }", "categories: ['attack', 'noMotion'],");
  assert.match(result, /id: 'test'/); assert.match(result, /cost: 1/); assert.match(result, /categories: \['attack', 'noMotion'\]/);
  assert.throws(() => mergeProperties('{}', 'categories: ['));
});

test('scalar forms preserve free properties, top-level literals and restricted choices',()=>{
  const file='src/data/ui.ts';
  const source=`export const free={pct:0,point:{x:-1.5},gap:4,label:'test',enabled:true};
    export const text='free', flag=false, amount=7;
    export const literal:'only'='only';
    export const limited:{single:0,levels:0|25|100}={single:0,levels:25};
    export const fixed={amount:3} as const;`;
  const model=analyze(programFor(root,{[file]:source}),root,file);
  const type=(name,...keys)=>{
    let n=model.declarations.find(d=>d.name===name).node;
    for(const key of keys){
      while(n.kind==='wrap')n=n.inner;
      n=n.entries.find(e=>e.key===key).node;
    }
    return model.schemas[n.schema];
  };
  for(const path of [['pct'],['point','x'],['gap']])assert.equal(type('free',...path).kind,'number');
  assert.equal(type('free','label').kind,'string');
  assert.deepEqual(type('free','enabled').values,[false,true]);
  assert.equal(type('text').kind,'string');
  assert.equal(type('amount').kind,'number');
  assert.deepEqual(type('flag').values,[false,true]);
  assert.deepEqual(type('literal').values,['only']);
  assert.deepEqual(type('limited','single').values,[0]);
  assert.deepEqual([...type('limited','levels').values].sort((a,b)=>a-b),[0,25,100]);
  assert.deepEqual(type('fixed','amount').values,[3]);
});

test('real editor settings remain editable across data tabs',()=>{
  for (const [file,group,key,kind] of [
    ['bgm','AUDIO_SETTINGS','pauseOnBlur','boolean'],
    ['conversationTransitions','CONVERSATION_TRANSITIONS','showText','boolean'],
    ['voices','TITLE_VOICES','base','string'],
    ['voices','VOICE_COOLDOWN','strongReleaseFile','string'],
    ['epPresentation','PORTRAIT_SIGIL_EFFECT','requiredRelic','string'],
    ['reactions','REACTION_UI','thoughtFollow','number'],
    ['reactions','REACTION_UI','speechFollow','number'],
    ['reactions','REACTION_UI','thoughtTransparency','number'],
    ['reactions','REACTION_UI','speechTransparency','number'],
    ['reactions','REACTION_UI','thoughtTextTransparency','number'],
    ['reactions','REACTION_UI','speechTextTransparency','number'],
    ['statuses','MARKED_SENSITIVITY_MULTIPLIER',null,'number'],
  ]) {
    const model=analyze(program,root,'src/data/'+file+'.ts');
    const top=model.declarations.find(d=>d.name===group).node;
    const node=key?top.entries.find(e=>e.key===key).node:top;
    const schema=model.schemas[node.schema];
    if(kind==='boolean')assert.deepEqual(schema.values,[false,true],group);
    else assert.equal(schema.kind,kind,group);
  }
});

test('inferred scalar arrays stay editable while explicitly restricted choices stay enums', () => {
  const file='src/data/ui.ts';
  const source="export const freeNumbers = [1.1, 1.2, 1.3]; export const freeText = ['one', 'two']; export const choices: (1 | 2)[] = [1, 2]; export const pair: [number, 'fixed'] = [3, 'fixed'];";
  const model=analyze(programFor(root,{[file]:source}),root,file);
  const items=name=>model.declarations.find(d=>d.name===name).node.items.map(n=>model.schemas[n.schema]);
  assert.ok(items('freeNumbers').every(s=>s.kind==='number'));
  assert.ok(items('freeText').every(s=>s.kind==='string'));
  assert.ok(items('choices').every(s=>s.kind==='enum'&&s.values.includes(1)&&s.values.includes(2)));
  assert.equal(items('pair')[0].kind,'number');
  assert.deepEqual(items('pair')[1].values,['fixed']);
});
