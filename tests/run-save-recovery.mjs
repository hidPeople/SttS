import assert from 'node:assert/strict';
import { createServer } from 'vite';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import ts from 'typescript';

const server = await createServer({ optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const m = {};
try {
  for (const name of ['models/defeat', 'models/cardOrder', 'data/statuses', 'data/conversations', 'models/comboRules', 'models/runSaves', 'models/battleTurnHistory', 'models/saveCompatibility', 'models/storageErrors', 'models/RunState', 'models/Deck', 'models/Combatants', 'models/statusRuntime', 'models/tutorialTips', 'data/player', 'data/enemies', 'data/cards', 'data/tutorialTips']) {
    Object.assign(m, await server.ssrLoadModule(`/src/${name}.ts`));
  }
  const { RunSaveStore, RUN_SAVES, retryableBattleAutoSave, normalizeSave, SAVE_VERSION, createInitialRunState,
    Deck, Player, Enemy, StatusRuntime, TutorialTipRuntime, PLAYER_DEFINITION, ENEMY_DEFINITIONS, CARD_DEFINITIONS, TUTORIAL_TIPS } = m;
  const memory = (raw = null) => ({ raw, fail: false, async read() { return this.raw; }, async write(v) {
    if (this.fail) throw { code: 'ENOSPC' }; this.raw = v;
  }, async remove() { if (this.fail) throw { code: 'EACCES' }; this.raw = null; } });
  {
    const byEnemy = id => m.applyDefeatStatuses(m.CONVERSATION_EVENTS[id].defeatStatuses);
    m.resetRunState();
    assert.deepEqual(byEnemy('defeatSlime'),['InfestedV_Slime','InfestedA_Slime']);
    assert.deepEqual(m.RUN_STATE.playerStatuses.map(s=>s.stacks),[2,2]);
    m.resetRunState();
    assert.deepEqual(byEnemy('defeatAphrodisiacSlime'),['InfestedV_AphrodisiacSlime','InfestedA_AphrodisiacSlime','Aphrodisiac']);
    assert.deepEqual(m.RUN_STATE.playerStatuses.map(s=>s.stacks),[2,2,3]);
    m.resetRunState();
    for(const part of ['B','V','A'])m.RUN_STATE.playerEpDamageByPart[part]=m.RUN_STATE.playerOrgasmByPart[part]=0;
    assert.deepEqual(byEnemy('defeatSlimeColony'),['InfestedV_Slime','InfestedA_Slime','BSensitivityLv1','VSensitivityLv1','ASensitivityLv1']);
    assert.equal(m.hasDefeatMark('VSensitivityLv1',m.RUN_STATE),false);
    assert.ok(byEnemy('defeatGrunt').includes('VSensitivityLv2'));
    assert.equal(m.RUN_STATE.playerEpDamageByPart.V,0);
    m.resetRunState();
    assert.deepEqual(byEnemy('defeatForcedOrgasmMachine'),['Horny']);
    assert.deepEqual(byEnemy('defeatForcedOrgasmMachine'),[]);
    const marked=m.snapshotRunState();
    const slot=normalizeSave({slot:1,savedAt:1,scene:'novel',run:marked,floor:1,preview:{kind:'novel'},
      sceneState:{conversationId:'defeatForcedOrgasmMachine',completion:'title',defeatChoices:true}}).save;
    assert.equal(slot.sceneState.defeatChoices,true);
    assert.equal(slot.run.playerArousalMark,true);
    m.resetRunState();
    assert.equal(m.RUN_STATE.playerArousalMark,false);
    m.restoreBodyProgress(slot.run);
    assert.equal(m.hasDefeatMark('Horny',m.RUN_STATE),true);
    assert.match(m.defeatMarkTip('DesperateToCum',m.RUN_STATE,'ja').text,/敗北刻印（鬼イカせマシン）：[\s\S]*・欲情Lv \+1/);
    const markedPlayer=new Player(PLAYER_DEFINITION);
    markedPlayer.arousalMark=true;
    markedPlayer.restoreGroupDefaults();
    assert.ok(markedPlayer.hasStatus('Horny'));
    assert.ok(!markedPlayer.hasStatus('KeepingItTogether'));
    markedPlayer.consumeStatus('Horny');
    assert.ok(markedPlayer.hasStatus('Horny'));
    for(const [id,next] of [['Horny','InHeat'],['DesperateToCum','DesperateToCum']]){
      m.resetRunState();
      m.RUN_STATE.playerStatuses=[{effect:id,stacks:1}];
      assert.deepEqual(byEnemy('defeatForcedOrgasmMachine'),[next]);
      assert.deepEqual(m.RUN_STATE.playerStatuses,[{effect:next,stacks:1}]);
    }
    m.resetRunState();
    const { memoryLayout } = await server.ssrLoadModule('/src/ui/memoryPreview.ts');
    for (const [width,height] of [[1584,944],[528,314],[640,360],[960,1280]]) {
      const layout = memoryLayout(width,height,1830,1200);
      assert.ok(Math.abs(layout.imageWidth / layout.imageHeight - width / height) < 1e-6);
      assert.ok(layout.width <= 360.001 && layout.height <= 270.001);
      assert.ok(Math.abs(layout.imageWidth / layout.width - 1584 / 1830) < 1e-6);
      assert.ok(Math.abs(layout.imageHeight / layout.height - 944 / 1200) < 1e-6);
    }
    assert.equal(m.CONVERSATIONS.inheritanceStart.length, 1);
    assert.equal(m.CONVERSATIONS.inheritanceStart[0].speaker, 'quote');
    assert.equal(m.CONVERSATION_EVENTS.inheritanceStart.gallery, false);
    assert.deepEqual(m.inheritanceCardGroups(['strike','adapt','strike','defend','strike'], ['strike','strike','defend']), {
      starter: [{ id:'strike', indices:[0,2] }, { id:'defend', indices:[3] }],
      acquired: [{ id:'strike', indices:[4] }, { id:'adapt', indices:[1] }],
    });
    assert.equal(m.inheritanceCardGroups(PLAYER_DEFINITION.startingDeckIds).acquired.length, 0);
    const groups = m.groupInheritanceItems(['strike', 'adapt', 'strike', 'strike']);
    assert.deepEqual(groups.map(g => g.indices), [[0, 2, 3], [1]]);
    const selected = new Set();
    const click = (i, expected) => {
      m.cycleInheritanceSelection(selected, groups[i].indices);
      assert.deepEqual([...selected], expected);
    };
    click(0, [0]); click(0, [0, 2]); click(1, [0, 2]); click(0, []);
    click(1, [1]); click(0, [1, 0]); click(0, [1]); click(1, []);
    const start = createInitialRunState();
    start.playerEpDamageByPart.C = 100;
    start.playerOrgasmByPart.V = 0;
    start.playerEpDamageByPart.V = 0;
    start.playerOrgasmByPart.C = 0;
    start.playerStatuses = [{effect:'CSensitivityLv1', stacks:1}];
    m.restoreRunState(start);
    const { defeatStatuses, defeatFlavor } = m.CONVERSATION_EVENTS.defeatGrunt;
    assert.ok(defeatFlavor.ja.includes('{defaultC}') && defeatFlavor.en.includes('{defaultV}'));
    assert.deepEqual(m.applyDefeatStatuses(defeatStatuses), ['CSensitivityLv2','VSensitivityLv1']);
    const final = m.snapshotRunState();
    assert.deepEqual(final.playerEpDamageByPart, start.playerEpDamageByPart);
    assert.deepEqual(final.playerOrgasmByPart, start.playerOrgasmByPart);
    assert.deepEqual(final.playerStatuses.map(s => s.effect), ['CSensitivityLv2','VSensitivityLv1']);
    m.continueAfterDefeat();
    assert.equal(m.RUN_STATE.playerSensitivityBonus.C, 1);
    const store = new RunSaveStore();
    await store.initialize(memory());
    await store.save(3, { scene:'defeat', floor:1, run:final, preview:{kind:'defeat'}, sceneState:{conversationId:'defeatGrunt'} });
    const saved = normalizeSave(store.get(3, true)).save;
    m.resetRunState();
    assert.equal(m.RUN_STATE.playerSensitivityBonus.V, 0);
    assert.ok(m.inheritDefeat(saved,[],[]));
    assert.equal(m.sensitivityLevelForProgress(0,450,m.RUN_STATE.playerSensitivityBonus.C),3);
    assert.equal(m.RUN_STATE.playerSensitivityBonus.V,1);
    assert.deepEqual(m.applyDefeatStatuses(defeatStatuses),[]);
    assert.equal(m.RUN_STATE.playerSensitivityBonus.C,1);
    assert.equal(m.markedPart('CSensitivityLv2',final),'C');
    assert.equal(m.markedPart('ASensitivityLv1',final),undefined);
    assert.match(m.defeatMarkTip('CSensitivityLv2',final,'ja').text,/^敗北刻印（下級兵）：\n[^{}\n]+。\n\n・感度Lv \+1$/);
    assert.match(m.defeatMarkTip('VSensitivityLv1',final,'en').text,/^Defeat Mark \(Grunt\):\n[^{}\n]+\.\n\n• Sensitivity Lv \+1$/);
    assert.equal(m.defeatMarkTip('CSensitivityLv2',final,'ja').memory, 'event/defeatGrunt6.png');
    assert.equal(m.finalEventImage('missing'), undefined);
    assert.equal(m.defeatMarkTip('CSensitivityLv1',start),undefined);
    start.playerEpDamageByPart.C=5000;
    m.restoreRunState(start);
    assert.equal(m.sensitivityLevelForProgress(0,5000),5);
    assert.deepEqual(m.applyDefeatStatuses(defeatStatuses),['CSensitivityLv6','VSensitivityLv1']);
    assert.equal(m.sensitivityLevelForProgress(0,5000,m.RUN_STATE.playerSensitivityBonus.C),6);
    assert.ok(m.sensitivityMultiplier(6)>m.sensitivityMultiplier(5));
    assert.deepEqual(m.RUN_STATE.playerStatuses.map(s => s.effect), ['CSensitivityLv6','VSensitivityLv1']);
    delete saved.run.playerSensitivityBonus;
    assert.equal(normalizeSave(saved).save.run.playerSensitivityBonus.C,0);
    m.resetRunState();
  }
  const run = createInitialRunState(); run.encounterEnemyIds = ['grunt', 'grunt'];
  const player = new Player(PLAYER_DEFINITION), enemies = run.encounterEnemyIds.map(id => new Enemy(ENEMY_DEFINITIONS[id]));
  const clock = new StatusRuntime(); clock.advance(player, enemies, 0);
  enemies[0].addStatus('SuccubusFluid', 2);
  clock.advance(player, enemies, 0);
  clock.applyDuration(player, 'Aphrodisiac', true); clock.applyDuration(enemies[1], 'Aphrodisiac', false); clock.countActive(player);
  enemies[1].addStatus('SharedSensation', 2); player.addStatus('SharedSensation', 2); enemies[0].addStatus('SensitivityTransfer', 2); player.addStatus('PleasureReflection', 2);
  const deck = new Deck([CARD_DEFINITIONS.strike]); deck.draw(1);
  const generated = { ...CARD_DEFINITIONS.pullout, purgeStatus: 'InsertA' };
  deck.addToHand(generated);
  const growingCard = deck.addToHand(CARD_DEFINITIONS.adapt);
  growingCard.choiceGrowth = { adapt: { uses: 2, levels: [1, 1, 2] } };
  const copiedCard=deck.copyToHand(growingCard,'professionalism',10);
  const savedDeck = deck.snapshot(def => def === generated ? { enemyIndex: 1, status: 'InsertA', variant: 'pullout' } : undefined);
  const tips = new TutorialTipRuntime(TUTORIAL_TIPS); tips.markShown(TUTORIAL_TIPS[0].id);
  const capture = {
    floor: 1, scene: 'battle', run, preview: { kind: 'battle', hp: player.hp, ep: player.ep },
    sceneState: {
      comboCounters: { burusera: 2 },
      rngState: 123, turn: clock.turn, orgasmHistory: clock.snapshot().orgasmHistory, isPlayerTurn: true, canEndTurn: true, selectedEnemyIndex: 1,
      cardsPlayedThisTurn: 2, playerOrgasmsThisCycle: 1, playerEpReserveValue: 0, completedTurnEvents: [[1, 1]],
      overlayStatusesThisTurn: ['InfestedA_Slime', 'InfestedV_AphrodisiacSlime'],
      touchCounts: { dormantSigil: 1, arousedSigil: 0, body: 0, head: 0 },
      player: { hp: player.hp, ep: player.ep, block: 2, energy: 4, statuses: [...player.statuses],
        orgasmCount: 0, orgasmsThisBattle: 1, epDamageByPart: player.epDamageByPart, orgasmByPart: player.orgasmByPart,
        recentOrgasmByPart: player.recentOrgasmByPart, statusActiveTurns: player.statusActiveTurns,
        statusDrainCounts: [], epDamageRecords: [], lastEpDamageParts: ['M'] },
      enemies: enemies.map(e => e.snapshot()), deck: savedDeck, statusRuntime: clock.snapshot([player, ...enemies]),
      shownTutorialTips: tips.snapshot(),
    },
  };
  const storage = memory(), store = new RunSaveStore(); await store.initialize(storage);
  const saved = await store.save(1, capture);
  const normalized = normalizeSave(saved);
  assert.equal(normalized.repaired, false, 'current complete saves must not show a compatibility warning');
  assert.equal(normalized.restartedBattle, false);
  const renamed = normalizeSave({...saved, run:{...saved.run,relicIds:['reciprocity']}, scene:'reward',
    sceneState:{cardIds:[],relicIds:['reciprocity'],selectedRelicId:'reciprocity'}});
  assert.equal(renamed.repaired,false);
  assert.deepEqual(renamed.save.run.relicIds,['essenceBarrier']);
  assert.deepEqual(renamed.save.sceneState.relicIds,['essenceBarrier']);
  assert.equal(renamed.save.sceneState.selectedRelicId,'essenceBarrier');
  assert.deepEqual(JSON.parse(JSON.stringify(normalized.save.sceneState)), JSON.parse(JSON.stringify(capture.sceneState)));
  assert.equal(normalized.save.sceneState.player.epResidue, undefined, 'legacy saves omit EP traces');
  assert.equal(normalized.save.sceneState.lastPlayedCardId, undefined);
  for (const id of ['rubOneOut', 'rubOne', 'unknownCard']) {
    const slot = normalizeSave({...saved, sceneState: {...saved.sceneState, lastPlayedCardId: id}});
    assert.equal(slot.save.sceneState.lastPlayedCardId, id === 'unknownCard' ? undefined : id);
  }
  {
    const traces = {
      wet: .3, fade: .5, bands: [{end:1,age:2,from:.18,to:.11}],
      beads: [.05,.11], marks: [{x:.28,radius:4}], drops: [{x:.28,radius:4,height:3,drift:-1.1}],
    };
    const state = structuredClone(capture.sceneState);
    state.player.epResidue = traces;
    state.enemies[0].epResidue = {wet:.1, fade:1, bands:[]};
    state.enemies[1].epResidue = {wet:.8, fade:1, bands:[]};
    const db=memory(), writer=new RunSaveStore(), reader=new RunSaveStore();
    await writer.initialize(db);
    await writer.save(1,{...capture,sceneState:state});
    await reader.initialize(db);
    const loaded=reader.get(1);
    assert.equal(loaded.compatibility,undefined);
    assert.deepEqual(loaded.sceneState.player.epResidue,traces);
    assert.deepEqual(loaded.sceneState.enemies.map(e=>e.epResidue.wet),[.1,.8]);
    state.player.epResidue={wet:2,fade:0,bands:[{end:-1}],drops:[null],marks:[{x:NaN,radius:-5}]};
    const repaired=normalizeSave({...saved,sceneState:state});
    assert.equal(repaired.repaired,true);
    assert.equal(repaired.restartedBattle,false);
    assert.equal(repaired.save.sceneState.player.epResidue.wet,0);
    assert.deepEqual(repaired.save.sceneState.player.epResidue.bands,[]);
  }
  const epHold = {armed:false,stored:[{amount:120,parts:['V','A'],multiplier:1.875}]};
  const edgingProgress = {holds:11, releases:5, cardHolds:3};
  const progressSave = normalizeSave({...saved,run:{...saved.run,edgingProgress}}).save;
  assert.deepEqual(progressSave.run.edgingProgress,edgingProgress);
  assert.equal(normalizeSave(saved).save.run.edgingProgress,undefined);
  const heldSave = normalizeSave({...saved,sceneState:{...saved.sceneState,epHold}}).save;
  assert.deepEqual(heldSave.sceneState.epHold,epHold);
  const armedHold = { ...epHold, armed: true, sourceCardId: 'countPrimes' };
  const restoreHold = hold => normalizeSave({...saved,sceneState:{...saved.sceneState,epHold:hold}}).save.sceneState.epHold;
  assert.deepEqual(restoreHold(armedHold),armedHold);
  assert.deepEqual(restoreHold({...armedHold,sourceCardId:'removedCard'}),{...epHold,armed:true});
  assert.deepEqual(restoreHold({...epHold,armed:true}),{...epHold,armed:true});
  assert.equal(heldSave.run.epHold,undefined);
  assert.equal(normalizeSave(saved).save.sceneState.epHold,undefined);
  const voiceTurn = {paid:2, continuous:'OrgasmsHell', hpDamage:5};
  const loadVoiceTurn = state => normalizeSave({...saved, sceneState:{...saved.sceneState, voiceTurn:state}});
  assert.deepEqual(loadVoiceTurn(voiceTurn).save.sceneState.voiceTurn, voiceTurn);
  assert.equal(loadVoiceTurn({...voiceTurn,lastOralCard:true}).save.sceneState.voiceTurn.lastOralCard,true);
  const legacy = loadVoiceTurn({paid:2, continuous:'OrgasmsHell'});
  assert.equal(legacy.repaired, false);
  assert.deepEqual(legacy.save.sceneState.voiceTurn, {...voiceTurn, hpDamage:0});
  const restoredStore = new RunSaveStore(); await restoredStore.initialize(storage);
  assert.equal(restoredStore.get(1).compatibility, undefined);
  const state = restoredStore.get(1).sceneState;
  const restoredDeck = new Deck([]); let restoredLink;
  restoredDeck.restore(state.deck, CARD_DEFINITIONS, c => {
    if (c.link) { restoredLink = c.link; return { ...CARD_DEFINITIONS[c.cardId], purgeStatus: c.link.status }; }
    return CARD_DEFINITIONS[c.cardId];
  });
  assert.equal(restoredDeck.hand[1].definition.purgeStatus, 'InsertA'); assert.equal(restoredLink.enemyIndex, 1);
  assert.equal(restoredDeck.hand[0].generated, false);
  assert.equal(restoredDeck.hand[1].generated, true);
  assert.deepEqual(restoredDeck.hand[2].choiceGrowth, growingCard.choiceGrowth);
  const nextPlayer = new Player(PLAYER_DEFINITION), nextEnemies = enemies.map(e => new Enemy(e.definition));
  nextPlayer.statuses = new Map(state.player.statuses); nextPlayer.statusActiveTurns = { ...state.player.statusActiveTurns };
  nextEnemies.forEach((e, i) => e.restore(state.enemies[i]));
  const nextClock = new StatusRuntime(); nextClock.restore(state.statusRuntime, [nextPlayer, ...nextEnemies]);
  assert.equal(nextClock.growthMultiplier(nextEnemies[0]), clock.growthMultiplier(enemies[0]));
  nextClock.countActive(nextPlayer); assert.deepEqual(nextPlayer.statusActiveTurns, player.statusActiveTurns, 'no double counting on load');
  assert.equal(nextPlayer.statuses.get('SharedSensation'), 2);
  assert.deepEqual(m.sharedEpRecipients(nextPlayer, nextPlayer, nextEnemies), [nextEnemies[1]]);
  assert.equal(nextEnemies[0].statuses.get('SensitivityTransfer'), 2);
  for (let i = 0; i < 4; i++) {
    clock.advance(player, enemies, 0); nextClock.advance(nextPlayer, nextEnemies, 0);
    assert.deepEqual([...nextPlayer.statuses], [...player.statuses]);
    assert.deepEqual([...nextEnemies[1].statuses], [...enemies[1].statuses]);
  }
  assert.equal(nextPlayer.statuses.get('PleasureReflection'), 2);
  assert.equal(state.comboCounters.burusera,2);
  const nextTips = new TutorialTipRuntime(TUTORIAL_TIPS); nextTips.restore(state.shownTutorialTips);
  assert.deepEqual(nextTips.snapshot(), tips.snapshot());

  // Pending/failed writes and deletions cannot corrupt the previous in-memory or persisted slot.
  const original = storage.raw; storage.fail = true;
  await assert.rejects(store.save(1, { ...capture, floor: 8 }));
  await assert.rejects(store.delete(1)); await assert.rejects(store.clear());
  assert.equal(store.get(1).floor, 1); assert.equal(storage.raw, original);
  storage.fail = false;
  await Promise.all([store.save(2, capture), store.save(3, capture), store.delete(2)]);
  assert.deepEqual(store.list().map(s => s.slot), [1, 3]);
  assert.deepEqual(JSON.parse(storage.raw).slots.map(s => s.slot), [1, 3]);

  const autoStorage = memory(); await RUN_SAVES.initialize(autoStorage);
  const generation = RUN_SAVES.invalidateRetry(); const auto = await RUN_SAVES.saveAuto(capture);
  assert.equal(retryableBattleAutoSave(run, 'battle'), undefined);
  RUN_SAVES.enableRetry(auto, generation); assert.equal(retryableBattleAutoSave(run, 'battle'), auto);
  // Retry itself preserves capability, explicit load revokes it even when encounters match.
  assert.equal(retryableBattleAutoSave({ ...run }, 'battle'), auto);
  RUN_SAVES.invalidateRetry(); assert.equal(retryableBattleAutoSave(run, 'battle'), undefined);
  RUN_SAVES.enableRetry(auto, generation); assert.equal(retryableBattleAutoSave(run, 'battle'), undefined);
  const nextGeneration = RUN_SAVES.invalidateRetry(); const nextAuto = await RUN_SAVES.saveAuto(capture);
  RUN_SAVES.enableRetry(nextAuto, nextGeneration); assert.equal(retryableBattleAutoSave(run, 'battle'), nextAuto);
  assert.equal(retryableBattleAutoSave({ ...run, battleIndex: 1 }, 'battle'), undefined);
  assert.equal(retryableBattleAutoSave(run, 'afterBattle'), nextAuto);

  const prologue = { ...run, eventBattleId: 'prologue' };
  const prologueGeneration = RUN_SAVES.invalidateRetry();
  const opening = await RUN_SAVES.saveAuto({ ...capture, run: prologue });
  assert.equal(retryableBattleAutoSave(prologue, 'battle'), undefined);
  RUN_SAVES.enableRetry(opening, prologueGeneration);
  assert.equal(retryableBattleAutoSave(prologue, 'battle'), opening);
  assert.equal(retryableBattleAutoSave(prologue, 'afterBattle'), undefined);
  assert.equal(retryableBattleAutoSave(run, 'battle'), undefined);
  RUN_SAVES.invalidateRetry();
  assert.equal(retryableBattleAutoSave(prologue, 'battle'), undefined);

  const withRemoved = JSON.parse(JSON.stringify(saved));
  const mark = { material: 'slime_blue_tare', file: 'slime_blue_tare_2.png', part: 'V', age: 2, blend: .2, dx: .3, dy: .4, size: .5 };
  const rewardWithMarks = normalizeSave({ ...saved, scene: 'reward', run: { ...run, portraitMarks: [mark] }, sceneState: { cardIds: [], relicIds: [] } }).save;
  m.restoreRunState(rewardWithMarks.run);
  m.advanceRunBattle();
  assert.deepEqual(m.RUN_STATE.portraitMarks, [mark], 'advancing past rewards leaves aging to the first turn');
  m.RUN_STATE.portraitMarks[0].age++;
  assert.equal(rewardWithMarks.run.portraitMarks[0].age, 2);
  m.restoreBodyProgress(rewardWithMarks.run);
  assert.deepEqual(m.RUN_STATE.portraitMarks, []);
  withRemoved.sceneState.deck.exhaustedPile = [{uid:'adapt-9999',cardId:'adapt',generated:false}];
  const removedSave = normalizeSave(withRemoved).save;
  assert.equal(removedSave.sceneState.deck.exhaustedPile[0].cardId, 'adapt');
  assert.ok(removedSave.sceneState.deck.nextUid > 9999);
  delete withRemoved.sceneState.deck.exhaustedPile;
  assert.deepEqual(normalizeSave(withRemoved).save.sceneState.deck.exhaustedPile, []);

  // Tolerant repair: default missing values, drop unknown references, keep valid neighbors.
  const broken = JSON.parse(JSON.stringify(saved));
  broken.run.deckIds.push('missing-card'); delete broken.run.playerOrgasmByPart;
  broken.sceneState.enemies[1].statuses = []; broken.sceneState.player.statuses = [];
  broken.sceneState.enemies[0].statuses = []; broken.sceneState.turnEpEffects = { sensitivity: [[0, 'C']], retaliation: [[0,4,2], [1,4,2]] };
  broken.sceneState.turnEpEffects.shared = [1, 999]; broken.sceneState.player.statuses.push(['unknown-status', 5]);
  broken.sceneState.player.epDamageRecords.push({ amount: 'oops', parts: null });
  broken.sceneState.deck.hand[1].link.enemyIndex = 999;
  const fixed = normalizeSave(broken); assert.equal(fixed.repaired, true); assert.equal(fixed.restartedBattle, false);
  assert.equal(fixed.save.sceneState.deck.hand.length, 3);
  assert.deepEqual(fixed.save.run.deckIds, run.deckIds);
  assert.deepEqual(fixed.save.sceneState.enemies[1].statuses, [['SharedSensation', 1]]);
  assert.deepEqual(fixed.save.sceneState.player.statuses, [['PleasureReflection', 2], ['SharedSensation', 1]]);
  assert.deepEqual(fixed.save.sceneState.enemies[0].statuses, [['SensitivityTransfer', 1]]);
  const missing = normalizeSave({ slot: 1, scene: 'battle', run: {}, preview: {} });
  assert.equal(missing.restartedBattle, true); assert.equal(missing.save.sceneState, undefined);
  assert.deepEqual(missing.save.run.deckIds, createInitialRunState().deckIds);
  const unknownEncounter = JSON.parse(JSON.stringify(saved)); unknownEncounter.run.encounterEnemyIds[0] = 'deleted-enemy';
  assert.equal(normalizeSave(unknownEncounter).restartedBattle, true);
  const novel = normalizeSave({ ...saved, scene: 'novel', sceneState: { conversationId: 'prologueBeforeBattle', pageIndex: 999 } });
  assert.equal(novel.repaired, true); assert.equal(novel.save.sceneState.pageIndex, 0);
  const reward = normalizeSave({ ...saved, scene: 'reward', sceneState: { cardIds: ['strike', 'gone'], relicIds: [], selectedCardId: 'gone' } });
  assert.deepEqual(reward.save.sceneState.cardIds, ['strike']); assert.equal(reward.save.sceneState.selectedCardId, undefined);
  // Only completed normal losses can become a carry-over slot.
  {
    const store = new RunSaveStore(), storage = memory();
    await store.initialize(storage);
    await store.save(1, capture);
    await store.save(2, { ...capture, scene: 'novel', sceneState: { conversationId: 'defeatGrunt', completion: 'title', pageIndex: 0 } });
    assert.equal(store.hasEligibleBodySave(), false);
    assert.ok(m.isNormalDefeat('defeatGrunt') && m.isNormalDefeat('defeatDefault'));
    assert.equal(m.isNormalDefeat('prologueDefeat1'), false);
    const lost = createInitialRunState();
    Object.assign(lost, { battleIndex: 2, playerHp: 0, playerEp: 6, playerOrgasmCount: 9,
      encounterEnemyIds: ['grunt'], deckIds: ['strike','strike','adapt'] });
    lost.relicIds.push('extremeYoga','marathonRunner','lilimBlood');
    m.restoreRunState(lost);
    m.applyDefeatStatuses([{ effect: 'InfestedA_Slime', stacks: 2 }, { effect: 'Aftershocks', stacks: 3 },
      { effect: 'TurnedOn', stacks: 1 }, { effect: 'TurnedOn', stacks: 1 }]);
    const final = m.snapshotRunState();
    assert.deepEqual(final.playerStatuses, [{effect:'InfestedA_Slime', stacks:2},{effect:'TurnedOn', stacks:1}]);
    const image = 'data:image/webp;base64,AAAA';
    await store.save(4, { scene:'defeat', floor:1, run:final, preview:{ kind:'defeat', image, hp:0, ep:6 },
      sceneState:{conversationId:'defeatGrunt'} });
    await store.initialize(storage);
    const defeat = store.get(4, true);
    assert.equal(store.get(4),undefined);
    assert.equal(store.hasEligibleBodySave(), true);
    assert.equal(defeat.scene,'defeat');
    assert.equal(defeat.preview.image,image);
    assert.equal(defeat.compatibility,undefined);
    assert.equal(normalizeSave({...defeat,sceneState:{conversationId:'retired'}}).save.scene,'defeat');
    assert.deepEqual(m.inheritanceChoices(defeat.run).relics, ['extremeYoga','marathonRunner','lilimBlood']);
    m.continueAfterDefeat();
    assert.equal(m.currentEncounterThreat(),3);
    assert.equal(m.RUN_STATE.playerHp,Math.ceil(PLAYER_DEFINITION.maxHp / 2));
    assert.deepEqual(m.RUN_STATE.encounterEnemyIds,[]);
    assert.deepEqual(m.RUN_STATE.playerStatuses,final.playerStatuses);
    assert.deepEqual(m.RUN_STATE.deckIds,lost.deckIds);
    const continuing = m.snapshotRunState();
    for (const [slot, cards, relics] of [[store.get(1),[],[]], [store.get(2),[],[]], [defeat,[0,0],[]],
      [defeat,[3],[]], [defeat,[0,1,2],[]], [defeat,[],[0,1,2]], [defeat,[],[0,0]]]) {
      assert.equal(m.inheritDefeat(slot,cards,relics),false);
      assert.deepEqual(m.snapshotRunState(),continuing);
    }
    for (let n = 0; n < 2; n++) {
      assert.equal(m.inheritDefeat(defeat,[0,1],[0,2]),true);
      assert.deepEqual(m.RUN_STATE.deckIds,[...PLAYER_DEFINITION.startingDeckIds,'strike','strike']);
      assert.deepEqual(m.RUN_STATE.relicIds,[...PLAYER_DEFINITION.relics,'extremeYoga','lilimBlood']);
      assert.equal(m.RUN_STATE.playerHp,PLAYER_DEFINITION.maxHp);
      assert.equal(m.RUN_STATE.playerEp,0);
      assert.equal(m.RUN_STATE.playerOrgasmCount,9);
      assert.deepEqual(m.RUN_STATE.playerStatuses,final.playerStatuses);
      assert.equal(m.currentEncounterThreat(),1);
    }
    assert.equal(m.inheritDefeat(defeat,[],[]),true);
    assert.deepEqual(m.RUN_STATE.deckIds,PLAYER_DEFINITION.startingDeckIds);
    assert.deepEqual(m.RUN_STATE.relicIds,PLAYER_DEFINITION.relics);
    await store.delete(4, true);
    assert.equal(store.hasEligibleBodySave(),false);
    m.resetRunState();
  }
  {
    const store = new RunSaveStore();
    const old = { ...saved, slot: 4, scene: 'defeat', sceneState: { conversationId:'defeatGrunt' } };
    const storage = memory(JSON.stringify({ version:SAVE_VERSION, slots:[old] }));
    await store.initialize(storage);
    assert.equal(store.get(4), undefined);
    assert.equal(store.get(4,true).scene,'defeat');
    store.battleOrigin = {run:structuredClone(run),seed:129};
    store.setCaptureProvider(() => ({...capture}));
    await store.save(4,store.capture());
    await store.saveAuto(capture);
    await assert.rejects(store.toggleLock(0));
    await assert.rejects(store.save(0,old));
    await store.save(100,{...old,slot:100});
    assert.equal(store.defeatLastPage,9);
    assert.equal(store.lastPage,0);
    await store.toggleLock(4,true);
    await store.toggleLock(4);
    await store.initialize(storage);
    assert.equal(store.get(4).battleOrigin.seed,129);
    assert.deepEqual(store.get(4).battleOrigin.run,{...run,eventBattleId:undefined});
    assert.equal(store.get(100,true).slot,100);
    assert.equal(store.defeatLastPage,9);
    assert.equal(store.get(4,true).locked,true);
    assert.equal(store.get(4).locked,true);
    assert.equal(store.get(4).scene,'battle');
    assert.equal(store.get(4,true).scene,'defeat');
    await assert.rejects(store.save(4,capture));
    await assert.rejects(store.save(4,old));
    await assert.rejects(store.delete(4,true));
    await assert.rejects(store.delete(4));
    await assert.rejects(store.clear());
    await store.deleteUnlocked(false);
    assert.equal(store.get(0),undefined);
    assert.equal(store.list(true).length,2);
    await store.deleteUnlocked(true);
    assert.equal(store.list(true).length,1);
    storage.fail = true;
    await assert.rejects(store.toggleLock(4));
    assert.equal(store.get(4).locked,true);
    storage.fail = false;
    await store.toggleLock(4);
    await store.delete(4);
    assert.equal(store.get(4,true).locked,true);
    await store.toggleLock(4,true);
    await store.save(4,old);
    await store.initialize(storage);
    assert.equal(store.get(4),undefined);
    assert.equal(store.get(4,true).scene,'defeat');
  }
  const oldStorage = memory(JSON.stringify({ version: SAVE_VERSION - 1, slots: [saved] }));
  const oldStore = new RunSaveStore(); await oldStore.initialize(oldStorage);
  assert.equal(oldStore.get(1).compatibility.repaired, true);
  await oldStore.save(2, capture); assert.equal(JSON.parse(oldStorage.raw).slots[0].compatibility.repaired, true);
  const futureStorage = memory(JSON.stringify({ version: SAVE_VERSION + 1, slots: [{ ...saved, futureField: 42 }] }));
  const futureStore = new RunSaveStore(); await futureStore.initialize(futureStorage); await futureStore.save(2, capture);
  assert.equal(JSON.parse(futureStorage.raw).slots[0].futureField, 42);
  const corrupt = memory('{bad json'); const corruptStore = new RunSaveStore();
  const warn = console.warn; console.warn = () => {};
  try { await corruptStore.initialize(corrupt); await assert.rejects(corruptStore.save(1, capture)); }
  finally { console.warn = warn; }
  assert.equal(corrupt.raw, '{bad json'); await corruptStore.clear(); await corruptStore.save(1, capture);

  const errorCodes = ['ENOSPC', 'EACCES', 'EROFS', 'EINVAL', 'ENAMETOOLONG', 'ENOENT', 'EBUSY', 'EIO', 'SecurityError', 'StorageUnavailable', 'SyntaxError', 'QuotaExceededError'];
  const messages = errorCodes.map(code => m.storageErrorMessage({ code }));
  assert.equal(new Set(messages.map(message => message.ja)).size, errorCodes.length);
  for (const message of messages) { assert.ok(message.en); assert.ok(message.ja); }
  assert.match(m.storageErrorMessage({ name: 'QuotaExceededError', code: 22 }).ja, /容量/);
  assert.match(m.storageErrorMessage({ code: 'EINVAL', path: 'C:/Game With Spaces/invalid\u0000/save' }).ja, /制御文字/);
  assert.match(m.storageErrorMessage({ code: 'EACCES', path: 'C:/Game With Spaces/save' }).ja, /権限/);

  // Exercise actual scene restore code without Phaser/rendering.
  const source = ts.createSourceFile('BattleScene.ts', fs.readFileSync('src/scenes/BattleScene.ts', 'utf8'), ts.ScriptTarget.Latest, true);
  const scene = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
  const member = name => scene.members.find(n => n.name?.getText(source) === name);
  const startBranch = member('create').body.statements.find(n => ts.isIfStatement(n) && n.expression.getText(source) === 'this.resumeState' && n.thenStatement.getText(source).includes('resumeSavedBattle'));
  const code = ts.transpileModule(`class Harness {
    create() { ${startBranch.getText(source)} }
    ${member('resumeSavedBattle').getText(source)}
    ${member('canContinueAfterPlayerEffects').getText(source)}
  }`, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const Harness = new Function('CARD_DEFINITIONS', 'Phaser', `${code}; return Harness;`)(CARD_DEFINITIONS, { Scenes: { Events: { CREATE: 'create' } } });
  let running = false;
  const h = new Harness(); Object.assign(h, { resumeState: state, deck: new Deck([]), enemies: nextEnemies,
    events: new EventEmitter(), sys: { isActive: () => running }, player: nextPlayer,
    enemyLinkedCards: new WeakMap(), comboRelics: new m.ComboRelics(), tutorialTips: { restoreShown: ids => nextTips.restore(ids) },
    enemyViews: [], createPulloutCardDefinitionForEnemy: (enemy, status) => ({ ...CARD_DEFINITIONS.pullout, purgeStatus: status }),
    setTurnOverlayColor() {}, selectEnemy() {}, updateHud() {},
    renderHand() { this.displayedHand = this.deck.hand.map(card => card.uid); },
    setEndTurnEnabled(value) { this.canEndTurn = value; } });
  // Phaser changes CREATING to RUNNING after create() returns, then emits CREATE.
  h.create(); running = true; h.events.emit('create');
  assert.deepEqual(h.displayedHand, state.deck.hand.map(card => card.uid));
  assert.equal(h.dormantSigilTouchCount, state.touchCounts.dormantSigil);
  assert.equal(h.canEndTurn, true);
  assert.deepEqual([...h.overlayStatusesThisTurn], ['InfestedA_Slime', 'InfestedV_AphrodisiacSlime']);
  assert.equal(h.enemyLinkedCards.get(h.deck.hand[1].definition), nextEnemies[1]);
  assert.equal(h.deck.hand[1].definition.purgeStatus, 'InsertA'); assert.equal(h.resumeState, undefined);
  const restoredCopy=h.deck.hand.find(card=>card.uid===copiedCard.uid);
  assert.equal(restoredCopy.copiedByRelic,'professionalism'); assert.equal(restoredCopy.definition.cost,0);assert.equal(restoredCopy.definition.temporary,true);assert.deepEqual(restoredCopy.choiceGrowth,growingCard.choiceGrowth);
  assert.equal(h.comboRelics.snapshot().burusera,2);
  running = false;
  h.resumeState = { ...state, touchCounts: { ...state.touchCounts, dormantSigil: 7 }, deck: { ...state.deck, hand: [], discardPile: state.deck.hand } };
  h.canEndTurn = false;
  h.create(); running = true; h.events.emit('create');
  assert.deepEqual(h.displayedHand, []); assert.equal(h.canEndTurn, true);
  assert.equal(h.dormantSigilTouchCount, 0);
  assert.deepEqual(h.deck.discardPile.map(card => card.uid), state.deck.hand.map(card => card.uid));
  // Exercise live turn capture and the same scene restart as Ctrl+Z, without writing a save.
  const methods = ['init','rememberTurnStart','captureBattleState','persistRunVitals','remainingPlayerStatuses',
    'canCaptureBattleSave','canRequestBattleAction','waitForBattleUi','stopBattleAudio','rewindTurn'].map(name=>member(name).getText(source)).join('\n');
  const rewindCode = ts.transpileModule('class Battle { '+methods+' }',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  let rewindEffects = 0, reveal;
  const audio = [];
  const deps = { ...m, BGM:{state:{id:'battle'}}, isNavigationInProgress:()=>false,
    playTurnRewind:(_scene, restore, done)=>{rewindEffects++; audio.push('rewind'); reveal=done; restore();} };
  const Battle = new Function(...Object.keys(deps),rewindCode+';return Battle;')(...Object.values(deps));
  const battle = new Battle();
  let restart;
  m.restoreRunState(run);
  const beforeAuto = RUN_SAVES.get(0), beforeRewindGeneration = RUN_SAVES.retryGeneration;
  battle.init({resumeState:structuredClone(state)});
  assert.equal(state.cardsPlayedThisTurn,2);
  Object.assign(battle, {
    sys:{isActive:()=>true}, scene:{restart:data=>{restart=data;}}, isModalOpen:()=>false,
    intentAudio:{stop:()=>audio.push('stop repeat')}, voice:{dispose:()=>audio.push('stop voice')},
    startBattleVoice(){ audio.push('start base'); this.voice={dispose:()=>audio.push('stop voice')}; },
    queuedCards:[],comboActions:[],isPlayerTurn:true,canEndTurn:true,cardsPlayedThisTurn:0,
    statusRuntime:clock, player, enemies, deck, selectedEnemyIndex:1, playerEpReserveValue:0,
    completedTurnEvents:new Map(),overlayStatusesThisTurn:new Set(),voiceTurn:{paid:1,hpDamage:0},
    comboRelics:new m.ComboRelics(), playerBars:{ribbon:{snapshotResidue:()=>({wet:1})}},
    portraitOverlay:{snapshot:()=>[]},enemyViewFor:()=>undefined,counterCardTargetEnemy:()=>undefined,
  });
  const advance = () => {
    clock.advance(player,enemies,0);
    battle.cardsPlayedThisTurn=0;
    battle.rngState = 100 + clock.turn;
    player.energy = clock.turn;
    m.RUN_STATE.battleLogs.push({id:clock.turn,text:'turn '+clock.turn,kind:'system'});
    battle.rememberTurnStart();
  };
  const resume = () => {
    assert.ok(restart);
    const data=restart; restart=undefined;
    battle.init(data);
    assert.equal(battle.restartBgm,false,'rewinding should not restart the same music');
    Object.assign(battle,{cardsPlayedThisTurn:data.resumeState.cardsPlayedThisTurn,canEndTurn:true,isAnimating:false,
      isPlayerTurn:true,handInputLocked:false,portraitTouchBusy:false,isGameOver:false,cardTactics:undefined});
    clock.restore(data.resumeState.statusRuntime,[player,...enemies]);
    assert.equal(battle.voice,undefined);
    assert.equal(battle.rewinding,true);
    assert.equal(audio.at(-1),'rewind');
    reveal();
    assert.equal(audio.at(-1),'start base');
    return data.resumeState;
  };
  clock.restore(state.statusRuntime,[player,...enemies]);
  battle.cardsPlayedThisTurn=state.cardsPlayedThisTurn;
  assert.equal(battle.rewindTurn(),false,'no earlier history immediately after loading');
  assert.equal(rewindEffects,0);
  assert.deepEqual(audio,[],'unavailable rewind leaves audio alone');
  for (const activity of [
    {isPlayerTurn:false,canEndTurn:false,isAnimating:true},
    {isAnimating:true,cardTactics:{}},
    {portraitTouchBusy:true},
    {isGameOver:true,canEndTurn:false},
  ]) {
    Object.assign(battle,activity);
    assert.equal(battle.rewindTurn(),true);
    assert.deepEqual(resume(),state,'mid-action rewind returns to the loaded checkpoint even with no additional play');
  }
  assert.deepEqual(audio.slice(0,4),['stop repeat','stop voice','rewind','start base']);
  // Enemy turn ended, but the new hand and start effects have not finished.
  clock.advance(player,enemies,0);
  Object.assign(battle,{cardsPlayedThisTurn:0,canEndTurn:false,handInputLocked:true});
  assert.equal(battle.rewindTurn(),true);
  assert.deepEqual(resume(),state);
  const effectsBeforeCard = rewindEffects;
  battle.cardsPlayedThisTurn++;
  assert.equal(battle.rewindTurn(),true);
  assert.equal(rewindEffects,effectsBeforeCard+1);
  assert.deepEqual(resume(),state,'an additional play rewinds to the exact mid-turn save');
  assert.equal(battle.rewindTurn(),false,'restoring the save preserves its original card count');
  advance();
  assert.equal(battle.rewindTurn(),true);
  assert.deepEqual(resume(),state,'the following turn can return to the mid-turn save');
  assert.equal(battle.rewindTurn(),false);
  advance();
  battle.cardsPlayedThisTurn=1;
  assert.equal(battle.rewindTurn(),true);
  assert.equal(resume().turn,state.turn+1);
  assert.equal(battle.rewindTurn(),true);
  assert.deepEqual(resume(),state,'two-step rewind also reaches the loaded position');
  advance();
  advance(); advance();
  const turn=clock.turn;
  battle.cardsPlayedThisTurn=2;
  battle.voiceTurn.paid=8;
  player.energy=0;
  const removed=deck.hand.pop();
  m.RUN_STATE.battleLogs.push({id:99,text:'played',kind:'system'});
  battle.isAnimating=true;
  let continueOldAction=false,finishOldUi;
  void battle.waitForBattleUi(new Promise(resolve=>{finishOldUi=resolve;})).then(()=>{continueOldAction=true;});
  assert.equal(battle.rewindTurn(),true,'interrupt an active card or damage animation');
  assert.equal(battle.rewindTurn(),false,'only one restart per frame');
  const current=resume();
  const oldRuntime = battle.statusRuntime;
  battle.statusRuntime = new m.StatusRuntime();
  finishOldUi();
  await Promise.resolve(); await Promise.resolve();
  assert.equal(continueOldAction,false,'a late UI completion cannot advance the restored battle');
  battle.statusRuntime = oldRuntime;
  assert.equal(current.turn,turn);
  assert.equal(current.player.energy,turn);
  assert.equal(current.deck.hand.at(-1).uid,removed.uid);
  assert.equal(current.rngState,100+turn);
  assert.equal(current.voiceTurn.paid,1);
  assert.equal(m.RUN_STATE.battleLogs.at(-1).id,turn);
  current.voiceTurn.paid=20;
  battle.cardsPlayedThisTurn=1;
  assert.equal(battle.rewindTurn(),true);
  assert.equal(resume().voiceTurn.paid,1,'replays do not mutate the checkpoint');
  assert.equal(battle.rewindTurn(),true);
  assert.equal(resume().turn,turn-1);
  assert.equal(m.RUN_STATE.battleLogs.at(-1).id,turn-1);
  assert.equal(battle.rewindTurn(),false,'only two openings survive');
  advance();
  battle.cardsPlayedThisTurn=1;
  assert.equal(battle.rewindTurn(),true);
  assert.equal(resume().deck.hand.length,current.deck.hand.length-1,'a new branch replaces the discarded turn');
  battle.init({resumeState:structuredClone(current),bgm:'battle'});
  assert.equal(battle.restartBgm,true);
  assert.equal(battle.turnHistory.rewind(turn,0),undefined,'a normal load drops the previous history');
  assert.equal(battle.turnHistory.rewind(turn,1).sceneState.rngState,current.rngState);
  assert.equal(RUN_SAVES.get(0),beforeAuto);
  assert.equal(RUN_SAVES.retryGeneration,beforeRewindGeneration);
  console.log('Save recovery: round trips, dynamic links, timers, tips, retry gating, failures, compatibility and scene restore passed.');
} finally { await server.close(); }
