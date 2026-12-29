import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';
const server=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const {Player,Enemy}=await server.ssrLoadModule('/src/models/Combatants.ts');
const {PLAYER_DEFINITION}=await server.ssrLoadModule('/src/data/player.ts');
const {ENEMY_DEFINITIONS}=await server.ssrLoadModule('/src/data/enemies.ts');
const {CARD_DEFINITIONS}=await server.ssrLoadModule('/src/data/cards.ts');
const {FLAVOR_EVENTS,EP_DAMAGE_PARTS}=await server.ssrLoadModule('/src/models/types.ts');
const {heldEpTotal}=await server.ssrLoadModule('/src/models/epHold.ts');
const {evaluateConditions}=await server.ssrLoadModule('/src/models/conditions.ts');
const { connectedTargets, connectedParts, canCopyCard } = await server.ssrLoadModule('/src/models/comboRules.ts');
const { RELIC_DEFINITIONS } = await server.ssrLoadModule('/src/data/relics.ts');
await server.close();
const source=ts.createSourceFile('BattleScene.ts',fs.readFileSync('src/scenes/BattleScene.ts','utf8'),ts.ScriptTarget.Latest,true);
const cls=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
const names=['presentDefeatedEnemies','applyCardEffect','runEnemyReactionsForCardSelfEpDamageTiming','runEnemyReactionsForPlayerSelfEpDamage','enemyReactionRuleMatches','executeEffects','executeEffect','effectTargets','effectRepeatCount','effectRepeatContext','resolvePlayerEpDamageParts','normalizedEpDamageParts','cardEffectsInExecutionOrder','effectsByPriority','isEnemyTargetEffect','enemyWithStatus','uniqueEnemies'];
const code=ts.transpileModule(`class Harness {${names.map(name=>cls.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n')}}`,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
const Harness=new Function('heldEpTotal','connectedTargets','connectedParts','canCopyCard','RELIC_DEFINITIONS','Enemy','FLAVOR_EVENTS','EP_DAMAGE_PARTS','evaluateConditions','localize',code+';return Harness;')(heldEpTotal,connectedTargets,connectedParts,canCopyCard,RELIC_DEFINITIONS,Enemy,FLAVOR_EVENTS,EP_DAMAGE_PARTS,evaluateConditions,x=>x);
function setup(statuses){
 const h=new Harness(); h.flushComboActions=async()=>{}; h.queueComboEvent=()=>{};h.player=new Player(PLAYER_DEFINITION);h.enemyOrgasmsThisBattle=0;
 h.voiceTurn={paid:0,hpDamage:0};
 h.enemies=statuses.map(status=>{const e=new Enemy(ENEMY_DEFINITIONS.grunt);if(status)e.addStatus(status);return e;});h.enemy=h.enemies[0];
 h.battleEventContext=c=>({player:h.player,enemies:h.enemies,actor:h.player,source:'card',...c});
 h.counterCardTargetEnemy=()=>undefined;h.cardDisplayName=()=>'';h.cardPlayerEpDamagePreview=()=>0;h.cardWillCauseEnemyOrgasm=()=>false;h.playerEffectiveMaxEp=()=>h.player.maxEp;
 h.runEnemyReactionsForCardSelfEpDamageTiming=async()=>{};h.updateHud=()=>{};h.addFlavorEvent=()=>{};h.addRandomAmountFlavors=()=>{};
 h.mergeEffectExecutionResult=(target,result)=>{target.damagedEnemies=result.damagedEnemies;};h.effectAmountForContext=e=>e.amount;
 h.applyEffectStatus=async()=>{};h.events=[];
 h.applyEffectEpDamage=async(effect,target,amount,context,result)=>{
  if(target instanceof Enemy){target.hp=0;result.damagedEnemies.set(target,amount);h.events.push('enemy defeated');}
  else {h.events.push({amount,parts:h.resolvePlayerEpDamageParts(effect,context)});}
 };
 h.defeatedEnemyPresented=new Set();h.defeatEnemy=async()=>{h.events.push('victory check');};
 return h;
}
test('fixed EP self damage executes after the last enemy dies, before victory handling',async()=>{
 for(const id of ['blowjob','titjob']){
  const h=setup([undefined]);await h.applyCardEffect({definition:CARD_DEFINITIONS[id]},h.enemy);
  assert.equal(h.events[0],'enemy defeated');
  assert.deepEqual(h.events[1],{amount:.5,parts:[id==='blowjob'?'M':'B']});
  assert.equal(h.events.at(-1),'victory check');
 }
});

test('M self EP gag lasts only between Play and Resolved; only the charmed male target can establish InsertM',async()=>{
 for(const [id,initial,charmed,expected] of [
  ['blowjob',undefined,false,[false,true,false]],
  ['blowjob',undefined,true,[false,true,true]],
  ['blowjob','IntrudedM',true,[true,true,true]],
  ['blowjob','InsertM',false,[true,true,true]],
  ['titjob',undefined,true,[false,false,false]],
 ]){
  const h=setup([initial,undefined]), seen=[];
  if(charmed) h.enemy.addStatus('Charm');
  h.enemies[1].addStatus('Charm');
  delete h.runEnemyReactionsForCardSelfEpDamageTiming;
  h.combatantDisplayName=()=>''; h.battleRandom=()=>0;
  const gagged=()=>evaluateConditions([{kind:'playerState',operator:'has',playerState:'Gagged'}],h.battleEventContext({}));
  h.addFlavorEvent=(_,event)=>{if([FLAVOR_EVENTS.Card.Play,FLAVOR_EVENTS.Card.Resolved].includes(event))seen.push(gagged());};
  h.executeEffects=async(effects,c)=>{
   if(c.source==='card') seen.push(gagged());
   else for(const e of effects) c.actor.addStatus(e.status);
   return {damagedEnemies:new Map(),messages:[]};
  };
  await h.applyCardEffect({definition:CARD_DEFINITIONS[id]},h.enemy);
  assert.deepEqual(seen,expected);
  assert.equal(h.voiceTurn.lastOralCard,id==='blowjob');
  assert.equal(h.enemy.hasStatus('InsertM'),initial==='InsertM'||id==='blowjob'&&charmed&&!initial);
  assert.equal(h.enemies[1].hasStatus('InsertM'),false);
 }
});

test('both grunt variants select M actions in normal and charm pools',()=>{
 for(const def of [ENEMY_DEFINITIONS.grunt,ENEMY_DEFINITIONS.prologueGrunt]){
  const enemy=new Enemy(def), player=new Player(PLAYER_DEFINITION);
  for(const part of ['M','A','V']){
   enemy.statuses.clear(); enemy.addStatus('Insert'+part);
   for(const charmed of [false,true]){
    if(charmed) enemy.addStatus('Charm');
    const intent=enemy.currentIntent(player);
    if(part==='M'){
     assert.equal(intent.id,charmed?'lustfulIrrumatio':'irrumatio');
     assert.deepEqual(intent.effects.map(e=>[e.kind,e.target,e.amount]),[['epDamage','player',1],['hpDamage','player',2],['epDamage','self',charmed?10:7]]);
    } else assert.equal(intent.label.ja,charmed?'欲情高速ピストン':'連続ピストン');
   }
  }
 }
});

test('the M reaction requires the male trait, a free M and an unconnected reacting enemy',()=>{
 const h=setup([undefined,undefined]);
 const rule=h.enemy.reactionRules.find(r=>r.id==='maleInsertMReaction');
 assert.ok(rule);
 assert.ok(!new Enemy(ENEMY_DEFINITIONS.slime).reactionRules.some(r=>r.id===rule.id));
 const canReact=()=>evaluateConditions(rule.conditions,h.battleEventContext({actor:h.enemy}));
 h.enemy.addStatus('Charm');
 assert.equal(canReact(),true);
 for(const status of ['IntrudedM','InsertM']){
  h.enemies[1].addStatus(status);assert.equal(canReact(),false);h.enemies[1].statuses.clear();
 }
 h.enemy.addStatus('InsertV');assert.equal(canReact(),false);
});
test('cowgirl retains both self hits and their parts when one or both connected enemies die',async()=>{
 for(const killedCount of [1,2]){
  const h=setup(['InsertV','InsertA']);let hits=0;
  const original=h.applyEffectEpDamage;
  h.applyEffectEpDamage=async(...args)=>{if(args[1] instanceof Enemy&&++hits>killedCount)return;await original(...args);};
  await h.applyCardEffect({definition:CARD_DEFINITIONS.cowgirlRiding},h.enemy);
  assert.deepEqual(h.events.filter(e=>typeof e==='object'),[{amount:5,parts:['V']},{amount:5,parts:['A']}]);
  assert.equal(h.events.at(-1),'victory check');
 }
});
test('an A-only connection keeps A self damage after its enemy dies',async()=>{
 const h=setup(['InsertA']);await h.applyCardEffect({definition:CARD_DEFINITIONS.cowgirlRiding},h.enemy);
 assert.deepEqual(h.events.filter(e=>typeof e==='object'),[{amount:5,parts:['A']}]);
});
