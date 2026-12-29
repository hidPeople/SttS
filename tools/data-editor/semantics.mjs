import { objectSource } from './public/source-format.js';
// Editor-only rules audited against BattleScene.executeEffect and models/conditions.ts.
export const unwrap = n => n?.kind === 'wrap' ? unwrap(n.inner) : n;
export function fieldsOf(node) {
  node = unwrap(node);
  if (node?.kind === 'object') return Object.fromEntries(node.entries.filter(e => e.key).map(e => [e.key, e.node]));
  if (node?.kind === 'call' && node.parameters.some(p => p.name === 'kind')) {
    const fields = {};
    node.args.forEach((arg, i) => { const key = node.parameters[i]?.name; if (key === 'options') Object.assign(fields, fieldsOf(arg)); else if (key) fields[key] = arg; });
    return fields;
  }
  return {};
}
export const playerOnlyEffects = ['repeatSequence', 'epHold', 'epReserveGain', 'inspectDeck', 'exhaustHandDraw', 'removeGeneratedCards', 'transformGeneratedCards', 'chooseEffect', 'discardHand', 'setEpReserveRatio', 'setEpReserve', 'setEp', 'setEpRatio', 'retainBlock', 'epReserveHeal'];
export const presenceConditions = ['status', 'relic', 'enemyTrait', 'bodyPartStatus', 'activeCardSelfEpPart', 'playerState'];
export function requirements(node, schemas, context = {}) {
  const f = fieldsOf(node), value = key => unwrap(f[key])?.value;
  const name = schemas[node.schema]?.name ?? '';
  const effect = node.callee === 'effect' || name === 'EffectDefinition';
  const condition = node.callee === 'condition' || name === 'ConditionDefinition';
  const required = [];
  if (f.guaranteedWhen) required.push('chance');
  if (effect) {
    if (value('chancePerStack') === true) required.push('chance');
    if (value('kind') === 'repeatSequence') required.push('sequence');
    if (value('kind') === 'status') required.push(f.statusGroup ? 'statusGroup' : 'status');
    if (['addCardToHand', 'transformGeneratedCards'].includes(value('kind'))) required.push('cardId');
    if (value('kind') === 'inspectDeck') required.push('takeCount');
    if (value('kind') === 'chooseEffect') required.push('choices', 'textId');
    if (value('kind') === 'clearConnections') required.push('connectionParts');
    if (value('kind') === 'removeStatus' && !context.statusOwner && !f.statusGroup) required.push('status');
  }
  if (condition) {
    if (value('kind') === 'status') required.push(f.statuses ? 'statuses' : 'status');
    if (value('kind') === 'relic') required.push(f.relicIds ? 'relicIds' : 'relicId');
    if (value('kind') === 'enemyTrait') required.push(f.enemyTraits ? 'enemyTraits' : 'enemyTrait');
    if (['bodyPartStatus','activeCardSelfEpPart'].includes(value('kind'))) required.push('parts');
    if (value('kind') === 'playerState') required.push('playerState');
    if (value('kind') === 'flavorValue') required.push('valueKey');
    if (value('operator') !== undefined && !['has', 'notHas'].includes(value('operator'))) required.push('value');
  }
  if (value('anchor') === 'card') required.push('cardId');
  if (f.chanceBonusStatus || f.chanceBonusPerStack) {
    required.push('chanceBonusStatus', 'chanceBonusPerStack');
    required.push('chance');
  }
  return { fields: f, required, effect, condition };
}
function schemaFor(model, n) {
  let s = model.schemas[n.schema] ?? {};
  if (s.kind === 'union') {
    const matches = s.variants.map(id => model.schemas[id]).filter(s => s.kind === n.kind);
    s = matches.find(s => s.kind !== 'object' || n.entries.every(e => !e.key || s.index || s.properties?.some(p => p.name === e.key))) ?? matches[0] ?? s;
  }
  return s;
}
export function inspectModel(model) {
  const issues = [], visited = new Set();
  const issue = (n, path, message) => issues.push({ file: model.file, line: model.source.slice(0, n.start).split('\n').length, start: n.start, path, code: 'CONFIG', message: `${path}: ${message}` });
  function visit(n, path, required = false, context = {}) {
    if (!n || visited.has(n.start)) return;
    visited.add(n.start);
    const s = schemaFor(model, n);
    // This event deliberately reserves an empty localized narration for later writing.
    const reservedNarration = /\.flavors\.status\.epDamageOverridden\[\d+\]\.text\.(en|ja)$/.test(path);
    if (required && n.kind === 'string' && !n.value.trim() && !reservedNarration) issue(n, path, '必須の入力が空欄です。');
    if (required && n.source === 'undefined') issue(n, path, '必須項目が未設定です。');
    if (n.kind === 'wrap') { visited.delete(n.start); visit(n.inner, path, required, context); return; }
    const rule = requirements(n, model.schemas, context);
    n.logicalRequired = rule.required;
    if (n.kind === 'call' && rule.required.length) {
      const optionsIndex = n.parameters.findIndex(p => p.name === 'options');
      if (n.args[optionsIndex]) n.args[optionsIndex].requiredByLogic = true;
    }
    for (const key of rule.required) {
      const child = rule.fields[key];
      if (!child) issue(n, `${path}.${key}`, '選択した動作に必要な項目がありません。');
      else {
        child.requiredByLogic = true;
        if (child.kind === 'array' && !child.items.length) issue(child, `${path}.${key}`, '少なくとも1件を選択してください。');
      }
    }
    for (const key of ['kind', 'operator', 'chanceBonusStatus', 'chanceBonusPerStack', 'chancePerStack']) if (rule.fields[key] && (rule.effect || rule.condition || rule.required.length)) rule.fields[key].ensureOwner = n.start;
    const val = key => unwrap(rule.fields[key])?.value;
    if (path.endsWith('.edging') && n.kind === 'object') {
      for (const key of ['releases', 'cardHolds', 'transformChance', 'holdChance']) {
        const field = rule.fields[key], value = val(key);
        if (!field || typeof value !== 'number') continue;
        if (key.endsWith('Chance')) {
          if (value < 0 || value > 1) issue(field, path + '.' + key, '確率は0～1で指定してください。');
        } else if (!Number.isInteger(value) || value < 1) issue(field, path + '.' + key, '回数は1以上の整数で指定してください。');
      }
    }
    // Builder templates forward expressions. Validate only concrete effect/target values.
    if (rule.effect && rule.fields.damageEffectPart &&
        ((val('kind') != null && val('kind') !== 'hpDamage') || (val('target') != null && val('target') !== 'player'))) {
      issue(rule.fields.damageEffectPart, path + '.damageEffectPart', '部位を指定できるのはプレイヤーへのダメージ演出です。');
    }
    if (rule.effect && val('kind') === 'status' && rule.fields.statusGroup) {
      if (rule.fields.status || rule.fields.stacks) issue(n, path + '.statusGroup', '段階上昇には status と stacks を指定せず、amount に上昇量を指定してください。');
      if (!Number.isInteger(val('amount')) || val('amount') < 1) issue(n, path + '.amount', '上昇量は正の整数です。');
    }
    if (rule.effect && val('kind') === 'epHold') {
      if (val('amount') !== 1) issue(n, path + '.amount', 'イキ我慢の付与量は1です。');
      if (rule.fields.times && val('times') !== 1) issue(n, path + '.times', 'イキ我慢の待機回数は重複しません。');
      for (const key of ['percentOf', 'randomAmount', 'perStack']) if (rule.fields[key]) issue(n, path + '.' + key, 'イキ我慢の付与量は固定です。');
    }
    if (rule.effect && ['repeatSequence', 'blockToHpDamage', 'epReserveGain'].includes(val('kind'))) {
      const kind = val('kind'), amount = val('amount');
      if (!Number.isFinite(amount) || amount <= 0) issue(n, path + '.amount', '正の数値を指定してください。');
      if (kind === 'repeatSequence' && !Number.isInteger(amount)) issue(n, path + '.amount', '繰り返し上限は正の整数です。');
      if (kind === 'blockToHpDamage' && amount > 1) issue(n, path + '.amount', 'ブロック消費割合は0より大きく1以下です。');
      if (kind === 'blockToHpDamage' && !['selectedEnemy', 'allEnemies', 'triggerEnemy'].includes(val('target'))) issue(n, path + '.target', '敵を対象にしてください。');
      if (['repeatSequence', 'blockToHpDamage'].includes(kind)) {
        for (const key of ['chance', 'chancePerStack', 'chanceBonusStatus', 'chanceBonusPerStack', 'perStack', 'percentOf', 'randomAmount']) if (rule.fields[key]) issue(n, path + '.' + key, 'この効果では使用しません。子効果側に設定してください。');
        if (rule.fields.times && val('times') !== 1) issue(n, path + '.times', 'この効果のtimesは1です。繰り返し上限はamountで指定してください。');
      }
      if (kind === 'repeatSequence') {
        if (rule.fields.targetConditions) issue(n, path + '.targetConditions', '対象条件はsequence内の子効果に設定してください。');
        const cost = fieldsOf(rule.fields.statusCost);
        if (rule.fields.statusCost && (!Number.isInteger(unwrap(cost.amount)?.value) || unwrap(cost.amount)?.value <= 0)) issue(n, path + '.statusCost.amount', '消費数は正の整数です。');
        const children = unwrap(rule.fields.sequence)?.items ?? [];
        if (children.some(child => unwrap(fieldsOf(child).kind)?.value === 'repeatSequence')) issue(n, path + '.sequence', '繰り返し処理は入れ子にできません。');
      }
      if (rule.fields.hpCost && (!Number.isFinite(val('hpCost')) || val('hpCost') < 0)) issue(n, path + '.hpCost', '0以上を指定してください。');
    }
    if (rule.effect && ['inspectDeck', 'exhaustHandDraw', 'removeGeneratedCards', 'transformGeneratedCards', 'chooseEffect', 'clearConnections'].includes(val('kind'))) {
      if (val('kind') === 'inspectDeck') {
        if (!Number.isInteger(val('amount')) || val('amount') < 1 || val('amount') > 10) issue(n, path + '.amount', '閲覧枚数は1〜10の整数にしてください。');
        if (!Number.isInteger(val('takeCount')) || val('takeCount') < 1 || val('takeCount') > val('amount')) issue(n, path + '.takeCount', '手札取得枚数は1〜閲覧枚数の整数にしてください。');
      } else if (val('amount') !== 0) issue(n, path + '.amount', 'この効果のamountは0です。');
      for (const key of ['chance', 'perStack', 'percentOf', 'randomAmount']) if (rule.fields[key]) issue(n, path + '.' + key, 'この効果では使用しません。');
      if (rule.fields.times && val('times') !== 1) issue(n, path + '.times', 'この効果の実行回数は1です。');
      if (val('kind') === 'chooseEffect') {
        if (rule.fields.growthUses && (!Number.isInteger(val('growthUses')) || val('growthUses') < 0)) issue(n, path + '.growthUses', '成長回数は0以上の整数です。');
        const choices = unwrap(rule.fields.choices)?.items ?? [];
        if (choices.length < 2 || choices.length > 3) issue(n, path + '.choices', '選択肢は2〜3件にしてください。');
        for (const choice of choices) {
          const fields = fieldsOf(choice);
          if (!['drawCards', 'block', 'energyGain'].includes(unwrap(fields.kind)?.value) || unwrap(fields.target)?.value !== 'player') issue(choice, path + '.choices', '選択肢はplayer対象のdrawCards・block・energyGainです。');
        }
      }
      if (val('kind') === 'clearConnections' && !['selectedEnemy', 'allEnemies', 'triggerEnemy'].includes(val('target'))) issue(n, path + '.target', '接続解除は敵を対象にしてください。');
    }
    const numericCondition = ['cardsPlayedThisTurn', 'intentUsageCount', 'playerOrgasmsThisBattle', 'aliveEnemyCount', 'hp', 'hpPercent', 'ep', 'epPercent', 'block', ...presenceConditions].includes(val('kind'));
    const booleanCondition = ['isPlayerTurn', 'purgeCausedOrgasm', 'purgeWillCauseOrgasm', 'enemyHasBindingAction', 'enemyHasEIntents', 'enemyOrgasmAftershocks', 'hasEp'].includes(val('kind'));
    if (rule.condition && rule.fields.value?.value !== undefined && !['has', 'notHas'].includes(val('operator'))) {
      if (numericCondition && typeof val('value') !== 'number') issue(rule.fields.value, `${path}.value`, 'この条件の比較値には数値が必要です。');
      if (booleanCondition && typeof val('value') !== 'boolean') issue(rule.fields.value, `${path}.value`, 'この条件の比較値には真偽値が必要です。');
      if (booleanCondition && !['eq', 'notEq'].includes(val('operator'))) issue(n, `${path}.operator`, '真偽値の条件には一致／不一致を選択してください。');
    }
    if (rule.condition && val('kind') === 'activeCardSelfEpPart' && !['has','notHas'].includes(val('operator'))) issue(n, path, '使用中カードの自身が快感を受ける部位には有／無を選択してください。');
    if (rule.condition && ['has', 'notHas'].includes(val('operator')) && !presenceConditions.includes(val('kind'))) issue(n, path, 'この条件には有／無を使用できません。比較演算子を選択してください。');
    if (rule.condition && val('kind') === 'bodyPartStatus' && rule.fields.bodyPartStatusKinds?.kind === 'array' && !rule.fields.bodyPartStatusKinds.items.length) issue(rule.fields.bodyPartStatusKinds, `${path}.bodyPartStatusKinds`, '確認する状態種別を1件以上選択するか、項目を削除して両方を確認してください。');
    if (rule.effect && playerOnlyEffects.includes(val('kind')) && val('target') && val('target') !== 'player' && !(val('target') === 'self' && context.actor !== 'enemy')) issue(n, `${path}.target`, 'この効果はプレイヤー対象でのみ実行されます。');
    if (rule.effect && val('kind') === 'hpDrain' && (val('target') === 'player' || val('target') === 'self' && context.actor === 'player')) issue(n, `${path}.target`, 'HP吸収は敵を対象にしてください。');
    if (n.kind === 'object') {
      if (!(context.template && s.name?.startsWith('Record<')) && !n.entries.some(e => !e.key)) for (const p of s.properties ?? []) if (!p.optional && !n.entries.some(e => e.key === p.name)) issue(n, `${path}.${p.name}`, '型定義の必須項目がありません。');
      const map = fieldsOf(n);
      if (s.name === 'CardCategoryRestriction' && unwrap(map.categories)?.kind === 'array' && !unwrap(map.categories).items.length) issue(n, path + '.categories', '制限するカード属性を1件以上指定してください。');
      if (s.name === 'EnemyIntentOverride' && unwrap(map.pool)?.kind === 'string' && !unwrap(map.pool).value.trim()) issue(n, path + '.pool', '行動テーブルのキーを指定してください。');
      if (map.additionalIntentPools) {
        for (const key of Object.keys(fieldsOf(map.additionalIntentPools))) {
          if (['normal', 'forced', 'e', 'b'].includes(key) || key.includes(':')) issue(n, path + '.additionalIntentPools.' + key, '既存の行動キーと区別できる名前を指定してください。');
        }
      }
      if (['StatusDefinition', 'StatusDefinitionInput'].includes(s.name) && map.epRetaliation) {
        const counter = fieldsOf(map.epRetaliation);
        for (const key of ['amount', 'selfAmount']) {
          const amount = unwrap(counter[key])?.value;
          if (!Number.isFinite(amount) || amount < 0) issue(n, path + '.epRetaliation.' + key, '0以上の基本快感値を指定してください。');
        }
      }
      if (unwrap(map.connection)?.kind === 'object') {
        const parts = unwrap(fieldsOf(map.connection).parts)?.items ?? [];
        if (!parts.length) issue(n, path + '.connection.parts', '接続部位を1件以上選択してください。');
      }
      if (unwrap(map.targetOccupancy)?.kind === 'object') {
        const fields = fieldsOf(map.targetOccupancy);
        for (const key of ['parts', 'kinds']) {
          const items = unwrap(fields[key])?.items ?? [];
          if (!items.length) issue(n, path + '.targetOccupancy.' + key, '対象制限の部位・占有種別をそれぞれ1件以上選択してください。');
          const values = items.map(item => unwrap(item)?.value);
          if (new Set(values).size !== values.length) issue(n, path + '.targetOccupancy.' + key, '同じ項目を重複して指定しないでください。');
        }
      }
      if (s.name === 'RelicComboRules') {
        const every = unwrap(fieldsOf(map.discardAttack).every)?.value;
        if (map.discardAttack && (!Number.isInteger(every) || every <= 0)) issue(n, path + '.discardAttack.every', '集計枚数は正の整数です。');
        const retain = unwrap(map.retainAtTurnEnd)?.value;
        if (map.retainAtTurnEnd && !Number.isInteger(retain)) issue(n, path + '.retainAtTurnEnd', '保持枚数は0以上の整数です。');
        for (const key of ['overhealBlockRatio', 'selfOnlyEpDamage', 'generatedExhaustDamage', 'retainAtTurnEnd']) {
          const value = unwrap(map[key])?.value;
          if (map[key] && (!Number.isFinite(value) || value < 0)) issue(n, path + '.' + key, '0以上を指定してください。');
        }
      }

      if (map.effects && map.categories) {
        const effectNodes = unwrap(map.effects)?.items ?? [];
        const effects = effectNodes.map(e => fieldsOf(e));
        const val = (e, key) => unwrap(e[key])?.value;
        const ids = effects.map(e=>val(e,'textId')).filter(Boolean);
        if (new Set(ids).size !== ids.length) issue(n, path + '.effects', 'textIdはカード内で一意にしてください。');
        if (ids.some(id => !/^[^\s.{}]+$/.test(id))) issue(n, path + '.effects', 'textIdに空白・ピリオド・波括弧は使えません。');
        for (const section of unwrap(map.textOrder)?.items ?? []) if (section.value?.startsWith('effect.') && ids.filter(id => id === section.value.slice(7)).length !== 1) issue(section, path + '.textOrder', '並べ替え対象のtextIdが存在しないか重複しています。');
        const descriptionNode = unwrap(map.description);
        const textFields = descriptionNode?.kind === 'call' && ['l', 'text'].includes(descriptionNode.callee)
          ? Object.fromEntries(descriptionNode.args.map((arg, i) => [i, arg])) : fieldsOf(descriptionNode);
        for (const textNode of Object.values(textFields)) {
          const text = unwrap(textNode)?.value;
          if (typeof text !== 'string') continue;
          for (const [, token] of text.matchAll(/\{([^{}]+)\}/g)) {
            if (token === 'amount') issue(textNode, path + '.description', '{amount}だけでは対象が曖昧です。{selectedEnemy.hpDamage.amount}等を指定してください。');
            if (!token.includes('.')) continue;
            const [target, kind, field, extra] = token.split('.');
            const matches = effects.filter(e=>target==='effect' ? val(e,'textId')===kind : val(e,'target')===target && val(e,'kind')===kind);
            if (extra || matches.length !== 1 || !['amount','times','status','stacks','ratio','base','chance','text'].includes(field)) issue(textNode, path + '.description', '{' + token + '}の参照が存在しないか重複しています。対象・効果・値を確認し、同種効果はtextIdで区別してください。');
          }
        }
      }
      if (['StatusDefinition', 'StatusDefinitionInput'].includes(s.name)) {
        const label = unwrap(fieldsOf(map.visuals).appliedLabel);
        const parts = unwrap(map.epDamageParts);
        if (label?.value === 'connection' && (!parts || (parts.kind === 'array' && !['M', 'V', 'A'].includes(unwrap(parts.items[0])?.value)))) {
          issue(label, path + '.visuals.appliedLabel', 'connectionの表示にはepDamagePartsの先頭にM・V・Aのいずれかを指定してください。');
        }
        const growth = unwrap(map.epGrowthPerTurn);
        if (growth && (typeof growth.value !== 'number' || !Number.isFinite(growth.value) || growth.value < 1)) issue(growth, path + '.epGrowthPerTurn', '毎ターン倍率は1以上です。');
        for (const key of ['turnStartEnergy', 'receivedEpDamage']) {
          const value = unwrap(map[key]);
          if (value?.kind === 'number' && value.value < 0) issue(value, `${path}.${key}`, '0以上の数値にしてください。');
        }
        const ratio = unwrap(map.removeAboveHpRatio);
        if (ratio?.kind === 'number' && (ratio.value < 0 || ratio.value > 1)) issue(ratio, `${path}.removeAboveHpRatio`, '0以上1以下の割合にしてください。');
        const count = unwrap(fieldsOf(map.hpDrainProgress).count);
        if (count?.kind === 'number' && (!Number.isInteger(count.value) || count.value < 1)) issue(count, `${path}.hpDrainProgress.count`, '1以上の整数にしてください。');
      }
      if (['StatusDefinition', 'StatusDefinitionInput'].includes(s.name) && map.durationTurns) {
        const duration = unwrap(map.durationTurns);
        if (duration.kind === 'number' && (!Number.isInteger(duration.value) || duration.value < 1)) issue(duration, `${path}.durationTurns`, '持続ターン数は1以上の整数にしてください。');
        if (duration.value === 'stacks' && unwrap(map.singleStack)?.value) issue(duration, path + '.durationTurns', 'ターンを加算する場合、singleStackは併用できません。');
        if (unwrap(map.consumeEachTurn)?.value === 1) issue(n, path, 'durationTurnsでターンを管理する場合、consumeEachTurnは0にしてください。');
      }
      if (map.epDamageTakenMultiplierPerOrgasm) {
        const factor = unwrap(map.epDamageTakenMultiplierPerOrgasm);
        if (factor?.kind === 'number' && factor.value <= 0) issue(factor, path + '.epDamageTakenMultiplierPerOrgasm', '0より大きい倍率にしてください。');
      }
      if (map.orgasmInterval) {
        const interval = unwrap(map.orgasmInterval);
        if (interval.kind === 'number' && (!Number.isInteger(interval.value) || interval.value < 1)) issue(interval, path + '.orgasmInterval', '1以上の整数を指定してください。');
        if (unwrap(map.timing)?.value !== 'playerOrgasm') issue(n, path, 'orgasmIntervalはplayerOrgasm専用です。');
      }
      if (map.orgasmPhase) {
        if (unwrap(map.timing)?.value !== 'playerOrgasm') issue(n, path, 'orgasmPhaseはplayerOrgasm専用です。');
        for (const effect of unwrap(map.effects)?.items ?? []) {
          const f = fieldsOf(effect);
          if (unwrap(f.kind)?.value !== 'epDamage' || !['selectedEnemy', 'triggerEnemy', 'allEnemies'].includes(unwrap(f.target)?.value)) issue(effect, path + '.effects', 'damageフェーズは敵へのepDamage専用です。');
        }
      }
      if (map.statusConsumptionBonus) {
        for (const [status, node] of Object.entries(fieldsOf(map.statusConsumptionBonus))) {
          const value = unwrap(node);
          if (value.kind === 'number' && (!Number.isInteger(value.value) || value.value < 0)) issue(value, path + '.statusConsumptionBonus.' + status, '0以上の整数を指定してください。');
        }
      }
      // Template pass-throughs (input.idleOrgasmsRule) have no literal fields to validate.
      if (unwrap(map.idleOrgasmsRule)?.kind === 'object') {
        const idle = fieldsOf(map.idleOrgasmsRule);
        if (!!idle.status === !!idle.statusGroup) issue(n, path + '.idleOrgasmsRule', 'status または statusGroup のどちらか一方を指定してください。');
        for (const key of ['turns', 'stacks']) {
          const value = unwrap(idle[key]);
          if (value?.kind === 'number' && (!Number.isInteger(value.value) || value.value < 1)) issue(value, `${path}.idleOrgasmsRule.${key}`, '1以上の整数にしてください。');
        }
      }
      if (typeof map.min?.value === 'number' && typeof map.max?.value === 'number' && map.min.value > map.max.value) issue(n, path, '最小値が最大値を超えています。');
      for (const e of n.entries) {
        const p = s.properties?.find(p => p.name === e.key);
        visit(e.node, `${path}.${e.key ?? '展開参照'}`, p && !p.optional || e.node.requiredByLogic, { ...context, statusOwner: context.statusOwner || e.key === 'statusTriggers' });
      }
    }
    if (n.kind === 'call') {
      n.args.forEach((a, i) => {
        const p = n.parameters[i];
        visit(a, `${path}.${p?.name ?? i}`, p && !p.optional || a.requiredByLogic, context);
      });
    }
    if (n.kind === 'array') {
      if (!n.items.some(item => item.source.startsWith('...')) && n.items.length < (s.minLength ?? 0)) issue(n, path, `少なくとも${s.minLength}件必要です。`);
      n.items.forEach((a, i) => visit(a, `${path}[${i + 1}]`, true, context));
    }
    if (n.kind === 'number' && !Number.isFinite(n.value)) issue(n, path, '有限の数値を入力してください。');
  }
  for (const d of model.declarations.filter(d => !d.typeDefinition)) visit(d.node, d.name, true, { template: d.template, statusOwner: d.name === 'STATUS_DESCRIPTIONS' || d.template && model.file.endsWith('/statuses.ts'), actor: /enemies/.test(model.file) ? 'enemy' : /cards|relics/.test(model.file) ? 'player' : undefined });
  if (model.file === 'src/data/ui.ts') {
    const find = name => fieldsOf(model.declarations.find(d => d.name === name)?.node);
    const smoke = find('HAND_BACKGROUND');
    for (const key of ['backPlayerColor', 'backEnemyColor', 'frontPlayerColor', 'frontEnemyColor']) {
      const color = unwrap(smoke[key]);
      if (color?.kind === 'string' && !/^#[0-9a-f]{6}$/i.test(color.value))
        issue(color, 'HAND_BACKGROUND.' + key, '#RRGGBB形式で色を指定してください。');
    }
    const scales = unwrap(find('CARD_HOVER').scales);
    if (scales?.kind === 'array' && !scales.items.some(item => item.source.startsWith('...')) && scales.items.length !== 3)
      issue(scales, 'CARD_HOVER.scales', '小・中・大の倍率を3個指定してください。');
    const inspection = find('CARD_INSPECTION'), start = unwrap(inspection.progressStartMs), open = unwrap(inspection.openMs);
    if (start?.kind === 'number' && open?.kind === 'number' && open.value <= start.value)
      issue(open, 'CARD_INSPECTION.openMs', 'progressStartMsより大きい長押し時間を指定してください。');
    const ribbon = find('RIBBON_HUD');
    for (const key of ['hpColors', 'lowHpColors', 'epColors', 'reserveColors', 'blockColors', 'retainedBlockColors']) {
      const node = unwrap(ribbon[key]);
      if (node?.kind === 'array' && (node.items.length !== 3 || node.items.some(n => n.kind === 'string' && !/^#[0-9a-f]{6}$/i.test(n.value))))
        issue(node, `RIBBON_HUD.${key}`, '#RRGGBB形式の色を3個指定してください。');
    }
    for (const [group, keys] of Object.entries({playerDrain:['delay', 'cycle', 'radius', 'drift'], epRim:['travel', 'height']})) {
      const fields = fieldsOf(ribbon[group]);
      for (const key of keys) {
        const node = unwrap(fields[key]);
        if (node?.kind !== 'array') continue;
        const values = node.items.map(item => unwrap(item)?.value);
        if (values.length !== 2 || values[0] > values[1])
          issue(node, `RIBBON_HUD.${group}.${key}`, '最小値・最大値の順に2個指定してください。');
        else if (group === 'epRim' && values.some(v => v <= 0 || (key === 'travel' && v > .5)))
          issue(node, `RIBBON_HUD.epRim.${key}`, key === 'travel' ? 'バー幅に対する比率を0より大きく0.5以下にしてください。' : '雫の高さは正のpxで指定してください。');
      }
    }
    const residue = fieldsOf(ribbon.epResidue), flex = fieldsOf(ribbon.epFlex), rim = fieldsOf(ribbon.epRim);
    const tempo = fieldsOf(flex.idleTempo);
    for (const [group, fields, keys] of [
      ['epResidue', residue, ['dropSpacing','fadeMs']], ['epRim', rim, ['appearMs','fallMs']],
      ['epFlex', flex, ['idleMax','tremorPeriod','resetDuration']], ['epFlex.idleTempo', tempo, ['fastBpm']],
    ]) {
      for (const key of keys) {
        const node = unwrap(fields[key]);
        if (node?.kind === 'number' && node.value <= 0)
          issue(node, `RIBBON_HUD.${group}.${key}`, '0より大きい数値を指定してください。');
      }
    }
    if (unwrap(residue.fresh)?.value < unwrap(residue.faded)?.value || unwrap(residue.faded)?.value < unwrap(residue.faint)?.value)
      issue(ribbon.epResidue, 'RIBBON_HUD.epResidue', '液跡の濃さは fresh ≧ faded ≧ faint の順にしてください。');
    if (unwrap(flex.idleMin)?.value > unwrap(flex.idleMax)?.value)
      issue(flex.idleMax, 'RIBBON_HUD.epFlex.idleMax', '待機時の最大振幅はidleMin以上にしてください。');
    const pulses = unwrap(ribbon.enemyPulses);
    if (pulses?.kind === 'array') {
      let end = 0, remaining = 1;
      if (pulses.items.length < 2) issue(pulses, 'RIBBON_HUD.enemyPulses', '敵のEPバーの収縮に使う放出を少なくとも2回指定してください。');
      pulses.items.forEach((node, i) => {
        const fields = fieldsOf(node), value = key => unwrap(fields[key])?.value;
        if (!(value('start') >= end && value('start') < value('end') && value('end') <= 1 && value('remaining') >= 0 && value('remaining') < remaining))
          issue(node, `RIBBON_HUD.enemyPulses[${i + 1}]`, '0～1の範囲で開始<終了を時間順に設定し、残量は前段より小さくしてください。');
        end = value('end'); remaining = value('remaining');
      });
      if (pulses.items.length && remaining !== 0) issue(pulses, 'RIBBON_HUD.enemyPulses', '最後の放出のremainingは0にしてください。');
    }
  }
  if (model.file === 'src/data/voices.ts') {
    const cooldown = fieldsOf(model.declarations.find(d => d.name === 'VOICE_COOLDOWN')?.node);
    let previous = Infinity;
    for (const [i,row] of (unwrap(cooldown.bands)?.items ?? []).entries()) {
      const min = unwrap(fieldsOf(row).minIntensity);
      if (min?.kind !== 'number') continue;
      if (min.value >= previous)
        issue(min, `VOICE_COOLDOWN.bands[${i+1}].minIntensity`, '指標の下限は大きい順に並べてください。');
      previous = min.value;
    }
  }
  if (model.file === 'src/data/portraitTouch.ts') {
    const root = fieldsOf(model.declarations.find(d => d.name === 'PORTRAIT_TOUCH')?.node);
    const nonNegative = (node, path) => {
      node = unwrap(node);
      if (node?.kind === 'number' && node.value < 0) issue(node, path, '0以上の数値にしてください。');
    };
    const positive = (node, path) => {
      node = unwrap(node);
      if (node?.kind === 'number' && node.value <= 0) issue(node, path, '0より大きい数値にしてください。');
    };
    const radii = fieldsOf(root.radii);
    for (const part of ['sigil', 'M', 'B', 'C', 'V', 'A']) positive(radii[part], `PORTRAIT_TOUCH.radii.${part}`);
    const shake = fieldsOf(root.bodyShake);
    for (const phase of ['first', 'second']) {
      const motion = fieldsOf(shake[phase]);
      nonNegative(motion.distance, `PORTRAIT_TOUCH.bodyShake.${phase}.distance`);
      nonNegative(motion.duration, `PORTRAIT_TOUCH.bodyShake.${phase}.duration`);
      const repeat = unwrap(motion.repeat);
      if (repeat?.kind === 'number' && (!Number.isInteger(repeat.value) || repeat.value < 0)) issue(repeat, `PORTRAIT_TOUCH.bodyShake.${phase}.repeat`, '0以上の整数にしてください。');
    }
    const head = fieldsOf(root.headSink);
    nonNegative(head.distance, 'PORTRAIT_TOUCH.headSink.distance');
    nonNegative(head.duration, 'PORTRAIT_TOUCH.headSink.duration');
    const sigil = fieldsOf(root.sigilIntensity);
    nonNegative(sigil.scaleStep, 'PORTRAIT_TOUCH.sigilIntensity.scaleStep');
    nonNegative(sigil.alphaStep, 'PORTRAIT_TOUCH.sigilIntensity.alphaStep');
    const maximum = unwrap(sigil.maximum);
    if (maximum?.kind === 'number' && (!Number.isInteger(maximum.value) || maximum.value < 1)) issue(maximum, 'PORTRAIT_TOUCH.sigilIntensity.maximum', '1以上の整数にしてください。');
  }
  return issues;
}
export function ensureRequirements(model, start) {
  let target;
  function find(n) { if (n.start === start) target = n; for (const c of [...(n.args ?? []), ...(n.items ?? []), ...(n.entries ?? []).map(e => e.node), ...(n.inner ? [n.inner] : [])]) find(c); }
  model.declarations.forEach(d => find(d.node));
  if (!target) return model.source;
  const rule = requirements(target, model.schemas, { statusOwner: model.file.endsWith('/statuses.ts') });
  const fields = rule.fields, required = target.logicalRequired ?? rule.required;
  const missing = required.filter(k => !fields[k]);
  // A previous kind may have activated an unselected enum. Retain meaningful
  // values, but do not leave an invalid empty selector for an inactive kind.
  const obsolete = (rule.effect || rule.condition) ? ['status', 'cardId', 'relicId', 'valueKey', 'enemyTrait', 'playerState'].filter(key =>
    !required.includes(key) && unwrap(fields[key])?.kind === 'string' && unwrap(fields[key]).value === '') : [];
  const booleanCondition = ['isPlayerTurn', 'purgeCausedOrgasm', 'purgeWillCauseOrgasm', 'enemyHasBindingAction', 'enemyHasEIntents', 'enemyOrgasmAftershocks', 'hasEp'].includes(fields.kind?.value);
  const entries = missing.map(key => `${key}: ${key === 'parts' ? '[]' : key === 'value' ? booleanCondition ? 'false' : '0' : key === 'chance' ? '1' : key === 'chanceBonusPerStack' ? '0' : "''"}`);
  if (!entries.length && !obsolete.length) {
    // Adding a new effect/condition in a collection also activates its default kind.
    let descendant;
    function search(n) {
      for (const c of [...(n.args ?? []), ...(n.items ?? []), ...(n.entries ?? []).map(e => e.node), ...(n.inner ? [n.inner] : [])]) {
        const r = requirements(c, model.schemas, { statusOwner: model.file.endsWith('/statuses.ts') });
        if (!descendant && (c.logicalRequired ?? r.required).some(key => !r.fields[key])) descendant = c;
        if (!descendant) search(c);
      }
    }
    search(target);
    return descendant ? ensureRequirements(model, descendant.start) : model.source;
  }
  const append = object => {
    const retained = object.entries.filter(e => !obsolete.includes(e.key));
    return objectSource(object,[...retained,...entries.map(raw=>({raw}))]);
  };
  let replacement;
  if (target.kind === 'call') {
    const index = target.parameters.findIndex(p => p.name === 'options'), args = target.args.map(a => a.source);
    if (index < 0) return model.source;
    args[index] = target.args[index]?.kind === 'object' ? append(target.args[index]) : `{ ${args[index] ? `...${args[index]},` : ''} ${entries.join(', ')} }`;
    const existing = target.args[index];
    if (existing) {
      replacement = target.source.slice(0, existing.start-target.start) + args[index] + target.source.slice(existing.end-target.start);
    } else {
      const last=target.args.at(-1);
      const end=last ? last.end-target.start : target.source.lastIndexOf('(')+1;
      const prefix=last ? target.source.slice(0,last.start-target.start).match(/\n[ \t]*$/)?.[0]??' ' : '';
      replacement=target.source.slice(0,end)+(last?',':'')+prefix+args[index]+target.source.slice(end);
    }
  } else if (target.kind === 'object') replacement = append(target);
  if (!replacement) return model.source;
  return model.source.slice(0, target.start) + replacement + model.source.slice(target.end);
}
