import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const {ENEMY_INTENT_COLORS:colors}=await server.ssrLoadModule('/src/data/ui.ts');
await server.close();
const source=ts.createSourceFile('BattleScene.ts',fs.readFileSync('src/scenes/BattleScene.ts','utf8'),ts.ScriptTarget.Latest,true);
const cls=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
const methods=['enemyIntentDisplay','intentEffectTotal','layoutIntentSegments'].map(name=>cls.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n');
const code=ts.transpileModule(`class Harness {${methods}}`,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
const Harness=new Function('ENEMY_INTENT_COLORS','localize','STATUS_TIP_COLOR',`${code};return Harness;`)(colors,x=>x,'#ffaace');
const h=new Harness();h.player={};h.enemy={};h.effectAmount=e=>e.amount;h.effectRepeatCount=e=>e.times??1;h.modifiedPlayerHpDamage=x=>x*2;
h.intentPlayerEpDamagePreview=()=>({raw:7,modified:9});
h.modifiedEnemyEpDamage=amount=>amount;
const effect=(kind,target,amount,times=1)=>({kind,target,amount,times});

test('HP/EP self damage uses the same configured colors as attacks, without merging amounts',()=>{
 const intent={label:'test',effects:[effect('hpDamage','player',2),effect('hpDamage','self',3,2),effect('epDamage','self',5)]};
 const numbers=h.enemyIntentDisplay(intent).segments.filter(s=>s.color);
 assert.deepEqual(numbers.map(({sizeKey,...rest})=>rest),[{text:'4',bold:true,color:colors.hpDamage},{text:'+9',bold:true,color:colors.epDamage},{text:'6',color:colors.hpDamage},{text:'+5',color:colors.epDamage}]);
});
test('single self-damage types and zero values keep the correct color and omit empty sections',()=>{
 h.intentPlayerEpDamagePreview=()=>({raw:0,modified:0});
 for(const kind of ['hpDamage','epDamage']) {
  const segments=h.enemyIntentDisplay({label:'self',effects:[effect(kind,'self',3)]}).segments;
  assert.deepEqual(segments.filter(s=>s.color).map(({sizeKey,...rest})=>rest),[{text:kind==='epDamage'?'+3':'3',color:colors[kind]}]);
 }
 const segments=h.enemyIntentDisplay({label:'empty',effects:[effect('hpDamage','self',0),effect('epDamage','self',0)]}).segments;
 assert.equal(segments.some(s=>s.text.includes('self')),false);
});

test('alternate tables tint only the action name without a source prefix',()=>{
  const intent={label:'Strike',effects:[effect('hpDamage','player',3)]};
  const normal=h.enemyIntentDisplay(intent).segments;
  assert.equal(normal[0].color,undefined);
  for(const cause of [{causedByStatus:'Charm'},{causedByStatus:'Restraint'},{causedByRelic:'test'}]){
    const segments=h.enemyIntentDisplay({...intent,...cause}).segments;
    assert.deepEqual(segments[0],{text:'Strike ',color:'#ffaace'});
    assert.deepEqual(segments.slice(1),normal.slice(1));
  }
});

test('self values use one compact group with a smaller label',()=>{
 const display=effects=>h.enemyIntentDisplay({label:'Move',effects}).segments;
 const text=segments=>segments.map(s=>s.text).join('');
 h.intentPlayerEpDamagePreview=()=>({raw:6,modified:6});
 const ep=effect('epDamage','self',10);
 const parts=display([ep]);
 assert.equal(text(parts),'Move +6 (self +10)');
 assert.equal(parts.findIndex(s=>s.startsSelf),2);
 assert.deepEqual(parts.map(s=>s.sizeKey),[undefined,'epFontSize','bracketFontSize','selfLabelFontSize','selfEpFontSize','bracketFontSize']);
 assert.deepEqual(display([effect('hpDamage','player',3),effect('hpDamage','self',2),ep]).map(s=>s.sizeKey),
   [undefined,'numberFontSize','separatorFontSize','epFontSize','bracketFontSize','selfLabelFontSize','selfHpFontSize','separatorFontSize','selfEpFontSize','bracketFontSize']);
 assert.equal(text(display([effect('hpDamage','self',2),ep])),'Move +6 (self 2 / +10)');
 h.intentPlayerEpDamagePreview=()=>({raw:0,modified:0});
 assert.equal(text(display([ep])),'Move (self +10)');
});

test('self layout halves visible gaps including stroke padding without moving the other values apart',()=>{
 const make=(width,left,right)=>({
   width,style:{strokeThickness:3},setX(x){this.x=x;},
   context:{measureText:()=>({actualBoundingBoxLeft:1.5-left,actualBoundingBoxRight:width-right-1.5})},
 });
 const labels=[make(56,2,6),make(30,2,2),make(16,8,2),make(34,2,6),make(40,2,2),make(10,2,2)];
 assert.equal(h.layoutIntentSegments(labels,-1),186);
 assert.equal(h.layoutIntentSegments(labels,2),173);
 assert.deepEqual(labels.map(t=>t.x+173/2),[0,56,81,95,125,163]);
 assert.equal(labels.at(-1).x+labels.at(-1).width,-labels[0].x);
});
