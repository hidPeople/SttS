import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
import {programFor,analyze} from '../schema.mjs';
import {child} from '../public/conversation-fields.js';
import {enemyTables,conditionSource} from '../public/enemy-tables.js';
import {arrayChoices} from '../public/add-picker.js';
import {enemyPreview} from '../enemy-preview.mjs';
import {value} from '../card-text-preview.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const program=programFor(root),model=analyze(program,root,'src/data/enemies.ts');
const tables=id=>enemyTables(model,id);
function preview(id,scenario={},focus,lang='ja'){
    return enemyPreview(program,root,{data:tables(id).snapshot(),scenario,focus,lang});
}

test('all enemy tables, helpers and inherited actions match built definitions, with bilingual tips',async()=>{
    const server=await createServer({root,configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
    try{
        const {ENEMY_DEFINITIONS}=await server.ssrLoadModule('/src/data/enemies.ts');
        const {defineEnemyIntent}=await server.ssrLoadModule('/src/data/effectBuilders.ts');
        const {enemyIntentPool}=await server.ssrLoadModule('/src/data/intentPools.ts');
        for(const [id,d] of Object.entries(ENEMY_DEFINITIONS)){
            const data=tables(id).snapshot();
            for(const pool of data.pools){
                const expected=pool.key==='forced'?null:pool.key==='normal'?d.intents:enemyIntentPool(d,pool.key);
                if(expected)assert.equal(expected.length,pool.items.length);
                for(const [i,n] of pool.items.entries()){
                    const actual=defineEnemyIntent(value(n)),key=pool.key==='forced'?'forced:orgasmAftershocks':pool.key+':'+i;
                    if(expected){
                        assert.deepEqual(actual.conditions,JSON.parse(JSON.stringify(expected[i].conditions)),id+' '+key);
                        assert.deepEqual(actual.label,expected[i].label);
                        const parts=expected[i].effects.filter(e=>e.kind==='hpDamage'&&e.target==='player').map(e=>e.damageEffectPart);
                        const mouth=['irrumatio','lustfulIrrumatio'].includes(actual.id);
                        if(mouth)assert.deepEqual(parts,['M']);
                        else assert.ok(parts.every(p=>p===undefined));
                    }
                    for(const lang of ['ja','en']){
                        const result=enemyPreview(program,root,{data,focus:key,lang});
                        assert.equal(result.selected,key);
                        if(expected)assert.deepEqual(result.attacks.map(a=>a.part).filter(Boolean),expected[i].effects.map(e=>e.damageEffectPart).filter(Boolean));
                        assert.ok(result.tips.text.startsWith(actual.label[lang]));
                        assert.equal(result.forecast[0].text.trim(),actual.label[lang]);
                    }
                }
            }
        }
    }finally{await server.close();}
});
test('table priority, eligibility, chance bonuses, inactive pools and forced actions',()=>{
    const basic=preview('slimeColony',{player:{Aftershocks:2}},'normal:0');
    assert.equal(basic.active,'normal');
    assert.match(basic.tips.text,/行動成功率 60%/);
    assert.equal(basic.rows.filter(r=>r.rate).length,1);
    assert.equal(preview('slimeColony',{enemy:{Charm:1,Binding:1},player:{Bound:1}}).active,'b');
    assert.equal(preview('ForcedOrgasmMachine',{enemy:{Charm:1}}).active,'normal');
    assert.equal(preview('grunt',{forced:true}).active,'forced');
    const charm=preview('grunt',{enemy:{Charm:1},forced:true});
    assert.equal(charm.active,'e');
    assert.ok(charm.rows.filter(r=>r.rate).every(r=>r.eligible&&r.pool==='e'));
    assert.equal(preview('grunt',{enemy:{InsertM:1}}).key,'normal:3');
    assert.equal(preview('grunt',{cursor:1}).key,'normal:1');
    assert.ok(preview('prologueGrunt').sound.choices.length);
    assert.ok(tables('prologueGrunt').pools[0].items.every(a=>a.shared));
});
test('draft-only changes affect preview without touching source, condition expansion preserves part lists',()=>{
    const t=tables('grunt'),def=t.pools[0].items[0].node.args[0];
    const amount=child(def,'effects').items[0].args[2];
    const r=enemyPreview(program,root,{data:t.snapshot(new Map([[amount,31]]))});
    assert.match(r.tips.text,/31 ダメージ/);assert.equal(r.forecast[1].text,'31');assert.equal(amount.value,7);
    assert.match(conditionSource(t.expand(child(def,'conditions'))),/InsertA.*InsertV.*InsertM/);
});
test('catalog of add choices is non-mutating and lists alternatives for the actual schema',()=>{
    const n=child(tables('grunt').pools[0].items[0].node.args[0],'effects'),before=JSON.stringify(n);
    const options=arrayChoices({model,key:'effects',declaration:'ENEMY_DEFINITIONS',itemSchema:model.schemas[n.schema].element,
        refs:()=>[],defaultSource:()=>'',optionLabel:v=>v,catalog:{refs:{statuses:[],cards:[],relics:[]}}});
    assert.ok(options.some(c=>c.source.startsWith("effect('hpDamage', 'player'")));
    assert.ok(options.some(c=>c.source.startsWith("effect('epDamage', 'player'")));
    assert.equal(JSON.stringify(n),before);
});
