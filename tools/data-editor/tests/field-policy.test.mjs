import test from 'node:test';
import assert from 'node:assert/strict';
import { numericPolicy, numericWarnings, duplicateIdentifierStarts, updateLiteralModel } from '../public/field-policy.js';
import { referenceFieldRule } from '../public/reference-fields.js';
import { editLiteral, numericEdits, referenceSignature } from '../literal-edit.mjs';
import { analyze, programFor, hash } from '../schema.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const file = 'src/data/enemies.ts';
const program = programFor(root);
const model = analyze(program, root, file);

test('enemy aftershocks use a status reference and a positive integer count', () => {
    const declaration = 'ENEMY_AFTERSHOCKS_OVERLOAD';
    const entry = model.declarations.find(d => d.name === declaration);
    assert.ok(entry);
    assert.deepEqual(referenceFieldRule('effect', declaration), ['statuses', 'key']);
    const policy = numericPolicy('stacks', { declaration });
    assert.equal(policy.step, 1);
    for (const n of [0, 1.5]) assert.ok(numericWarnings(n, policy).length);
    assert.deepEqual(numericWarnings(1, policy), []);
});

test('numeric batch changes preserve formatting, comments, negative values and later offsets',()=>{
    const portraitFile='src/data/characterPortraits.ts';
    const m=analyze(program,root,portraitFile);
    const before=m.source;
    const after=before.replace('displayHeight: 560, offsetX: 0, offsetY: 0','displayHeight: 812.5, offsetX: -23, offsetY: 100');
    const edits=numericEdits(before,after);
    assert.equal(edits.length,3);
    for(const edit of edits) updateLiteralModel(m,{start:edit.start,end:edit.end},edit.replacement,Number(edit.replacement),hash(after));
    assert.equal(m.source,after);
    for(const n of m.declarations.flatMap(d=>nodes(d.node))) assert.equal(n.source,m.source.slice(n.start,n.end));
    for(const change of [before.replace('offsetX','offsetZ'),before.replace('offsetX: 0','offsetX: 0, extra: true'),before.replace('displayHeight: 560','displayHeight: calc(560)'),before.replace('offsetX: 0','offsetX: 1e999')]) assert.equal(numericEdits(before,change),null);
});

test('reference candidates are invalidated by names and IDs, not placement or effect values',()=>{
    const source="const CARD_DEFINITIONS = defineCardRegistry({a:defineCard({name:l('A','エー'), effects:[effect('damage',2)]})});";
    assert.equal(referenceSignature(source),referenceSignature(source.replace(",2)",",7)")));
    for(const changed of [source.replace("'エー'","'ビー'"),source.replace('{a:', '{b:')]) assert.notEqual(referenceSignature(source),referenceSignature(changed));
    const portrait="const CHARACTER_PORTRAITS = { A: {displayHeight:560}, B:'A' };";
    assert.equal(referenceSignature(portrait),referenceSignature(portrait.replace('560','800')));
    assert.notEqual(referenceSignature(portrait),referenceSignature(portrait.replace(' A:', ' Other:')));
});
test('portrait flash controls guide tint intervals, cycle timing and color ranges', () => {
    assert.equal(numericPolicy('tintRatio').step, 0.01);
    for (const [key, value] of [['tintRatio', 1], ['tintRatio', 0], ['damageFlashCount', 1.5], ['damageCycleDuration', 0], ['maxTintDuration', -1], ['orgasmColor', 0x1000000]]) {
        assert.ok(numericWarnings(value, numericPolicy(key)).length > 0, key);
    }
    for (const [key, value] of [['tintRatio', 0.45], ['damageFlashCount', 2], ['damageCycleDuration', 160], ['maxTintDuration', 72], ['orgasmColor', 0xffc9e3]]) {
        assert.deepEqual(numericWarnings(value, numericPolicy(key)), []);
    }
});
function nodes(n) { return [n, ...[...(n.args ?? []), ...(n.items ?? []), ...(n.entries ?? []).map(e => e.node), ...(n.inner ? [n.inner] : [])].flatMap(nodes)]; }
test('data expressions resolve to local and imported data declarations', () => {
    const all = model.declarations.flatMap(d => nodes(d.node));
    const reference = all.find(n => n.source === 'manIntrusionPart');
    const definition = model.declarations.find(d => d.name === 'manIntrusionPart').node;
    assert.equal(reference.definition.file, file);
    assert.equal(reference.definition.start, definition.start);
    const source = `import { CARD_DEFINITIONS } from './cards'; const ref = CARD_DEFINITIONS;`;
    const imported = analyze(programFor(root, { [file]: source }), root, file).declarations[0].node;
    assert.equal(imported.definition.file, 'src/data/cards.ts');
    assert.equal(imported.definition.name, 'CARD_DEFINITIONS');
});
test('intent IDs only warn for duplicates inside the same collection', () => {
    const src = `const enemies = { a: { id: 'a', intents: [{id:'attack'}, {id:'other'}], intents_E:[{id:'attack'}] }, b: {id:'b', intents:[{id:'attack'}]} };`;
    const m = analyze(programFor(root, { [file]: src }), root, file);
    assert.equal(duplicateIdentifierStarts(m).size, 0);
    const duplicate = analyze(programFor(root, { [file]: src.replace("id:'other'", "id:'attack'") }), root, file);
    assert.equal(duplicateIdentifierStarts(duplicate).size, 2);
    const duplicateEnemy = analyze(programFor(root, { [file]: src.replace("id:'b'", "id:'a'") }), root, file);
    assert.equal(duplicateIdentifierStarts(duplicateEnemy).size, 2);
});
test('probability steps and numerical warnings respect signed and percentage contexts', () => {
    assert.equal(numericPolicy('requiredOrgasmCount').step, 1);
    assert.equal(numericWarnings(-1, numericPolicy('requiredOrgasmCount')).length, 1);
    assert.equal(numericWarnings(1.5, numericPolicy('requiredOrgasmCount')).length, 1);
    assert.equal(numericWarnings(50, numericPolicy('requiredOrgasmCount')).length, 0);
    assert.equal(numericPolicy('chance').step, 0.01);
    assert.equal(numericWarnings(-0.1, numericPolicy('chance')).length, 1);
    assert.equal(numericWarnings(1.1, numericPolicy('chance')).length, 1);
    assert.equal(numericWarnings(0.333, numericPolicy('chance')).length, 0);
    for (const key of ['bodyOffsetY', 'priority', 'order', 'chanceBonusPerStack']) assert.equal(numericWarnings(-2, numericPolicy(key)).length, 0, key);
    assert.equal(numericWarnings(-1, numericPolicy('cost')).length, 1);
    assert.equal(numericWarnings(0, numericPolicy('maxEp')).length, 0);
    assert.equal(numericWarnings(101, numericPolicy('value', { kind: 'hpPercent' })).length, 1);
    assert.equal(numericWarnings(1.1, numericPolicy('amount', { kind: 'setEpReserveRatio' })).length, 1);
    assert.equal(numericPolicy('amount', { kind: 'setEpRatio' }).step, 0.01);
    for (const value of [-0.1, 1.1]) assert.equal(numericWarnings(value, numericPolicy('amount', { kind: 'setEpRatio' })).length, 1);
    for (const value of [0, 0.5, 1]) assert.equal(numericWarnings(value, numericPolicy('amount', { kind: 'setEpRatio' })).length, 0);
    assert.equal(numericWarnings(-1, numericPolicy('amount', { kind: 'setEpReserve', effect: true })).length, 1);
    assert.equal(numericWarnings(3, numericPolicy('amount', { kind: 'setEpReserve', effect: true })).length, 0);
    assert.equal(numericWarnings(1.5, numericPolicy('amount', { percentOf: 'targetMaxEp' })).length, 0);
    assert.equal(numericWarnings(-2, numericPolicy('amount', { effect: false })).length, 0);
});
test('literal fast edits preserve source and node ranges through sequential edits', () => {
    const m = structuredClone(model), all = m.declarations.flatMap(d => nodes(d.node));
    const text = all.find(n => n.kind === 'string' && n.value.length > 5 && !n.definition);
    for (const value of ['Changed text with a longer length.', 'Short.', 'Line 1\n"Line 2"']) {
        const replacement = JSON.stringify(value);
        const result = editLiteral(m.source, { start: text.start, end: text.end, original: text.source, replacement });
        updateLiteralModel(m, text, replacement, value, hash(result));
        assert.equal(m.source, result);
        assert.equal(m.sourceHash, hash(result));
        for (const n of all) assert.equal(m.source.slice(n.start, n.end), n.source);
        const updated = analyze(programFor(root, { [file]: m.source }), root, file);
        const actual = updated.declarations.flatMap(d => nodes(d.node)).find(n => n.source === 'manIntrusionPart');
        const fast = all.find(n => n.source === 'manIntrusionPart');
        assert.deepEqual(fast.definition, actual.definition);
    }
});
test('literal endpoint cannot alter structure or use stale offsets', () => {
    const source = `const data = { text: 'original', chance: 0.5 };`;
    const start = source.indexOf("'original'"), end = start + "'original'".length;
    assert.throws(() => editLiteral(source, { start, end, original: "'wrong'", replacement: "'updated'" }));
    for (const replacement of ['process.exit()', "'x'; const injected = 1", '2', "'x', other: 'y'"]) assert.throws(() => editLiteral(source, { start, end, original: "'original'", replacement }));
    const i = source.indexOf('0.5');
    const flag='const enemyLimit = false;', startFlag=flag.indexOf('false');
    const toggle=replacement=>editLiteral(flag,{start:startFlag,end:startFlag+5,original:'false',replacement});
    assert.equal(toggle('true'),flag.replace('false','true'));
    assert.throws(()=>toggle('1'));
    assert.equal(editLiteral(source, {start:i,end:i+3,original:'0.5',replacement:'-0.25'}), source.replace('0.5','-0.25'));
});

import {paletteValue} from '../public/field-policy.js';
test('palette recognizes single literal terms, ribbon stops, named shield colours and hexadecimal numbers',()=>{
    const term={kind:'string',value:'#478dc7'};
    assert.equal(paletteValue(term,'CARD_SYSTEM_TERM_COLOR','CARD_SYSTEM_TERM_COLOR'),'#478dc7');
    assert.equal(paletteValue(term,'0','RIBBON_HUD'),'#478dc7');
    for(const key of ['shieldEdge','shieldFill','highlight'])
        assert.equal(paletteValue({kind:'number',value:5},key,'BLOCK_PRESENTATION'),'#000005');
    assert.equal(paletteValue({kind:'number',source:'0xff1100',value:0xff1100},'future','FUTURE'),'#ff1100');
    assert.equal(paletteValue({kind:'number',value:160},'colorDuration','FUTURE'),undefined);
    assert.equal(paletteValue({kind:'number',value:.72},'gainSilver','BLOCK_PRESENTATION'),undefined);
    assert.equal(paletteValue({kind:'expression',source:'other.color'},'color','CONVERSATIONS'),undefined);
});
