import test from 'node:test';
import assert from 'node:assert/strict';
import EventEmitter from 'eventemitter3';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { bindPortraitIdleMotion } = await server.ssrLoadModule('/src/ui/portraitIdleMotion.ts');
const { PortraitActionMotion } = await server.ssrLoadModule('/src/ui/portraitActionMotion.ts');
const { PORTRAIT_IDLE_MOTION: config } = await server.ssrLoadModule('/src/data/ui.ts');
await server.close();
Object.assign(config, { breathHeight: 0, accentMinIntervalMs: 2000, accentMaxIntervalMs: 2000, connectionLeadMs: 100 });

function layer() {
  return Object.assign(new EventEmitter(), {
    active: true, x: 0, y: 0,
    setPosition(x, y) { this.x = x; this.y = y; },
  });
}
function action(random = () => .25, voice, wait) {
  const events = new EventEmitter(), portrait = layer();
  portrait.scene = { events };
  let phase;
  const motion = new PortraitActionMotion(portrait, () => phase, random, voice, wait);
  const step = (p, ms = 10) => {
    phase = p;
    events.emit('postupdate', 0, ms);
    return portrait.y;
  };
  return { motion, portrait, step, events };
}

test('seduction sways both ways on its own layer, then releases the update handler on destruction', () => {
  const { motion, portrait, step, events } = action();
  motion.cardPlayed('strike');
  step(undefined, 180);
  assert.equal(portrait.x, 0);
  motion.cardPlayed('seduction');
  step(undefined, 180);
  assert.ok(portrait.x > 0 && portrait.x < 12);
  step(undefined, 360);
  assert.ok(portrait.x < 0 && portrait.x > -12);
  step(undefined, 180);
  assert.equal(portrait.x, 0);
  portrait.emit('destroy');
  assert.equal(events.listenerCount('postupdate'), 0);
});

test('the rise quivers and sinks, stops before MAX, and settles without a flash on hold', () => {
  for (const duration of [320, 1600]) {
    const { motion, step } = action();
    const y = Array.from({ length: duration / 10 }, (_, i) => step(i * 10 / duration));
    assert.ok(y[2] > y[6]);
    assert.ok(y.at(-1) > y[2]);
    assert.equal(new Set(y.slice(-4)).size, 1);
    assert.equal(step(undefined), y.at(-1));
    assert.equal(step(undefined, 150), 0);
    assert.equal(motion.inPeak, false);
  }
});

test('the initial jump stops at a fixed ceiling and only rebounds slightly while pressed against it', () => {
  for (const value of [0, .3, .6, .999]) {
    const { step } = action(() => value);
    step(.95);
    const y = Array.from({ length: 81 }, () => step('flash'));
    assert.equal(y[6], -8);
    assert.ok(y.every(v => v >= -8));
    const high = y.slice(6, 33);
    assert.ok(high.every(v => v <= -5.5));
    assert.ok(high.filter((v, i) => v > -7.5 && high[i-1] <= -7.5).length >= 2);
    assert.ok(y.filter(v => v <= -5.5).length > 40);
  }
});

test('the entire visible flash runs as one motion with variable bursts, low pauses and a clean reset', () => {
  function sample(random) {
    const { step, motion } = action(random);
    step(.95);
    const y = Array.from({ length: 220 }, () => step('flash'));
    assert.ok(y[0] > 0 && y[9] < 0);
    assert.ok(y.every(v => Math.abs(v) <= 12));
    assert.ok(Math.min(...y.slice(100)) < -6 && Math.max(...y.slice(100)) > 6);
    step(undefined);
    assert.equal(step(undefined, 140), 0);
    assert.equal(motion.inPeak, false);
    return y;
  }
  const first = sample(() => .25);
  assert.notDeepEqual(first, sample(() => .85));
  assert.ok(first.some((v, i) => i > 80 && v > 0 && first.slice(i - 7, i).every(n => n === v)));
});

function setup() {
  const events = new EventEmitter(), portrait = layer(), v = layer(), a = layer();
  portrait.scene = { events };
  const state = { mode: 'all', stacks: 1, enemies: { V: v, A: a } };
  const pulses = [];
  const sync = bindPortraitIdleMotion(portrait, () => state.mode, part => state.enemies[part], () => state.stacks,
    (part, enemy) => pulses.push([part, enemy]));
  return { portrait, v, a, state, sync, pulses, advance(ms) {
    for (let elapsed = 0; elapsed < ms; elapsed += 10) events.emit('update', 0, 10);
  } };
}

test('held EP twitches the sign and portrait on one clock, caps at twice max and stops at zero', () => {
  const run = ratio => {
    const events = new EventEmitter(), portrait = layer();
    portrait.scene = {events};
    let sign = 0;
    const sync = bindPortraitIdleMotion(portrait,()=> 'all',()=>undefined,()=>0,()=>{},
      {ratio:()=>ratio,shake:y=>{sign=y;}});
    let elapsed = 0;
    while (!sign && elapsed < 2100) { events.emit('update',0,10); elapsed += 10; }
    assert.ok(sign && Math.sign(sign) === Math.sign(portrait.y));
    if (ratio >= 2) assert.equal(sign,portrait.y);
    ratio = 0;
    sync();
    events.emit('update',0,10);
    assert.equal(sign,0);
    assert.ok(!portrait.y);
    return elapsed;
  };
  assert.equal(run(2),run(5));
  assert.ok(run(.2)>run(1) && run(1)>run(2));
});

test('simultaneously due connections and aftershocks run in turn, with the connected enemy leading', () => {
  const { portrait, v, a, pulses, advance } = setup();
  advance(2050);
  assert.ok(v.x < 0 && v.y < 0);
  assert.deepEqual(pulses, [['V', v]]);
  assert.equal(a.x, 0); assert.ok(portrait.x === 0);
  advance(100);
  assert.ok(portrait.x < 0 && portrait.y < 0);
  advance(320);
  assert.equal(v.x, 0); assert.ok(a.x < 0 && a.y < 0);
  assert.equal(portrait.x, 0);
  advance(100);
  assert.ok(portrait.x > 0 && portrait.y < 0);
  advance(300);
  assert.equal(a.x, 0); assert.equal(portrait.x, 0); assert.notEqual(portrait.y, 0);
  assert.deepEqual(pulses, [['V', v], ['A', a]]);
});

test('disconnecting cancels queued movements and interruptions reset both actors without accumulating elapsed time', () => {
  const { portrait, v, a, state, sync, advance } = setup();
  advance(2050);
  delete state.enemies.A;
  sync();
  state.mode = 'paused';
  advance(4000);
  assert.deepEqual([portrait.x, portrait.y, v.x, v.y], [0, 0, 0, 0]);
  state.mode = 'all';
  advance(20);
  assert.equal(a.x, 0); assert.equal(v.x, 0); assert.notEqual(portrait.y, 0);
  advance(500);
  assert.equal(a.x, 0); assert.equal(v.x, 0); assert.ok(portrait.y === 0);
});

test('aftershock frequency increases linearly to three times at ten stacks, including repeat intervals', () => {
  for (const stacks of [1, 4, 7, 10, 20]) {
    const { state, portrait, advance } = setup();
    state.enemies = {};
    state.stacks = stacks;
    const rate = 1 + (Math.min(stacks, 10) - 1) * 2 / 9;
    const interval = Math.ceil(2000 / rate / 10) * 10;
    advance(interval - 10);
    assert.ok(portrait.y === 0);
    advance(10);
    assert.ok(portrait.y !== 0);
    advance(interval - 10);
    assert.ok(portrait.y === 0);
    advance(10);
    assert.ok(portrait.y !== 0);
  }
});

test('enemy turn lets the ongoing connection finish and starts only player aftershocks', () => {
  const { state, advance, portrait, v, a } = setup();
  advance(2050);
  state.mode = 'aftershocksOnly';
  advance(100);
  assert.ok(v.x < 0 && portrait.x < 0);
  advance(320);
  assert.equal(v.x, 0);
  assert.ok(portrait.x === 0 && portrait.y !== 0);
  for (let i = 0; i < 300; i++) {
    advance(10);
    assert.equal(v.x, 0); assert.equal(a.x, 0);
  }
  state.mode = 'all';
  advance(20);
  assert.ok(a.x < 0);
});

test('breath keeps its phase across turns and blends out and back during a portrait reaction', t => {
  const height = config.breathHeight;
  t.after(() => { config.breathHeight = height; });
  config.breathHeight = 3;
  const idle = setup(), battle = setup();
  for (const h of [idle, battle]) { h.state.enemies = {}; h.state.stacks = 0; }
  const step = ms => { idle.advance(ms); battle.advance(ms); };
  step(700);
  battle.state.mode = 'aftershocksOnly';
  step(200);
  assert.equal(battle.portrait.y, idle.portrait.y);
  battle.state.mode = 'reaction';
  step(40);
  assert.ok(battle.portrait.y < 0 && Math.abs(battle.portrait.y) < Math.abs(idle.portrait.y));
  step(150);
  assert.ok(battle.portrait.y === 0);
  battle.state.mode = 'aftershocksOnly';
  step(160);
  assert.equal(battle.portrait.y, idle.portrait.y);
});

test('stack changes rescale only the remaining wait and zero stacks cancel it', () => {
  const { state, sync, portrait, advance } = setup();
  state.enemies = {};
  advance(500);
  state.stacks = 10; sync();
  advance(250);
  state.stacks = 1; sync();
  advance(740);
  assert.ok(portrait.y === 0);
  advance(10);
  assert.ok(portrait.y !== 0);
  state.stacks = 0; sync();
  advance(2010);
  assert.ok(portrait.y === 0);
});

test('only a resisted rise reacts to a local peak, with no residual offset before launch', () => {
  let wait = 0;
  const playback = {stream:{}, elapsed:1200, motion:{ lifts:[{at:1200,height:3}] }};
  const {step} = action(undefined, () => playback, () => wait);
  assert.equal(step(.9), 10);
  wait = 400;
  assert.equal(step(.9), 7);
  playback.elapsed += 60;
  assert.equal(step(.95), 10);
});

test('voice-driven flashes pin, fall in a quiet passage, and hand off to free motion on mute', () => {
  const motion = {seed: 11, threshold: 50, wave: btoa('\xff'.repeat(32) + '\0'.repeat(32)), lifts: []};
  let playback = {stream:{}, elapsed:0, motion};
  const {step} = action(undefined, () => playback);
  step(.95);
  const samples = [];
  for (; playback.elapsed < 600; playback.elapsed += 5) samples.push(step('flash', 5));
  assert.equal(samples[0], 10);
  assert.ok(samples.every(y => y >= -8 && y <= 10));
  assert.ok(samples.some((y,i) => y === -8 && samples[i+3] === -8));
  assert.ok(samples.at(-1) > 0);
  playback = undefined;
  assert.equal(step('flash'), samples.at(-1));
  assert.equal(step('flash', 60), -8);
  step(undefined);
  assert.equal(step(undefined, 130), 0);
});
