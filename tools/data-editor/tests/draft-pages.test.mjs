import test from 'node:test';
import assert from 'node:assert/strict';
import {draftPages} from '../draft-pages.mjs';

test('draft links follow changed entries and point deletions to the parent',()=>{
    const base='const T=defineCardRegistry({a:{v:1}, b:2, c:3}); const L=[1,2];';
    const source='const T=defineCardRegistry({a:{v:1}, b:4, d:5}); const L=[1,3];';
    assert.deepEqual(draftPages({file:{base,source}}).map(p=>[p.declaration,p.key,p.entry,p.kind]),[
        ['T','b','b','変更'],['T','d','d','追加'],['T','c',null,'削除'],['L','1','1','変更']]);
    assert.deepEqual(draftPages({file:{base,source:base}}),[]);
});
