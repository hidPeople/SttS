import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {programFor,analyze} from '../schema.mjs';
import {reactionCards} from '../public/reaction-editor.js';
import {shapeDraft,shapeSource} from '../public/reaction-shape-editor.js';
import {literal} from '../public/sprite-values.js';
import {reactionStyles,reactionSettings,reactionTables,reactionWhen} from '../public/reaction-labels.js';
import {definitionPreview} from '../card-text-preview.mjs';
import {ruleSnapshot,ruleSeed,addRuleList} from '../public/rule-editor.js';
import {child,moveFrame} from '../public/conversation-fields.js';

const root=fileURLToPath(new URL('../../../',import.meta.url));
test('unsaved rule previews agree with game descriptions for both languages and owners',async()=>{
    const server=await createServer({root,configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
    try{
        const model=name=>server.ssrLoadModule('/src/models/'+name+'.ts');
        const {cardDescriptionLines,statusTipDescription,cardTermDescription}=await model('cardDescription');
        const {relicTipDescription}=await model('tipTerms');
        const {localizeGameText}=await model('gameText');
        const program=programFor(root);
        const {declarations,source,schemas}=analyze(program,root,'src/data/reactions.ts');
        const groupNode=group=>declarations.find(d=>d.name===group).node;
        for(const row of groupNode('REACTION_UI').entries)assert.ok(reactionSettings[row.key]);
        const ui=groupNode('REACTION_UI'),shapes=groupNode('REACTION_SHAPES'),defaults=literal(ui);
        for(const {key,node} of ui.entries)if(node.kind==='number')assert.equal(schemas[node.schema].kind,'number',key);
        const draft=(patches,values)=>{
            const edit=shapeDraft(source,shapes,patches,ui,{...defaults,...values});
            return edit?source.slice(0,edit.start)+edit.value+source.slice(edit.end):source;
        };
        const values={touchGap:-12,thoughtFollow:79,speechFollow:35,enemyLimit:!defaults.enemyLimit,
            speechTransparency:31,thoughtTransparency:12,speechTextTransparency:23,thoughtTextTransparency:7,thoughtLength:110,bodyToMiddle:22,middleToSmall:27,speechLength:39};
        const patches={'cloud/thought':{...literal(shapes).cloud.thought,follow:0,transparency:0},'wing/speech':{length:38,transparency:55,textTransparency:0}};
        const expected=Object.entries(values).reduce((s,[key,v])=>s.replace(key+': '+defaults[key],key+': '+v),source);
        assert.equal(shapeDraft(source,shapes,{},ui,defaults),undefined);
        assert.equal(draft({},values),expected);
        assert.equal(draft(patches,values),expected.replace(shapes.source,shapeSource(shapes,patches)));
        assert.equal(draft(patches,{}),source.replace(shapes.source,shapeSource(shapes,patches)));
        for(const table of groupNode('REACTION_TABLES').entries){
            assert.ok(reactionTables[table.key]);
            for(const row of table.node.items){
                assert.ok(reactionStyles[child(row,'bubble').value]);
                assert.doesNotMatch(reactionWhen(row).replace(/HP|EP|V\/A|Lv/g,''),/[a-z]/i);
            }
        }
        for(const [file,group] of [['cards','CARD_DEFINITIONS'],['statuses','STATUS_DESCRIPTIONS'],['relics','RELIC_DEFINITIONS']]){
            const defs=(await server.ssrLoadModule('/src/data/'+file+'.ts'))[group];
            const m=analyze(program,root,'src/data/'+file+'.ts');
            if(file==='cards'){
                const candidates=reactionCards(m);
                for(const id of ['defend','hazyPiston','dozeOff'])assert.ok(candidates.some(c=>c.id===id&&c.pool.length));
            }
            const entries=m.declarations.find(d=>d.name===group).node.entries.filter(e=>e.key);
            assert.ok(entries.length);
            for(const {key:entry,node} of entries){
                const render=pending=>definitionPreview(program,root,{group,entry,node:ruleSnapshot(node,pending),count:3});
                const result=render();
                for(const lang of ['ja','en']){
                    if(file==='cards'){
                        const text=lines=>lines.flat().map(s=>s.text).join('');
                        assert.equal(text(result[lang]),text(cardDescriptionLines(defs[entry],lang)),entry);
                        if(entry==='feverPiston'){
                            const tip=cardTermDescription('Aroused',false,lang);
                            assert.equal(result[lang].flat().find(s=>s.term==='Aroused')?.tip,tip);
                            assert.equal(definitionPreview(program,root,{group:'CARD_SYSTEM_TERMS',entry:'Aroused'})[lang],tip);
                        }
                        if(entry==='strike'){
                            const amount=child(node.args[0],'effects').items[0].args[2];
                            assert.match(text(render(new Map([[amount,31]]))[lang]),/31/);
                        }
                    }else{
                        assert.ok(result.variants.length);
                        for(const v of result.variants){
                            const expected=file==='statuses'?statusTipDescription(entry,lang,t=>localizeGameText(t,lang),v.owner,undefined,[],v.battle):relicTipDescription(defs[entry],3,lang);
                            assert.equal(v[lang],expected,entry+' '+lang);
                        }
                    }
                }
            }
        }
    }finally{await server.close();}
});

test('adding a condition does not rewrite empty nested conditions',()=>{
    const raw='effects: [{ conditions: [] }]';
    const obj={source:'{'+raw+'}',start:0,entries:[{key:'effects',start:1,end:1+raw.length}]};
    const source=addRuleList(obj,'conditions',ruleSeed('condition','status','Starvation'));
    assert.ok(source.includes(raw));
    assert.match(source,/conditions: \[condition\('status', 'has', .*Starvation/);
});

test('dragging frame nodes preserves time order, unit range and signed offsets',()=>{
    const flash=[{at:0,alpha:0},{at:.3,alpha:1},{at:.9,alpha:0},{at:1,alpha:0}];
    assert.deepEqual(moveFrame(flash,1,'alpha',.98,-.1),{at:.899,alpha:0});
    assert.deepEqual(moveFrame(flash,1,'alpha',-.2,1.5),{at:.001,alpha:1});
    assert.deepEqual(moveFrame(flash,0,'alpha',.4,.334),{at:0,alpha:.33});
    assert.deepEqual(moveFrame(flash,3,'alpha',.4,0),{at:1,alpha:0});
    const shake=[{at:0,y:0},{at:.6,y:4},{at:1,y:0}];
    assert.deepEqual(moveFrame(shake,1,'y',.8123,-9.7),{at:.812,y:-10});
});

test('new choice and repeat effects start with editable, well-formed child actions',()=>{
    const choice=ruleSeed('effect','chooseEffect',null,null,'choice2');
    assert.match(choice,/textId: 'choice2'/);
    assert.match(choice,/choices: \[effect\('drawCards', 'player', 1\), effect\('block', 'player', 1\)\]/);
    assert.match(ruleSeed('effect','repeatSequence'),/sequence: \[effect\('hpDamage'/);
    assert.match(ruleSeed('effect','removeStatus','Charm'),/'player', 0, .*Charm/);
    assert.match(ruleSeed('effect','clearConnections'),/'selectedEnemy', 0, /);
});
