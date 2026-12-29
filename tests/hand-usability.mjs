import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {createServer} from 'vite';
import EventEmitter from 'eventemitter3';
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const {blockingCardRestriction}=await server.ssrLoadModule('/src/models/statusRestrictions.ts');
const {evaluateConditions}=await server.ssrLoadModule('/src/models/conditions.ts');
const {installEndTurnPrompt}=await server.ssrLoadModule('/src/ui/endTurnPrompt.ts');
const {CARD_TACTICS_UI}=await server.ssrLoadModule('/src/data/cardTacticsUi.ts');
const {setTargetAlpha}=await server.ssrLoadModule('/src/ui/targetFade.ts');
const {END_TURN_PROMPT}=await server.ssrLoadModule('/src/data/ui.ts');
const {targetOccupancyFailure}=await server.ssrLoadModule('/src/models/comboRules.ts');
await server.close();
const source=ts.createSourceFile('BattleScene.ts',fs.readFileSync('src/scenes/BattleScene.ts','utf8'),ts.ScriptTarget.Latest,true);
const cls=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
const names=['updateHud','cardPlayBlockReason','canPlayCardNow','refreshHandCardUsability','refreshHandCardUsabilities','setHandInputLocked'];
const methods=names.map(name=>cls.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n');
const code=ts.transpileModule(`class Harness {${methods}}`,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
const Harness=new Function('syncSharedStatuses','targetOccupancyFailure','blockingCardRestriction','evaluateConditions','localize','MAX_HAND_SIZE','BAR_HEIGHT','RIBBON_HUD','CARD_TACTICS_UI','setTargetAlpha',code+';return Harness;')(()=>{},targetOccupancyFailure,blockingCardRestriction,evaluateConditions,x=>x,10,20,{nameGap:3},CARD_TACTICS_UI,setTargetAlpha);
function setup(){
 const h=new Harness(),statuses=new Map(),text=()=>({x:0,y:0,width:0,height:0,setText(){},setPosition(){},setY(){}});
 h.tooltipHover={cancelWithin(){},refreshVisible(){}};
 Object.assign(h,{player:{relicIds:[],definition:{name:'player'},hasStatus:id=>statuses.has(id),statuses,energy:2,hp:20,maxHp:30,block:0,ep:0},
 playerBars:{hpY:100},playerHud:text(),enemyHud:text(),energyText:text(),energyMaxText:text(),deckPileText:text(),handPileText:text(),discardPileText:text(),exhaustedPileText:text(),
 deck:{drawPile:[],hand:[],discardPile:[],exhaustedPile:[]},cardViews:new Map(),exitingCardUids:new Set(),handInputLocked:false,deferCardPreviewUpdates:true,
 refreshPlayerPortrait(){},updateBars(){},updateEnemyHuds(){},renderStatusIcons(){},playerEffectiveMaxEp:()=>100,isPlayerMaxEpModified:()=>false,uiText:x=>x,battleEventContext:x=>x,
 previewUpdates:0,updateCardEffectTexts(){this.previewUpdates++;}});
 const add=(uid,categories,cost=1)=>{
  const view={card:{uid,definition:{id:uid,name:uid,categories,cost,conditions:[]}},ready:true,
   selectionGlow:{setSteady(color,alpha){Object.assign(this,{steady:true,color,alpha});},set(selected,usable,dimmed){Object.assign(this,{selected,usable,dimmed,steady:false});}},
   container:{alpha:1,setAlpha(value){this.alpha=value;}},costText:{style:{color:''},paints:0,setColor(value){this.paints++;this.style.color=value;}},hitArea:{enabled:true,setInteractive(){this.enabled=true;},disableInteractive(){this.enabled=false;}}};
  h.cardViews.set(uid,view);h.deck.hand.push(view.card);return view;
 };
 return {h,statuses,attack:add('attack',['attack']),selfEp:add('selfEp',['lust']),add};
}
test('changing enemies fades affected cards from their current opacity and leaves exit animations alone',()=>{
 const {h,attack}=setup(),a={},b={},queued=[];
 const layer=attack.container;
 layer.active=true;
 layer.scene={tweens:{add(t){queued.push(t);return {stop(){t.stopped=true;}};}}};
 h.cardPlayBlockReason=d=>d===attack.card.definition&&h.enemy===b?'condition':undefined;
 h.enemy=a;h.updateHud();
 h.enemy=b;h.refreshHandCardUsabilities();h.updateHud();
 assert.equal(queued.length,1);assert.equal(layer.alpha,1);
 const [out]=queued;
 assert.notEqual(out.targets,layer);assert.equal(out.alpha,.45);
 out.targets.alpha=.7;out.onUpdate();h.updateHud();assert.equal(layer.alpha,.7);
 h.enemy=a;h.refreshHandCardUsabilities();h.updateHud();
 assert.equal(out.stopped,true);assert.equal(queued.length,2);
 const back=queued[1];
 assert.equal(back.targets.alpha,.7);assert.equal(back.alpha,1);
 back.targets.alpha=1;back.onUpdate();back.onComplete();assert.equal(layer.alpha,1);
 h.enemy=b;h.updateHud();attack.ready=false;layer.alpha=.3;
 queued[2].targets.alpha=.65;queued[2].onUpdate();
 assert.equal(queued[2].stopped,true);assert.equal(layer.alpha,.3);
});
test('mid-turn craving updates existing cards while numerical previews remain deferred, and clears on removal',()=>{
 const {h,statuses,attack,selfEp}=setup();h.hoveredCardUid=attack.card.uid;h.updateHud();assert.equal(attack.container.alpha,1);
 assert.equal(attack.selectionGlow.usable,true);
 statuses.set('DesperateToCum',1);assert.equal(h.canPlayCardNow(attack.card.definition),false);h.updateHud();
 assert.equal(attack.container.alpha,0.45);assert.equal(selfEp.container.alpha,1);assert.equal(h.previewUpdates,0);
 assert.equal(attack.selectionGlow.usable,false);assert.equal(attack.selectionGlow.dimmed,true);
 statuses.delete('DesperateToCum');h.updateHud();assert.equal(attack.container.alpha,1);assert.equal(h.canPlayCardNow(attack.card.definition),true);
});
test('HUD refresh retains animation input locks, restores appearance on unlock and leaves exiting cards untouched',()=>{
 const {h,statuses,attack,selfEp}=setup();statuses.set('DesperateToCum',1);h.handInputLocked=true;
 h.exitingCardUids.add(selfEp.card.uid);selfEp.container.alpha=0.2;h.updateHud();
 assert.equal(attack.hitArea.enabled,false);assert.equal(selfEp.hitArea.enabled,false);assert.equal(selfEp.container.alpha,0.2);
 assert.equal(attack.selectionGlow.selected,false);assert.equal(selfEp.selectionGlow.selected,false);
 h.setHandInputLocked(false);assert.equal(attack.container.alpha,0.45);assert.equal(attack.hitArea.enabled,true);assert.equal(selfEp.container.alpha,0.2);
});
test('other status restrictions and energy cost colors also stay synchronized',()=>{
 const {h,statuses,attack,add}=setup(),noMotion=add('noMotion',['utility','noMotion'],3);
 statuses.set('Bound',1);h.updateHud();assert.equal(attack.container.alpha,0.45);assert.equal(noMotion.container.alpha,1);assert.equal(noMotion.costText.style.color,'#ff4d4d');
 assert.equal(noMotion.selectionGlow.usable,false);assert.equal(noMotion.selectionGlow.dimmed,false);
 statuses.delete('Bound');h.player.energy=3;h.updateHud();assert.equal(attack.container.alpha,1);assert.equal(noMotion.costText.style.color,'#ffffff');
 assert.equal(noMotion.selectionGlow.usable,true);
});

test('end-turn prompt availability follows empty hands, energy and status restrictions, including free cards',()=>{
 const {h,statuses,add}=setup();
 h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,true);
 h.player.energy=0;h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,false);
 const free=add('free',['attack'],0);h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,true);
 statuses.set('Bound',1);h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,false);
 statuses.delete('Bound');statuses.set('DesperateToCum',1);h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,false);
 free.card.definition.categories=['lust'];h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,true);
 h.exitingCardUids.add('free');h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,false);
 h.deck.hand=[];h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,false);
});

test('end-turn prompt obeys per-card conditions and resumes after energy recovery',()=>{
 const {h}=setup();
 for(const card of h.deck.hand) card.definition.playCondition='noCardsPlayedThisTurn';
 h.cardsPlayedThisTurn=1;h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,false);
 h.cardsPlayedThisTurn=0;h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,true);
 h.player.energy=0;h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,false);
 h.player.energy=1;h.refreshHandCardUsabilities();assert.equal(h.hasPlayableHandCard,true);
});

test('prompt changes only tint, completes one cycle, resets when blocked and removes listeners',()=>{
 const scene={events:new EventEmitter()},background=new EventEmitter();
 let active=false;const tints=[];background.setTint=tint=>tints.push(tint);
 installEndTurnPrompt(scene,background,()=>active);
 scene.events.emit('update',0,END_TURN_PROMPT.cycleDuration);assert.deepEqual(tints,[]);
 active=true;scene.events.emit('update',0,END_TURN_PROMPT.cycleDuration/2);
 assert.equal(tints.at(-1),Math.round(255*END_TURN_PROMPT.minBrightness)*0x010101);
 scene.events.emit('update',0,END_TURN_PROMPT.cycleDuration/2);assert.equal(tints.at(-1),0xffffff);
 scene.events.emit('update',0,END_TURN_PROMPT.cycleDuration/2);
 active=false;scene.events.emit('update',0,16);assert.equal(tints.at(-1),0xffffff);
 scene.events.emit('shutdown');assert.equal(scene.events.listenerCount('update'),0);assert.equal(background.listenerCount('destroy'),0);
 installEndTurnPrompt(scene,background,()=>true);background.emit('destroy');
 assert.equal(scene.events.listenerCount('update'),0);assert.equal(scene.events.listenerCount('shutdown'),0);
});


test('hand removal selection holds a steady configured glow until deselected',()=>{
 const {h,attack}=setup();h.handSelection=()=>{};h.handSelectionUids=new Set([attack.card.uid]);
 h.refreshHandCardUsability(attack);
 assert.equal(attack.selectionGlow.steady,true);assert.equal(attack.selectionGlow.color,CARD_TACTICS_UI.selectedColor);
 h.hoveredCardUid=undefined;h.refreshHandCardUsability(attack);assert.equal(attack.selectionGlow.steady,true);
 h.handSelectionUids.clear();h.refreshHandCardUsability(attack);assert.equal(attack.selectionGlow.steady,false);
});

test('retention excludes temporary cards while allowing unavailable normal cards without spending energy',()=>{
 const {h,attack,selfEp}=setup();h.handSelection=()=>{};h.handSelectionUids=new Set();
 selfEp.card.definition.temporary=true;h.player.energy=0;
 h.handSelectionEligible=card=>!card.definition.temporary;
 h.refreshHandCardUsabilities();
 assert.equal(selfEp.hitArea.enabled,false);assert.equal(selfEp.container.alpha,0.45);assert.equal(selfEp.selectionGlow.selected,false);
 assert.equal(attack.hitArea.enabled,true);assert.equal(attack.container.alpha,1);
});

test('a queued card retains its green glow across hover changes and resumes the hover color on cancellation',()=>{
 const {h,attack}=setup();attack.queueBadge={visible:true};
 for(const hovered of [attack.card.uid,undefined]){
  h.hoveredCardUid=hovered;h.refreshHandCardUsability(attack);
  assert.equal(attack.selectionGlow.steady,true);assert.equal(attack.selectionGlow.color,CARD_TACTICS_UI.queuedColor);
 }
 h.hoveredCardUid=attack.card.uid;attack.queueBadge.visible=false;h.refreshHandCardUsability(attack);
 assert.equal(attack.selectionGlow.steady,false);assert.equal(attack.selectionGlow.selected,true);
});

test('unchanged hand cost colors do not rasterize again on repeated HUD updates',()=>{
 const {h,attack}=setup();
 h.updateHud();
 const initial=attack.costText.paints;
 for(let n=0;n<10;n++)h.updateHud();
 assert.equal(attack.costText.paints,initial);
 h.player.energy=0;h.updateHud();h.updateHud();
 assert.equal(attack.costText.paints,initial+1);
});
