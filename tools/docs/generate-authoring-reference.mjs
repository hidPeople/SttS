import fs from 'node:fs';
import path from 'node:path';

import { fileURLToPath } from 'node:url';
import ts from 'typescript';


// This never edits game data.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.join(root, 'docs/ai-authoring');
const check = process.argv.includes('--check');
const read = p => fs.readFileSync(path.join(root, p), 'utf8').replace(/\r\n/g, '\n');

const files = new Map();
function source(p) {
  if (!files.has(p)) files.set(p, ts.createSourceFile(p, read(p), ts.ScriptTarget.Latest, true));
  return files.get(p);
}
function declaration(p, name) {
  for (const st of source(p).statements) {
    if (st.name?.getText() === name) return st;
    if (ts.isVariableStatement(st)) {
      const d = st.declarationList.declarations.find(d => d.name.getText() === name);
      if (d) return d;
    }
  }
  throw new Error(`Missing declaration: ${p} ${name}`);
}
function unwrap(n) {
  while (ts.isAsExpression(n) || ts.isParenthesizedExpression(n) || ts.isSatisfiesExpression(n)) n = n.expression;
  return n;
}
function object(n) {
  n = unwrap(n);
  if (ts.isIdentifier(n)) return object(declaration(n.getSourceFile().fileName, n.text).initializer);
  if (ts.isCallExpression(n) && /^define/.test(n.expression.getText())) n = unwrap(n.arguments[0]);
  if (!ts.isObjectLiteralExpression(n)) throw new Error(`Expected object: ${n.getText().slice(0, 80)}`);
  return n;
}
const propName = p => p.name && (ts.isStringLiteral(p.name) ? p.name.text : p.name.getText());
function prop(n, key) {
  for (const p of [...object(n).properties].reverse()) {
    if (propName(p) === key) return p.initializer;
    if (ts.isSpreadAssignment(p)) {
      const inherited = prop(p.expression, key);
      if (inherited) return inherited;
    }
  }
}

// Keep the previous filenames so existing attachment lists and handoff scripts still work.
const references = [
  ['共通', '複合状態と判定条件', 'data/playerStates', 'PLAYER_STATE_CONDITIONS PlayerStateDefinition'],
  ['共通', '状態ID・対象・効果・感度の生成', 'data/statuses', 'StatusEffect STATUS_DESCRIPTIONS defineSensitivityStatuses'],
  ['共通', 'プレイヤーの初期設定', 'data/player', 'PLAYER_DEFINITION'],
  ['共通', '部位の表記と置換', 'data/bodyParts', 'BODY_PART_TOKENS BODY_PART_STAT_PART BODY_PART_DEFAULT_NAMES BODY_PART_NAMES'],
  ['共通', '日英の形式', 'models/localization', 'LocalizedText'],
  ['共通', '条件の入力と演算子', 'models/types', 'ConditionDefinition ConditionKind ConditionOperator ConditionTarget'],
  ['共通', '条件の評価・対象の補完', 'models/conditions', 'evaluateConditions conditionTarget playerStateValues'],
  ['戦闘', 'イベント・入力形式', 'models/types', 'FLAVOR_EVENTS BattleFlavorSet BattleFlavorEntry BattleFlavorVariant BattleFlavorLine BattleEventContext BattleLogKind'],
  ['戦闘', '効果の対象・発動時点', 'models/types', 'EffectDefinition EffectTarget EffectKind EFFECT_TIMINGS EP_DAMAGE_PARTS StatusTriggerDefinition RelicTriggerDefinition'],
  ['戦闘', '入力型と組み立て', 'data/effectBuilders', 'CardDefinitionInput EnemyIntentInput RelicDefinitionInput condition effect defineCard defineEnemyIntent defineRelic'],
  ['戦闘', 'カードと固有の台詞', 'data/cards', 'CARD_DEFINITIONS'],
  ['戦闘', '敵・特性別の反応', 'data/enemies', 'ENEMY_DEFINITIONS ENEMY_TRAIT_REACTIONS'],
  ['戦闘', 'レリック', 'data/relics', 'RELIC_DEFINITIONS'],
  ['戦闘', '共通の台詞と描写', 'data/flavorCatalog', 'GLOBAL_FLAVORS globalFlavorEntries'],
  ['戦闘', '吹き出しの判定順・候補', 'data/reactions', 'REACTION_ROUTES REACTION_TABLES REACTION_UI SILENT_REACTION NO_SPEECH'],
  ['戦闘', '吹き出しの抽選', 'models/reactions', 'reactionFlags reactionOptions chooseReaction headTouchBubble'],
  ['戦闘', '発火箇所と置換値', 'scenes/BattleScene', 'BattleScene.addFlavorEvent BattleScene.addGlobalFlavorEvent BattleScene.flavorReplacements'],
  ['会話', 'シナリオとイベントへの接続', 'data/conversations', 'CONVERSATIONS CONVERSATION_EVENTS DEFEAT_CONVERSATIONS'],
  ['会話', 'ページ・条件・区間の入力', 'data/conversations', 'ConversationPage ConversationPageCondition ConversationEventMetadata ConversationVoiceRange ConversationVoiceClip ConversationBaseCut'],
  ['会話', 'マップの到着・選択後・脇道見送り', 'data/map', 'MAP_STAGES MAP_EVENTS MAP_SIDES MapEvent MapOption'],
  ['会話', '戦闘の分岐と呼び出し', 'data/eventBattles', 'EVENT_BATTLES EventBattleDefinition'],
  ['会話', '画面の切り替えと演出', 'data/conversationTransitions', 'ConversationBackgroundTransition ConversationHeartbeat ConversationMotion ConversationTint CONVERSATION_TRANSITIONS'],
  ['会話', '曲と再生場面', 'data/bgm', 'BGM_TRACKS BGM_BINDINGS'],
  ['会話', '音声と登録区間', 'data/voices', 'VOICE_TRACKS'],
  ['会話', '効果音', 'data/soundEffects', 'SE_FILES'],
];
function verify(file, key) {
  const [name, ...parts] = key.split('.');
  let node = declaration(file, name);
  for (const part of parts) {
    node = ts.isClassDeclaration(node) ? node.members.find(m => propName(m) === part) : prop(node.initializer ?? node, part);
    if (!node) throw Error('Missing reference: ' + file + ' ' + key);
  }
}
const sourceLink = file => '['+file+'](../../'+file+')';
let ref = '# 定義と実装を探す\n\n対象の実ファイルを開き、右欄の名前を検索します。複合状態はキーの anyOf などを、個別データは登録IDの項目を確認します。\n';
for (const section of new Set(references.map(r=>r[0]))) {
  ref += '\n## '+section+'\n\n| 確認する内容 | 実ファイル | 定義・関数 |\n| --- | --- | --- |\n';
  for (const [group, label, stem, keys] of references) {
    if (section !== group) continue;
    const file = 'src/'+stem+'.ts';
    for (const key of keys.split(' ')) verify(file, key);
    ref += '| '+label+' | '+sourceLink(file)+' | '+keys.split(' ').map(k=>'`'+k+'`').join('、')+' |\n';
  }
}
const manuals = ['effects','events','map','combatants','cards','assets','presentation','editor','audio'];
let manual = '# 設定マニュアルの参照先\n\n目的に合う章を開き、登録キーや型は [定義の索引](02-current-reference.md) から確認します。\n\n';
for (const name of manuals) {
  const file = 'docs/manual/'+name+'.md';
  const title = read(file).match(/^# (.+)$/m)?.[1];
  if (!title) throw Error('Missing manual: '+file);
  manual += '- ['+title+'](../manual/'+name+'.md)  `'+file+'`\n';
}
const outputs = {'02-current-reference.md':ref, '03-manual-snapshot.md':manual};
for (const [guide,file,key] of [
  ['04-flavor-guide.md','src/data/cards.ts','CARD_DEFINITIONS.seduction.flavors'],
  ['05-conversation-guide.md','src/data/conversations.ts','CONVERSATIONS.prologueAfterBattle'],
]) {
  verify(file, key);
  const original=read('docs/ai-authoring/'+guide);
  const marker=/<!-- official-example:start -->[\s\S]*?<!-- official-example:end -->/;
  if (!marker.test(original)) throw Error('Missing example link in '+guide);
  outputs[guide]=original.replace(marker, '<!-- official-example:start -->\n\n## 現行の記載例\n\n'+sourceLink(file)+' の `'+key+'` を開き、日英の本文・条件・並び順を確認してください。新規作成時の表記は共通設定とこのガイドに従います。\n\n<!-- official-example:end -->');
}
for (const [name, content] of Object.entries(outputs)) {
  const destination = path.join(outDir, name);
  if (check) {
    if (!fs.existsSync(destination) || fs.readFileSync(destination, 'utf8').replace(/\r\n/g, '\n') !== content) throw new Error(`Stale authoring reference: ${name}`);
  } else {
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(destination, content, 'utf8');
  }
  console.log(`${check ? 'OK' : 'Wrote'} ${path.relative(root, destination)}`);
}
