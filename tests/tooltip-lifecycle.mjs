import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import EventEmitter from 'eventemitter3';
import Line from 'phaser/src/geom/line/Line.js';
import Rectangle from 'phaser/src/geom/rectangle/Rectangle.js';
import LineToRectangle from 'phaser/src/geom/intersects/LineToRectangle.js';

const Phaser = { Scenes: { Events: { PAUSE: 'pause', SLEEP: 'sleep', SHUTDOWN: 'shutdown' } }, GameObjects: { Events: { DESTROY: 'destroy' } } };
Phaser.Geom = { Line, Rectangle, Intersects: { LineToRectangle } };
const hoverCode = ts.transpileModule(fs.readFileSync('src/ui/hoverTooltip.ts', 'utf8').replace(/^import [^\r\n]*;\r?$/gm, '').replaceAll('export ', ''), { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
const HoverTooltip = new Function('Phaser', 'logical', `${hoverCode};return HoverTooltip;`)(Phaser, value=>value);
const source = ts.createSourceFile('BattleScene.ts', fs.readFileSync('src/scenes/BattleScene.ts', 'utf8'), ts.ScriptTarget.Latest, true);
const sceneClass = source.statements.find(node => ts.isClassDeclaration(node) && node.name.text === 'BattleScene');
const methods = ['setHandInputLocked', 'markCardExiting', 'renderStatusIcons', 'orderedStatusEntries', 'statusIconFamily',
  'pointerOnHandCardTip', 'finishHandHoverExit', 'releaseTransferredHover'].map(name => sceneClass.members.find(node => node.name?.getText(source) === name).getText(source)).join('\n');
const transitions = source.statements.find(node => ts.isVariableStatement(node) && node.declarationList.declarations.some(d => d.name.getText(source) === 'STATUS_REMOVAL_TRANSITIONS')).getText(source);
const code = ts.transpileModule(`${transitions}\nclass Harness { ${methods} }`, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
const motionCode = ts.transpileModule(fs.readFileSync('src/ui/statusIconMotion.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const motion = new Function('exports', motionCode + ';return exports;')({});
const statusSounds = [];
const Harness = new Function('STATUS_REMOVAL_SOUNDS', 'playSe', 'attachStatusIcon', 'StatusIconLayout', 'STATUS_DESCRIPTIONS', 'KeyboardNavigation', 'PLAYER_STATUS_HUD_LAYOUT', 'ICON_HUD_LAYOUT', `${code};return Harness;`)(
  { InsertM: 'customRemoval' }, cue => statusSounds.push(cue), motion.attachStatusIcon, motion.StatusIconLayout,
  new Proxy({ Horny: { exclusiveGroup: 'arousal' }, InHeat: { exclusiveGroup: 'arousal' } }, { get: (defs, id) => defs[id] ?? {} }),
  { for: () => ({ register() {}, isKeyboardSelected: () => false }) }, { iconSize: 34 }, { enemyStatusSize: 30, statusColumns: 8, gap: 2, statusRowGap: 4 });

class ObjectNode extends EventEmitter {
  active = true; visible = true; list = []; data = new Map(); x = 0; y = 0;
  setScale() { return this; }
  setAlpha(value) { this.alpha = value; return this; }
  getAt(i) { return this.list[i]; }
  disableInteractive() { this.disabled = true; }
  bringToTop(child) { this.list = this.list.filter(other => other !== child).concat(child); }
  willRender() { return this.active; }
  setPosition(x, y) { this.x = x; this.y = y; return this; }
  setData(key, value) { this.data.set(key, value); return this; }
  getData(key) { return this.data.get(key); }
  add(child) { child.parentContainer = this; this.list.push(child); }
  removeAll() { for (const child of [...this.list]) child.destroy(); this.list = []; }
  destroy() {
    this.emit('destroy', this); this.active = false; this.removeAll();
    if (this.parentContainer) this.parentContainer.list = this.parentContainer.list.filter(child => child !== this);
  }
}
function setup() {
  const s = new Harness(), timers = []; let now = 0, hides = 0, shows = 0, value;
  const counters = new Set();
  s.add = { container(_x, _y, children) {
    const slot = new ObjectNode(); slot.scene = s; children.forEach(child => slot.add(child)); return slot;
  } };
  s.tweens = { add: () => ({ stop() {} }), killTweensOf() {}, addCounter(config) {
    const start = now;
    let value = config.from;
    const tween = { getValue: () => value, stop() { counters.delete(tween); config.onStop(); },
      tick() {
        const t = Math.min(1, (now - start) / config.duration);
        value = config.from + (config.to - config.from) * (1 - Math.cos(Math.PI * t)) / 2;
        config.onUpdate(tween);
        if (t === 1) { counters.delete(tween); config.onComplete(); }
      } };
    counters.add(tween);
    return tween;
  }, chain(config) {
    const duration = config.tweens.reduce((sum, tween) => sum + tween.duration, 0);
    const timer = s.time.delayedCall(duration, config.onComplete);
    return { stop() { timer.remove(); } };
  } };
  s.input = new EventEmitter(); s.events = new EventEmitter(); s.cameras = { main: {} };
  s.time = { delayedCall(delay, callback) { const timer = { at: now + delay, callback, remove() { this.removed = true; } }; timers.push(timer); return timer; } };
  const advance = ms => {
    now += ms;
    for (const tween of counters) tween.tick();
    for (const timer of timers) if (!timer.removed && timer.at <= now) { timer.removed = true; timer.callback(); }
  };
  s.tooltipHover = new HoverTooltip(s, () => hides++);
  s.cardViews = new Map(); s.exitingCardUids = new Set(); s.refreshHandCardUsabilities = () => {};
  s.statusIconViews = new WeakMap(); s.playerStatusIcons = new ObjectNode();
  s.statusDefinitionOrder = () => 0;
  s.createStatusIconVisual = () => {
    const group = new ObjectNode(), icon = new ObjectNode(); group.add(icon);
    return { group, icon, updateStacks: stacks => group.counter = stacks };
  };
  s.showStatusTooltip = (status, stacks) => { shows++; value = [status, stacks]; };
  const bind = () => { const node = new ObjectNode(); s.tooltipHover.bind(node, () => { shows++; }); node.emit('pointerover'); return node; };
  const addCard = () => {
    const container = new ObjectNode(), term = new ObjectNode(); container.add(term);
    s.cardViews.set('card', { container, hitArea: { disableInteractive() {} }, selectionGlow: { set() {} } });
    return { container, term };
  };
  return { s, advance, bind, addCard, counts: () => ({ hides, shows }), value: () => value };
}

test('click tips replace pending hovers, refresh in place, and close on a second click or after leaving', () => {
  const { s, advance, bind, counts } = setup();
  bind();
  const node = new ObjectNode();
  let opened = 0;
  const click = () => s.tooltipHover.toggle(node, () => opened++);
  click();
  assert.equal(opened, 1);
  advance(350);
  assert.equal(counts().shows, 0);
  s.tooltipHover.refreshVisible();
  assert.equal(opened, 2);
  click();
  assert.equal(s.tooltipHover.source, undefined);
  click();
  s.tooltipHover.leaveSource(node);
  advance(299);
  assert.equal(s.tooltipHover.source, node);
  advance(1);
  assert.equal(s.tooltipHover.source, undefined);
  click();
  node.destroy();
  assert.equal(s.tooltipHover.source, undefined);
});

test('hand locking and draw completion preserve a pending HUD hover without restarting its delay', () => {
  const h = setup(); h.addCard(); const node = h.bind();
  h.advance(150); const before = h.counts();
  h.s.setHandInputLocked(true); h.s.tooltipHover.refreshVisible(); h.s.setHandInputLocked(false);
  assert.deepEqual(h.counts(), before);
  h.advance(149); assert.equal(h.counts().shows, 0);
  h.advance(1); assert.equal(h.counts().shows, 1);
  assert.equal(h.s.tooltipHover.source, node);
});

test('visible HUD tips remain through hand locks and update live content without another pointerover', () => {
  const h = setup(); h.addCard(); const node = h.bind(); h.advance(300);
  const hides = h.counts().hides;
  h.s.setHandInputLocked(true); h.s.setHandInputLocked(false); h.s.tooltipHover.refreshVisible();
  assert.equal(h.counts().hides, hides); assert.equal(h.counts().shows, 2);
  node.emit('pointerout'); h.advance(300); assert.equal(h.counts().hides, hides + 1);
  h.s.tooltipHover.refreshVisible(); assert.equal(h.counts().shows, 2);
});

test('hand locking and card exit still cancel their own term, but never another HUD tip', () => {
  for (const action of [s => s.setHandInputLocked(true), s => s.markCardExiting('card')]) {
    const h = setup(), { term } = h.addCard();
    h.s.tooltipHover.request(term, () => {}); action(h.s);
    assert.equal(h.s.tooltipHover.source, undefined);
    const node = h.bind(); action(h.s); h.advance(300);
    assert.equal(h.s.tooltipHover.source, node); assert.equal(h.counts().shows, 1);
  }
});

test('status HUD refresh reuses targets and updates stacks while preserving visible and pending tips', () => {
  statusSounds.length = 0;
  const h = setup(), statuses = new Map([['A', 3], ['B', 1]]), area = h.s.playerStatusIcons;
  h.s.renderStatusIcons(area, statuses);
  const group = h.s.statusIconViews.get(area).get('A'), icon = group.list[0];
  icon.emit('pointerover'); h.advance(150);
  statuses.set('A', 2); h.s.renderStatusIcons(area, statuses); h.advance(150);
  assert.equal(h.s.statusIconViews.get(area).get('A'), group);
  assert.equal(group.counter, 2); assert.deepEqual(h.value(), ['A', 2]);
  const hides = h.counts().hides;
  statuses.set('A', 1); h.s.renderStatusIcons(area, statuses); h.s.tooltipHover.refreshVisible();
  assert.deepEqual(h.value(), ['A', 1]); assert.equal(h.counts().hides, hides);
  assert.deepEqual(statusSounds, []);
  statuses.delete('B'); h.s.renderStatusIcons(area, statuses);
  assert.deepEqual(statusSounds, ['statusClear']);
  assert.equal(h.s.tooltipHover.source, icon, 'removing an unrelated status preserves the tip');
  statuses.delete('A'); h.s.renderStatusIcons(area, statuses);
  assert.equal(h.s.tooltipHover.source, undefined); assert.equal(icon.disabled, true);
  h.advance(180); assert.equal(icon.active, false);
});

test('custom removal sounds replace the default once on dismissal', () => {
  const h = setup(), area = h.s.playerStatusIcons;
  statusSounds.length = 0;
  for (const n of [2, 1, 0, 0]) h.s.renderStatusIcons(area, new Map(n ? [['InsertM', n]] : []));
  assert.deepEqual(statusSounds, ['customRemoval']);
});

test('hidden status owners and destroyed hover targets cancel both timers and visible tips', () => {
  for (const visible of [false, true]) {
    const h = setup(), area = h.s.playerStatusIcons, statuses = new Map([['A', 1]]);
    h.s.renderStatusIcons(area, statuses); h.s.statusIconViews.get(area).get('A').list[0].emit('pointerover');
    if (visible) h.advance(300);
    h.s.renderStatusIcons(area, statuses, true);
    assert.equal(h.s.tooltipHover.source, undefined);
    const shows = h.counts().shows; h.advance(400); assert.equal(h.counts().shows, shows);
    const node = h.bind(); node.destroy(); h.advance(400);
    assert.equal(h.s.tooltipHover.source, undefined); assert.equal(h.counts().shows, shows);
  }
});

test('ordinary removals hold the grid across refreshes and compact after the last overlapping exit', () => {
  const h = setup(), area = h.s.playerStatusIcons;
  const statuses = new Map(Array.from('ABCDEFGHI', id => [id, 1]));
  const refresh = () => h.s.renderStatusIcons(area, statuses);
  refresh();
  const icons = h.s.statusIconViews.get(area);
  const slot = id => icons.get(id).parentContainer;
  statuses.delete('A'); refresh(); h.advance(90);
  statuses.delete('C'); statuses.set('J', 1); refresh(); h.advance(90);
  refresh();
  assert.deepEqual([slot('B').x, slot('I').x, slot('I').y], [36, 0, 38]);
  assert.equal(slot('J').x, 36);
  h.advance(90);
  assert.deepEqual([slot('B').x, slot('I').x, slot('I').y], [36, 0, 38]);
  h.advance(32);
  assert.ok(slot('B').x > 0 && slot('B').x < 36);
  assert.ok(slot('I').x < 0 && slot('I').y === 38 && icons.get('I').alpha < 1);
  refresh();
  h.advance(32);
  assert.ok(slot('I').x > 252 && slot('I').y === 0 && icons.get('I').alpha < 1);
  h.advance(96);
  assert.deepEqual([slot('B').x, slot('I').x, slot('I').y], [0, 216, 0]);
  assert.equal(icons.get('I').alpha, 1);
});

test('a new arousal level uses the outgoing cell even across separate HUD refreshes', () => {
  const h = setup(), area = h.s.playerStatusIcons, statuses = new Map([['Horny', 1], ['Focused', 1]]);
  h.s.statusDefinitionOrder = id => id === 'Focused' ? 1 : 0;
  h.s.renderStatusIcons(area, statuses);
  const icons = h.s.statusIconViews.get(area), lower = icons.get('Horny');
  statuses.delete('Horny'); h.s.renderStatusIcons(area, statuses);
  h.advance(60); statuses.set('InHeat', 1); h.s.renderStatusIcons(area, statuses);
  assert.equal(lower.active, true);
  assert.equal(icons.get('InHeat').parentContainer.x, lower.parentContainer.x);
  assert.equal(icons.get('Focused').parentContainer.x, 36);
  h.advance(120);
  assert.equal(lower.active, false);
  assert.equal(icons.get('InHeat').parentContainer.x, 0);
});

test('upgrade icons replace the lower stage before its delayed removal without mutating battle state', () => {
  for (const [from, to] of [['MultipleOrgasms', 'OrgasmsHell'], ['OrgasmsHell', 'MultipleOrgasmsTorture'], ['MultipleOrgasms', 'MultipleOrgasmsTorture']]) {
    const h = setup(), area = h.s.playerStatusIcons, statuses = new Map([[from, 1], ['Focused', 2]]);
    h.s.renderStatusIcons(area, statuses);
    const lower = h.s.statusIconViews.get(area).get(from), unrelated = h.s.statusIconViews.get(area).get('Focused');
    lower.list[0].emit('pointerover'); h.advance(300);
    statuses.set(to, 1); const before = [...statuses];
    h.s.renderStatusIcons(area, statuses);
    assert.deepEqual([...statuses], before, 'display filtering must not change effect state or timing');
    const icons = h.s.statusIconViews.get(area), replacement = icons.get(to);
    assert.equal(icons.has(from), false); assert.ok(replacement); assert.equal(icons.size, 2);
    assert.equal(lower.list[0].disabled, true); assert.equal(h.s.tooltipHover.source, undefined);
    h.advance(180); assert.equal(lower.active, false);
    assert.equal(icons.get('Focused'), unrelated);
    statuses.delete(from); h.s.renderStatusIcons(area, statuses);
    assert.equal(icons.get(to), replacement, 'later effect removal must not recreate the upper icon');
  }
});

test('display filtering handles all three stages, ignores zero stacks and preserves unrelated statuses', () => {
  const h = setup();
  const statuses = new Map([['MultipleOrgasms', 1], ['OrgasmsHell', 1], ['MultipleOrgasmsTorture', 1], ['Focused', 2]]);
  assert.deepEqual(h.s.orderedStatusEntries(statuses), [['MultipleOrgasmsTorture', 1], ['Focused', 2]]);
  statuses.set('MultipleOrgasmsTorture', 0);
  assert.deepEqual(h.s.orderedStatusEntries(statuses), [['OrgasmsHell', 1], ['Focused', 2]]);
  statuses.delete('OrgasmsHell');
  assert.deepEqual(h.s.orderedStatusEntries(statuses), [['MultipleOrgasms', 1], ['Focused', 2]]);
});

test('the pointer may cross the anchor gap and a child tip, then dismiss the branch beyond its edge', () => {
  const { s, bind, advance } = setup();
  const parent = new Rectangle(30, 100, 100, 60), child = new Rectangle(130, 110, 110, 60);
  const panel = { ...parent, visible: true, hasLinks: true,
    containsTree: (x, y) => parent.contains(x,y) || child.contains(x,y),
    visit: (x, y) => panel.containsTree(x, y), onPathToChild: () => false };
  s.tooltipHover.panel = () => panel;
  const source = bind(); advance(300);
  const move = (x, y, lastX, lastY) => {
    s.input.activePointer = {x, y, prevPosition: {x: lastX, y: lastY}};
    s.input.emit('pointermove', s.input.activePointer);
  };
  move(55, 90, 55, 85); source.emit('pointerout');
  for (const [x, y, prevX, prevY] of [[55, 95, 55, 90], [55, 115, 55, 95], [175, 130, 55, 115]]) {
    move(x, y, prevX, prevY);
    assert.equal(s.tooltipHover.source, source);
  }
  move(247, 130, 175, 130);
  advance(300);
  assert.equal(s.tooltipHover.source, undefined);
});

test('the paper captures presses, releases and scroll events but lets term navigation receive moves', () => {
  const code = ts.transpileModule(fs.readFileSync('src/ui/tipPanel.ts', 'utf8')
    .replace(/^import [^\r\n]*;\r?$/gm, '').replace(/^export /gm, ''),
    { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  class Image extends EventEmitter {
    setOrigin() { return this; }
    setScale() { return this; }
    setInteractive() { this.interactive = true; return this; }
  }
  class Container extends ObjectNode { setVisible(visible) { this.visible = visible; } }
  const TipPanel = new Function('Phaser', 'document', 'TOOLTIP_LAYOUT', code + ';return TipPanel;')(
    { GameObjects: { Container, Image } }, { createElement: () => ({}) }, {screenMargin: 0});
  const panel = new TipPanel({ textures: { createCanvas: () => ({key:'tip'}) }, add: { existing() {} } });
  assert.equal(panel.surface.interactive, true);
  for (const [event, args] of [['pointerdown', [0, 0]], ['pointerup', [0, 0]], ['wheel', [0, 1, 0]], ['pointermove', [0, 0]]]) {
    let stopped = false;
    panel.surface.emit(event, {}, ...args, { stopPropagation() { stopped = true; } });
    assert.equal(stopped, event !== 'pointermove', event);
  }
});

test('a tip without links also shields its background until the pointer leaves the paper', () => {
  const h = setup(), hover = h.s.tooltipHover;
  const paper = new Rectangle(50, 50, 100, 50);
  hover.panel = () => ({ visible: true, containsTree: (x, y) => paper.contains(x, y),
    visit: (x, y) => paper.contains(x, y), onPathToChild: () => false });
  const source = h.bind(); h.advance(300);
  h.s.input.activePointer = {x: 80, y: 80};
  source.emit('pointerout');
  const underneath = h.bind();
  h.s.input.emit('pointermove', h.s.input.activePointer);
  h.advance(600);
  assert.equal(hover.coversPointer(), true);
  assert.equal(hover.source, source);
  h.s.input.activePointer.x = 160;
  h.s.input.emit('pointermove', h.s.input.activePointer);
  assert.equal(hover.coversPointer(), false);
  h.advance(300);
  assert.equal(hover.source, underneath);
});

test('only the source hand card stays enlarged across its tip and descendants, then releases on exit', () => {
  const { s } = setup();
  const view = { card: {uid: 'card'}, container: new ObjectNode(), hitArea: new ObjectNode() };
  const paper = new Rectangle(20, 20, 80, 40), child = new Rectangle(100, 20, 70, 40);
  s.cardViews.set('card', view);
  s.hoveredCardUid = 'card';
  s.statusTooltipOwner = view.container;
  s.input.manager = {isOver: true};
  s.input.activePointer = {x: 50, y: 40};
  let hits = [];
  s.input.hitTestPointer = () => hits;
  s.input.sortGameObjects = objects => objects;
  s.tooltipHover.panel = () => ({visible: true, containsTree: (x, y) => paper.contains(x, y) || child.contains(x, y)});
  s.setHoveredCard = uid => { s.hoveredCardUid = uid; };
  view.hitArea.on('pointerout', () => s.finishHandHoverExit(view));

  s.finishHandHoverExit(view);
  assert.equal(s.transferredHoverUid, 'card');
  s.input.activePointer.x = 130;
  s.releaseTransferredHover();
  assert.equal(s.hoveredCardUid, 'card');
  s.input.activePointer.x = 10;
  hits = [view.hitArea];
  s.releaseTransferredHover();
  assert.equal(s.hoveredCardUid, 'card', 'returning to the card preserves its hover');
  hits = [new ObjectNode(), view.hitArea];
  s.releaseTransferredHover();
  assert.equal(s.hoveredCardUid, undefined, 'a different foreground control over the card ends its hover');
  s.hoveredCardUid = 'card';
  s.statusTooltipOwner = new ObjectNode();
  s.input.activePointer.x = 50;
  s.finishHandHoverExit(view);
  assert.equal(s.hoveredCardUid, undefined, 'a tip belonging to another source cannot keep the card enlarged');
});

test('an adjacent icon replaces the previous branch only after its own uninterrupted hover delay', () => {
  const h = setup(), a = h.bind(); h.advance(300);
  a.emit('pointerout'); h.advance(40);
  const b = h.bind(); a.emit('keyboardblur', true); a.emit('pointerout');
  const hides = h.counts().hides;
  h.advance(299);
  assert.equal(h.s.tooltipHover.source, a);
  assert.equal(h.counts().hides, hides);
  h.advance(1);
  assert.equal(h.s.tooltipHover.source, b);
  assert.equal(h.counts().shows, 2);
});

test('scrolling an embedded relic description clips its links but leaves child Tips outside the viewport usable', () => {
  const source = ts.createSourceFile('tipPanel.ts', fs.readFileSync('src/ui/tipPanel.ts','utf8'),ts.ScriptTarget.Latest,true);
  const cls = source.statements.find(node => ts.isClassDeclaration(node) && node.name.text === 'TipPanel');
  const methods = ['visit','containsTree','scrollEmbedded'].map(name => cls.members.find(node => node.name?.getText(source) === name).getText(source));
  const code = ts.transpileModule('class Tip {' + methods.join('\n') + '}', { compilerOptions:{target:ts.ScriptTarget.ES2020} }).outputText;
  const Tip = new Function('resolution', code + ';return Tip;')(2);
  let crop;
  const detail = Object.assign(new Tip(), { viewport: new Rectangle(950,380,280,250), width:265, height:400, visible:true,
    links:[], surface:{setCrop(...args){crop=args;}}, setPosition(x,y){this.x=x;this.y=y;}, clearChild(){this.child=undefined;} });
  detail.scrollEmbedded(100);
  assert.deepEqual(crop,[0,200,530,500]);
  assert.equal(detail.visit(970,350),false);
  assert.equal(detail.containsTree(970,640),false);
  assert.equal(detail.visit(970,390),true);
  detail.child=Object.assign(new Tip(),{x:-160,y:130,width:160,height:100,visible:true,links:[]});
  assert.equal(detail.visit(840,420),true);
  detail.scrollEmbedded(150);
  assert.equal(detail.containsTree(840,420),false);
});

test('foreground terms win over underlying icons during transit and while reading a grandchild', () => {
  const h = setup(), hover = h.s.tooltipHover;
  const visits = [];
  const rects = [new Rectangle(70, 60, 180, 70), new Rectangle(250, 110, 160, 90)];
  const tipSource = ts.createSourceFile('tipPanel.ts', fs.readFileSync('src/ui/tipPanel.ts', 'utf8'), ts.ScriptTarget.Latest, true);
  const tipClass = tipSource.statements.find(node => ts.isClassDeclaration(node) && node.name.text === 'TipPanel');
  const pathMethod = tipClass.members.find(node => node.name?.getText(tipSource) === 'onPathToChild').getText(tipSource);
  const code = ts.transpileModule('class Tip { ' + pathMethod + ' }', { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const Tip = new Function('Phaser', 'SCREEN_WIDTH', 'SCREEN_HEIGHT', code + ';return Tip;')(Phaser, 1280, 720);
  const panel = Object.assign(new Tip(), { x:70, y:60, visible: true, hasLinks: true,
    scene:{scale:{width:1280,height:720}}, childLink:new Rectangle(68,50,44,20),
    child:Object.assign(new Tip(), { x:180, y:50, width:160, height:90 }),
    containsTree: (x, y) => rects.some(rect => rect.contains(x, y)),
    visit(x,y) { if (!this.containsTree(x,y)) return false; visits.push([x,y]); return true; } });
  hover.panel = () => panel;
  const move = (x, y) => {
    h.s.input.activePointer = { x, y };
    h.s.input.emit('pointermove', h.s.input.activePointer);
  };
  move(40, 30);
  const relic = h.bind(); h.advance(300); relic.emit('pointerout');
  const adjacent = h.bind(); relic.emit('keyboardblur', true); relic.emit('pointerout'); h.advance(220);
  move(140, 115); h.advance(350); adjacent.emit('pointerout');
  move(235, 135); h.advance(500); // Slow diagonal crossing outside both paper rectangles.
  move(280, 150);
  const underneath = h.bind(); adjacent.emit('keyboardblur', true); adjacent.emit('pointerout');
  h.advance(600);
  assert.deepEqual(visits, [[140,115], [280,150]]);
  assert.equal(hover.source, relic);
  assert.equal(h.counts().shows, 1);
  move(430, 180); h.advance(300); // Still over the same underlying control after leaving the paper.
  assert.equal(hover.source, underneath);
});

test('a linked heading reserves icon space and rejects stale loads after switching to an icon hover', () => {
  const file = ts.createSourceFile('tipPanel.ts',fs.readFileSync('src/ui/tipPanel.ts','utf8'),ts.ScriptTarget.Latest,true);
  const panelClass = file.statements.find(n=>ts.isClassDeclaration(n) && n.name.text==='TipPanel');
  const methods = panelClass.members.filter(n=>['show','compose'].includes(n.name?.getText(file))).map(n=>n.getText(file)).join('\n');
  const js = ts.transpileModule('class Panel {' + methods + '}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  const loads = [], images = [], labels = [];
  const deps = {
    SCREEN_WIDTH:1280, SCREEN_HEIGHT:720, resolution:2, inset:4, GAME_FONT:'sans-serif',
    TOOLTIP_LAYOUT:{fontSize:16,edgePaddingRatio:0,paddingX:8,paddingY:8,maxWidth:360},
    tipHeadingIcon:()=>({image:(_,ready)=>loads.push(ready)}),
    tipSpans:text=>[{text}], drawTipPaper(){}, crayonArtwork(){},
    wrapTextSegments:spans=>spans, paintCanvasText:(_,text,x)=>labels.push([text,x]),
  };
  const Panel = new Function(...Object.keys(deps),js+';return Panel;')(...Object.values(deps));
  const ctx = { measureText:s=>({width:s.length*8}),scale(){},save(){},restore(){},drawImage(...args){images.push(args);} };
  const panel = Object.assign(new Panel(), {
    visible:true,active:true,composition:0,excluded:new Set(),inlineTips:[],cardLinks:[],
    paper:{getContext:()=>ctx},scene:{scale:{width:800,height:600}},texture:{setSize(){}},
    surface:{setSizeToFrame(){}},setVisible(){},setSize(){},draw(){},
  });
  const content = '飢餓：\n説明';
  panel.show(content,[],[],undefined,'Starvation');
  assert.deepEqual(labels,[['飢餓',38],['説明',8]]);
  panel.show(content);
  assert.deepEqual(labels.at(-2),['飢餓',8]);
  loads[0]({width:64,height:64});
  assert.equal(images.length,0);
  panel.show(content,[],[],undefined,'Starvation');
  loads[1]({width:64,height:64});
  assert.deepEqual(images[0].slice(1),[8,9,24,24]);
});
