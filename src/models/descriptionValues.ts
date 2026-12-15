import { restrictionText } from '../data/cardCategories';
import { localize, type Language, type LocalizedText } from './localization';
import { RULE_TIP_TEXT } from '../data/ruleTipText';
import { INTENT_POOL_NAMES } from '../data/intentPools';
import { passiveCardEpBonus } from './passiveEffects';
import { groupLevelName, emptyTipCatalog, tipPriority, triggerTipLines, type TipCatalog } from './triggerTips';
import type { StatusEffect, StatusOwner } from './types';

export { descriptionValues, expandDescriptionText } from './descriptionReferences';
import { expandDescriptionText, type DescriptionDefinition } from './descriptionReferences';

export function ruleDescription(template: LocalizedText | undefined, definition: DescriptionDefinition, owner?: StatusOwner, catalog: TipCatalog = emptyTipCatalog, id?: StatusEffect): LocalizedText {
  const render = (language: Language) => {
    const ja = language === 'ja';
    let body = template === undefined ? '' : localize(template, language);
    const rows = triggerTipLines(definition.triggers, catalog, language, id, definition.durationTurns);
    const line = (key: string, content: string, priority: number = tipPriority.triggered) => {
      const bullet = (ja ? '・' : '• ') + content;
      if (body.includes(key)) body = body.replace(key, bullet);
      else rows.push({ priority, text: content });
    };
    const playerEffects = owner !== 'enemy' && (!definition.allowedOwners || definition.allowedOwners.includes('player'));
    if (playerEffects && definition.cardRestriction) line('{cardRule}', localize(restrictionText(definition.cardRestriction), language), tipPriority.restriction);
    if (definition.enemyIntentOverride) {
      const { pool, priority, tipExceptStatus } = definition.enemyIntentOverride;
      const name = localize(INTENT_POOL_NAMES[pool] ?? pool, language);
      const exception = tipExceptStatus && catalog.statuses[tipExceptStatus];
      const rule = exception?.enemyIntentOverride;
      const exceptName = rule && rule.pool !== pool && rule.priority >= priority && exception.allowedOwners.includes('enemy')
        ? localize(exception.name, language) : undefined;
      const text = ja ? '敵の行動が' + name + 'の行動に変わる' + (exceptName ? '（' + exceptName + 'の敵を除く）' : '') + '。'
        : 'The enemy switches to its ' + name + ' actions' + (exceptName ? ' unless it has ' + exceptName : '') + '.';
      line('{intentRule}', text, tipPriority.restriction);
    }
    const bonus = definition.triggers.reduce((sum, trigger) => sum + passiveCardEpBonus(trigger), 0);
    if (playerEffects && bonus) line('{passiveEpBonus}', ja ? 'カードで敵に与えるEPダメージが' + bonus + '増える。' : 'Enemy EP damage dealt by cards is increased by ' + bonus + '.', tipPriority.passive);
    for (const [path, text] of Object.entries(RULE_TIP_TEXT)) {
      let value: unknown = definition;
      for (const key of path.split('.')) value = value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined;
      if (value === undefined || value === false) continue;
      let content = localize(text, language);
      if (path === 'comboRules.promotionEnergy') {
        const { group } = value as { group: string };
        content = content.replace('{groupName}', group === 'arousal' ? (ja ? '欲情Lv' : 'Arousal Level') : group);
      }
      line('{' + path + '}', content, path === 'removeAboveHpRatio' ? tipPriority.transition : tipPriority.passive);
    }
    if (playerEffects && definition.preventTurnStartEpRecovery) {
      line('{preventTurnStartEpRecovery}', ja ? 'プレイヤーはターン開始時のEP自然回復を停止する。' : 'You do not recover EP at turn start.');
    }
    const spread = definition.spreadRule;
    if (playerEffects && definition.name && spread && (spread.appliedStatuses?.length || spread.cardSelfEpDamageParts?.length)) {
      const name = localize(definition.name, language);
      line('{spreadRule}', ja ? '粘膜接触した相手も' + name + 'にする。' : 'Mucosal contact spreads ' + name + ' to your partner.');
    }
    const progress = definition.hpDrainProgress;
    if (progress) {
      const next = progress.nextStatus && '{status:' + progress.nextStatus + '.name}';
      line('{hpDrainProgress}', ja ? 'HPドレインを' + progress.count + '回行うと' + (next ? next + 'に変化。' : '解除。')
        : (next ? 'Becomes ' + next : 'Removed') + ' after ' + progress.count + ' HP drains.', tipPriority.transition);
    }
    const idle = definition.idleOrgasmsRule;
    if (playerEffects && idle && !body.includes('{value:idleOrgasmsRule.')) {
      if (idle.statusGroup) {
        const level = groupLevelName(idle.statusGroup, language);
        line('{idleOrgasmsRule}', ja ? 'ターン開始時、直前の' + idle.turns + 'ターンに一度も絶頂していなければ、' + level + 'が' + idle.stacks + '段階上がる。'
          : 'At turn start, if you went the last ' + idle.turns + ' turns without an orgasm, your ' + level + ' rises by ' + idle.stacks + '.');
      } else if (idle.status) {
        const name = '{status:' + idle.status + '.name}';
        const stacks = idle.stacks > 1 ? ' ×' + idle.stacks : '';
        line('{idleOrgasmsRule}', ja ? (idle.turns + 'ターンの間イかずにいると、' + name + stacks + 'を付与する。')
          : ('After ' + idle.turns + ' turns without an orgasm, gain ' + name + stacks + '.'));
      }
    }
    for (const [id, count] of Object.entries(definition.statusConsumptionBonus ?? {})) {
      const name = '{status:' + id + '.name}';
      line('{statusConsumptionBonus.' + id + '}', ja ? 'ターン開始時の' + name + '消費で、1エナジーにつき追加で' + count + 'つ多く消費する。'
        : 'At turn start, consume ' + count + ' additional ' + name + ' per energy spent.');
    }
    // If a rule was removed, its optional position marker should disappear with it.
    const ruleKeys = ['intentRule', 'cardRule', 'passiveEpBonus', 'hpDrainProgress', 'idleOrgasmsRule', 'preventTurnStartEpRecovery', 'spreadRule', ...Object.keys(RULE_TIP_TEXT)];
    body = body.split('\n').filter(row => {
      const marker = /^\{([\w.]+)\}$/.exec(row)?.[1];
      return !marker || (!ruleKeys.includes(marker) && !marker.startsWith('statusConsumptionBonus.'));
    }).join('\n');
    if (definition.exclusiveGroup === 'arousal' && definition.groupRank !== undefined) {
      const next = Object.values(catalog.statuses).find(s => s?.exclusiveGroup === definition.exclusiveGroup && s.groupRank === definition.groupRank! + 1);
      if (next) line('{promotion}', ja ? '欲情Lvが上がると、' + localize(next.name, language) + 'に変化する。' : 'When your Arousal Level rises, this changes to ' + localize(next.name, language) + '.', tipPriority.transition);
    }
    const bullets = rows.sort((a, b) => a.priority - b.priority).map(row => (ja ? '・' : '• ') + row.text);
    return expandDescriptionText([body, ...bullets].filter(Boolean).join('\n'), definition, language);
  };
  return { en: render('en'), ja: render('ja') };
}
