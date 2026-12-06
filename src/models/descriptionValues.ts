import { CARD_CATEGORY_NAMES, restrictionText } from '../data/cardCategories';
import { localize, type Language, type LocalizedText } from './localization';
import { RULE_TIP_TEXT } from '../data/ruleTipText';
import { INTENT_POOL_NAMES } from '../data/intentPools';
import { passiveCardEpBonus } from './passiveEffects';
import type { RelicDefinition, StatusDefinition, StatusOwner } from './types';

type DescriptionDefinition = Pick<RelicDefinition | StatusDefinition, 'triggers' | 'enemyIntentOverride' | 'cardRestriction' | 'idleOrgasmsRule'>
  & Partial<Pick<StatusDefinition, 'hpDrainProgress' | 'allowedOwners' | 'spreadRule' | 'name' | 'preventTurnStartEpRecovery'>>
  & Partial<Pick<RelicDefinition, 'statusConsumptionBonus'>>;

export function expandDescriptionText(text: string, definition: DescriptionDefinition, language: Language): string {
  return text.replace(/\{epGrowthPerTurn\}/g, '{value:epGrowthPerTurn}').replace(/\{value:([\w.]+)(?:\|(percent|increasePercent|absolute|category))?\}/g, (token, path: string, format?: string) => {
    const keys = path.split('.');
    let value: unknown = definition;
    let triggers = definition.triggers;
    if (keys[0] === 'trigger') {
      keys.shift();
      const timing = keys.shift();
      triggers = triggers.filter(trigger => trigger.timing === timing);
      value = triggers[0];
    }
    if (keys[0] === 'effect' || keys[0] === 'modifier') {
      const collection = keys.shift();
      const kind = keys.shift();
      value = collection === 'effect'
        ? triggers.flatMap(trigger => trigger.effects).find(effect => effect.kind === kind)
        : triggers.flatMap(trigger => 'modifiers' in trigger ? trigger.modifiers ?? [] : []).find(modifier => modifier.kind === kind);
    }
    for (const key of keys) {
      if (!value || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, key)) return token;
      value = (value as Record<string, unknown>)[key];
    }
    if (format === 'category') {
      return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CARD_CATEGORY_NAMES, value)
        ? localize(CARD_CATEGORY_NAMES[value as keyof typeof CARD_CATEGORY_NAMES], language) : token;
    }
    if (!format && typeof value === 'string') return value;
    if (!format && value && typeof value === 'object' && language in value) {
      const localized = (value as Record<string, unknown>)[language];
      if (typeof localized === 'string') return localized;
    }
    if (typeof value !== 'number') return token;
    const number = format === 'increasePercent' ? (value - 1) * 100 : format === 'percent' ? value * 100 : format === 'absolute' ? Math.abs(value) : value;
    return String(Number(number.toFixed(6)));
  });
}

/** Resolve both languages when the data definition is built. */
export function descriptionValues(template: LocalizedText, definition: DescriptionDefinition): LocalizedText {
  const en = expandDescriptionText(typeof template === 'string' ? template : template.en, definition, 'en');
  const ja = expandDescriptionText(typeof template === 'string' ? template : template.ja, definition, 'ja');
  return typeof template === 'string' && en === ja ? en : { en, ja };
}

export function ruleDescription(template: LocalizedText | undefined, definition: DescriptionDefinition, owner?: StatusOwner): LocalizedText {
  const render = (language: Language) => {
    const ja = language === 'ja';
    let body = template === undefined ? '' : localize(template, language);
    const line = (key: string, content: string) => {
      const bullet = (ja ? '・' : '• ') + content;
      body = body.includes(key) ? body.replace(key, bullet) : [body, bullet].filter(Boolean).join('\n');
    };
    const playerEffects = owner !== 'enemy' && (!definition.allowedOwners || definition.allowedOwners.includes('player'));
    if (playerEffects && definition.cardRestriction) line('{cardRule}', localize(restrictionText(definition.cardRestriction), language));
    if (definition.enemyIntentOverride) {
      const pool = definition.enemyIntentOverride.pool;
      const name = localize(INTENT_POOL_NAMES[pool] ?? pool, language);
      line('{intentRule}', ja ? '敵の行動が' + name + 'の行動に変わる。' : 'The enemy switches to its ' + name + ' actions.');
    }
    const bonus = definition.triggers.reduce((sum, trigger) => sum + passiveCardEpBonus(trigger), 0);
    if (playerEffects && bonus) line('{passiveEpBonus}', ja ? 'カードで敵に与えるEPダメージが' + bonus + '増える。' : 'Enemy EP damage dealt by cards is increased by ' + bonus + '.');
    for (const [path, text] of Object.entries(RULE_TIP_TEXT)) {
      let value: unknown = definition;
      for (const key of path.split('.')) value = value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined;
      if (value === undefined || value === false) continue;
      let content = localize(text, language);
      if (path === 'comboRules.promotionEnergy') {
        const { group } = value as { group: string };
        content = content.replace('{groupName}', group === 'arousal' ? (ja ? '欲情Lv' : 'Arousal Level') : group);
      }
      line('{' + path + '}', content);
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
        : (next ? 'Becomes ' + next : 'Removed') + ' after ' + progress.count + ' HP drains.');
    }
    const idle = definition.idleOrgasmsRule;
    if (playerEffects && idle && !body.includes('{value:idleOrgasmsRule.')) {
      const name = '{status:' + idle.status + '.name}';
      const stacks = idle.stacks > 1 ? ' ×' + idle.stacks : '';
      line('{idleOrgasmsRule}', ja ? (idle.turns + 'ターンの間イかずにいると、' + name + stacks + 'を付与する。')
        : ('After ' + idle.turns + ' turns without an orgasm, gain ' + name + stacks + '.'));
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
    return expandDescriptionText(body, definition, language);
  };
  return { en: render('en'), ja: render('ja') };
}
