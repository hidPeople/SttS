import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { EventEmitter } from 'node:events';
const load=(file,names,dependencies={})=>{
 const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const text=source.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(source).replace(/^export\s+/, '')).join('\n');
 const js=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 return new Function(...Object.keys(dependencies),js+';return {'+names.join(',')+'};')(...Object.values(dependencies));
};
const {blockImpact}=load('src/models/blockImpact.ts',['blockImpact']);
const {BLOCK_PRESENTATION:STYLE}=load('src/data/blockPresentation.ts',['BLOCK_PRESENTATION']);

test('only consumed block causes presentation; equal damage is a full guard and overflow breaks',()=>{
 assert.equal(blockImpact(5,3,0,true),'guard');
 assert.equal(blockImpact(5,5,0,true),'guard');
 assert.equal(blockImpact(5,7,2,true),'break');
 assert.equal(blockImpact(5,7,7,false),undefined);
 assert.equal(blockImpact(5,7,7,true),undefined);
 assert.equal(blockImpact(0,7,7,true),undefined);
 assert.equal(blockImpact(5,0,0,true),undefined);
});

const source=ts.createSourceFile('battle.ts',fs.readFileSync('src/scenes/BattleScene.ts','utf8'),ts.ScriptTarget.Latest,true);
const cls=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
const code=ts.transpileModule('class Battle {'+cls.members.filter(n=>['waitForBattleUi','applyEffectHpDamage','showBlockResultEffect','playDamageEffect'].includes(n.name?.getText(source))).map(n=>n.getText(source)).join('\n')+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
class Player { hp=30; maxHp=30; block=5; takeHpDamage(amount){const absorbed=Math.min(this.block,amount);this.block-=absorbed;this.hp-=amount-absorbed;return amount-absorbed;} takeDirectHpDamage(amount){this.hp-=amount;} }
class Enemy extends Player {}
const {impactSound,BLOCK_SOUND_GAP_MS}=load('src/data/soundEffects.ts',['impactSound','BLOCK_SOUND_GAP_MS']);
const cues=[];
const dependencies={Player,Enemy,blockImpact,PORTRAIT_OVERLAY_STYLE:{partScale:{M:.5}},PLAYER_EFFECT_X:145,impactSound,BLOCK_SOUND_GAP_MS,
 playSpriteEffect(){},DAMAGE_SPRITE_EFFECTS:{},playSe:cue=>cues.push(cue)};
const Battle=new Function(...Object.keys(dependencies),code+';return Battle;')(...Object.values(dependencies));
function battle(){
 const b=new Battle(),events=[];b.player=new Player();b.refreshPlayerPortrait=()=>{};
 b.playerBars={ribbon:{impactBlock(before,after,broken){b.blockPresentation={before,after,broken};}}};
 Object.assign(b,{sys:{isActive:()=>true},playerBody:{},playerEffectY:()=>250,beginPlayerPortraitFactor:()=>()=>events.push('release'),modifiedPlayerHpDamage:n=>n,enemyHpAttackMotion(){},showHpDamageBarChip(){events.push('hpBar');},playDamageEffect(){events.push('hit');},showDamageNumber(){events.push('number');},flashPlayer(){events.push('flash');},addHpDamageBattleLog(){},blockEffects:{guard(){events.push('guard');},break(){events.push('break');return new Promise(resolve=>b.finishBreak=resolve);}}});
 return {b,events};
}
test('overflow awaits the fracture lead-in before the usual HP hit; full guard never flashes player damage',async()=>{
 const {b,events}=battle();const action=b.applyEffectHpDamage({},b.player,7,{source:'enemyIntent',actor:new Enemy()},{messages:[]});
 assert.deepEqual(events,['break']);assert.equal(b.player.hp,28);assert.equal(b.player.block,0);
 b.finishBreak();await action;assert.deepEqual(events,['break','hpBar','hit','number','flash','release']);
 assert.deepEqual(b.blockPresentation,{before:5,after:0,broken:true});
 const full=battle();await full.b.applyEffectHpDamage({},full.b.player,5,{source:'enemyIntent',actor:new Enemy()},{messages:[]});
 assert.deepEqual(full.events,['guard','hpBar','hit','number','release']);assert.equal(full.b.player.hp,30);
 assert.equal(full.b.blockPresentation.broken,false);
});
test('self damage bypasses block and scene shutdown cancels the delayed hit safely',async()=>{
 const self=battle();await self.b.applyEffectHpDamage({},self.b.player,2,{source:'card',actor:self.b.player},{messages:[]});
 assert.equal(self.b.player.block,5);assert.ok(!self.events.includes('guard'));
 const stopped=battle();const action=stopped.b.applyEffectHpDamage({},stopped.b.player,7,{source:'enemyIntent',actor:new Enemy()},{messages:[]});
 stopped.b.sys.isActive=()=>false;stopped.b.finishBreak();await action;assert.deepEqual(stopped.events,['break','release']);
});

test('slash starts before either shield sound, including the fracture lead-in',async()=>{
 for(const [amount,response] of [[5,'blockGuard'],[7,'blockBreak'],[0,undefined]]){
  cues.length=0;
  const {b}=battle();
  const timers=[];
  delete b.playDamageEffect;
  b.time={delayedCall:(delay,callback)=>timers.push({delay,callback})};
  const action=b.applyEffectHpDamage({attackAttribute:'slice'},b.player,amount,{source:'enemyIntent',actor:new Enemy()},{messages:[]});
  b.finishBreak?.();
  await action;
  assert.equal(timers.length,1);
  assert.equal(timers[0].delay,110);
  assert.equal(cues.length,0);
  timers[0].callback();
  assert.equal(cues.length,1);
  const offsets=cues[0].map(layer=>[layer.sound,layer.delayMs??0]);
  assert.deepEqual(offsets,response?[['slice',0],[response,100]]:[['slice',0]]);
 }
});
test('a dedicated enemy cue still allows a shield sound without a duplicate attack',()=>{
 const {b}=battle();
 cues.length=0;
 delete b.playDamageEffect;
 b.playDamageEffect('strike',0,0,5,{source:'enemyIntent',sourceId:'slime',intent:{id:'ramming'}},'guard');
 assert.deepEqual(cues,[[{sound:'blockGuard',delayMs:100}]]);
});

class Shape extends EventEmitter {
 active=true; x=0; y=0;
 setPosition(x,y){this.x=x;this.y=y;return this;}
 destroy(){this.active=false;this.emit('destroy');}
}
for(const name of ['setDepth','setScale','setStrokeStyle','setRotation','fillStyle','fillPoints','lineStyle','strokePoints','lineBetween']) Shape.prototype[name]=function(){return this;};
const pipelines=new Map();
class Sprite extends Shape {
 postPipelines=[{external:true}];
 setPostPipeline(name){const pipeline=new (pipelines.get(name))({});this.postPipelines.push(pipeline);return this;}
 removePostPipeline(pipeline){this.postPipelines=this.postPipelines.filter(p=>p!==pipeline);return this;}
}
const Phaser={GameObjects:{Sprite,Rectangle:Shape},Math:{Clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),Vector2:class {constructor(x,y){this.x=x;this.y=y;}}},Renderer:{WebGL:{Pipelines:{PostFXPipeline:class {}}}}};
const sounds=[];
const {BlockEffects}=load('src/ui/blockEffects.ts',['BlockEffects'],{Phaser,STYLE,playSe:key=>sounds.push(key)});
function scene(){
 const tweens=[],timers=[];
 const events=new EventEmitter(); // Phaser EventEmitter accepts listener context.
 const bus={once:(event,fn,context)=>events.once(event,fn.bind(context)),emit:(event)=>events.emit(event)};
 return {events:bus,sys:{renderer:{gl:{},pipelines:{addPostPipeline:(name,type)=>pipelines.set(name,type)}}},add:{graphics:()=>new Shape(),ellipse:()=>new Shape(),rectangle:()=>new Shape()},tweens:{add(config){const tween={config,removed:false,remove(){this.removed=true;}};tweens.push(tween);return tween;}},time:{delayedCall(duration,callback){const timer={duration,callback,removed:false,remove(){this.removed=true;}};timers.push(timer);return timer;}},tweenList:tweens,timerList:timers};
}
test('successive metallic effects reuse one pipeline, finish disabled, and preserve unrelated effects',()=>{
 const s=scene(),fx=new BlockEffects(s),body=new Sprite();
 sounds.length=0;
 fx.gain(body,0,0);const pipeline=body.postPipelines[1];assert.equal(pipeline.passes,2);assert.equal(pipeline.active,true);
 fx.guard(body,0,0);assert.deepEqual(sounds,['blockGain']);assert.equal(body.postPipelines.length,2);assert.equal(pipeline.passes,1);
 s.tweenList.findLast(t=>t.config.targets===pipeline).config.onComplete();assert.equal(pipeline.active,false);
 s.events.emit('shutdown');assert.deepEqual(body.postPipelines,[{external:true}]);assert.ok(s.tweenList.every(t=>t.removed));
});
test('shutdown resolves pending fracture without spawning shards; destroying a sprite releases its pipeline',async()=>{
 const s=scene(),fx=new BlockEffects(s),body=new Sprite();fx.gain(body,0,0);body.destroy();assert.deepEqual(body.postPipelines,[{external:true}]);
 sounds.length=0;
 const promise=fx.break(undefined,0,0);assert.deepEqual(sounds,[]);assert.equal(s.timerList[0].duration,STYLE.breakLeadDuration);
 s.events.emit('shutdown');await promise;assert.equal(s.timerList[0].removed,true);
});

test('mouth damage uses one anchor and only scales the sprite',async()=>{
 const {b}=battle();
 b.player.block=0;
 b.damageEffectOrigin=part=>{assert.equal(part,'M');return {x:83,y:104};};
 let effect,number;
 b.playDamageEffect=(...args)=>effect=args;
 b.showDamageNumber=(...args)=>number=args;
 await b.applyEffectHpDamage({damageEffectPart:'M',attackAttribute:'blackLove'},b.player,2,{source:'enemyIntent',actor:new Enemy()},{messages:[]});
 assert.deepEqual(effect.slice(0,4),['blackLove',83,104,2]);
 assert.equal(effect.at(-1),.5);
 assert.deepEqual(number,[2,83,104,'hp']);
});
