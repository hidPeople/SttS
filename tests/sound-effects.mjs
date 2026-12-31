import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { OVERLAY_SOUNDS, STATUS_REMOVAL_SOUNDS, SE_FILES, SE_MIX, TURN_REWIND_SE, ENEMY_SELECTION_SOUNDS, intentSound, impactSound, intentAttackSound, statusApplicationSound } = await server.ssrLoadModule('/src/data/soundEffects.ts');
const { ENEMY_DEFINITIONS } = await server.ssrLoadModule('/src/data/enemies.ts');
const { SoundEffects } = await server.ssrLoadModule('/src/platform/soundEffects.ts');
const { USER_SETTINGS, audioGain } = await server.ssrLoadModule('/src/models/userSettings.ts');
await server.close();

test('all configured cues have real MP3 assets and the selected softened takes', () => {
  for (const name of Object.values(SE_FILES).flat()) assert.ok(fs.statSync('assets/se/' + name + '.mp3').size > 0, name);
  assert.deepEqual(['hover','handHover','draw','discard','vanish'].map(key => SE_FILES[key]),
    ['hover-B-soft','lift-A-soft','draw-A-soft','discard-A-soft','vanish-A-soft']);
  assert.equal(SE_FILES.titleNeon,'titleNeon-B');
  assert.equal(SE_FILES.newGameStroke,'hover-A-soft');
  assert.equal(SE_FILES.slimeIntrusion, 'se_monster_voice03');
  assert.equal(SE_FILES.slimeInfestation, 'se_monster_slime');
  assert.deepEqual(SE_FILES.slimeWet, ['02','03','06','07','10','11'].map(id=>'se_kucha'+id));
  for (const id of ['slime_blue','slime_pink','slime_blue_tare','slime_pink_tare']) assert.equal(OVERLAY_SOUNDS[id],'slimeWet');
  assert.equal(OVERLAY_SOUNDS.milk,undefined);
  assert.deepEqual([SE_FILES.buff,SE_FILES.strongDebuff,SE_FILES.debuff,SE_FILES.miss],
    ['buff-A','shatter-A','shatter-C','debuff-D']);
  assert.deepEqual([SE_FILES.blockGuard, SE_FILES.blockBreak], ['parry-B','fracture-B']);
  assert.deepEqual([SE_FILES.overflow,SE_FILES.endTurn,SE_FILES.strike],
    ['epDrops-C','end-A2','strike-B']);
});

test('selected combat, touch and control sounds use the approved takes', () => {
  assert.deepEqual(['hpHeal','statusClear','blockGain','turnStart'].map(k=>SE_FILES[k]),
    ['windChime-B','sandBubble-B','steelBlend-C','turnStart-A']);
  assert.deepEqual(['touchHead','touchBody','controlOn','controlOff'].map(k=>SE_FILES[k]),
    ['heal-A','cleanse-A','hover-C-soft','hover-D']);
  assert.deepEqual([SE_FILES.queueCard,SE_FILES.unqueueCard], ['queueCard-B','unqueueCard-B']);
  assert.ok(SE_MIX.tip.gain < 0.5);
  for (const [id,file] of Object.entries({
    grunt:'fracture-C', prologueGrunt:'fracture-C', slime:'pounceWet-B', ForcedOrgasmMachine:'se_kezuru1',
  })) {
    assert.ok(ENEMY_DEFINITIONS[id], id);
    assert.equal(SE_FILES[ENEMY_SELECTION_SOUNDS[id]],file);
  }
  assertPair(ENEMY_SELECTION_SOUNDS.slimeColony,'deluge-D','wobbleWet-D',0);
  assertPair(ENEMY_SELECTION_SOUNDS.aphrodisiacSlime,'pounceWet-B','pounceWet-A',249);
});

function assertPair(cue,first,second,delayMs,gain=0.46){
  assert.deepEqual(cue.map(layer=>({...layer,sound:SE_FILES[layer.sound]})),
    [{sound:first},{sound:second,delayMs,gain}]);
}

test('connection removal cues match both layer levels and the second onset',()=>{
  const mix=id=>STATUS_REMOVAL_SOUNDS[id].map(l=>[SE_FILES[l.sound],l.gain??1,l.delayMs??0]);
  assert.deepEqual(mix('InsertV'),[['gurgleWet-B',.59,0],['adhereWet-A',1,260]]);
  assert.deepEqual(mix('InsertA'),[['gurgleWet-A-low',.66,0],['wobbleWet-A',1,113]]);
  assert.deepEqual(mix('InsertM'),[['gurgleWet-C-deep',1,0],['twinWet-B',.87,155]]);
  for(const id of ['IntrudedV','IntrudedA'])assert.deepEqual(mix(id),[['slipWet-C-soft',.62,0],['pounceWet-A',1,468]]);
  assert.deepEqual(mix('IntrudedM'),[['slipWet-C-soft',.62,0],['gurgleWet-B',1,291]]);
});

test('grunt moves share one attack cue across both damage types and both guards',()=>{
  for(const id of ['grunt','prologueGrunt']){
    const enemy=ENEMY_DEFINITIONS[id];
    const cue=key=>{
      const intent=[...enemy.intents,...enemy.intents_E].find(i=>i.id===key);
      assert.ok(intent,id+'/'+key);
      const context={source:'enemyIntent',sourceId:id,intent};
      assert.equal(impactSound('love',context),undefined);
      assert.equal(impactSound('strike',context),undefined);
      assert.equal(intentAttackSound({...context,source:'card'}),undefined);
      assert.equal(intentAttackSound(context),intentSound(id,key,true));
      return intentAttackSound(context);
    };
    assertPair(cue('inOut'),'spitWet-D-soft','adhereWet-D-soft',145,0.5);
    assert.equal(SE_FILES[cue('irrumatio')],'gurgleWet-C-soft');
    assertPair(cue('lustfulThrust'),'twinWet-A','twinWet-A-low',301,0.74);
    assertPair(cue('lustfulIrrumatio'),'twinWet-D-soft','twinWet-D-deep',82,1);
    const {choices}=cue('fingering');
    assert.equal(choices.length,6);
    assertPair(choices[0],'corrodeWet-A','spitWet-A',124,1);
    assertPair(choices[1],'syrupWet-A','adhereWet-A',124,1);
    assertPair(choices[2],'spitWet-B','syrupWet-A',108,1);
    assertPair(choices[3],'wobbleWet-C','spitWet-A',0,1);
    assertPair(choices[4],'spitWet-A','corrodeWet-A',144,1);
    assertPair(choices[5],'adhereWet-A','syrupWet-A',130,1);
    for (const part of ['V','A']) assert.equal(cue('insert'+part),statusApplicationSound('Insert'+part,{},'pink'));
  }
  assert.deepEqual(['V','A','M'].map(p=>SE_FILES[statusApplicationSound('Insert'+p,{},'pink')]),
    ['adhereWet-C','adhereWet-D-low','twinWet-D-low']);
});

test('Layered heartbeat D randomly selects one of three intervals for touch, sigil and BlackLove', async t => {
  let random = 0;
  t.mock.method(Math,'random',()=>random);
  const played = [], decoded = [];
  const context = {
    state:'running', currentTime:1,
    createGain:()=>({ gain:{value:1}, connect(){}, disconnect(){} }),
    createBufferSource:()=>({ connect(node){ return node; }, start(){ played.push(this.buffer); } }),
    async decodeAudioData(data){ const name = Buffer.from(data).toString(); decoded.push(name); return name; },
  };
  const urls = Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio = new SoundEffects(context,urls);
  try {
    for (const key of ['sigil','orgasmSigil','blackLove']) {
      const type = key==='blackLove'?'blackLove':'sigil';
      const names = [160,180,200].map(gap=>type+'-smooth-'+gap);
      assert.deepEqual(SE_FILES[key],names);
      const start = played.length;
      for (const value of [0,0.5,0.999,0.1]) {
        random = value;
        context.currentTime += 1;
        await audio.play(key);
      }
      assert.deepEqual(played.slice(start),[...names,names[0]]);
      for(const name of names)assert.equal(decoded.filter(file=>file===name).length,1);
    }
  } finally { audio.dispose(); }
});

test('every existing slime move resolves by ID in all pools, with no extra generic heart on impact', () => {
  for (const id of ['slime','aphrodisiacSlime','slimeColony']) {
    const enemy = ENEMY_DEFINITIONS[id];
    for (const intent of [...enemy.intents, ...enemy.intents_E, ...(enemy.intents_B ?? [])]) {
      assert.ok(intentSound(id, intent.id, true), id + '/' + intent.label.en);
      assert.equal(impactSound('strike', { source:'enemyIntent', sourceId:id, intent }), undefined);
      assert.equal(impactSound('love', { source:'enemyIntent', sourceId:id, intent }), undefined);
    }
  }
  assert.deepEqual(impactSound('strike', {source:'enemyIntent',sourceId:'grunt',intent:{id:'attack'}}),{sound:'strike'});
  assert.equal(SE_FILES[intentSound('slime','cling',true)], 'adhereWet-D');
  assert.equal(SE_FILES[intentSound('slime','acidOoze',true)], 'corrodeWet-C');
  assert.equal(SE_FILES[intentSound('aphrodisiacSlime','cling',true)], 'syrupWet-D');
  assert.equal(SE_FILES[intentSound('aphrodisiacSlime','aphrodisiacOoze',true)], 'aphrodisiacMucus-C');
  assertPair(intentSound('slimeColony','cover',true),'deluge-A','delugeWet-D',95);
  assertPair(intentSound('slimeColony','cover',false),'deluge-A','aphrodisiacMucus-D',374);
  assert.equal(SE_FILES[intentSound('slimeColony','acidSea',true)], 'surf-A');
  for(const id of ['slime','aphrodisiacSlime']){
    assertPair(intentSound(id,'ramming',true),'pounceWet-C','pounceWet-C',155);
    assert.equal(SE_FILES[intentSound(id,'jiggle',true)],'spitWet-D');
    for(const move of ['intrudedV','intrudedA'])assertPair(intentSound(id,move,true),'slipWet-A','slipWet-C',90);
  }
  assertPair(intentSound('slimeColony','intrudedV',true),'slipWet-A','slipWet-D',95);
  assertPair(intentSound('slimeColony','intrudedA',true),'slipWet-A','slipWet-D',90);
  for(const move of ['intrudedM','doubleIntrusion'])assertPair(intentSound('slimeColony',move,true),'soakWet-A','slipWet-D',90);
  const files=['twin-B','soakWet-C','syrupWet-C'];
  for(const id of ['slime','aphrodisiacSlime','slimeColony']){
    for(const move of ['parasiteA','parasiteV'])assert.deepEqual(intentSound(id,move,true).choices.map(k=>SE_FILES[k]),files);
  }
  const pairs=intentSound('slimeColony','doubleParasite',true).choices;
  files.forEach((name,i)=>assertPair(pairs[i],name,files[(i+1)%3],333));
  assert.deepEqual(impactSound('slash',{source:'card',card:{id:'crescentSlash'}}), {sound:'crescent',delayMs:102});
  assert.deepEqual(impactSound('slice',{source:'enemyIntent'}), {sound:'slice',delayMs:110});
  assert.deepEqual(impactSound('blackLove',{source:'status'}), {sound:'blackLove'});
});

test('enemy choices skip only the last audible take and distribute all remaining slots evenly', async t=>{
  let roll=0;
  t.mock.method(Math,'random',()=>roll);
  const events=[];
  const context={
    state:'running',currentTime:0,
    createGain:()=>({gain:{value:1},connect(){},disconnect(){}}),
    createBufferSource:()=>({connect(node){return node},start(){events.push(this.buffer.name)}}),
    async decodeAudioData(data){return {name:Buffer.from(data).toString(),duration:.3}},
  };
  const urls=Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio=new SoundEffects(context,urls);
  t.after(()=>audio.dispose());
  const cue=intentSound('prologueGrunt','fingering',true);
  const history={choices:cue.choices};
  for(let previous=0;previous<6;previous++){
    for(let slot=0;slot<5;slot++){
      roll=(slot+.5)/5;
      history.lastIndex=previous;
      context.currentTime++;
      await audio.play(cue,1,undefined,history);
      const expected=slot<previous?slot:slot+1;
      assert.equal(history.lastIndex,expected);
      assert.deepEqual(events.splice(0),cue.choices[expected].map(l=>SE_FILES[l.sound]));
    }
  }
  roll=0;
  for(const expected of [0,1,0]){
    context.currentTime++;
    await audio.play(cue,1,undefined,history);
    assert.equal(history.lastIndex,expected);
  }
  context.currentTime++;
  await audio.play(cue,1,AbortSignal.abort(),history);
  assert.equal(history.lastIndex,0);
  const single={choices:['smallPop']};
  context.currentTime++;
  assert.equal(await audio.play(single,1,undefined,{choices:single.choices,lastIndex:0}),300);
});

test('parasite repeats draw whole takes and time the next start against the end of both layers',async t=>{
  const events=[],timers=[],picks=[0,0,.5,.5,.999,.999];
  t.mock.method(Math,'random',()=>picks.shift());
  const context={
    state:'running',currentTime:1,
    createGain:()=>({gain:{value:1},connect(){},disconnect(){}}),
    createBufferSource:()=>({connect(node){return node},start(){events.push(this.buffer.name)}}),
    async decodeAudioData(data){return {name:Buffer.from(data).toString(),duration:.6}},
  };
  const urls=Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio=new SoundEffects(context,urls);
  const schedule=(ms,next)=>{
    const timer={ms,next,remove(){this.removed=true}};
    timers.push(timer);
    return timer;
  };
  const cue=intentSound('slimeColony','doubleParasite',true);
  try{
    const cancel=audio.repeat(cue,schedule);
    await new Promise(resolve=>setImmediate(resolve));
    for(const i of [0,1,2]){
      assert.ok(Math.abs(timers[i].ms-933*(1/3+[0,.5,.999][i]))<.001);
      context.currentTime+=timers[i].ms/1000;
      if(i===2)cancel();
      await timers[i].next();
    }
    assert.deepEqual(events,['twin-B','soakWet-C','soakWet-C','syrupWet-C','syrupWet-C','twin-B']);
    assert.equal(timers[2].removed,true);
    // Stop during decode. Neither a late take nor another timer should escape.
    audio.repeat('slurp',schedule)();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(events.length,6);
    assert.equal(timers.length,3);
  } finally { audio.dispose() }
});

test('SE uses one decode per asset, shares layer timing, softens bursts and observes only SE/master mute', async () => {
  const events = [];
  let decodes = 0;
  const context = {
    state: 'running', currentTime: 1,
    createGain: () => ({ gain: {value:1}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({ connect(node) { this.node = node; return node; },
      start(time) { events.push({time, level:this.node.gain.value}); } }),
    async decodeAudioData() { decodes++; return {duration:.6}; },
  };
  const urls = Object.fromEntries(Object.values(SE_FILES).flat().map(name => [name,'data:audio/mpeg;base64,AA==']));
  const audio = new SoundEffects(context,urls);
  const saved = USER_SETTINGS.value.audio;
  try {
    assert.equal(audio.playing,false);
    const pair=audio.play(intentSound('slimeColony','doubleParasite',true).choices[0]);
    assert.equal(audio.playing,true,'a pending sound also blocks a title touch');
    await pair;
    context.currentTime=1.8;
    assert.equal(audio.playing,true,'the delayed second layer is still audible');
    context.currentTime=1.94;
    assert.equal(audio.playing,false);
    assert.deepEqual(events,[{time:1,level:SE_MIX.twinVortex.gain},{time:1.333,level:SE_MIX.deepSoak.gain*0.46}]);
    const count = decodes;
    context.currentTime = 2;
    await audio.play('twinVortex');
    assert.equal(decodes, count);
    await audio.play('hover');
    context.currentTime += 0.05;
    await audio.play('handHover');
    assert.equal(events.length,4);
    await audio.play('draw');
    context.currentTime += 0.065;
    await audio.play('draw');
    assert.equal(events.at(-1).level,0.83*0.59);
    USER_SETTINGS.toggleAudioMute('se');
    assert.equal(audioGain(USER_SETTINGS.value.audio,'se'),0);
    assert.ok(audioGain(USER_SETTINGS.value.audio,'voice')>0);
    await audio.play('confirm');
    assert.equal(events.length,6);
    USER_SETTINGS.setVolume('se',8);
    await audio.play('confirm');
    assert.equal(events.length,7);
    USER_SETTINGS.update({audio:{...USER_SETTINGS.value.audio,orgasmSe:false}});
    await audio.play('orgasmSigil'); await audio.play('overflowA'); await audio.play('overflow'); await audio.play('overflowD'); await audio.play('blackLove'); await audio.play('swallow'); await audio.play('enemyRelease');
    assert.equal(events.length,7);
    await audio.play('sigil'); // direct touch
    assert.equal(events.length,8);
    assert.equal(events.at(-1).level,SE_MIX.sigil.gain);
    USER_SETTINGS.update({audio:{...USER_SETTINGS.value.audio,orgasmSe:true}});
    context.currentTime += 0.5;
    await audio.play('orgasmSigil');
    assert.equal(events.at(-1).level,SE_MIX.orgasmSigil.gain);
    USER_SETTINGS.toggleAudioMute('master');
    await audio.play('back');
    await audio.play('titleNeon');
    USER_SETTINGS.toggleAudioMute('master');
    context.state = 'suspended';
    await audio.play('titleNeon');
    context.state = 'running';
    assert.equal(events.length,9);
    const warmed = decodes;
    await audio.play('titleNeon');
    assert.equal(decodes,warmed,'ignition must be preloaded before the logo starts');
    assert.equal(events.length,10);
  } finally {
    USER_SETTINGS.update({audio:saved});
    audio.dispose();
  }
});

test('machine cues match the actual intent IDs and each swallow draws from both files', () => {
  const machine = ENEMY_DEFINITIONS.ForcedOrgasmMachine;
  const sounds = machine.intents.map(intent => intentSound(machine.id, intent.id, true)).filter(Boolean);
  assert.deepEqual(sounds, ['machineIdle','machinePiston']);
  assert.deepEqual(sounds.map(k=>SE_FILES[k]), ['se_kezuru1','se_machine_idle']);
  assert.equal(SE_FILES.cellStep, 'se_step01');
  assert.deepEqual(SE_FILES.swallow, ['se_gokuri01','se_gokuri02']);
  assert.equal(SE_MIX.swallow.orgasmOnly, true);
  assert.equal(SE_MIX.swallow.gain,0.234);
  assert.deepEqual(SE_FILES.enemyRelease,['wobbleWet-D-deep','adhereWet-C-deep','spitWet-C-deep','syrupWet-C-deep']);
});

test('two simultaneous footsteps fade together at 3s without truncating ordinary sounds', async () => {
  const starts=[], fades=[];
  const context = {
    state:'running', currentTime:1,
    createGain:()=>({gain:{value:1, setValueAtTime(){}, linearRampToValueAtTime(...args){fades.push(args);}}, connect(){}, disconnect(){}}),
    createBufferSource:()=>({connect(node){return node;}, start(...args){starts.push(args);}}),
    async decodeAudioData(){return {duration:4.5};},
  };
  const urls = Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio = new SoundEffects(context,urls);
  try {
    assert.equal(await audio.play(['footsteps','walk'].map(sound=>({sound,durationMs:3000}))),3000);
    assert.equal(await audio.play('tvNoise'),4500);
    assert.deepEqual(starts,[[1,0,3],[1,0,3],[1]]);
    assert.deepEqual(fades,[[0,4],[0,4]]);
    assert.deepEqual(TURN_REWIND_SE.map(layer=>SE_FILES[layer.sound]), ['se_time_ability01','se_clock01_speedy']);
    starts.length=fades.length=0;
    await audio.play(TURN_REWIND_SE);
    assert.deepEqual(starts,[[1],[1,0,2.25]],'rewind shares a start time and only cuts the clock after tick four');
    assert.deepEqual(fades,[[0,3.25]]);
  } finally { audio.dispose(); }
});

test('stroke cancellation suppresses late starts and stops only the current stroke',async t=>{
  const starts=[],stops=[];
  const context={state:'running',currentTime:1,
    createGain:()=>({gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}),
    createBufferSource:()=>({connect(n){return n;},start(){starts.push(this.buffer.name);},stop(at){stops.push([this.buffer.name,at]);}}),
    async decodeAudioData(data){return {duration:.065,name:Buffer.from(data).toString()};}};
  const urls=Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio=new SoundEffects(context,urls);
  t.after(()=>audio.dispose());
  const cancelled=new AbortController();
  const pending=audio.play('newGameStroke',1,cancelled.signal,undefined,true);
  cancelled.abort();
  await pending;
  assert.deepEqual(starts,[]);
  const stroke=new AbortController();
  await audio.play('newGameStroke',1,stroke.signal,undefined,true);
  context.currentTime=1.02;
  stroke.abort();
  await audio.play('confirm');
  assert.deepEqual(starts,['hover-A-soft','ok-A']);
  assert.deepEqual(stops,[['hover-A-soft',context.currentTime+.005]]);
});

test('intent loop crossfades once, sustains on the audio clock and stops after the action fade',async t=>{
  const sources=[], decoded=[], ramps=[], stops=[];
  const context={
    state:'running',currentTime:1,
    createGain:()=>({gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(...args){ramps.push(args);}},connect(){},disconnect(){}}),
    createBufferSource:()=>({connect(node){this.level=node;return node;},start(){sources.push(this);},stop(at){stops.push(at);}}),
    async decodeAudioData(data){
      const samples=new Float32Array(3657);
      samples.fill(1,950,1090);
      decoded.push(Buffer.from(data).toString());
      return {duration:3.657,length:samples.length,sampleRate:1000,numberOfChannels:1,getChannelData:()=>samples};
    },
  };
  const urls=Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio=new SoundEffects(context,urls);
  t.after(()=>audio.dispose());
  const settings=SE_MIX.machinePiston;
  assert.equal(SE_MIX.machineIdle.intentLoop,undefined);
  const start=()=>audio.loopIntent('machinePiston',settings.intentLoop);
  const cancel=start();
  cancel();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sources.length,0,'no late start on a cancelled first load');
  const stop=start();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sources.length,1);
  const source=sources[0],pcm=source.buffer.getChannelData(0);
  assert.equal(source.loop,true);
  assert.equal(source.loopStart,1.09);
  assert.equal(source.loopEnd,3.04);
  assert.equal(source.level.gain.value,.094);
  assert.equal(pcm[2900],0);
  assert.ok(pcm[2970]>.49 && pcm[2970]<.51);
  assert.equal(pcm[3039],1);
  assert.deepEqual(stops,[]);
  context.currentTime=14;
  stop();stop();
  assert.deepEqual(ramps,[[0,14.16]]);
  assert.deepEqual(stops,[14.16]);
  const second=start();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sources[1].buffer,source.buffer);
  assert.equal(decoded.filter(n=>n==='se_machine_idle').length,1);
  second();
});

test('rewind cuts active, delayed, looping and pending SE and permits only the rewind cue during restore', async t=>{
  const sources=[];
  const context={state:'running',currentTime:1,
    createGain:()=>({gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}),
    createBufferSource:()=>({connect(node){return node;},start(at){this.at=at;sources.push(this);},
      stop(at=0){this.stopped=at;},disconnect(){}}),
    async decodeAudioData(data){return {name:Buffer.from(data).toString(),duration:5,length:5000,sampleRate:1000,numberOfChannels:0};}};
  const urls=Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio=new SoundEffects(context,urls);
  t.after(()=>audio.dispose());
  await audio.play([{sound:'confirm'},{sound:'menu',delayMs:500}]);
  audio.loopIntent('machinePiston',SE_MIX.machinePiston.intentLoop);
  let repeat;
  audio.repeat('use',(_ms,next)=>{repeat=next;return {remove(){}}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sources.length,4);
  assert.equal(sources[1].at,1.5);
  assert.ok(sources.some(s=>s.loop));
  const pending=audio.play('draw');
  const release=audio.beginExclusive(TURN_REWIND_SE);
  assert.ok(sources.every(s=>s.stopped===0));
  assert.equal(await pending,undefined);
  await audio.play('turnStart');
  audio.loopIntent('machinePiston',SE_MIX.machinePiston.intentLoop);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(sources.slice(4).map(s=>s.buffer.name),['se_time_ability01','se_clock01_speedy']);
  release();
  context.currentTime=3;
  await repeat();
  await audio.play('confirm');
  assert.deepEqual(sources.slice(6).map(s=>s.buffer.name),[SE_FILES.confirm]);
});

test('synced cues play the requested file, compensate for frame lateness and keep the clock cap at double speed', async()=>{
  const starts=[];
  const ctx={
    state:'running',currentTime:10,
    createGain:()=>({gain:{value:1,setValueAtTime(){},linearRampToValueAtTime(){}},connect(){},disconnect(){}}),
    createBufferSource:()=>({playbackRate:{},connect:n=>n,stop(){},start(...args){
      starts.push([this.buffer.name,this.playbackRate.value,...args]);
    }}),
    async decodeAudioData(bytes){return {name:Buffer.from(bytes).toString(),duration:5};}
  };
  const urls=Object.fromEntries(Object.values(SE_FILES).flat().map(name=>[name,'data:text/plain,'+name]));
  const audio=new SoundEffects(ctx,urls);
  try{
    const signal=new AbortController();
    audio.prepare('sigil');
    await audio.play('sigil',1,signal.signal,undefined,true,{file:SE_FILES.sigil[1],rate:1,offset:12});
    await audio.play(TURN_REWIND_SE,1,signal.signal,undefined,true,{rate:2,offset:0});
    signal.abort();
    await audio.play('sigil',1,signal.signal,undefined,true,{rate:1,offset:0});
    assert.deepEqual(starts,[
      ['sigil-smooth-180',1,10,.012],
      ['se_time_ability01',2,10],
      ['se_clock01_speedy',2,10,0,2.25]
    ]);
  } finally {audio.dispose();}
});
