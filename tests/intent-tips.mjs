import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const load = path => server.ssrLoadModule('/src/' + path + '.ts');
const { ENEMY_DEFINITIONS: enemies, ENEMY_ORGASM_AFTERSHOCKS_INTENT: rest } = await load('data/enemies');
const { Enemy } = await load('models/Combatants');
const { intentTipDescription } = await load('models/intentTips');
const { defineEnemyIntent, effect } = await load('data/effectBuilders');
const { childTipContext, relatedTip, tipSpans } = await load('models/tipTerms');
const { SETTINGS_STATE } = await load('models/localization');
const { receivedEpDamage } = await load('models/statusRestrictions');
const { evaluateConditions } = await load('models/conditions');
const { CARD_EFFECT_TEXT } = await load('data/cardText');
const { statusTriggersForTiming, STATUS_DESCRIPTIONS, sensitivityMultiplier, sensitivityStatusId } = await load('data/statuses');
const { EFFECT_TIMINGS } = await load('models/types');
const { relicEpDamageTakenMultiplier } = await load('models/relicRules');
const { StatusRuntime } = await load('models/statusRuntime');
await server.close();

const scene = ts.createSourceFile('BattleScene.ts', fs.readFileSync('src/scenes/BattleScene.ts', 'utf8'), ts.ScriptTarget.Latest, true);
const battle = scene.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
const methods = ['intentEffectPreview', 'effectChance', 'chanceBonusFromStatus', 'chanceBonusTarget', 'effectAmount',
  'resolvePlayerEpDamageParts', 'normalizedEpDamageParts', 'modifiedPlayerHpDamage', 'enemyIntentChancePassed',
  'enemyIntentEffectsInExecutionOrder', 'isIntrudedStatus', 'effectsByPriority', 'showIntentTip',
  'playerHpDamageMultiplier', 'modifiedEnemyEpDamage', 'modifiedPlayerEpDamage', 'finalEpDamage', 'playerEpDamageMultiplier',
  'epDamageMultiplierForArousal', 'currentPlayerArousalStatus', 'isArousalStatus', 'highestStatusInGroup',
  'playerNonArousalEpDamageMultiplier', 'playerSensitivityEpDamageMultiplier', 'currentPlayerSensitivityLevel'];
const body = methods.map(name => battle.members.find(m => m.name?.getText(scene) === name).getText(scene)).join('\n');
const code = ts.transpileModule('class Harness {' + body + '}', { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
const deps = { Enemy, receivedEpDamage, evaluateConditions, intentTipDescription, SETTINGS_STATE,
  statusTriggersForTiming, STATUS_DESCRIPTIONS, sensitivityMultiplier, sensitivityStatusId, EFFECT_TIMINGS, relicEpDamageTakenMultiplier,
  EP_DAMAGE_PARTS: ['A','B','C','M','V'], Phaser: { Math: { Clamp: (v, min, max) => Math.min(max, Math.max(min, v)) } } };
const Harness = new Function(...Object.keys(deps), code + '; return Harness;')(...Object.values(deps));

function setup(def = enemies.grunt) {
  const s = new Harness();
  const enemy = new Enemy(def, () => assert.fail('preview must not reroll'));
  const player = { statuses: new Map(), maxHp: 100, maxEp: 10, lastEpDamageParts: ['V'],
    relicIds: [], orgasmCount: 0, hasStatus(id) { return this.statuses.has(id); } };
  Object.assign(s, {
    player, enemies: [enemy], playerEffectiveMaxEp: () => 20, isModalOpen: () => false,
    clearStatusTooltipSource() {}, showStatusTooltipText({ text, links }) {
      s.text = text;
      const body = text.slice(text.indexOf('\n') + 1);
      const spans = tipSpans(body, new Set(), SETTINGS_STATE.language, [], links);
      assert.equal(spans.map(span => span.text).join(''), body);
      s.damage = spans.filter(span => span.term?.startsWith('inline:')).map(span =>
        [span.text, links[Number(span.term.slice(7))].description]);
    },
    battleEventContext: input => ({ ...input, player, enemies: [enemy] }),
    statusRuntime: new StatusRuntime(),
  });
  return { s, enemy, player, describe(intent, lang = 'ja') {
    SETTINGS_STATE.language = lang;
    s.showIntentTip({ enemy, displayedIntent: intent, intentText: { x: 20, y: 30, visible: true, displayHeight: 40 } });
    return s.text;
  } };
}

test('every normal, special and forced action has localized details without rerolling', () => {
  for (const def of Object.values(enemies)) {
    const { describe, s } = setup(def);
    for (const pool of [def.intents, def.intents_E, def.intents_B ?? [], ...Object.values(def.additionalIntentPools ?? {})]) {
      for (const intent of pool) for (const lang of ['ja', 'en']) {
        const text = describe(intent, lang);
        assert.ok(text.startsWith(intent.label[lang]), text);
        assert.doesNotMatch(text, /undefined|NaN|\{|\}/);
        assert.doesNotMatch(text, /基礎|ブロック前|before Block|base \d+[,)]/);
        assert.equal(s.damage.length, intent.effects.filter(e => ['hpDamage','epDamage','hpHeal','epHeal'].includes(e.kind)).length);
      }
    }
  }
  const { describe } = setup();
  const forced = { ...rest, intentKey: 'forced:orgasmAftershocks' };
  assert.match(describe(forced), /休む。.*誘惑.*もう一度絶頂.*誘惑が1ターン/s);
  assert.match(describe(forced, 'en'), /skips.*Charm.*Another orgasm.*1 turn/s);
});

test('action roll is separate from effect rolls and uses the same cap as execution', () => {
  const { player, enemy, describe, s } = setup(enemies.slimeColony);
  const action = enemy.definition.intents.find(i => i.chance !== undefined);
  player.statuses.set('Aftershocks', 2);
  assert.match(describe(action), /行動成功率 60%.*基本20%.*絶頂余韻.*\+20%/);
  s.battleRandom = () => .61;
  assert.equal(s.enemyIntentChancePassed(action, { player }), false);
  player.statuses.set('Aftershocks', 8);
  assert.match(describe(action, 'en'), /Action success rate 100%/);
  const toxin = enemies.aphrodisiacSlime.intents.find(i => i.effects.some(e => e.chance === .15));
  assert.match(describe(toxin), /媚薬状態（3ターン）.*15%/);
  assert.doesNotMatch(describe(toxin), /行動成功率/);
});

test('recovery tips cover complete units without linking energy or the floor as healing', () => {
  const { describe, s } = setup();
  const action = defineEnemyIntent({ label: 'Test', effects: [
    effect('hpHeal', 'player', 3), effect('epHeal', 'player', 2),
    effect('energyGain', 'player', 4), effect('epReserveGain', 'player', 1),
  ] });
  describe(action);
  assert.deepEqual(s.damage.map(([phrase]) => phrase), ['3回復', '快感値 -2']);
  describe(action, 'en');
  assert.deepEqual(s.damage.map(([phrase]) => phrase), ['3 HP', 'Pleasure -2']);
});

test('future effects, percentage bases, turn counts, repeat counts, dynamic parts and overrides', () => {
  const { describe, player, enemy, s } = setup();
  enemy.hp = 17;
  enemy.statuses.set('InsertA', 1);
  enemy.statuses.set('Aphrodisiac', 1);
  player.statuses.set('Horny', 1);
  player.statuses.set('Fainted', 1);
  const action = defineEnemyIntent({ label: 'Test', effects: [
    effect('hpDamage', 'self', .5, { percentOf: 'selfCurrentHp' }),
    effect('hpDamage', 'player', .1, { percentOf: 'playerMaxHp', times: 2 }),
    effect('epDamage', 'player', 4, { epDamagePartMode: 'actorIntruded' }),
    effect('epDamage', 'self', 5),
    effect('epReserveGain', 'player', .2, { percentOf: 'playerMaxEp' }),
    effect('status', 'player', 1, { status: 'Hunger' }),
    effect('status', 'player', 1, { status: 'Fainted', chance: .3, chanceBonusStatus: 'InsertA',
      chanceBonusTarget: 'self', chanceBonusPerStack: .1 }),
  ] });
  const text = describe(action);
  assert.match(text, /この敵に 9 ダメージ(?:\n|$)/);
  assert.match(text, /15 ダメージ × 2\n/);
  assert.match(text, /快感値 \+6\n/);
  assert.match(text, /この敵に 快感値 \+7(?:\n|$)/);
  assert.doesNotMatch(text, /（×|\(A\)/);
  assert.deepEqual(s.damage.map(x => x[1]), [
    'プレイヤーの最大HPの10%\n×1.5（失神）',
    '刺激部位：アナル\n感度倍率：×1.5\n×1.5（ムラムラ）',
    '対象の現在HPの50%\n補正なし',
    '感度倍率：×1.5\n×1.5（媚薬状態）',
  ]);
  assert.match(text, /快感値下限\+4（プレイヤーの最大EPの20%）/);
  assert.match(text, /空腹を付与/);
  assert.match(text, /失神（1ターン）.*40%/);
  player.statuses.set('Starvation', 1);
  assert.match(describe(action), /快感値 \+1\n/);
  assert.deepEqual(s.damage[1], ['快感値 +1', '刺激部位：アナル\n1固定（飢餓）\n感度倍率：無し']);
  assert.match(describe(action, 'en'), /Fainted for 1 turn.*40%/);
  assert.equal(enemy.hp, 17);
  assert.equal(player.statuses.size, 3);
});

test('random damage uses a range, and action status links retain enemy-specific extra triggers', () => {
  const def = enemies.aphrodisiacSlime;
  const { describe } = setup(def);
  const random = defineEnemyIntent({ label: 'Test', effects: [effect('hpDamage', 'player', 0, { randomAmount: { min: 2, max: 6 } })] });
  assert.match(describe(random), /2～6 ダメージ$/);
  const intent = def.intents_E.find(i => i.effects.some(e => e.status === 'IntrudedV'));
  const spans = tipSpans(describe(intent).split('\n').slice(1).join('\n'), new Set());
  assert.ok(spans.some(span => span.term === 'IntrudedV'));
  const ctx = childTipContext('IntrudedV', { intent, intentTriggers: def.statusTriggers });
  assert.equal(ctx.owner, 'enemy');
  assert.match(relatedTip('IntrudedV', ctx), /媚薬状態/);
  assert.equal(childTipContext('Aphrodisiac', ctx).owner, 'player');
});

test('numeric links use actual rounded damage and show contributing factors for increases and decreases', () => {
  const { s, describe, player } = setup();
  const hit = n => effect('epDamage', 'player', n, { epDamageParts: ['C'] });
  const action = defineEnemyIntent({ label: 'Test', effects: [effect('hpDamage','player',1), hit(1), hit(4)] });
  player.statuses.set('Horny', 1);
  assert.match(describe(action), /プレイヤーに 1 ダメージ\n・プレイヤーに 快感値 \+1/);
  assert.deepEqual(s.damage, [['1 ダメージ','補正なし'], ['快感値 +1','刺激部位：クリトリス\n感度倍率：無し'], ['快感値 +6','刺激部位：クリトリス\n感度倍率：×1.5\n×1.5（ムラムラ）']]);
  player.relicIds.push('contractSigil');
  player.orgasmCount = 1;
  player.statuses.set('Focused', 1);
  describe(action);
  assert.deepEqual(s.damage[2], ['快感値 +3','刺激部位：クリトリス\n感度倍率：×0.751\n×1.5（ムラムラ）\n×1.001（契約の淫紋）\n×0.5（集中）']);
  describe(action, 'en');
  assert.deepEqual(s.damage[2], ['Pleasure +3','Stimulated areas: clit\nSensitivity multiplier: ×0.751\n×1.5 (Horny)\n×1.001 (Contract Sigil)\n×0.5 (Focused)']);
});

test('mixed sensitivity is averaged, growth is tracked and sensitivity transfer replaces enemy modifiers', () => {
  const { s, describe, player, enemy } = setup();
  const action = defineEnemyIntent({ label: 'Test', effects: [
    effect('epDamage','player',8,{epDamageParts:['B','C']}), effect('epDamage','self',10),
  ] });
  enemy.statuses.set('SuccubusFluid', 1);
  player.statuses.set(sensitivityStatusId('C',2), 1);
  s.statusRuntime.advance(player,[enemy],0);
  describe(action);
  assert.match(s.damage[0][1], /^刺激部位：胸、クリトリス\n感度倍率：×1.25\n×1.25（.*部位平均）/);
  assert.deepEqual(s.damage[1], ['快感値 +11','感度倍率：×1.1\n×1.1（淫魔の体液）']);
  enemy.statuses.set('SensitivityTransfer',1);
  describe(action);
  assert.equal(s.damage[1][0], '快感値 +15');
  assert.match(s.damage[1][1], /^感度倍率：×1.5\n感度転写\n×1.5/);
  assert.doesNotMatch(s.damage[1][1], /淫魔の体液/);
});

test('all configured effect kinds have a localized action description', () => {
  const { describe } = setup();
  for (const kind of Object.keys(CARD_EFFECT_TEXT)) {
    const e = effect(kind, 'player', 1, { status: 'Hunger', choices: [effect('block','player',1)], sequence: [effect('block','player',1)] });
    for (const lang of ['en', 'ja']) {
      const text = describe(defineEnemyIntent({ label: 'Test', effects: [e] }), lang);
      assert.doesNotMatch(text, /undefined|NaN|\{|\}/, kind);
      assert.ok(text.split('\n')[1].length > 3, kind);
    }
  }
});

test('group gains, direct assignment and body-part names in damage details', () => {
  const { describe, player, s } = setup();
  player.statuses.set('Frustrated', 1);
  const intent = defineEnemyIntent({ label: 'Test', effects: [
    effect('status', 'player', 2, { statusGroup: 'arousal' }),
    effect('epDamage', 'player', 2, { epDamageParts: ['V', 'C', 'A'] }),
  ] });
  for (const lang of ['ja', 'en']) {
    const text = describe(intent, lang);
    assert.match(text, lang === 'ja' ? /欲情Lvが2段階上がる/ : /Arousal Level by 2/);
    assert.doesNotMatch(text, /ムラムラ|Horny/);
    assert.doesNotMatch(text, /V\/C\/A/);
    assert.match(s.damage[0][1], lang === 'ja' ? /^刺激部位：まんこ、クリトリス、アナル\n/ : /^Stimulated areas: pussy, clit, anus\n/);
    assert.ok(!tipSpans(s.damage[0][1].split('\n')[0], new Set(), lang).some(span => span.term));
    const spans = tipSpans('(V/C/A)', new Set(), lang);
    assert.deepEqual(spans.filter(s => s.term?.startsWith('part:')).map(s => s.term), ['part:V', 'part:C', 'part:A']);
    assert.ok(relatedTip('part:V', {}).length > 1);
  }
  assert.equal(tipSpans('A card', new Set(), 'en').some(s => s.term === 'part:A'), false);
  assert.equal(tipSpans('挿入V', new Set(), 'ja')[0].term, 'InsertV');
  const fixed = defineEnemyIntent({ label: 'Test', effects: [effect('status', 'player', 1, { status: 'Horny' })] });
  assert.match(describe(fixed), /ムラムラを付与/);
});

test('a relic multiplier that rounds away produces no breakdown, even for fractional base damage', () => {
  const { describe, player, s } = setup();
  player.relicIds.push('contractSigil');
  player.orgasmCount = 1;
  const action = defineEnemyIntent({ label: 'Test', effects: [4, 4.25].map(n =>
    effect('epDamage', 'player', n, { epDamageParts: ['M'] })) });
  describe(action);
  assert.deepEqual(s.damage, Array(2).fill(['快感値 +4', '刺激部位：口\n感度倍率：無し']));
  describe(action, 'en');
  assert.deepEqual(s.damage, Array(2).fill(['Pleasure +4', 'Stimulated areas: mouth\nSensitivity multiplier: None']));
});

test('enemy identifiers remain plain in gauges and multi-target Tips without hiding genuine part codes',()=>{
  for(const [lang,name] of [['ja','下級兵'],['en','Grunt ']])for(const code of 'ABC'){
    const label=name+code;
    for(const bar of ['HP','EP']){
      const body=label+' '+bar+': 10/20\n(V)';
      const spans=tipSpans(body,new Set(),lang,[],[],[label]);
      assert.equal(spans.map(s=>s.text).join(''),body);
      assert.deepEqual(spans.filter(s=>s.term?.startsWith('part:')).map(s=>s.term),['part:V']);
    }
    const body=label+' +10 (B)';
    const spans=tipSpans(body,new Set(),lang,[],[{start:label.length+1,end:label.length+4,description:'test'}],[label]);
    assert.deepEqual(spans.filter(s=>s.term).map(s=>s.term),['inline:0','part:B']);
  }
});
