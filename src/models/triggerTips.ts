import { PLAYER_STATE_CONDITIONS } from '../data/playerStates';
import { CARD_BOOLEAN_CONDITIONS, CARD_CONDITION_NAMES, CARD_CONDITION_OPERATORS, CARD_EFFECT_TEXT, CARD_TEXT_PHRASES, CARD_SYSTEM_TERMS, CARD_VALUE_BASES, ENEMY_STATUS_TARGETS, ENEMY_STATUS_TIMINGS } from '../data/cardText';
import { expandDescriptionText } from './descriptionReferences';
import { TIP_STATUS_GROUPS } from '../data/ruleTipText';
import { localize, type Language, type LocalizedText } from './localization';
import { statusInitialFreeStacks, statusStacksPerEnergy } from './statusConsumption';
import { statusUsesTurns } from './statusCountUnit';
import type { CardDefinition, ConditionDefinition, EffectDefinition, EffectTiming, RelicTriggerDefinition, StatusDefinition, StatusEffect, StatusTriggerDefinition } from './types';

type Trigger = StatusTriggerDefinition & RelicTriggerDefinition;
type CardSupply = { trigger: Trigger; timing: EffectTiming; card: string };
export interface TipCatalog {
  statuses: Partial<Record<StatusEffect, StatusDefinition>>;
  cards: Record<string, Pick<CardDefinition, 'name' | 'statusUseTiming' | 'purgeStatus'>>;
}
export interface TipLine { priority: number; text: string }
export const tipPriority = { passive: 0, restriction: 1, triggered: 2, supply: 3, transition: 4 };
export const emptyTipCatalog: TipCatalog = { statuses: {}, cards: {} };

function conditionTarget(target: ConditionDefinition['target'], lang: Language): string {
  if (target === 'actor' || target === 'self') return lang === 'ja' ? '行動者' : 'the actor';
  if (target === 'statusOwner') return lang === 'ja' ? 'この状態の持ち主' : 'the bearer';
  return localize(ENEMY_STATUS_TARGETS[target ?? 'player'], lang);
}
const percent = (n: number) => Number((n * 100).toFixed(4)) + '%';
const lowerVerb = (text: string) => text.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
function statusName(id: StatusEffect, catalog: TipCatalog, lang: Language) {
  return localize(catalog.statuses[id]?.name ?? id, lang);
}

const traitNames = { male: { ja: '男性型', en: 'male' }, softBody: { ja: '軟体', en: 'soft-bodied' }, sexToy: { ja: '玩具', en: 'toy' } };

export function conditionPhrase(c: ConditionDefinition, catalog: TipCatalog, lang: Language, filterTarget = false): string {
  const ja = lang === 'ja';
  const who = conditionTarget(c.target, lang);
  if (c.kind === 'status' && (c.operator === 'has' || c.operator === 'notHas')) {
    const ids = c.statuses ?? (c.status ? [c.status] : []);
    const group = TIP_STATUS_GROUPS.find(g => ids.length === g.statuses.length && g.statuses.every(id => ids.includes(id)));
    const groupName = group && localize(CARD_SYSTEM_TERMS[group.term].name, lang);
    const names = groupName ? (ja ? groupName + 'の状態' : 'a ' + groupName.toLowerCase())
      : ids.map(id => statusName(id, catalog, lang)).join(ja ? '・' : ' or ');
    if (filterTarget) {
      if (!ja) return 'enemies ' + (c.operator === 'has' ? 'with ' : 'without ') + names;
      return names + (groupName ? '' : '状態') + (c.operator === 'has' ? 'の敵' : 'でない敵');
    }
    return ja ? (c.target && c.target !== 'player' ? who + 'が' : '') + names + (c.operator === 'has' ? 'なら' : 'でなければ') : (c.operator === 'has' ? 'if ' : 'unless ') + who + ' has ' + names;
  }
  if (c.kind === 'purgeCausedOrgasm' && c.operator === 'eq') return ja ? (c.value ? '絶頂した場合' : '絶頂しなければ') : (c.value ? 'if it causes orgasm' : 'if it does not cause orgasm');
  if (c.kind === 'block' && c.target === 'player' && c.operator === 'gt' && c.value === 0) return ja ? 'ブロックがあるなら' : 'if you have Block';
  const boolean = CARD_BOOLEAN_CONDITIONS[c.kind];
  if (boolean && typeof c.value === 'boolean' && (c.operator === 'eq' || c.operator === 'notEq')) {
    const label = localize((c.operator === 'eq' ? c.value : !c.value) ? boolean.yes : boolean.no, lang);
    return ja ? who + 'が' + label + '場合' : 'if ' + who + ' ' + label;
  }
  const details = [...(c.statuses ?? (c.status ? [c.status] : [])).map(id => statusName(id, catalog, lang)), ...(c.relicIds ?? (c.relicId ? [c.relicId] : [])).map(id => '{relic:' + id + '.name}'), ...(c.enemyTraits ?? (c.enemyTrait ? [c.enemyTrait] : [])).map(id => localize(traitNames[id], lang)),
    ...(c.parts ?? []), ...(c.bodyPartStatusKinds ?? []).map(kind => ja ? (kind === 'insert' ? '挿入' : '侵入') : kind === 'insert' ? 'insertion' : 'intrusion'),
    c.playerState && localize(PLAYER_STATE_CONDITIONS[c.playerState].name, lang), c.valueKey].filter(Boolean);
  const value = typeof c.value === 'number' && (c.kind === 'hpPercent' || c.kind === 'epPercent') ? c.value + '%' : c.value;
  const operator = localize(CARD_CONDITION_OPERATORS[c.operator], lang);
  const comparison = ja && typeof c.value === 'number' ? [value, operator] : [operator, value];
  return [who, localize(CARD_CONDITION_NAMES[c.kind], lang), ...details, ...comparison].filter(v => v !== undefined).join(' ');
}

export function groupLevelName(group: string, lang: Language): string {
  return group === 'arousal' ? localize(CARD_SYSTEM_TERMS.arousalLevel.name, lang) : group;
}

export function actionText(e: EffectDefinition, catalog: TipCatalog, lang: Language, ownerId?: StatusEffect,
  timing: EffectTiming = 'passive', preview?: { target: string; amount: string }): string {
  const ja = lang === 'ja';
  const choose = (en: string, jp: string) => ja ? jp : en;
  const status = e.status ?? ownerId;
  const name = status ? statusName(status, catalog, lang) : '';
  const applied = status && catalog.statuses[status];
  const count = e.stacks ?? e.amount;
  const targetFilter = e.targetConditions ?? [];
  const isEnemyFilter = e.target === 'allEnemies' && targetFilter.length === 1 && targetFilter[0].kind === 'status' && targetFilter[0].target === 'selectedEnemy';
  const target = preview?.target ?? (isEnemyFilter ? conditionPhrase(targetFilter[0], catalog, lang, true)
    : e.target === 'self' ? choose('the bearer', '自身') : localize(ENEMY_STATUS_TARGETS[e.target], lang));
  const randomRange = e.randomAmount && Math.ceil(e.randomAmount.min) + choose('–', '〜') + Math.ceil(e.randomAmount.max);
  let amount = randomRange ?? String(e.amount);
  if (e.percentOf) {
    const base = localize(CARD_VALUE_BASES[e.percentOf], lang);
    amount = choose(percent(e.amount) + ' of ' + base, base + 'の' + percent(e.amount) + '分');
  }
  if (e.percentOf === 'targetMaxEp' && e.target === 'triggerEnemy') amount = choose(percent(e.amount) + ' of its maximum EP', 'その敵の最大EPの' + percent(e.amount));
  if (preview) amount = preview.amount;
  const repeat = e.times > 1 ? '×' + e.times : '';
  const card = e.cardId ? localize(catalog.cards[e.cardId]?.name ?? e.cardId, lang) : '';
  const filter = targetFilter.length === 1 ? targetFilter[0] : undefined;
  const trait = filter?.kind === 'enemyTrait' && filter.operator === 'has' && filter.target === 'selectedEnemy' && !filter.enemyTraits ? filter.enemyTrait : undefined;
  const timedEnemyStatus = e.kind === 'status' && applied && e.target === 'allEnemies' && (!targetFilter.length || trait) && statusUsesTurns(applied) && !e.tipAction;
  let action: string;
  if (e.tipAction && typeof e.tipAction !== 'boolean') action = expandDescriptionText(localize(e.tipAction, lang), { triggers: [{ timing, effects: [e] }] }, lang);
  else if (e.kind === 'status' && e.statusGroup) {
    const level = groupLevelName(e.statusGroup, lang);
    action = choose('your ' + level + ' rises by ' + amount + '.', level + 'が' + amount + '段階上がる。');
  } else if (timedEnemyStatus) {
    const turns = typeof applied.durationTurns === 'number' ? applied.durationTurns : e.stacks ?? randomRange ?? count;
    const unit = turns === 1 ? ' turn' : ' turns';
    const enemy = trait ? localize(traitNames[trait], lang) + choose(' enemy', 'の敵') : choose('susceptible enemy', name + 'が効く敵');
    const appliedName = trait ? name + 'を' : '';
    if (e.chance !== undefined && !e.chancePerStack) {
      action = choose('each ' + enemy + ' has a ' + percent(e.chance) + ' chance to gain ' + name + ' for ' + turns + unit + '.',
        enemy + 'それぞれに' + percent(e.chance) + 'の確率で' + appliedName + turns + 'ターン付与する。');
    } else {
      action = choose('apply ' + name + ' for ' + turns + unit + ' to each ' + enemy + '.',
        enemy + (trait ? '全員に' : 'それぞれに') + appliedName + turns + 'ターン付与する。');
    }
  } else if (e.kind === 'epDamage' && e.perStack && e.target === 'player' && e.epDamageParts?.length) {
    const parts = e.epDamageParts.join(choose('/', '・'));
    action = choose('Pleasure +' + amount + repeat + ' (' + parts + ').', parts + 'に快感値+' + amount + repeat + '。');
  } else if (e.kind === 'addCardToHand') {
    action = choose('add ' + amount + ' ' + card + (e.amount === 1 ? ' card' : ' cards') + ' to your hand.', card + 'を' + amount + '枚手札に加える。');
  } else if (e.kind === 'removeStatus') {
    const removed = e.statusGroup ? Object.values(catalog.statuses).filter(s => s?.exclusiveGroup === e.statusGroup && s?.groupRank !== 0)
      .map(s => localize(s!.name, lang)).join(choose(' / ', '・')) || e.statusGroup : name;
    action = status === ownerId && !e.statusGroup ? choose('this status clears.', '解除される。')
      : choose('remove ' + removed + ' from ' + target + '.', target + 'の' + removed + 'を解除する。');
  } else if (e.kind === 'energyGain' && !e.randomAmount && !e.percentOf) {
    action = e.amount < 0 ? choose('lose ' + -e.amount + repeat + ' energy.', 'エナジーを' + -e.amount + repeat + '失う。') : choose('gain ' + amount + repeat + ' energy.', 'エナジーを' + amount + repeat + '得る。');
  } else if (e.kind === 'hpDrain') {
    const from = e.target === 'triggerEnemy' ? choose('that enemy', 'その敵') : target;
    action = e.percentOf ? choose('drain HP equal to ' + amount + repeat + ' from ' + from + '.', amount + repeat + 'にあたるHPをドレインする。') : choose('drain ' + amount + repeat + ' HP from ' + from + '.', from + 'から' + amount + repeat + 'HPをドレインする。');
  } else {
    const values: Record<string, string> = {
      amount, target, card, repeat, status: name, each: '',
      stackSuffix: e.stacks === undefined && randomRange ? '×' + randomRange : count === 1 ? '' : '×' + count,
      block: choose('Block', 'ブロック'), ratio: String(e.amount * 100),
      base: localize(CARD_VALUE_BASES[e.ratioBase ?? e.percentOf ?? 'playerMaxEp'], lang),
      take: String(e.takeCount ?? 1), growth: String(e.growthUses ?? 0),
      connections: (e.connectionParts ?? []).join(' / '), hpCost: String(e.hpCost ?? 0),
      statusCost: String(e.statusCost?.amount ?? 0),
      costStatus: e.statusCost ? statusName(e.statusCost.status, catalog, lang) : '',
    };
    if (e.choices) values.choices = e.choices.map(choice => actionText(choice, catalog, lang, ownerId, timing)).join(' / ');
    if (e.sequence) values.sequence = e.sequence.map(step => actionText(step, catalog, lang, ownerId, timing)).join(' ');
    const template = e.kind === 'epDamage' && e.percentOf && !preview ? CARD_TEXT_PHRASES.pleasurePercent : CARD_EFFECT_TEXT[e.kind];
    action = localize(template, lang).replace(/\{(\w+)\}/g, (_, key: string) => {
      if (!(key in values)) throw new Error('Missing Tips phrase for ' + e.kind + '.' + key);
      return values[key];
    });
  }
  const qualifier: string[] = [];
  if (!isEnemyFilter && !timedEnemyStatus) qualifier.push(...targetFilter.map(c => conditionPhrase(c, catalog, lang)));
  if (e.onlyDuringPlayerTurn) qualifier.push(choose('on your turn', '自分のターンなら'));
  if (e.unlessPlayerOrgasm) qualifier.push(choose('if you did not reach orgasm', '絶頂しなければ'));
  if (e.perStack) qualifier.push(choose('per stack', '1スタックにつき'));
  if (e.chancePerStack && e.chance !== undefined) {
    qualifier.push(choose('roll ' + percent(e.chance) + ' independently per stack; on any success', '各スタックが独立して' + percent(e.chance) + 'で抽選し、1回以上成功すると'));
  } else if (e.chance !== undefined && !timedEnemyStatus) {
    qualifier.push(choose('with a ' + percent(e.chance) + ' chance', percent(e.chance) + 'の確率で'));
  }
  if (e.chance !== undefined && e.chanceBonusStatus && e.chanceBonusPerStack) {
    const bonus = Number((e.chanceBonusPerStack * 100).toFixed(4));
    const sign = bonus > 0 ? '+' : '';
    const status = statusName(e.chanceBonusStatus, catalog, lang);
    const who = conditionTarget(e.chanceBonusTarget, lang);
    action += choose(' Each stack of ' + status + ' on ' + who + ' adjusts the chance by ' + sign + bonus + ' percentage points.', who + 'の' + status + '1スタックにつき確率が' + sign + bonus + 'ポイント変化する。');
  }
  return [...qualifier, lowerVerb(action)].join(choose(', ', ''));
}

function equivalentKey(t: Trigger): string {
  // Compare the full gameplay payload in order. Cosmetic fields can differ (e.g. Fainted).
  const { timing, ...payload } = t;
  return JSON.stringify(payload, (key, value) => {
    if (['flavors', 'visuals', 'initialVisuals', 'portraitEvent'].includes(key)) return undefined;
    if (value && typeof value === 'object' && !Array.isArray(value)) return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
    return value;
  });
}

function cardSupplies(triggers: readonly Trigger[], catalog: TipCatalog, lang: Language, ownerId?: StatusEffect): CardSupply[] {
  return triggers.flatMap(trigger => trigger.effects.flatMap(effect => {
    if (effect.kind !== 'addCardToHand' || !effect.cardId) return [];
    const card = catalog.cards[effect.cardId];
    if (!card?.statusUseTiming) return [];
    const bindsOwner = effect.cardAddVariant === 'purgeForStatusOwner' || effect.cardAddVariant === 'pulloutForStatusOwner';
    if (!bindsOwner && (!ownerId || card.purgeStatus !== ownerId)) return [];
    return [{ trigger, timing: card.statusUseTiming, card: localize(card.name, lang) }];
  }));
}

function orderedGroups(triggers: readonly Trigger[], suppliers: CardSupply[]) {
  const groups: { trigger: Trigger; timings: EffectTiming[]; key: string }[] = [];
  const linked = (trigger: Trigger) => suppliers.some(s => s.trigger === trigger || s.timing === trigger.timing);
  for (const t of triggers) {
    const key = equivalentKey(t);
    const group = !t.tipTiming && !linked(t) && groups.find(g =>
      g.key === key && !g.timings.includes(t.timing) && !linked(g.trigger));
    if (group) group.timings.push(t.timing);
    else groups.push({ trigger: t, timings: [t.timing], key });
  }
  // Read acquisition before use even when the author declared the use trigger first.
  const ordered = groups.filter(g => !suppliers.some(s => s.timing === g.trigger.timing));
  for (const g of groups.filter(g => !ordered.includes(g))) {
    const lastProducer = ordered.reduce((last, other, i) => suppliers.some(s => s.timing === g.trigger.timing && s.trigger === other.trigger) ? i : last, -1);
    let index = lastProducer + 1;
    while (ordered[index]?.trigger.timing === g.trigger.timing) index++;
    ordered.splice(index, 0, g);
  }
  return ordered;
}

export function triggerTipLines(triggers: readonly Trigger[], catalog: TipCatalog, lang: Language, ownerId?: StatusEffect, duration?: number | 'stacks'): TipLine[] {
  const ja = lang === 'ja';
  const choose = (en: string, jp: string) => ja ? jp : en;
  const lines: TipLine[] = [];
  const suppliers = cardSupplies(triggers, catalog, lang, ownerId);
  for (const { trigger: t, timings } of orderedGroups(triggers, suppliers)) {
    for (const m of t.modifiers ?? []) {
      const texts = { epMaxMultiplier: choose('Max EP is multiplied by ', '最大EPが'), epDamageTakenMultiplier: choose('Pleasure gained is multiplied by ', '受ける快感値が'), hpDamageTakenMultiplier: choose('Enemy attacks deal ', '敵から受けるダメージが') };
      let text = texts[m.kind] + m.amount + choose(m.kind === 'hpDamageTakenMultiplier' ? '× damage.' : '.', '倍になる。');
      if (typeof duration === 'number') text += choose(' Lasts ' + duration + ' turns. Reapplication refreshes the duration without stacking.', '持続は' + duration + 'ターン。再付与で持続時間を更新し、重ね掛けでは効果量が増えない。');
      lines.push({ priority: tipPriority.passive, text });
    }
    // Passive EP on the card target is rendered by passiveCardEpBonus.
    const effects = t.effects.filter(e => e.tipAction !== false && !(t.timing === 'passive' && e.kind === 'epDamage' && e.target === 'selectedEnemy'));
    if (!effects.length && !t.tipAction) continue;
    const cards = [...new Set(suppliers.filter(s => s.timing === t.timing).map(s => s.card))];
    let timing = timings.map(tm => localize(ENEMY_STATUS_TIMINGS[tm], lang)).join(choose(' and ', 'と'));
    if (t.tipTiming) timing = expandDescriptionText(localize(t.tipTiming, lang), { triggers: [t] }, lang);
    else if (timings.length === 2 && timings.includes('statusApplied') && timings.includes('playerActionStart')) timing = choose('When applied and while active at player action start', '付与時と有効中のプレイヤー行動開始時');
    else if (cards.length) timing = choose('When you use ', '') + cards.join(choose(' or ', '・')) + choose('', 'を使った時');
    else if (t.orgasmInterval) timing = choose('Every ' + t.orgasmInterval + ' orgasms', '絶頂' + t.orgasmInterval + '回ごとに');
    if (!t.tipTiming && timings.length === 1 && t.timing === 'playerOrgasm' && !t.orgasmInterval) timing = choose('When you reach orgasm', '絶頂時');
    const prefixes = [timing, ...(t.conditions ?? []).map(c => conditionPhrase(c, catalog, lang))];
    if (t.chance !== undefined) prefixes.push(choose('with a ' + percent(t.chance) + ' chance', percent(t.chance) + 'の確率で'));
    const sentences = effects.map(e => actionText(e, catalog, lang, ownerId, t.timing));
    let actions = sentences.map((text, i) => ja || !i ? text : text.replace(/^[a-z]/, c => c.toUpperCase())).join(ja ? '' : ' ');
    const removal = ownerId && effects.find(e => e.kind === 'removeStatus' && e.status === ownerId
      && !e.statusGroup && !e.tipAction && e.chance === undefined && !e.onlyDuringPlayerTurn && !e.unlessPlayerOrgasm && !e.targetConditions?.length);
    const energy = effects.find(e => e.kind === 'energyGain' && e.onlyDuringPlayerTurn);
    const guarantee = t.guaranteedWhen?.map(c => conditionPhrase(c, catalog, lang)).join(choose(' and ', '、'));
    const damageOnClear = effects.length === 2 && removal === effects[0] && effects[1].kind === 'epDamage';
    const energyOnClear = !t.tipAction && effects.length === 2 && removal && energy && t.timing === 'playerOrgasm';
    if (energyOnClear) {
      const refund = actionText(energy, catalog, lang, ownerId, t.timing)
        .replace(/^on your turn, /, 'If it clears on your turn, ').replace(/^自分のターンなら/, '自分のターンに解除されると');
      const guaranteedClear = guarantee ? choose('It always clears ' + guarantee + '. ', guarantee + '必ず解除される。') : '';
      actions = choose('this status clears. ', '解除される。') + guaranteedClear + refund;
    }
    if (damageOnClear) actions = choose('this status clears, then ', '解除され、その後') + sentences[1];
    if (t.chance !== undefined && effects.length > 1 && !energyOnClear && !damageOnClear) {
      actions = choose('the following effects occur: ', '以下の効果が発動する。') + actions;
    }
    if (t.tipAction) actions = expandDescriptionText(localize(t.tipAction, lang), { triggers: [t] }, lang);
    if (t.consumeRule === 'allWhileEnergy') {
      const index = ownerId ? catalog.statuses[ownerId]?.triggers.indexOf(t) ?? -1 : -1;
      const prefix = '{consumption:' + ownerId + '.' + index + '.';
      const free = index >= 0 ? prefix + 'free}' : statusInitialFreeStacks(t);
      const batch = index >= 0 ? prefix + 'batch}' : statusStacksPerEnergy(t);
      const freeUnit = index >= 0 ? prefix + 'freeUnit}' : free === 1 ? 'stack' : 'stacks';
      actions = choose('clear ' + free + ' ' + freeUnit + ' for free. Then, while energy and stacks remain, clear up to ' + batch + ' stacks at a time. Each time, ' + actions,
        'まず' + free + 'スタックを消費する。その後、余韻とエナジーが残っている間は最大' + batch + 'スタックずつ消費し、そのたびに' + actions);
      if (effects.length === 1 && effects[0].kind === 'energyGain' && effects[0].amount < 0 && !effects[0].randomAmount && !effects[0].onlyDuringPlayerTurn && effects[0].chance === undefined && !effects[0].perStack && !effects[0].percentOf && !t.tipAction) {
        const cost = -effects[0].amount;
        actions = choose('clear ' + free + ' ' + freeUnit + ' for free. Then, while you have energy and stacks left, spend ' + cost + ' energy to clear up to ' + batch + ' stacks at a time.', 'まず' + free + 'スタックを消費する。その後、余韻とエナジーが残っている間はエナジーを' + cost + 'ずつ失い、そのたびに最大' + batch + 'スタックを消費する。');
      }
    }
    if (guarantee && !energyOnClear) {
      actions += choose(' This always triggers ' + guarantee + '.', guarantee + '必ず発動する。');
    }
    const supply = effects.length > 0 && effects.every(e => e.kind === 'addCardToHand') && t.timing === 'turnStart' && !suppliers.some(s => s.trigger === t);
    const separator = choose(', ', t.chance === undefined ? '、' : '');
    lines.push({
      priority: supply ? tipPriority.supply : tipPriority.triggered,
      text: prefixes.join(choose(', ', '、')) + separator + lowerVerb(actions),
    });
  }
  return lines;
}
