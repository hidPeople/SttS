import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';
const server = await createServer({ resolve: { preserveSymlinks: true }, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { CARD_DEFINITIONS: cards } = await server.ssrLoadModule('/src/data/cards.ts');
const { defineCard, effect, condition } = await server.ssrLoadModule('/src/data/effectBuilders.ts');
const { cardDescriptionLines: lines, cardDescriptionSegments, cardTextIssues, cardTermDescription } = await server.ssrLoadModule('/src/models/cardDescription.ts');
const { CARD_EFFECT_TEXT, CARD_SYSTEM_TERM_COLOR } = await server.ssrLoadModule('/src/data/cardText.ts');
const { STATUS_DESCRIPTIONS } = await server.ssrLoadModule('/src/data/statuses.ts');
await server.close();
const l = (en, ja = en) => ({ en, ja });
const text = (rows) => rows.flat().map(s => s.text).join('');
const make = (options) => defineCard({ name: l('Test'), rarity: 'common', categories: ['utility'], cost: 0, ...options });

test('Fever Drive links its actual Aroused condition and lists the qualifying alternatives', () => {
  assert.equal(cards.feverPiston.conditions[0].playerState, 'Aroused');
  for(const lang of ['ja','en']) {
    const parts = lines(cards.feverPiston,lang).flat();
    assert.equal(parts.find(s => s.term === 'Aroused')?.text, lang === 'ja' ? '興奮状態' : 'Aroused');
    const tip = cardTermDescription('Aroused',false,lang);
    assert.match(tip,/80%/);
    assert.doesNotMatch(tip,/Aftershocks|絶頂余韻|\{stateConditions\}/);
    for (const id of ['Horny','InHeat','Frustrated','DesperateToCum','TurnedOn','Aphrodisiac'])
      assert.ok(tip.includes(STATUS_DESCRIPTIONS[id].name[lang]), id);
  }
});

test('Count the Primes links the hold rules and Motionless keyword in both languages', () => {
  for (const lang of ['ja','en']) {
    const parts = lines(cards.countPrimes, lang).flat();
    assert.equal(parts.find(s => s.term === 'epHold')?.text, lang === 'ja' ? 'イキ我慢' : 'Hold Back');
    assert.ok(parts.some(s => s.term === 'noMotion'));
    assert.match(cardTermDescription('epHold', false, lang), lang === 'ja' ? /蓄積値を半減/ : /halve the stored amount/);
  }
});

test('all existing cards have valid references; galleries/rewards share base text with the common generator', () => {
  for(const card of Object.values(cards)) for(const lang of ['ja', 'en']) {
    assert.deepEqual(cardTextIssues(card), []);
    assert.equal(cardDescriptionSegments(card, lang).map(s => s.text).join(''), lines(card, lang).map(row => text([row])).join('\n'));
    assert.ok(!text(lines(card, lang)).includes('{'));
  }
});
test('custom damage sentence preserves prose, changes only the referenced value and retains other effects and keywords', () => {
  const card = { ...cards.crescentSlash, effects: [...cards.crescentSlash.effects, effect('drawCards', 'player', 2)] };
  const rows = lines(card, 'ja', { preview: e => ({ amounts: [e.amount === 15 ? 21 : e.amount], baseAmounts: [e.amount] }) });
  assert.deepEqual(rows.slice(0, 2).map(row => text([row])), ['尻尾で斬りつける。', '対象に21ダメージ。']);
  assert.match(text(rows), /カードを2枚引く/);
  assert.equal(rows.flat().filter(s => s.bold).map(s => s.text).join(''), '21');
  assert.equal(rows.flat().filter(s => s.text === '21').length, 1);
  assert.ok(rows.flat().some(s => s.term === 'noMotion'));
});
test('faint includes every direct effect, current EP ratio, restriction and temporary keyword', () => {
  const result = text(lines(cards.faint, 'ja'));
  for(const value of ['使用条件：このターン、カード未使用', '失神を2ターン付与', '絶頂余韻を全て解除', '現在の快感値の25%', '一時カード', '不動']) assert.ok(result.includes(value), result);
});

test('connection conditions expose status Tips and repeated effects keep separate dynamic damage lines', () => {
  for (const language of ['ja', 'en']) {
    const result = lines(cards.hazyPiston, language, { preview: e => ({ amounts: [e.kind === 'epDamage' ? 9 : e.amount], baseAmounts: [e.amount] }) });
    assert.deepEqual(result[0].filter(s => s.term).map(s => s.term), ['insertion']);
    assert.equal(result.flat().filter(s => s.text === '9' && s.bold).length, 2);
    assert.ok(result.flat().some(s => s.term === 'Aftershocks'));
    if (language === 'ja') {
      assert.equal(text([result[0]]), '使用条件：挿入中');
      assert.match(text(result), /HPを2、絶頂余韻を2消費する。\n対象に快感値\+9。\n自身に快感値\+9。\n上記を最大5回繰り返す。/);
    }
  }
  const result = lines(cards.dozeOff, 'ja');
  assert.match(text(result), /戦闘中に生成されたカードを全て消滅させる。\n自身に失神を1ターン付与する。/);
  assert.ok(result.flat().some(s => s.term === 'Fainted'));
  const changed = { ...cards.faint, effects: cards.faint.effects.map(e => e.kind === 'status' ? { ...e, stacks: 3 } : e) };
  assert.match(text(lines(changed, 'ja')), /失神を3ターン付与/);
});
test('connection requirements link only complete groups and leave the M-only effects specific', () => {
  for (const lang of ['ja', 'en']) {
    const terms = row => row.filter(s => s.term).map(s => s.term);
    const thrash = lines(cards.thrash, lang);
    assert.doesNotMatch(text(thrash), /拘束中なら|If bound/i);
    assert.match(text(thrash), /20%/);
    assert.deepEqual(terms(thrash[0]), ['insertion', 'intrusion', 'Bound']);
    assert.deepEqual(terms(lines(cards.bite, lang)[0]), ['insertion', 'intrusion']);
    assert.deepEqual(terms(lines({ ...cards.hazyPiston, connection: { parts: ['V'] } }, lang)[0]), ['InsertV']);
    assert.ok(terms(lines(cards.cowgirlRiding, lang).flat()).includes('insertion'));
    if (lang === 'ja') assert.match(thrash.map(row => text([row])).join('\n'), /^使用条件：挿入中、侵入中、拘束\n対象の敵全員に6ダメージ。\n全ての挿入・侵入状態を解除する。/);
  }
});
test('arousal gain stays the same in hand and deck while self-damage reflects the battle', () => {
  assert.match(text(lines(cards.rubOneOut, 'ja')), /最大EP.*20%/);
  for(const card of [cards.rubOneOut, cards.rubOne, cards.feverPiston]) {
    assert.match(text(lines(card, 'ja')), /自身の欲情Lvを1段階上げる。/);
    assert.ok(lines(card, 'en').flat().some(s => s.term === 'arousalLevel'));
  }
  assert.match(text(lines(cards.feverPiston, 'ja')), /このカードで自身が絶頂しなかった場合、自身の欲情Lvを1段階上げる。/);
  for (const card of [cards.rubOneOut, cards.rubOne, cards.feverPiston]) {
    for (const language of ['ja', 'en']) {
      const gain = rows => rows.find(row => row.some(s => s.term === 'arousalLevel'));
      const deck = gain(lines(card, language));
      const hand = lines(card, language, { preview: e => e.kind === 'status'
        ? { amounts: [1], baseAmounts: [1] } : { amounts: [30], baseAmounts: [20] } });
      assert.deepEqual(gain(hand), deck);
      assert.ok(hand.flat().some(s => s.text === '30' && s.bold));
    }
  }
});
test('repeated effects use stable names, reject ambiguous paths, and can be placed in a custom order', () => {
  const card = make({ description: l('{effect.second.amount} then {effect.first.amount}'), effects: [effect('hpDamage', 'selectedEnemy', 3, { textId: 'first' }), effect('hpDamage', 'selectedEnemy', 7, { textId: 'second' })] });
  assert.equal(text(lines(card, 'en')), '7 then 3');
  assert.deepEqual(card.effects.map(e => e.amount), [3, 7]);
  assert.equal(cardTextIssues({ ...card, description: l('{selectedEnemy.hpDamage.amount}') }).length, 2);
  assert.ok(cardTextIssues({ ...card, description: l('{effect.missing.amount}') }).length);
  assert.ok(cardTextIssues({ ...card, effects: card.effects.map(e => ({ ...e, textId: 'same' })) }).length);
});
test('description section order follows input property order or textOrder without changing effects', () => {
  const effects = [effect('hpDamage', 'selectedEnemy', 3), effect('epDamage', 'selectedEnemy', 4)];
  const a = make({ temporary: true, effects, description: l('Extra') });
  const b = make({ description: l('Extra'), effects, temporary: true });
  assert.match(text(lines(a, 'en')), /ExtraTemporary$/); assert.match(text(lines(b, 'en')), /^Extra/);
  assert.match(text(lines({ ...b, textOrder: ['temporary', 'effects', 'description'] }, 'en')), /ExtraTemporary$/);
  assert.equal(a.effects, effects); assert.equal(b.effects, effects);
});
test('all effect kinds have nonempty descriptions; random damage keeps range, chance and repetitions', () => {
  for(const kind of Object.keys(CARD_EFFECT_TEXT)) {
    const card = make({ effects: [effect(kind, kind === 'hpDrain' ? 'selectedEnemy' : 'player', 2, { status: 'Aftershocks', cardId: 'strike' })] });
    assert.ok(text(lines(card, 'ja')).length); assert.ok(!text(lines(card, 'ja')).includes('{'));
  }
  const card = make({ effects: [effect('hpDamage', 'selectedEnemy', 1, { randomAmount: { min: 2, max: 6 }, times: 3, chance: .25 })] });
  const base = text(lines(card, 'ja')); assert.match(base, /25%の確率/); assert.match(base, /ランダムに2～6/); assert.match(base, /×3/);
  const live = lines(card, 'ja', { preview: () => ({ amounts: [4, 12], baseAmounts: [2, 6], chance: .5, times: 3 }) });
  assert.match(text(live), /50%の確率/); assert.match(text(live), /ランダムに4～12/);
});
test('system terms are blue, status terms keep status styling, and block Tips support carryover', () => {
  const card = make({ categories: ['utility', 'noMotion'], vanish: true, temporary: true, effects: [effect('block', 'player', 5), effect('status', 'player', 1, { status: 'Focused' })] });
  const result = lines(card, 'ja').flat();
  for(const term of ['block', 'noMotion', 'vanish', 'temporary']) assert.equal(result.find(s => s.term === term).color, CARD_SYSTEM_TERM_COLOR);
  assert.equal(result.find(s => s.term === 'Focused').color, undefined);
  assert.equal(text([lines(card, 'ja').at(-1)]), '不動、消滅、一時カード');
  assert.equal(text([lines(card, 'en').at(-1)]), 'Motionless, Vanish, Temporary');
  assert.ok(lines(card, 'ja').at(-1).every(segment => segment.noWrap));
  assert.match(cardTermDescription('block', true, 'ja'), /持ち越せる/);
  assert.match(cardTermDescription('block', false, 'ja'), /ターン開始時に失われる/);
});
test('battle displays the deck arousal wording at every level, even when blocked or at maximum', () => {
  const source = ts.createSourceFile('battle.ts', fs.readFileSync('src/scenes/BattleScene.ts', 'utf8'), ts.ScriptTarget.Latest, true);
  const cls = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
  const keep = ['cardEffectDisplay'];
  const code = ts.transpileModule('class Battle {' + cls.members.filter(n => keep.includes(n.name?.getText(source))).map(n => n.getText(source)).join('\n') + '}', { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  class Player { } class Enemy { }
  const Battle = new Function('connectedTargets', 'Player', 'Enemy', 'STATUS_DESCRIPTIONS', 'SETTINGS_STATE', 'cardDescriptionLines', 'statusTargetAllowed', 'evaluateConditions', 'receivedEpDamage', code + ';return Battle;')(() => [], Player, Enemy, STATUS_DESCRIPTIONS, { language: 'ja' }, lines, () => true, () => true, (_p, amount) => ({ amount }));
  const b = new Battle(); b.player = new Player(); b.player.statuses = new Map([['Horny', 1]]);
  Object.assign(b, { cardPrimaryTargetEnemy: () => undefined, battleEventContext: c => c, effectTargets: () => [b.player], effectChance: () => 1, cardPreviewEffectTimes: () => 1, effectAmount: e => e.kind === 'status' ? 1 : 20, modifiedPlayerEpDamageForCard: () => 30, resolvePlayerEpDamageParts: () => [], isEnemyTargetEffect: e => e.target === 'selectedEnemy' });
  for (const id of ['KeepingItTogether', 'Horny', 'InHeat', 'Frustrated', 'DesperateToCum', 'Fainted']) {
    b.player.statuses = new Map([[id, 1]]);
    for (const card of [cards.rubOneOut, cards.rubOne, cards.feverPiston]) {
      const line = rows => rows.find(row => row.some(s => s.term === 'arousalLevel'));
      const hand = line(b.cardEffectDisplay(card).lines);
      assert.ok(hand);
      assert.deepEqual(hand, line(lines(card, 'ja')));
    }
    assert.deepEqual([...b.player.statuses], [[id, 1]]);
  }
});

test('whole units share one hover explanation, while only modified numbers become bold', () => {
  const effects = ['hpDamage','epDamage','epHeal','hpHeal'].map(kind => effect(kind, 'player', 3));
  const card = make({ effects });
  for (const lang of ['ja','en']) {
    const rows = lines(card, lang, { preview: () => ({ amounts: [5], baseAmounts: [3] }) });
    const values = rows.map(row => row.filter(s => s.term));
    assert.deepEqual(values.map(row => text([row])), lang === 'ja'
      ? ['5ダメージ','快感値+5','快感値-5','5回復'] : ['5 damage','Pleasure +5','Pleasure -5','5 HP']);
    for (const row of values) {
      assert.ok(row.every(s => s.color && s.term === row[0].term && s.color === row[0].color));
      assert.ok(cardTermDescription(row[0].term, false, lang));
      assert.equal(text([row.filter(s => s.bold)]), '5');
    }
    assert.equal(new Set(values.map(row => row[0].color)).size, 3);
    const base = lines(card, lang).map(row => row.filter(s => s.color));
    assert.deepEqual(base.map(row => text([row])), values.map(row => text([row]).replace('5', '3')));
    base.forEach((row, i) => assert.ok(row.every(s => !s.term && s.color === values[i][0].color)));
  }
  const preview = e => ({ amounts: [e.percentOf ? 5 : e.amount], baseAmounts: [e.amount] });
  assert.equal(text(lines(cards.rubOneOut, 'ja')), '自身の欲情Lvを1段階上げる。自身に最大EP20%分の快感値を与える。');
  assert.equal(text(lines(cards.rubOneOut, 'ja', { preview })), '自身の欲情Lvを1段階上げる。自身に快感値+5。');
  const floor = lines(cards.sensitization, 'ja', { preview: () => ({ amounts:[1], baseAmounts:[1] }) })[0];
  assert.equal(text([floor]), '快感値下限+1。');
  assert.deepEqual(floor.filter(s => s.term).map(s => s.term), ['pleasureFloor']);
});
test('custom prose retains later added probability and repetitions', () => {
  const card = make({ description: l('Hit {selectedEnemy.hpDamage.amount}.'), effects: [effect('hpDamage', 'selectedEnemy', 4, { chance: .25, times: 3, onlyDuringPlayerTurn: true })] });
  const result = text(lines(card, 'ja'));
  assert.match(result, /25%/); assert.match(result, /3回/); assert.match(result, /自身のターン中/);
});

test('cowgirl hand text separates multiple targets from repeated self damage', () => {
  const source = ts.createSourceFile('battle.ts', fs.readFileSync('src/scenes/BattleScene.ts', 'utf8'), ts.ScriptTarget.Latest, true);
  const cls = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
  const keep = ['cardEffectDisplay', 'cardPreviewEffectTimes', 'cardEffectsInExecutionOrder', 'effectsByPriority'];
  const code = ts.transpileModule('class Battle {' + cls.members.filter(n => keep.includes(n.name?.getText(source))).map(n => n.getText(source)).join('\n') + '}', { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  class Player { } class Enemy { }
  const Battle = new Function('connectedTargets', 'Player', 'Enemy', 'SETTINGS_STATE', 'cardDescriptionLines', 'receivedEpDamage', code + ';return Battle;')((_card, enemies) => enemies, Player, Enemy, { language: 'ja' }, lines, (_p, amount) => ({ amount }));
  const b = new Battle(); b.player = new Player(); b.player.statuses = new Map();
  let enemies = [new Enemy(), new Enemy()];
  Object.defineProperty(b, 'enemies', { get: () => enemies });
  Object.assign(b, {
    cardPrimaryTargetEnemy: () => enemies[0], battleEventContext: c => c,
    effectTargets: e => e.target === 'player' ? [b.player] : enemies,
    effectChance: () => 1, effectAmount: e => e.amount,
    modifiedEnemyEpDamage: amount => amount + 2, modifiedPlayerEpDamageForCard: () => 6,
    resolvePlayerEpDamageParts: () => [], cowgirlInsertedTargets: () => enemies,
    isEnemyTargetEffect: e => e.target === 'selectedEnemy',
  });
  const result = b.cardEffectDisplay(cards.cowgirlRiding).lines;
  assert.deepEqual(result.map(row => text([row])), ['挿入中の相手に快感値+12。', '自身に快感値+6×2。']);
  for (const value of ['12', '6', '2']) assert.ok(result.flat().some(s => s.text === value && s.bold));
  enemies = [enemies[0]];
  assert.deepEqual(b.cardEffectDisplay(cards.cowgirlRiding).lines.map(row => text([row])), ['対象に快感値+12。', '自身に快感値+6。']);
  assert.deepEqual(lines(cards.cowgirlRiding, 'ja').map(row => text([row])), ['対象に快感値+10。', '自身に快感値+5。', '挿入中の敵がいる場合その全員を対象とする。']);
  for (const block of [0, 1, 9]) {
    b.player.block = block;
    assert.ok(b.cardEffectDisplay(cards.thornArmor).lines.some(row => text([row]) === `${Math.ceil(block/2)}ブロック消費する。\n対象に${Math.ceil(block/2)}ダメージ。`));
  }
});
test('individual display ordering never changes the effect execution input array', () => {
  const effects = [effect('hpDamage', 'selectedEnemy', 3, { textId: 'first' }), effect('hpDamage', 'selectedEnemy', 7, { textId: 'second' })];
  const card = make({ effects, textOrder: ['effect.second', 'effect.first'] });
  const rows = lines(card, 'ja'); assert.match(text([rows[0]]), /7/); assert.match(text([rows[1]]), /3/);
  assert.deepEqual(card.effects.map(e => e.amount), [3, 7]); assert.deepEqual(cardTextIssues(card), []);
});
test('random status stacks remain a range, and generated cards share their localized context', () => {
  const card = make({ effects: [effect('status', 'player', 1, { status: 'Aftershocks', randomAmount: { min: 1, max: 3 } })] });
  assert.match(text(lines(card, 'ja')), /ランダムに1～3/);
  const removal = { ...cards.purge, relatedEnemyName: l('Test enemy', '確認用の敵'), relatedIntrusionPart: l('test part', '確認用の部位') };
  assert.match(text(lines(removal, 'ja')), /確認用の部位を排出/);
  assert.match(text(lines({ ...cards.wriggleFree, relatedEnemyName: l('Test enemy', '確認用の敵') }, 'ja')), /確認用の敵の拘束/);
});


test('linked enemy identifiers stay plain while actual part codes still link', () => {
  for (const suffix of ['A','B','C']) {
    const relatedEnemyName = l('Grunt ' + suffix, '下級兵' + suffix);
    const relatedIntrusionPart = l(relatedEnemyName.en + "'s body", relatedEnemyName.ja + 'の体');
    for (const lang of ['ja','en']) {
      for (const card of [cards.wriggleFree, cards.pullout, cards.purge]) {
        for (const part of [undefined, relatedIntrusionPart]) {
          const parts = lines({...card, relatedEnemyName, relatedIntrusionPart:part},lang).flat();
          assert.ok(parts.some(s => !s.term && s.text.includes(relatedEnemyName[lang])));
          assert.ok(!parts.some(s => s.term === 'part:' + suffix));
        }
      }
    }
    const mixed = lines({...cards.wriggleFree,relatedEnemyName,description:l('{relatedEnemyName}のA・V')},'ja').flat();
    assert.deepEqual(mixed.filter(s=>s.term?.startsWith('part:')).map(s=>s.term),['part:A','part:V']);
  }
});

test('zero EP self damage is hidden only in hand previews, and fractional base damage explains rounding', () => {
  for (const target of ['player', 'self']) for (const language of ['ja', 'en']) {
    const card = make({ effects: [effect('epDamage', 'selectedEnemy', 8), effect('epDamage', target, .5, { textId: 'selfDamage' })] });
    const base = text(lines(card, language));
    assert.match(base, /0\.5/);
    assert.ok(base.includes(language === 'ja' ? '(小数点以下切り捨て)' : '(rounded down)'));
    const preview = amount => ({ preview: e => ({ amounts: [e.target === target ? amount : e.amount], baseAmounts: [e.amount] }) });
    const zero = lines(card, language, preview(0));
    assert.equal(zero.length, 1); assert.match(text(zero), /8/); assert.ok(!text(zero).includes('0.5'));
    assert.equal(lines({ ...card, textOrder: ['effect.selfDamage', 'effects'] }, language, preview(0)).length, 1);
    const live = lines(card, language, preview(1));
    assert.equal(live.length, 2); assert.ok(live[1].some(s => s.text === '1' && s.bold));
    assert.ok(!text(live).includes('rounded down')); assert.ok(!text(live).includes('切り捨て'));
  }
});
test('rounding note excludes percentage coefficients and zero/whole base damage, while nonzero random previews remain visible', () => {
  for(const amount of [0, 1, 2]) assert.ok(!text(lines(make({effects:[effect('epDamage','player',amount)]}), 'ja')).includes('切り捨て'));
  assert.ok(!text(lines(make({effects:[effect('epDamage','player',.2,{percentOf:'playerMaxEp'})]}),'ja')).includes('切り捨て'));
  const card=make({effects:[effect('epDamage','player',.5)]});
  assert.equal(lines(card,'ja',{preview:()=>({amounts:[0,1],baseAmounts:[.5]})}).length,1);
  const authored={...card,description:l('{player.epDamage.text}')};
  assert.equal(lines(authored,'ja',{preview:()=>({amounts:[0],baseAmounts:[.5]})}).length,0);
});

test('Japanese usage conditions use natural numeric order, concise presence and boolean sentences',()=>{
 const show=c=>text(lines(make({effects:[],conditions:[c]}),'ja'));
 assert.equal(show(condition('block','gte',{target:'player',value:1})),'使用条件：自身ブロックあり。');
 assert.equal(show(condition('status','has',{target:'player',status:'TurnedOn'})),'使用条件：自身：発情状態。');
 assert.equal(show(condition('hasEp','eq',{target:'selectedEnemy',value:true})),'使用条件：対象：EPゲージを持つ。');
 assert.equal(show(condition('hasEp','eq',{target:'selectedEnemy',value:false})),'使用条件：対象：EPゲージを持たない。');
 assert.equal(show(condition('hasEp','notEq',{target:'selectedEnemy',value:false})),'使用条件：対象：EPゲージを持つ。');
 assert.match(show(condition('hpPercent','lte',{target:'player',value:50})),/HP割合 50% 以下/);
 assert.ok(!text(lines(cards.reprisal,'ja')).includes('使用条件'));
});
test('block conversion uses a formula in galleries and a concrete shared cost/damage value in hand',()=>{
 assert.match(text(lines(cards.thornArmor,'ja')),/50%（切り上げ）/);
 for(const block of [0,1,9,10]){
  const amount=Math.ceil(block*.5);
  const preview={preview:()=>({amounts:[amount],baseAmounts:[amount]})};
  assert.match(text(lines(cards.thornArmor,'ja',preview)),new RegExp(`${amount}ブロック消費する。\n対象に${amount}ダメージ。`));
  assert.ok(!text(lines(cards.thornArmor,'ja',preview)).includes('50%'));
 }
});

test('only hand previews link EP self-damage parts, even when the amount is unchanged', () => {
  const card = make({ effects: [effect('epDamage', 'player', 3, { epDamageParts: ['B', 'C'] })] });
  const number = lines(card, 'ja', { preview: () => ({ amounts: [3], baseAmounts: [3] }) }).flat().find(s => s.text === '3');
  assert.equal(cardTermDescription(number.term, false, 'ja'), '刺激部位：胸、クリトリス\n感度倍率：無し');
  assert.equal(cardTermDescription(number.term, false, 'en'), 'Stimulated areas: breasts, clit\nSensitivity multiplier: None');
});

test('Edging explains the conditional hold and retains the other two effects',()=>{
 assert.equal(text(lines(cards.edging,'ja')),'自身の欲情Lvを1段階上げる。絶頂する場合、自身にイキ我慢を付与。自身に最大EP20%分の快感値を与える。消滅');
});
