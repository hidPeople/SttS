import { REACTION_UI, REACTION_ROUTES, REACTION_TABLES, SILENT_REACTION, NO_SPEECH } from '../data/reactions';
import { evaluateConditions, playerStateValues, statusGroupLevel } from './conditions';
import { connectedTargets, targetOccupancyFailure } from './comboRules';
import { FLAVOR_EVENTS, type BattleEventContext, type BattleFlavorLine, type CardCategoryRestriction,
  type ReactionFlag, type ReactionTable, type ReactionRule } from './types';
import { localize, type LocalizedText } from './localization';

import { reactionLine, type Reaction } from './reactionLayout';
export { reactionLine, type Reaction };

export interface ReactionInput {
  event: 'idle' | 'portrait' | 'card';
  blocked?: CardCategoryRestriction | 'condition';
  paidAftershocks?: boolean;
  peakedThisTurn?: boolean;
  previousCardName?: LocalizedText;
  heldAmount?: number;
  willPeak?: () => boolean;
  hover?: () => BattleFlavorLine[];
  display?: (line: LocalizedText) => string;
  /** Editors can retain the original localized entry even for identical lines. */
  renderLine?: (bubble: Reaction['bubble'], line: LocalizedText) => Reaction;
  previous?: string;
  prologue?: boolean;
  turn?: number;
  beforeConversation?: boolean;
  continuous?: string;
  intensity?: number;
}

/** Values shared by the battle and the editor. Counts start at one for each target family. */
export function portraitTouchValues(ctx: BattleEventContext, target: string, touchCount: number,
  prologue: boolean, turn: number, heldAmount: number) {
  if (target === 'sigil') return {touchCount, sigilAroused: ctx.player.hasStatus('TurnedOn')};
  const common = {
    touchCount, prologueTouch: prologue,
    prologueTouchDebilitated: prologue && (ctx.player.hasStatus('ExtremeFatigue') || ctx.player.hasStatus('Starvation')),
  };
  if (target !== 'head') return {...common, touchPartIsM: target === 'M'};
  return {...common, prologueBeforeTurn3: prologue && turn < 3,
    touchHeld: heldAmount > 0, touchHeldOrBreathless: heldAmount > 0 || !!playerStateValues(ctx).Breathless};
}

export function headTouchBubble(ctx: BattleEventContext) {
  const states = playerStateValues(ctx);
  return states.Breathless || states.Aroused ? REACTION_UI.headExcited : REACTION_UI.head;
}

function blockedFlags(ctx: BattleEventContext, request: ReactionInput, flags: Set<ReactionFlag>) {
  const card = ctx.card!;
  if (ctx.player.energy < card.cost) {
    flags.add('energy');
    if (request.paidAftershocks) flags.add('paidAftershocks');
  }
  const reason = request.blocked;
  if (!reason) return flags.has('energy');
  if (reason !== 'condition') {
    if (reason.rejectEvent === FLAVOR_EVENTS.Card.RejectCraving) flags.add('cravingLock');
    if (reason.rejectEvent === FLAVOR_EVENTS.Card.RejectBound) flags.add('boundLock');
    return true;
  }
  if (targetOccupancyFailure(card, ctx.selectedEnemy, ctx.enemies)) flags.add('connectionLock');
  if (card.connection && !card.connection.fallbackPart && !connectedTargets(card, ctx.enemies).length) flags.add('connectionLock');
  for (const c of [...card.conditions, ...card.availability?.conditions ?? []]) {
    if (evaluateConditions([c], ctx)) continue;
    if (c.playerState === 'Gagged' && flags.has('Gagged')) flags.add('mouthLock');
    if (c.kind === 'bodyPartStatus' || c.playerState === 'BoundOrConnected' ||
        (c.kind === 'status' && [c.status, ...c.statuses ?? []].some(id => id && /^(Bound|(?:Insert|Intruded)[MVA])$/.test(id)))) flags.add('connectionLock');
    if (c.playerState === 'Aroused' || c.status === 'TurnedOn' || c.status === 'Horny') flags.add('arousalLock');
  }
  return true;
}

export function reactionFlags(ctx: BattleEventContext, request: ReactionInput) {
  const flags = new Set<ReactionFlag>();
  if (ctx.player.hasStatus('EdgingAddiction1') || ctx.player.hasStatus('EdgingAddiction2') || ctx.player.hasStatus('EdgingAddiction3')) flags.add('edgingAddiction');
  if (request.peakedThisTurn) flags.add('peakedThisTurn');
  for (const [key, level] of Object.entries(playerStateValues(ctx))) if (level > 0) flags.add(key as ReactionFlag);
  for (const id of ['DesperateToCum', 'Frustrated', 'MultipleOrgasmsTorture'] as const) {
    if (ctx.player.hasStatus(id)) flags.add(id);
  }
  if (flags.has('MultipleOrgasmsTorture') || ctx.player.hasStatus('OrgasmsHell')) flags.add('orgasmCrisis');
  if (request.event === 'idle') {
    if (request.prologue) flags.add('prologue');
    for (const id of ['Starvation','Horny','InHeat','OrgasmsHell'] as const)
      if (ctx.player.hasStatus(id)) flags.add(id);
    if (flags.has('Horny') || flags.has('InHeat')) flags.add('mildDesire');
    // Keep the turn-start voice state for idle lines only, even after recovery.
    const prior = request.continuous;
    if (prior === 'MultipleOrgasmsTorture' || prior === 'OrgasmsHell') {
      flags.add(prior);
      flags.add('orgasmCrisis');
    }
    if (prior === 'MultipleOrgasms' || flags.has('orgasmCrisis')) flags.add('Breathless');
    for (const enemy of ctx.enemies) {
      if (enemy.isDefeated) continue;
      const {traits, id} = enemy.definition;
      if (enemy.hasStatus('InsertV') || enemy.hasStatus('InsertA')) {
        flags.add('vaConnected');
        flags.add('vaInserted');
        flags.add(traits?.includes('male') && !traits.includes('sexToy') ? 'maleInsert' : 'defensiveInsert');
      }
      if (enemy.hasStatus('IntrudedV') || enemy.hasStatus('IntrudedA')) {
        flags.add('vaConnected');
        flags.add('intrusion');
        if (['slime','slimeColony','aphrodisiacSlime'].includes(id)) flags.add('slimeIntrusion');
      }
    }
    if (flags.has('intrusion') || flags.has('defensiveInsert')) flags.add('defensiveConnection');
  } else for (const trait of ctx.selectedEnemy?.definition.traits ?? []) flags.add(trait);
  const card = ctx.card;
  if (card) {
    // Compare base names in one language, independent of UI language and situational display names.
    if (request.previousCardName && localize(request.previousCardName, 'ja') === localize(card.name, 'ja')) flags.add('sameCardName');
    for (const category of card.categories) flags.add(category);
    if (card.hpDamage || card.hpDrain || card.effects.some(e => e.kind === 'blockToHpDamage')) flags.add('enemyHp');
    if (card.epDamage) flags.add('enemyEp');
    if (card.selfEpDamage || card.selfEpDamagePercent) {
      flags.add('selfEp');
      if (!card.epDamage) flags.add('selfOnly');
    }
    if (card.effects.some(e => e.kind === 'epHold')) flags.add('hold');
    if (card.playerStatuses.some(s => s.effect === 'Escaping')) flags.add('escape');
    if (card.enemyStatuses.some(s => s.effect === 'Charm')) flags.add('charm');
  }
  if (statusGroupLevel(ctx.player.statuses, 'arousal') >= 1) flags.add('arousalLevel');
  const held = request.heldAmount ?? 0;
  if (held > 0) {
    flags.add('held');
    if (held >= ctx.player.effectiveMaxEp) flags.add('heldFull');
  }
  return flags;
}

function reactionRenderer(request: ReactionInput) {
  const display = request.display ?? localize;
  const render = request.renderLine ?? ((bubble, line) => reactionLine(bubble, display(line)));
  const format = (r: Reaction, rule: Pick<ReactionRule,'cry'|'link'>, quote?: ReactionRule['quotes'][number]) => {
    const cry = (typeof quote === 'object' ? quote.cry : undefined) ?? rule.cry;
    if (cry && cry !== 'normal') r.cry = cry;
    if (rule.link) r.link = reactionLine(r.bubble, display(rule.link)).text;
    return r;
  };
  return {format,render};
}

export function idleReactionPool(ctx: BattleEventContext, request: ReactionInput) {
  const options: Reaction[] = [], excluded: Reaction[] = [];
  const silent = (message:string) => ({options, excluded, group:'', message, rest:false});
  if (ctx.player.hp <= 0 || ctx.player.hasStatus('Fainted')) return silent('HP 0・失神中は待機台詞を表示しません。');
  if (request.prologue && ((request.turn ?? 1) < 3 || (request.turn === 3 && request.beforeConversation)))
    return silent('プロローグ3ターン目の会話終了まで待機台詞は出ません。');

  const flags = reactionFlags(ctx, request);
  const matches = (r:ReactionRule) => (!r.when || r.when.every(k => flags.has(k))) && evaluateConditions(r.conditions, ctx);
  const base = REACTION_TABLES.idle.filter(r => !r.idleFor && matches(r));
  if (!base.length) return silent('一致する基本候補がありません。');
  const pool = base[0].pool;
  const selected = base.filter(r => r.pool === pool);
  if (pool) selected.push(...REACTION_TABLES.idle.filter(r => r.idleFor?.includes(pool) && matches(r)));
  const high = (request.intensity ?? 0) >= REACTION_UI.idleIntensityBelow;
  const gagged = flags.has('Gagged');
  const {format,render} = reactionRenderer(request);
  const seen = new Set<string>();
  for (const rule of selected) {
    for (const quote of gagged && rule.gagged ? rule.gagged : rule.quotes) {
      const line = format(render(typeof quote === 'object' ? quote.bubble ?? rule.bubble : rule.bubble, quote), rule, quote);
      if (seen.has(line.text)) continue;
      seen.add(line.text);
      const skip = (high && !pool) || ((high || gagged) && line.speech);
      (skip ? excluded : options).push(line);
    }
  }
  const message = high && !pool ? '通常のヒントはボイス指標が下がるまで休止します。'
    : gagged || high ? '思考のみ抽選' : '';
  return {options, excluded, group:pool ?? '通常', message, rest:!!pool};
}

export function reactionOptions(ctx: BattleEventContext, request: ReactionInput): Reaction[] {
  if (request.event === 'idle') return idleReactionPool(ctx, request).options;
  const {format,render} = reactionRenderer(request);
  const single = (rule: ReactionRule) => [rule.quotes.length ? format(render(rule.bubble, rule.quotes[0]), rule, rule.quotes[0]) : reactionLine(rule.bubble, '（……。）')];
  if (ctx.player.hp <= 0 || ctx.player.hasStatus('Fainted')) return single(SILENT_REACTION);
  const flags = reactionFlags(ctx, request);
  let peak: boolean | undefined;
  const matches = (when?: ReactionFlag[]) => !when || when.every(key =>
    key === 'willPeak' ? (peak ??= !!request.willPeak?.()) : flags.has(key));
  const muted = flags.has('Gagged');
  const permitted = (pool: Reaction[]) => pool.length ? pool : single(NO_SPEECH);
  let tables: ReactionTable[];
  if (request.event !== 'card') tables = [request.event];
  else if (blockedFlags(ctx, request, flags)) tables = ['blocked'];
  else {
    const custom = request.hover?.().filter(line => line.kind === 'quote');
    if (custom?.length) {
      return permitted(custom.flatMap(line => {
        const reaction = format(render(line.bubble ?? 'cloud', line.text), line);
        if (!muted || !reaction.speech) return [reaction];
        const group = ctx.card?.flavors?.[FLAVOR_EVENTS.Card.Hover]?.find(entry => 'lines' in entry && entry.lines.includes(line));
        return [line, group].some(entry => entry?.conditions?.some(c => c.playerState === 'Gagged' && c.operator === 'has')) ? [reaction] : [];
      }));
    }
    tables = REACTION_ROUTES.find(route => matches(route.when))?.tables ?? ['utility'];
  }
  for (const table of tables) {
    const rows = REACTION_TABLES[table].filter(row => matches(row.when) && evaluateConditions(row.conditions, ctx));
    if (!rows.length) continue;
    const selected = rows[0].pool ? rows.filter(r => r.pool === rows[0].pool)
      : table === 'portrait' ? rows.filter(r => !r.pool && r.when?.join() === rows[0].when?.join()) : [rows[0]];
    return permitted(selected.flatMap(rule => {
      const explicit = rule.gagged || rule.when?.includes('Gagged');
      const lines = muted && rule.gagged ? rule.gagged : rule.quotes;
      return lines.map(t => format(render(typeof t==="object"?t.bubble??rule.bubble:rule.bubble, t), rule, t)).filter(r => !muted || explicit || !r.speech);
    }));
  }
  return single(NO_SPEECH);
}

export function chooseReaction(ctx: BattleEventContext, request: ReactionInput, random = Math.random) {
  const pool = reactionOptions(ctx, request);
  const others = request.previous ? pool.filter(r => r.text !== request.previous) : pool;
  const choices = others.length ? others : pool;
  return choices[Math.floor(random() * choices.length)];
}
