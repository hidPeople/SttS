import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import EventEmitter from 'eventemitter3';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { statusLabelTone } = await vite.ssrLoadModule('/src/models/statusLabel.ts');
const { STATUS_DESCRIPTIONS: defs, sensitivityStatusId } = await vite.ssrLoadModule('/src/data/statuses.ts');
const { statusApplicationSound } = await vite.ssrLoadModule('/src/data/soundEffects.ts');
await vite.close();

test('every current status uses its gameplay colour or an explicit presentation exception', () => {
  const expected = {
    pink: ['PleasureReflection', 'Starvation', 'Charm', 'TurnedOn', 'Aphrodisiac', 'Horny', 'InHeat', 'Frustrated', 'DesperateToCum',
      'IntrudedA', 'IntrudedM', 'IntrudedV', 'InsertA', 'InsertM', 'InsertV', 'InfestedA_Slime', 'InfestedV_Slime',
      'InfestedA_AphrodisiacSlime', 'InfestedV_AphrodisiacSlime', 'MultipleOrgasms', 'OrgasmsHell',
      'MultipleOrgasmsTorture', 'Bound', 'Escaping', 'Binding', 'SuccubusFluid', 'SharedSensation', 'SensitivityTransfer'],
    red: ['ExtremeFatigue', 'Hunger', 'Fainted'],
    blue: ['Focused'],
  };
  for (const part of ['M','B','C','V','A']) for (let i = 1; i <= 5; i++) expected.pink.push(sensitivityStatusId(part, i));
  for (const [tone, ids] of Object.entries(expected)) for (const id of ids) assert.equal(statusLabelTone(id), tone, id);
  assert.equal(statusLabelTone('Aftershocks'), undefined);
  for (const id of expected.pink.filter(id => /^(Insert|Intruded)/.test(id))) {
    assert.equal(defs[id].visuals.appliedLabel, 'connection');
    assert.deepEqual(defs[id].epDamageParts, [id.at(-1)]);
  }
});

test('new definitions choose active effects before removal and follow nested status grants safely', () => {
  const trigger = (...effects) => ({ timing: 'turnStart', effects });
  const definitions = {
    mixed: { triggers: [trigger({ kind: 'removeStatus', status: 'mixed' }, { kind: 'epDamage' }), trigger({ kind: 'hpHeal' })] },
    harm: { triggers: [trigger({ kind: 'hpDamage' }, { kind: 'epDamage' })] },
    grant: { triggers: [trigger({ kind: 'status', status: 'harm' })] },
    loop: { triggers: [trigger({ kind: 'status', status: 'loop' })] },
  };
  assert.equal(statusLabelTone('mixed', definitions), 'blue');
  assert.equal(statusLabelTone('grant', definitions), 'pink');
  assert.equal(statusLabelTone('loop', definitions), 'blue');
});

test('status cues distinguish beneficial effects, temporary debuffs, important and action-changing effects', () => {
  for (const [sound, ids] of Object.entries({
    slimeIntrusion: ['IntrudedV','IntrudedA','IntrudedM'],
    slimeInfestation: ['InfestedA_Slime','InfestedV_Slime','InfestedA_AphrodisiacSlime','InfestedV_AphrodisiacSlime'],
    buff: ['Focused', 'Escaping', 'PleasureReflection'],
    strongDebuff: ['Starvation', 'ExtremeFatigue', 'Charm', 'Bound', 'Binding', 'Fainted', 'Horny', 'OrgasmsHell'],
    debuff: ['Aphrodisiac', 'MultipleOrgasms', 'SensitivityTransfer'],
  })) {
    for (const id of ids) assert.equal(statusApplicationSound(id, defs[id], statusLabelTone(id)), sound, id);
  }
});

test('simultaneous notices are sorted by ID and spaced, with distinct portrait reveal directions', () => {
  const source = ts.transpileModule(readFileSync('src/ui/statusLabels.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const sounds = [];
  const modules = {
    '../platform/soundEffects': { playSe: sound => sounds.push(sound) },
    '../data/soundEffects': { statusApplicationSound },
    phaser: { default: { Math: { Clamp: (n, min, max) => Math.max(min, Math.min(max, n)) } } },
    '../data/statuses': { STATUS_DESCRIPTIONS: defs }, '../models/statusLabel': { statusLabelTone },
    '../models/gameText': { localizeGameText: value => value.ja }, './fonts': { BATTLE_EFFECT_FONT: 'icon font' },
    './portraitHover': { ignorePortraitHoverOcclusion() {} },
  };
  const { StatusLabels, statusLabelAnchor } = new Function('require', 'exports', source + ';return exports;')(id => modules[id], {});
  assert.deepEqual(statusLabelAnchor({ x: 30, y: 60, width: 340, height: 720 }), { x: 200, y: 300 });
  const labels = [], timers = [], masks = [], chains = [];
  const scene = {
    events: new EventEmitter(), scale: { width: 1280, height: 720 },
    time: { delayedCall(ms, fn) {
      const [enter, exit] = chains.at(-1).tweens;
      assert.ok(ms >= enter.duration + exit.delay + exit.duration);
      timers.push(fn);
      return {};
    } },
    tweens: { chain(config) { chains.push(config); } },
    add: {
      text(x, y, name, style) {
        assert.equal(style.fontFamily, 'icon font');
        labels.push(name);
        return { width: 700, displayWidth: 700, setDepth() { return this; }, setOrigin() { return this; },
          setPosition() { return this; }, setAlpha() { return this; }, setScale(s) { this.displayWidth = this.width * s; }, setMask() {}, once() {} };
      },
      graphics() { return { setVisible() { return this; }, fillStyle() { return this; },
        fillRect(x, y, w) { masks.push([x, w]); return this; }, createGeometryMask() { return {}; } }; },
    },
  };
  const notices = new StatusLabels(scene, (_, id) => ({ x: 200, y: 300, right: 290, direction: { InsertA: 1, InsertV: -1 }[id] }));
  for (const id of ['InsertV', 'Aftershocks', 'InsertA', 'Charm']) notices.add({}, id, id === 'InsertV' ? 'wetThread' : undefined);
  scene.events.emit('postupdate');
  assert.deepEqual(labels, ['誘惑']);
  assert.deepEqual(sounds, ['strongDebuff']);
  assert.equal(chains[0].tweens[0].y, 272);
  assert.equal(chains[0].targets.displayWidth, 282);
  assert.equal(chains[0].tweens[0].x, 145);
  timers.shift()();
  assert.deepEqual(labels, ['誘惑', '挿入A']);
  timers.shift()();
  assert.deepEqual(labels, ['誘惑', '挿入A', '挿入V']);
  assert.deepEqual(sounds, ['strongDebuff', 'lowSuction']);
  assert.deepEqual(masks, [[168, 118], [4, 228]]);
  for (const [i, startX, edge] of [[1, 168, 286], [2, 232, 4]]) {
    const { x, ease, duration } = chains[i].tweens[0];
    const at = ms => ease(ms / duration);
    assert.equal(at(0), 0);
    assert.equal(at(105), 1 / 3);
    const push = at(250) - at(210);
    assert.ok(push > at(185) - at(145) && push > at(315) - at(275));
    assert.ok(at(355) > at(315) && at(355) <= 0.5);
    assert.ok(at(435) - at(375) > 0.3);
    assert.ok(at(465) > at(555) && at(555) > at(605) && at(605) > 1);
    assert.ok(Math.abs(startX + (x - startX) * at(465) - edge) < 0.001);
    assert.equal(ease(1), 1);
  }
  assert.ok(chains.every(c => c.tweens[1].delay > 0 && c.tweens[1].alpha === 0));
  notices.add({}, 'Hunger');
  scene.events.emit('shutdown');
  scene.events.emit('postupdate');
  timers.shift()();
  assert.equal(labels.length, 3);
});
