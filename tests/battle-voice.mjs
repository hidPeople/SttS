import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { buildVoiceIndex } from '../scripts/voice-index.mjs';
import { peakPreview } from '../tools/data-editor/public/voice-review.js';

const server = await createServer({ server: { middlewareMode:true, hmr:false, ws:false }, appType:'custom' });
const { VOICE_TRACKS } = await server.ssrLoadModule('/src/data/voices.ts');
const { selectVoicePool, selectBaseVoices, voiceAllowed } = await server.ssrLoadModule('/src/models/voiceSelection.ts');
const { BASE_VOICE_PROFILES } = await server.ssrLoadModule('/src/data/baseVoice.ts');
const { nextVoiceStop, VoicePieceCache, voiceMedia } = await server.ssrLoadModule('/src/platform/voiceStream.ts');
const {default:compiledCues} = await server.ssrLoadModule('virtual:voice-index');
const {LEVEL_HOP, LIFT_UP, LIFT_DOWN, QUIET} = await server.ssrLoadModule('/src/models/voiceMotion.ts');
const {pieceMs, leadMs} = await server.ssrLoadModule('virtual:voice-media');
const { TitleVoice } = await server.ssrLoadModule('/src/platform/titleVoice.ts');
const { BattleVoice } = await server.ssrLoadModule('/src/platform/battleVoice.ts');
const { cooldownRoute, cooldownCuts } = await server.ssrLoadModule('/src/models/voiceCooldown.ts');
const timing = await server.ssrLoadModule('/src/models/peakTiming.ts');
const { peakGroups, peakRiseTail, extraPeakCycle } = timing;
const { EP_HEART_EFFECT } = await server.ssrLoadModule('/src/data/epPresentation.ts');
const { selectedVoiceConditions, playingSection } = await server.ssrLoadModule('/src/debug/voiceReadout.ts');
const { VoiceHistory, historyLabel } = await server.ssrLoadModule('/src/debug/voiceHistory.ts');
await server.close();
const load = name => JSON.parse(readFileSync(new URL('../src/data/' + name + '.json', import.meta.url)));
const index = buildVoiceIndex(load('voiceSilence'), load('voiceReview'));
test('voice review samples one full EP hit on the audio timeline with the battle delay, reversal and flashes', () => {
  const delay = EP_HEART_EFFECT.travelDuration;
  const normal = peakPreview({start:1000,end:3000},timing,delay);
  assert.equal(normal.sample(delay-1).fill,0);
  assert.equal(normal.maxAt,delay+320);
  assert.equal(normal.sample(normal.maxAt).fill,1);
  assert.equal(normal.sample(normal.maxAt+80).alpha,.35);
  assert.equal(normal.end,normal.maxAt+800);
  assert.equal(normal.sample(normal.end).fill,0);
  const long = peakPreview({start:25796,end:30927,climax:{start:29239,end:30927}},timing,delay);
  assert.equal(long.maxAt,3280);
  const first = delay+160+780;
  assert.ok(long.sample(first).fill > long.sample(first+780).fill);
  assert.ok(long.sample(first+780).fill < long.sample(first+1560).fill);
  assert.equal(long.end,5376);
  assert.equal(long.sample(long.end-1).fill,1);
  assert.equal(long.sample(long.end).fill,0);
  for (const peak of Object.values(index).flatMap(track=>track.peaks)) {
    const preview = peakPreview(peak,timing,delay);
    assert.equal(preview.sample(preview.maxAt).fill,1);
    for (let ms=0;ms<preview.end;ms+=16) {
      const {fill,alpha} = preview.sample(ms);
      assert.ok(fill>=0 && fill<=1 && alpha>=.35 && alpha<=1);
    }
  }
});
test('portrait motion is compiled per reviewed cut, with local lifts only during long waits', () => {
  const delay = EP_HEART_EFFECT.travelDuration;
  const half = timing.PEAK_RISE_DURATION / 2;
  for (const [file, track] of Object.entries(compiledCues)) {
    for (const {start, end, climax, motion} of track.peaks) {
      if (!climax || !voiceMedia[file] || start >= end) continue;
      assert.ok(motion, file + ' ' + start);
      assert.equal(atob(motion.wave).length, Math.floor((end - start) / LEVEL_HOP) + 1);
      assert.ok(motion.threshold >= 10 && motion.threshold <= 100);
      const tail = peakRiseTail(half, climax.start - start - half, delay);
      const limit = Math.min(delay + half + tail.duration, climax.start - start);
      assert.ok(motion.lifts.length <= 3);
      for (const {at, height} of motion.lifts) {
        assert.ok(tail.extra >= LIFT_UP + LIFT_DOWN + QUIET);
        assert.ok(at > delay + half && at + LIFT_DOWN + QUIET <= limit);
        assert.ok(height > 0 && height <= 4.6);
      }
    }
  }
});
test('peak cuts use inclusive lead preferences and only exactly matching cores share an entry', () => {
  const core = {start:4100,end:5100};
  const cuts = [0,3300,3800].map(start => ({start,end:5600,climax:core}));
  const overlap = {start:4000,end:5800,climax:{start:4100,end:5300}};
  const all = [...cuts,overlap];
  assert.deepEqual(peakGroups(all,'first'), [cuts.slice(0,2)]);
  assert.deepEqual(peakGroups(all,'repeat'), [cuts.slice(1),[overlap]]);
  assert.deepEqual(peakGroups(all,'last'), [cuts,[overlap]]);
  assert.deepEqual(peakGroups(all,'first',core), [[overlap]]);
  assert.deepEqual(peakGroups([{start:500,end:900}],'first'), [[{start:500,end:900}]]);
});

test('rise compensates only the outstanding audio lead and extra flash periods lengthen individually', () => {
  for (const [lead, duration] of [[-1,160],[780,160],[781,161],[900,280],[1560,940]]) {
    const tail = peakRiseTail(160,lead,620);
    assert.equal(tail.duration,duration);
    let last = 0;
    for (let i=0;i<=100;i++) {
      const x=tail.ease(i/100);
      assert.ok(x>=last-1e-9 && x<=1+1e-9);
      last=x;
    }
    assert.ok(Math.abs(last-1)<1e-9);
  }
  assert.deepEqual(Array.from({length:7}, (_,i)=>extraPeakCycle(i+1,160,{start:-50,end:9000},620)),[176,192,208,224,240,256,0]);
  for (const core of [undefined,{start:621,end:900},{start:-100,end:620}]) assert.equal(extraPeakCycle(1,160,core,620),0);
});

test('long leads pull the displayed EP back once and push forward once before the bounded final rise', () => {
  // Half of the 320 ms rise has elapsed when the audio clock is sampled.
  for (const [lead, maxTime] of [[1721,1721],[2053,2053],[2500,2500],[2524,2524],
    [2779,2779],[3280,3280],[3443,3280],[9000,3280]]) {
    const tail = peakRiseTail(160,lead-160,620);
    assert.equal(160 + tail.duration + 620, maxTime);
    const at = ms => tail.ease(ms / tail.duration);
    const release = tail.duration - 160;
    const trough = Math.min(1560, release);
    assert.ok(Math.abs(at(780)-.38)<1e-9);
    assert.ok(at(trough)<at(780));
    if (lead === 1721) assert.ok(at(trough)>.379);
    if (lead > 2500) assert.ok(at(release)>at(trough));
    for (let ms=1;ms<=tail.duration;ms++) {
      const value=at(ms), difference=value-at(ms-1);
      assert.ok(value>=-1e-9 && value<=1+1e-9);
      assert.ok(Math.abs(difference)<.011, 'no discontinuity when the audio lead runs out');
      assert.ok(ms>780 && ms<=trough ? difference<=1e-9 : difference>=-1e-9);
    }
    assert.equal(at(tail.duration),1);
  }
});
const choices = (event, facts) => selectVoicePool(event, facts, () => true).map(c => c.file.slice(0,2));

test('the catalog covers the silence map and every assigned event has usable segments', () => {
  assert.deepEqual(Object.keys(VOICE_TRACKS).sort(), Object.keys(index).sort());
  assert.deepEqual(Object.keys(BASE_VOICE_PROFILES).sort(), Object.keys(index).sort());
  for (const [file,rules] of Object.entries(VOICE_TRACKS)) {
    const {starts, peaks, ends} = index[file];
    const profile = BASE_VOICE_PROFILES[file];
    if (profile.bpm !== null && profile.requires !== 'eventOnly') {
      assert.ok(profile.bpm > 0 && Number.isFinite(profile.lufs) && Number.isFinite(profile.intensity) && starts.length, file);
    }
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
  assert.deepEqual(choices('base',{Gagged:1,InsertM:1,Horny:1}), ['07']);
  assert.deepEqual(choices('base',{paid:3}), []);
  assert.deepEqual(choices('base',{MultipleOrgasmsTorture:1}), ['30']);
  assert.deepEqual(choices('card',{'card:blowjob':1}), ['04']);
  assert.deepEqual(choices('card',{'card:blowjob':1,Gagged:1}), ['09']);
});

test('base formula follows prologue transitions, EP thresholds and mouth restrictions', () => {
  const base = facts => choices('base', facts);
  assert.deepEqual(base({Starvation:1}), ['15']);
  for (const part of ['InsertV','InsertA']) assert.deepEqual(base({Starvation:1,[part]:1}), ['17']);
  assert.deepEqual(base({Starvation:1,InsertV:1,InsertA:1,Horny:1}), ['39']);
  assert.deepEqual(base({EP:79}), []);
  assert.deepEqual(base({EP:80}), ['13']);
  assert.deepEqual(base({Gagged:1,InsertM:1,lastOralCard:1}), ['03']);
  assert.ok(base({Gagged:1,IntrudedM:1,lastOralCard:1}).every(id => +id > 8));
  const from = previous => selectBaseVoices({Aftershocks:3}, () => true, previous).choices.map(c=>c.file.slice(0,2));
  assert.deepEqual(from(undefined), ['17','18']);
  assert.deepEqual(from(26), ['18']);
  assert.deepEqual(from(30), ['17']);
});

test('08 requires both mouth insertion and max desire only for base playback',()=>{
  const base = facts => choices('base',{Gagged:1,...facts});
  for(const status of ['Horny','InHeat','Frustrated','TurnedOn','none']){
    for(const lastOralCard of [0,1])for(const Aftershocks of [0,6,10,12]){
      const options=base({InsertM:1,[status]:1,lastOralCard,Aftershocks});
      assert.ok(options.length && !options.includes('08'));
    }
  }
  assert.ok(base({InsertM:1,DesperateToCum:1,lastOralCard:1}).includes('08'));
  assert.ok(!base({IntrudedM:1,DesperateToCum:1,lastOralCard:1}).includes('08'));
  assert.ok(choices('card',{'card:noHandsDeepthroat':1}).includes('08'));
  assert.ok(cooldownRoute('35_喘ぎ声(3P).mp3',true).release.some(c=>c.file.startsWith('08_')));
});
test('cooldown matches the comparison routes and uses source intensity for all reviewed release cuts', () => {
  const file = id => Object.keys(index).find(f => Number(f.slice(0,2)) === id);
  for (const [id,direct,expected] of [
    [14,true,[]],[35,true,[14]],[19,false,[16,14]],[11,false,[15,14]],
    [23,true,[15,14]],[10,true,[15,14]],[8,true,[15,14]],[25,true,[15,15,14]],[37,true,[15,15,14]],
  ]) {
    const route = cooldownRoute(file(id),direct);
    assert.deepEqual(route.files,expected.map(file));
    const candidates = Object.entries(index).flatMap(([name,t]) => t.gaggedRelease.map(r=>({file:name,...r})));
    assert.deepEqual(route.release, !direct || ![35,10,8,37].includes(id) ? [] :
      candidates.filter(c => (c.file === file(43)) === (BASE_VOICE_PROFILES[file(id)].intensity >= 50)));
  }
  const tracks = load('voiceSilence').tracks;
  const cuts = cooldownCuts(file(37),'base',f => tracks[f].durationMs);
  assert.deepEqual(cuts.map(c=>c.file),[43,15,14].map(file));
  const double = cuts[1];
  assert.ok(index[double.file].starts.includes(double.start));
  assert.equal(index[double.file].stops.filter(t=>t>double.start&&t<double.end).length,1);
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
  const facts = {Fainted:1,Aftershocks:20,Starvation:1,'touch:head':1,'card:blowjob':1};
  for (const [event,file] of Object.entries({base:'13',ep:'16',peak:'15',breath:'14',card:null,touch:null,status:null,hp:null})) {
    assert.deepEqual(choices(event,facts),file ? [file] : []);
    assert.deepEqual(choices(event,{...facts,Gagged:1}),[]);
    assert.deepEqual(choices(event,{...facts,Death:1}),[]);
  }
});

test('Gagged only permits compatible tracks even for unconditional and touch rules', () => {
  const allowed = Object.keys(VOICE_TRACKS).filter(file => voiceAllowed({Gagged:1},file));
  assert.deepEqual(allowed.map(file => file.slice(0,2)),
    ['03','04','05','06','07','08','09','10','11','12','35','36','37','38','43']);
  assert.deepEqual(choices('card',{Gagged:1,'card:seduction':1}),[]);
  assert.deepEqual(choices('touch',{Gagged:1,'touch:head':1}),[]);
  assert.ok(allowed.every(file => !voiceAllowed({Gagged:1,Death:1},file)));
});

test('audio clock schedules adjacent phases, enforces hit/action ownership and resumes victory base', async t => {
  const nodes = [];
  let clock;
  const requests = [];
  t.mock.method(globalThis,'fetch',async url => { requests.push(url); return {ok:true,arrayBuffer:async () => new ArrayBuffer(1)}; });
  class AudioClock {
    constructor() { this.currentTime = 0; clock = this; }
    createGain() { return {gain:{value:0}, connect(){}, disconnect(){}}; }
    async decodeAudioData() { return {duration:4.12, length:197760, numberOfChannels:2}; }
    createBufferSource() {
      const node = {connect(){},disconnect(){},start(...args){this.started = args;},stop(when){this.stopAt = when ?? 0;}};
      nodes.push(node);
      return node;
    }
  }
  const old = globalThis.AudioContext;
  globalThis.AudioContext = AudioClock;
  t.after(() => { if (old) globalThis.AudioContext = old; else delete globalThis.AudioContext; });
  const files = Object.fromEntries(Object.entries(load('voiceSilence').tracks).map(([file,t]) => [file,{directory:file+'/',duration:t.durationMs}]));
  const voice = new BattleVoice(() => ({Gagged:1}),files);
  t.after(() => voice.dispose());
  const history = new VoiceHistory(voice);
  t.after(() => history.dispose());
  const flush = () => new Promise(resolve => setImmediate(resolve));
  t.mock.method(Math,'random',() => .99); // 43 has both a main range and an ending range.
  const advance = async seconds => {
    const target = clock.currentTime + seconds;
    for (;;) {
      const active = nodes.filter(n => n.onended).map(n => [n,Math.min(n.stopAt ?? Infinity,n.started[0]+n.started[2])])
        .sort((a,b) => a[1]-b[1]);
      if (!active.length || active[0][1] > target) break;
      const [node,end] = active[0];
      clock.currentTime = Math.max(clock.currentTime,end);
      const ended=node.onended; node.onended=null; ended(); await flush();
    }
    clock.currentTime = target;
  };
  const touch = new BattleVoice(() => ({}),files);
  touch.play('touch',{'touch:head':1});
  await flush();
  const head = touch.playback;
  const firstPiece = Math.floor(head.offset/pieceMs);
  const lastPiece = Math.ceil(head.range.end/pieceMs)-1;
  const headRequests = Array.from({length:Math.min(2,lastPiece-firstPiece+1)}, (_,i)=>head.track.directory+(firstPiece+i)+'.ogg');
  assert.deepEqual(requests,headRequests);
  assert.equal(nodes[0].started[1], (head.offset-Math.max(0,firstPiece*pieceMs-leadMs))/1000);
  await advance((head.range.end-head.offset)/1000 + .01);
  assert.equal(touch.playback,undefined);
  const heard = requests.length;
  touch.play('touch',{'touch:head':1}); await flush();
  assert.equal(requests.length,heard,'same piece reuses decoded PCM');
  touch.dispose();

  // The main section is cut out on the audio clock, including at a piece boundary.
  for (const facts of [{}, {Gagged:1}, {MultipleOrgasmsTorture:1}]) {
    const hold = new BattleVoice(() => facts,files);
    const startIndex = nodes.length;
    hold.play('peak',{},Symbol(),'hold')?.();
    await flush();
    const cut = hold.playback;
    assert.ok(cut?.range?.climax && cut.ending);
    assert.equal(cut.range.end,cut.range.climax.start);
    const lead = (cut.range.end-cut.offset)/1000;
    assert.ok(lead>0);
    const start = nodes[startIndex].started[0];
    await advance(lead+.25);
    const scheduled = nodes.slice(startIndex).map(n=>n.started);
    const outro = scheduled.find(args=>args[0]>start+lead+.01);
    assert.ok(outro && Math.abs(outro[0]-start-lead-.5)<1e-6);
    const last = scheduled[scheduled.indexOf(outro)-1];
    assert.ok(Math.abs(last[0]+last[2]-start-lead)<1e-6);
    hold.dispose();
  }

  // Title taps replace the previous line and use their own cuts, including the 4 s piece join.
  const title = new TitleVoice();
  const beforeTitle = requests.length;
  assert.deepEqual(index['フィニッシュパターン2.mp3'].titleSigil,[
    {start:0,end:1849}, {start:1849,end:3902}, {start:3902,end:6601}
  ]);
  const titleNodes = nodes.length;
  const touchStates=[];
  for (const count of [1,2,3]) {
    title.play(count, count<3 ? playing=>touchStates.push([count,playing]) : undefined);
    await flush();
  }
  assert.deepEqual(touchStates,[[1,true],[1,false],[2,true],[2,false]]);
  const lines = nodes.slice(titleNodes);
  assert.deepEqual(lines.map(n=>n.started.slice(1)), [[0,1.849],[1.849,2.053],[3.902,.098],[.060,2.601]]);
  assert.deepEqual(lines.slice(0,2).map(n=>n.stopAt),[0,0]);
  assert.ok(Math.abs(lines[3].started[0]-lines[2].started[0]-.098)<1e-6);
  assert.equal(requests.length-beforeTitle,2);
  const natural=[];
  title.play(1,playing=>natural.push(playing));
  assert.deepEqual(natural,[]);
  await flush();
  assert.deepEqual(natural,[true]);
  const last=nodes.at(-1), ended=last.onended;
  last.onended=null; ended();
  title.dispose();
  assert.deepEqual(natural,[true,false]);
  assert.ok(lines.every(n=>n.onended===null));

  const menu = new TitleVoice();
  const titleTrack = id => voiceMedia[Object.keys(index).find(file=>file.startsWith(id+'_'))];
  const random=Math.random;
  try {
    Math.random=()=>0;
    menu.touchB(); menu.touchB(); await flush();
    assert.equal(menu.current.stream.track,titleTrack('20'));
    assert.equal(nodes.at(-1).started[2],1.41);
    const first=menu.current;
    const firstNode=nodes.at(-1);
    menu.touchB();await flush();assert.notEqual(menu.current,first);
    assert.equal(firstNode.stopAt,0);
    await advance(1.42);
    assert.equal(menu.current,undefined);
    menu.touchB();await flush();
    const interrupted=nodes.at(-1);
    menu.play(1);await flush();
    assert.equal(interrupted.stopAt,0);
    const sigil=menu.current;
    menu.touchB();assert.equal(menu.current,sigil);
    menu.play(2);menu.play(3);await flush();
    await advance(2.68);
    assert.equal(menu.canTouchB,false);
    await advance(.03);
    assert.equal(menu.current.stream.track,titleTrack('17'));
    assert.equal(menu.canTouchB,true);
    await advance(5);
    assert.equal(menu.current.stream.track,titleTrack('17'));
    menu.touchB();await flush();
    assert.equal(menu.current.stream.track,titleTrack('21'));
    assert.equal(nodes.at(-1).started[2],1.674);
    await advance(1.68);
    assert.equal(menu.current.stream.track,titleTrack('17'));
    for (const count of [4,5]) {
      menu.play(count);await flush();
      assert.equal(menu.current.stream.track,titleTrack('29'));
      const repeat=menu.current;
      menu.touchB();assert.equal(menu.current,repeat);
    }
    await advance(1.17);
    assert.equal(menu.current.stream.track,titleTrack('17'));
    assert.equal(menu.canTouchB,true);
    menu.pause();assert.equal(menu.current,undefined);
    menu.resume();await flush();assert.equal(menu.current.stream.track,titleTrack('17'));
  } finally { menu.dispose(); Math.random=random; }
  assert.equal(menu.current,undefined);

  const nearJoin = {...head, offset:pieceMs-2, range:{start:pieceMs-2,end:pieceMs+500}};
  const join = voice.createStream(nearJoin,clock.createGain(),()=>{},()=>{});
  const beforeJoin = requests.length;
  await join.fill();
  assert.deepEqual(requests.slice(beforeJoin),[head.track.directory+'1.ogg']);
  assert.equal(nodes.at(-1).started[1],(leadMs-2)/1000);
  join.stop();

  const hit = Symbol();
  voice.play('peak',{},hit); await flush();
  const main = voice.playback;
  assert.ok(main.range.climax.start-main.offset>=800);
  assert.equal(voice.peakTiming(hit).start,main.range.climax.start-main.offset);
  assert.equal(voice.peakTiming(Symbol()),undefined);
  assert.ok(voice.peakMotion()?.motion.wave.length > 0);
  assert.equal(voice.peakMotion().elapsed, 0);
  voice.setAudible(false);
  assert.equal(voice.peakMotion(), undefined);
  assert.equal(voice.peakTiming(hit),undefined);
  voice.setAudible(true);
  const section = playingSection(main);
  assert.equal(section.event,'peak');
  assert.deepEqual(section.climax, main.range.climax);
  assert.equal(playingSection({...main, event:'hp'}).climax,undefined);
  assert.equal(playingSection({...main, range:{start:main.range.start,end:main.range.end}}).climax,undefined);
  assert.deepEqual(selectedVoiceConditions(section.choice),['Gagged']);
  const count=nodes.length;
  voice.play('peak',{},hit); voice.play('ep',{}); await flush();
  assert.equal(nodes.length,count);
  const mainAt=clock.currentTime;
  await advance((main.range.end-main.offset)/1000+.01);
  const tail=playingSection(voice.playback);
  assert.equal(voice.peakMotion(), undefined);
  assert.equal(tail.event,'end');
  assert.equal(tail.climax,undefined);
  assert.ok(Math.abs(tail.position-tail.start-10)<.001);
  assert.ok(nodes.some(n=>Math.abs(n.started[0]-(mainAt+(main.range.end-main.offset)/1000))<1e-8),'seamless ending');
  voice.play('peak',{},hit); await flush();
  assert.notDeepEqual(voice.playback.range, main.range);
  voice.beginAction();
  const release = voice.play('card',{'card:blowjob':1}); await flush();
  assert.deepEqual(selectedVoiceConditions(voice.playback.choice),['Gagged','card:blowjob']);
  const looping = {...voice.playback, offset:900, stops:[100,500,900], track:{duration:1000}};
  for (const elapsed of [50,125]) {
    const section=playingSection({...looping,elapsed});
    assert.deepEqual([section.start,section.end,section.position],[900,100,(900+elapsed)%1000]);
  }
  assert.equal(nextVoiceStop(looping.stops,999,1000),1100);
  assert.equal(nextVoiceStop([0,...looping.stops],999,1000),1000);
  const card = voice.playback;
  await advance((card.track.duration-card.offset-1)/1000);
  release();
  await advance(.0005); assert.equal(voice.playback.event,'card');
  await advance(.001 + (card.stops[0] ?? 0)/1000); assert.equal(voice.playback,undefined);
  voice.play('ep', {}); await flush();
  assert.equal(voice.victory().slice(0,2),'35'); await flush();
  assert.equal(voice.play('peak',{},Symbol()),undefined);
  const [newest,previous] = history.entries(true);
  assert.equal(newest.event,'ep'); assert.equal(previous.event,'card');
  await history.toggle(previous,1);
  assert.equal(history.playback.offset,previous.offset);
  assert.equal(history.entries(true)[0],newest);
  assert.equal(voice.playback.event,'base');
  const base = history.entries(false)[0];
  await history.toggle(base,2);
  assert.equal(history.entries(true)[2],base);
  await advance((files[base.choice.file].duration+1000)/1000);
  assert.equal(history.playback.event,'base');
  await history.toggle(previous,1);
  assert.equal(history.playback.event,'card');
  await history.toggle(base,2); await history.toggle(base,2);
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
  await advance((sequence.playback.range.end-sequence.playback.offset)/1000+.01);
  sequence.refreshBase();
  assert.equal(sequence.playback,undefined);
  resume();
  await flush();
  assert.equal(sequence.playback.event,'base');
  facts.Fainted = 1;
  sequence.refreshBase();
  assert.equal(sequence.playback,undefined);
  facts.Gagged = 0;
  const faintedHit = Symbol();
  const finishPeak = sequence.play('peak',{},faintedHit);
  await flush();
  assert.equal(sequence.playback.choice.file.slice(0,2),'15');
  const {stops,offset,track} = sequence.playback;
  const pastFirstCue = nextVoiceStop(stops,offset,track.duration)+1;
  await advance((pastFirstCue-offset)/1000);
  assert.equal(sequence.play('peak',{},faintedHit),undefined);
  assert.equal(sequence.playback.event,'peak');
  finishPeak();
  const pos=pastFirstCue%track.duration;
  const remaining=(nextVoiceStop(stops,pos,track.duration)-pos)/1000;
  await advance(remaining-.001); assert.equal(sequence.playback.event,'peak');
  await advance(.002);
  sequence.refreshBase();
  await flush();
  assert.equal(sequence.playback.choice.file.slice(0,2),'13');
  facts.Death = 1;
  sequence.refreshBase();
  assert.equal(sequence.playback,undefined);
  assert.equal(sequence.victory(),'');
  const silent = new BattleVoice(() => ({}),files);
  assert.equal(silent.victory(''),'');
  assert.equal(silent.playback,undefined);
  silent.dispose();
  const fallback = new BattleVoice(() => ({}),files);
  assert.equal(fallback.victory(),'13_吐息.mp3');
  fallback.dispose();

  const chain = new BattleVoice(() => ({}),files);
  t.after(() => chain.dispose());
  chain.play('peak',{MultipleOrgasms:1},hit,'first');
  await flush();
  assert.ok(chain.playback.choice.file.startsWith('44_'));
  chain.play('peak',{OrgasmsHell:1},hit,'repeat');
  await flush();
  assert.ok(chain.playback.choice.file.startsWith('48_'));
  const lead = chain.peakTiming(hit).start;
  assert.ok(lead<=800);
  await advance(lead/1000+.01);
  assert.equal(chain.play('peak',{MultipleOrgasmsTorture:1},hit,'repeat'),undefined);
  assert.ok(chain.playback.choice.file.startsWith('48_'));
  await advance(chain.peakTiming(hit).end/1000+.01);
  chain.play('peak',{MultipleOrgasmsTorture:1},hit,'repeat');
  await flush();
  assert.ok(chain.playback.choice.file.startsWith('49_'));
  chain.dispose();

  // The next turn can consume the last stack either side of the audio ending.
  for (const mode of ['silent','duringHold','newBase','interrupted','gagged']) {
    const facts = {Aftershocks:1};
    const player = new BattleVoice(()=>facts,files);
    t.after(()=>player.dispose());
    const clips=[];
    player.onPlaybackStarted(c=>clips.push(c));
    player.play('peak',{MultipleOrgasms:1},Symbol())?.();
    player.refreshBase();
    await flush();
    const main = player.playback;
    assert.ok(main.ending);
    await advance((main.range.end-main.offset)/1000+.01);
    assert.equal(playingSection(player.playback).event,'end');
    const resume=player.holdBase();
    facts.Aftershocks=0;
    if (mode==='newBase') facts.InsertV=1;
    if (mode==='gagged') facts.Gagged=1;
    player.refreshBase();
    if (mode==='duringHold' || mode==='interrupted') {
      await advance(20);
      assert.equal(player.playback,undefined);
      if (mode==='interrupted') player.play('touch',{'touch:head':1});
    }
    resume();
    await flush();
    await advance(20);
    const breaths=clips.filter(c=>c.event==='cooldown');
    if (mode==='silent' || mode==='duringHold') {
      assert.deepEqual(clips.map(c=>c.event),['peak','cooldown']);
      assert.equal(breaths[0].choice.file,'14_吐息.mp3');
      assert.equal(selectedVoiceConditions(breaths[0].choice)[0],'絶頂終了後 ／ '+main.choice.file);
      assert.equal(player.playback,undefined);
    } else {
      assert.equal(breaths.length,0,mode);
      if (mode==='newBase') assert.equal(player.playback.event,'base');
    }
    player.dispose();
  }

  const state = {Gagged:1,InsertM:1};
  const cooling = new BattleVoice(() => state,files);
  t.after(()=>cooling.dispose());
  const heardClips = [];
  cooling.onPlaybackStarted(c=>heardClips.push([c.event,c.choice.file.slice(0,2)]));
  cooling.refreshBase();await flush();
  assert.equal(cooling.playback.choice.file.slice(0,2),'35');
  state.Gagged=state.InsertM=0;
  cooling.refreshBase();await advance(20);
  assert.deepEqual(heardClips.map(c=>c[0]),['base','gaggedRelease','cooldown']);
  assert.equal(heardClips[2][1],'14');
  assert.equal(cooling.playback,undefined);
  state.Gagged=state.InsertM=1;
  cooling.refreshBase();await flush();
  cooling.beginAction();
  cooling.play('ep',{'part:M':1})?.();await flush();
  state.InsertM=0;
  cooling.refreshBase();
  cooling.play('ep',{'part:M':1})?.();await flush();
  state.Gagged=0;
  cooling.endAction();cooling.refreshBase();await advance(20);
  assert.deepEqual(heardClips.slice(3),[['base','35'],['ep','10'],['ep','11'],['cooldown','15'],['cooldown','14']]);
  const beforeSilence=heardClips.length;
  cooling.play('ep')?.();await flush();await advance(20);
  assert.equal(heardClips.length,beforeSilence+1,'an isolated reaction without a base has no cooldown');
  for (const interrupt of ['base','touch','death']) {
    state.Gagged=state.InsertM=1;
    cooling.refreshBase();await flush();
    const p=cooling.playback;
    state.Gagged=state.InsertM=0;
    cooling.refreshBase();
    await advance((nextVoiceStop(p.stops,p.offset,p.track.duration)-p.offset)/1000+.01);
    assert.equal(cooling.playback.event,'gaggedRelease');
    const count=heardClips.length;
    if (interrupt==='touch') cooling.play('touch',{'touch:head':1});
    else {state.Death=Number(interrupt==='death');state.InsertV=Number(interrupt==='base');cooling.refreshBase();}
    await flush();await advance(8);
    assert.ok(!heardClips.slice(count).some(([event])=>event==='cooldown'));
    assert.equal(cooling.playback?.event,interrupt==='base'?'base':undefined);
    state.Death=state.InsertV=0;
  }
  cooling.dispose();

  const cache = new VoicePieceCache(), signal = new AbortController().signal;
  const trackForCache = {directory:'cache-test/',duration:60000};
  for (let i=0;i<8;i++) await cache.read(trackForCache,i,signal);
  const warmed = requests.length;
  await cache.read(trackForCache,7,signal);
  assert.equal(requests.length,warmed);
  await cache.read(trackForCache,0,signal);
  assert.equal(requests.length,warmed+1,'8 MiB limit evicts the oldest PCM');

  const simultaneous = requests.length;
  const interrupted = new AbortController();
  const stale = cache.read(trackForCache, 9, interrupted.signal);
  const active = cache.read(trackForCache, 9, signal);
  interrupted.abort();
  await assert.rejects(stale, {name:'AbortError'});
  const decoded = await active;
  assert.equal(await cache.read(trackForCache, 9, signal),decoded);
  assert.equal(requests.length,simultaneous+1,'overlapping voices share a single request');

  const cancelled = new BattleVoice(() => ({}),files);
  let finishDecode;
  t.mock.method(clock,'decodeAudioData',() => new Promise(resolve => {finishDecode=resolve;}));
  const dropped = new AbortController();
  const duringDecode = cache.read(trackForCache, 10, dropped.signal);
  await flush();
  const originalDecode = finishDecode;
  dropped.abort();
  const next = cache.read(trackForCache, 10, signal);
  await flush();
  assert.equal(finishDecode, originalDecode, 'an in-flight decode is reused even after interruption');
  originalDecode({length:1,numberOfChannels:1});
  await assert.rejects(duringDecode,{name:'AbortError'});
  await next;
  cancelled.play('touch',{'touch:head':1}); await flush();
  const pendingCount = nodes.length;
  cancelled.dispose();
  finishDecode({length:1,numberOfChannels:1}); await flush();
  assert.equal(nodes.length,pendingCount,'an interrupted decode cannot start stale audio');
});
