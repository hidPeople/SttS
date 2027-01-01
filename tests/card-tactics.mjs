import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';

const server = await createServer({ optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const m = {};
try {
  for (const path of ['models/comboRules', 'models/Deck', 'models/cardTactics', 'models/Combatants', 'models/conditions', 'models/statusRestrictions','models/statusRuntime', 'models/cardDescription', 'models/localization', 'models/types', 'models/RunState', 'models/saveCompatibility', 'data/cards', 'data/enemies', 'data/player', 'data/statuses', 'data/cardCategories', 'data/effectBuilders', 'data/cardTacticsUi']) {
    Object.assign(m, await server.ssrLoadModule(`/src/${path}.ts`));
  }
} finally { await server.close(); }
const { Deck, CARD_DEFINITIONS: cards, DeckInspectionSelection, choiceEffects, growUnchosenEffects, cardInstanceDefinition, Player, Enemy, PLAYER_DEFINITION, ENEMY_DEFINITIONS, StatusRuntime } = m;
const player = () => new Player(PLAYER_DEFINITION);
const enemy = () => new Enemy(ENEMY_DEFINITIONS.grunt);
const source = ts.createSourceFile('BattleScene.ts', fs.readFileSync('src/scenes/BattleScene.ts', 'utf8'), 99, true);
const cls = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
const methods = ['transformHandCards','waitForBattleUi', 'cardPlayBlockReason', 'rejectCardPlay', 'highlightCardRejection', 'cardTargetOccupancyMessage', 'cardEffectsInExecutionOrder', 'effectsByPriority', 'isEnemyTargetEffect', 'executeEffects', 'executeEffect', 'executeCardTactic', 'effectTargets', 'removeStatusByEffect', 'clearBindingDependents'];
const js = ts.transpileModule(`class Harness { ${methods.map(name => cls.members.find(n => n.name?.getText(source) === name).getText(source)).join('\n')} }`, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
const deps = { ...m, playSe() {}, flashRejectedSource: (scene, target) => {scene.rejected = target;}, localize: m.localize, l: m.text, makeEffect: m.effect, HAND_Y: 660, cardBurst() {},
  animateCardTransformation: async (scene, card) => {
    assert.equal(scene.handInputLocked, true);
    scene.transformationPhases++;
    return true;
  } };
const Harness = new Function(...Object.keys(deps), js + '; return Harness;')(...Object.values(deps));
function fresh() {
  const s = new Harness(); s.player = player(); s.enemies = [enemy(), enemy()]; s.enemy = s.enemies[0];
  s.flushComboActions = async () => {}; s.queueComboEvent = () => {};
  s.deck = new Deck([]); s.cardsPlayedThisTurn = 0; s.exitingCardUids = new Set(); s.isPlayerTurn = true; s.events = []; s.logs = [];
  s.battleEventContext = c => ({ player: s.player, enemies: s.enemies, actor: s.player, source: 'card', selectedEnemy: s.enemy, cardsPlayedThisTurn: s.cardsPlayedThisTurn, ...c });
  s.cowgirlEffectTargets = () => []; s.effectRepeatCount = e => e.times; s.effectRepeatContext = (_e, c) => c; s.effectAmountForContext = e => e.amount;
  s.updateHud = s.addFlavorEvent = s.addRandomAmountFlavors = () => {};
  s.addGlobalFlavorEvent = id => s.logs.push(id); s.addBattleLog = (_kind, text) => s.logs.push(m.localize(text, 'ja'));
  s.tweens = { add() {} }; s.counterCardTargetEnemy = def => def.linked;
  s.notifyAutomaticStatusChanges = async () => {};
  s.applyEffectHpDamage = async (_e, target, amount) => { s.events.push(['hp', s.enemies.indexOf(target), amount]); target.takeHpDamage(amount); };
  s.removeTacticCards = async removed => { s.events.push(['remove', removed.length]); s.deck.removeCards(removed); };
  s.applyEffectStatus = async (e, target, amount) => { s.events.push(['status', e.status, amount]); target.addStatus(e.status, amount); if (e.status === 'Fainted') s.deck.discardHand(); };
  return s;
}

test('inspection remains reversible after every card has been assigned; only commit mutates the deck', () => {
  const deck = new Deck([]); deck.drawPile = ['strike', 'defend', 'preparation', 'bite', 'adapt'].map((id, i) => ({ uid: String(i), definition: cards[id] }));
  const original = [...deck.drawPile], selection = new DeckInspectionSelection(original, 1);
  original.forEach(card => selection.toggle(card.uid));
  assert.equal(selection.valid, true); assert.equal(selection.discard.size, 4); assert.deepEqual(deck.drawPile, original);
  selection.toggle('0'); assert.equal(selection.valid, false);
  selection.toggle('2'); selection.toggle('2'); selection.toggle('3');
  assert.equal(selection.valid, true);
  const drawn = deck.resolveInspection(original, selection.hand, selection.discard, 10);
  assert.deepEqual(drawn.map(c => c.uid), ['2']);
  assert.deepEqual(deck.drawPile.map(c => c.uid), ['0', '3']);
  assert.deepEqual(deck.discardPile.map(c => c.uid), ['1', '4']);
});

test('inspection uses only remaining draw pile, preserves capacity and does not reshuffle', () => {
  const deck = new Deck([]); const card = deck.addToHand(cards.strike); deck.discard(card.uid);
  assert.equal(new DeckInspectionSelection(deck.drawPile.slice(0, 5), 1).required, 0);
  deck.drawPile = [deck.discardPile.pop()]; deck.hand = Array.from({ length: 10 }, (_, i) => ({ uid: 'h' + i, definition: cards.defend }));
  assert.equal(deck.resolveInspection([...deck.drawPile], new Set([card.uid]), new Set(), 10).length, 0);
  assert.equal(deck.discardPile[0], card);
});

test('generated provenance distinguishes identical IDs, follows transformations and round trips', () => {
  const deck = new Deck([cards.strike], () => 0); const initial = deck.drawPile[0];
  const generated = deck.addToHand(cards.strike); assert.equal(initial.generated, false); assert.equal(generated.generated, true);
  generated.definition = { ...cards.strike, purgeStatus: 'InsertV' };
  deck.transform(generated, cards.projectileX);
  assert.equal(generated.generated, true); assert.equal(generated.definition.purgeStatus, undefined);
  const restored = new Deck([]); restored.restore(deck.snapshot(), cards);
  assert.equal(restored.hand[0].generated, true); assert.equal(restored.drawPile[0].generated, false);
});

test('free count removal replaces only chosen cards and draw uses normal reshuffle', () => {
  const deck = new Deck([]); const a = deck.addToHand(cards.strike), b = deck.addToHand(cards.defend);
  const c = deck.addToHand(cards.preparation); deck.discard(c.uid);
  deck.removeCards([a]); assert.deepEqual(deck.hand, [b]);
  assert.deepEqual(deck.draw(1), [c]); assert.equal(deck.drawPile.includes(a), false);
});

test('adaptive growth matches both examples, freezes after two uses, is individual and serializable', () => {
  for (const second of [0, 1]) {
    const deck = new Deck([]), card = deck.addToHand(cards.adapt), other = deck.addToHand(cards.adapt), effect = cards.adapt.effects[0];
    growUnchosenEffects(card, effect, 0); assert.deepEqual(choiceEffects(card, effect).map(e => e.amount), [1, 16, 2]);
    growUnchosenEffects(card, effect, second); const expected = second === 0 ? [1, 24, 3] : [2, 16, 3];
    assert.deepEqual(choiceEffects(card, effect).map(e => e.amount), expected);
    growUnchosenEffects(card, effect, 2); assert.deepEqual(choiceEffects(card, effect).map(e => e.amount), expected);
    assert.deepEqual(choiceEffects(other, effect).map(e => e.amount), [1, 8, 1]);
    const copy = new Deck([]); copy.restore(deck.snapshot(), cards);
    assert.deepEqual(choiceEffects(copy.hand[0], effect).map(e => e.amount), expected);
    assert.deepEqual(cardInstanceDefinition(copy.hand[0]).effects[0].choices.map(e => e.amount), expected);
    const text = m.cardDescriptionLines(cardInstanceDefinition(copy.hand[0]), 'ja').flat();
    assert.ok(text.some(segment => segment.bold && segment.text === String(expected[1])));
    copy.hand[0].choiceGrowth.adapt.levels[0] = 0;
    assert.deepEqual(choiceEffects(card, effect).map(e => e.amount), expected);
  }
});

test('status growth starts at next turn, additional stacks accelerate future growth only; save and removal work', () => {
  const p = player(), a = enemy(), b = enemy(), runtime = new StatusRuntime();
  runtime.advance(p, [a, b], 0); a.addStatus('SuccubusFluid');
  assert.equal(runtime.growthMultiplier(a), 1);
  runtime.advance(p, [a, b], 0); assert.ok(Math.abs(runtime.growthMultiplier(a) - 1.1) < 1e-9);
  a.addStatus('SuccubusFluid'); assert.ok(Math.abs(runtime.growthMultiplier(a) - 1.1) < 1e-9);
  runtime.advance(p, [a, b], 0); assert.ok(Math.abs(runtime.growthMultiplier(a) - 1.1 ** 3) < 1e-9);
  assert.equal(runtime.growthMultiplier(b), 1);
  const loaded = new StatusRuntime(); loaded.restore(runtime.snapshot([p, a, b]), [p, a, b]);
  assert.equal(loaded.growthMultiplier(a), runtime.growthMultiplier(a));
  a.statuses.delete('SuccubusFluid'); assert.equal(loaded.growthMultiplier(a), 1);
  loaded.resetGrowth(a, 'SuccubusFluid'); a.addStatus('SuccubusFluid'); assert.equal(loaded.growthMultiplier(a), 1);
});

test('availability and rejection messages cover empty decks, turn-only cards, selected targets and generated hands', () => {
  const s = fresh();
  s.energyPanel = {}; s.player.energy = 0;
  assert.equal(s.cardPlayBlockReason(cards.shrewd), 'condition'); s.rejectCardPlay({}, 'condition', cards.shrewd); assert.match(s.logs.pop(), /山札/);
  assert.equal(s.rejected, s.energyPanel);
  s.deck.drawPile.push({ uid: 'd', definition: cards.strike }); assert.equal(s.cardPlayBlockReason(cards.shrewd), undefined);
  s.cardsPlayedThisTurn = 1; assert.equal(s.cardPlayBlockReason(cards.dozeOff), 'condition'); s.cardsPlayedThisTurn = 0; assert.equal(s.cardPlayBlockReason(cards.dozeOff), undefined);
  assert.equal(s.cardPlayBlockReason(cards.thrash), 'condition'); s.enemies[1].addStatus('InsertA'); assert.equal(s.cardPlayBlockReason(cards.thrash), undefined);
  assert.equal(s.cardPlayBlockReason(cards.bite), 'condition'); s.enemy = s.enemies[1]; assert.equal(s.cardPlayBlockReason(cards.bite), undefined);
  const thrower = s.deck.addToHand(cards.throwCards); assert.equal(s.cardPlayBlockReason(cards.throwCards, thrower), 'condition');
  s.deck.addToHand(cards.throwCards); assert.equal(s.cardPlayBlockReason(cards.throwCards, thrower), undefined, 'another generated copy is a valid target');
  s.deck.hand = [thrower]; s.deck.addToHand(cards.projectileX); assert.equal(s.cardPlayBlockReason(cards.throwCards, thrower), 'condition');
});

test('doze clears generated cards across piles before applying Fainted; original cards survive in discard', async () => {
  const s = fresh(); const original = { uid: 'o', definition: cards.strike, generated: false };
  s.deck.hand = [original]; s.deck.addToHand(cards.rubOne);
  const c = s.deck.addToHand(cards.rubOne); s.deck.discard(c.uid); s.deck.drawPile.push(s.deck.addToHand(cards.faint)); s.deck.hand.pop();
  await s.executeEffects(s.cardEffectsInExecutionOrder(cards.dozeOff), s.battleEventContext({ card: cards.dozeOff }));
  assert.deepEqual(s.events, [['remove', 3], ['status', 'Fainted', 1]]);
  assert.deepEqual(s.deck.discardPile, [original]); assert.equal(s.deck.hand.length, 0); assert.equal(s.player.statuses.get('Fainted'), 1);
});

test('thrash hits each connected enemy once and removes its matching counter cards from every pile', async () => {
  const s = fresh(); s.enemies[0].addStatus('InsertV'); s.enemies[0].addStatus('IntrudedA'); s.enemies[1].addStatus('InsertM');
  const linked = s.deck.addToHand({ ...cards.pullout, linked: s.enemies[0], purgeStatus: 'InsertV' }); s.deck.discard(linked.uid);
  await s.executeEffects(s.cardEffectsInExecutionOrder(cards.thrash), s.battleEventContext({ card: cards.thrash }));
  assert.deepEqual(s.events.filter(e => e[0] === 'hp'), [['hp', 0, 6], ['hp', 1, 6]]);
  assert.equal(s.enemies[0].statuses.size, 0); assert.equal(s.enemies[1].statuses.size, 0); assert.equal(s.deck.discardPile.length, 0);
});

test('bound cards keep their targets and Thrash rolls once per use, even when only bound', async () => {
  for (const roll of [0.199, 0.2]) {
    const s = fresh();
    s.player.addStatus('Bound'); s.player.addStatus('Escaping');
    s.enemy.addStatus('Binding');
    const escape = s.deck.addToHand(cards.wriggleFree);
    s.deck.discard(escape.uid);
    assert.equal(s.cardPlayBlockReason(cards.thrash), undefined);
    assert.equal(s.cardPlayBlockReason(cards.bite), 'condition');
    s.enemy.addStatus('InsertA');
    assert.equal(s.cardPlayBlockReason(cards.bite), undefined);
    s.enemy.statuses.delete('InsertA');
    let rolls = 0;
    s.battleRandom = () => { rolls++; return roll; };
    s.effectChance = e => e.chance;
    s.syncPlayerFaintedPose = s.refreshHandCardUsabilities = s.statusRemovalLogKind =
      s.addStatusRemovalFlavorEvent = s.playStatusRemovedMotion = () => {};
    await s.executeEffects(s.cardEffectsInExecutionOrder(cards.thrash), s.battleEventContext({card: cards.thrash}));
    assert.equal(rolls, 1);
    const stillBound = roll >= 0.2;
    assert.equal(s.player.hasStatus('Bound'), stillBound);
    assert.equal(s.player.hasStatus('Escaping'), stillBound);
    assert.equal(s.enemy.hasStatus('Binding'), stillBound);
    assert.equal(s.deck.discardPile.includes(escape), stillBound);
    assert.ok(!s.events.some(([kind]) => kind === 'hp'));
  }
});

test('bite adds one 8-damage hit for either/both M connections and clears only M, leaving other enemies intact', async () => {
  for (const mouth of [false, true]) {
    const s = fresh(); s.enemy.addStatus('InsertV'); s.enemies[1].addStatus('InsertM');
    if (mouth) { s.enemy.addStatus('InsertM'); s.enemy.addStatus('IntrudedM'); }
    await s.executeEffects(s.cardEffectsInExecutionOrder(cards.bite), s.battleEventContext({ card: cards.bite }));
    assert.equal(s.events.filter(e => e[0] === 'hp').length, mouth ? 2 : 1);
    assert.equal(s.enemy.hasStatus('InsertV'), true); assert.equal(s.enemy.hasStatus('InsertM'), false); assert.equal(s.enemy.hasStatus('IntrudedM'), false);
    assert.equal(s.enemies[1].hasStatus('InsertM'), true);
  }
});


test('removed cards stay outside reshuffles, preserve growth through saves, and legacy saves start empty', () => {
  const deck = new Deck([]), a = deck.addToHand(cards.adapt), b = deck.addToHand(cards.strike);
  growUnchosenEffects(a, cards.adapt.effects[0], 0);
  deck.removeCards([a, a]); deck.removeCards([a]);
  assert.deepEqual(deck.exhaustedPile, [a]);
  deck.discard(b.uid); assert.deepEqual(deck.draw(10), [b]);
  const copy = new Deck([]); copy.restore(deck.snapshot(), cards);
  assert.equal(copy.exhaustedPile[0].uid, a.uid);
  assert.deepEqual(choiceEffects(copy.exhaustedPile[0], cards.adapt.effects[0]).map(e=>e.amount), [1,16,2]);
  const legacy = deck.snapshot(); delete legacy.exhaustedPile;
  copy.restore(legacy, cards); assert.deepEqual(copy.exhaustedPile, []);
});

test('vanishing and temporary end-turn cards enter removed pile; inspection and transformation do not', () => {
  const deck = new Deck([]), a = deck.addToHand(cards.projectileX), b = deck.addToHand(cards.strike);
  deck.discardHand(); assert.deepEqual(deck.exhaustedPile,[a]);assert.deepEqual(deck.discardPile,[b]);
  deck.draw(1);deck.vanish(b.uid);assert.deepEqual(deck.exhaustedPile,[a,b]);
  const c = deck.addToHand(cards.strike);deck.transform(c,cards.projectileX);
  assert.equal(deck.exhaustedPile.length,2);
  const d = deck.addToHand(cards.defend);deck.hand=[];deck.drawPile=[c,d];
  deck.resolveInspection([c,d],new Set([d.uid]),new Set([c.uid]),10);
  assert.deepEqual(deck.exhaustedPile,[a,b,c]);assert.deepEqual(deck.hand,[d]);
});

test('connection attack descriptions use HP phrasing and registered M status terms', () => {
  const text = id => m.cardDescriptionLines(cards[id], 'ja').flat();
  assert.match(text('thrash').map(s=>s.text).join(''), /敵全員に6ダメージ/);
  const bite = text('bite'), joined = bite.map(s=>s.text).join('');
  assert.match(joined,/使用条件：挿入中、侵入中対象に8ダメージ。/);assert.match(joined,/追加で8ダメージ。\n/);
  assert.match(joined,/挿入M・侵入M/);assert.doesNotMatch(joined,/M挿入|M侵入/);
});


test('card transformation locks the hand through both phases, replaces every target, then restores input', async () => {
  const s = fresh();
  const generated = s.deck.addToHand(cards.rubOne), original = s.deck.addToHand(cards.strike);
  original.generated = false;
  const container = () => ({setScale(){return this;},setAlpha(){return this;},destroy(){}});
  s.cardViews = new Map([[generated.uid,{container:container(),baseX:100,baseY:600}]]);
  s.handInputLocked = false;s.transformationPhases = 0;s.sys = {isActive:()=>true};
  s.setHandInputLocked = value => {s.handInputLocked=value;};
  s.tweens.killTweensOf = () => {};
  s.createCardView = card => ({card,container:container()});
  s.refreshHandCardUsability = () => assert.equal(s.handInputLocked,true);
  s.cardColor = () => 0xffffff;
  s.renderHand = async () => assert.equal(s.handInputLocked,true);
  await s.executeEffects(cards.throwCards.effects,s.battleEventContext({card:cards.throwCards}));
  assert.equal(s.transformationPhases,2);assert.equal(s.handInputLocked,false);
  assert.equal(generated.definition.id,'projectileX');assert.equal(original.definition.id,'strike');
  assert.equal(s.deck.exhaustedPile.length,0);
});

test('inspection captures only selected positions; deselection and retention are silent', async () => {
  const audio = [], clicks = [];
  const source = ts.transpileModule(fs.readFileSync('src/ui/cardTactics.ts','utf8'), {
    compilerOptions: {module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2022},
  }).outputText;
  const modules = {
    '../platform/soundEffects': {playSe: name => audio.push(name)},
    phaser: {default:{Display:{Color:{IntegerToColor:()=>({rgba:'#fff'})}}}},
    '../data/cardTacticsUi':m, '../models/cardTactics':m, '../models/localization':m,
    './keyboardNavigation':{KeyboardNavigation:{for:()=>({register(){}})}},
    './pointerActions':{onPrimaryClick:(_el,fn)=>clicks.push(fn)},
    './cardPresentation':{CARD_WIDTH:150,CARD_HEIGHT:200},
  };
  const { CardTacticsOverlay } = new Function('require','exports',source+';return exports;')(id=>modules[id],{});
  const element = {
    add(){}, setInteractive(){return this}, setX(){return this}, setAlpha(){return this},
    setVisible(){return this}, setText(){return this}, setColor(){return this}, lineStyle(){}, lineBetween(){},
  };
  let confirm;
  const overlay = Object.assign(Object.create(CardTacticsOverlay.prototype), {
    scene:{add:{rectangle:()=>element,graphics:()=>element},tweens:{add:t=>t.onComplete?.(),killTweensOf(){}}},
    label:()=>element, button:(_x,_y,_title,fn)=>{confirm=fn;return element}, root:element, destroy(){},
  });
  const preview={...element,x:320,y:283,scaleX:.72,angle:0};
  const pending=overlay.inspect([{uid:'one'},{uid:'two'}],1,()=>preview);
  clicks[0](); clicks[1](); clicks[1](); clicks[0](); clicks[1]();
  assert.deepEqual(audio,['draw','discard','draw']);
  confirm();
  preview.y=218;
  const {origins}=await pending;
  assert.deepEqual([...origins],[['two',{x:320,y:283,scale:.72,angle:0}]]);
  let toggle;
  void overlay.selectHand(fn=>toggle=fn,()=>{}, {selectSound:'vanish'});
  toggle('one'); toggle('one'); toggle('two');
  void overlay.selectHand(fn=>toggle=fn,()=>{}, {limit:1});
  toggle('one'); toggle('two');
  assert.deepEqual(audio,['draw','discard','draw','vanish','vanish']);
});

test('map removal supports immediate display and skipping both phases',()=>{
  const {showRemovedCards}=removalMotion(()=>{},()=>{});
  let alpha,destroyed=0,done=0;
  const view={setPosition(){return this;},setAlpha(a){alpha=a;return this;},setScale(){return this;},setDepth(){return this;},destroy(){destroyed++;}};
  const scene={time:{delayedCall:(_,cb)=>cb()},tweens:{killTweensOf(){},add(t){
    assert.equal(alpha,1);
    assert.equal(t.duration,275);
    t.onComplete();
  }}};
  for(const removeVanishMs of [0,275]){
    showRemovedCards(scene,[view],()=>done++,{removeHoldMs:0,removeVanishMs});
  }
  assert.equal(destroyed,2);
  assert.equal(done,2);
});

function removalMotion(cardBurst, playSe) {
  const source = ts.createSourceFile('cardMotion.ts', fs.readFileSync('src/ui/cardMotion.ts', 'utf8'), 99, true);
  const body = source.statements.filter(n => ts.isFunctionDeclaration(n) && ['vanishCard','showRemovedCards'].includes(n.name.text))
    .map(n => n.getText(source).replace(/^export /, '')).join('\n');
  const js = ts.transpileModule(body, { compilerOptions: {target:ts.ScriptTarget.ES2020} }).outputText;
  return new Function('cardBurst', 'playSe', js+';return {vanishCard,showRemovedCards};')(cardBurst, playSe);
}

test('rest shows the full selection and finishes once after the final battle vanish', () => {
  for (const count of [1,2,9,24]) {
    const queue=[],sounds=[],bursts=[],removed=[];
    let finished=0;
    const {showRemovedCards}=removalMotion((_scene,x,y)=>bursts.push([x,y]),s=>sounds.push(s));
    const views=Array.from({length:count},(_,i)=>({
      setPosition(x,y){Object.assign(this,{x,y});return this;}, setDepth(){return this;},
      setAlpha(){return this;},setScale(){return this;},destroy(){removed.push(i);},
    }));
    const scene={
      time:{delayedCall:(delay,fn)=>queue.push({delay,fn})},
      tweens:{killTweensOf(){},add(t){
        if(t.alpha===1)Object.assign(t.targets,{y:t.y,scale:t.scale});
        else {
          assert.equal(t.scaleX,t.targets.scale*.65);
          assert.equal(t.duration,420);
          queue.push({delay:t.duration,fn:t.onComplete});
        }
      }},
    };
    showRemovedCards(scene,views,()=>finished++);
    assert.equal(new Set(views.map(v=>v.x+','+v.y)).size,count);
    assert.ok(views.every(v=>v.x>=80*v.scale && v.x<=1280-80*v.scale && v.y>=116*v.scale && v.y<=720-116*v.scale));
    assert.equal(sounds.length,0);
    while(queue.length){
      assert.equal(finished,0);
      queue.shift().fn();
    }
    assert.deepEqual(sounds,['vanish']);
    assert.equal(bursts.length,count);
    assert.deepEqual(removed,views.map((_,i)=>i));
    assert.equal(finished,1);
  }
});

test('inspection flights start from confirmed poses and follow the resolved piles without replaying audio', async () => {
  const methods=['renderHand','animateInspectionExit','animateCardToDiscard','animateCardVanish'];
  const body=methods.map(name=>cls.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n');
  const js=ts.transpileModule('class Motion {'+body+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  const flights=[], removed=[];
  const deps={
    HAND_Y:660,HAND_CENTER_X:640,SCREEN_WIDTH:1280,handPose:()=>({y:660,angle:0}),cardInstanceDefinition,
    cardBurst(){},playSe:()=>assert.fail('selection already sounded'),
    flyCard(_scene,view,end,opts){
      flights.push([view.x,view.y,view.scaleX,end.x,opts.delay??0]);
      opts.onStart?.();opts.onComplete();
    },
  };
  deps.vanishCard=removalMotion(deps.cardBurst,deps.playSe).vanishCard;
  const Motion=new Function(...Object.keys(deps),js+';return Motion;')(...Object.values(deps));
  const visual=(x,y,scaleX)=>({x,y,scaleX,setPosition(x,y){Object.assign(this,{x,y});return this},
    setAlpha(){return this},setScale(scaleX){this.scaleX=scaleX;return this},setDepth(){return this},setAngle(){return this},destroy(){}});
  const deck=new Deck([]);
  const [draw,discard,vanish]=deck.drawPile=[
    {uid:'a',definition:cards.strike},{uid:'b',definition:cards.strike},
    {uid:'c',definition:{...cards.strike,temporary:true}},
  ];
  const poses=new Map([draw,discard,vanish].map((c,i)=>[c.uid,{x:300+150*i,y:218,scale:.6,angle:0}]));
  const s=Object.assign(new Motion(),{deck,sys:{isActive:()=>true},transformRubCards:async ids=>assert.deepEqual([...ids],['a']),cardViews:new Map(),exitingCardUids:new Set(),
    createCardView:()=>({container:visual(),hitArea:{disableInteractive(){}}}),
    createCardPreview:(_,x,y,scale)=>visual(x,y,scale),handBasePositions:()=>new Map([['a',640]]),
    setHandInputLocked(v){this.handInputLocked=v},updateHandDepths(){},refreshHandCardUsability(){},updateHud(){},
    tweens:{killTweensOf(){},add(t){removed.push([t.targets.x,t.targets.y,t.scaleX]);t.onComplete()}},
  });
  deck.resolveInspection([...deck.drawPile],new Set(['a']),new Set(['b','c']),10);
  await Promise.all([s.renderHand(new Set(['a']),true,poses),s.animateInspectionExit(discard,poses.get('b')),s.animateInspectionExit(vanish,poses.get('c'))]);
  assert.deepEqual(flights,[[300,218,.6,640,0],[450,218,.6,1410,0]]);
  assert.deepEqual(removed,[[600,218,.6*.65]]);
});
