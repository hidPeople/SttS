import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';

const server = await createServer({ resolve: { preserveSymlinks: true }, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const m = {};
try {
  m.nextReserve=(await server.ssrLoadModule('/src/map/effects.ts')).nextReserve;
  Object.assign(m, await server.ssrLoadModule('/src/data/voices.ts'));
  Object.assign(m, await server.ssrLoadModule('/src/models/peakTiming.ts'));
  Object.assign(m, await server.ssrLoadModule('/src/ui/gameSpeed.ts'));
  Object.assign(m, await server.ssrLoadModule('/src/ui/presentationSkip.ts'));
  for (const name of ['data/soundEffects', 'data/flavorCatalog', 'data/epPresentation', 'models/passiveEffects', 'models/damageTrace', 'models/orgasmPresentation', 'models/Deck', 'models/comboRules', 'models/portraitOverlay', 'models/Combatants', 'models/types', 'models/localization', 'models/gameText', 'models/quoteActing', 'models/conditions', 'models/statusRuntime', 'models/statusRestrictions', 'models/statusConsumption', 'models/relicRules', 'models/cardDescription', 'data/cards', 'data/relics', 'data/player', 'data/enemies', 'data/statuses', 'data/effectBuilders', 'data/bodyParts']) Object.assign(m, await server.ssrLoadModule('/src/' + name + '.ts'));
} finally { await server.close(); }
const { Player, Enemy, PLAYER_DEFINITION, ENEMY_DEFINITIONS, RELIC_DEFINITIONS, CARD_DEFINITIONS, STATUS_DESCRIPTIONS, EFFECT_TIMINGS, FLAVOR_EVENTS, StatusRuntime, effect: makeEffect } = m;
const source = ts.createSourceFile('BattleScene.ts', fs.readFileSync(new URL('../src/scenes/BattleScene.ts', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true);
const scene = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
const names = ['showHealNumber', 'effectAmount', 'intentPlayerEpDamagePreview', 'intentEffectTotal', 'presentDefeatedEnemies', 'runPlayerActionStartHooks', 'applyEffectHpDrain', 'effectsByPriority', 'enemyIntentEffectsInExecutionOrder', 'isIntrudedStatus', 'applyEffectStatus', 'applyStatusToCombatant', 'applyStatusToCombatantWithTriggers', 'applyExclusiveStatus', 'highestStatusInGroup', 'canApplyEnemyBodyPartStatus', 'enemyHasBodyPartStatus', 'bodyPartStatusForKind', 'enemyBodyPartStatus', 'targetsEnemy', 'isEnemyTargetEffect', 'executeEffect', 'executeEffects', 'prepareRelicTrigger', 'applyRelicTriggerBatch', 'applyRelicTriggerEffects', 'runPlayerOrgasmHooks', 'applyEffectEnergyGain', 'removeStatusByEffect', 'applyEffectHpHeal', 'executeStatusTriggerEffects', 'statusTriggerEffectsForRun', 'effectTargets', 'applyEffectEpDamage', 'applyEnemyEpDamage', 'applyPlayerEpDamage', 'flushSharedEpDamage', 'queuePlayerOrgasmRelicDamage', 'withOrgasmRelicDamage', 'modifiedEnemyEpDamage', 'modifiedPlayerEpDamage', 'playerEpDamageMultiplier', 'playerNonArousalEpDamageMultiplier', 'playerSensitivityEpDamageMultiplier', 'finalEpDamage', 'epDamageMultiplierForArousal', 'isArousalStatus', 'normalizedEpDamageParts', 'startTurnCounters', 'resolveRegularPlayerOrgasm', 'resolveContinuousPlayerOrgasm', 'resolvePlayerOrgasmEffects', 'applyEffectHpDamage'];
const methods = [...names, 'touchPlayerPortrait', 'playerEpDamagePercentOfRange', 'recordEdgingEvent', 'addEpDamageBattleLog', 'startPlayerTurnRecovery', 'armEpHold', 'refreshEpHold', 'nextPlayerEpRecoveryValue', 'playerOrgasmRecoveryValueAfterReserveEffects',
  'setPlayerEpReserveValue', 'statusEffectAmount', 'registerPlayerOrgasmInCycle', 'addPlayerOrgasmRepeatQuote', 'resolveFlavorLines', 'flashPlayerPeak', 'animateEpFillTo'].map(name => scene.members.find(n => n.name?.getText(source) === name).getText(source)).join('\n');
const code = ts.transpileModule('class Harness {' + methods + '}', { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
const motionServer = await createServer({ resolve: { preserveSymlinks: true }, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { EpHeartBudget } = await motionServer.ssrLoadModule('/src/models/epHeartMotion.ts');
Object.assign(m, await motionServer.ssrLoadModule('/src/models/edging.ts'));
Object.assign(m, await motionServer.ssrLoadModule('/src/models/quoteReaction.ts'));
const hold = await motionServer.ssrLoadModule('/src/models/epHold.ts');
await motionServer.close();
const sounds = [];
const deps = { ...m, ...hold, Phaser: { Math: { Clamp: (n, min, max) => Math.min(max, Math.max(min, n)) } }, BAR_WIDTH: 100,
  BATTLE_EFFECT_FONT:'test', ignorePortraitHoverOcclusion:()=>{}, playSe: key => sounds.push(key), ORGASM_CONTINUOUS_PLAYER_HP_DAMAGE_LIMIT: 10, PORTRAIT_SCREEN_REGION: { x: 0, y: 0, width: 640, height: 720 }, MAX_HAND_SIZE: 10, EpHeartBudget, portraitEpOriginKeys: parts => parts, portraitEpOrigin: () => ({x:0,y:0}), epHeartCountsByOrigin: (parts, count) => parts.map(() => count), EP_HEART_EFFECT: {singlePartMaxCount:20,multiPartMaxCount:10}, l: m.text, makeEffect, PLAYER_EFFECT_X: 0, PLAYER_VISUAL_X: 0, PLAYER_VISUAL_Y: 0, SCREEN_HEIGHT: 720, ORGASM_FLASH_CYCLE_DURATION: 120, ORGASM_BASE_FLASH_COUNT: 5, ORGASM_CONTINUOUS_ONE_FLASH_THRESHOLD: 5, ORGASM_CONTINUOUS_SPEED_MULTIPLIER: 1.1 };
const Harness = new Function(...Object.keys(deps), code + ';return Harness;')(...Object.values(deps));

test('same-event relics start presentation on application while their effects keep source order', async () => {
  const s = fresh(['succubusBlood', 'lilimBlood']);
  const events = [];
  s.pulseRelicIcons = async ids => { events.push(['pulse', ...ids]); };
  s.executeEffects = async (_effects, context, onApplied) => { onApplied?.(context); events.push(['effect', context.relic.id]); return { messages: [context.relic.id] }; };
  const entries = ['succubusBlood', 'lilimBlood'].map(id => ({ relic: RELIC_DEFINITIONS[id], trigger: RELIC_DEFINITIONS[id].triggers[0] }));
  const messages = await s.applyRelicTriggerBatch(entries, { triggerEnemy: s.enemies[0] });
  assert.deepEqual(events, [['pulse', 'succubusBlood'], ['effect', 'succubusBlood'], ['pulse', 'lilimBlood'], ['effect', 'lilimBlood']]);
  assert.deepEqual(messages, ['succubusBlood', 'lilimBlood']);
});

test('batch chance rolls once per trigger and duplicate relic IDs animate once', async t => {
  const original = Math.random; let rolls = 0;
  Math.random = () => { rolls++; return .25; };
  t.after(() => { Math.random = original; });
  const s = fresh(); const pulses = []; const effects = [];
  s.pulseRelicIcons = async ids => pulses.push(ids);
  s.executeEffects = async (_effects, context, onApplied) => { onApplied?.(context); effects.push(context.relic.id); return { messages: [] }; };
  const relic = RELIC_DEFINITIONS.succubusBlood;
  const trigger = relic.triggers[0];
  await s.applyRelicTriggerBatch([
    { relic, trigger: { ...trigger, chance: .5 } },
    { relic, trigger: { ...trigger, chance: .5 } },
    { relic: RELIC_DEFINITIONS.lilimBlood, trigger: { ...trigger, chance: .1 } },
  ]);
  assert.equal(rolls, 3);
  assert.deepEqual(pulses, [['succubusBlood']]);
  assert.deepEqual(effects, ['succubusBlood', 'succubusBlood']);
});
test('relic effects proceed without waiting for icon animations in batch and direct hooks', async () => {
  for (const batch of [true, false]) {
    const s = fresh(['succubusBlood', 'lilimBlood']);
    s.pulseRelicIcons = () => new Promise(() => {});
    const applied = [];
    s.executeEffects = async (_effects, context, onApplied) => { onApplied?.(context); applied.push(context.relic.id); return { messages: [context.relic.id] }; };
    const entries = ['succubusBlood', 'lilimBlood'].map(id => ({ relic: RELIC_DEFINITIONS[id], trigger: RELIC_DEFINITIONS[id].triggers[0] }));
    let completed = false;
    const task = (batch ? s.applyRelicTriggerBatch(entries, { triggerEnemy: s.enemies[0] })
      : s.applyRelicTriggerEffects(entries[0], s.battleEventContext({ source: 'relic', relic: entries[0].relic, triggerEnemy: s.enemies[0] })))
      .then(() => { completed = true; });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(completed, true, 'unfinished UI animation must not stall battle effects');
    assert.deepEqual(applied, batch ? ['succubusBlood', 'lilimBlood'] : ['succubusBlood']);
    await task;
  }
});

test('only normal HP healing plays the chime, while drain keeps its healing number', () => {
  const s = fresh(), values = [];
  sounds.length = 0;
  s.player.hp = 70;
  delete s.showHealNumber;
  s.add = { text(_x, _y, amount) { values.push(amount); return {setOrigin(){}, setDepth(){}}; } };
  s.tweens = { add(){} };
  for (const name of ['hpDrainEffect','showHpDamageBarChip','queueComboEvent','recordEnemyDefeatCauseIfNeeded','addHpDrainBattleLog']) s[name] = () => {};
  const result = {messages:[], damagedEnemies:new Map()};
  s.applyEffectHpDrain({}, s.enemy, 3, {}, result);
  assert.deepEqual(sounds, []);
  s.applyEffectHpHeal(s.player, 4, {}, result);
  assert.deepEqual(sounds, ['hpHeal']);
  assert.deepEqual(values, ['3','4']);
  assert.equal(s.player.hp,77);
});

test('third and later body touches hand off to ordinary EP effects without touch voice, sound or quote', async () => {
  const s = fresh(), events = [], soundCount = sounds.length;
  s.bodyTouchCount = 2;
  s.canTouchPlayerPortrait = () => true;
  s.reactions = {yieldToEp: () => events.push('clear')};
  s.voice = {play: () => assert.fail('unexpected touch audio')};
  s.executeEffects = async ([effect], ctx) => {
    assert.equal(s.isAnimating,true);
    assert.equal(s.touchBubble,undefined);
    events.push([effect.kind,effect.amount,effect.epDamageParts,ctx.flavorValues.portraitTouchBOrigin]);
  };
  s.presentDefeatedEnemies = async () => {};
  await s.touchPlayerPortrait({target:'B',bOrigin:'B2'});
  await s.touchPlayerPortrait({target:'M'});
  assert.deepEqual(events,['clear',['epDamage',1,['B'],'B2'],'clear',['epDamage',2,['M'],undefined]]);
  assert.equal(sounds.length,soundCount);
  assert.equal(s.isAnimating,false);
});

test('decay uses the hold voice and original amount for narration without a second activation',async()=>{
  const s = fresh(), events = [];
  s.player.ep = 7;
  s.playerEffectiveMaxEp = () => 10;
  s.epHold = {armed:true,stored:[{amount:10,parts:['M'],multiplier:1}]};
  s.voiceCause = () => ({});
  let token;
  s.voice = {play(event, cause, hit, phase) {
    token = hit;
    events.push([event,phase]);
    return () => events.push('finish');
  }};
  s.animateEpFillTo = async (_,ep,max,owner,ms,flash,hearts,hit,recovery) => {
    assert.equal(hit,token);
    assert.equal(recovery,true);
    events.push([owner,ep,max]);
  };
  s.playerBars.ribbon = {pulseHold:()=>events.push('pulse'),setHold:n=>events.push(n)};
  s.addGlobalFlavorEvent = (event,ctx) => {
    assert.equal(event,FLAVOR_EVENTS.Battle.HeldEpDecay);
    events.push(ctx.flavorValues.heldAtLeastMax);
  };
  for(const amount of [10,1]){
    s.epHold.stored[0].amount = amount;
    await s.startPlayerTurnRecovery();
    assert.deepEqual(events.splice(0),[['peak','hold'],['player',7,10],'pulse',amount>=10,Math.floor(amount/2),'finish']);
    assert.equal(s.player.ep,7);
    assert.equal(s.epHold.armed,true);
    assert.equal(s.edgingProgress.holds,0);
  }
});

test('only stored EP replaces turn recovery, including the turn when the last point expires', async () => {
  const s = fresh();
  const signs = [];
  s.playerBars.ribbon = { pulseHold(){}, setHold: n => signs.push(n), clearHold: () => signs.push('clear') };
  s.player.ep = 10;
  s.armEpHold();
  await s.startPlayerTurnRecovery();
  assert.equal(s.player.ep,9);
  assert.equal(s.epHold.armed,true);
  assert.match(m.epHoldTip(s.epHold,'ja'), /蓄積した快感値：0$/);
  hold.holdExcess(s.epHold,7,['B','C'],1.5);
  s.player.energy=0;
  s.player.block=4;
  for (const total of [3,1,0]) {
    await s.startPlayerTurnRecovery();
    assert.equal(s.player.ep,9);
    assert.equal(s.player.energy,s.player.maxEnergy);
    assert.equal(s.player.block,4);
    assert.equal(hold.heldEpTotal(s.epHold),total);
    if (total) {
      assert.equal(s.epHold.stored[0].multiplier,1.5);
      assert.match(m.epHoldTip(s.epHold,'ja'), /刺激部位：胸、クリトリス\n感度倍率：×1.5$/);
      assert.match(m.epHoldTip(s.epHold,'en'), /Stimulated areas: .+\nSensitivity multiplier: ×1.5$/);
    }
  }
  assert.deepEqual(signs,[0,3,1,'clear']);
  assert.equal(s.epHold,undefined);
  await s.startPlayerTurnRecovery();
  assert.equal(s.player.ep,8);
});

test('multiple held hits halve as one sum and keep their original stimulation details', async () => {
  const s = fresh();
  s.player.ep = 10;
  s.playerBars.ribbon={pulseHold(){},setHold(){}};
  s.epHold = {armed:false,stored:[
    {amount:3,parts:['V'],multiplier:1},
    {amount:3,parts:['A'],multiplier:2},
  ]};
  await s.startPlayerTurnRecovery();
  assert.equal(s.player.ep,10);
  assert.equal(hold.heldEpTotal(s.epHold),3);
  assert.deepEqual(s.epHold.stored.map(e=>e.amount),[2,1]);
  const text=m.epHoldTip(s.epHold,'ja');
  assert.match(text,/蓄積した快感値：3\n快感値\+2\n刺激部位：まんこ\n感度倍率：無し\n快感値\+1\n刺激部位：アナル\n感度倍率：×2/);
});

test('hold consumes one peak, keeps a full gauge and releases the original parts at their new rate', async () => {
  const s = fresh(), phases = [], records = [], signs = [];
  s.playerEffectiveMaxEp = () => 10;
  s.player.ep = 8;
  s.voiceCause = () => ({});
  s.voice = { play: (_event, _facts, _hit, phase) => { phases.push(phase); } };
  s.playerBars.ribbon = {
    setHold: amount => signs.push(amount), pulseHold: () => signs.push('pulse'),
    clearHold: release => { signs.push('clear'); release?.(); },
  };
  s.recordPlayerEpDamage = async (n, parts, peak) => records.push([n, parts, peak]);
  let peaks = 0;
  s.resolveRegularPlayerOrgasm = async (...args) => {
    args[6]?.();
    peaks++;
    s.player.ep = 0;
  };
  let rate = 2;
  s.playerEpDamageMultiplier = p => p.includes('V') ? rate : 1;
  s.armEpHold();
  const received = {amount:0};
  assert.equal(await s.applyPlayerEpDamage(6, ['V','A'], undefined, 12, received), false);
  assert.equal(s.player.ep,10);
  assert.equal(received.amount,2);
  assert.equal(peaks,0);
  assert.deepEqual(s.epHold,{armed:false,stored:[{amount:10,parts:['V','A'],multiplier:2}]});
  assert.deepEqual(signs,[0,10,'pulse']);
  assert.deepEqual(phases,['hold']);
  rate = 3;
  assert.equal(await s.applyPlayerEpDamage(1,['B'],undefined,1,received),true);
  assert.equal(peaks,2);
  assert.equal(s.player.ep,6);
  assert.equal(s.epHold,undefined);
  assert.equal(received.amount,18);
  assert.deepEqual(s.hits,[{x:0,amount:15}]);
  assert.deepEqual(signs,[0,10,'pulse','clear']);
  assert.deepEqual(records,[[2,['V','A'],false],[0,['B'],true],[1,['B'],false],[9,['V','A'],true],[6,['V','A'],false]]);
  assert.deepEqual(phases,['hold','first','last']);
});

test('exact capacity leaves no excess, partial hits after decay keep a pending release', async () => {
  const s = fresh();
  s.playerEffectiveMaxEp = () => 10;
  s.playerBars.ribbon = { setHold(){}, pulseHold(){}, clearHold(){} };
  s.armEpHold();
  await s.applyPlayerEpDamage(10,['V'],undefined,10);
  assert.equal(s.player.ep,10);
  assert.equal(s.epHold,undefined);
  s.armEpHold();
  await s.applyPlayerEpDamage(123,['V'],undefined,123);
  s.player.ep = 8;
  await s.applyPlayerEpDamage(1,['M'],undefined,1);
  assert.equal(s.player.ep,9);
  assert.equal(s.epHold.stored[0].amount,123);
  assert.equal(hold.epHoldFill(123,10),1);
  assert.equal(hold.epHoldFill(10,10),.5);
  assert.equal(hold.epHoldFill(100,10),1);
  assert.ok(hold.epHoldFill(20,10) > .5 && hold.epHoldFill(20,10) < 1);
});

function fresh(relics = []) {
  const s = new Harness();
  s.edgingProgress = {holds:0,cardHolds:0,releases:0};
  s.overlayStatusesThisTurn = new Set();
  s.battleRandom = () => Math.random();
  s.portraitOverlay = { advanceTurn() {}, add() {}, actionHits: () => new m.ActionOverlayHits(() => {}) };
  s.deck = new m.Deck([]); s.flushComboActions = async () => {};
  s.player = new Player({ ...PLAYER_DEFINITION, relics, maxHp: 100, maxEp: 1000 });
  s.enemies = [new Enemy({ ...ENEMY_DEFINITIONS.grunt, maxHp: 100, maxEp: 1000 }), new Enemy({ ...ENEMY_DEFINITIONS.grunt, maxHp: 100, maxEp: 1000 })];
  s.enemy = s.enemies[0]; s.statusRuntime = new StatusRuntime();
  s.epDamageDepth = s.sharedEpDamageDepth = 0; s.pendingSharedEpDamage = []; s.testRelicHits = [];
  s.isPlayerTurn = true; s.playerOrgasmNextFlashCount = 5; s.playerOrgasmsThisCycle = 0; s.playerBars = {}; s.hits = []; s.misses = 0;
  s.sys = { isActive: () => true };
  for (const name of ['updateHud', 'addFlavorEvent', 'addGlobalFlavorEvent', 'addRandomAmountFlavors', 'addPlayerEpDamageQuote', 'addEpDamageBattleLog', 'runEnemyDamagedHooks', 'playerEpDamageMotion', 'enemyEpDamageMotion', 'refreshHandCardUsabilities', 'refreshPlayerPortrait', 'healingEffect', 'showHealNumber', 'showEnergyRecoveryBlocked', 'addAftershocksAfterConsumptionFlavor']) s[name] = () => {};
  for (const name of ['wait', 'pulseRelicIcons', 'pulseStatusIcon', 'runStatusTriggerVisuals', 'animateEpFillTo', 'recordPlayerEpDamage', 'spreadStatusesForCard', 'runEnemyReactionsForPlayerSelfEpDamage', 'notifyAutomaticStatusChanges']) s[name] = async () => {};
  s.beginSkip = () => ({ close() {}, skipOnControl() {}, wait: ms => s.wait(ms) });
  s.beginPlayerPortraitFactor = () => () => {};
  s.protectEpFillTween = () => () => {};
  s.enemyEpAttackMotion = () => () => {};
  s.enemyEffectX = e => s.enemies.indexOf(e) + 1; s.enemyEffectY = s.playerEffectY = () => 0;
  // Both the HP sprite and the EP heart flight begin at this impact notification.
  s.playDamageEffect = () => {};
  s.showDamageNumber = (amount, x) => s.hits.push({ x, amount }); s.showMissEffect = () => { s.misses++; };
  s.combatantDisplayNames = target => target.definition.name;
  s.enemyViewFor = () => ({ bars: {} }); s.cowgirlEffectTargets = () => [];
  s.resolvePlayerEpDamageParts = () => ['M']; s.playerEffectiveMaxEp = () => s.player.maxEp;
  s.currentPlayerSensitivityLevel = part => s.levels?.[part] ?? 0;
  s.currentPlayerArousalStatus = () => ['DesperateToCum', 'Frustrated', 'InHeat', 'Horny'].find(id => s.player.hasStatus(id));
  s.bindingEnemyForContext = () => undefined; s.statusDisplayName = id => id;
  s.battleEventContext = c => ({ player: s.player, enemies: s.enemies, actor: s.player, source: 'system', sourceName: 'test', isPlayerTurn: s.isPlayerTurn, ...c });
  s.relicTriggersForTiming = timing => s.player.relicIds.flatMap(id => RELIC_DEFINITIONS[id].triggers.filter(t => t.timing === timing).map(trigger => ({ relic: RELIC_DEFINITIONS[id], trigger })));
  s.effectRepeatCount = effect => effect.times; s.effectRepeatContext = (_e, c) => c; s.effectAmountForContext = e => e.amount;
  s.effectChance = e => e.chance ?? 1;
  s.addEnemyDamage = (result, enemy, amount) => result.damagedEnemies.set(enemy, amount);
  s.resolveRegularPlayerOrgasm = async () => { s.player.recoverFromOrgasm(0); };
  s.nextPlayerEpRecoveryValue = () => 0;
  s.playerOrgasmRecoveryValueAfterReserveEffects = value => value;
  s.resolveEnemyOrgasm = async enemy => { enemy.ep = 0; };
  s.consumeStatusWithNotice = async (owner, status, count) => owner.consumeStatus(status, count);
  return s;
}
test('craving rolls once per orgasm; chain states guarantee removal and only a player-turn release refunds energy', async () => {
  const status = 'DesperateToCum';
  const definition = STATUS_DESCRIPTIONS[status];
  const trigger = definition.triggers.find(t => t.timing === EFFECT_TIMINGS.PlayerOrgasm);
  const chains = ['MultipleOrgasms', 'OrgasmsHell', 'MultipleOrgasmsTorture'];
  assert.ok(!definition.triggers.some(t => t.timing === EFFECT_TIMINGS.StatusApplied));
  for (const chain of chains) {
    assert.ok(!STATUS_DESCRIPTIONS[chain].triggers.some(t => t.timing === EFFECT_TIMINGS.StatusApplied
      && t.effects.some(e => e.kind === 'removeStatus' && e.status === status)));
  }
  for (const [chain, roll, playerTurn, clears] of [
    [undefined, .09, true, true], [undefined, .10, true, false], [undefined, .01, false, true],
    ...chains.map(chain => [chain, .99, true, true]), [chains[0], .99, false, true],
  ]) {
    const s = fresh();
    s.isPlayerTurn = playerTurn;
    s.player.energy = 2;
    s.player.addStatus(status);
    if (chain) s.player.addStatus(chain);
    let rolls = 0;
    s.battleRandom = () => { rolls++; return roll; };
    for (const name of ['syncPlayerFaintedPose', 'addStatusRemovalFlavorEvent', 'playStatusRemovedMotion']) s[name] = () => {};
    s.statusRemovalLogKind = () => 'normal';
    await s.executeStatusTriggerEffects({ status, definition, trigger, owner: s.player });
    assert.equal(s.player.hasStatus(status), !clears);
    assert.equal(s.player.energy, 2 + Number(playerTurn && clears));
    assert.equal(rolls, chain ? 0 : 1);
  }
});

for (const [label, roll, chain, clears] of [
  ['failed roll', .10, false, false],
  ['successful roll', .09, false, true],
  ['guaranteed release', .99, true, true],
]) test('an orgasm in the promoting card resolves Craving: ' + label, async () => {
  const s = fresh();
  s.isResolvingCardEffects = true;
  s.player.addStatus('Frustrated');
  s.queueComboEvent = () => {};
  s.applyExclusiveStatus(s.player, m.raisedGroupStatus(s.player.statuses, 'arousal', 1), 'arousal');
  s.player.energy = 0;
  assert.equal(s.player.hasStatus('DesperateToCum'), true);
  if (chain) s.player.addStatus('MultipleOrgasms');
  let rolls = 0;
  s.battleRandom = () => { rolls++; return roll; };
  for (const name of ['syncPlayerFaintedPose', 'addStatusRemovalFlavorEvent', 'playStatusRemovedMotion']) s[name] = () => {};
  s.statusRemovalLogKind = () => 'normal';
  s.playerPortraitFlash = { orgasm: async () => {} };
  s.playerBars.ribbon = { startOverflow() {} };
  for (const name of ['registerPlayerOrgasmInCycle', 'flashEpFill', 'animatePlayerEpReserveTo', 'setEpFillImmediate']) s[name] = () => {};
  s.nextPlayerEpRecoveryValue = () => 0;
  s.playerOrgasmRecoveryValueAfterReserveEffects = value => value;
  s.runStatusTriggersForTiming = async (timing, context, options) => {
    const status = s.currentPlayerArousalStatus();
    if (!status) return;
    const definition = STATUS_DESCRIPTIONS[status];
    for (const trigger of definition.triggers.filter(t => t.timing === timing)) {
      await s.executeStatusTriggerEffects({ status, definition, trigger, owner: s.player }, context, options);
    }
  };
  await Harness.prototype.resolveRegularPlayerOrgasm.call(s, 1, 1, false);
  assert.equal(s.currentPlayerArousalStatus(), clears ? undefined : 'DesperateToCum');
  assert.equal(s.player.energy, clears ? 1 : 0);
  assert.equal(rolls, chain ? 0 : 1);
});

function share(s, enemy) {
  enemy.addStatus('SharedSensation');
  m.syncSharedStatuses(s.player, s.enemies);
}
const result = () => ({ messages: [], causedPlayerOrgasm: false, damagedEnemies: new Map() });
const context = (s, extra = {}) => s.battleEventContext(extra);
const hit = (s, target, amount) => s.applyEffectEpDamage(makeEffect('epDamage', target === s.player ? 'player' : 'selectedEnemy', amount), target, amount, context(s), result());

test('hold quotes see the entire modified hit once, even with no gauge space', async () => {
  for (const [ep,amount,shown,triggered] of [[2,1,2,false],[8,1,2,true],[9,25,1,true],[10,25,0,true]]) {
    const s = fresh(), quotes = [], logs = [];
    s.playerEffectiveMaxEp = () => 10;
    s.player.ep = ep;
    s.playerBars.ribbon = {setHold(){},pulseHold(){},clearHold(){}};
    s.modifiedPlayerEpDamage = n => n * 2;
    s.armEpHold('countPrimes');
    s.addPlayerEpDamageQuote = (n,ctx,hold,fired) => quotes.push([n,hold?.sourceCardId,fired]);
    s.addEpDamageBattleLog = (_,n,hold) => { if (hold !== 'held') logs.push(n); };
    await hit(s,s.player,amount);
    assert.deepEqual(quotes,[[2*amount,'countPrimes',triggered]]);
    assert.deepEqual(logs,shown ? [shown] : []);
    assert.deepEqual(s.hits.map(x=>x.amount),logs);
    assert.equal(s.epHold?.sourceCardId,triggered ? undefined : 'countPrimes');
  }
});

function captureEpLogs(s,logs) {
  s.addEpDamageBattleLog = Harness.prototype.addEpDamageBattleLog;
  s.addGlobalFlavorEvent = (event,c) => {
    if (event !== FLAVOR_EVENTS.Effect.EpDamage) return;
    const lines = s.resolveFlavorLines(m.globalFlavorEntries(event),c);
    assert.equal(lines.length,1);
    assert.equal(lines[0].kind,'system');
    logs.push(m.localizeGameText(lines[0].text,'ja',{target:c.flavorValues.target.ja,amount:String(c.flavorValues.amount)}));
  };
}

test('released EP is logged once at the adjusted total, separately from the triggering hit', async () => {
  const s = fresh(), logs = [];
  captureEpLogs(s,logs);
  s.playerEffectiveMaxEp = () => 10;
  s.player.ep = 9;
  s.playerBars.ribbon = {clearHold: release => release()};
  s.modifiedPlayerEpDamage = n => n;
  s.playerEpDamageMultiplier = parts => parts.includes('V') ? 3 : 1;
  s.epHold = {armed:false,stored:[
    {amount:10,parts:['V'],multiplier:2},
    {amount:4,parts:['A'],multiplier:1},
  ]};
  s.resolveRegularPlayerOrgasm = async (...args) => { args[6]?.(); s.player.ep = 0; };
  await hit(s,s.player,1);
  assert.deepEqual(logs,['サキュバスに快感値+1','サキュバスは我慢していた快感値+19を解放']);
  assert.deepEqual(s.hits.map(x=>x.amount),[1,19]);
});

test('EP logs distinguish immediate gain from newly held overflow, including delayed presentation', async () => {
  for (const batch of [false,true]) for (const [ep,amount,expected] of [
    [9,10,['サキュバスに快感値+1','サキュバスは快感値+9を我慢']],
    [10,10,['サキュバスは快感値+10を我慢']],
    [9,1,['サキュバスに快感値+1']],
    [5,1,['サキュバスに快感値+1']],
  ]) {
    const s = fresh(), logs = [];
    s.playerEffectiveMaxEp = () => 10;
    s.player.ep = ep;
    s.playerBars.ribbon = {setHold(){},pulseHold(){},clearHold(){}};
    s.modifiedPlayerEpDamage = n => n;
    s.epHold = {armed:true,stored:[{amount:4,parts:['V'],multiplier:1}]};
    captureEpLogs(s,logs);
    if (batch) s.orgasmPresentation = new m.OrgasmPresentation();
    await hit(s,s.player,amount);
    if (batch) { assert.deepEqual(logs,[]); s.orgasmPresentation.flush(); }
    assert.deepEqual(logs,expected);
    assert.equal(hold.heldEpTotal(s.epHold),4 + Math.max(0,ep+amount-10));
  }
});

test('voice is chosen at positive impact before EP fills and repeated peaks keep the hit identity', async () => {
  const s = fresh(), events = [];
  s.playerBars.ribbon = { epEntryX:0 };
  s.voiceCause = () => ({});
  s.voice = { play(event, facts, hitId) {
    if (event === 'ep' || event === 'peak') events.push({event,hitId,ep:s.player.ep});
  }, refreshBase() {} };
  s.player.ep = s.player.maxEp - 2;
  await s.applyPlayerEpDamage(0, ['M'], context(s), 0);
  assert.equal(events.length, 0);
  await s.applyPlayerEpDamage(1, ['M'], context(s), 1);
  assert.equal(events[0].event, 'ep');
  assert.equal(events[0].ep, s.player.maxEp - 2);
  await s.applyPlayerEpDamage(1, ['M'], context(s), s.player.maxEp + 1);
  assert.deepEqual(events.slice(1).map(e => e.event), ['peak','peak']);
  assert.equal(events[1].ep, s.player.maxEp - 1);
  assert.notEqual(events[0].hitId, events[1].hitId);
  assert.equal(events[1].hitId, events[2].hitId);
});

test('only a peak caused by infestation stamps its color and damage part', async () => {
  for (const [family, material] of [['Slime','slime_blue_tare'],['AphrodisiacSlime','slime_pink_tare']]) {
    for (const part of ['A','V']) {
      const s = fresh(), marks = [];
      s.portraitOverlay.add = batch => marks.push(...batch);
      s.playerBars.ribbon = { epEntryX: 0 };
      const status = 'Infested' + part + '_' + family;
      const cause = context(s, { source: 'status', status });
      s.player.ep = s.player.maxEp - 2;
      await s.applyPlayerEpDamage(1, [part], cause, 1);
      assert.deepEqual(marks, []);
      await s.applyPlayerEpDamage(1, [part], cause, 1);
      assert.deepEqual(marks.map(m => [m.rule.material, m.rule.anchorY, m.part]), [[material, .1, part]]);
      s.player.ep = s.player.maxEp - 1;
      await s.applyPlayerEpDamage(1, [part], cause, 1);
      assert.equal(marks.length, 1);
      s.player.ep = s.player.maxEp - 1;
      await s.applyPlayerEpDamage(1, [part], { ...cause, source: 'system' }, 1);
      assert.equal(marks.length, 1);
      const otherStatus = 'Infested' + part + '_' + (family === 'Slime' ? 'AphrodisiacSlime' : 'Slime');
      s.player.ep = s.player.maxEp - 1;
      await s.applyPlayerEpDamage(1, [part], { ...cause, status: otherStatus }, 1);
      assert.equal(marks.length, 2);
      const otherPart = part === 'V' ? 'A' : 'V';
      s.player.ep = s.player.maxEp - 1;
      await s.applyPlayerEpDamage(1, [otherPart], { ...cause, status: 'Infested' + otherPart + '_' + family }, 1);
      assert.equal(marks.length, 3, 'same color at a different part has its own status ID');
      await s.startTurnCounters();
      s.player.ep = s.player.maxEp - 1;
      await s.applyPlayerEpDamage(1, [part], cause, s.player.maxEp + 1);
      assert.equal(marks.length, 4, 'two peaks within a single hit leave one new mark');
    }
  }
});

test('per-turn status growth changes actual Pleasure gain; sensitivity copying replaces it temporarily', () => {
  const s = fresh(), enemy = s.enemy;
  enemy.addStatus('SuccubusFluid', 2);
  assert.equal(s.modifiedEnemyEpDamage(100, enemy), 100);
  s.statusRuntime.advance(s.player, s.enemies, 0);
  assert.equal(s.modifiedEnemyEpDamage(100, enemy), Math.floor(100 * 1.1 ** 2));
  enemy.addStatus('SensitivityTransfer');
  assert.equal(s.modifiedEnemyEpDamage(100, enemy), 100);
  enemy.statuses.delete('SensitivityTransfer');
  assert.equal(s.modifiedEnemyEpDamage(100, enemy), Math.floor(100 * 1.1 ** 2));
});

test('effect-level chance rolls per target and only an applied status activates a relic once', async t => {
  const original = Math.random; t.after(() => { Math.random = original; });
  const relic = RELIC_DEFINITIONS.alluringBody;
  for (const [rolls, immune, expected] of [
    [[.9, .9], false, 0], [[.1, .9], false, 1], [[.1, .1], false, 1], [[.1, .1], true, 0],
  ]) {
    const s = fresh([relic.id]); const pulses = []; let count = 0, applied = 0;
    Math.random = () => { assert.ok(count < rolls.length, 'do not reroll for presentation'); return rolls[count++]; };
    s.pulseRelicIcons = ids => pulses.push(...ids);
    s.applyStatusToCombatantWithTriggers = async (target, status, stacks) => {
      if (immune) return { changed: false, label: 'blocked' };
      target.addStatus(status, stacks); applied++;
      return { changed: true, label: status };
    };
    await s.applyRelicTriggerBatch([{ relic, trigger: relic.triggers[0] }]);
    assert.equal(count, 2); assert.equal(pulses.length, expected);
    assert.equal(applied, immune ? 0 : rolls.filter(r => r < .2).length);
  }
});

for (const id of ['pheromones', 'alluringBody']) {
  test(id + ' attempts Charm only on male enemies, with a Miss and no success narration for immunity', async () => {
    const s = fresh([id]);
    enableConnectionStatusEffects(s);
    const machine = new Enemy(ENEMY_DEFINITIONS.ForcedOrgasmMachine);
    const slimes = ['slime', 'aphrodisiacSlime', 'slimeColony'].map(key => new Enemy(ENEMY_DEFINITIONS[key]));
    s.enemies = [...slimes, machine, s.enemy];
    const narrated = [];
    let rolls = 0;
    s.battleRandom = () => { rolls++; return 0; };
    const relic = RELIC_DEFINITIONS[id];
    const effect = relic.triggers[0].effects[0];
    s.addFlavorEvent = (flavors, event, context) => {
      if (flavors === effect.flavors && s.resolveFlavorLines(flavors[event], context).length) narrated.push(context.target);
    };
    if (id === 'alluringBody') await s.runPlayerOrgasmHooks();
    else await s.applyRelicTriggerBatch([{ relic, trigger: relic.triggers[0] }]);
    assert.equal(rolls, id === 'alluringBody' ? 2 : 0);
    assert.deepEqual(narrated, [s.enemy]);
    assert.equal(machine.hasStatus('Charm'), false);
    assert.equal(s.misses, 1);
    assert.equal(s.enemy.hasStatus('Charm'), true);
    for (const slime of slimes) assert.equal(slime.hasStatus('Charm'), false);
  });
}

test('target and turn restrictions, empty healing, and successful hand additions gate relic activation', async () => {
  const s = fresh(); const pulses = []; s.pulseRelicIcons = ids => pulses.push(...ids);
  const relic = { ...RELIC_DEFINITIONS.alluringBody, id: 'testRelic' };
  const run = effects => s.applyRelicTriggerBatch([{ relic, trigger: { timing: EFFECT_TIMINGS.PlayerOrgasm, effects } }]);
  await run([makeEffect('hpHeal', 'player', 5)]); // full HP
  await run([makeEffect('epDamage', 'allEnemies', 1, { targetConditions: [m.condition('status', 'has', { target: 'selectedEnemy', status: 'InsertV' })] })]);
  s.isPlayerTurn = false;
  await run([makeEffect('energyGain', 'player', 1, { onlyDuringPlayerTurn: true })]);
  assert.deepEqual(pulses, []);
  let calls = 0;
  s.drawCards = async () => { calls++; return ['card']; };
  s.addEffectCardsToHand = async () => { calls++; return { count: 1 }; };
  await run(['drawCards', 'addCardToHand'].map(kind => makeEffect(kind, 'player', 1)));
  assert.equal(calls, 2); assert.deepEqual(pulses, ['testRelic'], 'multiple successful effects pulse once per batch');
});

test('passive EP bonus activates only on actual card damage, never during preview or against an EP-less enemy', async () => {
  const s = fresh(['manualOfBrothel']); const pulses = []; s.pulseRelicIcons = ids => pulses.push(...ids);
  assert.equal(s.modifiedEnemyEpDamage(2, s.enemy), 3); assert.deepEqual(pulses, []);
  await s.applyEffectEpDamage(makeEffect('epDamage', 'selectedEnemy', 2), s.enemy, 2, context(s, { source: 'card' }), result());
  assert.deepEqual(pulses, ['manualOfBrothel']);
  s.enemy = new Enemy({ ...ENEMY_DEFINITIONS.grunt, maxEp: 0 });
  await s.applyEffectEpDamage(makeEffect('epDamage', 'selectedEnemy', 2), s.enemy, 2, context(s, { source: 'card' }), result());
  assert.deepEqual(pulses, ['manualOfBrothel']);
});

test('linked statuses stack in turns, use the longest living link, and reject enemies without EP', async () => {
  const s = fresh(); enableConnectionStatusEffects(s);
  const apply = (id, enemy) => s.executeEffects(CARD_DEFINITIONS[id].effects, context(s, { card: CARD_DEFINITIONS[id], source: 'card', selectedEnemy: enemy }));
  const turns = () => [s.player, ...s.enemies].map(owner => owner.statuses.get('SharedSensation') ?? 0);
  for (const enemy of s.enemies) await apply('sharedSensation', enemy);
  assert.deepEqual(turns(), [1, 1, 1]);
  await apply('sharedSensation', s.enemy);
  await apply('sensitivityTransfer', s.enemy); await apply('sensitivityTransfer', s.enemy);
  assert.deepEqual(turns(), [2, 2, 1]); assert.equal(s.enemy.statuses.get('SensitivityTransfer'), 2);
  await s.startTurnCounters();
  assert.deepEqual(turns(), [1, 1, 0]); assert.equal(s.enemy.statuses.get('SensitivityTransfer'), 1);
  await s.startTurnCounters();
  assert.deepEqual(turns(), [0, 0, 0]); assert.equal(s.enemy.hasStatus('SensitivityTransfer'), false);
  const noEp = new Enemy({ ...ENEMY_DEFINITIONS.grunt, maxEp: 0 });
  for (const id of ['sharedSensation', 'sensitivityTransfer']) {
    const card = CARD_DEFINITIONS[id];
    await s.executeEffects(card.effects, context(s, { card, source: 'card', selectedEnemy: noEp }));
    assert.ok(m.evaluateConditions(card.flavors[FLAVOR_EVENTS.Card.Play][0].conditions, context(s, { selectedEnemy: noEp })));
    assert.ok(!m.evaluateConditions(card.flavors[FLAVOR_EVENTS.Card.Play][1].conditions, context(s, { selectedEnemy: noEp })));
  }
  assert.equal(s.misses, 2);
  assert.deepEqual(turns(), [0, 0, 0]);
});

test('three enemy links share once per recipient and losing the longest link updates the player', async () => {
  const s = fresh();
  s.enemies.push(new Enemy(s.enemy.definition));
  for (const enemy of s.enemies) share(s, enemy);
  share(s, s.enemy);
  await hit(s, s.enemies[2], 4);
  assert.deepEqual([s.player, ...s.enemies].map(owner => owner.ep), [4, 4, 4, 4]);
  s.enemy.hp = 0;
  m.syncSharedStatuses(s.player, s.enemies);
  assert.equal(s.player.statuses.get('SharedSensation'), 1);
  await s.startTurnCounters();
  assert.equal(s.player.hasStatus('SharedSensation'), false);
});

test('shared damage bypasses all receiver multipliers and fixed-damage overrides, with no bounce or cross-link recursion', async () => {
  const s = fresh(['contractSigil']); s.player.orgasmCount = 200;
  s.player.addStatus('Horny'); s.player.addStatus('Aphrodisiac'); s.levels = { M: 5 };
  for (const e of s.enemies) { e.addStatus('Aphrodisiac'); share(s, e); }
  const expected = s.modifiedPlayerEpDamage(2, ['M']);
  await hit(s, s.player, 2);
  assert.equal(s.player.ep, expected);
  for (const e of s.enemies) assert.equal(e.ep, expected, 'recipient does not apply its 1.5 multiplier again');
  s.player.addStatus('Starvation');
  await hit(s, s.enemy, 2); // enemy receives 3; player must receive exactly 3 despite Starvation
  assert.equal(s.enemy.ep, expected + 3);
  assert.equal(s.player.ep, expected + 3);
  assert.equal(s.enemies[1].ep, expected + 3, 'another linked enemy takes the original hit exactly once');
  assert.equal(s.pendingSharedEpDamage.length, 0); assert.equal(s.epDamageDepth, 0);
});

test('shared damage includes overflow Orgasms and relays only the actually applied amount when an enemy dies', async () => {
  const s = fresh(); s.player.ep = 999; share(s, s.enemy);
  await hit(s, s.player, 3);
  assert.equal(s.player.ep, 2); assert.equal(s.enemy.ep, 3); assert.equal(s.player.orgasmCount, 1);
  s.player.ep = 0; s.enemy.ep = 999;
  s.resolveEnemyOrgasm = async enemy => { enemy.hp = 0; };
  await hit(s, s.enemy, 5);
  assert.equal(s.player.ep, 1, 'four unconsumed enemy overkill points are not shared');
});

test('sensitivity transfer reads all player factors live using C, replacing the enemy multiplier', () => {
  const s = fresh(['contractSigil']); s.enemy.addStatus('SensitivityTransfer');
  s.enemy.addStatus('Aphrodisiac'); s.levels = { C: 2, M: 5 };
  s.player.addStatus('Horny'); s.player.addStatus('Aphrodisiac'); s.player.orgasmCount = 100;
  assert.equal(s.modifiedEnemyEpDamage(4, s.enemy, false), Math.floor(4 * 1.5 * 1.5 * 1.5 * 1.001 ** 100));
  s.player.statuses.delete('Horny'); s.player.orgasmCount = 500; s.levels.C = 3;
  assert.equal(s.modifiedEnemyEpDamage(4, s.enemy, false), Math.floor(4 * 2 * 1.5 * 1.001 ** 500));
  s.enemy.statuses.delete('SensitivityTransfer'); assert.equal(s.modifiedEnemyEpDamage(4, s.enemy, false), 6);
});

test('leg-day damage targets only InsertV, sums rounded skipped hits, and starts at the player hit signal', async () => {
  const s = fresh(['neverSkipPussyDay']); s.enemy.addStatus('InsertV'); s.enemy.addStatus('Aphrodisiac');
  const pulses = []; s.pulseRelicIcons = ids => pulses.push(...ids);
  s.enemies[1].addStatus('IntrudedV');
  for (let i = 0; i < 3; i++) s.queuePlayerOrgasmRelicDamage(s.testRelicHits);
  assert.equal(s.hits.length, 0, 'skipped Orgasms have no damage animation');
  assert.deepEqual(pulses, [], 'queued damage must not pulse before its actual impact');
  let finish;
  const barrier = new Promise(resolve => { finish = resolve; });
  s.animateEpFillTo = () => barrier;
  const phase = s.withOrgasmRelicDamage(async () => {
    assert.equal(s.hits.length, 0);
    s.hits.push({ player: true }); s.startOrgasmRelicDamage();
    assert.deepEqual(s.hits, [{ player: true }, { x: 1, amount: 3 }]);
  }, s.testRelicHits);
  await Promise.resolve(); finish(); await phase;
  assert.equal(s.enemy.ep, 3); assert.equal(s.enemies[1].ep, 0); assert.equal(s.testRelicHits.length, 0);
  assert.deepEqual(pulses, ['neverSkipPussyDay'], 'aggregated damage starts one activation');
  s.queuePlayerOrgasmRelicDamage(s.testRelicHits); await s.withOrgasmRelicDamage(async () => {}, s.testRelicHits);
  assert.equal(s.enemy.ep, 4, 'fires even without player damage');
  assert.deepEqual(pulses, ['neverSkipPussyDay', 'neverSkipPussyDay']);
  s.queuePlayerOrgasmRelicDamage(s.testRelicHits); s.enemy.hp = 0;
  await s.withOrgasmRelicDamage(async () => {}, s.testRelicHits);
  assert.equal(pulses.length, 2, 'a target defeated before the impact does not activate the relic');
});

test('yoga observes absolute 10-orgasm boundaries, including several skipped intervals and the turn-only energy rule', async () => {
  const s = fresh(['extremeYoga']); s.player.hp = 10; s.player.energy = 3;
  s.player.orgasmCount = 8; await s.runPlayerOrgasmHooks(); assert.equal(s.player.hp, 10);
  s.player.orgasmCount = 9; await s.runPlayerOrgasmHooks(); assert.equal(s.player.hp, 15); assert.equal(s.player.energy, 4);
  for (let before = 9; before < 34; before++) { s.player.orgasmCount = before; await s.runPlayerOrgasmHooks(); }
  assert.equal(s.player.hp, 30); assert.equal(s.player.energy, 7);
  s.isPlayerTurn = false;
  s.player.orgasmCount = 39; await s.runPlayerOrgasmHooks(); assert.equal(s.player.hp, 35); assert.equal(s.player.energy, 7);
});

test('start-of-action infestation resolves a lethal nested drain before the next status or player input', async () => {
  for (const lastEnemy of [false, true]) {
    const s = fresh(['succubusBlood', 'neverSkipPussyDay', 'provocateur']);
    const a = s.enemy, b = s.enemies[1], order = [];
    if (lastEnemy) s.enemies = [a];
    a.addStatus('InsertV'); a.addStatus('Aphrodisiac'); a.hp = 1; a.ep = a.maxEp - 1;
    s.player.ep = s.player.maxEp - 1;
    const statuses = ['InfestedV_Slime', 'InfestedA_AphrodisiacSlime'];
    s.statusTriggersForTiming = () => statuses.map(status => ({ owner: s.player, status }));
    s.applyStatusTriggerEffects = async ({ status }) => {
      order.push(status);
      await s.applyPlayerEpDamage(1, ['V'], context(s, { source: 'status', status }), 1);
    };
    s.resolveRegularPlayerOrgasm = async () => {
      s.player.recoverFromOrgasm(0);
      s.queuePlayerOrgasmRelicDamage(s.testRelicHits);
      await s.withOrgasmRelicDamage(async () => {}, s.testRelicHits);
    };
    s.resolveEnemyOrgasm = async enemy => {
      await s.applyRelicTriggerBatch(s.relicTriggersForTiming(EFFECT_TIMINGS.EnemyOrgasm), { triggerEnemy: enemy });
      enemy.resetEpAfterOrgasm();
    };
    s.hpDrainEffect = async () => {};
    for (const name of ['showHpDamageBarChip','queueComboEvent','recordEnemyDefeatCauseIfNeeded','addHpDrainBattleLog']) s[name] = () => {};
    s.defeatedEnemyPresented = new Set();
    s.defeatEnemy = async enemy => {
      assert.equal(enemy, a); assert.equal(enemy.hp, 0);
      order.push('defeat A'); s.defeatedEnemyPresented.add(enemy);
    };
    await s.runPlayerActionStartHooks();
    assert.deepEqual(order, lastEnemy ? [statuses[0], 'defeat A'] : [statuses[0], 'defeat A', statuses[1]]);
    assert.equal(await s.presentDefeatedEnemies(), lastEnemy);
    assert.equal(b.ep, 0, 'infestation does not activate the card-only provocateur relic');
  }
});

test('marathon consumes extra Aftershocks per energy including the final partial batch', async () => {
  const s = fresh(['marathonRunner']); s.player.statuses.set('Aftershocks', 7); s.player.energy = 3;
  const voiceEvents = [];
  s.voiceTurn = {paid:0};
  s.voice = {
    holdBase() { voiceEvents.push('hold'); return () => voiceEvents.push('resume'); },
    play(event) { voiceEvents.push([event,s.player.statuses.get('Aftershocks') ?? 0]); },
  };
  const pulses = []; s.pulseRelicIcons = ids => pulses.push(...ids);
  const batches = [];
  s.consumeStatusWithNotice = async (owner, status, count) => { batches.push(count); owner.consumeStatus(status, count); };
  const definition = STATUS_DESCRIPTIONS.Aftershocks, trigger = definition.triggers.find(t => t.consumeRule === 'allWhileEnergy');
  await s.executeStatusTriggerEffects({ status: 'Aftershocks', owner: s.player, definition, trigger });
  assert.deepEqual(batches, [1, 3, 3]); assert.equal(s.player.energy, 1); assert.equal(s.player.hasStatus('Aftershocks'), false);
  assert.deepEqual(voiceEvents,['hold',['breath',3],['breath',0],'resume']);
  assert.equal(m.statusStacksPerEnergy(trigger, m.relicStatusConsumptionBonus(s.player, 'Aftershocks')), 3);
  assert.deepEqual(pulses, ['marathonRunner', 'marathonRunner'], 'free consumption does not activate the bonus');
});


test('Ctrl omits only voice delays, click settles rise, regular flash or extension once', async () => {
  for (const mode of ['normal', 'ctrl', 'clickRise', 'clickFlash', 'clickExtra']) {
    const env = { ...deps, isControlKeyHeld: () => mode === 'ctrl', EP_HEART_EFFECT: { travelDuration: 620 } };
    const Peak = new Function(...Object.keys(env), code + ';return Harness;')(...Object.values(env));
    const s = new Peak(), hit = Symbol(), counts = [];
    let tween, stopped = 0, flushed = 0;
    s.voice = { peakTiming: () => ({start:2100,end:4000}) };
    s.playerEffectiveMaxEp = () => 10;
    s.playerBars = { epFill: {displayWidth:20}, ribbon: {peakRise(){}, skipEpHistory(){flushed++;}, startOverflow: () => () => stopped++} };
    s.tweens = {killTweensOf(){}, add: config => tween = config};
    s.beginSkip = () => ({skipped:false, close(){}, skipOnControl(){}, track(t){
      if(mode==='clickRise'){this.skipped=true;t.onComplete();}
    }});
    const fill = s.animateEpFillTo(s.playerBars,10,10,'player',320,false,undefined,hit);
    tween.onComplete();
    assert.equal(tween.duration,mode==='ctrl'?160:1480);
    if(mode!=='clickRise') tween.onComplete();
    await fill;
    assert.equal(s.playerBars.epFill.displayWidth,100);
    assert.equal(s.playerOrgasmBarOverride,false);
    s.voice.peakTiming = () => ({start:0,end:4000});
    s.playerPortraitFlash = {orgasm(){}};
    s.animatePlayerEpReserveTo = () => {};
    s.flashEpFill = (_,count,step,skip) => {
      counts.push(count);
      if (mode==='clickFlash' || (mode==='clickExtra' && count===1)) skip.skipped=true;
    };
    await s.flashPlayerPeak(1,0,hit);
    assert.equal(counts[0],5);
    assert.equal(counts.length,mode==='normal'||mode==='clickRise'?1+m.PEAK_TIMING.extraCycles:mode==='clickExtra'?2:1);
    assert.equal(stopped,1);
    assert.equal(flushed,mode.startsWith('click')?1:0);
  }
});

test('skipping Aftershocks finishes every affordable batch with relic bonuses and resumes the base once', async () => {
  const s = fresh(['marathonRunner']);
  s.player.statuses.set('Aftershocks', 9); s.player.energy = 2;
  const events = [];
  s.voiceTurn = { paid: 0 };
  s.voice = { holdBase() { return () => events.push('resume'); }, play() { events.push('breath'); } };
  s.beginSkip = () => ({ skipped: false, wait() { assert.ok(this.skipped); }, close() { events.push('close'); } });
  s.runStatusTriggerVisuals = async (_, skip) => { events.push('click'); skip.skipped = true; };
  s.consumeStatusWithNotice = async (owner, status, count) => owner.consumeStatus(status, count);
  const definition = STATUS_DESCRIPTIONS.Aftershocks, trigger = definition.triggers.find(t => t.consumeRule === 'allWhileEnergy');
  await s.executeStatusTriggerEffects({ status: 'Aftershocks', owner: s.player, definition, trigger });
  assert.deepEqual(events, ['click', 'close', 'resume']);
  assert.equal(s.player.energy, 0);
  assert.equal(s.voiceTurn.paid, 2);
  assert.equal(s.player.statuses.get('Aftershocks'), 2);
});

test('actual regular and continuous orgasm coordinators run leg-day at the HP hit and preserve skipped yoga intervals', async () => {
  const s = fresh(['neverSkipPussyDay', 'extremeYoga', 'contractSigil']); s.enemy.addStatus('InsertV');
  const pulses = []; s.pulseRelicIcons = ids => pulses.push(...ids);
  s.player.hp = 20; s.player.energy = 0; s.player.orgasmCount = 7;
  for (const name of ['animatePlayerEpReserveTo', 'flashEpFill', 'showBlockResultEffect']) s[name] = async () => {};
  for (const name of ['addPlayerOrgasmLog', 'addPlayerOrgasmRepeatQuote', 'setEpFillImmediate', 'showHpDamageBarChip', 'flashPlayer', 'addHpDamageBattleLog']) s[name] = () => {};
  s.playerPortraitFlash = { orgasm: async () => {} };
  s.playerBars = { ribbon: { startOverflow: () => () => {} } };
  s.registerPlayerOrgasmInCycle = async () => { s.playerOrgasmsThisCycle++; };
  s.nextPlayerEpRecoveryValue = () => 0; s.playerOrgasmRecoveryValueAfterReserveEffects = value => value;
  const damage = makeEffect('hpDamage', 'player', 1, { attackAttribute: 'love' });
  s.statusTriggersForTiming = () => [{ owner: s.player, status: 'Focused', trigger: { effects: [damage] } }];
  s.player.statuses.set('Focused', 1); s.statusEffectAmount = effect => effect.amount;
  s.runStatusTriggersForTiming = async (timing, _context, options = {}) => {
    if (timing === EFFECT_TIMINGS.PlayerOrgasm && !options.skipEffectKinds?.has('hpDamage')) await s.applyEffectHpDamage(damage, s.player, 1, context(s), result());
    return [];
  };
  // Source EP hit owns the depth scope in production.
  s.epDamageDepth = 1;
  await Harness.prototype.resolveRegularPlayerOrgasm.call(s, 2, 1, true);
  // HP numeric labels are posted after the concurrent relic hit starts; both start in this phase.
  assert.deepEqual(s.hits.map(hit => hit.x).sort(), [0, 1]);
  assert.equal(s.enemy.ep, 1); assert.equal(s.player.orgasmCount, 8);
  s.hits.length = 0;
  const burst = new m.OrgasmPresentation();
  for (let i = 0; i < 3; i++) {
    burst.ordinal++;
    await s.resolveContinuousPlayerOrgasm(24, burst, s.testRelicHits);
  }
  assert.equal(s.hits.length, 0, 'continuous intermediate steps do not run hit effects');
  await s.withOrgasmRelicDamage(async () => burst.flush(), s.testRelicHits);
  assert.deepEqual(s.hits.map(hit => hit.x).sort(), [0, 1]);
  assert.equal(s.hits.find(hit => hit.x === 1).amount, 3); assert.equal(s.enemy.ep, 4);
  assert.equal(s.player.hp, 21, 'four HP lost, five healed at the tenth orgasm');
  assert.equal(pulses.filter(id => id === 'contractSigil').length, 4, 'each actual counter increment updates the multiplier and its activation');
  assert.equal(pulses.filter(id => id === 'neverSkipPussyDay').length, 2, 'skipped hits share the final damage presentation');
  assert.equal(s.player.energy, 1); assert.equal(s.player.orgasmCount, 11);
});

test('one EP hit releases its sustained voice after the last orgasm resolves', async () => {
  const s = fresh();
  const timeline = [];
  let firstHit;
  s.voiceCause = () => ({});
  s.voice = {play(event, _facts, hit) {
    assert.equal(event, 'peak');
    if (firstHit) { assert.equal(hit, firstHit); return; }
    firstHit = hit;
    timeline.push('start');
    return () => timeline.push('release');
  }};
  s.resolveRegularPlayerOrgasm = async () => {
    s.player.recoverFromOrgasm(0);
    timeline.push('resolved');
  };
  await s.applyPlayerEpDamage(0, ['M'], undefined, s.player.maxEp * 2);
  assert.deepEqual(timeline, ['start','resolved','resolved','release']);
});

test('shared damage cannot create a feedback loop through an orgasm-triggered relic', async () => {
  const s = fresh(['neverSkipPussyDay']); s.player.maxEp = 1; s.player.ep = 0;
  s.enemy.addStatus('InsertV'); share(s, s.enemy);
  s.resolveRegularPlayerOrgasm = async () => {
    s.queuePlayerOrgasmRelicDamage(s.testRelicHits); await s.withOrgasmRelicDamage(async () => {}, s.testRelicHits);
    s.player.recoverFromOrgasm(0);
  };
  await hit(s, s.player, 1);
  assert.equal(s.player.orgasmCount, 2);
  assert.equal(s.enemy.ep, 3);
  assert.equal(s.pendingSharedEpDamage.length, 0);
  assert.equal(s.sharedEpDamageDepth, 0); assert.equal(s.epDamageDepth, 0);
});


test('Orgasm-triggered enemy defeat is returned to the original card damage result', async () => {
  const s = fresh(['neverSkipPussyDay']); s.player.maxEp = 1; s.enemy.maxEp = 1;
  s.enemy.addStatus('InsertV');
  s.resolveRegularPlayerOrgasm = async () => {
    s.queuePlayerOrgasmRelicDamage(s.testRelicHits); await s.withOrgasmRelicDamage(async () => {}, s.testRelicHits);
    s.player.recoverFromOrgasm(0);
  };
  s.resolveEnemyOrgasm = async enemy => { enemy.hp = 0; };
  const outcome = result();
  await s.applyEffectEpDamage(makeEffect('epDamage', 'player', 1), s.player, 1, context(s), outcome);
  assert.equal(s.enemy.isDefeated, true);
  assert.equal(outcome.damagedEnemies.has(s.enemy), true);
  assert.equal(s.epDamageResult, undefined);
});
function enableConnectionStatusEffects(s) {
  s.runStatusTriggersForTiming = async () => [];
  s.addStatusApplicationLog = async () => {};
  s.playStatusAppliedMotion = s.syncPlayerFaintedPose = () => {};
  s.resolveRegularPlayerOrgasm = async () => {
    s.queuePlayerOrgasmRelicDamage(s.testRelicHits);
    await s.withOrgasmRelicDamage(async () => {}, s.testRelicHits);
    s.player.recoverFromOrgasm(0);
  };
}

test('all six connection states precede damage, without moving other statuses or removals', async () => {
  for (const status of ['InsertV', 'InsertA', 'InsertM', 'IntrudedV', 'IntrudedA', 'IntrudedM']) {
    const s = fresh(); enableConnectionStatusEffects(s);
    const seen = [];
    s.applyEffectEpDamage = async () => { seen.push(s.enemy.hasStatus(status)); };
    const connection = makeEffect('status', 'self', 1, { status });
    const other = makeEffect('status', 'player', 1, { status: 'Horny' });
    const remove = makeEffect('removeStatus', 'self', 0, { status });
    const effects = [makeEffect('epDamage', 'player', 1), connection, other, remove];
    const actual = [];
    const execute = s.executeEffect.bind(s);
    s.executeEffect = async (e, c, r) => { actual.push(e); if (e !== other && e !== remove) await execute(e, c, r); };
    await s.executeEffects(effects, context(s, { source: 'enemyIntent', actor: s.enemy }));
    assert.deepEqual(seen, [true], status);
    assert.deepEqual(actual, [connection, effects[0], other, remove]);
    assert.deepEqual(effects, [effects[0], connection, other, remove], 'source data is not mutated');
  }
});

test('Grunt V entry orgasm triggers leg-day on that same action; A entry does not', async () => {
  for (const status of ['InsertV', 'InsertA']) {
    const s = fresh(['neverSkipPussyDay']); enableConnectionStatusEffects(s);
    s.player.maxEp = 4;
    const intent = ENEMY_DEFINITIONS.grunt.intents_E.find(i => i.effects.some(e => e.status === status));
    await s.executeEffects(s.enemyIntentEffectsInExecutionOrder(intent.effects), context(s, { source: 'enemyIntent', actor: s.enemy, intent }));
    assert.equal(s.player.orgasmCount, 1);
    assert.equal(s.enemy.hasStatus(status), true);
    assert.equal(s.enemy.ep, status === 'InsertV' ? 7 : 6);
  }
});

test('reaction intrusion is present at damage time; occupied parts still reject insertion', async () => {
  const s = fresh(); enableConnectionStatusEffects(s);
  const rule = ENEMY_DEFINITIONS.slime.reactionRules.find(r => r.effects.some(e => e.status === 'IntrudedV'));
  let connectedAtHit = false;
  s.applyEffectEpDamage = async () => { connectedAtHit = s.enemy.hasStatus('IntrudedV'); };
  await s.executeEffects(rule.effects, context(s, { source: 'enemyIntent', actor: s.enemy }));
  assert.equal(connectedAtHit, true);
  s.enemy.statuses.clear(); s.enemies[1].addStatus('InsertV');
  const intent = ENEMY_DEFINITIONS.grunt.intents_E.find(i => i.effects.some(e => e.status === 'InsertV'));
  await s.executeEffects(s.enemyIntentEffectsInExecutionOrder(intent.effects), context(s, { source: 'enemyIntent', actor: s.enemy, intent }));
  assert.equal(s.enemy.hasStatus('InsertV'), false);
});

test('connection spread occurs before damage and counters can stop a defeated enemy action', async () => {
  const s = fresh(['neverSkipPussyDay']); enableConnectionStatusEffects(s);
  s.player.addStatus('Aphrodisiac');
  const intent = ENEMY_DEFINITIONS.grunt.intents_E.find(i => i.effects.some(e => e.status === 'InsertV'));
  let spreadAtHit = false;
  s.applyEffectEpDamage = async (_e, target) => { if (target === s.player) spreadAtHit = s.enemy.hasStatus('Aphrodisiac'); };
  await s.executeEffects(s.enemyIntentEffectsInExecutionOrder(intent.effects), context(s, { source: 'enemyIntent', actor: s.enemy, intent }));
  assert.equal(spreadAtHit, true);

  const counter = fresh(['neverSkipPussyDay']); enableConnectionStatusEffects(counter);
  counter.player.maxEp = 4; counter.enemy.maxEp = 1;
  counter.resolveEnemyOrgasm = async enemy => { enemy.hp = 0; };
  const outcome = await counter.executeEffects(counter.enemyIntentEffectsInExecutionOrder(intent.effects), context(counter, { source: 'enemyIntent', actor: counter.enemy, intent }));
  assert.equal(counter.enemy.isDefeated, true);
  assert.equal(outcome.damagedEnemies.has(counter.enemy), true);
  assert.equal(counter.hits.filter(h => h.x === 1).length, 1, 'dead actor does not perform its remaining self-damage');
});

test('HP voice totals count only HP lost, skip chain-orgasm hits, and reset on turn start', async () => {
  const s = fresh();
  const totals = [];
  s.voice = {endAction() {}, play() { totals.push(s.voiceTurn.hpDamage); }};
  s.voiceCause = () => ({});
  s.modifiedPlayerHpDamage = amount => amount;
  for (const name of ['enemyHpAttackMotion', 'showBlockResultEffect', 'showHpDamageBarChip', 'flashPlayer', 'addHpDamageBattleLog']) s[name] = () => {};
  const hit = (amount, ctx) => s.applyEffectHpDamage(makeEffect('hpDamage', 'player', amount), s.player, amount, context(s,ctx), result());
  const enemyAttack = {source:'enemyIntent', actor:s.enemy};
  await s.startTurnCounters();
  s.player.block = 4;
  await hit(2, enemyAttack);
  await hit(7, enemyAttack);
  const onOrgasm = {source:'status', statusTrigger:{timing:EFFECT_TIMINGS.PlayerOrgasm}};
  for (const status of m.TURN_START_VOICE_STATUSES) await hit(2, {...onOrgasm, status});
  await hit(5, enemyAttack);
  assert.deepEqual(totals, [5,10]);
  await s.startTurnCounters();
  await hit(1, {...onOrgasm, status:'OtherStatus'});
  assert.deepEqual(totals, [5,10,1]);
});

 test('orgasm status damage and continuous aggregate use BlackLove and pass actual damage to presentation',async()=>{
   const s=fresh();const effects=[];
   for(const name of ['showBlockResultEffect','showHpDamageBarChip','flashPlayer','addHpDamageBattleLog'])s[name]=()=>{};
   s.playDamageEffect=(attribute,x,y,amount)=>effects.push({attribute,amount});
   for(const id of ['MultipleOrgasms','OrgasmsHell','MultipleOrgasmsTorture']){
     const effect=STATUS_DESCRIPTIONS[id].triggers.flatMap(t=>t.effects).find(e=>e.kind==='hpDamage');
     assert.equal(effect.attackAttribute,'blackLove');
     await s.applyEffectHpDamage(effect,s.player,effect.amount,context(s),result());
     assert.deepEqual(effects.at(-1),{attribute:'blackLove',amount:effect.amount});
   }
   const burst = new m.OrgasmPresentation();
   s.orgasmPresentation = burst;
   const before = s.player.hp;
   for (let i = 1; i <= 12; i++) {
     burst.ordinal = i;
     const id = i <= 3 ? 'MultipleOrgasms' : 'OrgasmsHell';
     const hit = STATUS_DESCRIPTIONS[id].triggers.flatMap(t => t.effects).find(e => e.kind === 'hpDamage');
     await s.executeEffects([hit], context(s, { source: 'status', status: id }));
   }
   assert.equal(s.player.hp, before - 17); // first three at 1, then seven at 2
   assert.equal(effects.length, 3, 'burst impacts have not been drawn yet');
   burst.flush();
   assert.deepEqual(effects.at(-1), { attribute: 'blackLove', amount: 17 });
 });


test('retaliation responds per actual enemy hit, stacks without a cap, copies parts and cannot trigger itself', async () => {
  const s = fresh(); enableConnectionStatusEffects(s);
  const card = CARD_DEFINITIONS.reprisal;
  for (let i = 0; i < 2; i++) await s.executeEffects(card.effects, context(s, { source: 'card', card }));
  await s.startTurnCounters();
  assert.equal(s.player.statuses.get('PleasureReflection'), 2);
  s.mergeEffectExecutionResult = (a, b) => { for (const [e, n] of b.damagedEnemies) a.damagedEnemies.set(e, n); };
  const effect = makeEffect('epDamage', 'player', 1, { epDamageParts: ['M'] });
  for (const actor of s.enemies) {
    const attack = context(s, { source: 'enemyIntent', actor });
    await s.applyEffectEpDamage(effect, s.player, 1, attack, result());
    await s.applyEffectEpDamage(effect, s.player, 0, attack, result());
  }
  assert.deepEqual(s.enemies.map(enemy => enemy.ep), [10, 10]);
  assert.equal(s.player.ep, 10);
  await s.applyEffectEpDamage(effect, s.player, 1, context(s, { source: 'card' }), result());
  assert.deepEqual(s.enemies.map(enemy => enemy.ep), [10, 10]);
});
test('card EP totals include shared and retaliation damage but exclude relic-origin damage and its shared copies',async()=>{
  for(const source of ['card','relic']){
    const s=fresh();s.cardEpTotals={player:0,enemy:0};share(s, s.enemy);
    await s.applyEffectEpDamage(makeEffect('epDamage','player',3),s.player,3,context(s,{source}),result());
    assert.deepEqual(s.cardEpTotals,source==='card'?{player:3,enemy:3}:{player:0,enemy:0});
  }
});

test('fatal and subsequent peaks reset to the previewed floor, including after the burst HP cap', async () => {
  for (const [id, reduction] of [['MultipleOrgasms', 1], ['OrgasmsHell', 1], ['MultipleOrgasmsTorture', 2]]) {
    const s = fresh();
    s.player.maxEp = 10;
    s.player.hp = 1;
    s.player.addStatus(id);
    s.playerEpReserveValue = 7;
    s.epDamageDepth = 1;
    delete s.nextPlayerEpRecoveryValue;
    delete s.playerOrgasmRecoveryValueAfterReserveEffects;
    delete s.resolveRegularPlayerOrgasm;
    const definition = STATUS_DESCRIPTIONS[id];
    const trigger = definition.triggers.find(t => t.timing === EFFECT_TIMINGS.PlayerOrgasm);
    const entry = { status: id, definition, trigger, owner: s.player };
    s.statusTriggersForTiming = () => [entry];
    s.runStatusTriggersForTiming = async timing => {
      if (timing === EFFECT_TIMINGS.PlayerOrgasm) await s.executeStatusTriggerEffects(entry);
      return [];
    };
    for (const name of ['registerPlayerOrgasmInCycle', 'setPlayerEpReserveWidth', 'setEpFillImmediate',
      'showBlockResultEffect', 'showHpDamageBarChip', 'flashPlayer', 'addHpDamageBattleLog']) s[name] = () => {};
    let preview;
    s.flashPlayerPeak = async (_, value) => { preview = value; };
    s.animatePlayerEpReserveTo = async value => { preview = value; };
    const burst = new m.OrgasmPresentation();
    for (const ordinal of [0, 1, 11]) {
      s.player.ep = 10;
      const before = s.playerEpReserveValue;
      if (!ordinal) await s.resolveRegularPlayerOrgasm(1, 1, false);
      else {
        burst.ordinal = ordinal;
        await s.resolveContinuousPlayerOrgasm(24, burst, []);
      }
      assert.equal(s.player.hp, 0);
      assert.equal(preview, before + 1 - reduction);
      assert.equal(s.player.ep, preview, id + ' step ' + ordinal);
      assert.equal(s.playerEpReserveValue, preview);
    }
  }
});

test('defeat skips unrelated effects and preserves turn conditions on EP floor reductions', async () => {
  const s = fresh();
  s.isPlayerTurn = false;
  s.setPlayerEpReserveWidth = () => {};
  s.orgasmPresentation = new m.OrgasmPresentation();
  const effects = [makeEffect('hpDamage','player',1), makeEffect('hpHeal','player',4),
    makeEffect('epReserveHeal','player',3,{onlyDuringPlayerTurn:true}), makeEffect('epReserveHeal','player',1)];
  for (const timing of [EFFECT_TIMINGS.PlayerOrgasm, EFFECT_TIMINGS.TurnStart]) {
    s.player.hp = 1;
    s.playerEpReserveValue = 7;
    await s.executeEffects(effects, context(s,{source:'status',statusTrigger:{timing,effects}}));
    assert.equal(s.player.hp,0);
    assert.equal(s.playerEpReserveValue,timing === EFFECT_TIMINGS.PlayerOrgasm ? 6 : 7);
  }
});

test('continuous orgasms retry active status and relic rolls on every step and resolve recovery before the next', async () => {
  const s = fresh(['alluringBody']);
  s.enemies = [s.enemy];
  s.epDamageDepth = 1;
  s.player.addStatus('Escaping');
  s.player.addStatus('Focused');
  s.playerBars.ribbon = {};
  for (const name of ['syncPlayerFaintedPose', 'addStatusRemovalFlavorEvent', 'playStatusRemovedMotion']) s[name] = () => {};
  s.statusRemovalLogKind = () => 'normal';
  s.applyStatusToCombatantWithTriggers = async (target, status, stacks) => {
    target.addStatus(status, stacks);
    return { changed: true, label: status };
  };
  s.runStatusTriggersForTiming = async timing => {
    for (const status of ['Escaping', 'Focused']) {
      const definition = STATUS_DESCRIPTIONS[status];
      for (const trigger of definition.triggers.filter(t => t.timing === timing)) {
        await s.executeStatusTriggerEffects({ status, definition, trigger, owner: s.player });
      }
    }
  };
  const rolls = [.99, .99, .99, .1, .1, .1, .1];
  s.battleRandom = () => { assert.ok(rolls.length, 'only active effects should roll'); return rolls.shift(); };
  const burst = new m.OrgasmPresentation();
  const snapshots = [];
  for (let step = 1; step <= 3; step++) {
    burst.ordinal = step;
    await s.resolvePlayerOrgasmEffects(0, [], async () => {}, burst);
    snapshots.push([s.player.hasStatus('Escaping'), s.player.hasStatus('Focused'), s.enemy.statuses.get('Charm') ?? 0, s.player.ep]);
  }
  assert.deepEqual(snapshots, [[true, true, 0, 0], [false, false, 1, 1], [false, false, 2, 0]]);
  assert.deepEqual(rolls, []);
  assert.deepEqual(s.hits, []);
  burst.flush();
  assert.deepEqual(s.hits, [{ amount: 1, x: 0 }]);
});

test('new ordinary orgasm relic damage affects combat every step and presents one total per target and damage type', async () => {
  const s = fresh();
  s.epDamageDepth = 1;
  for (const name of ['flashEnemy', 'addHpDamageBattleLog', 'showHpDamageBarChip', 'recordEnemyDefeatCauseIfNeeded']) s[name] = () => {};
  s.runStatusTriggersForTiming = async () => [];
  share(s, s.enemy);
  s.playerBars.ribbon = {};
  const logs = [];
  s.addHpDamageBattleLog = (owner, amount) => logs.push(['hp', owner, amount]);
  s.addEpDamageBattleLog = (owner, amount) => logs.push(['ep', owner, amount]);
  const relic = { ...RELIC_DEFINITIONS.alluringBody, id: 'testDamageRelic' };
  const timing = EFFECT_TIMINGS.PlayerOrgasm;
  const trigger = { timing, effects: [makeEffect('hpDamage', 'allEnemies', 3), makeEffect('epDamage', 'allEnemies', 2)] };
  s.relicTriggersForTiming = event => event === timing ? [{ relic, trigger }] : [];
  const burst = new m.OrgasmPresentation();
  for (let step = 1; step <= 12; step++) {
    burst.ordinal = step;
    await s.resolvePlayerOrgasmEffects(0, [], async () => {}, burst);
    for (const enemy of s.enemies) assert.deepEqual([enemy.hp, enemy.ep], [100 - 3 * step, 2 * step]);
    assert.equal(s.player.ep, 2, 'shared damage is delivered before the next step');
  }
  assert.deepEqual(s.hits, []);
  burst.flush();
  assert.deepEqual(s.hits, [...[1, 2].flatMap(x => [{ amount: 36, x }, { amount: 24, x }]), { amount: 24, x: 0 }]);
  assert.deepEqual(logs, [...s.enemies.flatMap(e => [['hp', e, 36], ['ep', e, 24]]), ['ep', s.player, 24]]);
});

test('visual shortening never advances the burst, changes its HP cap or restarts its speed', async () => {
  async function simulate(clicks, hp=100, clickDuringFlash=0) {
    const s=fresh(), counts=[], fills=[], phases=[], ordinals=[];
    s.player.maxEp=10;s.player.hp=hp;
    s.resolveRegularPlayerOrgasm=Harness.prototype.resolveRegularPlayerOrgasm.bind(s);
    s.playerBars.ribbon={startOverflow(){},skipEpHistory(){}};
    s.playerPortraitFlash={orgasm(){}};
    for(const key of ['addPlayerOrgasmLog','addPlayerOrgasmRepeatQuote','setEpFillImmediate',
        'animatePlayerEpReserveTo','showBlockResultEffect','showHpDamageBarChip','addHpDamageBattleLog','flashPlayer']) s[key]=()=>{};
    s.startContinuousPlayerOrgasmBarFlash=()=>()=>{};
    s.continuousOrgasmStepDuration=speed=>100/speed;
    s.applyStatusToCombatantWithTriggers=async (target,id)=>{
      for(const key of m.TURN_START_VOICE_STATUSES) target.statuses.delete(key);
      target.addStatus(id);
    };
    s.runStatusTriggersForTiming=async timing=>{
      if(timing!==EFFECT_TIMINGS.PlayerOrgasm)return;
      const id=m.TURN_START_VOICE_STATUSES.find(key=>s.player.hasStatus(key));
      ordinals.push(s.orgasmPresentation?.ordinal??0);
      if(!id)return;
      const trigger=m.statusTriggersForTiming(id,timing)[0];
      await s.executeEffects(trigger.effects.filter(e=>e.kind==='hpDamage'),s.battleEventContext({
        source:'status',status:id,statusTrigger:trigger,actor:s.player
      }));
    };
    let input;
    s.beginSkip=(_,listen=true)=>{
      const phase={close(){},skipOnControl(){},skip(){this.skipped=true;}};
      if(listen)input=phase;
      return phase;
    };
    s.voiceCause=()=>({});
    s.voice={play(event,extra,hit,phase){if(event==='peak')phases.push([phase,hit]);},peakTiming(){},refreshBase(){}};
    s.flashEpFill=async (_,n)=>{
      counts.push([s.playerOrgasmsThisCycle,n]);
      if (s.playerOrgasmsThisCycle===clickDuringFlash) input.onClick();
    };
    s.animateEpFillTo=async (_,ep,max,owner,duration,preserve,hearts)=>{
      if(!hearts)return;
      fills.push(duration);
      if(clicks.includes(fills.length))input.onClick();
    };
    await s.applyPlayerEpDamage(240,['V'],context(s),240);
    assert.equal(s.peakPlayback,undefined);
    return {counts,fills,phases,logic:[ordinals,s.player.hp,s.player.orgasmCount,s.playerOrgasmNextFlashCount,s.hits.map(x=>x.amount)]};
  }
  const normal=await simulate([]), short=await simulate([1,2]), jump=await simulate([10]);
  assert.deepEqual(short.logic,normal.logic);
  assert.deepEqual(jump.logic,normal.logic);
  assert.equal(normal.logic[0].indexOf(1),9);
  assert.equal(normal.logic[2],24);
  assert.equal(normal.logic[1],75);
  assert.ok(short.counts.slice(1).every(([,n])=>n===1));
  assert.equal(jump.phases.length,10);
  assert.equal(jump.counts.at(-1)[0],9);
  // The tenth peak promotes to Hell before its two damage. The next step keeps the multiplier.
  const fatal=await simulate([1,2],7);
  assert.equal(fatal.logic[1],0);
  assert.deepEqual(fatal.counts.at(-2),[10,5]);
  assert.equal(fatal.phases[9][0],'first');
  assert.notEqual(fatal.phases[9][1],fatal.phases[8][1]);
  assert.equal(fatal.phases[10][1],fatal.phases[9][1]);
  assert.equal(fatal.fills[9],320);
  assert.equal(fatal.fills[10],normal.fills[10]);
  // Even the fatal full-speed exception yields to one click once the batch starts.
  for (const skipped of [await simulate([10],7), await simulate([1,2],7,10)]) {
    assert.equal(skipped.phases[9][0],'first');
    assert.equal(skipped.phases.length,10);
    assert.ok(skipped.counts.every(([ordinal])=>ordinal<=10));
    assert.deepEqual(skipped.logic,fatal.logic);
  }
  const early=await simulate([1,2],1);
  assert.deepEqual(early.counts.slice(4,6),[[5,5],[6,1]]);
  const reduced=await simulate([1,2,5],1);
  assert.deepEqual(reduced.counts[4],[5,1]);
  assert.equal((await simulate([],26)).phases.filter(([phase])=>phase==='first').length,1);
});

test('one EP hit crossing the continuous threshold flushes once and also dispatches new recovery relics', async () => {
  const s = fresh();
  s.player.maxEp = 10;
  s.playerOrgasmNextFlashCount = 1;
  s.resolveRegularPlayerOrgasm = Harness.prototype.resolveRegularPlayerOrgasm.bind(s);
  s.runStatusTriggersForTiming = async () => [];
  s.playerBars.ribbon = { startOverflow() {} };
  s.playerPortraitFlash = { orgasm: async () => {} };
  for (const name of ['addPlayerOrgasmLog', 'addPlayerOrgasmRepeatQuote', 'flashEpFill', 'setEpFillImmediate',
    'registerPlayerOrgasmInCycle', 'animatePlayerEpReserveTo', 'showBlockResultEffect', 'showHpDamageBarChip',
    'addHpDamageBattleLog', 'flashPlayer']) s[name] = () => {};
  s.nextPlayerEpRecoveryValue = () => 0;
  s.playerOrgasmRecoveryValueAfterReserveEffects = value => value;
  s.continuousOrgasmStepDuration = () => 24;
  s.startContinuousPlayerOrgasmBarFlash = () => () => {};
  const relic = { ...RELIC_DEFINITIONS.alluringBody, id: 'testRecoveryRelic' };
  const timing = EFFECT_TIMINGS.PlayerOrgasmRecovered;
  const trigger = { timing, effects: [makeEffect('hpDamage', 'player', 1)] };
  s.relicTriggersForTiming = event => event === timing ? [{ relic, trigger }] : [];
  const phases = [], flashes = [], fills = [];
  s.voiceCause = () => ({});
  s.voiceTurn = { hpDamage:0 };
  s.voice = { play(event, facts, hit, phase) { if (event === 'peak') phases.push(phase); }, peakTiming() {} };
  s.flashEpFill = async (_, count) => flashes.push(count);
  s.animateEpFillTo = async (_, ep, max, owner, duration, preserve, hearts, hit) => {
    if (hearts) fills.push([duration, !!hit]);
  };
  await s.applyPlayerEpDamage(170, ['V'], context(s), 170);
  assert.deepEqual(phases, ['first', ...Array(15).fill('repeat'), 'last']);
  assert.deepEqual(flashes, [1,1,1,1,1,5]);
  assert.deepEqual(fills, [...Array(5).fill([320,false]), ...Array(11).fill([24,false]), [320,true]]);
  assert.equal(s.playerOrgasmNextFlashCount, 1);
  assert.equal(s.player.orgasmCount, 17);
  assert.deepEqual(s.hits.map(hit => hit.amount), [1, 1, 1, 1, 1, 10]);
  assert.equal(s.player.hp, 85);
  assert.equal(s.orgasmPresentation, undefined);
  assert.equal(s.afterEpReset, undefined);
});

test('pre-reset self Pleasure gain uses the multiplier at the hit and reaches the new meter before recovery triggers', async () => {
  const s = fresh();
  s.epDamageDepth = 1;
  s.playerBars.ribbon = {};
  const burst = new m.OrgasmPresentation();
  let multiplier = 2;
  s.modifiedPlayerEpDamage = amount => amount * multiplier;
  s.runStatusTriggersForTiming = async timing => {
    if (timing === EFFECT_TIMINGS.PlayerOrgasm) {
      await s.executeEffects([makeEffect('epDamage', 'player', 3)], context(s, { source: 'status' }));
      assert.equal(s.player.ep, s.player.maxEp);
      multiplier = 1;
    } else if (timing === EFFECT_TIMINGS.PlayerOrgasmRecovered) {
      assert.equal(s.player.ep, 16);
    }
    return [];
  };
  s.player.ep = s.player.maxEp;
  burst.ordinal = 1;
  await s.resolvePlayerOrgasmEffects(10, [], async () => assert.equal(s.player.ep, 10), burst);
  assert.equal(s.player.orgasmCount, 1);
  assert.deepEqual(s.hits, []);
  burst.flush();
  assert.deepEqual(s.hits, [{ x: 0, amount: 6 }]);
});
test('Pleasure gain floors each hit only after all multipliers, including percentage-based hits', () => {
  const s = fresh();
  const hit = makeEffect('epDamage', 'player', 0.00175, { percentOf: 'playerMaxEp', times: 2 });
  const raw = s.effectAmount(hit, s.player);
  assert.equal(raw, 1.75);
  assert.equal(s.finalEpDamage(15, 1.5 * 1.2), 27);
  assert.equal(s.finalEpDamage(1, 1.9999999), 1);
  for (const [multiplier, expected] of [[0.5, 0], [1.001, 1], [1.5, 1], [2, 2]]) {
    s.playerEpDamageMultiplier = () => multiplier;
    s.statusRuntime.growthMultiplier = () => multiplier;
    assert.equal(s.modifiedPlayerEpDamage(1), expected);
    assert.equal(s.modifiedEnemyEpDamage(1, s.enemy, false), expected);
  }
  const intent = { label: s.enemy.definition.name, effects: [hit, { ...hit, target: 'self' }] };
  assert.deepEqual(s.intentPlayerEpDamagePreview(intent, s.enemy), { raw: 3.5, modified: 6 });
  assert.equal(s.intentEffectTotal(intent, s.enemy, 'epDamage', 'self'), 6);
  assert.equal(s.modifiedEnemyEpDamage(raw, s.enemy, false), 3);
  assert.equal(s.effectAmount({ ...hit, kind: 'hpDamage' }, s.player), 2);
});

test('infestation pulses sound once per active status, not per stack or subeffect', async () => {
  const s = fresh();
  const ids = ['InfestedA_Slime','InfestedV_Slime','InfestedA_AphrodisiacSlime','InfestedV_AphrodisiacSlime'];
  const pulses = [];
  s.pulseStatusIcon = async (_, id) => pulses.push(id);
  s.executeEffects = async () => ({messages:[]});
  sounds.length = 0;
  for (const status of ids) {
    const definition = STATUS_DESCRIPTIONS[status];
    const entry = { status, owner:s.player, definition, trigger:definition.triggers[0] };
    await s.executeStatusTriggerEffects(entry);
    s.player.statuses.set(status, 3);
    await s.executeStatusTriggerEffects(entry);
  }
  assert.deepEqual(pulses, ids);
  assert.deepEqual(sounds, ids.map(()=>'slimeWet'));
});

test('one-flash and continuous peaks still show the sigil silently', async () => {
  const s = fresh(['contractSigil']);
  s.playerOrgasmsThisCycle = 0;
  s.applyStatusToCombatantWithTriggers = async () => {};
  let pulses = 0;
  s.portraitSigil = {play: () => ++pulses};
  sounds.length = 0;
  for (const count of [5,4,3,2,1,1,0,0]) await s.registerPlayerOrgasmInCycle(count);
  assert.equal(pulses, 8);
  assert.deepEqual(sounds, Array(4).fill('orgasmSigil'));
});

test('independent run thresholds promote once without demoting the other route',()=>{
 for(const [event,ranks] of [['release',[5,15,30]],['cardHold',[1,4,10]]]){
  const s=fresh(),promoted=[];
  m.recordEdging(s.edgingProgress,s.player.statuses,'hold');
  for(let i=1;i<=31;i++){
   const id=m.recordEdging(s.edgingProgress,s.player.statuses,event);
   if(id){promoted.push(i);assert.equal(id,'EdgingAddiction'+promoted.length);s.player.addStatus(id);}
  }
  assert.deepEqual(promoted,ranks);
  assert.equal(s.edgingProgress.holds,event==='release'?1:32);
  assert.equal(m.recordEdging(s.edgingProgress,s.player.statuses,event==='release'?'cardHold':'release'),undefined);
 }
});

test('automatic holds only roll on card self peaks; releasing once records one milestone',async()=>{
 const s=fresh(), notices=[],rolls=[];
 s.addGlobalFlavorEvent=event=>notices.push(event);
 s.player.addStatus('EdgingAddiction1');
 s.playerBars.ribbon={setHold(){},pulseHold(){},clearHold:cb=>cb?.()};
 s.playerEffectiveMaxEp=()=>10;s.modifiedPlayerEpDamage=n=>n;
 s.battleRandom=()=>{rolls.push(1);return 0.19;};
 const self=n=>s.applyEffectEpDamage(makeEffect('epDamage','player',n),s.player,n,context(s,{source:'card',card:{id:'strike'}}),result());
 await self(9);
 assert.equal(rolls.length,0);
 await self(3);
 assert.equal(rolls.length,1);
 assert.equal(hold.heldEpTotal(s.epHold),2);
 await hit(s,s.player,1);
 assert.equal(rolls.length,1);
 assert.deepEqual(s.edgingProgress,{holds:1,releases:1,cardHolds:0});
 assert.equal(notices.filter(id=>id===m.FLAVOR_EVENTS.Battle.FirstHoldRelease).length,1);
});

test('an exact peak from either holding variant counts as a card hold without releasing anything',async()=>{
 for(const id of ['rubOne','rubOneOut','edging','strike']){
  const s=fresh(),notices=[];
  s.playerEffectiveMaxEp=()=>10;
  s.player.ep=9;
  s.playerBars.ribbon={setHold(){},pulseHold(){},clearHold(){}};
  s.armEpHold();
  s.applyStatusToCombatantWithTriggers=async(target,status,count,c)=>notices.push([status,c.flavorValues.edgingByCard]);
  await s.applyPlayerEpDamage(1,['C'],context(s,{source:'card',card:{id},flavorValues:{holdingEp:id!=='edging'}}),1);
  assert.equal(s.epHold,undefined);
  assert.equal(s.edgingProgress.releases,0);
  assert.equal(s.edgingProgress.holds,1);
  assert.deepEqual(notices,id==='strike'?[]:[['EdgingAddiction1',true]]);
 }
});

test('craving release depends on a new chain and actual removal, and never supersedes a fatal peak', async()=>{
  for(const [before,hadChain,removed,fatal,expected] of [[4,false,true,false,true],[5,true,true,false,false],[4,false,false,false,false],[3,false,true,false,false],[4,false,true,true,false]]){
    const s=fresh();
    s.playerOrgasmsThisCycle=before;
    s.player.addStatus('DesperateToCum');
    if(hadChain)s.player.addStatus('MultipleOrgasms');
    s.peakPlayback={fatalPeak:fatal};
    s.applyStatusToCombatantWithTriggers=async(target,id)=>target.addStatus(id);
    delete s.registerPlayerOrgasmInCycle;
    s.playerBars={};
    s.flashPlayerPeak=async()=>{};
    s.nextPlayerEpRecoveryValue=()=>0;
    s.playerOrgasmRecoveryValueAfterReserveEffects=n=>n;
    s.resolvePlayerOrgasmEffects=async(_a,_b,_c,_d,after)=>{
      if(removed)s.player.statuses.delete('DesperateToCum');
      after?.();
    };
    const seen=[];
    s.addPlayerOrgasmLog=(_n,_i,released)=>seen.push(Boolean(released));
    await Harness.prototype.resolveRegularPlayerOrgasm.call(s,1,5,true);
    assert.deepEqual(seen,[expected]);
  }
});
