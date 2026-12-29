import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';
const server = await createServer({ resolve: { preserveSymlinks: true }, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const m = {};
try { for (const name of ['models/Deck','models/edging','models/epHold','models/Combatants','models/comboRules','models/cardTactics','models/conditions','models/statusRestrictions','models/statusRuntime','models/statusChanges','models/types','models/localization','models/RunState','models/saveCompatibility','data/cards','data/relics','data/player','data/enemies','data/statuses','data/soundEffects','data/effectBuilders']) Object.assign(m, await server.ssrLoadModule('/src/'+name+'.ts')); }
finally { await server.close(); }
const { Deck, ComboRelics, Player, Enemy, CARD_DEFINITIONS: cards, RELIC_DEFINITIONS: relics, PLAYER_DEFINITION, ENEMY_DEFINITIONS } = m;
const source = ts.createSourceFile('battle.ts',fs.readFileSync('src/scenes/BattleScene.ts','utf8'),99,true);
const cls = source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
const names = ['transformRubCards','enemyAction','enemyIntentEffectsInExecutionOrder','consumeStatusWithNotice','addEffectCardsToHand','applyStatusToCombatant','canApplyEnemyBodyPartStatus','enemyHasBodyPartStatus','bodyPartStatusForKind','enemyBodyPartStatus','drawCards','executeEffect','executeEffects','effectTargets','effectRepeatCount','effectRepeatContext','resolvePlayerEpDamageParts','normalizedEpDamageParts','cardPlayBlockReason','cardPrimaryTargetEnemy','selectEnemy','cardTargetOccupancyMessage','rejectCardPlay','highlightCardRejection','playCard','resolveFlavorLines','cardEffectsInExecutionOrder','effectsByPriority','isEnemyTargetEffect','queueComboEvent','flushComboActions','presentDefeatedEnemies','applyCardEffect','applyExclusiveStatus','highestStatusInGroup'];
names.push('cardDisplayRule','armEpHold','refreshEpHold','applyEffectStatus','applyStatusToCombatantWithTriggers');
const js = ts.transpileModule('class Harness {'+names.map(name=>cls.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n')+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
const deps = {...m, playSe() {}, ICON_HUD_LAYOUT:{enemyStatusSize:32}, PLAYER_STATUS_HUD_LAYOUT:{iconSize:32},
 flashRejectedSource:(scene,icon)=>scene.feedback.push(['glow',icon]), BATTLE_ACTION_TIMING: {minStartIntervalMs: 1000}, makeEffect:m.effect, MAX_HAND_SIZE:10, localize:m.localize, l:m.text};
const Harness = new Function(...Object.keys(deps),js+';return Harness;')(...Object.values(deps));
function fresh(ids=[]) {
 const h=new Harness();h.player=new Player({...PLAYER_DEFINITION,relics:ids,maxHp:100});h.player.hp=100;
 h.voiceTurn={paid:0,hpDamage:0};
 h.feedback=[]; h.energyPanel={}; h.playerStatusIcons={}; h.statusIconViews=new Map();
 h.enemyViewFor=enemy=>({statusIcons:enemy});
 h.pulseIconContainer=icon=>h.feedback.push(['pulse',icon]);
 h.enemies=[new Enemy(ENEMY_DEFINITIONS.grunt),new Enemy(ENEMY_DEFINITIONS.grunt)];h.enemy=h.enemies[0];
 h.deck=new Deck([]);h.comboRelics=new ComboRelics();h.comboActions=[];h.events=[];h.flavors=[];h.exitingCardUids=new Set();
 h.deck.onDiscard=cards=>h.queueComboEvent({kind:'discard',count:cards.length});
 h.sys={isActive:()=>true};h.isPlayerTurn=true;h.cardsPlayedThisTurn=0;h.enemyOrgasmsThisBattle=0;
 h.battleRandom=()=>0;h.playerEpReserveValue=0;h.playerEffectiveMaxEp=()=>100;
 h.battleEventContext=c=>({source:'card',sourceName:'test',actor:h.player,player:h.player,enemies:h.enemies,selectedEnemy:h.enemy,...c});
 h.updateHud=h.addRandomAmountFlavors=()=>{};h.pulseRelicIcons=ids=>h.events.push(['pulse',...ids]);
 h.addFlavorEvent=(f,id,c)=>{if(f?.[id]?.length)h.flavors.push({id,context:c,hp:h.player.hp,low:m.evaluateConditions(f[id][0].conditions,h.battleEventContext(c))});};
 h.addGlobalFlavorEvent=()=>{};
 h.effectAmountForContext=e=>e.percentOf==='playerMaxEp'?100*e.amount:e.amount;
 h.mergeEffectExecutionResult=(a,b)=>{a.messages.push(...b.messages);for(const [k,v]of b.damagedEnemies)a.damagedEnemies.set(k,v);};
 h.counterCardTargetEnemy=()=>undefined;h.cardDisplayName=()=>'';h.cardPlayerEpDamagePreview=()=>0;h.cardWillCauseEnemyOrgasm=()=>false;
 h.runEnemyReactionsForCardSelfEpDamageTiming=async()=>{};
 h.applyEffectHpDamage=async(_e,target,amount,_c,r)=>{h.events.push(['hp',amount]);target.takeHpDamage(amount);r.damagedEnemies.set(target,amount);};
 h.applyEffectEpDamage=async(e,target,amount,c,r)=>{r.onApplied?.(c);h.events.push(['ep',target===h.player?'player':'enemy',amount,target===h.player?h.resolvePlayerEpDamageParts(e,c):[]]);if(h.cardEpTotals&&(c.damageOrigin??c.source)!=='relic')h.cardEpTotals[target===h.player?'player':'enemy']+=amount;};
 h.applyEffectStatus=async(e,target,amount)=>{const id=e.statusGroup?m.raisedGroupStatus(target.statuses,e.statusGroup,amount):e.status;h.events.push(['status',id]);target.addStatus(id,amount);};
 h.applyEffectEnergyGain=amount=>{h.player.energy+=amount;};h.renderHand=async()=>{};h.defeatedEnemyPresented=new Set();h.defeatEnemy=async()=>{};
 h.setPlayerEpReserveValue=value=>{h.playerEpReserveValue=value;};h.setPlayerEpByEffect=async value=>{h.player.ep=value;};
 return h;
}
const context=(h,card)=>h.battleEventContext({card,cardOrgasmStart:h.player.orgasmsThisBattle});

test('Count the Primes arms one hold while bound, refuses another play, and preserves excess on rearming', async () => {
 const h=fresh(), def=cards.countPrimes;
 assert.equal(def.cost,0);
 assert.equal(def.rarity,'uncommon');
 assert.deepEqual(def.categories,['utility','noMotion']);
 assert.equal(Boolean(def.vanish),false);
 h.player.energy=0;
 h.player.addStatus('Bound');
 const amounts=[];
 h.playerBars={ribbon:{setHold:n=>amounts.push(n)}};
 assert.equal(h.cardPlayBlockReason(def),undefined);
 await h.executeEffects(def.effects,context(h,def));
 assert.deepEqual(h.epHold,{armed:true,sourceCardId:'countPrimes',stored:[]});
 assert.deepEqual(amounts,[0]);
 assert.equal(h.cardPlayBlockReason(def),'condition');
 h.isModalOpen=()=>false;h.cardViews=new Map([[123,{}]]);h.isHandCardReady=()=>true;h.tweens={add:()=>{}};
 const card={uid:123,definition:def};h.deck.hand=[card];let logged;
 h.addBattleLog=(_kind,text)=>{logged=text;};
 await h.playCard(card,{x:10},{});
 assert.equal(logged.ja,'すでにイキ我慢中のため、使用できない。');
 assert.equal(logged.en,'You are already holding back.');
 assert.deepEqual(h.deck.hand,[card]);
 assert.equal(h.cardsPlayedThisTurn,0);
 m.holdExcess(h.epHold,7,['C'],1.5);
 assert.equal(h.epHold.sourceCardId,undefined);
 assert.equal(h.cardPlayBlockReason(def),undefined);
 await h.executeEffects(def.effects,context(h,def));
 assert.deepEqual(h.epHold,{armed:true,sourceCardId:'countPrimes',stored:[{amount:7,parts:['C'],multiplier:1.5}]});
 assert.deepEqual(amounts,[0,7]);
 m.holdExcess(h.epHold,0,[],1);
 await h.executeEffects(def.effects,{...context(h,def),source:'relic'});
 assert.equal(h.epHold.armed,true);
 assert.equal(h.epHold.sourceCardId,undefined);
});

test('shared connection rules choose V/A/M, preserve data order, reject intrusion and require connection only without fallback',()=>{
 const h=fresh();h.enemy.addStatus('InsertM');h.enemies[1].addStatus('InsertV');
 assert.deepEqual(m.connectedParts(cards.hazyPiston,h.enemies),['V','M']);
 assert.equal(m.connectedTargets(cards.hazyPiston,h.enemies).length,2);
 assert.deepEqual(m.connectedTargets(cards.feverPiston,h.enemies),[h.enemies[1]]);
 h.enemy.statuses.clear();h.enemies[1].statuses.clear();h.enemy.addStatus('IntrudedV');h.player.addStatus('Aftershocks',2);
 assert.equal(h.cardPlayBlockReason(cards.hazyPiston),'condition');
 h.player.addStatus('TurnedOn');assert.equal(h.cardPlayBlockReason(cards.feverPiston),undefined);
});
test('sequence checks HP and stacks before every cycle, calls pre-payment flavor, and caps cycles',async()=>{
 const h=fresh();h.enemy.addStatus('InsertM');h.player.hp=6;h.player.addStatus('Aftershocks',20);
 await h.executeEffects(cards.hazyPiston.effects,context(h,cards.hazyPiston));
 assert.equal(h.player.hp,2);assert.equal(h.player.statuses.get('Aftershocks'),16);
 assert.deepEqual(h.flavors.map(f=>[f.hp,f.low]),[[6,false],[4,true]]);
 assert.deepEqual(h.events.filter(e=>e[1]==='player').map(e=>e[3]),[['M'],['M']]);
 const capped=fresh();capped.enemy.addStatus('InsertV');capped.player.addStatus('Aftershocks',20);
 await capped.executeEffects(cards.hazyPiston.effects,context(capped,cards.hazyPiston));assert.equal(capped.player.hp,90);
 const insufficient=fresh();insufficient.enemy.addStatus('InsertA');insufficient.player.addStatus('Aftershocks',1);
 await insufficient.executeEffects(cards.hazyPiston.effects,context(insufficient,cards.hazyPiston));assert.deepEqual(insufficient.events,[]);
});
test('sequence pays once per cycle for several targets and finishes self hits after last enemy dies',async()=>{
 const h=fresh();h.enemy.addStatus('InsertV');h.enemies[1].addStatus('InsertA');h.player.addStatus('Aftershocks',20);
 const hit=h.applyEffectEpDamage;h.applyEffectEpDamage=async(...args)=>{await hit(...args);if(args[1]!==h.player)args[1].hp=0;};
 await h.executeEffects(cards.hazyPiston.effects,context(h,cards.hazyPiston));
 assert.equal(h.player.hp,98);assert.equal(h.player.statuses.get('Aftershocks'),18);
 assert.deepEqual(h.events.filter(e=>e[1]==='player').map(e=>e[3]),[['V'],['A']]);
});
test('rounded block conversion spends once and enemy block still absorbs the ordinary HP hit',async()=>{
 for(const block of [1,3,8]){const h=fresh();h.player.block=block;h.enemy.block=1;const hp=h.enemy.hp;
 await h.executeEffects(cards.thornArmor.effects,context(h,cards.thornArmor));const amount=Math.ceil(block/2);
 assert.equal(h.player.block,block-amount);assert.equal(h.enemy.hp,hp-Math.max(0,amount-1));}
});
test('Meditation resets held overflow, preserving a newly armed hold and its source',async()=>{
 for (const armed of [false,true]) for (const ep of [0,100]) {
  const h=fresh(), signs=[];
  h.playerBars={ribbon:{setHold:(n,max,ready)=>signs.push([n,ready]),clearHold:()=>signs.push('clear')}};
  h.player.ep=ep;
  h.epHold={armed:false,stored:[{amount:23,parts:['V'],multiplier:1.5}]};
  if (armed) h.armEpHold('countPrimes');
  await h.executeEffects(cards.meditation.effects,context(h,cards.meditation));
  h.refreshEpHold();
  assert.equal(h.player.ep,0);
  assert.ok(h.player.hasStatus('Focused'));
  assert.deepEqual(h.epHold,armed?{armed:true,sourceCardId:'countPrimes',stored:[]}:undefined);
  assert.deepEqual(signs,armed?[[23,true],[0,true]]:['clear']);
 }
 const h=fresh();
 h.epHold={armed:false,stored:[{amount:23,parts:['A'],multiplier:1}]};
 await h.executeEffects([m.effect('setEp','player',2)],context(h,cards.meditation));
 assert.equal(m.heldEpTotal(h.epHold),23);
});

test('reserve gain raises current EP without damage and rejects insufficient cap room',async()=>{
 const h=fresh();h.playerEpReserveValue=80;h.player.ep=50;
 assert.equal(h.cardPlayBlockReason(cards.sensitization),undefined);
 await h.executeEffects(cards.sensitization.effects,context(h,cards.sensitization));assert.equal(h.playerEpReserveValue,90);assert.equal(h.player.ep,90);
 assert.equal(h.events.filter(e=>e[0]==='ep').length,0);assert.equal(h.cardPlayBlockReason(cards.sensitization),'condition');
 assert.ok(cards.sensitization.categories.includes('utility'));assert.ok(!cards.sensitization.categories.includes('lust'));
});
test('conditional final status checks whole card resolution and runs after self damage',async()=>{
 for(const orgasm of [false,true]){const h=fresh();const hit=h.applyEffectEpDamage;
 h.applyEffectEpDamage=async(...args)=>{await hit(...args);if(orgasm&&args[1]===h.player)h.player.orgasmsThisBattle++;};
 await h.applyCardEffect({definition:cards.feverPiston},h.enemy);
 assert.equal(h.player.hasStatus('Horny'),!orgasm);if(!orgasm)assert.equal(h.events.at(-1)[0],'status');}
});
test('discard recall excludes in-use cards, respects capacity, and preserves instances',()=>{
 const deck=new Deck([]);const a=deck.addToHand(cards.reflexCaress),b=deck.addToHand(cards.reflexCaress);deck.addToDiscard(deck.removeFromHand(a.uid));
 assert.deepEqual(deck.recallFromDiscard(1),[]);assert.deepEqual(deck.recallFromDiscard(2),[a]);assert.ok(deck.hand.includes(b));
 assert.equal(cards.reflexCaress.effects.length,1);assert.equal(cards.reflexCaress.effects[0].amount,3);assert.equal(cards.reflexCaress.effects[0].target,'selectedEnemy');
});
test('copy preserves growth, overrides and provenance through serialization; cannot copy itself',()=>{
 const deck=new Deck([]);const source=deck.addToHand({...cards.adapt,categories:['caress']});m.growUnchosenEffects(source,source.definition.effects[0],0);
 const copy=deck.copyToHand(source,'professionalism',10);assert.equal(copy.definition.cost,0);assert.equal(copy.definition.temporary,true);
 assert.deepEqual(copy.choiceGrowth,source.choiceGrowth);assert.notEqual(copy.choiceGrowth,source.choiceGrowth);
 assert.equal(m.canCopyCard(source,relics.professionalism),true);assert.equal(m.canCopyCard(copy,relics.professionalism),false);
 const restored=new Deck([]);restored.restore(deck.snapshot(),cards);assert.equal(restored.hand[1].definition.cost,0);assert.equal(restored.hand[1].definition.temporary,true);assert.equal(restored.hand[1].copiedByRelic,'professionalism');
 assert.equal(deck.copyToHand(source,'professionalism',2),undefined);
});
test('discard counters include inspection and normal end turn, exclude played/temporary/retained cards, preserve remainder',()=>{
 const h=fresh(['burusera']);const a=h.deck.addToHand(cards.strike),b=h.deck.addToHand(cards.defend),t=h.deck.addToHand(cards.projectileX);
 h.deck.addToDiscard(h.deck.removeFromHand(a.uid));assert.equal(h.comboActions.length,0);
 h.deck.discardHand(new Set([b.uid,t.uid]));assert.deepEqual(h.deck.hand,[b]);assert.ok(h.deck.exhaustedPile.includes(t));assert.equal(h.comboActions.length,0);
 h.deck.drawPile=[a];h.deck.discardPile=[];h.deck.resolveInspection([a],new Set(),new Set([a.uid]),10);
 h.deck.discardHand();assert.equal(h.comboActions.length,0);const snap=h.comboRelics.snapshot();
 const restored=new ComboRelics();restored.restore(snap);assert.equal(restored.dispatch({kind:'discard',count:1},[relics.burusera]).length,1);
});
test('generated cards overflowing the hand count immediately toward Clothing Sale', async () => {
 const h = fresh(['burusera']);
 for (let i = 0; i < 9; i++) h.deck.addToHand(cards.strike);
 h.comboRelics.restore({ burusera: 2 });
 const generate = m.effect('addCardToHand', 'player', 3, { cardId: 'rubOne' });
 await h.executeEffects([generate], h.battleEventContext({ source: 'status' }));
 assert.equal(h.deck.hand.length, 10);
 assert.equal(h.deck.hand.at(-1).definition.id, 'rubOne');
 assert.deepEqual(h.deck.discardPile.map(card => card.definition.id), ['rubOne', 'rubOne']);
 assert.equal(h.comboRelics.snapshot().burusera, 1);
 assert.deepEqual(h.events.filter(event => event[0] === 'ep'), [['ep', 'enemy', 4, []]]);
});

test('Charm ticks once per acting enemy even when a binding action takes priority or fails', async () => {
 const h = fresh();
 const colony = new Enemy(ENEMY_DEFINITIONS.slimeColony, () => 0);
 const grunt = h.enemies[0];
 h.enemies = [colony, grunt];
 h.enemyViews = h.enemies.map(enemy => ({ enemy }));
 colony.addStatus('Binding');
 colony.addStatus('Charm', 2);
 grunt.addStatus('Charm');
 const causes = [];
 const timeline = [];
 h.selectEnemyByEnemy = enemy => { h.enemy = enemy; timeline.push(enemy); };
 h.enemyIntentChancePassed = intent => { causes.push(intent.causedByStatus); return intent.causedByStatus !== 'Binding'; };
 h.executeEffects = async () => { h.enemy = colony; return {}; }; // The selected target may change during an action.
 h.addFlavorEvent = () => new Set(['narration']);
 h.combatantDisplayName = enemy => enemy.name;
 h.time = { now: 500, delayedCall() {} };
 for (const method of ['prefetchPlayerPortraitEffects', 'updateEnemySprite', 'updateEnemyClickArea', 'addBattleLogSpacing', 'selectNextAliveEnemy']) h[method] = () => {};
 h.wait = ms => { timeline.push(ms); };
 await h.enemyAction();
 assert.deepEqual(timeline, [colony, deps.BATTLE_ACTION_TIMING.minStartIntervalMs, grunt, 220]);
 assert.deepEqual(causes, ['Binding', 'Charm']);
 assert.equal(colony.statuses.get('Charm'), 1);
 assert.equal(colony.statuses.get('Binding'), 1);
 assert.equal(grunt.hasStatus('Charm'), false);
});

test('only consecutive enemy actions sharing a choice table share history, within one turn', async()=>{
 const calls=[];
 const record=(cue,_arg,history)=>calls.push(history);
 const injected={...deps,playSe:record,repeatSe:(...args)=>{record(...args);return ()=>{}}};
 const Scene=new Function(...Object.keys(injected),js+';return Harness;')(...Object.values(injected));
 const h=Object.assign(new Scene(),fresh());
 h.enemies=[['grunt','fingering'],['prologueGrunt','fingering'],['slime','parasiteA'],
   ['aphrodisiacSlime','parasiteV'],['grunt','irrumatio'],['grunt','fingering']].map(([id,key])=>{
   const enemy=new Enemy(ENEMY_DEFINITIONS[id],()=>0);
   const intent=[...enemy.definition.intents,...enemy.definition.intents_E].find(i=>i.id===key);
   assert.ok(intent,key);
   enemy.currentIntent=()=>intent;
   enemy.advanceIntent=()=>{};
   return enemy;
 });
 h.enemyViews=h.enemies.map(enemy=>({enemy}));
 h.selectEnemyByEnemy=enemy=>{h.enemy=enemy};
 h.time={now:0,delayedCall(){}};
 h.addFlavorEvent=()=>new Set(['narration']);
 h.combatantDisplayName=enemy=>enemy.name;
 h.enemyIntentChancePassed=()=>true;
 for(const key of ['wait','prefetchPlayerPortraitEffects','updateEnemySprite','updateEnemyClickArea','addBattleLogSpacing','selectNextAliveEnemy','executeEffects'])h[key]=()=>{};
 await h.enemyAction();
 assert.equal(calls.length,6);
 assert.equal(calls[0].choices.length,6);
 assert.equal(calls[0],calls[1]);
 assert.equal(calls[2].choices.length,3);
 assert.equal(calls[2],calls[3]);
 assert.equal(calls[4],undefined);
 assert.notEqual(calls[5],calls[0]);
 await h.enemyAction();
 assert.notEqual(calls[6],calls[5]);
});

test('parasite action sound stops on the first actual application, or when interrupted', async () => {
 const events=[];
 const repeatSe=()=>{events.push('start');return ()=>events.push('stop')};
 const Scene=new Function('repeatSe',...Object.keys(deps),js+';return Harness;')(repeatSe,...Object.values(deps));
 const h=Object.assign(new Scene(),fresh());
 const enemy=new Enemy(ENEMY_DEFINITIONS.slimeColony,()=>0);
 const intent=enemy.definition.intents.find(i=>i.id==='doubleParasite');
 enemy.currentIntent=()=>intent;
 enemy.advanceIntent=()=>{};
 h.enemies=[enemy];h.enemyViews=[{enemy}];h.enemy=enemy;
 h.time={now:0,delayedCall(){}};
 h.addFlavorEvent=()=>new Set(['narration']);
 h.combatantDisplayName=()=>enemy.name;
 h.enemyIntentChancePassed=()=>true;
 for(const key of ['selectEnemyByEnemy','wait','prefetchPlayerPortraitEffects','updateEnemySprite','updateEnemyClickArea','selectNextAliveEnemy','refreshPlayerPortrait','addStatusApplicationLog','playStatusAppliedMotion','syncPlayerFaintedPose'])h[key]=()=>{};
 h.applyStatusToCombatant=(target,status,amount)=>{
   if(amount>0)target.addStatus(status,amount);
   return {changed:amount>0,appliedStatus:status};
 };
 h.runStatusTriggersForTiming=()=>events.push('applied');
 h.executeEffects=async (effects,context)=>{
   events.push('damage');
   await h.applyStatusToCombatantWithTriggers(h.player,'InfestedA_Slime',0,context);
   assert.deepEqual(events,['start','damage']);
   for(const effect of effects.filter(e=>e.kind==='status')){
     await h.applyStatusToCombatantWithTriggers(h.player,effect.status,1,context);
   }
   events.push('end');
 };
 await h.enemyAction();
 assert.deepEqual(events,['start','damage','stop','applied','applied','end']);
 events.length=0;
 h.executeEffects=async()=>{events.push('interrupted')};
 await h.enemyAction();
 assert.deepEqual(events,['start','interrupted','stop']);
});

test('machine sustains one sound through all effects and fades on completion or interruption',async()=>{
 const events=[];
 const injected={...deps,playSe:key=>events.push(key),loopIntentSe:(key,config)=>{
   assert.equal(config,m.SE_MIX.machinePiston.intentLoop);
   events.push(key);
   return ()=>events.push('fade');
 }};
 const Scene=new Function(...Object.keys(injected),js+';return Harness;')(...Object.values(injected));
 const h=Object.assign(new Scene(),fresh());
 const enemy=new Enemy(ENEMY_DEFINITIONS.ForcedOrgasmMachine,()=>0);
 enemy.currentIntent=()=>enemy.definition.intents.find(i=>i.id==='forcedOrgasm');
 enemy.advanceIntent=()=>{};
 h.enemies=[enemy];h.enemyViews=[{enemy}];h.enemy=enemy;
 h.time={now:0,delayedCall(){}};
 h.addFlavorEvent=()=>new Set(['narration']);
 h.combatantDisplayName=()=>enemy.name;
 h.enemyIntentChancePassed=()=>true;
 for(const key of ['selectEnemyByEnemy','wait','prefetchPlayerPortraitEffects','updateEnemySprite','updateEnemyClickArea','selectNextAliveEnemy'])h[key]=()=>{};
 h.executeEffects=async()=>{events.push('start');await Promise.resolve();events.push('end');};
 await h.enemyAction();
 assert.deepEqual(events,['machinePiston','start','end','fade']);
 assert.equal(h.intentAudio,undefined);
 events.length=0;
 h.executeEffects=async()=>{throw Error('interrupted')};
 await assert.rejects(h.enemyAction(),/interrupted/);
 assert.deepEqual(events,['machinePiston','fade']);
 assert.equal(h.intentAudio,undefined);
});

test('both slimes keep self-applied Charm for the next action, then spend it', async () => {
 for (const id of ['slime','aphrodisiacSlime']) {
   const h = fresh();
   const slime = new Enemy(ENEMY_DEFINITIONS[id], () => 0);
   h.enemies = [slime];
   h.enemyViews = [{enemy:slime}];
   h.selectEnemyByEnemy = enemy => { h.enemy = enemy; };
   h.time = {now:0,delayedCall(){}};
   h.addFlavorEvent = () => new Set(['narration']);
   h.combatantDisplayName = enemy => enemy.name;
   h.enemyIntentChancePassed = () => true;
   for(const key of ['wait','prefetchPlayerPortraitEffects','updateEnemySprite','updateEnemyClickArea','addBattleLogSpacing','selectNextAliveEnemy']) h[key]=()=>{};
   const cling = slime.definition.intents.find(intent => intent.id === 'cling');
   const current = slime.currentIntent.bind(slime);
   slime.currentIntent = () => cling;
   h.executeEffects = async effects => {
     for (const effect of effects) if (effect.kind==='status' && effect.target==='self') slime.addStatus(effect.status,effect.stacks);
   };
   await h.enemyAction();
   assert.equal(slime.statuses.get('Charm'),1,id);
   await h.enemyAction();
   assert.equal(slime.statuses.get('Charm'),1,'reapplication spends only the previous turn');
   slime.currentIntent = current;
   assert.equal(current(h.player,h.enemies).causedByStatus,'Charm');
   h.executeEffects = async () => {};
   await h.enemyAction();
   assert.equal(slime.hasStatus('Charm'),false);
 }
});

test('enemy start intervals charge only the remaining simulation time and never delay a long action', async () => {
 for (const [elapsed, expectedGap] of [
   [0, 1000], [550, 450], [350, 650], [1000, 0], [2200, 0],
 ]) {
   const h = fresh();
   h.enemyViews = h.enemies.map(enemy => ({enemy}));
   h.time = {now: 500, delayedCall() {}};
   const starts = [], waits = [];
   h.selectEnemyByEnemy = enemy => { h.enemy = enemy; starts.push(h.time.now); };
   h.wait = ms => { waits.push(ms); h.time.now += ms; };
   h.addFlavorEvent = () => new Set(['narration']);
   h.combatantDisplayName = enemy => enemy.name;
   h.enemyIntentChancePassed = () => true;
   h.executeEffects = async () => { h.time.now += elapsed; };
   for (const method of ['prefetchPlayerPortraitEffects','updateEnemySprite','updateEnemyClickArea','addBattleLogSpacing','selectNextAliveEnemy']) h[method] = () => {};
   await h.enemyAction();
   assert.deepEqual(starts, [500, 500 + elapsed + expectedGap]);
   assert.deepEqual(waits, expectedGap ? [expectedGap, 220] : [220]);
 }
});

test('combo rules round per event and reward both initial application and subsequent rank increases',async()=>{
 const runtime=new ComboRelics();assert.equal(runtime.dispatch({kind:'overheal',amount:1},[relics.essenceBarrier])[0].effect.amount,1);
 assert.equal(runtime.dispatch({kind:'overheal',amount:0},[relics.essenceBarrier]).length,0);
 assert.equal(runtime.dispatch({kind:'exhaustGenerated',count:3},[relics.todaysTreat]).length,3);
 const h=fresh(['heroicAppetite']);
 h.applyStatusToCombatantWithTriggers = async (...args) => h.applyStatusToCombatant(...args);
 const raise = n => Harness.prototype.applyEffectStatus.call(h, m.effect('status','player',n,{statusGroup:'arousal'}),h.player,n,h.battleEventContext({}),{messages:[]});
 await raise(1); assert.equal(h.comboActions.length,1);
 await raise(2); assert.equal(h.comboActions.length,2); assert.ok(h.player.hasStatus('Frustrated'));
 await raise(2); assert.ok(h.player.hasStatus('DesperateToCum')); assert.equal(h.comboActions.length,3);
 await raise(1); assert.equal(h.comboActions.length,3);
 await Harness.prototype.applyEffectStatus.call(h,m.effect('status','player',1,{status:'Horny'}),h.player,1,h.battleEventContext({}),{messages:[]});
 assert.equal(h.comboActions.length,3); assert.ok(h.player.hasStatus('Horny')); assert.ok(!h.player.hasStatus('DesperateToCum'));
});
test('self-only card activation occurs once, excludes relic damage to both sides, and excludes shared/card counter enemy damage',async()=>{
 for(const [enemyOrigin,expected]of[[undefined,true],['relic',true],['card',false]]){
  const h=fresh(['provocateur']);const hit=h.applyEffectEpDamage;
  h.applyEffectEpDamage=async(...args)=>{await hit(...args);if(args[1]===h.player&&enemyOrigin)await hit(m.effect('epDamage','selectedEnemy',2),h.enemy,2,{source:enemyOrigin},args[4]);};
  const card={...cards.reflexCaress,effects:[m.effect('epDamage','player',1)]};await h.applyCardEffect({definition:card},h.enemy);
  assert.equal(h.events.some(e=>e[0]==='pulse'&&e[1]==='provocateur'),expected);
 }
});
test('automatic draw overflow resolves discard relics even with a full hand and no card effect',async()=>{
 const h=fresh(['burusera']);h.deck.onDiscard=cards=>h.queueComboEvent({kind:'discard',count:cards.length});
 for(let i=0;i<10;i++)h.deck.addToHand(cards.strike);
 h.deck.drawPile=new Deck([cards.strike,cards.strike,cards.strike]).drawPile;
 h.runCardDrawnHooks=()=>assert.fail('no cards entered hand');
 const drawn=await h.drawCards(3,true);
 assert.equal(drawn.length,0);assert.equal(h.comboActions.length,0);
 assert.equal(h.events.filter(e=>e[0]==='ep'&&e[1]==='enemy').length,1);
});

test('reprisal remains playable with only an EP-less enemy', () => {
 const h = fresh(); h.enemy = new Enemy(ENEMY_DEFINITIONS.slime); h.enemies = [h.enemy];
 assert.equal(h.cardPlayBlockReason(cards.reprisal), undefined);
 assert.equal(cards.reprisal.effects[0].target, 'player');
});

test('combo flavor fires once per applied action, preserves random target and never runs without an application', async () => {
 const all=fresh(['provocateur']);all.queueComboEvent({kind:'selfOnlyEp'});
 await all.flushComboActions({messages:[],damagedEnemies:new Map()});
 assert.equal(all.events.filter(e=>e[0]==='ep').length,2);
 assert.equal(all.flavors.length,1);
 assert.equal(all.flavors[0].id,m.FLAVOR_EVENTS.Relic.Trigger);
 assert.equal(all.flavors[0].context.selectedEnemy,undefined,'all-enemy flavor must not imply a single target');
 assert.equal(all.events.filter(e=>e[0]==='pulse').length,1);
 const random=fresh(['todaysTreat']);random.queueComboEvent({kind:'exhaustGenerated',count:2});
 await random.flushComboActions({messages:[],damagedEnemies:new Map()});
 assert.equal(random.events.filter(e=>e[0]==='ep').length,2,'damage still applies per removed card');
 assert.equal(random.flavors.length,1,'one removal operation announces once');
 assert.ok(random.flavors.every(f=>f.context.selectedEnemy===random.enemy&&f.context.relic.id==='todaysTreat'));
 const noTarget=fresh(['burusera']);noTarget.enemies=[];noTarget.queueComboEvent({kind:'discard',count:3});
 await noTarget.flushComboActions({messages:[],damagedEnemies:new Map()});assert.equal(noTarget.flavors.length,0);
 const unapplied=fresh(['provocateur']);unapplied.queueComboEvent({kind:'selfOnlyEp'});
 unapplied.executeEffects=async()=>({messages:[],damagedEnemies:new Map()});
 await unapplied.flushComboActions({messages:[],damagedEnemies:new Map()});assert.equal(unapplied.flavors.length,0);
});

test('nested callbacks from another source cannot announce a combo relic', async () => {
 const h=fresh(['provocateur']);h.queueComboEvent({kind:'selfOnlyEp'});
 h.executeEffects=async (_effects,c,onApplied)=>{
  onApplied({...c,source:'card'});onApplied({...c,relic:relics.burusera});
  assert.equal(h.flavors.length,0);onApplied(c);onApplied(c);
  return {messages:[],damagedEnemies:new Map()};
 };
 await h.flushComboActions({messages:[],damagedEnemies:new Map()});assert.equal(h.flavors.length,1);
});

test('removal flavor batches are separate per operation and use the first applied target', async () => {
 const h=fresh(['todaysTreat']);
 h.queueComboEvent({kind:'exhaustGenerated',count:3});
 h.queueComboEvent({kind:'exhaustGenerated',count:2});
 let calls=0;
 h.battleRandom=()=>calls===0?0:0.99;
 h.executeEffects=async (_effects,c,onApplied)=>{
  calls++;
  if(calls!==1) onApplied(c);
  return {messages:[],damagedEnemies:new Map()};
 };
 await h.flushComboActions({messages:[],damagedEnemies:new Map()});
 assert.equal(calls,5);
 assert.equal(h.flavors.length,2,'separate removal operations each announce even in one flush');
 assert.ok(h.flavors.every(f=>f.context.selectedEnemy===h.enemies[1]),'an unapplied first action does not consume the batch');
 h.queueComboEvent({kind:'exhaustGenerated',count:0});
 await h.flushComboActions({messages:[],damagedEnemies:new Map()});assert.equal(h.flavors.length,2);
 h.queueComboEvent({kind:'exhaustGenerated',count:1});
 await h.flushComboActions({messages:[],damagedEnemies:new Map()});assert.equal(h.flavors.length,3);
});


test('rejected cards highlight simultaneous energy and active restrictions, never inactive or missing icons',()=>{
 const h=fresh(), sources=card=>m.cardRejectionSources(card,h.battleEventContext({card}));
 h.player.energy=0;
 h.player.addStatus('Bound');h.player.addStatus('DesperateToCum');
 const blocked=sources(cards.strike);
 assert.equal(blocked.energy,true);
 h.statusIconViews.set(h.playerStatusIcons,new Map([['Bound','bound'],['DesperateToCum','craving']]));
 h.highlightCardRejection(cards.strike,h.enemy);
 assert.deepEqual(h.feedback,[['glow',h.energyPanel],['glow','bound'],['pulse','bound'],['glow','craving'],['pulse','craving']]);
 assert.deepEqual(blocked.statuses.get(h.player),new Set(['Bound','DesperateToCum']));
 h.player.energy=10;
 const allowed=sources({...cards.strike,categories:['lust','noMotion']});
 assert.equal(allowed.energy,false);
 assert.equal(allowed.statuses.size,0);
 h.player.statuses.clear();
 h.player.addStatus('Aftershocks',1);
 assert.deepEqual(sources(cards.hazyPiston).statuses.get(h.player),new Set(['Aftershocks']));
 h.player.addStatus('Aftershocks',1);
 assert.equal(sources(cards.hazyPiston).statuses.size,0);
 assert.equal(sources(cards.feverPiston).statuses.size,0);
});

test('oral target restriction recognizes insertion/intrusion, permits its owner and ignores defeated owners',()=>{
 for(const status of ['InsertM','IntrudedM']){
  const h=fresh();h.enemies[1].addStatus(status);
  assert.equal(h.cardPlayBlockReason(cards.blowjob),'condition');
  assert.deepEqual(m.cardRejectionSources(cards.blowjob,h.battleEventContext({})).statuses,new Map([[h.enemies[1],new Set([status])]]));
  const failure=m.targetOccupancyFailure(cards.blowjob,h.enemy,h.enemies);
  assert.equal(failure.enemy,h.enemies[1]);assert.equal(failure.part,'M');
  assert.equal(failure.occupancy,status==='InsertM'?'insert':'intruded');
  h.enemy=h.enemies[1];assert.equal(h.cardPlayBlockReason(cards.blowjob),undefined);
  h.enemy=h.enemies[0];h.enemies[1].hp=0;assert.equal(h.cardPlayBlockReason(cards.blowjob),undefined);
 }
});
test('riding cards reject unrelated targets, retain both connected effects, and block only fully intruded free routes',()=>{
 for(const id of ['cowgirlRiding','feverPiston']){
  const h=fresh();h.player.addStatus('TurnedOn');const card=cards[id];
  h.enemies[1].addStatus('InsertA');
  assert.equal(h.cardPlayBlockReason(card),'condition');
  h.enemy=h.enemies[1];assert.equal(h.cardPlayBlockReason(card),undefined);
  assert.equal(h.cardPrimaryTargetEnemy(card,h.enemy),h.enemy);
  h.enemies[0].addStatus('InsertV');
  assert.deepEqual(h.effectTargets(card.effects[0],context(h,card)),[h.enemies[0],h.enemies[1]]);
  assert.equal(h.cardPrimaryTargetEnemy(card,h.enemy),h.enemies[1]);
  h.enemies.forEach(e=>e.statuses.clear());h.enemies[0].addStatus('IntrudedV');
  assert.equal(h.cardPlayBlockReason(card),undefined);
  h.enemy=h.enemies[0];assert.equal(h.cardPlayBlockReason(card),undefined);
  h.enemies[1].addStatus('IntrudedA');assert.equal(h.cardPlayBlockReason(card),'condition');
  assert.equal(m.targetOccupancyFailure(card,h.enemy,h.enemies).kind,'full');
  h.enemies[1].hp=0;assert.equal(h.cardPlayBlockReason(card),undefined);
 }
});
test('riding self damage follows the A fallback created before effects',async()=>{
 for(const id of ['cowgirlRiding','feverPiston']){
  const h=fresh();h.enemies[1].addStatus('IntrudedV');
  h.runEnemyReactionsForCardSelfEpDamageTiming=async()=>h.enemy.addStatus('InsertA');
  await h.applyCardEffect({definition:cards[id]},h.enemy);
  assert.deepEqual(h.events.filter(e=>e[1]==='player').map(e=>e[3]),[['A']]);
 }
});
test('target rejection precedes card removal and energy spending and logs the occupying enemy',()=>{
 for(const id of ['blowjob','bite']) {
 const h=fresh();h.enemies[1].addStatus('IntrudedM');h.player.energy=5;
 const card={uid:123,definition:cards[id]},container={x:10};
 const icon={};h.statusIconViews.set(h.enemies[1],new Map([['IntrudedM',icon]]));
 h.isModalOpen=()=>false;h.cardViews=new Map([[123,{}]]);h.isHandCardReady=()=>true;
 h.tweens={add:()=>{}};h.deck.hand=[card];const logs=[];h.addBattleLog=(kind,text)=>logs.push({kind,text});
 h.interpolateFlavorText=(text,c)=>({en:text.en.replace('{enemy}',c?.triggerEnemy===h.enemies[1]?'Grunt 2':'').replace('{defaultM}','mouth'),ja:text.ja.replace('{enemy}',c?.triggerEnemy===h.enemies[1]?'下級兵2':'').replace('{defaultM}','口')});
 h.playCard(card,container,{});
 assert.deepEqual(h.feedback,[['glow',icon],['pulse',icon]]);
 assert.equal(h.player.energy,5);assert.deepEqual(h.deck.hand,[card]);assert.equal(h.cardsPlayedThisTurn,0);
 assert.equal(logs[0].text.ja,'口は下級兵2に侵入されている。');assert.match(logs[0].text.en,/Grunt 2.*intruded/);
 }
});
test('intruded riding quotes respect state priority and Gagged without replacing narration',()=>{
 for(const id of ['cowgirlRiding','feverPiston'])for(const part of ['V','A']){
  const h=fresh();h.enemy.addStatus('Intruded'+part);const entries=cards[id].flavors[m.FLAVOR_EVENTS.Card.Play];
  const quote=()=>h.resolveFlavorLines(entries,context(h,cards[id])).find(l=>l.kind==='quote').text.ja;
  assert.match(quote(),/ほんとに/);h.player.addStatus('Horny');assert.match(quote(),/だめなのに/);
  h.player.addStatus('MultipleOrgasms');assert.match(quote(),/ダメだって/);
  h.enemies[1].addStatus('IntrudedM');assert.match(quote(),/んぐ/);
  assert.ok(h.resolveFlavorLines(entries,context(h,cards[id])).some(l=>l.kind==='narration'));
 }
});

test('riding refusal logs identify the actual part or both full parts and preserve card resources',()=>{
 for(const id of ['cowgirlRiding','feverPiston'])for(const blocked of ['InsertV','InsertA','full']){
  const h=fresh();h.player.addStatus('TurnedOn');h.player.energy=5;
  if(blocked==='full'){h.enemy.addStatus('IntrudedV');h.enemies[1].addStatus('IntrudedA');}
  else h.enemies[1].addStatus(blocked);
  h.isModalOpen=()=>false;h.cardViews=new Map([[123,{}]]);h.isHandCardReady=()=>true;h.tweens={add:()=>{}};
  const card={uid:123,definition:cards[id]};h.deck.hand=[card];let logged;
  h.addBattleLog=(_kind,text)=>{logged=text;};
  h.interpolateFlavorText=(text,c)=>({en:text.en,ja:text.ja.replace('{defaultV}','V部位').replace('{defaultA}','A部位').replace('{enemy}',c?.triggerEnemy===h.enemies[1]?'下級兵2':'')});
  h.playCard(card,{x:10},{});
  assert.equal(logged.ja,blocked==='full'?'V部位とA部位が両方埋まっていて挿入できない。':blocked.slice(-1)+'部位は下級兵2に挿入されている。');
  assert.equal(h.player.energy,5);assert.deepEqual(h.deck.hand,[card]);assert.equal(h.cardsPlayedThisTurn,0);
 }
});

test('selecting a different enemy immediately refreshes card usability',()=>{
 const h=fresh();h.enemies[1].addStatus('InsertM');h.isModalOpen=()=>false;
 h.enemyViews=h.enemies.map(enemy=>({enemy}));h.updateReticlePosition=h.updateCardEffectTexts=()=>{};
 const reasons=[];h.refreshHandCardUsabilities=()=>reasons.push(h.cardPlayBlockReason(cards.blowjob));
 h.selectEnemy(1);h.selectEnemy(0);assert.deepEqual(reasons,[undefined,'condition']);
});

test('actual enemy reaction conditions retain the free A fallback and reject occupied A',()=>{
 const h=fresh();h.enemies[1].addStatus('IntrudedV');
 const rules=h.enemy.definition.reactionRules;
 const direct=rules.find(r=>r.id==='maleInsertV'),fallback=rules.find(r=>r.id==='maleInsertAWhenVOccupied');
 const c={...context(h,cards.cowgirlRiding),actor:h.enemy};
 assert.equal(m.evaluateConditions(direct.conditions,c),false);
 assert.equal(m.evaluateConditions(fallback.conditions,c),true);
 h.enemies[1].addStatus('IntrudedA');assert.equal(m.evaluateConditions(fallback.conditions,c),false);
});

test('one enemy cannot receive two insertions; separate enemies and intrusion rules are preserved',()=>{
 for(const from of ['InsertM','InsertV','InsertA'])for(const to of ['InsertM','InsertV','InsertA']){
  const h=fresh();h.statusRuntime=new m.StatusRuntime();
  assert.equal(h.applyStatusToCombatant(h.enemy,from,1).changed,true);
  assert.equal(h.applyStatusToCombatant(h.enemy,to,1).changed,false);
  assert.deepEqual([...h.enemy.statuses.keys()],[from]);
  assert.equal(h.applyStatusToCombatant(h.enemies[1],to,1).changed,from!==to);
  h.enemy.statuses.delete(from);
  if(from===to)assert.equal(h.applyStatusToCombatant(h.enemy,to,1).changed,true);
 }
 const h=fresh();h.statusRuntime=new m.StatusRuntime();
 assert.equal(h.applyStatusToCombatant(h.enemy,'IntrudedV',1).changed,true);
 assert.equal(h.applyStatusToCombatant(h.enemy,'IntrudedA',1).changed,true,'intrusion may span parts');
 assert.equal(h.applyStatusToCombatant(h.enemies[1],'InsertV',1).changed,false,'occupied part stays blocked');
 assert.equal(h.applyStatusToCombatant(h.enemies[1],'InsertM',1).changed,true);
});

test('cards reject an existing insertion outside their parts before spending resources',()=>{
 for(const [id,part] of [['blowjob','V'],['blowjob','A'],['cowgirlRiding','M'],['feverPiston','M']]){
  const h=fresh();h.enemy.addStatus('Insert'+part);h.player.addStatus('TurnedOn');h.player.energy=5;
  assert.deepEqual(m.targetOccupancyFailure(cards[id],h.enemy,h.enemies),{kind:'targetInsertedElsewhere',part,enemy:h.enemy});
  h.isModalOpen=()=>false;h.cardViews=new Map([[123,{}]]);h.isHandCardReady=()=>true;h.tweens={add:()=>{}};
  const card={uid:123,definition:cards[id]};h.deck.hand=[card];let logged;
  h.addBattleLog=(_kind,text)=>{logged=text;};
  h.interpolateFlavorText=(text,c)=>({
   en:text.en.replace(`{default${part}}`,part+' part').replace('{enemy}',c?.triggerEnemy===h.enemy?'Grunt':''),
   ja:text.ja.replace(`{default${part}}`,part+'部位'),
  });
  h.playCard(card,{x:10},{});
  assert.equal(logged.ja,'すでに'+part+'部位に挿入されている。');
  assert.equal(logged.en,`Grunt is already inserted into ${part} part.`);
  assert.equal(h.player.energy,5);assert.deepEqual(h.deck.hand,[card]);assert.equal(h.cardsPlayedThisTurn,0);
 }
});

test('caress narration follows the selected connection and Gagged takes quote priority',()=>{
 for(const id of ['handjob','blowjob','titjob']){
  const h=fresh(),entries=cards[id].flavors[m.FLAVOR_EVENTS.Card.Play];
  const choose=()=>h.resolveFlavorLines(entries,context(h,cards[id]));
  const narration=()=>choose().find(l=>l.kind==='narration').text.ja;
  h.enemy.addStatus('InsertM');
  const expected=id==='handjob'?/姿勢を変えず/:id==='blowjob'?/そのまま続ける/:/口を離さず/;
  assert.match(narration(),expected);
  assert.equal(choose().find(l=>l.kind==='quote').text.ja,'「んぐっ……っ！」');
  h.enemy.statuses.clear();h.enemies[1].addStatus('InsertM');
  assert.doesNotMatch(narration(),expected,'another enemy occupying M must not select this narration');
  h.enemies[1].statuses.clear();
  for(const part of ['V','A']){
   h.enemy.statuses.clear();h.enemy.addStatus('Insert'+part);
   if(id==='handjob')assert.match(narration(),expected);
   if(id==='titjob')assert.match(narration(),/からかうように/);
  }
 }
});

test('Edging checks the projected peak between the level increase and EP hit; normal cards only change their appearance',async()=>{
 for (const peak of [false,true]) {
  const h=fresh(),card=cards.edging;
  h.playerBars={ribbon:{setHold(){}}};
  const order=h.cardEffectsInExecutionOrder(card);
  assert.deepEqual(order.map(e=>e.kind),['status','epHold','epDamage']);
  await h.executeEffects(order,{...context(h,card),flavorValues:{playerWillOrgasm:peak}});
  assert.equal(!!h.epHold?.armed,peak);
  for(const def of [cards.rubOne,cards.rubOneOut]){
   assert.equal(h.cardDisplayRule(def)?.artworkId,peak?'edging':undefined);
   if (peak) {
    const armed=h.epHold;
    h.epHold={armed:false,stored:[{amount:3,parts:['V'],multiplier:1}]};
    assert.equal(h.cardDisplayRule(def).name.ja,'自慰（イキ我慢中）');
    h.epHold=armed;
   }
  }
 }
});

test('only new rub cards roll for a change, once after entering the hand',async()=>{
 const h=fresh();
 h.player.addStatus('EdgingAddiction2');
 const hand=[cards.rubOne,cards.rubOneOut,cards.rubOne,cards.strike].map(c=>h.deck.addToHand(c));
 const rolls=[0.49,0.5];h.battleRandom=()=>rolls.shift();
 let transformed;
 h.transformHandCards=(list,def)=>{assert.equal(def,cards.edging);transformed=list;};
 await h.transformRubCards(new Set(hand.slice(1).map(c=>c.uid)));
 assert.deepEqual(transformed,[hand[1]]);
 assert.equal(rolls.length,0);
});

test('edging progress is snapshotted, rewound and cleared on a new run',()=>{
 const original=m.snapshotRunState();
 try {
  m.RUN_STATE.edgingProgress={holds:9,releases:7,cardHolds:2};
  const run=m.snapshotRunState();
  m.RUN_STATE.edgingProgress.holds++;
  m.restoreRunState(run);
  assert.equal(m.RUN_STATE.edgingProgress.holds,9);
  m.resetRunState();
  assert.equal(m.RUN_STATE.edgingProgress,undefined);
 } finally { m.restoreRunState(original); }
});
