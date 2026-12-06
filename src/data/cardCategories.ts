import type { CardCategory, CardCategoryRestriction } from '../models/types';
import { localize, text as l, type Language, type LocalizedText } from '../models/localization';

export type ColoredCardCategory = Exclude<CardCategory, 'noMotion'>;

export const CARD_CATEGORY_COLORS: Record<ColoredCardCategory, number> = {
  attack: 0xe7aeb6,
  utility: 0xdceafa,
  caress: 0xf8d6e8,
  lust: 0xe4d7fa,
  physiology: 0xf4f4f5,
  remedy: 0xe7f4c8,
};

export const CARD_CATEGORY_NAMES: Record<CardCategory, LocalizedText> = {
  attack: l('Attack', '攻撃'), utility: l('Skill', 'スキル'), caress: l('Caress', '愛撫'),
  lust: l('Lust', '欲望'), physiology: l('Physiology', '生理'), remedy: l('Remedy', '回復'),
  noMotion: l('Motionless', '不動'),
};

export function restrictionText(rule: CardCategoryRestriction): LocalizedText {
  const names = (language: Language) => rule.categories.map(id => localize(CARD_CATEGORY_NAMES[id], language)).join(language === 'ja' ? '・' : ' or ');
  return rule.mode === 'allowOnly'
    ? l('You cannot play a card unless it has the ' + names('en') + ' category.', '属性：' + names('ja') + 'のカード以外は使用できない。')
    : l('You cannot play cards with the ' + names('en') + ' category.', '属性：' + names('ja') + 'のカードは使用できない。');
}

export function cardCategoryColor(category: CardCategory): number {
  if (category === 'noMotion') {
    throw new Error('Card category "noMotion" has no color. Put a colored category first.');
  }

  return CARD_CATEGORY_COLORS[category];
}
