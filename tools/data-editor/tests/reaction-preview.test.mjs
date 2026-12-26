import {reactionSections,reactionChanges} from '../public/reaction-list.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import {child} from '../public/conversation-fields.js';
import {programFor,analyze} from '../schema.mjs';
import {reactionPreview} from '../reaction-preview.mjs';
import {previewTiming,reactionFormatSource} from '../public/reaction-editor.js';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const program=programFor(root);
const run=(scenario={},initial=false)=>reactionPreview(program,root,{scenario,initial});

test('blocked reactions keep the original target even if the card preview would redirect',()=>{
    for(const s of [
        {card:'cowgirlRiding',other:'grunt',second:{InsertV:1}},
        {card:'cowgirlRiding',enemy:{InsertM:1}},
        {card:'blowjob',other:'grunt',second:{IntrudedM:1}},
        {card:'bite',other:'grunt',second:{InsertV:1}},
        {card:'hazyPiston',player:{Aftershocks:2}},
        {card:'thrash'},
    ]){
        const result=run({target:'slime',...s});
        assert.ok(result.blocked && !result.redirected,s.card);
        assert.match(result.options[0].quote.ja,/ちょっと無理そう/,s.card);
    }
});

test('preview identifies temporary cards by base name and suppresses peak while holding',()=>{
    const s={card:'rubOne',previousCard:'rubOneOut'};
    assert.match(run(s).options[0].quote.ja,/まだやる/);
    const near={...s,ep:9,maxEp:10};
    assert.match(run(near).options[0].quote.ja,/触ったら/);
    assert.equal(run({...near,armed:true}).options[0].bubble,'milk');
    assert.equal(run({},true).catalog.ui.headExcited,'heart');
});

test('Gagged male pool and turn energy priority',()=>{
    for(const card of ['blowjob','titjob']){
        const result=run({card,target:'grunt',enemy:{InsertM:1,Charm:1}});
        assert.deepEqual(result.options.map(r=>r.bubble),['wing','pant'],card);
        assert.deepEqual(result.options.map(r=>r.cry),['loose','sharp']);
        assert.equal(result.options[0].speech,false);
        assert.equal(result.options[1].speech,true);
    }
    const first=extra=>run({card:'strike',energy:0,peakedThisTurn:true,...extra}).options[0].quote.ja;
    assert.match(first({}),/休ませて/);
    assert.match(first({enemy:{InsertM:1}}),/動けないっ/);
    assert.match(first({paidAftershocks:true}),/限界/);
});

test('individual quote overrides preserve other choices and allow opting out of the row default',()=>{
    const {declarations}=analyze(program,root,'src/data/reactions.ts');
    const tables=declarations.find(d=>d.name==='REACTION_TABLES').node;
    const rows=tables.entries.flatMap(e=>e.node.items);
    const energy=rows.find(r=>child(r,'when')?.items.some(t=>t.value==='peakedThisTurn'));
    const [first,second]=child(energy,'quotes').items;
    const source=reactionFormatSource(energy,{cry:'lean'},new Map([[second,'normal']]));
    assert.ok(source.includes(first.source));
    assert.ok(source.includes(second.source.replace("'waist'","'normal'")));
    assert.ok(source.includes("cry: 'lean'"));
    const original=rows.find(r=>child(r,'quotes').items.some(q=>q.args));
    const quote=child(original,'quotes').items.find(q=>q.args);
    const updated=reactionFormatSource(original,{},new Map([[quote,'double']]));
    assert.ok(updated.includes("cry: 'double'"));
    assert.ok(updated.includes(quote.args[1].value));
    assert.deepEqual(run({card:'strike',energy:0,peakedThisTurn:true}).options.map(r=>r.cry),['loose','waist']);
});

test('all cards resolve to editable candidates with multiple targets, restrictions and damage traces',()=>{
    const {catalog}=run({},true);
    for(const {id:card} of catalog.cards){
        for(const patch of [{},{enemy:{InsertM:1}},{player:{Hunger:1},levels:{M:3,V:3},relic:{livingClothes:1}},{energy:0}]){
            const result=run({card,target:'grunt',other:'slime',ep:6,...patch});
            assert.ok(result.options.length>0,card);
            for(const r of result.options){
                assert.ok(r.quote.ja&&r.group,card);
                if(r.group==='REACTION_TABLES')assert.ok(r.entry&&r.row>=0&&r.slot>=0);
            }
        }
    }
});

test('automatic targets, card-specific quotes and exact edit positions',()=>{
    const s={card:'hazyPiston',player:{Aftershocks:2},target:'slime',other:'grunt',second:{InsertV:1}};
    const r=run(s);
    assert.ok(r.redirected&&r.flags.includes('male'));
    assert.equal(r.options.length,3);
    const source=fs.readFileSync(new URL('../../../src/data/cards.ts',import.meta.url),'utf8');
    for(const q of r.options){
        assert.equal(q.group,'CARD_DEFINITIONS');
        assert.ok(source.slice(q.start,q.start+300).includes(q.quote.ja));
    }
    assert.equal(run({...s,player:{Aftershocks:1}}).options[0].entry,'blocked');
    const clothes={card:'defend',block:1,relic:{livingClothes:true}};
    assert.equal(run(clothes).options[0].group,'CARD_DEFINITIONS');
    assert.equal(run({...clothes,block:0}).options[0].group,'REACTION_TABLES');
    assert.equal(run({...clothes,enemy:{InsertM:1}}).options[0].speech,false);
});

test('condition priorities, peak prediction, Gagged filtering, and idle threshold',()=>{
    const first=s=>run(s).options[0];
    assert.equal(first({player:{Fainted:1},energy:0}).group,'SILENT_REACTION');
    assert.notEqual(first({energy:0}).row,first({energy:0,paidAftershocks:true}).row);
    assert.notEqual(first({player:{Bound:1}}).row,first({player:{DesperateToCum:1}}).row);
    const riding={card:'cowgirlRiding',target:'grunt',ep:6};
    assert.notEqual(first(riding).row,first({...riding,armed:true}).row);
    const idle={event:'idle',enemy:{IntrudedM:1}};
    assert.ok(run(idle).options.every(q=>!q.speech));
    const limit=run({},true).catalog.ui.idleIntensityBelow;
    assert.equal(run({...idle,intensity:limit}).options.length,0);
    assert.ok(run({...idle,intensity:limit-1}).options.length);
    assert.equal(first({event:'portrait',ep:7}).row,first({event:'portrait',ep:8}).row);
});

test('portrait hover uses actual arousal levels and splits stored EP at the effective maximum',()=>{
    const base={event:'portrait',maxEp:10,ep:10};
    const hover=(heldAmount,player={},enemy={})=>run({...base,heldAmount,player,enemy}).options;
    assert.deepEqual(hover(9).map(o=>o.bubble),['milk','milk','milk']);
    assert.deepEqual(hover(10).map(o=>o.bubble),['honey','honey','honey','honey']);
    assert.equal(hover(10,{Aphrodisiac:2})[0].bubble,'honey');
    assert.equal(hover(10,{Horny:1})[0].bubble,'heart');
    assert.deepEqual(hover(10,{Horny:1,Aftershocks:10}).map(o=>o.bubble),['dizzy','honey']);
    for (const n of [9,10]){
        const thoughts=hover(n,{}, {IntrudedM:1});
        assert.equal(thoughts.length,n===9?2:4);
        assert.ok(thoughts.every(o=>!o.speech));
    }
    assert.deepEqual(run({event:'idle',heldAmount:10}).options,run({event:'idle'}).options);
});

test('touch duration includes the entrance and freezes an unfinished pose during exit',()=>{
    const painter={duration:430,exitMs:205};
    const t=previewTiming(painter,3000);
    assert.equal(t.total,3205);
    assert.deepEqual(t.at(3001),{elapsed:430,exit:1});
    assert.deepEqual(previewTiming(painter,120).at(140),{elapsed:120,exit:20});
    assert.equal(previewTiming(painter).end,930);
});

test('stored pleasure and addiction select the dedicated pool in the editor',()=>{
    for (const card of ['rubOneOut','rubOne','edging']) {
        const sample=run({card,heldAmount:1,player:{EdgingAddiction2:1}});
        assert.deepEqual(sample.options.map(r=>r.bubble),['heart','heart']);
        assert.ok(sample.flags.includes('edgingAddiction'));
    }
});

test('touch candidates keep exact flavor addresses and head priority for held, breathless, aroused and muted variants',()=>{
    function head(scenario){
        const {options}=run({event:'head',...scenario});
        for(const [slot,o] of options.entries()){
            assert.equal(o.group,'GLOBAL_FLAVORS');
            assert.equal(o.entry,'battle.portraitHeadTouch');
            assert.equal(o.slot,slot);
            assert.equal(o.row,options[0].row);
            assert.ok(o.start>0);
        }
        return options.map(o=>o.quote.ja);
    }
    const muted={enemy:{InsertM:1}},excited={ep:8,maxEp:10},held={heldAmount:1,...excited};
    assert.deepEqual(head(held),['「…だめっ♡」','「んっ…」']);
    assert.deepEqual(head({player:{MultipleOrgasms:1},...muted}),['（…だめっ♡）','「んっ…」']);
    assert.deepEqual(head(excited),['「……ぁあ♡」','「んっ…♡」']);
    assert.deepEqual(head({...muted,...excited}),['（…なんか…♡）','「んっ…♡」']);
    assert.deepEqual(head({...held,touchCount:2}),['「…今イくの我慢してるからっ♡」','「まっ、今ダメっ…♡」']);
    assert.deepEqual(head({...held,...muted,touchCount:4}),['（…今イきそうなのにっ♡）','（だめ…からだ、響いて…♡）']);
    assert.deepEqual(head({armed:true}),head({}));
    assert.notDeepEqual(head({enemy:{InsertV:1},...held}),head(held));
    assert.equal(run({event:'sigil',player:{TurnedOn:1}}).options[0].entry,'battle.portraitSigilTouch');
    assert.equal(run({event:'body',part:'M',touchCount:2}).options[0].entry,'battle.portraitBodyTouch');
    assert.match(run({event:'body',touchCount:4}).message,/\+2/);
    assert.match(run({event:'head',battle:'prologue',tipsPending:true,turn:2}).message,/Tips/);
    assert.ok(run({event:'head',battle:'prologue',tipsPending:true,turn:3}).options.length);
});
test('live index writes by slot in the real draft, retains untouched entries, and round trips through the simulator',()=>{
    const models=p=>['reactions','flavorCatalog','cards'].map(name=>analyze(p,root,'src/data/'+name+'.ts'));
    const sections=reactionSections(...models(program)),get=k=>sections.find(s=>s.key===k);
    assert.deepEqual(reactionChanges(sections),[]);
    const before=get('portrait').rows.map(r=>r.label);
    assert.ok(before.indexOf('息も絶え絶え')<before.indexOf('欲情Lv1以上'));
    assert.ok(before.indexOf('欲情Lv1以上')<before.indexOf('我慢値が最大EP以上'));
    const selected=run({event:'head',heldAmount:1}).options[1];
    const line=get('head').rows[selected.row].lines[selected.slot];
    assert.equal(line.edit.start,selected.start);
    line.values={bubble:'wing',cry:'sharp'};
    const idle=get('idle').rows;
    idle[0].lines[0].values.bubble='splash';
    idle.unshift(idle.pop());
    get('card-defend').rows[0].lines[1].values.bubble='gasp';
    const drafts=Object.fromEntries(reactionChanges(sections).map(c=>[c.target.file,c.source]));
    assert.equal(Object.keys(drafts).length,3);
    const updated=programFor(root,drafts,program);
    const actual=reactionPreview(updated,root,{scenario:{event:'head',heldAmount:1}}).options;
    assert.equal(actual[1].bubble,'wing');
    assert.equal(actual[1].cry,'sharp');
    assert.equal(actual[0].bubble,run({event:'head',heldAmount:1}).options[0].bubble);
    const result=reactionSections(...models(updated));
    const rows=k=>result.find(s=>s.key===k).rows;
    assert.equal(rows('idle')[1].lines[0].initial.bubble,'splash');
    assert.equal(rows('card-defend')[0].lines[1].initial.bubble,'gasp');
    for(const s of sections)assert.deepEqual(rows(s.key).flatMap(r=>r.lines.map(l=>l.quote)),s.rows.flatMap(r=>r.lines.map(l=>l.quote)));
});
