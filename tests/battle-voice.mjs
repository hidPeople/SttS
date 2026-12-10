import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { buildVoiceIndex } from '../scripts/voice-index.mjs';

const server = await createServer({ server: { middlewareMode:true, hmr:false, ws:false }, appType:'custom' });
const { VOICE_TRACKS } = await server.ssrLoadModule('/src/data/voices.ts');
const { selectVoicePool } = await server.ssrLoadModule('/src/models/voiceSelection.ts');
const { BattleVoice } = await server.ssrLoadModule('/src/platform/battleVoice.ts');
const { selectedVoiceConditions, playingSection } = await server.ssrLoadModule('/src/debug/voiceReadout.ts');
const { VoiceHistory, historyLabel } = await server.ssrLoadModule('/src/debug/voiceHistory.ts');
await server.close();
const load = name => JSON.parse(readFileSync(new URL('../src/data/' + name + '.json', import.meta.url)));
const index = buildVoiceIndex(load('voiceSilence'), load('voiceReview'));
const choices = (event, facts) => selectVoicePool(event, facts, () => true).map(c => c.file.slice(0,2));

test('the catalog covers the silence map and every assigned event has usable segments', () => {
  assert.deepEqual(Object.keys(VOICE_TRACKS).sort(), Object.keys(index).sort());
  for (const [file,rules] of Object.entries(VOICE_TRACKS)) {
    const {starts, peaks, ends} = index[file];
    const reserved = [...peaks,...ends].map(r => r.start);
    assert.ok(starts.every(ms => !reserved.includes(ms)), file);
    for (const rule of rules) {
      if (rule.intervals) assert.ok(index[file][rule.intervals].length,file);
      else assert.ok((rule.event === 'peak' ? peaks : starts).length,file);
    }
  }
});

test('reviewed head-touch ranges supply the eligible files and history captions fit two half-width cells', () => {
  const pool = selectVoicePool('touch', {'touch:head':1}, () => true);
  assert.deepEqual(pool.map(c => c.file).sort(), Object.keys(index).filter(file => index[file].headTouch.length).sort());
  assert.ok(pool.every(c => c.rule.intervals === 'headTouch'));
  assert.deepEqual(['02_test','30_test','フィニッシュ','喘ぎ'].map(historyLabel), ['02','30','フ','喘']);
});

test('mouth state, hit part, specific card cause, thresholds and identical assignments', () => {
  assert.deepEqual(choices('peak',{Gagged:1, Starvation:1, EPReserve:0}), ['12','43']);
  assert.deepEqual(choices('ep',{Gagged:1,InsertM:1,'part:M':1}), ['10']);
  assert.deepEqual(choices('ep',{Gagged:1,'part:M':1}), ['11']);
  assert.deepEqual(choices('ep',{Starvation:1,InsertV:1,'card:pullout':1}), ['18']);
  assert.deepEqual(choices('base',{Gagged:1,InsertM:1,Horny:1}), ['06']);
  assert.deepEqual(choices('base',{paid:3}), ['15']);
  assert.deepEqual(choices('base',{MultipleOrgasmsTorture:1}), ['30']);
  assert.deepEqual(choices('card',{'card:blowjob':1}), ['04']);
  assert.deepEqual(choices('card',{'card:blowjob':1,Gagged:1}), ['09']);
});

test('audio clock schedules adjacent phases, enforces hit/action ownership and resumes victory base', async t => {
  const nodes = [];
  let clock;
  t.mock.method(globalThis,'fetch',async () => ({ok:true,arrayBuffer:async () => new ArrayBuffer(1)}));
  class AudioClock {
    constructor() { this.currentTime = 0; clock = this; }
    createGain() { return {gain:{value:0}, connect(){}, disconnect(){}}; }
    async decodeAudioData() { return {duration:600, length:6000, numberOfChannels:1}; }
    createBufferSource() {
      const node = {connect(){},disconnect(){},start(...args){this.started = args;},stop(when){this.stopAt = when ?? 0;}};
      nodes.push(node);
      return node;
    }
  }
  const old = globalThis.AudioContext;
  globalThis.AudioContext = AudioClock;
  t.after(() => { if (old) globalThis.AudioContext = old; else delete globalThis.AudioContext; });
  const files = Object.fromEntries(Object.keys(index).map(file => [file,file]));
  const voice = new BattleVoice(() => ({Gagged:1}),files);
  t.after(() => voice.dispose());
  const history = new VoiceHistory(voice);
  t.after(() => history.dispose());
  const flush = () => new Promise(resolve => setImmediate(resolve));
  t.mock.method(Math,'random',() => .99); // 43 has both a main range and an ending range.
  const hit = Symbol();
  voice.play('peak',{},hit);
  await flush();
  assert.equal(nodes.length,2);
  const [main,ending] = nodes;
  const section = playingSection(voice.playback);
  assert.equal(section.event,'peak');
  assert.deepEqual(selectedVoiceConditions(section.choice),['Gagged']);
  assert.equal(section.start / 1000,main.started[1]);
  assert.equal((section.end-section.start) / 1000,main.started[2]);
  assert.equal(ending.started[0],main.started[0] + main.started[2]);
  voice.play('peak',{},hit);
  voice.play('ep',{});
  await flush();
  assert.equal(nodes.length,2);
  clock.currentTime = ending.started[0] + .01;
  const tail = playingSection(voice.playback);
  assert.equal(tail.event,'end');
  assert.equal(tail.start / 1000,ending.started[1]);
  voice.play('peak',{},hit);
  await flush();
  assert.equal(nodes.length,4);
  assert.notDeepEqual(nodes[2].started.slice(1), main.started.slice(1));
  voice.beginAction();
  const released = voice.play('card',{'card:blowjob':1});
  await flush();
  assert.equal(nodes.at(-1).loop,true);
  assert.deepEqual(selectedVoiceConditions(voice.playback.choice),['Gagged','card:blowjob']);
  const looping = {...voice.playback, offset:900, stops:[100,500,900], buffer:{duration:1}};
  for (const elapsed of [50,125]) {
    const section=playingSection({...looping,elapsed});
    assert.deepEqual([section.start,section.end,section.position],[900,100,(900+elapsed)%1000]);
  }
  released();
  assert.ok(nodes.at(-1).stopAt > clock.currentTime);
  voice.play('ep', {});
  await flush();
  assert.equal(nodes.length,6);
  assert.equal(voice.victory().slice(0,2),'35');
  await flush();
  assert.equal(nodes.length,7);
  voice.play('peak',{},Symbol());
  await flush();
  assert.equal(nodes.length,7);
  const newest = history.entry(0,true);
  const previous = history.entry(1,true);
  assert.equal(newest.event,'ep');
  assert.equal(previous.event,'card');
  await history.toggle(previous);
  assert.equal(history.playback.choice.file, previous.choice.file);
  assert.equal(nodes.at(-1).started[1], previous.offset / 1000);
  assert.equal(history.entry(0,true),newest);
  assert.equal(voice.playback.event,'base');
  await history.toggle(previous);
  assert.equal(history.playback,undefined);
  const fallback = new BattleVoice(() => ({}),files);
  assert.equal(fallback.victory(),'13_吐息.mp3');
  fallback.dispose();
});
