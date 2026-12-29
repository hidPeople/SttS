import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source=ts.createSourceFile('BattleScene.ts',fs.readFileSync('src/scenes/BattleScene.ts','utf8'),ts.ScriptTarget.Latest,true);
const scene=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
const method=['updateReticlePosition','drawEnemyReticle'].map(name=>scene.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n');
const code=ts.transpileModule(`class Harness {${method}}`,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
const fadeModule={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/ui/targetFade.ts','utf8'),{
 compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}
}).outputText)(fadeModule);
const Harness=new Function('CARD_HOVER','setTargetAlpha',`${code};return Harness;`)({nonTargetAlpha:0.6},fadeModule.setTargetAlpha);
test('only other live targets have white markers while hovering a playable hand slot',()=>{
 const h=new Harness(), colors=[];
 const [a,b,c]=h.enemyViews=[0,1,2].map(()=>({enemy:{isDefeated:false}}));
 h.enemyArea={}; h.reticlePulse={offset:0};
 h.enemyRestBounds=()=>({left:0,right:100,top:0,bottom:100});
 h.reticle={clear(){colors.length=0;},fillStyle(color){colors.push(color)},lineStyle(){},fillTriangle(){},strokeTriangle(){}};
 h.currentEnemyView=()=>a;
 h.cardViews=new Map([['card',{previewTargets:new Set([a.enemy,b.enemy,c.enemy])}]]);
 h.hoveredCardUid='card'; h.isHandCardReady=()=>true;
 h.updateReticlePosition();assert.deepEqual(colors,[0xffffff,0xffffff,0xf3c75f]);
 b.enemy.isDefeated=true;
 h.updateReticlePosition();assert.deepEqual(colors,[0xffffff,0xf3c75f]);
 const targets=h.cardViews.get('card').previewTargets;
 targets.delete(a.enemy);
 h.updateReticlePosition();assert.deepEqual(colors,[0xffffff]);
 h.hoveredCardUid=undefined;
 h.updateReticlePosition();assert.deepEqual(colors,[0xf3c75f]);
 h.hoveredCardUid='card';
 targets.clear();
 h.updateReticlePosition();assert.deepEqual(colors,[]);
 h.handSelection=()=>{}; h.updateReticlePosition();assert.deepEqual(colors,[0xf3c75f]);
 h.handSelection=undefined;h.hoveredCardUid=undefined;
 h.updateReticlePosition();assert.deepEqual(colors,[0xf3c75f]);
});
test('reticle clears defeated or missing targets on every pulse and redraws for a live target',()=>{
 const h=new Harness();let triangles=0,clears=0;
 h.reticle={clear(){triangles=0;clears++;},fillStyle(){},lineStyle(){},fillTriangle(){triangles++;},strokeTriangle(){}};
 h.enemyArea={};h.reticlePulse={offset:0};let view={enemy:{isDefeated:false}};
 h.currentEnemyView=()=>view;h.enemyRestBounds=()=>({left:0,right:100,top:0,bottom:100});
 h.updateReticlePosition();assert.equal(triangles,4);
 view.enemy.isDefeated=true;
 for(let i=0;i<3;i++){h.updateReticlePosition();assert.equal(triangles,0);}
 view={enemy:{isDefeated:false}};h.updateReticlePosition();assert.equal(triangles,4);
 view=undefined;h.updateReticlePosition();assert.equal(triangles,0);assert.equal(clears,6);
});

test('automatic hover dims only excluded bodies and clears on a change of hand context',()=>{
 const h=new Harness();
 const writes=[],pending=new Set();
 const scene={tweens:{add(t){pending.add(t);return {stop(){pending.delete(t);}};}}};
 const [a,b,c]=h.enemyViews=[0,1,2].map(i=>({enemy:{isDefeated:false},idleMotionLayer:{active:true,scene,alpha:1,setAlpha(v){writes.push(i);this.alpha=v;}}}));
 h.reticle={clear(){}}; h.enemyArea={}; h.currentEnemyView=()=>a;
 h.drawEnemyReticle=()=>{}; h.isHandCardReady=()=>true;
 const automatic={previewTargets:new Set([b.enemy]),automaticTargeting:true};
 h.cardViews=new Map([['auto',automatic],['manual',{previewTargets:new Set([a.enemy]),automaticTargeting:false}]]);
 const check=(uid,expected)=>{
   const before=h.enemyViews.map(v=>v.idleMotionLayer.alpha);
   h.hoveredCardUid=uid;h.updateReticlePosition();
   assert.deepEqual(h.enemyViews.map(v=>v.idleMotionLayer.alpha),before);
   assert.equal(pending.size,expected.filter((value,i)=>value!==before[i]).length);
   for(const t of pending){t.targets.alpha=t.alpha;t.onUpdate();t.onComplete();}
   pending.clear();
   assert.deepEqual(h.enemyViews.map(v=>v.idleMotionLayer.alpha),expected);
 };
 check('auto',[.6,1,.6]);
 writes.length=0;
 check('auto',[.6,1,.6]);assert.equal(writes.length,0);
 automatic.previewTargets=new Set([a.enemy,c.enemy]);
 check('auto',[1,.6,1]);
 check('manual',[1,1,1]);
 check('auto',[1,.6,1]);
 h.handSelection=()=>{};check('auto',[1,1,1]);
 h.handSelection=undefined;check('auto',[1,.6,1]);
 check(undefined,[1,1,1]);
 check('auto',[1,.6,1]);
 h.isHandCardReady=()=>false;check('auto',[1,1,1]);
 h.isHandCardReady=()=>true;check('auto',[1,.6,1]);
 h.currentEnemyView=()=>undefined;check('auto',[1,1,1]);
});
