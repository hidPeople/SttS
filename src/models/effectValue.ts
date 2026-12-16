import type { Language } from './localization';

export const valueColors = {
  HP: { card: '#a51e30', tip: '#ed4049' },
  EP: { card: '#dc3478', tip: '#ff82b9' },
  heal: { card: '#58810d', tip: '#bbef75' },
};
export type ValueKind = keyof typeof valueColors;
export type ValueEffect = 'hpDamage' | 'epDamage' | 'hpHeal' | 'epHeal';

export function valueKind(effect: ValueEffect): ValueKind {
  return effect === 'hpDamage' ? 'HP' : effect === 'hpHeal' ? 'heal' : 'EP';
}

/** Basic explanations for fixed effects. Battle previews supply a trace instead. */
export function valueExplanation(effect: ValueEffect, lang: Language): string {
  const ja = lang === 'ja';
  switch (effect) {
    case 'hpDamage': return ja ? 'ダメージを受けるとHPが減少する。' : 'Damage reduces HP.';
    case 'epDamage': return ja ? '快感を受けるとEPが上昇する。' : 'Pleasure increases EP.';
    case 'hpHeal': return ja ? 'HPを回復する。最大HPを超えない。' : 'Restores HP up to maximum HP.';
    case 'epHeal': return ja ? '快感値が減少する。' : 'Reduces Pleasure.';
  }
}
