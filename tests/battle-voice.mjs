import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { buildVoiceIndex } from '../scripts/voice-index.mjs';

const server = await createServer({ server: { middlewareMode:true, hmr:false, ws:false }, appType:'custom' });
const { VOICE_TRACKS } = await server.ssrLoadModule('/src/data/voices.ts');
const { selectVoicePool } = await server.ssrLoadModule('/src/models/voiceSelection.ts');
const { BattleVoice, nextVoiceStop } = await server.ssrLoadModule('/src/platform/battleVoice.ts');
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
      if (rule.intervals === 'normalCue') assert.ok(starts.length,file);
      else if (rule.intervals) assert.ok(index[file][rule.intervals].length,file);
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

test('HP hits use the reviewed range for mouth state and cumulative damage', () => {
  for (const [damage, normal, gagged] of [
    [1,'フィ','11'], [4,'フィ','11'], [5,'50','12'], [9,'50','12'], [10,'29','43'], [15,'29','43'],
  ]) {
    for (const [mouth, expected] of [[0,normal],[1,gagged]]) {
      const pool = selectVoicePool('hp', {Gagged:mouth, turnHpDamage:damage}, () => true);
      assert.deepEqual(pool.map(c => [c.file.slice(0,2), c.rule.intervals]), [[expected, 'hpDamage']]);
    }
  }
  assert.deepEqual(choices('hp',{Gagged:1, turnHpDamage:0}), []);
  assert.deepEqual(choices('hp',{Fainted:1, turnHpDamage:10}), []);
  assert.deepEqual(choices('hp',{Death:1, turnHpDamage:10}), []);
});

test('breath uses remaining stacks per action and fainted voices exclude all lower factors', () => {
  for (const [remaining, file] of [[0,'14'],[1,'16'],[3,'16'],[4,'18'],[6,'18'],[7,'19'],[9,'19'],[10,'21'],[12,'21'],[13,'24'],[15,'24'],[16,'48'],[25,'48']]) {
    const facts = {Aftershocks:remaining,paid:3};
    assert.deepEqual(choices('breath',facts),[file]);
    assert.deepEqual(choices('breath',{...facts,Gagged:1}),[remaining ? '43' : '09']);
  }
  const facts = {Fainted:1,Gagged:1,Aftershocks:20,Starvation:1,'touch:head':1,'card:blowjob':1};
  for (const [event,file] of Object.entries({base:'13',ep:'16',peak:'15',breath:'14',card:null,touch:null,status:null,hp:null})) {
    assert.deepEqual(choices(event,facts),file ? [file] : []);
    assert.deepEqual(choices(event,{...facts,Death:1}),[]);
  }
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
  for (const [elapsed,start,end] of [[50,900,100],[125,900,100]]) {
    const section=playingSection({...looping,elapsed});
    assert.deepEqual([section.start,section.end,section.position],[start,end,(900+elapsed)%1000]);
  }
  assert.equal(nextVoiceStop(looping.stops, 999, 1000), 1100);
  assert.equal(nextVoiceStop([0,...looping.stops], 999, 1000), 1000);
  const liveNode = nodes.at(-1);
  assert.equal(liveNode.stopAt, undefined);
  const fileEnd = liveNode.started[0] + liveNode.buffer.duration - liveNode.started[1];
  clock.currentTime = fileEnd - .001;
  released();
  const firstStop = index[voice.playback.choice.file].stops[0];
  assert.ok(Math.abs(liveNode.stopAt - fileEnd - firstStop / 1000) < .00001);
  voice.play('ep', {});
  await flush();
  assert.equal(nodes.length,6);
  assert.equal(voice.victory().slice(0,2),'35');
  await flush();
  assert.equal(nodes.length,7);
  voice.play('peak',{},Symbol());
  await flush();
  assert.equal(nodes.length,7);
  const [newest,previous] = history.entries(true);
  assert.equal(newest.event,'ep');
  assert.equal(previous.event,'card');
  await history.toggle(previous,1);
  assert.equal(history.playback.choice.file, previous.choice.file);
  assert.equal(nodes.at(-1).started[1], previous.offset / 1000);
  assert.equal(history.entries(true)[0],newest);
  assert.equal(voice.playback.event,'base');
  const base = history.entries(false)[0];
  await history.toggle(base, 2);
  const audition = nodes.at(-1);
  assert.equal(audition.loop, true);
  assert.equal(audition.stopAt, undefined);
  assert.equal(history.entries(true)[2], base);
  clock.currentTime += audition.buffer.duration + 1;
  assert.equal(history.playback.event, 'base');
  await history.toggle(previous, 1);
  assert.equal(audition.stopAt, 0);
  assert.equal(history.playback.event, 'card');
  assert.ok(nodes.at(-1).stopAt > clock.currentTime);
  await history.toggle(base, 2);
  await history.toggle(base, 2);
  assert.equal(history.playback,undefined);
  const facts = {Gagged:1,Aftershocks:2};
  const sequence = new BattleVoice(() => facts,files);
  t.after(() => sequence.dispose());
  sequence.refreshBase();
  await flush();
  const resume = sequence.holdBase();
  sequence.play('breath');
  await flush();
  assert.equal(sequence.playback.choice.file.slice(0,2),'43');
  facts.Aftershocks = 0;
  sequence.play('breath');
  await flush();
  assert.equal(sequence.playback.choice.file.slice(0,2),'09');
  nodes.at(-1).onended();
  sequence.refreshBase();
  assert.equal(sequence.playback,undefined);
  resume();
  await flush();
  assert.equal(sequence.playback.event,'base');
  facts.Fainted = 1;
  const faintedHit = Symbol();
  const finishPeak = sequence.play('peak',{},faintedHit);
  await flush();
  assert.equal(sequence.playback.choice.file.slice(0,2),'15');
  const peakNode = nodes.at(-1);
  const {stops,offset,buffer} = sequence.playback;
  const duration = buffer.duration * 1000;
  const pastFirstCue = nextVoiceStop(stops, offset, duration) + 1;
  clock.currentTime += (pastFirstCue - offset) / 1000;
  assert.equal(sequence.play('peak',{},faintedHit),undefined);
  await flush();
  assert.equal(nodes.at(-1),peakNode);
  assert.equal(peakNode.stopAt,undefined);
  finishPeak();
  const position = pastFirstCue % duration;
  const expectedStop = clock.currentTime + (nextVoiceStop(stops,position,duration) - position) / 1000;
  assert.ok(Math.abs(peakNode.stopAt - expectedStop) < .00001);
  nodes.at(-1).onended();
  sequence.refreshBase();
  await flush();
  assert.equal(sequence.playback.choice.file.slice(0,2),'13');
  const fallback = new BattleVoice(() => ({}),files);
  assert.equal(fallback.victory(),'13_吐息.mp3');
  fallback.dispose();
});
