import { isJourney, sameLocation } from '../map/run';
import { MAP_STAGES } from '../data/map';
import { TURN_START_VOICE_STATUSES } from '../data/voices';
import { enemyIntentPool } from '../data/intentPools';
import { createInitialRunState, MAX_ENCOUNTER_ENEMIES, type RunStateSnapshot } from './RunState';
import type { RunSaveSlot } from './runSaves';
import type { BattleSceneSaveState, EpResidueSnapshot, SavedCardInstance } from './battleSave';
import { CARD_DEFINITIONS } from '../data/cards';
import { ENEMY_DEFINITIONS } from '../data/enemies';
import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { EVENT_BATTLES } from '../data/eventBattles';
import { CONVERSATIONS } from '../data/conversations';
import { selectConversationPages } from './conversationPages';
import { savedPortraitMarks } from './portraitOverlay';
import { EP_DAMAGE_PARTS, type EpDamagePart, type StatusEffect, type BattleEventSource } from './types';

/** 改名前のセーブに記録された曲IDを現行名へ移行する固定対応表。 */
const RENAMED_BGM_IDS: ReadonlyMap<string, string> = new Map([
  ['Unresolved', 'Obsidian Veil'],
  ['混濁の囁き', 'Frayed Reverie'],
  ['Wandering Melody1', 'Wild Grace'],
  ['Wandering Melody2', 'Lone Grace'],
  ['夢中の小悪魔', 'Wicked Poise'],
  ['Hollow Motif', 'Black Resolve'],
  ['Wobbly Woodpecker1', 'Velvet Gambit'],
  ['Wobbly Woodpecker2', 'Velvet Showdown'],
  ['Wobbly Waltz', 'Catnap Waltz'],
  ['Waltz of the Hollow Synth', 'Ether Waltz'],
  ['Drowsy Deck Draft', 'Amber Hour'],
  ['夢中の囁き', 'Tender Ember'],
  ['Nocturnal Elegance', 'Fallen Velvet'],
  ['Hollow Elegance', 'Sable Crown'],
  ['Breathtakingly Bittersweet1', 'Silken Bind'],
  ['Breathtakingly Bittersweet2', 'Silken Ease'],
  ['Unresolved Descent', 'Lightless'],
  ['Wobbly Combat Groove', 'Satin Edge'],
  ['Wobbly dungeon crawl1', 'Seraph’s Snare'],
  ['Wobbly dungeon crawl2', 'Seraph’s Reign'],
]);

export const SAVE_VERSION = 6;
export interface CompatibleSave { save: RunSaveSlot; repaired: boolean; restartedBattle: boolean }
const object = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const known = (registry: object, id: unknown): id is string => typeof id === 'string' && Object.prototype.hasOwnProperty.call(registry, id);

/** Whitelist persisted fields. Unknown IDs/fields never become executable game state. */
export function normalizeSave(value: unknown): CompatibleSave | undefined {
  const input = object(value);
  if (!Number.isInteger(input.slot) || Number(input.slot) < (input.scene === 'defeat' ? 1 : 0) || Number(input.slot) > (input.scene === 'defeat' ? 100 : 99)) return;
  let repaired = false;
  const bad = <T>(fallback: T): T => { repaired = true; return fallback; };
  const num = (v: unknown, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER): number =>
    typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : bad(fallback);
  const int = (v: unknown, fallback = 0, min = 0, max = Number.MAX_SAFE_INTEGER) => {
    const n = num(v, fallback, min, max); return Number.isInteger(n) ? n : bad(Math.floor(n));
  };
  const bool = (v: unknown, fallback = false) => typeof v === 'boolean' ? v : bad(fallback);
  const arr = (v: unknown): unknown[] => Array.isArray(v) ? v : bad([]);
  const ids = (v: unknown, registry: object, fallback: string[] = []) => v === undefined ? bad([...fallback]) : arr(v).filter(id => known(registry, id) || (bad(false)) ) as string[];
  const currentRelicId = (id: unknown) => id === 'reciprocity' ? 'essenceBarrier' : id;
  const savedRelics = (v: unknown, fallback?: string[]) =>
    ids(Array.isArray(v) ? v.map(currentRelicId) : v, RELIC_DEFINITIONS, fallback);
  const parts = (v: unknown): EpDamagePart[] => arr(v).filter(p => EP_DAMAGE_PARTS.includes(p as EpDamagePart) || bad(false)) as EpDamagePart[];
  const partRecord = (v: unknown, fallback?: Record<EpDamagePart, number>) => Object.fromEntries(EP_DAMAGE_PARTS.map(p => [p, num(object(v)[p], fallback?.[p] ?? 0)])) as Record<EpDamagePart, number>;
  const statusMap = (v: unknown): [StatusEffect, number][] => arr(v).flatMap(entry => {
    if (!Array.isArray(entry) || !known(STATUS_DESCRIPTIONS, entry[0])) return bad([]);
    return [[entry[0] as StatusEffect, num(entry[1])]];
  });
  const activeTurns = (v: unknown) => Object.fromEntries(statusMap(Object.entries(object(v))));
  const pairs = (v: unknown): [number, number][] => arr(v).flatMap(entry => Array.isArray(entry) && entry.length === 2
    ? [[int(entry[0]), int(entry[1])] as [number, number]] : bad([]));
  const d = createInitialRunState();
  const normalizeRun = (r: Record<string, unknown>): RunStateSnapshot => {
    const run: RunStateSnapshot = {
      stage: int(r.stage, d.stage, 1), battleIndex: int(r.battleIndex),
      eventBattleId: r.eventBattleId === undefined ? undefined : known(EVENT_BATTLES, r.eventBattleId) ? r.eventBattleId : bad(undefined),
      deckIds: ids(r.deckIds, CARD_DEFINITIONS, d.deckIds), relicIds: savedRelics(r.relicIds, d.relicIds),
      ...(r.encounterThreat != null ? { encounterThreat: int(r.encounterThreat, 1, 1) } : {}),
      encounterEnemyIds: ids(r.encounterEnemyIds, ENEMY_DEFINITIONS).slice(0, MAX_ENCOUNTER_ENEMIES),
      portraitMarks: savedPortraitMarks(r.portraitMarks),
      ...(r.edgingProgress ? { edgingProgress: {
        holds: int(object(r.edgingProgress).holds), releases: int(object(r.edgingProgress).releases),
        cardHolds: int(object(r.edgingProgress).cardHolds),
      } } : {}),
      playerHp: num(r.playerHp, d.playerHp), playerEp: num(r.playerEp), playerOrgasmCount: int(r.playerOrgasmCount),
      playerEpReserveValue: num(r.playerEpReserveValue), playerEpDamageByPart: partRecord(r.playerEpDamageByPart, d.playerEpDamageByPart),
      playerOrgasmByPart: partRecord(r.playerOrgasmByPart, d.playerOrgasmByPart), playerRecentOrgasmByPart: partRecord(r.playerRecentOrgasmByPart),
      playerArousalMark: r.playerArousalMark === true,
      playerSensitivityBonus: r.playerSensitivityBonus === undefined ? d.playerSensitivityBonus
        : Object.fromEntries(EP_DAMAGE_PARTS.map(part => [part, Math.min(1, int(object(r.playerSensitivityBonus)[part], 0, 0, 5))])) as typeof d.playerSensitivityBonus,
      playerStatuses: arr(r.playerStatuses).flatMap(v => { const s = object(v); return known(STATUS_DESCRIPTIONS, s.effect)
        ? [{ effect: s.effect as StatusEffect, stacks: num(s.stacks) }] : bad([]); }),
      playerStatusActiveTurns: activeTurns(r.playerStatusActiveTurns), battleLogs: [], nextBattleLogId: int(r.nextBattleLogId, 1, 1),
    };
    const logKinds = ['system', 'narration', 'quote', 'important', 'status'];
    run.battleLogs = arr(r.battleLogs).flatMap(v => {
      const e = object(v), t = object(e.text);
      if (!logKinds.includes(String(e.kind)) || !(typeof e.text === 'string' || (typeof t.en === 'string' && typeof t.ja === 'string'))) return bad([]);
      return [{ id: int(e.id), kind: e.kind as RunStateSnapshot['battleLogs'][number]['kind'],
        text: typeof e.text === 'string' ? e.text : { en: t.en as string, ja: t.ja as string },
        ...(e.spacing === undefined ? {} : { spacing: num(e.spacing) }) }];
    });
    run.nextBattleLogId = run.battleLogs.reduce((next, e) => Math.max(next, e.id + 1), run.nextBattleLogId);
    if (r.map) {
      if (isJourney(r.map) && MAP_STAGES[run.stage]) run.map=structuredClone(r.map);
      else bad(undefined);
    }
    return run;
  };
  const run = normalizeRun(object(input.run));
  let scene = ['battle', 'reward', 'novel', 'defeat', 'map'].includes(String(input.scene)) ? input.scene as RunSaveSlot['scene'] : bad('battle' as const);
  let sceneState: unknown;
  let restartedBattle = false;
  const s = object(input.sceneState);
  if (scene === 'battle') {
    const p = object(s.player), deck = object(s.deck);
    const enemyList = Array.isArray(s.enemies) ? s.enemies : [];
    // A broken encounter cannot safely retain links or continue mid-turn. Restart only that battle.
    const resumable = Object.keys(p).length > 0 && ['drawPile', 'hand', 'discardPile'].every(k => Array.isArray(deck[k]))
      && enemyList.length > 0 && enemyList.length === run.encounterEnemyIds.length
      && enemyList.every((e, i) => object(e).enemyId === run.encounterEnemyIds[i])
      && s.isPlayerTurn !== false;
    if (!resumable) { bad(undefined); restartedBattle = true; run.playerHp = Math.max(1, run.playerHp); }
    else {
      const turn = int(s.turn, 1, 1);
      const residue = (value: unknown): EpResidueSnapshot | undefined => {
        if (value === undefined) return undefined;
        const r = object(value);
        if (!Array.isArray(r.bands)) return bad(undefined);
        const ratio = (v: unknown) => num(v, 0, 0, 1);
        let end = 0;
        const bands = r.bands.slice(0, 64).flatMap(item => {
          const b = object(item), next = ratio(b.end);
          if (next <= end) return bad([]);
          end = next;
          return [{ end, age: int(b.age, 1, 1, 3), from: ratio(b.from), to: ratio(b.to) }];
        });
        const mark = (m: Record<string, unknown>) => ({ x: ratio(m.x), radius: num(m.radius, 4, 0, 16) });
        return {
          wet: ratio(r.wet), bands, fade: ratio(r.fade),
          beads: r.beads === undefined ? undefined : arr(r.beads).slice(0, 128).map(ratio),
          marks: r.marks === undefined ? undefined : arr(r.marks).slice(0, 512).map(m => mark(object(m))),
          drops: r.drops === undefined ? undefined : arr(r.drops).slice(0, 64).map(item => {
            const d = object(item);
            return { ...mark(d), height: num(d.height, 3, 0, 16), drift: num(d.drift, 0, -16, 16) };
          }),
        };
      };
      const combatant = (v: Record<string, unknown>, hp: number) => ({
        hp: num(v.hp, hp), ep: num(v.ep), block: num(v.block), statuses: statusMap(v.statuses),
        epResidue: residue(v.epResidue),
      });
      const enemies = enemyList.map((v, i) => {
        const e = object(v), def = ENEMY_DEFINITIONS[run.encounterEnemyIds[i]], special = object(e.specialIntent);
        const pool = typeof special.pool === 'string' ? special.pool : '';
        const intents = enemyIntentPool(def, pool);
        const specialIndex = e.specialIntent === undefined ? 0 : int(special.index);
        return { ...combatant(e, def.maxHp), enemyId: def.id,
          intentIndex: int(e.intentIndex, 0, 0, Math.max(0, def.intents.length - 1)),
          intentUsage: arr(e.intentUsage).flatMap(v => Array.isArray(v) && typeof v[0] === 'string' ? [[v[0], int(v[1])] as [string, number]] : bad([])),
          inOrgasmAftershocks: bool(e.inOrgasmAftershocks), hasForcedOrgasmAftershocksIntent: bool(e.hasForcedOrgasmAftershocksIntent),
          specialIntent: e.specialIntent === undefined ? undefined : intents[specialIndex] ? { pool, index: specialIndex } : bad(undefined) };
      });
      const usedUids = new Set<string>(); let nextUid = int(deck.nextUid, 1, 1);
      const cards = (v: unknown): SavedCardInstance[] => arr(v).flatMap(v => {
        const c = object(v); if (!known(CARD_DEFINITIONS, c.cardId)) return bad([]);
        const link = object(c.link); let savedLink: SavedCardInstance['link'];
        if (['purge', 'pullout', 'wriggleFree'].includes(c.cardId)) {
          // Legacy generated cards have no unambiguous enemy association: omit instead of targeting a different enemy.
          if (!Number.isInteger(link.enemyIndex) || !enemies[Number(link.enemyIndex)] || link.variant !== c.cardId
            || (c.cardId !== 'wriggleFree' && !known(STATUS_DESCRIPTIONS, link.status))) return bad([]);
          savedLink = { enemyIndex: Number(link.enemyIndex), variant: c.cardId as NonNullable<SavedCardInstance['link']>['variant'],
            status: c.cardId === 'wriggleFree' ? undefined : link.status as StatusEffect };
        }
        let uid = typeof c.uid === 'string' && c.uid ? c.uid : bad(`${c.cardId}-${nextUid++}`);
        if (usedUids.has(uid)) uid = bad(`${c.cardId}-${nextUid++}`);
        usedUids.add(uid); nextUid = Math.max(nextUid, Number(uid.match(/-(\d+)$/)?.[1] ?? 0) + 1);
        const definition = CARD_DEFINITIONS[c.cardId];
        const growth = object(c.choiceGrowth);
        const choiceGrowth = Object.fromEntries(definition.effects.filter(e => e.kind === 'chooseEffect').flatMap(effect => {
          const key = effect.textId ?? 'choice'; if (growth[key] === undefined) return [];
          const entry = object(growth[key]), max = effect.growthUses ?? 0;
          return [[key, { uses: int(entry.uses, 0, 0, max), levels: (effect.choices ?? []).map((_, i) => int(arr(entry.levels)[i], 0, 0, max)) }]];
        }));
        return [{ uid, cardId: c.cardId, link: savedLink,
          ...(typeof c.copiedByRelic === 'string' && RELIC_DEFINITIONS[c.copiedByRelic]?.comboRules?.copyCategory
            ? { copiedByRelic: c.copiedByRelic, overrides: { cost: 0, temporary: true } } : {}),
          generated: c.generated === undefined ? bad(Boolean(savedLink || definition.rarity === 'event')) : bool(c.generated),
          ...(Object.keys(choiceGrowth).length ? { choiceGrowth } : {}) }];
      });
      const drawPile = cards(deck.drawPile), hand = cards(deck.hand), discardPile = cards(deck.discardPile);
      const exhaustedPile = deck.exhaustedPile === undefined ? [] : cards(deck.exhaustedPile);
      const rt = object(s.statusRuntime), effects = object(s.turnEpEffects), touches = object(s.touchCounts);
      const validIndex = (v: unknown) => Number.isInteger(v) && Number(v) >= 0 && Number(v) < enemies.length;
      const hold = object(s.epHold);
      const result: BattleSceneSaveState = {
        ...(s.epHold === undefined ? {} : { epHold: {
          armed: bool(hold.armed),
          ...(hold.armed === true && known(CARD_DEFINITIONS, hold.sourceCardId) ? { sourceCardId: hold.sourceCardId } : {}),
          stored: arr(hold.stored).flatMap(value => {
            const entry = object(value);
            const hitParts = [...new Set(parts(entry.parts))];
            const amount = int(entry.amount, 0, 0, Number.MAX_VALUE);
            const multiplier = num(entry.multiplier, 1, 0, Number.MAX_VALUE);
            return amount && hitParts.length ? [{ amount, multiplier, parts: hitParts }] : [];
          }),
        } }),
        voiceTurn: s.voiceTurn === undefined ? undefined : {
          paid: int(object(s.voiceTurn).paid ?? 0),
          hpDamage: int(object(s.voiceTurn).hpDamage ?? 0),
          continuous: TURN_START_VOICE_STATUSES.find(id => id === object(s.voiceTurn).continuous),
          ...(object(s.voiceTurn).lastEnergyAftershocks === true ? {lastEnergyAftershocks:true} : {}),
          ...(object(s.voiceTurn).lastOralCard === true ? {lastOralCard:true} : {}),
        },
        ...(Array.isArray(s.portraitMarks) ? { portraitMarks: savedPortraitMarks(s.portraitMarks) } : {}),
        comboCounters: Object.fromEntries(Object.entries(object(s.comboCounters)).filter(([id]) => RELIC_DEFINITIONS[id]?.comboRules?.discardAttack).map(([id, value]) => [id, int(value, 0, 0, Math.max(0, (RELIC_DEFINITIONS[id].comboRules?.discardAttack?.every ?? 1) - 1))])),
        rngState: int(s.rngState, 1, 1, 0xffffffff), turn, orgasmHistory: arr(s.orgasmHistory).map(v => int(v)),
        isPlayerTurn: true, canEndTurn: bool(s.canEndTurn, true), selectedEnemyIndex: int(s.selectedEnemyIndex, 0, 0, enemies.length - 1),
        cardsPlayedThisTurn: int(s.cardsPlayedThisTurn), playerOrgasmsThisCycle: int(s.playerOrgasmsThisCycle),
        lastPlayedCardId: known(CARD_DEFINITIONS, s.lastPlayedCardId) ? s.lastPlayedCardId : undefined,
        playerEpReserveValue: num(s.playerEpReserveValue), completedTurnEvents: pairs(s.completedTurnEvents),
        overlayStatusesThisTurn: s.overlayStatusesThisTurn === undefined ? [] : ids(s.overlayStatusesThisTurn, STATUS_DESCRIPTIONS) as StatusEffect[],
        touchCounts: { dormantSigil: int(touches.dormantSigil), arousedSigil: int(touches.arousedSigil), body: int(touches.body), head: int(touches.head) },
        player: { ...combatant(p, run.playerHp), energy: num(p.energy), orgasmCount: int(p.orgasmCount, run.playerOrgasmCount),
          orgasmsThisBattle: int(p.orgasmsThisBattle), epDamageByPart: partRecord(p.epDamageByPart, run.playerEpDamageByPart), orgasmByPart: partRecord(p.orgasmByPart, run.playerOrgasmByPart),
          recentOrgasmByPart: partRecord(p.recentOrgasmByPart), statusActiveTurns: activeTurns(p.statusActiveTurns),
          statusDrainCounts: statusMap(p.statusDrainCounts), lastEpDamageParts: parts(p.lastEpDamageParts),
          epDamageRecords: arr(p.epDamageRecords).flatMap(v => { const e = object(v);
            if (!['card', 'enemyIntent', 'relic', 'status', 'system'].includes(String(e.source))) return bad([]);
            return [{ amount: num(e.amount), parts: parts(e.parts), causedOrgasm: bool(e.causedOrgasm),
              source: e.source as BattleEventSource, sourceName: typeof e.sourceName === 'string' ? e.sourceName : '',
              sourceId: typeof e.sourceId === 'string' ? e.sourceId : undefined }]; }) },
        enemies, deck: { drawPile, hand, discardPile, exhaustedPile, nextUid },
        shownTutorialTips: arr(s.shownTutorialTips).filter(v => typeof v === 'string') as string[],
      };
      // Older saves recorded these one-turn card effects separately from statuses.
      const migrateLink = (index: unknown, status: StatusEffect) => {
        if (!validIndex(index)) { bad(undefined); return; }
        const enemy = enemies[Number(index)];
        if (enemy.hp <= 0 || ENEMY_DEFINITIONS[enemy.enemyId].maxEp <= 0) return;
        if (!enemy.statuses.some(([id]) => id === status)) enemy.statuses.push([status, 1]);
        if (status === 'SharedSensation' && !result.player.statuses.some(([id]) => id === status)) result.player.statuses.push([status, 1]);
      };
      if (Array.isArray(effects.retaliation) && !result.player.statuses.some(([id]) => id === 'PleasureReflection')) {
        const stacks = effects.retaliation.filter(entry => Array.isArray(entry) && validIndex(entry[0])).length;
        if (stacks) result.player.statuses.push(['PleasureReflection', stacks]);
      }
      if (Array.isArray(effects.shared)) effects.shared.forEach(index => migrateLink(index, 'SharedSensation'));
      if (Array.isArray(effects.sensitivity)) for (const entry of effects.sensitivity) {
        if (Array.isArray(entry) && EP_DAMAGE_PARTS.includes(entry[1])) migrateLink(entry[0], 'SensitivityTransfer');
        else bad(undefined);
      }
      if (s.statusRuntime !== undefined) result.statusRuntime = {
        growth: [result.player, ...enemies].map((_, i) => Array.isArray(rt.growth) && rt.growth[i] !== undefined ? statusMap(rt.growth[i]) : []),
        turn, orgasmHistory: result.orgasmHistory, counted: statusMap(rt.counted),
        expiries: [result.player, ...enemies].map((owner, i) => {
          const entries = Array.isArray(rt.expiries) ? rt.expiries[i] : undefined;
          return entries === undefined ? bad(owner.statuses.filter(([id]) => STATUS_DESCRIPTIONS[id]?.durationTurns).map(([id, n]) => [id, turn + n])) : statusMap(entries);
        }),
      }; else bad(undefined);
      sceneState = result;
    }
  } else if (scene === 'map') {
    if (!run.map || run.map.phase==='battle') { delete run.map; bad(undefined); }
    run.playerHp=Math.max(1,run.playerHp);
  } else if (scene === 'defeat') {
    // An event can be retired. Its save must never fall back to a playable battle.
    sceneState = { conversationId: typeof s.conversationId === 'string' ? s.conversationId : undefined };
  } else if (scene === 'reward') {
    const cardIds = ids(s.cardIds, CARD_DEFINITIONS), relicIds = savedRelics(s.relicIds);
    const selectedRelicId = currentRelicId(s.selectedRelicId);
    sceneState = { cardIds, relicIds, selectedCardId: cardIds.includes(String(s.selectedCardId)) ? s.selectedCardId : undefined,
      selectedRelicId: typeof selectedRelicId === 'string' && relicIds.includes(selectedRelicId) ? selectedRelicId : undefined,
      victoryVoice: typeof s.victoryVoice === 'string' ? s.victoryVoice : undefined,
      portraitId: typeof s.portraitId === 'string' ? s.portraitId : undefined };
  } else if (known(CONVERSATIONS, s.conversationId) && CONVERSATIONS[s.conversationId].length) {
    const battleTurn = object(s.conversationContext).battleTurn;
    const conversationContext = s.completion === 'extra' || battleTurn === undefined ? undefined : { battleTurn: int(battleTurn) };
    const pageCount = selectConversationPages(CONVERSATIONS[s.conversationId], conversationContext).length;
    sceneState = { conversationId: s.conversationId, pageIndex: int(s.pageIndex, 0, 0, Math.max(0, pageCount - 1)),
      conversationContext, ...(s.defeatChoices === true ? { defeatChoices: true } : {}),
      eventBattleId: known(EVENT_BATTLES, s.eventBattleId) ? s.eventBattleId : undefined,
      nextAction: s.nextAction === 'newGame' ? 'newGame' : undefined,
      completion: ['battle', 'newGame', 'title', 'extra', 'map'].includes(String(s.completion)) ? s.completion : bad('title') };
  } else { scene = bad('battle'); restartedBattle = true; run.playerHp = Math.max(1, run.playerHp); }
  const preview = object(input.preview);
  const save: RunSaveSlot = { slot: Number(input.slot), savedAt: typeof input.savedAt === 'string' ? input.savedAt : bad(''),
    floor: int(input.floor, run.stage, 1), run, scene, sceneState,
    bgm: typeof input.bgm === 'string' ? RENAMED_BGM_IDS.get(input.bgm) ?? input.bgm
      : input.bgm === undefined || input.bgm === null ? input.bgm : bad(undefined),
    preview: { kind: scene, image: typeof preview.image === 'string' && /^data:image\/(webp|jpeg|png);base64,/.test(preview.image) ? preview.image : undefined,
      hp: num(preview.hp, run.playerHp), ep: num(preview.ep, run.playerEp),
      ...(preview.maxHp === undefined ? {} : { maxHp: num(preview.maxHp, 1, 1) }),
      ...(preview.maxEp === undefined ? {} : { maxEp: num(preview.maxEp, 1, 1) }),
      ...(preview.turn === undefined ? {} : { turn: int(preview.turn) }) } };
  if (save.slot !== 0 && input.locked === true) save.locked = true;
  if (input.battleOrigin && (scene === 'battle' || scene === 'novel') && !run.eventBattleId) {
    const origin = object(input.battleOrigin);
    const start = normalizeRun(object(origin.run));
    if (sameLocation(run.map,start.map) && start.stage === run.stage && start.battleIndex === run.battleIndex && !start.eventBattleId
      && start.encounterEnemyIds.length && start.playerHp > 0) {
      save.battleOrigin = { run: start, seed: int(origin.seed, 1, 1, 0xffffffff) };
    }
  }
  return { save, repaired, restartedBattle };
}
