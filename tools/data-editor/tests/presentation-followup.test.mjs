import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyze, programFor, contracts, contractChanges } from '../schema.mjs';
import { literal } from '../public/sprite-values.js';
import { help } from '../public/help.js';
import { numericPolicy, numericWarnings, isColorField } from '../public/field-policy.js';
import { glowPreviewState } from '../public/selection-glow-preview.js';
import { cardArtworkPreviewConfig } from '../card-artwork-preview.mjs';
import { cardTextPreview } from '../card-text-preview.mjs';
import { inspectModel } from '../semantics.mjs';

const root=process.cwd(),program=programFor(root);
test('rank zero and plain phrases are editable as data',()=>{
 const entries=analyze(program,root,'src/data/statuses.ts').declarations.find(d=>d.name==='STATUS_DESCRIPTIONS').node.entries;
 const base=entries.find(e=>e.key==='KeepingItTogether').node.args[0];
 assert.equal(base.entries.find(e=>e.key==='groupRank').node.value,0);
 assert.equal(base.entries.find(e=>e.key==='tipFlavor').node.callee,'l');
 const intro=base.entries.find(e=>e.key==='tipFlavorByBattle').node.items[0].entries;
 assert.equal(intro.find(e=>e.key==='battleId').node.value,'prologue');
 assert.match(intro.find(e=>e.key==='text').node.args[1].value,/身体の奥/);
 assert.ok(help.tipFlavorByBattle);
 assert.deepEqual(numericPolicy('groupRank'),{step:1,min:0,integer:true});
 const plain=analyze(program,root,'src/data/cardText.ts').declarations.find(d=>d.name==='TIP_PLAIN_PHRASES');
 assert.ok(help[plain.name]);
 assert.ok(plain.node.items.some(item=>item.value==='集中できない'));
});
test('reviewed source contracts and new editable declarations match the baseline',()=>{
 assert.deepEqual(contractChanges(JSON.parse(fs.readFileSync('tools/data-editor/schema-baseline.json','utf8')),contracts(program,root)),[]);
 for(const [file,names] of [['ui',['SELECTION_GLOW','END_TURN_PROMPT','HAND_BACKGROUND','CARD_HOVER','CARD_INSPECTION']],['cardText',['CARD_TEXT_PHRASES','CARD_BOOLEAN_CONDITIONS']],['cardAppearance',['CARD_ARTWORK','CARD_FRAME','CARD_RARITY_FINISH']]]) {
  const model=analyze(program,root,`src/data/${file}.ts`);
  for(const name of names){const decl=model.declarations.find(d=>d.name===name);assert.equal(decl.node.kind,'object');assert.ok(help[name]);}
 }
 const types=analyze(program,root,'src/models/types.ts');
 assert.ok(!types.declarations.some(d=>d.name==='BattleEventContext'&&!d.typeDefinition));
 const tips=analyze(program,root,'src/data/tutorialTips.ts');
 const walk=n=>[n,...[...(n.entries??[]).map(e=>e.node),...(n.items??[]),...(n.args??[])].flatMap(walk)];
 const arrays=tips.declarations.flatMap(d=>walk(d.node)).filter(n=>n.kind==='array'&&n.items.some(v=>v.value==='Starvation'));
 assert.ok(arrays.length);assert.ok(help.highlightPlayerStatuses);
});

test('hover and inspection forms expose number fields, nested shadow colors and documented controls',()=>{
 const model=analyze(program,root,'src/data/ui.ts');
 const find=name=>model.declarations.find(d=>d.name===name).node;
 const hover=find('CARD_HOVER');
 const scales=hover.entries.find(e=>e.key==='scales').node;
 assert.equal(scales.kind,'array'); assert.equal(scales.items.length,3);
 for(const n of scales.items) assert.equal(model.schemas[n.schema].kind,'number');
 for(const name of ['END_TURN_PROMPT','HAND_BACKGROUND','CARD_HOVER','CARD_INSPECTION']) {
  for(const entry of find(name).entries) assert.ok(help[entry.key],`${name}.${entry.key} needs help`);
 }
 assert.equal(isColorField('progressColor','CARD_INSPECTION'),true);
 assert.equal(isColorField('color','CARD_INSPECTION'),true);
 const smoke={declaration:'HAND_BACKGROUND'};
 for(const key of ['frontAlpha','backAlpha']) assert.deepEqual(numericPolicy(key,smoke),{step:0.01,min:0,max:1});
 assert.deepEqual(numericPolicy('turnFadeMs',smoke),{step:1,min:0,integer:true});
 for(const key of ['frontHeight','backHeight'])
   assert.deepEqual(numericPolicy(key,smoke),{step:1,min:1,max:720,integer:true});
 for (const key of ['frontSpeed','backSpeed']) assert.deepEqual(numericPolicy(key,smoke),{step:0.5});
 assert.ok(numericWarnings(721,numericPolicy('solidHeight',smoke)).length);
 const context={declaration:'CARD_HOVER'};
 assert.deepEqual(numericPolicy('nonTargetAlpha',context),{step:0.01,min:0,max:1});
 assert.equal(numericPolicy('scales',context).step,0.01);
 assert.ok(numericWarnings(0,numericPolicy('scales',context)).length);
 assert.ok(numericWarnings(1.5,numericPolicy('crowdingStartCount',context)).length);
 for(const key of ['bottomY','bottomYStep']) assert.deepEqual(numericWarnings(-7,numericPolicy(key,context)),[]);
 const inspection={declaration:'CARD_INSPECTION'};
 for(const key of ['progressAlpha','shadeAlpha','alpha']) assert.ok(numericWarnings(1.1,numericPolicy(key,inspection)).length);
 for(const key of ['detailScale','holdScale']) assert.ok(numericWarnings(0,numericPolicy(key,inspection)).length);
 assert.deepEqual(numericWarnings(-3,numericPolicy('offsetX',inspection)),[]);
 assert.ok(numericWarnings(-1,numericPolicy('blur',inspection)).length);
 const prompt={declaration:'END_TURN_PROMPT'};
 assert.ok(numericWarnings(0,numericPolicy('cycleDuration',prompt)).length);
 assert.deepEqual(numericWarnings(1,numericPolicy('minBrightness',prompt)),[]);
});

test('incomplete size stages and reversed hold timing are reported without compiling unrelated files',()=>{
 const original=analyze(program,root,'src/data/ui.ts');
 const model=structuredClone(original);
 const hover=model.declarations.find(d=>d.name==='CARD_HOVER').node;
 hover.entries.find(e=>e.key==='scales').node.items.pop();
 const inspection=model.declarations.find(d=>d.name==='CARD_INSPECTION').node;
 const start=inspection.entries.find(e=>e.key==='progressStartMs').node;
 const open=inspection.entries.find(e=>e.key==='openMs').node;
 open.value=start.value;
 const issues=inspectModel(model);
 assert.ok(issues.some(e=>e.path==='CARD_HOVER.scales'));
 assert.ok(issues.some(e=>e.path==='CARD_INSPECTION.openMs'));
 assert.ok(!inspectModel(original).some(e=>e.path.startsWith('CARD_HOVER')||e.path.startsWith('CARD_INSPECTION')));
});

test('glow/color/frame numeric guidance respects fractions, limits and declaration scope',()=>{
 const ctx={declaration:'SELECTION_GLOW',maxAlpha:0.6};
 assert.equal(numericPolicy('minAlpha',ctx).step,0.01);
 for(const [key,value] of [['minAlpha',0.7],['maxAlpha',1.1],['dimmedMultiplier',-1],['pulseDuration',0],['spread',-1],['strength',-1],['usableColor',0x1000000]])assert.ok(numericWarnings(value,numericPolicy(key,ctx)).length,key);
 assert.deepEqual(numericWarnings(0,numericPolicy('strength',ctx)),[]);
 for(const key of ['base','shadow','highlight'])assert.equal(isColorField(key,'CARD_RARITY_FINISH'),true);
 assert.equal(isColorField('background','CARD_FRAME'),true);
 assert.equal(isColorField('base','CARD_ARTWORK'),false);
 assert.ok(numericWarnings(0,numericPolicy('textureResolution',{declaration:'CARD_FRAME'})).length);
});

test('glow preview uses current config for pulse extremes, dimming and one-shot enemy fade',()=>{
 const config=literal(analyze(program,root,'src/data/ui.ts').declarations.find(d=>d.name==='SELECTION_GLOW').node);
 const {card:c,enemy:e}=config;
 assert.equal(glowPreviewState(config,0).cardAlpha,c.maxAlpha);
 assert.equal(glowPreviewState(config,c.pulseDuration/2).cardAlpha,c.minAlpha);
 assert.equal(glowPreviewState(config,0,true).cardAlpha,c.maxAlpha*c.dimmedMultiplier);
 assert.equal(glowPreviewState(config,e.riseDuration).enemyStrength,e.strength);
 assert.equal(glowPreviewState(config,e.riseDuration+e.fadeDuration).enemyStrength,0);
});

test('card previews pick up draft rarity colors and repetition phrases',()=>{
 const artwork='src/data/cardAppearance.ts',phrases='src/data/cardText.ts',cards='src/data/cards.ts';
 const art=fs.readFileSync(artwork,'utf8');
 const draft=programFor(root,{[artwork]:art.replace(/base: 0x[0-9a-f]+/g,'base: 0x123456'),
  [phrases]:fs.readFileSync(phrases,'utf8').replace("repeat: l(' ×{value}', '×{value}')","repeat: l(' repeat:{value}', '回数:{value}')"),
  [cards]:fs.readFileSync(cards,'utf8').replace("effect('hpDamage', 'selectedEnemy', 6, { attackAttribute: 'strike' })","effect('hpDamage', 'selectedEnemy', 6, { attackAttribute: 'strike', times: 2 })")});
 assert.equal(cardArtworkPreviewConfig(draft,root,'strike').finish.base,0x123456);
 const text=cardTextPreview(draft,root,'strike');
 assert.match(text.ja.flat().map(s=>s.text).join(''),/回数:2/);
 assert.match(text.en.flat().map(s=>s.text).join(''),/repeat:2/);
});


test('boolean condition phrases remain editable and draft text reaches card previews',()=>{
 const file='src/data/cardText.ts',cardFile='src/data/cards.ts';
 const p=programFor(root,{
  [file]:fs.readFileSync(file,'utf8').replace("yes: l('has an EP gauge', 'EPゲージを持つ')", "yes: l('EP available', 'EPあり確認')"),
  [cardFile]:fs.readFileSync(cardFile,'utf8').replace("conditions: [condition('block', 'gte', { target: 'player', value: 1 })]", "conditions: [condition('hasEp', 'eq', { target: 'selectedEnemy', value: true })]"),
 });
 const model=analyze(p,root,file);assert.deepEqual(model.issues,[]);
 const boolean=model.declarations.find(d=>d.name==='CARD_BOOLEAN_CONDITIONS').node;
 const fields=boolean.entries.find(e=>e.key==='hasEp').node.entries;
 assert.deepEqual(fields.map(e=>e.key),['yes','no']);
 assert.ok(help.blockToHpDamageAmount);
 const preview=cardTextPreview(p,root,'thornArmor');assert.deepEqual(preview.issues,[]);
 assert.match(preview.ja.flat().map(s=>s.text).join(''),/EPあり確認/);
 assert.match(preview.en.flat().map(s=>s.text).join(''),/EP available/);
 const arousal=cardTextPreview(p,root,'rubOne');
 assert.match(arousal.ja.flat().map(s=>s.text).join(''),/自身の欲情Lvを1段階上げる。/);
 assert.ok(arousal.en.flat().some(s=>s.term==='arousalLevel'));
});
