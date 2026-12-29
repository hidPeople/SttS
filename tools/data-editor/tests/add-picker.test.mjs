import test from 'node:test';
import assert from 'node:assert/strict';
import {additionTree} from '../schema.mjs';
import {propertyChoices,editedSource} from '../public/add-picker.js';
import {sourceLiteral} from '../public/source-format.js';
import {stagePlacement} from '../public/enemy-stage.js';

test('candidate editing keeps original TS, comments and untouched references detached from the draft',()=>{
    const source="defineEnemyIntent({label:l('old', '旧'), effects:[effect('hpDamage', 'player', 1, { /* a */ damageEffectPart:'V' })], conditions:[...shared]})";
    const root=additionTree(source),obj=root.args[0],name=obj.entries[0].node.args[1],damage=obj.entries[1].node.items[0];
    const changes=new Map([[name,sourceLiteral("新しい'名前")],[damage.args[2],'120'],[damage.args[3].entries[0].node,"'M'"]]);
    const edited=editedSource(source,changes);
    assert.equal(root.source,source);
    assert.equal(editedSource(source,changes,damage),"effect('hpDamage', 'player', 120, { /* a */ damageEffectPart:'M' })");
    assert.equal(additionTree(edited).args[0].entries[0].node.args[1].value,"新しい'名前");
    assert.ok(edited.includes('[...shared]'));
    assert.throws(()=>additionTree('3); const bad=(1'));
    assert.throws(()=>additionTree(''));
});
test('candidate properties exclude existing keys and reserve them for custom names',()=>{
    const env={model:{schemas:{num:{kind:'number'}}},defaultSource:()=> '0'};
    const props=propertyChoices({properties:[{name:'a',schema:'num'},{name:'b',schema:'num'}],index:'num'},additionTree('{a:2}'),env);
    assert.deepEqual(props.map(p=>p.key),['b',undefined]);
    assert.deepEqual(props[1].taken,['a']);
});
test('stage anchors apply only to incoming damage with a selected part',()=>{
    const at=(part,player=true)=>stagePlacement({M:{x:100,y:40}},part,{M:.5},player);
    assert.deepEqual(at('M'),{x:100,y:40,scale:.5});
    assert.deepEqual(at(undefined),{x:118,y:100,scale:1});
    assert.deepEqual(at('M',false),{x:460,y:100,scale:1});
});
