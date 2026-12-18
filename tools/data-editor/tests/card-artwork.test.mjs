import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { analyze, programFor } from '../schema.mjs';
import { literal } from '../public/sprite-values.js';
import { updateCardArtworkSource, restoreCardArtworkSource, validateArtworkValues, stepArtworkValue } from '../public/card-artwork-edit.js';
import { cardArtworkPreviewConfig } from '../card-artwork-preview.mjs';
import { validateCardArtworkReferences } from '../card-artwork-reference.mjs';

const root = process.cwd();
const file = 'src/data/cardAppearance.ts';
const program = programFor(root);
const model = analyze(program, root, file);
const entry = (m, id) => m.declarations.find(d => d.name === 'CARD_ARTWORK').node.entries.find(e => e.key === id).node;

test('preview gets frame, label geometry, rarity and card color from current source and drafts', () => {
  const config = cardArtworkPreviewConfig(program, root, 'rubOneOut');
  assert.equal(config.width, 160); assert.equal(config.height, 232);
  assert.equal(config.title.height, 29); assert.equal(config.bodyHeight, 76);
  assert.equal(config.frame.rimWidth, 5); assert.ok(config.name);
  assert.equal(cardArtworkPreviewConfig(program, root, 'crescentSlash').name, '三日月斬り');
  const draft = fs.readFileSync(file, 'utf8').replace('rimWidth: 5', 'rimWidth: 8');
  assert.equal(cardArtworkPreviewConfig(programFor(root, { [file]: draft }), root, 'rubOneOut').frame.rimWidth, 8);
});
test('preview save changes only edited battles, keeps one-line syntax, and handles optional values', () => {
  const node = entry(model, 'rubOneOut');
  const prologue = { ...literal(node).prologue, offsetX: 21.5, rotation: -30 };
  delete prologue.focusX;
  const source = updateCardArtworkSource(node, new Map([['prologue', prologue]]));
  assert.ok(!source.includes('\n')); assert.ok(!source.includes('"offsetX"'));
  const nextSource = model.source.slice(0, node.start) + source + model.source.slice(node.end);
  assert.equal(ts.createSourceFile('test.ts', nextSource, ts.ScriptTarget.Latest, true).parseDiagnostics.length, 0);
  const next = analyze(programFor(root, { [file]: nextSource }), root, file);
  assert.deepEqual(literal(entry(next, 'rubOneOut')).normal, literal(node).normal);
  assert.deepEqual(literal(entry(next, 'rubOneOut')).prologue, prologue);
});

test('a new battle can be configured before its image exists; invalid numerical settings are rejected', () => {
  const node = entry(model, 'defend');
  const source = updateCardArtworkSource(node, new Map([['prologue', { scale: 0.5, offsetX: -12 }]]));
  assert.match(source, /prologue: \{ scale: 0.5, offsetX: -12 \}/);
  assert.match(source, /normal:/);
  for (const values of [{ scale: 0 }, { scale: -1 }, { edgeFade: -1 }, { offsetY: NaN }, { rotation: Infinity }]) assert.throws(() => validateArtworkValues(values));
  validateArtworkValues({ offsetX: -80, rotation: -270, edgeFade: 0 });
});

test('flip config survives draft save and reload, keeps unrelated slots, and validates booleans', () => {
  const node = entry(model, 'strike'), original = literal(node);
  const normal = { ...original.normal, flipX: true, rotation: -4 };
  const source = updateCardArtworkSource(node, new Map([['normal', normal]]));
  const draft = model.source.slice(0, node.start) + source + model.source.slice(node.end);
  const next = analyze(programFor(root, { [file]: draft }), root, file);
  assert.deepEqual(literal(entry(next, 'strike')), { ...original, normal });
  assert.equal(cardArtworkPreviewConfig(programFor(root, { [file]: draft }), root, 'strike').artworkSettings.normal.flipX, true);
  const cleared = { ...normal }; delete cleared.flipX;
  const removed = updateCardArtworkSource(entry(next, 'strike'), new Map([['normal', cleared]]));
  assert.doesNotMatch(removed, /flipX/);
  validateArtworkValues({ flipX: false }); validateArtworkValues({ flipX: true });
  for (const flipX of [1, 0, 'true', null]) assert.throws(() => validateArtworkValues({ flipX }));
});

test('the two shared browser drawing modules transpile without runtime imports or game/tool dependencies', () => {
  for (const file of ['src/ui/cardArtworkCanvas.ts', 'src/models/cardArtworkGeometry.ts', 'src/models/cardArtworkVariants.ts']) {
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, removeComments: true } }).outputText;
    assert.doesNotMatch(output, /^import /m);
    assert.doesNotMatch(output, /Phaser|tools\//);
  }
});

test('part slots are exposed and preview edits preserve the other parts',()=>{
 for(const [card,parts] of [['pullout',['V','A','M']],['purge',['V','A','M']]]) {
  const config=cardArtworkPreviewConfig(program,root,card);
  assert.deepEqual(config.artworkParts,parts);
  for(const part of parts)assert.ok(config.artworkSettings['normal'+part]);
  if(card==='pullout')for(const part of ['V','A'])assert.ok(config.artworkSettings['prologue'+part]);
 }
 const node=entry(model,'pullout'),before=literal(node),values={...before.prologueA,offsetX:45,rotation:20};
 const source=updateCardArtworkSource(node,new Map([['prologueA',values],['normalM',{...before.normalM,offsetY:12,rotation:-8}]]));
 const draft=model.source.slice(0,node.start)+source+model.source.slice(node.end);
 const config=cardArtworkPreviewConfig(programFor(root,{[file]:draft}),root,'pullout');
 assert.deepEqual(config.artworkSettings.prologueA,values);
 assert.deepEqual(config.artworkSettings.prologueV,before.prologueV);
 assert.deepEqual(config.artworkSettings.normalA,before.normalA);
 assert.deepEqual(config.artworkSettings.normalM,{...before.normalM,offsetY:12,rotation:-8});
});

test('alias preview shares source placement while retaining the destination card presentation',()=>{
 const original=cardArtworkPreviewConfig(program,root,'rubOneOut');
 const alias=cardArtworkPreviewConfig(program,root,'rubOne');
 assert.equal(alias.artworkCardId,'rubOneOut');assert.deepEqual(alias.artworkReferences,['rubOneOut']);
 assert.deepEqual(alias.artworkSettings,original.artworkSettings);
 const strikeNode=entry(model,'strike');
 const aliasSource=model.source.slice(0,strikeNode.start)+"'rubOneOut'"+model.source.slice(strikeNode.end);
 const strikePreview=cardArtworkPreviewConfig(programFor(root,{[file]:aliasSource}),root,'strike');
 const strikeOriginal=cardArtworkPreviewConfig(program,root,'strike');
 assert.equal(strikePreview.name,strikeOriginal.name);
 assert.deepEqual(strikePreview.finish,strikeOriginal.finish);
 assert.equal(strikePreview.artworkCardId,'rubOneOut');
 assert.deepEqual(validateCardArtworkReferences(model),[]);
 const source=model.source.replace("rubOne: 'rubOneOut'","rubOne: 'missingArtwork'");
 const bad=analyze(programFor(root,{[file]:source}),root,file);
 const issues=validateCardArtworkReferences(bad);
 assert.ok(issues.some(i=>i.message.includes('missingArtwork')&&i.file===file&&i.line>0));
 const cycle=model.source.replace("rubOne: 'rubOneOut'","rubOne: 'rubOne'");
 assert.ok(validateCardArtworkReferences(analyze(programFor(root,{[file]:cycle}),root,file)).some(i=>i.message.includes('循環')));
 assert.throws(()=>cardArtworkPreviewConfig(programFor(root,{[file]:cycle}),root,'rubOne'),/循環/);
});

test('artwork arrows step from actual automatic values in the requested direction', () => {
  for (const [key, value, down, up] of [
    ['edgeFade',12,11,13], ['edgeFade',0,0,1], ['focusX',500.5,500,501],
    ['focusY',640,639,641], ['scale',0.15134,0.151,0.152], ['scale',0.001,0.001,0.002],
    ['rotation',0,-0.1,0.1], ['offsetX',-3.5,-4,-3], ['offsetY',0,-1,1],
  ]) {
    assert.equal(stepArtworkValue(key,value,-1),down);
    assert.equal(stepArtworkValue(key,value,1),up);
  }
});

test('diffuse placement persists, resets to shrink and discards only the requested image against the saved base', () => {
  assert.throws(() => validateArtworkValues({ edgeMode: 'unknown' }));
  const original = entry(model, 'pullout');
  const settings = literal(original);
  const changed = updateCardArtworkSource(original, new Map([
    ['normalV', { ...settings.normalV, edgeMode: 'diffuse' }],
    ['normalA', { ...settings.normalA, offsetX: 132 }],
    ['newSlot', { edgeMode: 'shrink' }],
  ]));
  const source = model.source.slice(0, original.start) + changed + model.source.slice(original.end);
  const draft = programFor(root, { [file]: source });
  const config = cardArtworkPreviewConfig(draft, root, 'pullout', model.source);
  assert.equal(config.artworkSettings.normalV.edgeMode, 'diffuse');
  const edited = entry(analyze(draft, root, file), 'pullout');
  const restored = restoreCardArtworkSource(edited, 'normalV', config.originalSlots);
  assert.equal(restored, updateCardArtworkSource(edited, new Map([['normalV', settings.normalV]])));
  assert.match(restored, /offsetX: 132/);
  assert.match(restored, /newSlot:/);
  const withoutNew = restoreCardArtworkSource(edited, 'newSlot', config.originalSlots);
  assert.doesNotMatch(withoutNew, /newSlot:/);
  assert.match(withoutNew, /edgeMode: 'diffuse'/);
  assert.equal(restoreCardArtworkSource(edited, 'normalM', config.originalSlots), changed);
});
