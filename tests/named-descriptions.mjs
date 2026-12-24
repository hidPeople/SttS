import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createServer } from 'vite';

const server = await createServer({ resolve: { preserveSymlinks: true }, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { STATUS_DESCRIPTIONS: statuses } = await server.ssrLoadModule('/src/data/statuses.ts');
const { RELIC_DEFINITIONS: relics } = await server.ssrLoadModule('/src/data/relics.ts');
const { CARD_SYSTEM_TERMS: terms, CARD_BLOCK_CARRY_DESCRIPTION: carry } = await server.ssrLoadModule('/src/data/cardText.ts');
const { cardTermDescription, cardDescriptionLines, statusTipHeading, statusTipDescription } = await server.ssrLoadModule('/src/models/cardDescription.ts');
const { CARD_DEFINITIONS: cards } = await server.ssrLoadModule('/src/data/cards.ts');
const { ENEMY_DEFINITIONS: enemies } = await server.ssrLoadModule('/src/data/enemies.ts');
const { TUTORIAL_TIPS } = await server.ssrLoadModule('/src/data/tutorialTips.ts');
const { formatNamedDescription, localize, SETTINGS_STATE, text: l } = await server.ssrLoadModule('/src/models/localization.ts');
const { localizeGameText } = await server.ssrLoadModule('/src/models/gameText.ts');
const { BODY_PART_NAMES, bodyPartDefaultName } = await server.ssrLoadModule('/src/data/bodyParts.ts');
const { tipSpans, relatedTipCards, relatedTip, childTipContext, relicTipDescription } = await server.ssrLoadModule('/src/models/tipTerms.ts');
const { statusTipCount } = await server.ssrLoadModule('/src/models/iconImage.ts');
const { triggerTipLines } = await server.ssrLoadModule('/src/models/triggerTips.ts');
const { descriptionValues, ruleDescription } = await server.ssrLoadModule('/src/models/descriptionValues.ts');
await server.close();

test('male enemy targeting is reflected in generated relic Tips, without promising immunity filtering', () => {
  assert.match(relicTipDescription(relics.pheromones, 0, 'ja'), /戦闘開始時、男性型の敵全員に誘惑を1ターン付与する。/);
  assert.match(relicTipDescription(relics.alluringBody, 0, 'ja'), /絶頂するたび、男性型の敵それぞれに20%の確率で誘惑を1ターン付与する。/);
  for (const id of ['pheromones', 'alluringBody']) assert.match(relicTipDescription(relics[id], 0, 'en'), /each male enemy/);
});

test('the prologue changes only the rank zero introduction, including nested Tips', () => {
  const previous = SETTINGS_STATE.language;
  try {
    for (const language of ['ja', 'en']) {
      SETTINGS_STATE.language = language;
      const id = 'KeepingItTogether';
      const direct = battle => statusTipDescription(id, language, value => localize(value, language), 'player', '', [], battle);
      const normal = direct();
      const intro = direct('prologue');
      assert.match(normal, language === 'ja' ? /淫紋の奥から/ : /within the sigil/);
      assert.equal(intro, language === 'ja' ? normal.replace('淫紋', '身体') : normal.replace('the sigil', 'her body'));
      const context = { eventBattleId: 'prologue', orgasms: 0, carryBlock: false };
      assert.equal(relatedTip(id, childTipContext(id, childTipContext('arousalLevel', context))), intro);
      assert.equal(direct('anotherBattle'), normal);
      assert.equal(relatedTip('Horny', context), cardTermDescription('Horny', false, language));
      assert.equal(direct(), normal);
    }
  } finally { SETTINGS_STATE.language = previous; }
});

test('all player-facing Tips resolve references in both languages and keep implementation terms out of Japanese', () => {
  for (const lang of ['en', 'ja']) {
    const check = (id, rendered) => {
      assert.doesNotMatch(rendered, /\{[^{}]+\}/, id);
      if (lang === 'ja') assert.doesNotMatch(rendered, /\b(?:Charm|Block|caress|reserve|sexToy|softBody|noMotion|RubOneOut)\b/i, id);
    };
    for (const [id, card] of Object.entries(cards)) check(id, cardDescriptionLines(card, lang).flat().map(segment => segment.text).join(''));
    for (const id of Object.keys({ ...statuses, ...terms })) for (const owner of ['player', 'enemy']) check(id, cardTermDescription(id, false, lang, owner));
    for (const relic of Object.values(relics)) check(relic.id, relicTipDescription(relic, 12, lang));
    for (const tip of TUTORIAL_TIPS) for (const page of tip.pages) check(tip.id, localizeGameText(page.text, lang, { player: 'Player' }));

    const temporary = localize(terms.temporary.description, lang), vanish = localize(terms.vanish.description, lang);
    assert.ok(tipSpans(temporary, new Set(['temporary']), lang).some(span => span.term === 'vanish'));
    assert.ok(!tipSpans(vanish, new Set(), lang).some(span => span.term === 'vanish'));
    assert.match(vanish, lang === 'ja' ? /除外済/ : /Exhausted/);
  }
});

test('numeric tips exclude unrelated recovery, stacks, percentages and floor changes', () => {
  const message = '3ダメージ。快感値+5。快感値-1。HPを2回復。快感値下限+1。エナジーを3回復。×2。最大EP20%分。';
  const spans = tipSpans(message, new Set(), 'ja');
  assert.equal(spans.map(s => s.text).join(''), message);
  assert.deepEqual(spans.filter(s => s.term?.startsWith('value:')).map(s => s.text),
    ['3ダメージ','快感値+5','快感値-1','2回復']);
  assert.equal(spans.find(s => s.term === 'pleasureFloor').text, '快感値下限');
});
test('descriptions select the effect by timing, localize the category and resolve cross-references to gameplay values', () => {
  const def = { comboRules: { copyCategory: 'caress' }, triggers: [
    { timing: 'turnStart', effects: [{ kind: 'energyGain', amount: 2 }] },
    { timing: 'playerOrgasm', effects: [{ kind: 'energyGain', amount: -4 }] },
  ] };
  assert.deepEqual(descriptionValues('{value:comboRules.copyCategory|category} {value:trigger.playerOrgasm.effect.energyGain.amount|absolute}', def),
    { en: 'Caress 4', ja: '愛撫 4' });
  const reference = '{status:Starvation.receivedEpDamage}';
  const original = statuses.Starvation.receivedEpDamage;
  try {
    statuses.Starvation.receivedEpDamage = 7;
    for (const lang of ['en', 'ja']) assert.equal(localizeGameText(reference, lang), '7');
  } finally { statuses.Starvation.receivedEpDamage = original; }
});

test('body-part names stay lowercase within a sentence and capitalize only at sentence starts', () => {
  for (const definition of BODY_PART_NAMES) for (const name of Object.values(definition.names)) {
    const en = localize(name, 'en'), ja = localize(name, 'ja');
    assert.match(en, /^[a-z]/);
    const capitalized = en[0].toUpperCase() + en.slice(1);
    assert.equal(localizeGameText('Her {part} is described.', 'en', { part: en }), `Her ${en} is described.`);
    for (const prefix of ['', '"', 'Done. ', 'Done! ', 'Done? ', 'Done.\n', '- ']) {
      assert.equal(localizeGameText(prefix + '{part} is described.', 'en', { part: en }), prefix + capitalized + ' is described.');
    }
    assert.equal(localizeGameText('Her {part} is described.', 'en', { part: 'aroused ' + en }), `Her aroused ${en} is described.`);
    assert.equal(localizeGameText('{part} is described.', 'en', { part: 'aroused ' + en }), `Aroused ${en} is described.`);
    assert.equal(localizeGameText('{part}。', 'ja', { part: ja }), ja + '。');
  }
});

test('all status, relic and system descriptions contain bodies without a duplicate name heading', () => {
  for (const definition of [...Object.values(statuses), ...Object.values(relics), ...Object.values(terms)]) {
    for (const lang of ['ja', 'en']) {
      const name = localize(definition.name, lang);
      for (const body of [definition.description, ...Object.values(definition.descriptionsByOwner ?? {})]) {
        const raw = localize(body, lang);
        assert.ok(raw.trim(), name);
        assert.ok(!raw.toLowerCase().startsWith(name.toLowerCase() + (lang === 'ja' ? '：' : ':')), name);
        assert.ok(!raw.includes('\n' + name), name);
      }
    }
  }
  for (const lang of ['ja', 'en']) assert.ok(!localize(carry, lang).startsWith(localize(terms.block.name, lang)));
});

test('card term tips follow renamed definitions in both languages, including retained Block', () => {
  for (const [id, definition] of Object.entries({ ...statuses, ...terms })) {
    const saved = definition.name;
    try {
      definition.name = l('Renamed ' + id, '変更名' + id);
      for (const lang of ['ja', 'en']) for (const carryBlock of [false, true]) {
        const rendered = cardTermDescription(id, carryBlock, lang);
        assert.ok(rendered.startsWith((id in statuses ? statusTipHeading(id, lang) : localize(definition.name, lang)) + (lang === 'ja' ? '：\n' : ':\n')), id);
        assert.ok(!/\{[^}]+\}/.test(rendered), id);
      }
    } finally { definition.name = saved; }
  }
  assert.match(cardTermDescription('SuccubusFluid', false, 'ja'), /^淫魔の体液：\nサキュバスの体内で熟成された特殊な唾液。\n\n・プレイヤー/);
});

test('relic descriptions retain dynamic replacements beneath their current name', () => {
  for (const relic of Object.values(relics)) for (const lang of ['ja', 'en']) {
    const rendered = relicTipDescription(relic, 12, lang);
    assert.ok(!/\{[^}]+\}/.test(rendered), relic.id);
    assert.equal(rendered.split(localize(relic.name, lang)).length, 2, relic.id);
  }
});

test('status icon tips keep name, owner-specific body, growth and stacks together', () => {
  const source = ts.createSourceFile('BattleScene.ts', fs.readFileSync('src/scenes/BattleScene.ts', 'utf8'), ts.ScriptTarget.Latest, true);
  const cls = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === 'BattleScene');
  const method = cls.members.find(n => n.name?.getText(source) === 'showStatusTooltip').getText(source);
  const code = ts.transpileModule(`class Harness { ${method} }`, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const run = {};
  const Harness = new Function('RUN_STATE', 'statusTipDescription', 'statusTipCount', 'STATUS_DESCRIPTIONS', 'SETTINGS_STATE', 'localize', 'l', code + ';return Harness;')(run, statusTipDescription, statusTipCount, statuses, SETTINGS_STATE, localize, l);
  const h = new Harness(); h.playerStatusIcons = {}; const enemyIcons = {};
  h.player = {}; h.enemyViews = [{ statusIcons: enemyIcons, enemy: { definition: enemies.slime } }];
  h.localizeDisplayText = value => localizeGameText(value);
  h.statusRuntime = { growthMultiplier: () => 1.21 };
  h.showStatusTooltipText = text => { h.result = text; };
  const saved = SETTINGS_STATE.language;
  try {
    for (const lang of ['ja', 'en']) {
      SETTINGS_STATE.language = lang;
      run.eventBattleId = 'prologue';
      h.showStatusTooltip('KeepingItTogether', 1, 0, 0, h.playerStatusIcons);
      assert.match(h.result, lang === 'ja' ? /身体の奥/ : /within her body/);
      run.eventBattleId = undefined;
      h.showStatusTooltip('KeepingItTogether', 1, 0, 0, h.playerStatusIcons);
      assert.match(h.result, lang === 'ja' ? /淫紋の奥/ : /within the sigil/);
      for (const owner of [h.playerStatusIcons, enemyIcons]) {
        h.showStatusTooltip('Aphrodisiac', 1, 0, 0, owner);
        const expectedBody = owner === enemyIcons ? statuses.Aphrodisiac.descriptionsByOwner.enemy : statuses.Aphrodisiac.description;
        const turns = lang === 'ja' ? '残りターン: 1' : 'Turns: 1';
        assert.equal(h.result, formatNamedDescription(localize(statuses.Aphrodisiac.name), localizeGameText(expectedBody), lang, { values: turns }));
      }
      h.showStatusTooltip('SuccubusFluid', 2, 0, 0, enemyIcons);
      assert.ok(h.result.startsWith(localize(statuses.SuccubusFluid.name) + (lang === 'ja' ? '：\n' : ':\n')));
      assert.match(h.result, (lang === 'ja' ? /×1\.21\nスタック数: 2$/ : /×1\.21\nStacks: 2$/));
      for (const part of ['A', 'V', 'M']) {
        const id = 'Intruded' + part;
        h.enemyViews[0].enemy.definition = enemies.aphrodisiacSlime;
        h.showStatusTooltip(id, 1, 0, 0, enemyIcons);
        assert.match(h.result, lang === 'ja' ? /ターン開始時、プレイヤーに媚薬状態を付与。/ : /At turn start, apply Aphrodisiac to the player\./);
        const child = childTipContext('Aphrodisiac', { owner: 'enemy', extraTriggers: enemies.aphrodisiacSlime.statusTriggers[id] });
        assert.equal(child.owner, 'player');
        h.enemyViews[0].enemy.definition = enemies.slime;
        h.showStatusTooltip(id, 1, 0, 0, enemyIcons);
        assert.doesNotMatch(h.result, /媚薬状態|Aphrodisiac/);
      }
      h.enemyViews[0].enemy.definition = enemies.slimeColony;
      h.showStatusTooltip('Binding', 1, 0, 0, enemyIcons);
      assert.match(h.result, lang === 'ja' ? /ターン開始時、プレイヤーに快感値\+4。/ : /At turn start, pleasure \+4 for the player\./);
    }
  } finally { SETTINGS_STATE.language = saved; }
});

test('related terms use localized names, link through multiple levels and exclude ancestor terms', () => {
  const context = { orgasms: 0, carryBlock: false };
  const previous = SETTINGS_STATE.language;
  try {
    SETTINGS_STATE.language = 'ja';
    const termsIn = (id, ancestors) => tipSpans(relatedTip(id, context).split('\n').slice(1).join('\n'), new Set(ancestors), SETTINGS_STATE.language, relatedTipCards(id)).flatMap(span => span.term ?? []);
    assert.deepEqual(termsIn('contractSigil', ['contractSigil']), ['TurnedOn']);
    for (const language of ['ja', 'en']) {
      SETTINGS_STATE.language = language;
      const path = ['contractSigil', 'TurnedOn'];
      const actionName = language === 'ja' ? '誘惑時の行動' : 'Charm actions';
      for (const id of ['Fainted', 'Charm']) {
        const body = relatedTip(id, context).split('\n').slice(1).join('\n');
        const links = tipSpans(body, new Set([id]), language).filter(span => span.term);
        assert.deepEqual(links.filter(span => span.text.includes(language === 'ja' ? '誘惑' : 'Charm')), [{ text: actionName, term: 'charmActions' }]);
      }
      assert.equal(tipSpans(language === 'ja' ? '誘惑' : 'Charm', new Set(), language)[0].term, 'Charm');
      const groupTerms = termsIn('DesperateToCum', ['DesperateToCum']);
      assert.ok(groupTerms.includes('multipleOrgasmStates'));
      assert.ok(!groupTerms.includes('MultipleOrgasms'));
      assert.deepEqual(termsIn('multipleOrgasmStates', ['DesperateToCum', 'multipleOrgasmStates']),
        ['MultipleOrgasms', 'OrgasmsHell', 'MultipleOrgasmsTorture']);
      assert.ok(termsIn('Bound', ['Bound']).includes('Binding'));
      assert.ok(termsIn('Binding', ['Bound', 'Binding']).includes('bindingActions'));
      assert.ok(!termsIn('Charm', ['Charm']).includes('Binding'));
      assert.match(relatedTip('Bound', context), language === 'ja' ? /（拘束中の敵を除く）/ : /unless it has Binding/);
      assert.ok(termsIn('Aphrodisiac', ['Aphrodisiac']).includes('mucosalContact'));
      assert.deepEqual(termsIn('insertion', ['insertion']), ['InsertV', 'InsertA', 'InsertM']);
      assert.deepEqual(termsIn('intrusion', ['intrusion']), ['IntrudedV', 'IntrudedA', 'IntrudedM']);
      assert.deepEqual(termsIn('mucosalContact', ['Aphrodisiac', 'mucosalContact']), ['InsertV', 'InsertA', 'InsertM', 'IntrudedV', 'IntrudedA', 'IntrudedM']);
      const parts = ['M', 'V', 'A'].map(part => localize(bodyPartDefaultName(part), language));
      assert.ok(relatedTip('mucosalContact', context).includes(parts.join(language === 'ja' ? '、' : ' or ')));
      for (const part of ['M', 'V', 'A']) {
        for (const kind of ['Insert', 'Intruded']) {
          const name = localize(bodyPartDefaultName(part), language);
          const firstLine = relatedTip(kind + part, context).split('\n')[1];
          assert.equal(firstLine, language === 'ja' ? name + (kind === 'Insert' ? 'に挿入された状態。' : 'に侵入された状態。')
            : `The enemy has ${kind === 'Insert' ? 'penetrated' : 'entered'} your ${name}.`);
        }
      }
      assert.ok(termsIn('DesperateToCum', ['DesperateToCum']).includes('cardCategory'));
      const boundLinks = termsIn('Bound', ['Bound']);
      assert.ok(boundLinks.includes('cardCategory') && boundLinks.includes('noMotion'));
      assert.match(relatedTip('cardCategory', context), language === 'ja' ? /カード下部/ : /bottom of the card/);
      assert.deepEqual(termsIn('TurnedOn', path), ['arousalLevel']);
      path.push('arousalLevel');
      const stages = ['Horny', 'InHeat', 'Frustrated', 'DesperateToCum'];
      assert.deepEqual(termsIn('arousalLevel', path), ['KeepingItTogether', ...stages]);
      assert.deepEqual(termsIn('KeepingItTogether', [...path, 'KeepingItTogether']), ['Horny']);
      for (const [i, status] of stages.slice(0, -1).entries()) {
        assert.deepEqual(termsIn(status, [...path, status]), ['card:rubOne', stages[i + 1]]);
      }
      assert.ok(!termsIn('TurnedOn', path).includes('arousalLevel'));
    }
    SETTINGS_STATE.language = 'ja';
    assert.match(relatedTip('KeepingItTogether', context), /^欲情 Lv\.0 ｜ ヤセ我慢：\n淫紋の奥から広がる疼きになんとか耐えている……\s+・欲情Lvが上がると、ムラムラに変化する。$/);
    assert.match(relatedTip('Horny', context), /^欲情 Lv\.1 ｜ ムラムラ：\n/);
    assert.match(relatedTip('DesperateToCum', context), /^欲情 Lv\.4\(MAX\) ｜ 快楽渇望：\n/);
    assert.match(statusTipHeading('DesperateToCum', 'en'), /^Arousal Lv\.4\(MAX\) ｜ /);
    assert.match(relatedTip('CSensitivityLv1', context), /^クリの感度 Lv\.1：\n/);
    assert.deepEqual(termsIn('pheromones', ['pheromones']), ['Charm']);
  } finally { SETTINGS_STATE.language = previous; }
});
test('card links distinguish a granted card from a status or another card with the same name', () => {
  for (const lang of ['ja', 'en']) {
    for (const [status, card] of [['Horny', 'rubOne'], ['MultipleOrgasms', 'faint'], ['Binding', 'wriggleFree'], ['InsertA', 'pullout'], ['IntrudedM', 'purge']]) {
      const body = localizeGameText(statuses[status].description, lang);
      const links = tipSpans(body, new Set([status]), lang, relatedTipCards(status));
      assert.ok(links.some(span => span.term === 'card:' + card), status);
      assert.equal(links.map(span => span.text).join(''), body);
    }
    assert.ok(cardDescriptionLines(cards.faint, lang).flat().some(segment => segment.term === 'Fainted'));
  }
  assert.equal(tipSpans('誘惑', new Set(), 'ja')[0].term, 'Charm');
  const page = TUTORIAL_TIPS.find(tip => tip.id === 'pullout').pages[0];
  assert.equal(page.highlightCardId, 'pullout');
  for (const lang of ['ja', 'en']) {
    const text = localizeGameText(page.text, lang);
    assert.ok(!tipSpans(text, new Set(), lang, page.relatedCardIds).some(span => span.term?.startsWith('card:')));
    const name = localizeGameText(cards.pullout.name, lang);
    assert.equal(tipSpans(name, new Set(), lang, ['pullout'])[0].term, 'card:pullout');
  }
  assert.equal(tipSpans('誘惑', new Set(), 'ja', ['seduction'])[0].term, 'card:seduction');
});
test('description references read effect amounts, modifier factors, and percentages from the edited definition', () => {
  const def = { triggers: [{ effects: [{ kind: 'status', amount: 2, chance: .35 }], modifiers: [{kind: 'epDamageTakenMultiplier', amount: 1.75}] }] };
  assert.equal(descriptionValues('{value:effect.status.chance|percent}% / {value:effect.status.amount} / {value:modifier.epDamageTakenMultiplier.amount}', def), '35% / 2 / 1.75');
  assert.equal(descriptionValues('{epGrowthPerTurn}', {...def, epGrowthPerTurn: 1.1}), '1.1');
  for (const lang of ['en', 'ja']) for (const def of [...Object.values(statuses), ...Object.values(relics)]) {
    for (const body of [def.description, ...Object.values(def.descriptionsByOwner ?? {})]) assert.doesNotMatch(localize(body, lang), /\{value:/, def.id);
  }
});

test('card supply precedes its own use trigger in both languages, including a mixed supply trigger', () => {
  const catalog = { cards: { renamed: { name: l('Counter', '対抗札'), statusUseTiming: 'purgePlayed' } }, statuses };
  const use = { timing: 'purgePlayed', effects: [{ kind: 'removeStatus', target: 'self', status: 'IntrudedM', amount: 0 }] };
  const add = { kind: 'addCardToHand', target: 'player', amount: 2, cardId: 'renamed', cardAddVariant: 'purgeForStatusOwner' };
  const damage = { kind: 'hpDamage', target: 'player', amount: 7 };
  for (const lang of ['ja', 'en']) {
    for (const effects of [[add], [add, damage]]) {
      const triggers = [use, { timing: 'turnStart', effects }];
      const body = ruleDescription(undefined, { triggers }, 'enemy', catalog, 'IntrudedM')[lang].split('\n');
      assert.equal(body.length, 2);
      assert.match(body[0], lang === 'ja' ? /対抗札を2枚手札/ : /add 2 Counter cards/);
      assert.match(body[1], lang === 'ja' ? /対抗札を使った時/ : /When you use Counter/);
      if (effects.length > 1) assert.match(body[0], /7/);
      assert.equal(triggers[0], use);
    }
    const ordinary = { timing: 'turnStart', effects: [{ ...add, cardAddVariant: 'default' }] };
    const lines = triggerTipLines([use, ordinary], catalog, lang, 'IntrudedM');
    assert.doesNotMatch(lines[0].text, /Counter|対抗札/);
    for (const part of ['A', 'V', 'M']) for (const prefix of ['Insert', 'Intruded']) {
      const lines = statuses[prefix + part].description[lang].split('\n');
      assert.match(lines[0], lang === 'ja' ? /手札/ : /your hand/);
      assert.match(lines[1], lang === 'ja' ? /使った時/ : /When you use/);
    }
  }
});

test('combines identical gameplay, preserves different conditions, rolls and outcomes', () => {
  const catalog = { statuses, cards };
  const hit = { kind: 'hpDamage', target: 'player', amount: 2 };
  const first = { timing: 'statusApplied', effects: [hit] };
  const second = { ...first, timing: 'playerActionStart' };
  for (const lang of ['en', 'ja']) {
    const render = t => triggerTipLines([first, t], catalog, lang);
    assert.equal(render(second).length, 1);
    assert.match(statuses.Fainted.description[lang], lang === 'ja'
      ? /付与時とプレイヤー行動開始時、手札を全て捨てる。/
      : /When applied and at the start of your action phase, discard your entire hand\./i);
    for (const change of [{ chance: 0.5 }, { effects: [hit, hit] }, { effects: [{ ...hit, amount: 3 }] },
      { effects: [{ ...hit, target: 'selectedEnemy' }] }, { conditions: [{ kind: 'block', target: 'player', operator: 'gt', value: 0 }] }]) {
      assert.equal(render({ ...second, ...change }).length, 2);
    }
    assert.doesNotMatch(statuses.OrgasmsHell.description[lang], /remove|解除する/i);
    assert.match(statuses.Escaping.description[lang], lang === 'ja' ? /拘束が解ける/ : /escape the restraint/);
    assert.match(statuses.Focused.description[lang], lang === 'ja' ? /イってしまうと/ : /orgasm/);
    assert.match(statuses.DesperateToCum.description[lang], lang === 'ja' ? /10%.*必ず解除.*自分のターン/ : /10%.*always clears.*on your turn/);
  }
});

test('an editorial action reads the amount of its own effect and leaves unrelated effects visible', () => {
  const wording = l('restore {value:effect.hpHeal.amount} points.', '体力が{value:effect.hpHeal.amount}回復する。');
  const restore = amount => ({ kind: 'hpHeal', target: 'player', amount, tipAction: wording });
  const rule = { triggers: [{ timing: 'turnStart', effects: [restore(2), restore(8),
    { kind: 'hpDamage', amount: 9, target: 'player', tipAction: false }, { kind: 'energyGain', amount: 3, target: 'player' }] }] };
  const result = ruleDescription(undefined, rule);
  assert.match(result.en, /restore 2 points.*Restore 8 points.*3 energy/);
  assert.match(result.ja, /体力が2回復.*体力が8回復.*エナジーを3得る/);
  assert.doesNotMatch(result.en + result.ja, /9/);
});

test('prologue identifies both disabling statuses and links Starvation in the Pleasure explanation', () => {
  const pages = id => TUTORIAL_TIPS.find(tip => tip.id === id).pages;
  assert.deepEqual(pages('endFirstTurn')[0].highlightPlayerStatuses, ['Starvation', 'ExtremeFatigue']);
  assert.equal(pages('enemyAftershocks')[0].position.anchor, 'enemyIntent');
  for (const lang of ['ja', 'en']) {
    const text = page => localizeGameText(page.text, lang, { player: 'Player' });
    const all = TUTORIAL_TIPS.flatMap(tip => tip.pages.map(text)).join('\n');
    assert.equal(all.match(/EP/g)?.length, 1);
    const [, limited, recovery] = pages('playerEpBasics');
    const spans = tipSpans(text(limited), new Set(), lang);
    assert.ok(spans.some(s => s.term === 'Starvation' && limited.highlightPlayerStatuses.includes(s.term)));
    if (lang === 'ja') {
      assert.match(text(limited), /受ける快感値が1に抑えられているが/);
      assert.equal(text(recovery), '快感値は毎ターン開始時に-1される。');
    }
  }
});

test('Edging Addiction displays the two configured percentages in both languages',()=>{
 for(const [lv,change,hold] of [[1,25,20],[2,50,40],[3,75,60]]){
  for(const lang of ['ja','en']){
   const result=statusTipDescription('EdgingAddiction'+lv,lang,x=>localize(x,lang),'player','',[]);
   assert.ok(result.includes(change+'%')&&result.includes(hold+'%'),result);
   assert.ok(result.startsWith((lang==='ja' ? '寸止め中毒' : 'Edging Addiction')+' Lv.'+lv),result);
   if(lang==='ja') assert.ok(result.includes('カードの効果で絶頂する時、'+hold+'%の確率で自動的にイキ我慢する。'),result);
  }
 }
});
