import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { SE_FILES, intentSound, impactSound } = await server.ssrLoadModule('/src/data/soundEffects.ts');
const { ENEMY_DEFINITIONS } = await server.ssrLoadModule('/src/data/enemies.ts');
const { SoundEffects } = await server.ssrLoadModule('/src/platform/soundEffects.ts');
const { USER_SETTINGS, audioGain } = await server.ssrLoadModule('/src/models/userSettings.ts');
await server.close();

test('all configured cues have real MP3 assets and the selected softened takes', () => {
  for (const name of Object.values(SE_FILES)) assert.ok(fs.statSync('assets/se/' + name + '.mp3').size > 0, name);
  assert.deepEqual(['hover','handHover','draw','discard','vanish'].map(key => SE_FILES[key]),
    ['hover-B-soft','lift-A-soft','draw-A-soft','discard-A-soft','vanish-A-soft']);
  assert.deepEqual([SE_FILES.sigil,SE_FILES.overflow,SE_FILES.endTurn,SE_FILES.strike],
    ['sigil-H','epDrops-C','end-A2','strike-B']);
});

test('every existing slime move resolves by ID in all pools, with no extra generic heart on impact', () => {
  for (const id of ['slime','aphrodisiacSlime','slimeColony']) {
    const enemy = ENEMY_DEFINITIONS[id];
    for (const intent of [...enemy.intents, ...enemy.intents_E, ...(enemy.intents_B ?? [])]) {
      assert.ok(intentSound(id, intent.id, true), id + '/' + intent.label.en);
      assert.equal(impactSound('love', { source:'enemyIntent', sourceId:id, intent }), undefined);
    }
  }
  assert.equal(intentSound('slime','cling',true), 'acid');
  assert.equal(intentSound('aphrodisiacSlime','cling',true), 'thick');
  assert.deepEqual(intentSound('slimeColony','cover',true), [{sound:'impact'},{sound:'splat'}]);
  assert.equal(intentSound('slimeColony','cover',false), 'magic');
  assert.deepEqual(impactSound('slash',{source:'card',card:{id:'crescentSlash'}}), {sound:'crescent',delayMs:102});
  assert.deepEqual(impactSound('slice',{source:'enemyIntent'}), {sound:'slice',delayMs:241});
  assert.deepEqual(impactSound('blackLove',{source:'status'}), {sound:'blackLove'});
});

test('SE uses one decode per asset, shares layer timing, softens bursts and observes only SE/master mute', async () => {
  const events = [];
  let decodes = 0;
  const context = {
    state: 'running', currentTime: 1,
    createGain: () => ({ gain: {value:1}, connect() {}, disconnect() {} }),
    createBufferSource: () => ({ connect(node) { this.node = node; return node; },
      start(time) { events.push({time, level:this.node.gain.value}); } }),
    async decodeAudioData() { decodes++; return {}; },
  };
  const urls = Object.fromEntries(Object.values(SE_FILES).map(name => [name,'data:audio/mpeg;base64,AA==']));
  const audio = new SoundEffects(context,urls);
  const saved = USER_SETTINGS.value.audio;
  try {
    await audio.play(intentSound('slimeColony','doubleParasite',true));
    assert.deepEqual(events,[{time:1,level:1},{time:1.095,level:0.46}]);
    const count = decodes;
    context.currentTime = 2;
    await audio.play('squeeze');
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
    USER_SETTINGS.toggleAudioMute('master');
    await audio.play('back');
    assert.equal(events.length,7);
  } finally {
    USER_SETTINGS.update({audio:saved});
    audio.dispose();
  }
});
