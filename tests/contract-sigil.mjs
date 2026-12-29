import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const modules = {};
try {
  for (const path of ['models/Combatants', 'models/RunState', 'models/statusRuntime', 'models/relicRules', 'models/tipTerms', 'models/types', 'models/localization', 'models/gameText', 'models/conditions', 'data/player', 'data/enemies', 'data/relics', 'data/statuses', 'data/effectBuilders', 'data/portraitTouch']) {
    Object.assign(modules, await server.ssrLoadModule('/src/' + path + '.ts'));
  }
} finally { await server.close(); }
const { Player, Enemy, PLAYER_DEFINITION, ENEMY_DEFINITIONS, RELIC_DEFINITIONS, STATUS_DESCRIPTIONS, StatusRuntime, statusTargetAllowed,
  EFFECT_TIMINGS, RUN_STATE, resetRunState, startEventBattle, saveRunVitals, advanceRunBattle, currentEncounterThreat,
  relicEpDamageTakenMultiplier, relicTipDescription, idleOrgasmRelicApplications, statusTriggersForTiming, localize, effect: makeEffect } = modules;
const source = ts.createSourceFile('BattleScene.ts', fs.readFileSync(new URL('../src/scenes/BattleScene.ts', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true);
const scene = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
const names = ['runTurnStartHooks', 'applyStatusToCombatant', 'removeStatusByEffect', 'remainingPlayerStatuses', 'playerNonArousalEpDamageMultiplier',
  'touchPortraitSigil', 'applyExclusiveStatus', 'highestStatusInGroup'];
const methods = names.map(name => scene.members.find(n => n.name?.getText(source) === name).getText(source)).join(' ');
const code = ts.transpileModule('class Harness {' + methods + '}', { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
const dependencies = { raisedGroupStatus: modules.raisedGroupStatus, playSe() {}, Enemy, STATUS_DESCRIPTIONS, statusTargetAllowed, EFFECT_TIMINGS, localize, makeEffect, idleOrgasmRelicApplications, relicEpDamageTakenMultiplier, statusTriggersForTiming,
  FLAVOR_EVENTS: modules.FLAVOR_EVENTS, PORTRAIT_TOUCH: modules.PORTRAIT_TOUCH, evaluateConditions: modules.evaluateConditions, l: modules.text };
const Harness = new Function(...Object.keys(dependencies), code + '; return Harness;')(...Object.values(dependencies));
function fresh() {
  const s = new Harness();
  s.player = new Player(PLAYER_DEFINITION); s.statusRuntime = new StatusRuntime();
  s.isArousalStatus = id => STATUS_DESCRIPTIONS[id]?.exclusiveGroup === 'arousal';
  s.battleEventContext = context => context;
  s.relicTriggersForTiming = () => [];
  return s;
}

test('rank zero is a silent default after load and removal, and promotes normally', () => {
  const s = fresh(), p = s.player, base = 'KeepingItTogether';
  const promotions = [];
  s.queueComboEvent = event => promotions.push(event);
  p.restoreGroupDefaults();
  assert.equal(s.highestStatusInGroup(p, 'arousal'), base);
  assert.deepEqual(STATUS_DESCRIPTIONS[base].triggers, []);
  assert.deepEqual(s.remainingPlayerStatuses(), []);
  const first = s.applyExclusiveStatus(p, 'Horny', 'arousal');
  assert.equal(first.upgradeFrom, base);
  assert.equal(first.upgradeTo, 'Horny');
  assert.equal(promotions.length, 1);
  assert.equal(p.hasStatus(base), false);
  for (const id of ['Horny', 'InHeat', 'Frustrated', 'DesperateToCum']) {
    p.statuses = new Map([[id, 1]]);
    p.restoreGroupDefaults();
    assert.deepEqual([...p.statuses], [[id, 1]]);
    const remove = statusTriggersForTiming(id, EFFECT_TIMINGS.PlayerOrgasm).flatMap(t => t.effects).find(e => e.kind === 'removeStatus');
    assert.deepEqual(s.removeStatusByEffect(p, remove, id), [id]);
    assert.deepEqual([...p.statuses], [[base, 1]]);
  }
  assert.equal(promotions.length, 1);
  assert.deepEqual(s.removeStatusByEffect(p, {statusGroup:'arousal'}, base), []);
  p.statuses.set('InHeat', 1);
  p.restoreGroupDefaults();
  assert.deepEqual(s.removeStatusByEffect(p, {statusGroup:'arousal'}, base), ['InHeat']);
  assert.deepEqual([...p.statuses], [[base, 1]]);
});

test('machine mark keeps the level-one floor after removal, reset and promotion', () => {
  const s = fresh(), p = s.player;
  s.queueComboEvent = () => {};
  p.arousalMark = true;
  p.restoreGroupDefaults();
  assert.deepEqual(s.removeStatusByEffect(p, {statusGroup:'arousal'}, 'Horny'), []);
  assert.deepEqual(s.removeStatusByEffect(p, {status:'Horny'}, 'Horny'), []);
  assert.equal(s.applyExclusiveStatus(p, modules.raisedGroupStatus(p.statuses, 'arousal', 1), 'arousal').upgradeTo, 'InHeat');
  assert.deepEqual(s.removeStatusByEffect(p, {statusGroup:'arousal'}, 'InHeat'), ['InHeat']);
  assert.deepEqual([...p.statuses], [['Horny', 1]]);
  s.applyExclusiveStatus(p, 'KeepingItTogether', 'arousal');
  assert.deepEqual([...p.statuses], [['Horny', 1]]);
});

test('turn start spreads a carried status to each susceptible connected enemy without refreshing its duration', async () => {
  const s = fresh(), carrier = 'Aphrodisiac';
  const contacts = STATUS_DESCRIPTIONS[carrier].spreadRule.appliedStatuses;
  const enemies = contacts.map(id => {
    const enemy = new Enemy(ENEMY_DEFINITIONS.grunt);
    enemy.addStatus(id, 1);
    return enemy;
  });
  const unrelated = new Enemy(ENEMY_DEFINITIONS.grunt);
  const defeated = new Enemy(ENEMY_DEFINITIONS.grunt);
  defeated.addStatus('InsertV', 1);
  defeated.hp = 0;
  const immune = new Enemy(ENEMY_DEFINITIONS.aphrodisiacSlime);
  immune.addStatus('IntrudedV', 1);
  s.enemies = [...enemies, unrelated, defeated, immune];
  s.isPlayerTurn = true;
  s.canApplyEnemyBodyPartStatus = (_target, status) => status === carrier;
  s.runStatusTriggersForTiming = s.applyRelicTriggerBatch = async () => {};
  s.applyStatusToCombatantWithTriggers = (target, status, stacks) => s.applyStatusToCombatant(target, status, stacks);
  await s.runTurnStartHooks();
  assert.ok(s.enemies.every(enemy => !enemy.hasStatus(carrier)));
  s.player.addStatus(carrier, 3);
  enemies[0].addStatus(carrier, 1);
  await s.runTurnStartHooks();
  assert.deepEqual(enemies.map(enemy => enemy.statuses.get(carrier)), [1, 3, 3, 3, 3, 3]);
  assert.ok([unrelated, defeated, immune].every(enemy => !enemy.hasStatus(carrier)));
});

test('sigil touches repeat both stages after orgasm clears the statuses', async () => {
  const s = fresh();
  s.dormantSigilTouchCount = s.arousedSigilTouchCount = 0;
  s.battleEventContext = context => ({ player: s.player, enemies: [], ...context });
  const counts = [];
  s.addGlobalFlavorEvent = (_, context) => counts.push(context.flavorValues.touchCount);
  s.queueComboEvent = () => {};
  s.executeEffects = async effects => {
    for (const e of effects) s.applyStatusToCombatant(s.player, e.statusGroup ? modules.raisedGroupStatus(s.player.statuses, e.statusGroup, e.amount) : e.status, e.amount);
  };
  for (let cycle = 0; cycle < 2; cycle++) {
    counts.length = 0;
    await s.touchPortraitSigil();
    await s.touchPortraitSigil();
    assert.equal(s.player.hasStatus('TurnedOn'), false);
    await s.touchPortraitSigil();
    assert.equal(s.player.hasStatus('TurnedOn'), true);
    await s.touchPortraitSigil();
    assert.equal(s.applyStatusToCombatant(s.player, 'TurnedOn', 1).changed, false);
    await s.touchPortraitSigil();
    assert.equal(s.player.hasStatus('Horny'), false);
    await s.touchPortraitSigil();
    assert.equal(s.player.hasStatus('Horny'), true);
    await s.touchPortraitSigil();
    assert.equal(s.player.hasStatus('InHeat'), true);
    assert.deepEqual(counts, [1, 2, 3, 1, 2, 3, 4]);
    for (const id of ['TurnedOn', 'InHeat']) {
      const effect = statusTriggersForTiming(id, EFFECT_TIMINGS.PlayerOrgasm).flatMap(t => t.effects).find(e => e.kind === 'removeStatus');
      assert.deepEqual(s.removeStatusByEffect(s.player, effect, id), [id]);
    }
  }
});

test('default order, prologue exclusion, retry and normal-new-game restoration', () => {
  resetRunState();
  const index = RUN_STATE.relicIds.indexOf('succubusBlood');
  assert.equal(RUN_STATE.relicIds[index + 1], 'contractSigil');
  assert.equal(RELIC_DEFINITIONS.contractSigil.rarity, 'event');
  startEventBattle('prologue');
  assert.deepEqual(RUN_STATE.relicIds, PLAYER_DEFINITION.relics.filter(id => id !== 'contractSigil'));
  startEventBattle('prologue'); assert.ok(!RUN_STATE.relicIds.includes('contractSigil'));
  resetRunState(); assert.deepEqual(RUN_STATE.relicIds, PLAYER_DEFINITION.relics);
});

test('run orgasm total compounds once per orgasm and previews do not mutate it', () => {
  const s = fresh(), p = s.player;
  assert.equal(relicEpDamageTakenMultiplier(p), 1, 'part-specific initial progress is unrelated');
  for (let i = 0; i < 3; i++) p.recoverFromOrgasm(0);
  assert.equal(p.orgasmCount, 3);
  const expected = 1.001 ** 3;
  assert.equal(relicEpDamageTakenMultiplier(p), expected);
  assert.equal(relicEpDamageTakenMultiplier(p), expected);
  assert.equal(s.playerNonArousalEpDamageMultiplier(), expected);
  p.addStatus('Aphrodisiac');
  assert.equal(s.playerNonArousalEpDamageMultiplier(), expected * 1.5);
  assert.equal(relicEpDamageTakenMultiplier({ relicIds: ['succubusBlood'], orgasmCount: 200 }), 1);
});

test('three completed non-orgasm turns apply before status hooks; orgasm interrupts the wait', async () => {
  const s = fresh(); let applied = 0;
  s.applyRelicTriggerBatch = async entries => {
    for (const { relic, trigger } of entries) {
      assert.equal(relic.id, 'contractSigil'); applied++;
      for (const effect of trigger.effects) s.applyStatusToCombatant(s.player, effect.status, effect.amount);
    }
    return [];
  };
  s.runStatusTriggersForTiming = async timing => {
    assert.equal(timing, EFFECT_TIMINGS.TurnStart);
    if (s.statusRuntime.turn === 4) assert.ok(s.player.hasStatus('TurnedOn'), 'available to the current turn-start hook');
  };
  for (let turn = 1; turn <= 3; turn++) { s.statusRuntime.advance(s.player, [], 0); await s.runTurnStartHooks(); assert.equal(applied, 0); }
  s.statusRuntime.advance(s.player, [], 0); await s.runTurnStartHooks(); assert.equal(applied, 1);
  s.statusRuntime.advance(s.player, [], 0); await s.runTurnStartHooks(); assert.equal(applied, 1, 'do not repeatedly reapply');
  s.player.statuses.delete('TurnedOn');
  s.statusRuntime.advance(s.player, [], 1); assert.equal(idleOrgasmRelicApplications(s.player, s.statusRuntime).length, 0);
  for (let i = 0; i < 2; i++) { s.statusRuntime.advance(s.player, [], 0); assert.equal(idleOrgasmRelicApplications(s.player, s.statusRuntime).length, 0); }
  s.statusRuntime.advance(s.player, [], 0); assert.equal(idleOrgasmRelicApplications(s.player, s.statusRuntime).length, 1);
  assert.equal(idleOrgasmRelicApplications(s.player, new StatusRuntime()).length, 0, 'battle-local history');
});

test('persistent statuses and encounter threat carry into the next battle', () => {
  const s = fresh(), p = s.player;
  assert.equal(s.applyStatusToCombatant(new Enemy(ENEMY_DEFINITIONS.grunt), 'TurnedOn', 1).changed, false);
  assert.equal(s.applyStatusToCombatant(p, 'TurnedOn', 1).changed, true);
  assert.equal(s.applyStatusToCombatant(p, 'TurnedOn', 1).changed, false);
  for (let i = 0; i < 6; i++) s.statusRuntime.advance(p, [], 0);
  assert.equal(p.statuses.get('TurnedOn'), 1); assert.equal(STATUS_DESCRIPTIONS.TurnedOn.consumeEachTurn, 0);
  const turn = statusTriggersForTiming('TurnedOn', EFFECT_TIMINGS.TurnStart);
  assert.deepEqual(turn[0].effects.map(e => [e.kind, e.target, e.amount, e.statusGroup]), [['status', 'player', 1, 'arousal']]);
  assert.equal(statusTriggersForTiming('TurnedOn', EFFECT_TIMINGS.EnemyOrgasm).length, 0);
  p.addStatus('InfestedA_Slime', 2);
  p.orgasmCount = 123;
  saveRunVitals(p.hp, p.ep, p.orgasmCount, 0, p.epDamageByPart, p.orgasmByPart, p.recentOrgasmByPart, s.remainingPlayerStatuses());
  advanceRunBattle(); assert.equal(RUN_STATE.playerOrgasmCount, 123);
  assert.equal(currentEncounterThreat(), 2);
  assert.ok(RUN_STATE.playerStatuses.some(s => s.effect === 'TurnedOn' && s.stacks === 1));
  assert.ok(RUN_STATE.playerStatuses.some(s => s.effect === 'InfestedA_Slime' && s.stacks === 2));
  const restored = new Player({ ...PLAYER_DEFINITION, relics: RUN_STATE.relicIds });
  restored.orgasmCount = RUN_STATE.playerOrgasmCount;
  assert.equal(relicEpDamageTakenMultiplier(restored), 1.001 ** 123);
  const orgasm = statusTriggersForTiming('TurnedOn', EFFECT_TIMINGS.PlayerOrgasm);
  assert.equal(orgasm[0].effects[0].kind, 'removeStatus');
  assert.equal(orgasm[0].effects[0].target, 'player');
  assert.deepEqual(s.removeStatusByEffect(p, orgasm[0].effects[0], 'TurnedOn'), ['TurnedOn']);
  assert.equal(p.hasStatus('TurnedOn'), false);
  resetRunState(); assert.equal(RUN_STATE.playerOrgasmCount, 0);
});


test('relic description shows its name before the current multiplier without rounding actual damage', () => {
  const relic = RELIC_DEFINITIONS.contractSigil;
  const describe = (count, language) => relicTipDescription(relic, count, language);
  assert.equal(describe(0, 'ja').split('\n')[0], '契約の淫紋：');
  assert.equal(describe(0, 'en').split('\n')[0], 'Contract Sigil:');
  for (const language of ['ja', 'en']) {
    const lines = describe(0, language).split('\n');
    assert.equal(lines.length, 5);
    assert.equal(lines[3], '');
    assert.ok(lines.slice(1, 3).every(line => line.startsWith(language === 'ja' ? '・' : '• ')));
  }
  assert.equal(describe(0, 'ja').split('\n').at(-1), '感度：1倍');
  assert.equal(describe(1, 'ja').split('\n').at(-1), '感度：1.001倍');
  assert.equal(describe(1000, 'ja').split('\n').at(-1), '感度：2.717倍');
  assert.equal(describe(1000, 'en').split('\n').at(-1), 'Sensitivity: 2.717×');
  assert.ok(!describe(1000, 'ja').includes('{relicEpDamageMultiplier}'));
  const player = new Player(PLAYER_DEFINITION);
  for (const part of Object.keys(player.orgasmByPart)) player.orgasmByPart[part] = 1000;
  assert.equal(relicEpDamageTakenMultiplier(player), 1, 'part counts do not change the run counter');
  player.orgasmCount = 1000;
  assert.equal(relicEpDamageTakenMultiplier(player), 1.001 ** 1000);
  assert.notEqual(relicEpDamageTakenMultiplier(player), 2.717, 'only the text is rounded');
});
