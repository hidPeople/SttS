import type { PortraitFactorLists, PortraitFactorRules } from './types';

export interface PortraitContext {
  playerId: string;
  category: string;
  stateLevels?: Readonly<Record<string, number>>;
  statuses: ReadonlySet<string>;
  statusStacks?: ReadonlyMap<string, number>; // スタック数、または状態異常で管理している残りターン数。
  relics: ReadonlySet<string>;
  hpRatio: number;
  epRatio: number;
  epReserveRatio?: number; // 快感値下限/有効最大EP。戦闘外など未指定時は0。
  hovered?: boolean;
  lastCardId?: string;
  hasInserted?: boolean;
  hasIntruded?: boolean;
}
type Candidate = { id: string; tags: string[]; key: string };
type ThresholdTag = { tag: string; base: string; group: 'states' | 'statuses' | 'percentComparisons'; operator: 'gt' | 'gte' | 'lt' | 'lte'; value: number };

function matchesThreshold(rule: ThresholdTag, context: PortraitContext): boolean {
  if (rule.group === 'statuses' && !context.statuses.has(rule.base)) return false;
  if (rule.group === 'states' && !context.stateLevels?.[rule.base]) return false;
  const value = rule.group === 'states' ? context.stateLevels![rule.base]
    : rule.group === 'statuses' ? context.statusStacks?.get(rule.base) ?? 1
    : rule.base === 'HP' ? context.hpRatio
    : rule.base === 'EPReserve' ? context.epReserveRatio ?? 0 : context.epRatio;
  const threshold = rule.group === 'percentComparisons' ? rule.value / 100 : rule.value;
  switch (rule.operator) {
    case 'gt': return value > threshold;
    case 'gte': return value >= threshold;
    case 'lt': return value < threshold;
    case 'lte': return value <= threshold;
  }
}

/** Compare constraints in the same direction; opposite directions have no strictness relation. */
function compareThresholds(a: ThresholdTag, b: ThresholdTag, order: PortraitFactorRules['ThresholdOrder']): number {
  const greater = a.operator.startsWith('g');
  if (greater !== b.operator.startsWith('g')) return a.operator.localeCompare(b.operator);
  const difference = (greater ? b.value - a.value : a.value - b.value)
    || Number(a.operator.endsWith('e')) - Number(b.operator.endsWith('e'));
  return (order === 'stricter' ? 1 : -1) * difference || a.tag.localeCompare(b.tag);
}

/** Registered IDs may contain underscores. Reject ambiguous tokenizations instead of guessing. */
export function parsePortraitTags(source: string, dictionary: readonly string[], aliases: ReadonlyMap<string, string> = new Map()): string[] | undefined {
  const memo = new Map<string, string[][]>();
  const parse = (rest: string): string[][] => {
    if (!rest) return [[]];
    if (memo.has(rest)) return memo.get(rest)!;
    const results: string[][] = [];
    for (const tag of dictionary) {
      if (rest !== tag && !rest.startsWith(tag + '_')) continue;
      for (const tail of parse(rest === tag ? '' : rest.slice(tag.length + 1))) {
        results.push([tag, ...tail]);
        if (results.length > 1) { memo.set(rest, results); return results; }
      }
    }
    memo.set(rest, results); return results;
  };
  const results = parse(source).map(tags => tags.map(tag => aliases.get(tag) ?? tag));
  return results.length === 1 && new Set(results[0]).size === results[0].length ? results[0] : undefined;
}

/** Data-based selection with stable interruption history; randomize only on a new entry. */
export class PortraitSelection {
  readonly issues = new Map<string, string>();
  private history: { key: string; id: string }[] = [];
  private lastChosen = new Map<string, string>();
  private active = new Map<symbol, string>();
  private retainedStatuses = new Map<symbol, { status: string; stacks: number }>();
  private cache = new Map<string, Candidate[]>();
  private thresholdTags: ThresholdTag[] = [];
  private thresholdAliases = new Map<string, string>();
  private activationOrder = new Map<string, number>();
  private activationSequence = 0;
  private orderedGroups = new Set<string>();
  // Collect all enabled tags for matching. Priority stays in the original group order.
  readonly factors: PortraitFactorLists = {
    states: [], statuses: [], connections: [], relics: [], events: [], cards: [], percentComparisons: [], interactions: [],
  };
  private readonly priority: string[] = [];
  readonly usesPlayerStates: boolean;
  constructor(private ids: readonly string[], rules: PortraitFactorRules, private random = Math.random,
    private cardAliases: Readonly<Record<string, string>> = {}) {
    for (const {type, factors} of rules.priority) {
      const enabled: string[] = this.factors[type];
      enabled.push(...factors);
    }
    // Match registered bases as a whole (including IDs containing underscores).
    // Attached and separate suffixes share a canonical tag, hence the same random/history pool.
    const found = new Map<string, ThresholdTag>();
    this.usesPlayerStates = this.factors.states.some(key => key !== 'Death' && ids.some(id => id.includes('_' + key)));
    for (const group of ['states', 'statuses', 'percentComparisons'] as const) for (const base of this.factors[group]) {
      if (group === 'states' && base === 'Death') continue;
      const pattern = new RegExp('(?:^|_)' + base + '_?(gte|lte|gt|lt)([0-9]+(?:\\.[0-9]+)?)' + (group === 'percentComparisons' ? '(?:per)?' : '') + '(?=_|$)', 'g');
      for (const id of ids) for (const match of id.matchAll(pattern)) {
        const value = Number(match[2]);
        if (!Number.isFinite(value)) continue;
        const tag = base + match[1] + value + (group === 'percentComparisons' ? 'per' : '');
        found.set(tag, { tag, base, group, operator: match[1] as ThresholdTag['operator'], value });
        this.thresholdAliases.set(match[0].replace(/^_/, ''), tag);
      }
    }
    this.thresholdTags = [...found.values()].sort((a, b) => compareThresholds(a, b, rules.ThresholdOrder));
    for (const {type, factors} of rules.priority) {
      for (const base of factors) {
        for (const threshold of this.thresholdTags) {
          if (threshold.group === type && threshold.base === base) this.priority.push(threshold.tag);
        }
        if (type !== 'percentComparisons') this.priority.push(base);
      }
    }
  }

  begin(tag: string): () => void {
    const token = Symbol(tag); this.active.set(token, tag);
    return () => { this.active.delete(token); };
  }
  get hasActiveEvent(): boolean { return this.active.size > 0; }
  /** Retain only a displayed portrait's status condition while its consumption animation resolves. */
  retainStatus(status: string, portraitId: string | undefined, context: PortraitContext): () => void {
    const candidate = [context.category, 'normal', ''].flatMap(category => this.candidates(context.playerId, category))
      .find(candidate => candidate.id === portraitId);
    const usesStatus = candidate?.tags.some(tag => tag === status || this.thresholdTags.some(rule =>
      rule.group === 'statuses' && rule.base === status && rule.tag === tag));
    if (!usesStatus || !context.statuses.has(status)) return () => {};
    const token = Symbol(status);
    this.retainedStatuses.set(token, { status, stacks: context.statusStacks?.get(status) ?? 1 });
    return () => { this.retainedStatuses.delete(token); };
  }

  clear(): void {
    this.active.clear(); this.retainedStatuses.clear(); this.history = [];
    this.activationOrder.clear(); this.activationSequence = 0;
  }

  /** Called at successful card-use start, before its effects; repeated uses restart this factor. */
  recordCardUse(context: PortraitContext): void {
    this.observeActivation(this.activeTags(context));
    const cardId = this.cardTag(context.lastCardId);
    if (cardId && this.factors.cards.includes(cardId)) this.activationOrder.set(cardId, ++this.activationSequence);
  }

  private cardTag(id: string | undefined): string | undefined {
    return id && (Object.prototype.hasOwnProperty.call(this.cardAliases, id) ? this.cardAliases[id] : id);
  }

  private observeActivation(active: ReadonlySet<string>): void {
    for (const tag of this.activationOrder.keys()) if (!active.has(tag)) this.activationOrder.delete(tag);
    // Factors first observed in the same update are simultaneous, including initial battle state.
    const sequence = ++this.activationSequence;
    for (const tag of active) if (!this.activationOrder.has(tag)) this.activationOrder.set(tag, sequence);
  }

  select(context: PortraitContext): string | undefined {
    const candidates = this.preferActivationOrder(this.matchingCandidates(context, [], true));
    if (!candidates.length) { this.history = []; return undefined; }
    const best = candidates[0];
    const pool = candidates.filter(c => c.key === best.key);
    const valid = new Set(candidates.map(c => c.id));
    this.history = this.history.filter(entry => valid.has(entry.id));
    const previousIndex = this.history.findIndex(entry => entry.key === best.key);
    if (previousIndex >= 0) {
      this.history.length = previousIndex + 1;
      return this.history[previousIndex].id;
    }
    const choices = pool.length > 1 ? pool.filter(c => c.id !== this.lastChosen.get(best.key)) : pool;
    const chosen = choices[Math.min(choices.length - 1, Math.floor(Math.max(0, this.random()) * choices.length))];
    this.lastChosen.set(best.key, chosen.id);
    this.history.push({ key: best.key, id: chosen.id });
    return chosen.id;
  }

  /** Canonical comparisons discovered in the registered filenames. */
  get comparisonFactors(): readonly Readonly<ThresholdTag>[] { return this.thresholdTags; }

  observeContext(context: PortraitContext, events: readonly string[] = []): void {
    this.observeActivation(this.activeTags(context, events));
  }

  /** Exact winning pool for a preview, including activation-order tie breaks. */
  previewVariants(context: PortraitContext, events: readonly string[] = [], ignoreCurrentEvents = false): ReadonlyArray<Readonly<Candidate>> {
    const ordered = this.preferActivationOrder(this.matchingCandidates(context, events, false, ignoreCurrentEvents));
    return ordered.filter(candidate => candidate.key === ordered[0]?.key);
  }

  /** Preloading includes all orders because future activations may still change the winner. */
  preloadIds(context: PortraitContext, events: readonly string[] = []): string[] {
    return [...new Set([false, true].flatMap(hovered => {
      const candidates = this.matchingCandidates({ ...context, hovered }, events);
      return candidates.filter(candidate => candidate.key === candidates[0]?.key).map(candidate => candidate.id);
    }))];
  }

  private activeTags(context: PortraitContext, events: readonly string[] = [], ignoreCurrentEvents = false): Set<string> {
    if (this.retainedStatuses.size) {
      const statuses = new Set(context.statuses), statusStacks = new Map(context.statusStacks);
      // An outer consumption scope owns the snapshot until all of its animations finish.
      for (const { status, stacks } of [...this.retainedStatuses.values()].reverse()) {
        statuses.add(status); statusStacks.set(status, stacks);
      }
      context = { ...context, statuses, statusStacks };
    }
    const active = new Set(['idle', ...(ignoreCurrentEvents ? [] : this.active.values()), ...events]);
    if (this.factors.states.includes('Death') && context.hpRatio <= 0) active.add('Death');
    for (const key of this.factors.states) if (context.stateLevels?.[key]) active.add(key);
    if (this.factors.interactions.includes('hover') && context.hovered) active.add('hover');
    for (const tag of this.factors.connections) if (context[tag]) active.add(tag);
    const cardId = this.cardTag(context.lastCardId);
    if (cardId && this.factors.cards.includes(cardId)) active.add(cardId);
    for (const id of this.factors.statuses) if (context.statuses.has(id)) active.add(id);
    for (const id of this.factors.relics) if (context.relics.has(id)) active.add(id);
    for (const rule of this.thresholdTags) if (matchesThreshold(rule, context)) active.add(rule.tag);
    return active;
  }

  private matchingCandidates(context: PortraitContext, events: readonly string[] = [], observe = false, ignoreCurrentEvents = false): Candidate[] {
    const active = this.activeTags(context, events, ignoreCurrentEvents);
    if (observe) this.observeActivation(active);
    let candidates: Candidate[] = [];
    for (const category of [...new Set([context.category, 'normal'])]) {
      candidates = this.candidates(context.playerId, category).filter(c => c.tags.every(tag => active.has(tag)));
      if (candidates.length) break;
    }
    candidates.push(...this.candidates(context.playerId, '').filter(c => c.tags.every(tag => active.has(tag))));
    if (!candidates.length) return [];
    const compare = (a: Candidate, b: Candidate) => {
      for (const tag of this.priority) {
        const delta = Number(b.tags.includes(tag)) - Number(a.tags.includes(tag));
        if (delta) return delta;
      }
      return b.tags.length - a.tags.length;
    };
    candidates.sort(compare);
    return candidates;
  }

  /** Only break ties inside the winning condition set; never reject the sole available order. */
  private preferActivationOrder(candidates: Candidate[]): Candidate[] {
    const key = candidates[0]?.key;
    if (!key || !this.orderedGroups.has(key)) return candidates;
    const scores = new Map<string, number>();
    let minimum = Infinity;
    for (const candidate of candidates) {
      if (candidate.key !== key) continue;
      let inversions = 0;
      for (let i = 0; i < candidate.tags.length; i++) for (let j = i + 1; j < candidate.tags.length; j++) {
        const earlier = this.activationOrder.get(candidate.tags[i]);
        const later = this.activationOrder.get(candidate.tags[j]);
        if (earlier !== undefined && later !== undefined && earlier > later) inversions++;
      }
      scores.set(candidate.id, inversions);
      minimum = Math.min(minimum, inversions);
    }
    return candidates.filter(candidate => candidate.key !== key || scores.get(candidate.id) === minimum);
  }

  /** All possible images in this context, including normal and category-independent fallbacks. No random selection. */
  availableIds(playerId: string, category: string): string[] {
    return [...new Set(this.availableVariants(playerId, category).map(candidate => candidate.id))];
  }

  availableVariants(playerId: string, category: string): ReadonlyArray<Readonly<Candidate>> {
    return [...new Set([category, 'normal', ''])].flatMap(group => this.candidates(playerId, group));
  }

  private candidates(playerId: string, category: string): Candidate[] {
    const prefix = category ? `${playerId}_${category}_` : `${playerId}_`;
    if (this.cache.has(prefix)) return this.cache.get(prefix)!;
    const dictionary = [...new Set(['idle', ...this.factors.states, ...this.factors.statuses, ...this.factors.relics, ...this.factors.cards,
      ...this.factors.events, ...this.factors.interactions, ...this.factors.connections,
      ...this.thresholdTags.map(rule => rule.tag), ...this.thresholdAliases.keys()])];
    const result: Candidate[] = [];
    for (const id of this.ids) {
      if (!id.startsWith(prefix)) continue;
      const match = id.slice(prefix.length).match(/^(.+)_([1-9]\d*)$/);
      const tags = match && parsePortraitTags(match[1], dictionary, this.thresholdAliases);
      if (!tags || (tags.includes('idle') && this.factors.events.some(tag => tags.includes(tag)))) {
        if (category) this.issues.set(id, '状態タグが未登録・曖昧・重複、または番号/idleとの組合せが不正です。');
        continue;
      }
      result.push({ id, tags, key: prefix + [...tags].sort().join('|') });
    }
    const orders = new Map<string, string>();
    for (const candidate of result) {
      const order = candidate.tags.join('|');
      if (orders.has(candidate.key) && orders.get(candidate.key) !== order) this.orderedGroups.add(candidate.key);
      orders.set(candidate.key, order);
    }
    this.cache.set(prefix, result); return result;
  }
}
