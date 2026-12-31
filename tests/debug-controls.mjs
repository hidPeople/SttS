import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EventEmitter } from 'node:events';
import ts from 'typescript';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const deps = {};
try {
  for (const module of ['data/statuses', 'models/RunState', 'models/epHold', 'models/edging', 'data/relics', 'data/player', 'models/Combatants', 'models/types', 'models/userSettings', 'ui/pointerActions', 'map/effects']) {
    Object.assign(deps, await server.ssrLoadModule(`/src/${module}.ts`));
  }
} finally { await server.close(); }
const source = ts.createSourceFile('debugMode.ts', fs.readFileSync('src/debug/debugMode.ts', 'utf8'), ts.ScriptTarget.Latest, true);
const names = ['shouldSkipMapBattle', 'mapPlayerPanel', 'clampPlayerAfterStatChange', 'appendMapDebugButtons', 'installMapDebugBarControls', 'installDebugTurnRewind', 'installTitleDebugSequence', 'installDebugBarControls', 'setPlayerEpForDebug', 'setPlayerEpFloorForDebug', 'setPlayerEpReserveForDebug',
  'edgingStatRows', 'statRow', 'heldEpTotal', 'armEpHoldForDebug', 'setHeldEpForDebug',
  'toggleArousalMarkForDebug', 'selectDebugStat', 'syncSensitivityForDebug', 'setSensitivityLevelForDebug', 'sensitivityLevelForDebug', 'setMutableNumber',
  'applyStrongDebugPreset', 'applySensitivityDebugPreset', 'addAllRelicsForDebug', 'refreshBattleScene', 'refreshRelicsForDebug', 'createDebugPanel'];
const declarations = source.statements.filter(node => names.includes(node.name?.text)
  || (ts.isVariableStatement(node) && node.declarationList.declarations.some(d => ['DEBUG_PRESETS', 'DEBUG_SEQUENCE', 'cappedArousalMarks'].includes(d.name.getText(source)))));
const code = ts.transpileModule(declarations.map(node => node.getText(source).replace(/^export /, '')).join('\n'), { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
let enabled = true;
const run = { relicIds: [], playerSensitivityBonus: deps.createInitialRunState().playerSensitivityBonus };
deps.Phaser = { Math: { Clamp: (value, min, max) => Math.max(min, Math.min(max, value)) } };
Object.assign(deps, { playSe() {}, isDebugMode: () => enabled, RUN_STATE: run, GAME_FONT: 'test', showSettingsMenuFromDebug: scene => scene.showSettingsMenu() });
const debugState = { enabled: false, skipMapBattles: false };
Object.assign(deps, { DEBUG_FEATURES_AVAILABLE: true, DEBUG_STATE: debugState, showDebugActivated() {} });
const keys = new EventEmitter();
deps.window = {addEventListener:(type,fn,capture)=>{assert.equal(capture,true);keys.on(type,fn);},
  removeEventListener:(type,fn,capture)=>{assert.equal(capture,true);keys.off(type,fn);}};
deps.HTMLElement=class {};
deps.enemyLoadsInProgress=new WeakSet();
const api = new Function(...Object.keys(deps), `${code}; return { ${names.join(',')} };`)(...Object.values(deps));
const player = () => new deps.Player(deps.PLAYER_DEFINITION);
const scene = () => ({ player: player() });
const selection = () => ({ selectedIds: new Set(), entries: new Map(['a', 'b', 'c', 'd', 'e', 'f'].map(id => [id, { setSelected() {} }])) });
const selected = state => [...state.selectedIds].sort();

test('map debug skip is session only, applies to ordinary battles and is inert outside debug', () => {
  const previous = enabled;
  try {
    enabled = true;
    assert.equal(api.shouldSkipMapBattle('battle'), false);
    debugState.skipMapBattles = true;
    assert.equal(api.shouldSkipMapBattle('battle'), true);
    for (const kind of ['event', 'boss', 'trap', 'gate', 'rest']) assert.equal(api.shouldSkipMapBattle(kind), false);
    enabled = false;
    assert.equal(api.shouldSkipMapBattle('battle'), false);
    assert.doesNotThrow(() => api.appendMapDebugButtons(null, null, null, null));
  } finally { enabled = previous; debugState.skipMapBattles = false; }
});

test('map debug player edits sync the run without a battle, keep the map HP floor and clean up on dismissal', () => {
  const previous = enabled;
  try {
    enabled = true;
    const {MapEffects} = deps;
    const state = deps.createInitialRunState();
    const effects = new MapEffects(state), page = new EventEmitter();
    let updates = 0, cleaned = 0;
    page.active = true;
    page.getData = key => key === 'debugCleanup' ? () => cleaned++ : undefined;
    const panel = api.mapPlayerPanel({}, page, () => {}, effects, () => updates++);
    assert.equal(updates, 0);
    assert.equal(state.edgingProgress, undefined);
    panel.player.hp = 0;
    panel.player.addStatus('TurnedOn', 1);
    api.setPlayerEpFloorForDebug(panel, 4);
    panel.edgingProgress.releases = 7;
    panel.player.epDamageByPart.V = 81;
    panel.updateHud();
    const restored = new MapEffects(state).player;
    assert.equal(restored.hp, 1);
    assert.equal(restored.ep, 4);
    assert.equal(state.playerEpReserveValue, 4);
    assert.equal(restored.epDamageByPart.V, 81);
    assert.ok(restored.hasStatus('TurnedOn'));
    assert.equal(state.edgingProgress.releases, 7);
    assert.equal(updates, 1);
    page.emit('destroy');
    assert.equal(cleaned, 1);
    page.active = false;
    panel.updateHud();
    assert.equal(updates, 1);
  } finally { enabled = previous; }
});

test('map bars share single/double click rules, sync the run and block delayed edits behind a menu', t => {
  const previous = enabled;
  t.after(() => {enabled = previous;});
  t.mock.timers.enable({apis:['setTimeout']});
  const run = deps.createInitialRunState(), effects = new deps.MapEffects(run);
  const scene = {input:new EventEmitter(),events:new EventEmitter()};
  const bar = () => ({width:190,visible:true,input:{localX:0}});
  const bars = {hpBg:bar(),epBg:bar(),hasEp:true};
  let blocked = false, updates = 0;
  const install = () => api.installMapDebugBarControls(scene,effects,bars,()=>blocked,()=>updates++);
  enabled = false;
  install();
  assert.equal(scene.input.listenerCount('gameobjectdown'),0);
  enabled = true;
  install();
  const click = (bar,x) => {
    const pointer={id:1,downTime:12,button:0};
    scene.input.emit('gameobjectdown',pointer,bar);
    bar.input.localX=x;
    scene.input.emit('gameobjectup',pointer,bar);
  };
  click(bars.hpBg,0);
  assert.equal(run.playerHp,1);
  click(bars.hpBg,95);
  assert.equal(run.playerHp,Math.ceil(effects.player.maxHp/2));
  click(bars.epBg,190);
  t.mock.timers.tick(401);
  assert.equal(run.playerEp,effects.player.effectiveMaxEp);
  click(bars.epBg,95);click(bars.epBg,95);
  assert.equal(run.playerEpReserveValue,Math.ceil(effects.player.effectiveMaxEp/2));
  assert.equal(run.playerEp,effects.player.effectiveMaxEp);
  click(bars.epBg,0);
  blocked=true;
  t.mock.timers.tick(401);
  click(bars.hpBg,0);
  assert.equal(updates,4);
  assert.equal(run.playerEp,effects.player.effectiveMaxEp);
  scene.events.emit('shutdown');
  assert.equal(scene.input.listenerCount('gameobjectdown'),0);
});

test('title debug command ends in B, A and rejects the old A, B ending', () => {
  let press;
  api.installTitleDebugSequence({ input: { keyboard: { on(event, handler) { assert.equal(event, 'keydown'); press = handler; } } } });
  const arrows = ['Up', 'Up', 'Down', 'Down', 'Left', 'Right', 'Left', 'Right'].map(dir => 'Arrow' + dir);
  for (const code of [...arrows, 'KeyA', 'KeyB', ...arrows, 'KeyB']) press({ code });
  assert.equal(debugState.enabled, false);
  press({ code: 'KeyA' });
  assert.equal(debugState.enabled, true);
});

test('STOP arms a fresh hold, while editing the stored amount simulates a consumed hold without changing EP', () => {
  let cleared = 0;
  const s = {
    ...scene(),
    playerBars: {ribbon: {clearHold: () => cleared++}},
    armEpHold() { this.epHold = {armed: true, stored: this.epHold?.stored ?? []}; },
    playerEpDamageMultiplier: parts => parts.includes('V') ? 1.75 : 1,
  };
  s.player.ep = 3;
  s.player.lastEpDamageParts = ['V', 'A'];
  assert.equal(api.heldEpTotal(s.epHold),0);
  api.armEpHoldForDebug(s);
  assert.deepEqual(s.epHold, {armed:true,stored:[]});
  api.setHeldEpForDebug(s, 123);
  assert.deepEqual(s.epHold, {armed:false,stored:[{amount:123,parts:['V','A'],multiplier:1.75}]});
  s.player.lastEpDamageParts = ['C'];
  s.playerEpDamageMultiplier = () => 3;
  api.setHeldEpForDebug(s, 22);
  assert.deepEqual(s.epHold.stored,[{amount:22,parts:['V','A'],multiplier:1.75}]);
  s.epHold.stored.push({amount:11,parts:['B'],multiplier:2});
  api.setHeldEpForDebug(s, 10);
  assert.deepEqual(s.epHold.stored,[{amount:7,parts:['V','A'],multiplier:1.75},{amount:3,parts:['B'],multiplier:2}]);
  assert.equal(api.heldEpTotal(s.epHold),10);
  api.armEpHoldForDebug(s);
  assert.deepEqual(s.epHold,{armed:true,stored:[]});
  api.setHeldEpForDebug(s,-1);
  assert.equal(s.epHold,undefined);
  assert.equal(cleared,1);
  api.setHeldEpForDebug(s,20);
  assert.deepEqual(s.epHold,{armed:false,stored:[{amount:20,parts:['C'],multiplier:3}]});
  api.setHeldEpForDebug(s,0);
  assert.equal(s.epHold,undefined);
  assert.equal(s.player.ep,3);
});

test('debug bar clicks round up, respect effective max and floor, and target the current enemy views', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const rect = () => ({ width:190, input:{localX:0}, visible:true });
  const bars = () => ({ hpBg:rect(), epBg:rect(), hasEp:true });
  const enemy = () => ({ enemy:{hp:31,maxHp:31,ep:0,maxEp:7}, bars:bars() });
  const a = enemy(), b = enemy();
  let updates = 0;
  const s = {...scene(), input:new EventEmitter(), events:new EventEmitter(), playerBars:bars(),
    playerEffectiveMaxEp:()=>20, playerEpReserveValue:12, enemyViews:[a], isModalOpen:()=>false,
    updateHud:()=>updates++};
  enabled = false;
  t.after(()=>{ enabled=true; });
  api.installDebugBarControls(s);
  assert.equal(s.input.listenerCount('gameobjectdown'),0);
  enabled = true;
  api.installDebugBarControls(s);
  const click = (bar, localX, button=0, from=bar) => {
    const pointer = {button,id:1,downTime:111};
    s.input.emit('gameobjectdown',pointer,from);
    bar.input.localX = localX;
    s.input.emit('gameobjectup',pointer,bar);
  };
  click(s.playerBars.hpBg,95);
  assert.equal(s.player.hp,Math.ceil(s.player.maxHp/2));
  click(s.playerBars.epBg,96);
  t.mock.timers.tick(401);
  assert.deepEqual([s.player.ep,s.playerEpReserveValue],[11,11]);
  click(s.playerBars.epBg,189);
  t.mock.timers.tick(401);
  assert.deepEqual([s.player.ep,s.playerEpReserveValue],[20,11]);
  click(s.playerBars.epBg,51);
  t.mock.timers.tick(200);
  assert.deepEqual([s.player.ep,s.playerEpReserveValue],[20,11]);
  click(s.playerBars.epBg,52);
  t.mock.timers.tick(401);
  assert.deepEqual([s.player.ep,s.playerEpReserveValue],[20,6]);
  click(s.playerBars.epBg,0);
  t.mock.timers.tick(401);
  assert.deepEqual([s.player.ep,s.playerEpReserveValue],[0,0]);
  click(s.playerBars.epBg,95);
  click(s.playerBars.epBg,95);
  assert.deepEqual([s.player.ep,s.playerEpReserveValue],[10,10]);
  s.enemyViews.push(b);
  click(b.bars.hpBg,95);
  click(b.bars.epBg,95);
  assert.deepEqual([a.enemy.hp,a.enemy.ep,b.enemy.hp,b.enemy.ep],[31,0,16,4]);
  click(a.bars.hpBg,10,2);
  click(a.bars.hpBg,10,0,b.bars.hpBg);
  a.bars.hasEp=false;
  click(a.bars.epBg,96);
  s.isAnimating=true;
  click(a.bars.hpBg,10);
  s.isAnimating=false;
  s.isModalOpen=()=>true;
  click(a.bars.hpBg,10);
  s.isModalOpen=()=>false;
  enabled=false;
  click(a.bars.hpBg,10);
  assert.equal(updates,8);
  enabled=true;
  click(s.playerBars.epBg,12);
  s.events.emit('shutdown');
  t.mock.timers.tick(401);
  assert.equal(updates,8);
  assert.equal(s.input.listenerCount('gameobjectdown')+s.input.listenerCount('gameobjectup'),0);
});

test('debug panel back action and primary backdrop click both go up exactly one menu level', () => {
  const visits = [];
  const scene = {
    showSettingsMenu: () => visits.push('settings'),
    createMenuShade: () => ({ on(event, handler) { assert.equal(event, 'pointerup'); this.release = handler; } }),
    add: { rectangle: () => ({ setStrokeStyle() {}, setInteractive() {} }), text: () => ({ setOrigin() {} }) },
  };
  for (const [parent, destination] of [[undefined, 'settings'], [() => visits.push('enemy'), 'enemy']]) {
    visits.length = 0;
    const { shade, back } = api.createDebugPanel(scene, '', 600, 400, parent);
    assert.equal(typeof back, 'function');
    shade.release({ button: 2 }); // The scene handles the right click once.
    shade.release({ button: 1 });
    assert.deepEqual(visits, []);
    scene.modalBack();
    shade.release({ button: 0 });
    back();
    assert.deepEqual(visits, [destination, destination, destination]);
  }
});

test('debug history deletion is scoped, survives reload, and permits another first-ending glow', async () => {
  const store = new deps.UserSettingsStore();
  const ending = 'prologueDefeat1';
  const storage = {
    raw: JSON.stringify({ version: 4, settings: { gallery: { seenConversationIds: [ending, 'anotherEvent'] } } }),
    async read() { return this.raw; }, async write(raw) { this.raw = raw; },
  };
  await store.initialize(storage);
  assert.deepEqual(store.value.gallery.clearedPrologueEndingIds, [ending]);
  store.unlockAllEvents([ending, 'anotherEvent']);
  store.unlockAllPortraits(['pose']);
  const debugSource = ts.createSourceFile('galleryHistory.ts', fs.readFileSync('src/debug/galleryHistory.ts', 'utf8'), ts.ScriptTarget.Latest, true);
  const body = debugSource.statements.find(node => node.name?.text === 'clearHistory').getText(debugSource);
  let debug = false;
  const clear = new Function('USER_SETTINGS', 'isDebugMode', ts.transpileModule(body, {}).outputText + ';return clearHistory;')(store, () => debug);
  store.update({ newGameUnlocked: true });
  const original = store.value.gallery;
  for (const kind of ['prologue', 'portraits', 'events']) clear(kind);
  assert.deepEqual(store.value.gallery, original);
  assert.equal(store.value.newGameUnlocked, true);
  debug = true;
  clear('prologue');
  assert.equal(store.value.newGameUnlocked, undefined);
  assert.deepEqual(store.value.gallery, { ...original, clearedPrologueEndingIds: [] });
  await store.flush();
  const reloaded = new deps.UserSettingsStore();
  await reloaded.initialize(storage);
  assert.deepEqual(reloaded.value.gallery, store.value.gallery);
  assert.equal(reloaded.value.newGameUnlocked, undefined);
  reloaded.markConversationSeen(ending); // Extra replay does not complete the route.
  assert.deepEqual(reloaded.value.gallery.clearedPrologueEndingIds, []);
  assert.equal(reloaded.markConversationSeen(ending, true), true);
  assert.equal(reloaded.markConversationSeen(ending, true), false);
  store.markConversationSeen(ending, true);
  store.update({ newGameUnlocked: true });
  clear('events');
  assert.deepEqual(store.value.gallery, { ...original, seenConversationIds: [], forcedEventsUnlocked: false });
  clear('portraits');
  assert.equal(store.value.newGameUnlocked, true);
  assert.deepEqual(store.value.gallery, { ...original, seenConversationIds: [], forcedEventsUnlocked: false, seenPortraitIds: [], forcedPortraitsUnlocked: false });
});

test('Shift selects forward/backward ranges, shrinks from the same anchor, and Ctrl+Shift adds ranges', () => {
  const s = selection();
  api.selectDebugStat(s, 'b', false, false);
  api.selectDebugStat(s, 'e', false, true);
  assert.deepEqual(selected(s), ['b', 'c', 'd', 'e']);
  api.selectDebugStat(s, 'c', false, true);
  assert.deepEqual(selected(s), ['b', 'c']);
  api.selectDebugStat(s, 'a', false, true);
  assert.deepEqual(selected(s), ['a', 'b']);
  api.selectDebugStat(s, 'e', true, false);
  api.selectDebugStat(s, 'f', true, true);
  assert.deepEqual(selected(s), ['a', 'b', 'e', 'f']);
  assert.equal(s.primaryId, 'f'); assert.equal(s.anchorId, 'e');
});

test('Ctrl toggles rows, plain click resets, and initial Shift selects one row', () => {
  const s = selection();
  api.selectDebugStat(s, 'c', false, true);
  assert.deepEqual(selected(s), ['c']);
  api.selectDebugStat(s, 'd', true, false);
  api.selectDebugStat(s, 'c', true, false);
  assert.deepEqual(selected(s), ['d']);
  api.selectDebugStat(s, 'a', false, false);
  assert.deepEqual(selected(s), ['a']);
});

test('all development levels update both prerequisites from config, including lowering and resetting', () => {
  const p = player(); p.orgasmCount = 37;
  for (const part of deps.EP_DAMAGE_PARTS) {
    for (const level of [5, 2, 0, 1, 3, 4]) {
      api.setSensitivityLevelForDebug(p, part, level);
      const config = deps.PART_SENSITIVITY_LEVELS[level];
      assert.equal(p.orgasmByPart[part], config?.requiredOrgasmCount ?? 0);
      assert.equal(p.epDamageByPart[part], config?.requiredEpDamage ?? 0);
      assert.equal(api.sensitivityLevelForDebug(p, part), level);
      assert.equal([...p.statuses.keys()].filter(id => id.startsWith(`${part}SensitivityLv`)).length, level > 0 ? 1 : 0);
    }
  }
  assert.equal(p.orgasmCount, 37, 'part progress must not alter the independent relic counter');
  const config = deps.PART_SENSITIVITY_LEVELS[2], saved = { ...config };
  try {
    Object.assign(config, { requiredOrgasmCount: 75, requiredEpDamage: 333, conditionMode: 'and' });
    api.setSensitivityLevelForDebug(p, 'V', 2);
    assert.equal(p.orgasmByPart.V, 75); assert.equal(p.epDamageByPart.V, 333);
  } finally { Object.assign(config, saved); }
});

test('mark toggles keep progress and combine with the normal level through Lv.6', () => {
  const p = player();
  api.setSensitivityLevelForDebug(p, 'C', 5);
  p.epDamageByPart.C += 19;
  run.playerSensitivityBonus.C = 1;
  api.syncSensitivityForDebug(p, 'C');
  assert.equal(api.sensitivityLevelForDebug(p,'C'),6);
  assert.equal(p.statuses.has('CSensitivityLv5'),false);
  run.playerSensitivityBonus.C = 0;
  api.syncSensitivityForDebug(p, 'C');
  assert.equal(api.sensitivityLevelForDebug(p,'C'),5);
  assert.equal(p.epDamageByPart.C, deps.PART_SENSITIVITY_LEVELS[5].requiredEpDamage + 19);
  assert.equal(p.statuses.has('CSensitivityLv6'),false);
});

test('debug mark preserves a direct sensitivity gain even with zero counters', () => {
  const p = player();
  api.setSensitivityLevelForDebug(p, 'V', 0);
  p.addStatus('VSensitivityLv1');
  for (const mark of [1, 0]) {
    run.playerSensitivityBonus.V = mark;
    api.syncSensitivityForDebug(p, 'V', 1);
    assert.equal(api.sensitivityLevelForDebug(p, 'V'), 1 + mark);
    assert.equal(p.epDamageByPart.V, 0);
    assert.equal(p.orgasmByPart.V, 0);
  }
});

test('machine mark toggles one rank, including the floor and both ways to reach MAX', () => {
  const ids = ['KeepingItTogether', 'Horny', 'InHeat', 'Frustrated', 'DesperateToCum'];
  for (const [rank, id] of ids.entries()) {
    const s = scene(), updates = [], labels = [];
    s.player.statuses = new Map([[id, 1], ['Focused', 2]]);
    s.statusLabels = { add: (_, effect) => labels.push(effect) };
    s.playerStatusIcons = {};
    s.statusIconViews = new Map([[s.playerStatusIcons, new Map([[id, {
      getData(key) { assert.equal(key, 'updateStacks'); return (...args) => updates.push(args); }
    }]])]]);
    const higher = ids[Math.min(rank + 1, ids.length - 1)];
    for (const marked of [true, false]) {
      api.toggleArousalMarkForDebug(s);
      assert.equal(s.player.arousalMark, marked);
      assert.equal(run.playerArousalMark, marked);
      assert.deepEqual(ids.filter(status => s.player.hasStatus(status)), [marked ? higher : id]);
      assert.equal(s.player.statuses.get('Focused'), 2);
    }
    assert.deepEqual(labels, id === higher ? [] : [higher]);
    assert.deepEqual(updates, id === higher ? [[1, true], [1, false]] : []);
  }
});

test('machine mark from a save can be removed after clearing higher levels', () => {
  const s = scene();
  s.player.arousalMark = run.playerArousalMark = true;
  s.player.statuses = new Map([['InHeat', 1]]);
  s.player.consumeStatus('InHeat');
  assert.ok(s.player.hasStatus('Horny'));
  api.toggleArousalMarkForDebug(s);
  assert.deepEqual([...s.player.statuses], [['KeepingItTogether', 1]]);
  assert.equal(run.playerArousalMark, false);
});

test('strong preset sets both current/max HP and energy and updates HUD once', () => {
  const s = scene(); let updates = 0; s.updateHud = () => updates++;
  api.applyStrongDebugPreset(s);
  assert.deepEqual([s.player.hp, s.player.maxHp, s.player.energy, s.player.maxEnergy], [1000, 1000, 20, 20]);
  assert.equal(updates, 1);
  s.player.startTurn(); assert.equal(s.player.energy, 20);
});

test('sensitivity preset sets every part, replaces lower arousal statuses, and is idempotent', () => {
  const s = scene(); s.player.addStatus('Horny'); s.player.addStatus('InHeat'); s.player.addStatus('Focused');
  api.applySensitivityDebugPreset(s); api.applySensitivityDebugPreset(s);
  for (const part of deps.EP_DAMAGE_PARTS) {
    assert.equal(api.sensitivityLevelForDebug(s.player, part), 5);
    assert.equal(s.player.orgasmByPart[part], deps.PART_SENSITIVITY_LEVELS[5].requiredOrgasmCount);
    assert.equal(s.player.epDamageByPart[part], deps.PART_SENSITIVITY_LEVELS[5].requiredEpDamage);
  }
  assert.equal(s.player.orgasmCount, 1200);
  assert.equal(s.player.statuses.get('DesperateToCum'), 1);
  assert.equal(s.player.hasStatus('Horny'), false); assert.equal(s.player.hasStatus('InHeat'), false);
  assert.equal(s.player.hasStatus('Focused'), true);
});

test('full relics includes newly defined relics, updates run ownership, and rebuilds once without duplicates', () => {
  const s = scene(); let reindexes = 0, rebuilds = 0;
  s.indexPlayerRelics = () => reindexes++; s.createRelicHud = () => rebuilds++;
  const first = s.player.relicIds[0];
  deps.RELIC_DEFINITIONS.testNewRelic = { id: 'testNewRelic' };
  try {
    api.addAllRelicsForDebug(s); api.addAllRelicsForDebug(s);
    const expected = Object.values(deps.RELIC_DEFINITIONS).map(r => r.id).sort();
    assert.deepEqual([...s.player.relicIds].sort(), expected);
    assert.deepEqual([...run.relicIds].sort(), expected);
    assert.equal(s.player.relicIds[0], first, 'keep the existing ownership order');
    assert.equal(reindexes, 2); assert.equal(rebuilds, 2);
  } finally { delete deps.RELIC_DEFINITIONS.testNewRelic; run.relicIds = []; }
});

test('presets cannot mutate state when debug mode is disabled', () => {
  const s = scene(), before = JSON.stringify(s.player);
  enabled = false;
  try {
    api.applyStrongDebugPreset(s); api.applySensitivityDebugPreset(s); api.addAllRelicsForDebug(s);
    assert.equal(JSON.stringify(s.player), before);
  } finally { enabled = true; }
});

test('Ctrl+Z is debug-only, runs before Z confirmation and detaches on restart',()=>{
  let top, rewinds=0, blocked=0;
  const s={game:{scene:{getScenes:()=>[top]}},events:new EventEmitter(),rewindTurn:()=>rewinds++};
  top=s;
  const press=overrides=>keys.emit('keydown',{code:'KeyZ',ctrlKey:true,preventDefault(){},
    stopImmediatePropagation(){blocked++;},...overrides});
  enabled=false;
  api.installDebugTurnRewind(s);press();
  assert.equal(keys.listenerCount('keydown'),0);
  enabled=true;
  api.installDebugTurnRewind(s);
  press({ctrlKey:false});press({shiftKey:true});press({code:'KeyX'});
  top={};press();top=s;
  assert.equal(blocked,0);
  press();press({repeat:true});
  assert.equal(rewinds,1);assert.equal(blocked,2);
  s.events.emit('shutdown');press();
  assert.equal(keys.listenerCount('keydown'),0);
  assert.equal(rewinds,1);
});

test('debug edging rows edit independent live run counters before the next battle event', () => {
  const progress = {holds: 8, releases: 2, cardHolds: 1};
  const [releases, byCard] = api.edgingStatRows(progress);
  assert.deepEqual([releases.value(), byCard.value()], [2, 1]);
  releases.set(-1);
  assert.equal(releases.value(), 0);
  releases.set(4);
  byCard.set(3);
  assert.deepEqual(progress, {holds: 8, releases: 4, cardHolds: 3});
  const statuses = new Map();
  assert.equal(deps.recordEdging(progress, statuses, 'release'), 'EdgingAddiction1');
  assert.equal(releases.value(), 5);
  statuses.set('EdgingAddiction1', 1);
  assert.equal(deps.recordEdging(progress, statuses, 'cardHold'), 'EdgingAddiction2');
  assert.equal(byCard.value(), 4);
  assert.equal(releases.value(), 5);
});
