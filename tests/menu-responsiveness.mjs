import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { EventEmitter } from 'node:events';

function source(file) { return ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true); }
function compile(code, deps) {
  const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
  return new Function(...Object.keys(deps), js)(...Object.values(deps));
}
function harness(file, name, members, deps = {}) {
  deps = { logical: value => value, ...deps };
  deps = { playSe() {}, ...deps };
  const ast = source(file), cls = ast.statements.find(n => ts.isClassDeclaration(n) && n.name.text === name);
  return compile(`class Harness { ${cls.members.filter(n => members.includes(n.name?.getText(ast))).map(n => n.getText(ast)).join('\n')} }; return new Harness();`, deps);
}
const Phaser = { Scenes: { Events: { RENDER: 'render', RESUME: 'resume', SHUTDOWN: 'shutdown' } }, Loader: { Events: { COMPLETE: 'complete' } } };

// Opening save must not await the screenshot's image decoding. Capture the source
// render first, then allow the destination to appear with its preview still pending.
const saveAst = source('src/scenes/SaveLoadScene.ts');
const saveActions = saveAst.statements.filter(n => ts.isFunctionDeclaration(n)
  && ['openSaveLoad','launchSaveLoad','saveMenuActions'].includes(n.name?.text)).map(n => n.getText(saveAst).replace('export ', '')).join('\n');
let resolvePreview, launchData;
const events = new EventEmitter(), sourceEvents = new EventEmitter();
const {openSaveLoad,saveMenuActions} = compile(saveActions + ';return {openSaveLoad,saveMenuActions};', {
  navigate: (_scene, show, dest) => { assert.equal(dest,'SaveLoadScene'); show(); },
  captureSavePreview: () => new Promise(resolve => { resolvePreview = resolve; }),
});
let paused = false;
const scene = { sys: { isActive: () => true }, events: sourceEvents, game: { events },
  scene: { key: 'BattleScene', launch: (_key, data) => { launchData = data; }, pause: () => { paused = true; } } };
openSaveLoad(scene, { mode: 'save' }); assert.equal(launchData, undefined);
events.emit('postrender'); assert.equal(paused, true); assert.equal(launchData.sourceScene, 'BattleScene');
resolvePreview('snapshot'); assert.equal(await launchData.previewPending, 'snapshot');
launchData = undefined;
openSaveLoad(scene, { mode: 'body' }); assert.equal(launchData.mode, 'body');

// The launcher removes settings before capture. Back restores it only when
// the original scene resumes, not while a confirmation dialog is dismissed.
for (const mode of ['save','saveQuit','load']) {
  const flow = [];
  const menu = saveMenuActions(scene, () => flow.push('hide'), () => flow.push('settings'));
  menu[mode]();
  if (mode !== 'load') events.emit('postrender');
  assert.deepEqual(flow, ['hide']);
  assert.equal(launchData.exitAfterSave, mode === 'saveQuit');
  const browser = harness('src/scenes/SaveLoadScene.ts','SaveLoadScene',['close'], {navigate: (_scene, back) => back()});
  Object.assign(browser, launchData, {dialog:{destroy(){}}, scene:{
    stop:()=>flow.push('stop'), isPaused:()=>true, get:()=>scene, resume:()=>flow.push('resume'),
  }});
  browser.close();
  assert.deepEqual(flow,['hide']);
  browser.close();
  assert.deepEqual(flow,['hide','stop','resume']);
  sourceEvents.emit('resume'); sourceEvents.emit('resume');
  assert.deepEqual(flow,['hide','stop','resume','settings']);
}

// Only visible slots are queued. A page switch during loading must update the
// new page without rebuilding its frame/buttons or waiting on unrelated images.
const saves = harness('src/scenes/SaveLoadScene.ts', 'SaveLoadScene', ['queuePagePreviewImages'], {
  slotCover: () => undefined, // Ordinary slots use the stored screenshot.
  Phaser, RUN_SAVE_PAGE_SIZE: 10, RUN_SAVES: { get: slot => ({ slot, preview: { image: `image-${slot}` } }) },
});
const loader = new EventEmitter(); let loading = false; const loaded = new Set(), queued = [], updates = [];
Object.assign(loader, { isLoading: () => loading, image: (key, url) => queued.push([key, url]), start: () => { loading = true; } });
Object.assign(saves, { page: 0, load: loader, events: new EventEmitter(), sys: { isActive: () => true, isPaused: () => false },
  textures: { exists: key => loaded.has(key) }, failedPreviewKeys: new Set(), ownedPreviewKeys: new Set(),
  previewTextureKey: slot => `key-${slot}`, previewViews: new Map(), addSlotPreview: (_view, slot) => updates.push(slot.slot),
});
saves.queuePagePreviewImages(); assert.equal(queued.length, 10); assert.equal(queued.at(-1)[1], 'image-9');
saves.page = 2; saves.previewViews.set(20, { active: true, removeAll() {} });
saves.queuePagePreviewImages(); assert.equal(queued.length, 10);
for (const [key] of queued) loaded.add(key); loading = false; loader.emit('complete');
assert.deepEqual(updates, [20]); assert.equal(queued.length, 20); assert.equal(queued.at(-1)[1], 'image-29');
for (const [key] of queued) loaded.add(key); loading = false; loader.emit('complete');
assert.equal(queued.length, 20, 'completed previews cannot loop/reload');

// Save availability updates only on relevant state changes, including cards that
// finish while settings is already open. Disabled buttons are not recreated.
// Settings stays behind the pile browser until the browser closes.
{
  const scene = harness('src/scenes/BattleScene.ts', 'BattleScene', ['createSettingsButton'], {
    settingsButton: (scene, text, open, id, enabled) => ({ root: { setDepth() {} }, bg: { enabled } }),
  });
  scene.uiText = en => en;
  scene.createSettingsButton();
  const { enabled } = scene.settingsButtonBg;
  assert.equal(enabled(), true);
  scene.pileOverlay = { visible: true };
  assert.equal(enabled(), false);
  scene.pileOverlay.visible = false;
  assert.equal(enabled(), true);
  scene.cardTactics = {};
  assert.equal(enabled(), false);
}

const battle = harness('src/scenes/BattleScene.ts', 'BattleScene', [
  '_isAnimating', 'isAnimating', '_handInputLocked', 'handInputLocked', '_isPlayerTurn', 'isPlayerTurn', '_isGameOver', 'isGameOver',
  'comboActions', 'queuedCards', 'refreshSaveMenuAvailability', 'canCaptureBattleSave',
]);
const states = []; battle.saveMenuButtons = [{ active: true, getData: () => enabled => states.push(enabled) }];
battle.isPlayerTurn = true; battle.isAnimating = true; battle.handInputLocked = true;
battle.isAnimating = false; assert.equal(states.at(-1), false);
battle.handInputLocked = false; assert.equal(states.at(-1), true);
const count = states.length; battle.handInputLocked = false; assert.equal(states.length, count);
battle.isGameOver = true; assert.equal(states.at(-1), false);

// Buffer real hand instances and their original targets, including across modal choices.
const queueSounds = [];
const inputQueue = harness('src/scenes/BattleScene.ts', 'BattleScene', [
  'queuedCards', 'canRequestBattleAction', 'canRequestCard', 'requestCard', 'requestEndTurn',
  'processRequestedActions', 'update', 'refreshQueuedCardBadges',
], {playSe: sound => queueSounds.push(sound)});
const enemies = [{}, {}], played = [];
const hand = ['first', 'second', 'third'].map(uid => ({ uid, definition: { cost: 1, effects: [{ target: 'selectedEnemy' }] } }));
const views = hand.map(card => ({ card, ready: true, queueBadge: {
  setText(text) { this.text = text; return this; }, setVisible(value) { this.visible = value; },
} }));
Object.assign(inputQueue, { isPlayerTurn: true, canEndTurn: true, isAnimating: true,
  cardViews: new Map(views.map(view => [view.card.uid, view])), deck: { hand }, exitingCardUids: new Set(),
  player: { energy: 2 }, enemies, enemy: enemies[0], isModalOpen() { return this.modal; },
  cardPlayBlockReason() {}, isHandCardReady: view => view.ready, targetsEnemy: () => true,
  cardPrimaryTargetEnemy: (_definition, selected) => selected, refreshSaveMenuAvailability() {},
  setEndTurnEnabled() {}, refreshHandCardUsability() {}, endTurn() { played.push('end'); },
  playCard(card, _container, _hit, selected) { played.push([card.uid, selected]); this.isAnimating = true; return true; },
});
inputQueue.requestCard(views[0]);
inputQueue.requestCard(views[0]);
assert.equal(inputQueue.queuedCards.length, 0);
assert.deepEqual(queueSounds, ['queueCard','unqueueCard']);
inputQueue.requestCard(views[0]);
inputQueue.requestCard(views[2]);
inputQueue.enemy = enemies[1]; inputQueue.requestCard(views[1]);
assert.deepEqual(views.map(view => view.queueBadge.text), ['1','3','2']);
inputQueue.requestEndTurn(); assert.equal(inputQueue.endTurnQueued, true);
inputQueue.requestCard(views[2]); // Cancel the middle card while End Turn is pending.
assert.equal(views[2].queueBadge.visible, false);
assert.equal(queueSounds.at(-1), 'unqueueCard');
assert.deepEqual(views.slice(0,2).map(view => view.queueBadge.text), ['1','2']);
assert.equal(inputQueue.endTurnQueued, true);
inputQueue.requestCard(views[2]); assert.equal(inputQueue.queuedCards.length, 2);
inputQueue.requestEndTurn(); assert.equal(inputQueue.endTurnQueued, false);
inputQueue.requestEndTurn(); inputQueue.update(); assert.deepEqual(played, []);
inputQueue.modal = true; inputQueue.isAnimating = false; inputQueue.update(); assert.deepEqual(played, []);
inputQueue.modal = false; inputQueue.update(); assert.deepEqual(played, [['first', enemies[0]]]);
assert.equal(views[1].queueBadge.text, '1');
inputQueue.isAnimating = false; inputQueue.update();
inputQueue.isAnimating = false; inputQueue.update();
assert.deepEqual(played, [['first', enemies[0]], ['second', enemies[1]], 'end']);
inputQueue.isAnimating = true;
inputQueue.requestCard(views[0]); inputQueue.requestCard(views[1]); inputQueue.requestEndTurn();
enemies[1].isDefeated = true; inputQueue.isAnimating = false; inputQueue.update();
assert.equal(inputQueue.queuedCards.length, 0); assert.equal(inputQueue.endTurnQueued, false);
assert.ok(views.every(view => !view.queueBadge.visible)); assert.equal(played.length, 3);
// Use the actual execution guards after a reservation. Energy or occupancy can change
// before the card gets to the front of the queue.
const executeCard = harness('src/scenes/BattleScene.ts', 'BattleScene', ['playCard']).playCard;
inputQueue.playCard = executeCard;
const rejections = [];
inputQueue.rejectCardPlay = (_container, reason) => rejections.push(reason);
enemies[1].isDefeated = false;
for (const reason of ['energy', 'condition']) {
  inputQueue.isAnimating = true; inputQueue.enemy = enemies[0]; inputQueue.player.energy = 2;
  inputQueue.cardPlayBlockReason = () => undefined;
  inputQueue.requestCard(views[0]); inputQueue.requestCard(views[1]); inputQueue.requestEndTurn();
  inputQueue.enemy = enemies[1];
  if (reason === 'energy') inputQueue.player.energy = 0;
  else inputQueue.cardPlayBlockReason = (_definition, _card, selected) => selected === enemies[0] ? 'condition' : undefined;
  inputQueue.isAnimating = false; inputQueue.update();
  assert.equal(rejections.at(-1), reason); assert.equal(inputQueue.queuedCards.length, 0);
  assert.equal(inputQueue.endTurnQueued, false); assert.equal(played.length, 3);
}

// While cancelling End Turn under the pointer, only the revealed part gets hover orange.
const brush = JSON.parse(fs.readFileSync('assets/ui/end-turn-brush.json', 'utf8'));
const strokes = [];
const paint = harness('src/ui/endTurnPaint.ts', 'EndTurnPaint', ['paint'], {
  layout: brush, lastFrame: brush.frames - 1,
  drawCrayon: (_scene, _ctx, _shape, color, fraction) => strokes.push([color, fraction]),
});
Object.assign(paint, { surface: { context: { canvas: brush, clearRect() {} }, refresh() {} }, enabled: true, hovered: true,
  fromEnabled: false, toEnabled: true, cursor: { fraction: 0 } });
paint.paint();
assert.deepEqual(strokes[0], [brush.colors.disabled, 1]);
paint.cursor.fraction = 1; paint.paint();
assert.deepEqual(strokes.at(-1), [brush.colors.hover, 1]);

// Releasing over the log after dragging can also dispatch the panel's click.
const logSettings = { value: {}, update(patch) { Object.assign(this.value, patch); } };
const logPaperSource = fs.readFileSync('src/ui/battleLogPaper.ts', 'utf8').replace(/^import .*;\r?$/gm, '');
const revealSource = fs.readFileSync('src/ui/tipReveal.ts', 'utf8');
const logMath = { Math: { Clamp: (value, min, max) => Math.min(max, Math.max(min, value)) } };
let rollEnds;
const canvasContext = new Proxy({
  createLinearGradient: () => ({addColorStop() {}}),
  fill(path) { if (path?.ends.length) rollEnds = path.ends; },
}, {
  get: (target, key) => target[key] ?? (() => {}),
});
const canvas = () => ({getContext: () => canvasContext});
const BattleLogPaper = compile((revealSource + logPaperSource).replace(/^export /gm, '') + ';return BattleLogPaper;', {
  document: { createElement: canvas }, Path2D: class {
    ends = [];
    moveTo(x, y) { this.start = {x, y}; }
    lineTo() {} closePath() {} quadraticCurveTo() {}
    ellipse(x, y, rx, ry) { this.ends.push({x, y, rx, ry}); }
  }, Phaser: logMath,
});
const log = harness('src/scenes/BattleScene.ts', 'BattleScene', [
  'logLayout', 'logMeasurements', 'logScrollOffset', 'createBattleLogPanel', 'renderBattleLog',
  'maxBattleLogScrollOffset', 'pushBattleLog', 'closeLogHistoryMode', 'battleLogEnd', 'battleLogScrollbarTravel', 'logLineAlpha',
], {
  onPrimaryClick: (obj, fn) => obj.on('click', fn), setPunctuationAwareWordWrap() {}, GAME_FONT: '', RUN_STATE: {},
  SETTINGS_STATE: { language: 'ja' },
  USER_SETTINGS: logSettings, RELIC_HUD_LAYOUT: { y: 24, iconSize: 34 },
  Phaser: logMath, BattleLogPaper,
});
const widget = () => Object.assign(new EventEmitter(), {
  setInteractive(options) { this.input = options; }, setOrigin() {}, setStrokeStyle() {}, setDepth() {}, setFillStyle() {},
  setSize(width, height) { Object.assign(this, { width, height }); },
  setSizeToFrame() { return this; }, setDisplaySize(width, height) { this.displayWidth = width; this.displayHeight = height; return this; },
  setCrop(...args) { this.crop = args; },
  setVisible(value) { this.visible = value; return this; }, setY(y) { this.y = y; },
  style: {}, data: {}, paints: 0,
  setText(value) { if (value !== this.text) this.paints++; this.text = value; this.height = value.split('\n').length * 20; },
  setFontStyle() {}, setScale() {}, setData(k,v) {this.data[k]=v;}, getData(k){return this.data[k];},
  setAlpha(alpha) { this.alpha = alpha; }, setColor(c) {this.paints++;this.style.color=c;},
});
let refreshCount = 0, paperUploads = 0, wipe;
Object.assign(log, { add: { rectangle: (_x, _y, width, height) => Object.assign(widget(), {width, height}), text: widget,
  image: (x, y) => Object.assign(widget(), {x, y, setOrigin() { return this; }}), container: (x,y) => ({ x,y,setDepth() {} }) },
  textures: { createCanvas: key => ({ key, canvas: canvas(), context: canvasContext, refresh() {
    refreshCount++;
    if (!key.endsWith('-edge')) paperUploads++;
  } }) },
  input: Object.assign(new EventEmitter(), { setDraggable() {} }), battleLogs: Array.from({ length: 40 }, (_, id) => ({ id, text: String(id) })),
  tweens: { killTweensOf() {}, addCounter(config) { wipe = config; return {remove() {}}; } },
  logColor() {return '#fff';}, formatBattleLogEntry: entry => entry.text, nextBattleLogId: 40 });
log.createBattleLogPanel();
log.logHitArea.emit('click', {});
assert.equal(wipe.duration, 220);
const advanceWipe = value => wipe.onUpdate({getValue: () => value});
advanceWipe(0.4);
const lowerFocus = log.logPaper.focusAt(200);
assert.ok(lowerFocus > log.logPaper.focusAt(10));
log.closeLogHistoryMode();
assert.equal(wipe.duration, 120);
assert.equal(log.logPaper.focusAt(200), Math.fround(lowerFocus), 'reversing the wipe preserves the currently visible focus');
advanceWipe(1);
log.logHitArea.emit('click', {});
advanceWipe(1);
const settledRefreshCount = refreshCount;
log.renderBattleLog();
assert.equal(refreshCount, settledRefreshCount, 'refreshing log text does not repaint the paper');
const offset = 18, maxOffset = log.maxBattleLogScrollOffset(), travel = 290;
const thumbTop = 10 + travel * (1 - offset / maxOffset);
log.logScrollOffset = offset;
for (const grabY of [0, 19, 37]) {
  const drag = dy => log.logScrollbar.emit('drag', { y: 150 + thumbTop + grabY + dy, leftButtonDown: () => true }, 0, thumbTop + dy);
  drag(0); assert.equal(log.logScrollOffset, offset, 'grabbing anywhere on the thumb preserves its position');
  drag(-travel / maxOffset); assert.equal(log.logScrollOffset, offset + 1);
  drag(travel / maxOffset); assert.equal(log.logScrollOffset, offset - 1);
  drag(0);
}
log.logHitArea.emit('click', {}); assert.equal(log.logScrollOffset, offset);
log.pushBattleLog('system', 'new'); assert.equal(log.logScrollOffset, offset + 1);
log.input.emit('pointerdown', { button: 0, x: 0, y: 0 });
assert.equal(log.logScrollOffset, 0); assert.equal(log.logHistoryMode, false);

// The oldest page starts at the first real line, accounting for multiline entries and spacers.
const oldest = { text: 'first\nsecond' };
log.battleLogs = [{ spacing: 2 }, { text: ' ' }, oldest, { spacing: 1 },
  ...Array.from({ length: 25 }, (_, i) => ({ text: String(i) }))];
log.logHitArea.emit('click', {});
log.logScrollbar.emit('drag', { leftButtonDown: () => true }, 0, -100);
assert.equal(log.logScrollOffset, 14); // 40px + 20px spacer + 11 × (20px + 4px) = 324px
const assertOldestAtTop = () => {
  const visible = log.logTextObjects.filter(text => text.visible && text.text.trim());
  assert.equal(visible[0].text, oldest.text);
  assert.equal(visible[0].y, log.logLayout.topPadding);
};
assertOldestAtTop();
log.input.emit('wheel', {}, [], 0, -100);
assert.equal(log.logScrollOffset, 14);
assertOldestAtTop();
log.battleLogs.splice(-14);
log.renderBattleLog();
assert.equal(log.logScrollbar.visible, false, 'an exactly fitting history cannot scroll');
log.input.emit('wheel', {}, [], 0, -100);
assert.equal(log.logScrollOffset, 0);
log.battleLogs = [{ text: 'only' }];
log.renderBattleLog();
assert.equal(log.logScrollbar.visible, false);

const line = value => log.logTextObjects.find(text => text.visible && text.text === value);
const originalY = line('only').y;
const originalLine = line('only'), originalPaints = originalLine.paints;
log.renderBattleLog();
assert.equal(originalLine.paints,originalPaints);
log.pushBattleLog('system', '', 0.5);
assert.equal(line('only').y, originalY);
log.pushBattleLog('system', 'next');
assert.equal(line('next').y, originalY);
assert.equal(line('only'),originalLine);
assert.equal(originalLine.paints,originalPaints,'moving an existing log entry must reuse its texture');
assert.equal(line('next').y - line('only').y, 20 + 4 + 10);

const edge = log.logResizeHandle;
assert.equal(edge.input.cursor, 'ns-resize');
const roll = log.logPaper.topEdge;
assert.ok(roll.x < 0 && roll.x + roll.displayWidth > log.logHitArea.width);
assert.equal(edge.width, roll.displayWidth, 'the overhanging ends also accept drags');
const defaultJoin = log.logPaper.topFill.start.y;
const dragTop = to => {
  const image = log.logPaper.image;
  const originalScaleHeight = image.displayHeight;
  const stockTop = log.logPanel.y + image.y;
  const uploadsBefore = paperUploads;
  const downY = log.logPanel.y + 4;
  edge.emit('pointerdown', { button: 0, y: downY });
  edge.emit('drag', { leftButtonDown: () => true, downY, y: to + 4 });
  assert.equal(log.logPanel.y + image.y, stockTop, 'each grain remains at the same screen position');
  assert.equal(image.displayHeight, originalScaleHeight, 'resizing crops without rescaling');
  const [, cropY, , cropHeight] = image.crop;
  assert.equal(stockTop + cropY / 2, log.logPanel.y + roll.y + roll.displayHeight);
  assert.equal(stockTop + (cropY + cropHeight) / 2, 498);
  const beforeRelease = refreshCount;
  edge.emit('dragend');
  assert.equal(log.logPanel.y + log.logHitArea.height, 498);
  assert.equal(refreshCount, beforeRelease, 'release does not replace or repaint the pattern');
  assert.equal(paperUploads, uploadsBefore, 'dragging refreshes only the narrow top strip');
};
log.battleLogs = Array.from({ length: 60 }, (_, i) => ({ text: String(i) }));
dragTop(600);
const [rollEnd, leftEnd] = rollEnds;
assert.deepEqual(leftEnd, { ...rollEnd, x: roll.displayWidth - rollEnd.x }, 'both ends use mirrored outlines');
assert.equal(rollEnd.ry * 2, 12, 'fully wound diameter is 1.5 times the previous 8px');
assert.ok(rollEnd.x + rollEnd.rx + 0.375 < roll.displayWidth, 'the right curl and its stroke fit inside the texture');
assert.ok(rollEnd.y - rollEnd.ry - 1.2 - 0.375 > 0, 'the crest of the curved upper edge fits inside the texture');
assert.equal(roll.y + rollEnd.y + rollEnd.ry, log.logLayout.topPadding, 'extra winding grows away from the text');
assert.ok(log.logPaper.topFill.start.y > defaultJoin, 'shortening the sheet winds a thicker roll');
assert.equal(log.logTextObjects.filter(t => t.visible).length, 3);
assert.equal(logSettings.value.battleLogHeight, log.logHitArea.height);
log.pushBattleLog('system', 'a\nb\nc\nd\ne');
const wrapped = line('a\nb\nc\nd\ne');
assert.equal(wrapped.y + wrapped.height, log.logHitArea.height - log.logLayout.bottomMargin);
assert.equal(wrapped.y + wrapped.crop[1], log.logLayout.topPadding);
log.battleLogs.pop();
log.renderBattleLog();
log.input.emit('pointerdown', { button: 0, x: 0, y: 0 });
advanceWipe(1);
assert.equal(edge.visible, false);
assert.equal(line('57').alpha, 0.35);
log.logHitArea.emit('click', {});
dragTop(-100);
assert.equal(rollEnds[0].ry * 2, 5.2, 'fully extended roll keeps its original diameter');
const [rightTip, leftTip] = rollEnds;
assert.equal(roll.x + leftTip.x, 0);
assert.equal(roll.x + rightTip.x, log.logHitArea.width);
assert.ok(roll.x + leftTip.x - leftTip.rx < 0 && roll.x + rightTip.x + rightTip.rx > log.logHitArea.width,
  'even the thinnest roll protrudes past both sides of the log');
assert.ok(log.logPaper.topFill.start.y < defaultJoin, 'extending the sheet unwinds the roll');
log.input.emit('pointerdown', { button: 0, x: log.logPanel.x + log.logHitArea.width + 1, y: log.logPanel.y + 6 });
assert.equal(log.logHistoryMode, true, 'grabbing the protruding right end keeps the log active');
assert.ok(log.logPanel.y > 24 + 34 / 2);
assert.ok(log.logTextObjects.filter(t => t.visible).length > 16);
log.logScrollOffset = 4;
log.renderBattleLog();
const anchoredY = line('55').y;
log.pushBattleLog('system', '', 0.5);
assert.equal(log.logScrollOffset, 4);
log.pushBattleLog('system', 'new');
assert.equal(log.logScrollOffset, 6);
assert.equal(line('55').y, anchoredY);
for (const upTime of [1000, 1200]) {
  edge.emit('pointerdown', { button: 0, y: log.logPanel.y + 4 });
  edge.emit('click', { x: 310, y: log.logPanel.y + 4, upTime });
}
assert.equal(log.logPanel.y, 150);
assert.equal(log.logHitArea.height, 348);
assert.equal(logSettings.value.battleLogHeight, undefined);

// Event pagination only reads current thumbnails, not the entire gallery.
const gallery = Array.from({ length: 14 }, (_, i) => ({ conversationId: `event-${i}`, thumbnail: `thumb-${i}` }));
const frameSource = source('src/ui/memoryFrame.ts');
const frameCode = frameSource.statements.find(n => n.name?.text === 'addMemoryFrame').getText(frameSource);
const addMemoryFrame = compile(frameCode.replace('export ', '') + '; return addMemoryFrame;', { referenceWidth: 1584, pinkKey: 'pink' });
const extra = harness('src/scenes/ExtraScene.ts', 'ExtraScene', ['currentEventPage', 'loadEventThumbnails', 'renderEventPreview'], {
  EVENT_PAGE_SIZE: 6, galleryEvents: () => gallery, EVENT_PREVIEW: { width: 320, height: 180 },
  addMemoryFrame, fitBackground() {}, localize: text => text,
});
let assets, refreshes = 0;
Object.assign(extra, { eventPage: 1, renderRequest: 3, tab: 'events', sys: { isActive: () => true },
  textures: { exists: () => false }, eventThumbnailAsset: textureKey => ({ textureKey }),
  eventFrameAsset: () => ({ textureKey: 'shared-frame' }),
  loadGallerySprites: async definitions => { assets = definitions; return true; },
  eventPreviewRefresh: new Map([['event-6', () => refreshes++]]),
});
await extra.loadEventThumbnails();
assert.deepEqual(assets.map(a => a.textureKey), [...gallery.slice(6, 12).map(e => e.thumbnail), 'shared-frame']);
assert.equal(refreshes, 1);

// Only the central image area fits the thumbnail. The outer ink stays visible on both sides.
const layers = [];
const previewRoot = { scene: extra, removeAll() { layers.length = 0; }, add(layer) { layers.push(layer); } };
Object.assign(extra, { textures: { exists: () => true }, style: () => ({}), add: {
  rectangle: () => ({ key: 'shade' }),
  text: () => ({ key: 'condition', setOrigin() { return this; } }),
  image: (x, y, key) => ({
    x, y, key, width: 1830, height: 1133,
    setOrigin(origin) { this.origin = origin; return this; },
    setScale(scale, scaleY = scale) { this.scale = scale; this.scaleY = scaleY; return this; },
    setTint() { return this; }, setAlpha() { return this; },
  }),
} });
for (const unlocked of [true, false]) {
  extra.renderEventPreview(previewRoot, gallery[6], unlocked);
  assert.deepEqual(layers.map(layer => layer.key), unlocked
    ? ['shade', 'thumb-6', 'shared-frame']
    : ['shade', 'thumb-6', 'shade', 'shared-frame', 'condition']);
  const border = layers.find(layer => layer.key === 'shared-frame');
  assert.deepEqual([border.x, border.y, border.origin], [0, 0, 0.5]);
  assert.equal(border.scale, 320 / 1584);
  assert.equal(border.scaleY, border.scale);
}

// Both defeat lists reuse the tinted alpha mask, even after the image loader refreshes.
{
  let copies=0;
  const context = { drawImage(){}, fillRect(){} };
  const scene = { add: extra.add, textures: {
    exists:key=>key==='shared-frame'||copies>0,
    get:()=>({getSourceImage:()=>({width:1830,height:1133})}),
    createCanvas:()=>({context,refresh(){copies++;}}),
  }};
  const frames=[];
  for (let i=0;i<2;i++) addMemoryFrame({scene,add:frame=>frames.push(frame)},'shared-frame',0,-39,210,true);
  assert.equal(copies,1);
  assert.equal(context.globalCompositeOperation,'source-in');
  assert.equal(context.fillStyle,'#a51b5e');
  assert.ok(frames.every(f=>f.key==='pink'&&f.scale===210/1584*4));
}

// Opacity wheel has priority over page/log bindings, but an open log still scrolls.
const prefs = { opacity: 0.5 };
const surface = harness('src/ui/conversationSurface.ts', 'ConversationSurface', ['scrollOpacity'], {
  OPACITY_SLIDER: { left: 300, width: 148, hitPadding: 16, hitHeight: 40, wheelStep: 0.05 },
  USER_SETTINGS: { update: value => Object.assign(prefs, value.conversation) },
});
Object.assign(surface, { prefs, host: { enabled: () => true }, root: { visible: true },
  toolbar: { visible: true, getLocalPoint: (x, y) => ({ x, y }) }, syncOpacity() {} });
const controls = harness('src/ui/conversationControls.ts', 'ConversationControls', ['wheel'], {
  actions: ['advance', 'log'], NOVEL_CONTROLS: { advance: { wheel: 'down' }, log: { wheel: 'up' } },
});
let actions = [], logOpen = false;
Object.assign(controls, { interaction() {}, enabled: () => true, host: { owns: () => true,
  scrollLog: () => logOpen, scrollControl: (p, d) => surface.scrollOpacity(p, d), action: a => actions.push(a) } });
controls.wheel({ x: 350, y: 0 }, [{}], 0, 100); assert.equal(prefs.opacity, 0.45); assert.deepEqual(actions, []);
controls.wheel({ x: 350, y: 0 }, [{}], 0, -100); assert.equal(prefs.opacity, 0.5); assert.deepEqual(actions, []);
controls.wheel({ x: 100, y: 0 }, [{}], 0, 100); assert.deepEqual(actions, ['advance']);
logOpen = true; controls.wheel({ x: 350, y: 0 }, [{}], 0, 100); assert.equal(prefs.opacity, 0.5);
prefs.opacity = 0; surface.scrollOpacity({ x: 448, y: 0 }, 100); assert.equal(prefs.opacity, 0);
prefs.opacity = 1; surface.scrollOpacity({ x: 284, y: 0 }, -100); assert.equal(prefs.opacity, 1);

// Static menu patches share their masks and coloured textures across reopenings.
const crayonAst = source('src/ui/crayon.ts');
const patchClass = crayonAst.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'CachedCrayonPatch');
let generations = 0, textureCreations = 0;
const paints = [];
class Image {
  constructor(scene, _x, _y, key) { this.scene = scene; this.key = key; this.data = new Map(); }
  setData(k, v) { this.data.set(k, v); return this; } getData(k) { return this.data.get(k); }
  setSize(width, height) { this.width = width; this.height = height; return this; }
  setDisplaySize() { return this; } setAlpha() { return this; } setTexture(k) { this.key = k; return this; }
}
const Patch = compile(patchClass.getText(crayonAst).replace('export ', '') + ';return CachedCrayonPatch;', {
  Phaser: { GameObjects: { Image } },
  renderScale: 1,
  crayonArtwork: (width, height) => { generations++; return { w: width, h: height }; },
  drawCrayon(_scene, _context, layout, pigment) { paints.push({ layout, pigment }); },
});
const textures = new Map();
const patchScene = { add: { existing() {} }, textures: {
  exists: k => textures.has(k), get: k => ({ getSourceImage: () => textures.get(k) }),
  addCanvas: (k, canvas) => textures.set(k, canvas),
  createCanvas: (k, width, height) => { textureCreations++; textures.set(k, { width, height }); return { context: { drawImage() {}, fillRect() {} }, refresh() {} }; },
} };
for (let opening = 0; opening < 3; opening++) for (let slot = 0; slot < 10; slot++) {
  new Patch(patchScene, 0, 0, 230, 242, 0x26303e).setStrokeStyle(2, 0x7d93ad, 0.9);
}
assert.equal(generations, 1); assert.equal(textureCreations, 2);
const hovering = new Patch(patchScene, 0, 0, 230, 242, 0x26303e);
hovering.setHoverColor(0x526b86);
const highlighted = hovering.key;
hovering.setFillStyle(0x397b72);
assert.equal(hovering.key, highlighted);
hovering.setHoverColor();
assert.notEqual(hovering.key, highlighted);
const afterHover = textureCreations;
hovering.setHoverColor(0x526b86).setHoverColor();
assert.equal(textureCreations, afterHover);
assert.equal(generations, 1);
assert.equal(paints.length, textureCreations);
assert.deepEqual(paints[0], { layout: { w: 230, h: 242 }, pigment: 0x26303e });
assert.ok(paints.every(paint => paint.layout === paints[0].layout), 'hover and accent must retain the same brush shapes');
const buttonMaterialKeys = () => Array.from({ length: 6 }, () =>
  new Patch(patchScene, 0, 0, 160, 44, 0x26303e, 1, { surface: 'button' }).key);
const buttonKeys = buttonMaterialKeys();
assert.equal(new Set(buttonKeys).size, 6);
const afterButtons = textureCreations;
assert.deepEqual(buttonMaterialKeys(), buttonKeys);
assert.equal(textureCreations, afterButtons);
console.log('Menu responsiveness: deferred previews, page-only loads, event-driven Save, wheel routing, shared crayon textures passed.');
