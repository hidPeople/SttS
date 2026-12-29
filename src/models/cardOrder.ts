import { CARD_CATEGORY_NAMES } from '../data/cardCategories';
import { localizeGameText } from './gameText';
import { SETTINGS_STATE } from './localization';
import type { CardDefinition } from './types';

const categoryOrder = Object.keys(CARD_CATEGORY_NAMES);

export function compareCardCategories(a: CardDefinition, b: CardDefinition): number {
  const left = a.categories, right = b.categories;
  const primary = categoryOrder.indexOf(left[0]) - categoryOrder.indexOf(right[0]);
  if (primary) return primary;
  if (left.length !== right.length) return left.length - right.length;
  for (let i = 1; i < left.length; i++) {
    const difference = categoryOrder.indexOf(left[i]) - categoryOrder.indexOf(right[i]);
    if (difference) return difference;
  }
  return localizeGameText(a.name).localeCompare(localizeGameText(b.name), SETTINGS_STATE.language) || a.id.localeCompare(b.id);
}
