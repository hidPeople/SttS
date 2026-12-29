import { conversationVoiceCatalog } from '../voice-review.mjs';
import { patchFields, readPage } from '../public/conversation-fields.js';
import { referenceFieldRule } from '../public/reference-fields.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze, programFor } from '../schema.mjs';
import { validateEventModels } from '../event-validation.mjs';
import { validatePortraitModels } from '../portrait-validation.mjs';
import { numericPolicy } from '../public/field-policy.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const conversationFile = 'src/data/conversations.ts', battleFile = 'src/data/eventBattles.ts', statusFile = 'src/data/statuses.ts';
test('portrait configuration validates files, unique tags and fractional bounds without crashing on incomplete drafts', () => {
  const file='src/data/portraitFactors.ts', placement='src/data/characterPortraits.ts';
  const check=(drafts={})=>{
    const p=programFor(root,drafts), models=[placement,file].map(f=>analyze(p,root,f));
    return [...models.flatMap(m=>m.issues),...validatePortraitModels(root,...models)];
  };
  assert.deepEqual(check(),[]);
  const alias="Succubus_Death_1: 'Succubus_prologue_Faintedgte2_1'";
  assert.ok(check({[placement]:read(placement).replace(alias,"Succubus_Death_1: 'Succubus_Death_1'")}).some(i=>i.message.includes('循環')));
  assert.ok(check({[placement]:read(placement).replace(alias,"Succubus_Death_1: 'Succubus_Missing_1'")}).some(i=>i.message.includes('画像がありません')));
  assert.ok(check({[placement]:read(placement).replace('Succubus_normal_idle_1:', 'Succubus_normal_idle_999:')}).some(i=>i.message.includes('画像がありません')));
  assert.ok(check({[file]:read(file).replace("factors: []","factors: ['Starvation']")}).some(i=>i.message.includes('一意')));
  assert.ok(check({[file]:read(file).replace("['Desire']", "['Death', 'Desire']")}).some(i=>i.message.includes('一意')));
  assert.ok(check({[file]:read(file).replace("type: 'relics', factors: []","type: 'relics'")}).some(i=>i.message.includes('必須')));
});
function validate(overrides = {}) {
  const program = programFor(root, overrides);
  const models = [conversationFile, battleFile, 'src/data/characterPortraits.ts'].map(file => analyze(program, root, file));
  return [...models.flatMap(model => model.issues), ...validateEventModels(root, ...models, analyze(program, root, statusFile))];
}

test('normal defeat status applications reference persistent player statuses with positive stacks', () => {
  assert.deepEqual(referenceFieldRule('effect', 'CONVERSATION_EVENTS'), ['statuses', 'key']);
  assert.equal(numericPolicy('stacks', { declaration: 'CONVERSATION_EVENTS' }).min, 1);
  const draft = (id, count, mark = false) => validate({ [conversationFile]: read(conversationFile).replace(/defeatStatuses: \[[^\]]*\]/,
    "defeatStatuses: [{ effect: '" + id + "', stacks: " + count + (mark ? ", defeatMark: true" : "") + " }]") });
  assert.deepEqual(draft('TurnedOn', 1), []);
  assert.deepEqual(draft('Horny', 1, true), []);
  assert.ok(draft('TurnedOn', 1, true).length);
  assert.ok(draft('Horny', 2, true).length);
  assert.ok(draft('CSensitivityLv6', 1).some(i => i.message.includes('敗北刻印')));
  assert.ok(draft('VSensitivityLv1', 2).some(i => i.message.includes('敗北刻印')));
  assert.ok(validate({ [conversationFile]: read(conversationFile).replace(/defeatStatuses: \[[^\]]*\]/, 'defeatStatuses: []') })
    .some(i => i.message.includes('defeatFlavor')));
  assert.ok(draft('Charm', 0).some(i => i.message.includes('正の整数')));
  assert.ok(draft('Charm', 1).some(i => i.message.includes('remain')));
});

test('event data allows omitted assets and editable page arrays', () => {
  assert.deepEqual(validate(), []);
  assert.deepEqual(validate({ [conversationFile]: read(conversationFile).replace("portrait: ''", "portrait: 'Succubus_normal_idle_1.png'") }), []);
  assert.deepEqual(validate({ [conversationFile]: read(conversationFile).replace("portrait: ''", "portrait: 'Succubus_Death_1'") }), []);
});

test('unknown dialogue IDs, empty encounters and invalid turn numbers are rejected', () => {
  const source = read(battleFile).replace("conversationId: 'prologueTurn3'", "conversationId: 'missing'")
    .replace(/enemyIds: \[[^\]]*\]/, 'enemyIds: []').replace('turn: 3', 'turn: 0.5');
  const issues = validate({ [battleFile]: source });
  for (const text of ['会話ID', 'enemyIds', 'turn']) assert.ok(issues.some(issue => issue.message.includes(text)), text);
});

test('unregistered portraits, missing backgrounds and empty dialogue bodies are rejected', () => {
  const source = read(conversationFile).replace("portrait: ''", "portrait: 'missing.png'")
    .replace("background: ''", "background: '../outside.png'").replace("l('Placeholder text 1', '仮テキスト1')", "l('', '')");
  const issues = validate({ [conversationFile]: source });
  for (const text of ['立ち絵', '背景画像', '空欄']) assert.ok(issues.some(issue => issue.message.includes(text)), text);
});

test('event gallery metadata rejects unknown conversations and categories', () => {
  const source = read(conversationFile)
    .replace('  prologueBeforeBattle: {', '  missingConversation: {')
    .replace("category: 'prologue', gallery", "category: 'sideStory', gallery");
  const issues = validate({ [conversationFile]: source });
  for (const text of ['会話ID', 'イベント区分']) assert.ok(issues.some(issue => issue.message.includes(text)), text);
});
test('restriction settings validate ranges while the reserved empty narration remains valid', () => {
  const source = read(statusFile);
  assert.deepEqual(analyze(programFor(root), root, statusFile).issues, []);
  const invalid = source.replace('turnStartEnergy: 1', 'turnStartEnergy: -1').replace('receivedEpDamage: 1', 'receivedEpDamage: -1')
    .replace('removeAboveHpRatio: 0.25', 'removeAboveHpRatio: 2').replace('hpDrainProgress: { count: 2', 'hpDrainProgress: { count: 0');
  const issues = analyze(programFor(root, { [statusFile]: invalid }), root, statusFile).issues;
  for (const suffix of ['.turnStartEnergy', '.receivedEpDamage', '.removeAboveHpRatio', '.hpDrainProgress.count']) assert.ok(issues.some(issue => issue.path.endsWith(suffix)), suffix);
});

test('intro, battle start and conditional defeat dialogues reject unregistered conversation references', () => {
  const source = read(battleFile).replace("introConversationId: 'prologueBeforeBattle'", "introConversationId: 'missingIntro'").replace("conversationId: 'prologueDefeat1'", "conversationId: 'missingDefeat'")
    .replace("battleStartConversationId: 'prologueTurn1'", "battleStartConversationId: 'missingBattleStart'");
  const issues = validate({ [battleFile]: source });
  for (const id of ['missingIntro', 'missingDefeat', 'missingBattleStart']) assert.ok(issues.some(issue => issue.message.includes(id)), id);
});

test('conversation background darkness is editable and bounded from zero to one', () => {
  assert.deepEqual(validate(), []);
  assert.deepEqual(numericPolicy('backgroundDimDelayMs'),{step:1,min:0,integer:true});
  const invalid=read(conversationFile).replace('backgroundDim: 0.6','backgroundDim: 0.6, backgroundDimDelayMs: -1');
  assert.ok(validate({[conversationFile]:invalid}).some(issue=>issue.message.includes('backgroundDimDelayMs')));
  for (const value of [-0.1, 1.1]) {
    const source = read(conversationFile).replace('backgroundDim: 0.6', 'backgroundDim: ' + value);
    assert.ok(validate({ [conversationFile]: source }).some(issue => issue.message.includes('backgroundDim')));
  }
});

test('conversation page turn conditions are optional, editable and validate inclusive bounds', () => {
  const model = analyze(programFor(root), root, conversationFile);
  const properties = Object.values(model.schemas).flatMap(s => s.properties ?? []);
  for (const key of ['showWhen', 'minBattleTurn', 'maxBattleTurn']) assert.ok(properties.some(p => p.name === key && p.optional), key);
  for (const key of ['minBattleTurn', 'maxBattleTurn']) assert.deepEqual(numericPolicy(key), { step: 1, min: 0, integer: true });
  const source = read(conversationFile);
  for (const condition of ['minBattleTurn: 0, maxBattleTurn: 2', 'minBattleTurn: 3, maxBattleTurn: 3', 'maxBattleTurn: 2', '']) {
    assert.deepEqual(validate({ [conversationFile]: source.replace('minBattleTurn: 3', condition) }), []);
  }
  for (const condition of ['minBattleTurn: -1', 'maxBattleTurn: 1.5', 'minBattleTurn: 3, maxBattleTurn: 2']) {
    assert.ok(validate({ [conversationFile]: source.replace('minBattleTurn: 3', condition) }).some(i => i.message.includes('showWhen')), condition);
  }
});


test('before-draw cardIds is optional in the editor and dialogue-only definitions validate', () => {
  const program = programFor(root);
  const model = analyze(program, root, battleFile);
  const field = Object.values(model.schemas).flatMap(s => s.properties ?? []).find(p => p.name === 'cardIds');
  assert.ok(field?.optional);
  const source = read(battleFile).replace(/, cardIds: \['seduction'\]/g, '');
  const draft = analyze(programFor(root, { [battleFile]: source }), root, battleFile);
  assert.deepEqual(draft.issues, []);
});

test('conversation smog is optional and has no asset or sound dependencies', () => {
  const model = analyze(programFor(root), root, conversationFile);
  const field = Object.values(model.schemas).flatMap(s => s.properties ?? []).find(p => p.name === 'smog');
  assert.ok(field?.optional);
  assert.deepEqual(validate({[conversationFile]: read(conversationFile).replace("smog: true, se: ['tvNoise']", "smog: false")}), []);
});

test('conversation sounds reference SE_FILES and require a positive cap only when specified', () => {
  assert.deepEqual(referenceFieldRule('se','CONVERSATIONS'), ['soundEffects','key']);
  assert.deepEqual(numericPolicy('seDurationMs'), {step:1,min:1,integer:true});
  const source = read(conversationFile);
  for (const invalid of ['seDurationMs: 0','seDurationMs: 1.5','se: [], seDurationMs: 3000']) {
    const updated = source.replace("se: ['footsteps', 'walk'], seDurationMs: 3000", invalid);
    assert.ok(validate({[conversationFile]:updated}).some(i => i.message.includes('seDurationMs')));
  }
});

test('background shake timing is optional, independent and nonnegative', () => {
  const source = read(conversationFile);
  for (const key of ['shakeStartMs', 'shakeDurationMs']) assert.deepEqual(numericPolicy(key), {step:1,min:0});
  const flash = /backgroundTransition: \{ type: 'flash',[^}]*\}/;
  const draft = source.replace(flash, "backgroundTransition: { type: 'cut', shakeDurationMs: 500 }")
    .replace(flash, "backgroundTransition: { type: 'flash', duration: 800 }")
    .replace(flash, "backgroundTransition: { type: 'flash', shakeStartMs: -1, shakeDurationMs: -1 }");
  assert.deepEqual(validate({ [conversationFile]: draft }).map(i=>i.message.split('は')[0]).sort(),
    ['backgroundTransition.shakeDurationMs', 'backgroundTransition.shakeStartMs']);
});

test('conversation voice controls round-trip typed pages and reject stale clips and negative offsets',async()=>{
  const tracks=await conversationVoiceCatalog(root);
  const files=Object.keys(tracks), file=files.find(f=>tracks[f].peaks.some(p=>p.climax));
  const {start,end}=tracks[file].peaks.find(p=>p.climax);
  const other=files.find(f=>f!==file&&tracks[f].ends.length);
  const last=tracks[other].ends[0];
  const ending={file:other,start:last.start,end:last.end};
  const clip={file,start,end,kind:'peaks',delayMs:125,coreOnly:true,ending};
  const config={baseVoice:files.find(f=>tracks[f].starts.length),voiceClips:[clip,{file:files.find(f=>tracks[f].starts.length),kind:'base',count:3}],se:['walk',{sound:'cellStep',delayMs:525}],heartbeat:{tone:'blackLove',intervalMs:160}};
  function first(drafts={}){
    const m=analyze(programFor(root,drafts),root,conversationFile);
    return m.declarations.find(d=>d.name==='CONVERSATIONS').node.entries[0].node.items[0];
  }
  const source=read(conversationFile), page=first();
  const draft=()=>({[conversationFile]:source.slice(0,page.start)+patchFields(page,config)+source.slice(page.end)});
  assert.deepEqual(validate(draft()),[]);
  const values=readPage(first(draft()));
  for(const key of Object.keys(config))assert.deepEqual(values[key],config[key]);
  clip.delayMs=-1;clip.start++;ending.end++;
  config.voiceClips[1].count=0;config.se[1].delayMs=-2;
  const issues=validate(draft());
  for(const key of ['開始時刻','登録区間','絶頂終了区間','区間数','効果音の開始時刻'])assert.ok(issues.some(i=>i.message.includes(key)),key);
});
