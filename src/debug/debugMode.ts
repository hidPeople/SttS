import { logical } from '../models/renderResolution';
import { playSe } from '../platform/soundEffects';
import { GAME_FONT } from '../ui/fonts';
import { onPrimaryClick } from '../ui/pointerActions';
import Phaser from 'phaser';
import { CARD_DEFINITIONS } from '../data/cards';
import { ENEMY_DEFINITIONS } from '../data/enemies';
import { RELIC_DEFINITIONS } from '../data/relics';
import { PART_SENSITIVITY_LEVELS, raisedGroupStatus, STATUS_DESCRIPTIONS, sensitivityStatusId, type BaseSensitivityLevel, type SensitivityLevel } from '../data/statuses';
import { heldEpTotal, resizeHeldEp, type EpHold } from '../models/epHold';
import type { EdgingProgress } from '../models/edging';
import { enemySpriteAssets } from '../models/sceneAssets';
import { ensureSprites } from '../ui/sprites';
import { Enemy, type Player } from '../models/Combatants';
import { localizeGameText as localize } from '../models/gameText';
import { RUN_STATE, sensitivityLevelForProgress, MAX_ENCOUNTER_ENEMIES, setCurrentEncounterEnemyIds } from '../models/RunState';
import { EP_DAMAGE_PARTS, type CardDefinition, type CardInstance, type EpDamagePart, type StatusEffect, type StatusOwner } from '../models/types';

// DEBUG_MODE_START
import { openMenuPage } from '../ui/menuPage';
import type { MapEffects } from '../map/effects';
// Debug-only code is isolated in this file. Runtime entry points must also check
// DEBUG_FEATURES_AVAILABLE and DEBUG_STATE.enabled before mutating game state.
export const DEBUG_FEATURES_AVAILABLE = true;

export const DEBUG_STATE = {
  enabled: import.meta.env.MODE !== 'windows-release',
  skipMapBattles: false,
  encounterThreatOverride: undefined as number | undefined,
};

const enemyLoadsInProgress = new WeakSet<Phaser.Scene>();

type DebugScene = Phaser.Scene & Record<string, any>;
// Player panels need only scene factories/input plus the combatant bindings.
type PlayerDebugScene = Pick<Phaser.Scene, 'add' | 'make' | 'input'> & Record<string, any> & {
  modalBack?: () => void;
  mapOnly?: boolean;
};
type DebugTarget = {
  id: string;
  label: string;
  value: any;
  owner: StatusOwner;
  disabled: boolean;
};

type DebugScrollArea = {
  content: Phaser.GameObjects.Container;
  setContentBottom: (bottom: number) => void;
};
type DebugScrollAreaOptions = {
  initialScroll?: number;
  onScroll?: (scroll: number) => void;
};
type DebugStatRow = {
  label: string;
  value: () => number;
  set: (value: number) => void;
  onRefresh?: () => void;
};
type DebugStatSelectionEntry = {
  row: DebugStatRow;
  setSelected: (selected: boolean) => void;
  refresh: () => void;
};
type DebugStatSelectionState = {
  selectedIds: Set<string>;
  entries: Map<string, DebugStatSelectionEntry>;
  primaryId?: string;
  anchorId?: string;
};
type DebugCardPileMode = 'deck' | 'hand' | 'discard';

const statusDebugScrollByTarget = new Map<string, number>();
const debugPanelScrollPositions = new Map<string, number>();
const DEBUG_MAX_HAND_SIZE = 10;
const DEBUG_COMPACT_ROW_HEIGHT = 42;
const DEBUG_PRESETS = {
  strong: { hp: 1000, energy: 20 },
  sensitivity: { level: 5 as const, orgasms: 1200, status: 'DesperateToCum' as StatusEffect },
};

const DEBUG_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
];

export function isDebugMode(): boolean {
  return DEBUG_FEATURES_AVAILABLE && DEBUG_STATE.enabled;
}

/** Reserve Ctrl+Z before Phaser routes Z to the selected card or menu item. */
export function installDebugTurnRewind(scene: Phaser.Scene & { rewindTurn(): boolean }): void {
  if (!isDebugMode()) return;
  const onKey = (event: KeyboardEvent) => {
    if (!isDebugMode() || !event.ctrlKey || event.altKey || event.metaKey || event.shiftKey
        || event.code !== 'KeyZ' || event.isComposing || scene.game.scene.getScenes(true).slice(-1)[0] !== scene) return;
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat && !enemyLoadsInProgress.has(scene)) scene.rewindTurn();
  };
  window.addEventListener('keydown', onKey, true);
  scene.events.once('shutdown', () => window.removeEventListener('keydown', onKey, true));
}

type BarDebugScene = Pick<Phaser.Scene, 'input' | 'events'> & Record<string, any>;
type DebugBars = { hpBg: Phaser.GameObjects.Rectangle; epBg: Phaser.GameObjects.Rectangle; hasEp: boolean };

export function installMapDebugBarControls(scene: Phaser.Scene, effects: MapEffects, bars: DebugBars,
  blocked: () => boolean, refresh: () => void): void {
  if (!isDebugMode()) return;
  const { player, run } = effects;
  installDebugBarControls({
    input: scene.input, events: scene.events, player, playerBars: bars, enemyViews: [],
    isModalOpen: blocked,
    playerEffectiveMaxEp: () => player.effectiveMaxEp,
    get playerEpReserveValue() { return run.playerEpReserveValue; },
    set playerEpReserveValue(value: number) { run.playerEpReserveValue = value; },
    updateHud() {
      player.hp = Math.max(1, player.hp);
      effects.sync();
      refresh();
    },
  });
}

export function installDebugBarControls(scene: BarDebugScene): void {
  if (!isDebugMode()) return;
  // Use the existing interactive Tips backgrounds, including bars recreated by enemy edits.
  let press: { bar: Phaser.GameObjects.Rectangle; pointer: number; time: number } | undefined;
  const available = () => isDebugMode() && !scene.isGameOver && !scene.isAnimating
    && !scene.conversation && !scene.isModalOpen();
  // Only defer player EP. Applying the first click immediately would temporarily
  // change the portrait and voice and could also lower the reset floor.
  const doubleMs = 400;
  let pending: { pointer: number; x: number; value: number; timer: ReturnType<typeof setTimeout> } | undefined;
  const finishSingle = () => {
    if (!pending) return;
    const { value, timer } = pending;
    clearTimeout(timer);
    pending = undefined;
    if (!available()) return;
    setPlayerEpForDebug(scene, value);
    scene.updateHud();
  };
  const down = (pointer: Phaser.Input.Pointer, bar: Phaser.GameObjects.Rectangle) => {
    press = undefined;
    if (pending && (pointer.button !== 0 || bar !== scene.playerBars.epBg)) finishSingle();
    if (pointer.button !== 0 || !available()) return;
    const matches = (bars: DebugBars) => bar === bars.hpBg || (bars.hasEp && bar === bars.epBg);
    if (matches(scene.playerBars) || scene.enemyViews.some(({ bars }: { bars: DebugBars }) => matches(bars))) {
      press = { bar, pointer: pointer.id, time: pointer.downTime };
    }
  };
  const up = (pointer: Phaser.Input.Pointer, bar: Phaser.GameObjects.Rectangle) => {
    const start = press;
    press = undefined;
    if (!start || start.bar !== bar || start.pointer !== pointer.id || start.time !== pointer.downTime
      || pointer.button !== 0 || !bar.visible || !bar.input || !available()) return;
    const view = scene.enemyViews.find(({ bars }: { bars: DebugBars }) => bar === bars.hpBg || bar === bars.epBg);
    const bars: DebugBars = view ? view.bars : scene.playerBars;
    const target: Enemy | Player = view ? view.enemy : scene.player;
    const hp = bar === bars.hpBg;
    if ((!hp && (bar !== bars.epBg || !bars.hasEp)) || (view && target.isDefeated)) return;
    const max = hp ? target.maxHp : view ? target.maxEp : scene.playerEffectiveMaxEp();
    const value = Math.ceil(Phaser.Math.Clamp(bar.input.localX, 0, bar.width) * max / bar.width);
    if (hp) target.hp = value;
    else if (view) target.ep = value;
    else if (pending && pending.pointer === pointer.id && Math.abs(pending.x - bar.input.localX) <= 6) {
      clearTimeout(pending.timer);
      pending = undefined;
      setPlayerEpFloorForDebug(scene, value);
    } else {
      finishSingle();
      pending = { pointer: pointer.id, x: bar.input.localX, value, timer: setTimeout(finishSingle, doubleMs) };
      return;
    }
    scene.updateHud();
  };
  scene.input.on('gameobjectdown', down);
  scene.input.on('gameobjectup', up);
  scene.events.once('shutdown', () => {
    if (pending) clearTimeout(pending.timer);
    scene.input.off('gameobjectdown', down);
    scene.input.off('gameobjectup', up);
  });
}

export function debugEncounterThreat(defaultThreat: number): number {
  if (!isDebugMode()) {
    return defaultThreat;
  }
  return DEBUG_STATE.encounterThreatOverride ?? defaultThreat;
}

export function installTitleDebugSequence(scene: Phaser.Scene): void {
  if (!DEBUG_FEATURES_AVAILABLE) {
    return;
  }

  let sequenceIndex = 0;
  scene.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
    if (!DEBUG_FEATURES_AVAILABLE) {
      return;
    }

    if (event.code === DEBUG_SEQUENCE[sequenceIndex]) {
      sequenceIndex += 1;
      if (sequenceIndex >= DEBUG_SEQUENCE.length) {
        DEBUG_STATE.enabled = true;
        sequenceIndex = 0;
        showDebugActivated(scene);
      }
      return;
    }

    sequenceIndex = event.code === DEBUG_SEQUENCE[0] ? 1 : 0;
  });
}

export function appendDebugSettingsButtons(scene: DebugScene, modalOverlay: Phaser.GameObjects.Container): void {
  if (!isDebugMode()) {
    return;
  }

  const buttons = [
    createDebugButton(scene, 1010, 258, 240, 50, 'DEBUG: デッキ操作', () => showDeckDebugPanel(scene)),
    createDebugButton(scene, 1010, 308, 240, 50, 'DEBUG: 能力値操作', () => showStatsDebugPanel(scene)),
    createDebugButton(scene, 1010, 358, 240, 50, 'DEBUG: 状態異常操作', () => showStatusDebugPanel(scene)),
    createDebugButton(scene, 1010, 408, 240, 50, 'DEBUG: レリック操作', () => showRelicDebugPanel(scene)),
    createDebugButton(scene, 1010, 458, 240, 50, 'DEBUG: 脅威度操作', () => showThreatDebugPanel(scene)),
    createDebugButton(scene, 1010, 508, 240, 50, 'DEBUG: 敵操作', () => showEnemyDebugPanel(scene)),
    createDebugButton(scene, 1195, 308, 130, 50, 'つよつよ', () => applyStrongDebugPreset(scene)),
    createDebugButton(scene, 1195, 358, 130, 50, '感度最大', () => applySensitivityDebugPreset(scene)),
    createDebugButton(scene, 1195, 408, 130, 50, 'フルレリック', () => addAllRelicsForDebug(scene)),
  ];

  modalOverlay.add(buttons);
}

/** Session-only. Do not override bosses or battles initiated by an event choice. */
export function shouldSkipMapBattle(kind: string): boolean {
  return isDebugMode() && DEBUG_STATE.skipMapBattles && kind === 'battle';
}

function mapPlayerPanel(scene: Phaser.Scene, page: Phaser.GameObjects.Container, back: () => void,
  effects: MapEffects, onEdit: () => void): PlayerDebugScene {
  const { player, run } = effects;
  const edgingProgress = { holds: 0, releases: 0, cardHolds: 0, ...run.edgingProgress };
  const panel = {
    add: scene.add, make: scene.make, input: scene.input,
    mapOnly: true, modalOverlay: page, showSettingsMenu: back,
    createMenuShade: (alpha: number) => scene.add.rectangle(640, 360, 1280, 720, 0x050607, alpha).setInteractive(),
    enemies: [], player, edgingProgress,
    playerEffectiveMaxEp: () => player.effectiveMaxEp,
    get playerEpReserveValue() { return run.playerEpReserveValue; },
    set playerEpReserveValue(value: number) { run.playerEpReserveValue = value; },
    updateHud() {
      if (!isDebugMode() || !page.active) return;
      clampPlayerAfterStatChange(panel);
      player.hp = Math.max(1, player.hp);
      run.playerEpReserveValue = Math.min(player.ep, run.playerEpReserveValue);
      if (edgingProgress.releases || edgingProgress.cardHolds || run.edgingProgress) run.edgingProgress = { ...edgingProgress };
      effects.sync();
      onEdit();
    },
  };
  // Escape/right-click destroys the menu page without passing through its back button.
  page.once('destroy', () => page.getData('debugCleanup')?.());
  return panel;
}

export function appendMapDebugButtons(scene: Phaser.Scene, menu: Phaser.GameObjects.Container,
  effects: MapEffects, onEdit: () => void): void {
  if (!isDebugMode()) return;
  const open = (show: (panel: PlayerDebugScene) => void) => {
    if (!isDebugMode()) return;
    openMenuPage(menu, (page, back) => {
      if (!isDebugMode()) { back(); return; }
      show(mapPlayerPanel(scene, page, back, effects, onEdit));
    });
  };
  const toggle = () => createDebugButton(scene, 1020, 408, 240, 50, '戦闘マスをスキップ', () => {
    if (!isDebugMode()) return;
    DEBUG_STATE.skipMapBattles = !DEBUG_STATE.skipMapBattles;
    checkbox.destroy();
    checkbox = toggle();
    menu.add(checkbox);
  }, { checkbox: true, checked: DEBUG_STATE.skipMapBattles });
  let checkbox = toggle();
  menu.add([
    createDebugButton(scene, 1020, 308, 240, 50, 'DEBUG: 能力値操作', () => open(showStatsDebugPanel)),
    createDebugButton(scene, 1020, 358, 240, 50, 'DEBUG: 状態異常操作', () => open(showStatusDebugPanel)),
    checkbox,
  ]);
}

function showDebugActivated(scene: Phaser.Scene): void {
  const text = scene.add.text(640, 500, 'DEBUG MODE ENABLED', {
    fontFamily: GAME_FONT,
    fontSize: '24px',
    fontStyle: 'bold',
    color: '#facc15',
  });
  text.setOrigin(0.5);
  text.setDepth(9000);
  scene.tweens.add({
    targets: text,
    alpha: 0,
    y: 470,
    delay: 650,
    duration: 900,
    onComplete: () => text.destroy(),
  });
}

function showDeckDebugPanel(scene: DebugScene, mode: DebugCardPileMode = 'hand'): void {
  const overlay = resetOverlay(scene);
  const { shade, panel, title, back } = createDebugPanel(scene, 'DEBUG: デッキ操作', 900, 600);
  overlay.add([shade, panel, title]);
  overlay.add([
    createDebugCardPileTab(scene, 420, 116, 'デッキ操作', mode === 'deck', () => showDeckDebugPanel(scene, 'deck')),
    createDebugCardPileTab(scene, 640, 116, '手札操作', mode === 'hand', () => showDeckDebugPanel(scene, 'hand')),
    createDebugCardPileTab(scene, 860, 116, '捨て札操作', mode === 'discard', () => showDeckDebugPanel(scene, 'discard')),
  ]);
  const scrollArea = createDebugScrollArea(scene, overlay, 190, 150, 900, 454, persistedDebugScroll(`card-${mode}`));
  const cards = Object.values(CARD_DEFINITIONS);

  cards.forEach((card, index) => {
    const x = 280 + (index % 3) * 250;
    const y = 188 + Math.floor(index / 3) * 58;
    const count = debugCardPileCount(scene, mode, card.id);
    const label = scene.add.text(x, y, `${localize(card.name)} (${count})`, debugTextStyle(15));
    let addButton: Phaser.GameObjects.Container | undefined;
    const add = createDebugButton(scene, x + 160, y + 10, 50, 40, '+', () => {
      const added = addCardForDebug(scene, mode, card);
      if (!added) {
        if (addButton) {
          showDebugButtonDenied(scene, addButton);
        }
        return;
      }
      refreshBattleScene(scene);
      showDeckDebugPanel(scene, mode);
    });
    addButton = add;
    const remove = createDebugButton(scene, x + 210, y + 10, 50, 40, '-', () => {
      removeCardForDebug(scene, mode, card.id);
      refreshBattleScene(scene);
      showDeckDebugPanel(scene, mode);
    });
    scrollArea.content.add([label, add, remove]);
  });

  scrollArea.setContentBottom(188 + Math.ceil(cards.length / 3) * 58 + 24);
  overlay.add(createDebugButton(scene, 640, 630, 180, 48, '戻る', back));
  overlay.setVisible(true);
}

// Only actual battle events run the promotion check and its dialogue.
function edgingStatRows(progress: EdgingProgress): DebugStatRow[] {
  const counter = (label: string, key: 'releases' | 'cardHolds') =>
    statRow(label, () => progress[key], value => {
      if (isDebugMode() && Number.isFinite(value)) {
        progress[key] = Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.trunc(value)));
      }
    });
  return [
    counter('我慢値の解放回数', 'releases'),
    counter('自慰でのイキ我慢発動回数', 'cardHolds'),
  ];
}

function showStatsDebugPanel(scene: PlayerDebugScene): void {
  const overlay = resetOverlay(scene);
  const { shade, panel, title, back } = createDebugPanel(scene, 'DEBUG: 能力値操作', 940, 650);
  overlay.add([shade, panel, title]);
  const scrollArea = createDebugScrollArea(scene, overlay, 250, 128, 780, 497);
  overlay.add(scene.add.text(285, 105, 'Ctrl: 複数選択　Shift: 範囲選択　Ctrl+Shift: 範囲追加', debugTextStyle(14)));
  if (scene.mapOnly) overlay.add(scene.add.text(690, 105, '最大HP・最大EPの変更はマップ滞在中のみ', debugTextStyle(14)));
  const player = scene.player;
  const holdRow = statRow('我慢値', () => heldEpTotal(scene.epHold), value => setHeldEpForDebug(scene, value));
  const rows = [
    statRow('最大HP', () => player.maxHp, (value) => setMutableNumber(player, 'maxHp', Math.max(1, value))),
    statRow('現在HP', () => player.hp, (value) => {
      const nextHp = Math.max(0, value);
      if (nextHp > player.maxHp) {
        setMutableNumber(player, 'maxHp', nextHp);
      }
      player.hp = Phaser.Math.Clamp(nextHp, 0, player.maxHp);
    }),
    ...(scene.mapOnly ? [] : [statRow('Block', () => player.block, (value) => { player.block = Math.max(0, value); })]),
    statRow('最大EP', () => player.maxEp, (value) => setMutableNumber(player, 'maxEp', Math.max(1, value))),
    statRow('現在EP', () => player.ep, (value) => setPlayerEpForDebug(scene, value)),
    statRow('快感値下限', () => scene.playerEpReserveValue, (value) => setPlayerEpFloorForDebug(scene, value)),
    ...(scene.mapOnly ? [] : [
      holdRow,
      statRow('最大エナジー', () => player.maxEnergy, (value) => setMutableNumber(player, 'maxEnergy', Math.max(0, value))),
      statRow('現在エナジー', () => player.energy, (value) => { player.energy = Math.max(0, value); }),
    ]),
    statRow('累計絶頂回数（感度倍率用）', () => player.orgasmCount, (value) => {
      player.orgasmCount = Math.max(0, Math.floor(value));
    }),
    ...EP_DAMAGE_PARTS.map((part) => statRow(`累計EP ${part}`, () => player.epDamageByPart[part], (value) => {
      player.epDamageByPart[part] = Math.max(0, value);
    })),
    ...EP_DAMAGE_PARTS.map((part) => statRow(`絶頂回数 ${part}`, () => player.orgasmByPart[part], (value) => {
      player.orgasmByPart[part] = Math.max(0, value);
    })),
    ...EP_DAMAGE_PARTS.map((part) => statRow(`最近の絶頂回数 ${part}`, () => player.recentOrgasmByPart[part], (value) => {
      player.recentOrgasmByPart[part] = Math.max(0, value);
    })),
    ...edgingStatRows(scene.edgingProgress),
  ];

  rows.forEach((row, index) => {
    const y = 143 + index * 34;
    const rowId = `stat-${index}`;
    scrollArea.content.add(scene.add.text(285, y, row.label, debugTextStyle(14)));
    if (row === holdRow) {
      const state = scene.add.text(941, y, '', debugTextStyle(14));
      row.onRefresh = () => state.setText(scene.epHold?.armed ? '待機中' : scene.epHold ? '蓄積中' : '未付与');
      row.onRefresh();
      scrollArea.content.add(state);
      scrollArea.content.add(createDebugButton(scene, 896, y + 10, 68, 32, 'STOP', () => {
        armEpHoldForDebug(scene);
        refreshDebugStatInputs(overlay);
      }));
    }
    scrollArea.content.add(createDebugNumberInput(scene, overlay, 535, y + 10, 80, 32, rowId, row, () => showStatsDebugPanel(scene)));
    [-100, -10, -1, 1, 10, 100].forEach((delta, buttonIndex) => {
      const widths = [48, 44, 40, 38, 46, 50];
      const xPositions = [610, 658, 700, 739, 781, 829];
      scrollArea.content.add(createDebugButton(scene, xPositions[buttonIndex], y + 10, widths[buttonIndex], 32, delta > 0 ? `+${delta}` : String(delta), () => {
        applyDebugStatDelta(scene, overlay, rowId, row, delta, () => showStatsDebugPanel(scene));
      }));
    });
  });

  scrollArea.setContentBottom(143 + rows.length * 34 + 24);
  overlay.add(createDebugButton(scene, 640, 668, 180, 42, '戻る', back));
  overlay.setVisible(true);
}

// A mark added to an already capped level must not lower it on an immediate undo.
const cappedArousalMarks = new WeakSet<Player>();

function toggleArousalMarkForDebug(scene: PlayerDebugScene): void {
  if (!isDebugMode()) return;
  const player: Player = scene.player;
  const enabled = !player.arousalMark;
  const levels = (Object.keys(STATUS_DESCRIPTIONS) as StatusEffect[]).filter(id =>
    STATUS_DESCRIPTIONS[id].exclusiveGroup === 'arousal');
  const current = levels.find(id => player.hasStatus(id));
  const rank = current ? STATUS_DESCRIPTIONS[current].groupRank ?? 0 : 0;
  const higher = raisedGroupStatus(player.statuses, 'arousal', 1);
  const capped = higher === current;
  const next = enabled ? higher : capped && cappedArousalMarks.has(player) ? current
    : levels.find(id => STATUS_DESCRIPTIONS[id].groupRank === Math.max(0, rank - 1));
  if (!next) return;
  if (enabled && capped) cappedArousalMarks.add(player);
  else cappedArousalMarks.delete(player);

  RUN_STATE.playerArousalMark = player.arousalMark = enabled;
  if (current !== next) {
    for (const id of levels) player.statuses.delete(id);
    player.addStatus(next, 1);
    if (enabled) scene.statusLabels?.add(player, next);
  } else {
    // The HUD retains the same icon at MAX.
    const icon = scene.statusIconViews?.get(scene.playerStatusIcons)?.get(next);
    icon?.getData('updateStacks')?.(1, enabled);
  }
  refreshBattleScene(scene);
}

function showStatusDebugPanel(scene: PlayerDebugScene, targetId = 'player'): void {
  const overlay = resetOverlay(scene);
  const { shade, panel, title, back } = createDebugPanel(scene, 'DEBUG: 状態異常操作', 980, 620);
  overlay.add([shade, panel, title]);
  const targets = debugTargets(scene);
  const target = targets.find((item) => item.id === targetId && !item.disabled) ?? targets.find((item) => !item.disabled) ?? targets[0];
  const scrollArea = createDebugScrollArea(scene, overlay, 170, 146, 940, 479, {
    initialScroll: statusDebugScrollByTarget.get(target.id) ?? 0,
    onScroll: (scroll) => statusDebugScrollByTarget.set(target.id, scroll),
  });
  const statuses = (Object.keys(STATUS_DESCRIPTIONS) as StatusEffect[]).filter((status) => !isSensitivityStatus(status));

  targets.forEach((item, index) => {
    overlay.add(createDebugButton(scene, 270 + index * 170, 120, 170, 40, item.label, () => showStatusDebugPanel(scene, item.id), { disabled: item.disabled }));
  });

  let startY = 185;
  if (target.owner === 'player' && !target.disabled) {
    scrollArea.content.add(scene.add.text(210, startY - 22, '開発レベル', debugTextStyle(17)));
    EP_DAMAGE_PARTS.forEach((part, index) => {
      const y = startY + index * DEBUG_COMPACT_ROW_HEIGHT;
      const level = sensitivityLevelForDebug(target.value, part);
      const marked = RUN_STATE.playerSensitivityBonus[part] > 0;
      const base = Math.max(0, level - Number(marked));
      const refresh = () => {
        const shown = sensitivityLevelForDebug(target.value, part);
        if (shown > level) scene.statusLabels?.add(target.value, sensitivityStatusId(part, shown as SensitivityLevel));
        refreshBattleScene(scene);
        showStatusDebugPanel(scene, target.id);
      };
      scrollArea.content.add(scene.add.text(210, y, `${part}: Lv.${level}`, debugTextStyle(15)));
      for (let nextLevel = 0; nextLevel <= 5; nextLevel += 1) {
        scrollArea.content.add(createDebugButton(scene, 330 + nextLevel * 48, y + 10, 48, 40, String(nextLevel), () => {
          setSensitivityLevelForDebug(target.value, part, nextLevel);
          refresh();
        }, { disabled: base === nextLevel }));
      }
      scrollArea.content.add(createDebugButton(scene, 630, y + 10, 64, 40, '刻印', () => {
        RUN_STATE.playerSensitivityBonus[part] = marked ? 0 : 1;
        syncSensitivityForDebug(target.value, part, base);
        refresh();
      }, { checked: marked }));
    });
    scrollArea.content.add(createDebugButton(scene, 769, startY + 10, 158, 40, '欲情Lv刻印', () => {
      toggleArousalMarkForDebug(scene);
      showStatusDebugPanel(scene, target.id);
    }, { checked: target.value.arousalMark, checkbox: true }));
    startY += EP_DAMAGE_PARTS.length * DEBUG_COMPACT_ROW_HEIGHT + 20;
  } else {
    scrollArea.content.add(scene.add.text(210, startY - 18, '開発レベルはPlayer専用', debugTextStyle(15, true)));
    startY += 22;
  }

  statuses.forEach((status, index) => {
    const x = 210 + (index % 3) * 305;
    const y = startY + Math.floor(index / 3) * DEBUG_COMPACT_ROW_HEIGHT;
    const statusDefinition = STATUS_DESCRIPTIONS[status];
    const derivedPlayerStatus = target.owner === 'player' && (statusDefinition.sharesReceivedEp || statusDefinition.groupRank === 0);
    const disabled = target.disabled || !statusDefinition.allowedOwners.includes(target.owner) || Boolean(derivedPlayerStatus);
    const stacks = target.value.statuses.get(status) ?? 0;
    scrollArea.content.add(scene.add.text(x, y, `${localize(statusDefinition.name)} (${stacks})`, debugTextStyle(15, disabled)));
    scrollArea.content.add(createDebugButton(scene, x + 190, y + 10, 50, 40, '+', () => {
      if (target.owner === 'player' && statusDefinition.exclusiveGroup === 'arousal') cappedArousalMarks.delete(scene.player);
      if (statusDefinition.exclusiveGroup) {
        for (const id of target.value.statuses.keys() as Iterable<StatusEffect>) {
          if (STATUS_DESCRIPTIONS[id]?.exclusiveGroup === statusDefinition.exclusiveGroup) target.value.statuses.delete(id);
        }
      }
      target.value.addStatus(status, 1);
      scene.statusLabels?.add(target.value, status);
      refreshBattleScene(scene);
      showStatusDebugPanel(scene, target.id);
    }, { disabled: disabled || Boolean(statusDefinition.requiresEp && target.value.maxEp <= 0) }));
    scrollArea.content.add(createDebugButton(scene, x + 240, y + 10, 50, 40, '消', () => {
      target.value.statuses.delete(status);
      if (target.owner === 'player' && statusDefinition.exclusiveGroup) scene.player.restoreGroupDefaults();
      refreshBattleScene(scene);
      showStatusDebugPanel(scene, target.id);
    }, { disabled: disabled || stacks <= 0 || (target.owner === 'player' && target.value.arousalMark && status === 'Horny') }));
  });

  scrollArea.setContentBottom(startY + Math.ceil(statuses.length / 3) * DEBUG_COMPACT_ROW_HEIGHT + 12);
  overlay.add(createDebugButton(scene, 640, 655, 180, 48, '戻る', back));
  overlay.setVisible(true);
}

function showRelicDebugPanel(scene: DebugScene): void {
  const overlay = resetOverlay(scene);
  const { shade, panel, title, back } = createDebugPanel(scene, 'DEBUG: レリック操作', 900, 560);
  overlay.add([shade, panel, title]);
  const scrollArea = createDebugScrollArea(scene, overlay, 210, 112, 860, 492, persistedDebugScroll('relic'));
  const relics = Object.values(RELIC_DEFINITIONS);

  relics.forEach((relic, index) => {
    const x = 250 + (index % 2) * 390;
    const y = 145 + Math.floor(index / 2) * DEBUG_COMPACT_ROW_HEIGHT;
    const owned = scene.player.relicIds.includes(relic.id);
    scrollArea.content.add(scene.add.text(x, y, `${localize(relic.name)} [${relic.rarity}] ${owned ? '装備中' : ''}`, debugTextStyle(15)));
    scrollArea.content.add(createDebugButton(scene, x + 245, y + 10, 60, 40, '追加', () => {
      addRelicForDebug(scene, relic.id);
      showRelicDebugPanel(scene);
    }, { disabled: owned }));
    scrollArea.content.add(createDebugButton(scene, x + 305, y + 10, 60, 40, '削除', () => {
      removeRelicForDebug(scene, relic.id);
      showRelicDebugPanel(scene);
    }, { disabled: !owned }));
  });

  scrollArea.setContentBottom(145 + Math.ceil(relics.length / 2) * DEBUG_COMPACT_ROW_HEIGHT + 12);
  overlay.add(createDebugButton(scene, 640, 630, 180, 48, '戻る', back));
  overlay.setVisible(true);
}

function showThreatDebugPanel(scene: DebugScene): void {
  const overlay = resetOverlay(scene);
  const { shade, panel, title, back } = createDebugPanel(scene, 'DEBUG: ステージ脅威度操作', 680, 360);
  overlay.add([shade, panel, title]);
  const scrollArea = createDebugScrollArea(scene, overlay, 420, 245, 440, 210);
  const defaultThreat = Math.min(3, RUN_STATE.battleIndex + 1);
  const current = DEBUG_STATE.encounterThreatOverride ?? defaultThreat;
  scrollArea.content.add([
    scene.add.text(480, 285, `通常値: ${defaultThreat}`, debugTextStyle(20)),
    scene.add.text(480, 330, `現在値: ${current}`, debugTextStyle(24)),
    createDebugButton(scene, 720, 295, 85, 44, '-1', () => {
      DEBUG_STATE.encounterThreatOverride = Math.max(1, current - 1);
      showThreatDebugPanel(scene);
    }),
    createDebugButton(scene, 805, 295, 85, 44, '+1', () => {
      DEBUG_STATE.encounterThreatOverride = Math.max(1, current + 1);
      showThreatDebugPanel(scene);
    }),
    createDebugButton(scene, 720, 350, 170, 44, '通常値に戻す', () => {
      DEBUG_STATE.encounterThreatOverride = undefined;
      showThreatDebugPanel(scene);
    }),
  ]);
  scrollArea.setContentBottom(410);
  overlay.add(createDebugButton(scene, 640, 500, 180, 48, '戻る', back));
  overlay.setVisible(true);
}

function showEnemyDebugPanel(scene: DebugScene): void {
  const overlay = resetOverlay(scene);
  const { shade, panel, title, back } = createDebugPanel(scene, 'DEBUG: 敵操作', 960, 590);
  overlay.add([shade, panel, title]);
  const scrollArea = createDebugScrollArea(scene, overlay, 180, 105, 920, 505, persistedDebugScroll('enemy'));
  const enemies = Object.values(ENEMY_DEFINITIONS);
  const currentNames = enemyDebugDisplayNames(scene);

  scrollArea.content.add(scene.add.text(205, 118, '出現中の敵', debugTextStyle(18)));
  let currentEnemyBottom = 155;
  scene.enemies.forEach((enemy: Enemy, index: number) => {
    const y = currentEnemyBottom;
    scrollArea.content.add(scene.add.text(205, y, `${index + 1}. ${currentNames[index] ?? localize(enemy.definition.name)}`, debugTextStyle(15)));
    scrollArea.content.add(createDebugButton(scene, 460, y + 11, 80, 40, '削除', () => {
      if (isLastAliveEnemy(scene, enemy)) {
        showDebugVictoryConfirmPanel(scene, enemy);
        return;
      }
      scene.enemies.splice(index, 1);
      rebuildEnemyViews(scene, Math.min(index, scene.enemies.length - 1));
      showEnemyDebugPanel(scene);
    }));
    const rows = [statRow('現在HP', () => enemy.hp, (value) => {
      enemy.hp = Phaser.Math.Clamp(value, 0, enemy.maxHp);
    })];
    if (enemy.maxEp > 0) {
      rows.push(statRow('現在EP', () => enemy.ep, (value) => {
        enemy.ep = Phaser.Math.Clamp(value, 0, enemy.maxEp);
      }));
    }
    const rerender = () => showEnemyDebugPanel(scene);
    rows.forEach((row, rowIndex) => {
      const rowId = `enemy-stat-${index}-${rowIndex}`;
      const rowY = y + 46 + rowIndex * 32;
      scrollArea.content.add(scene.add.text(205, rowY - 10, row.label, debugTextStyle(14)));
      scrollArea.content.add(createDebugNumberInput(scene, overlay, 300, rowY, 60, 32, rowId, row, rerender));
      [-100, -10, -1, 1, 10, 100].forEach((delta, buttonIndex) => {
        scrollArea.content.add(createDebugButton(scene, 358 + buttonIndex * 42, rowY, 42, 32, delta > 0 ? `+${delta}` : String(delta), () => {
          applyDebugStatDelta(scene, overlay, rowId, row, delta, rerender);
        }));
      });
    });
    currentEnemyBottom += 80 + (rows.length - 1) * 32;
  });

  scrollArea.content.add(scene.add.text(610, 118, '敵プール', debugTextStyle(18)));
  enemies.forEach((definition, index) => {
    const y = 155 + index * 44;
    const count = scene.enemies.filter((enemy: Enemy) => enemy.definition.id === definition.id).length;
    scrollArea.content.add(scene.add.text(610, y, `${localize(definition.name)} (${count})`, debugTextStyle(15)));
    scrollArea.content.add(createDebugButton(scene, 850, y + 11, 80, 40, '追加', async () => {
      if (enemyLoadsInProgress.has(scene)) return;
      enemyLoadsInProgress.add(scene);
      try {
        if (!await ensureSprites(scene, enemySpriteAssets([definition])) || !panel.active) return;
      } finally { enemyLoadsInProgress.delete(scene); }
      if (definition.isGiant) {
        scene.enemies.splice(0, scene.enemies.length, new Enemy(definition));
        rebuildEnemyViews(scene, 0);
      } else {
        const giantIndex = scene.enemies.findIndex((enemy: Enemy) => enemy.definition.isGiant);
        if (giantIndex >= 0) {
          scene.enemies.splice(giantIndex, 1);
        }
        scene.enemies.push(new Enemy(definition));
        rebuildEnemyViews(scene, scene.enemies.length - 1);
      }
      showEnemyDebugPanel(scene);
    }, { disabled: !definition.isGiant && scene.enemies.length >= MAX_ENCOUNTER_ENEMIES }));
  });

  scrollArea.setContentBottom(Math.max(currentEnemyBottom, 155 + enemies.length * 44) + 24);
  overlay.add(createDebugButton(scene, 640, 640, 180, 48, '戻る', back));
  overlay.setVisible(true);
}

function showDebugVictoryConfirmPanel(scene: DebugScene, enemy: Enemy): void {
  const overlay = resetOverlay(scene);
  const { shade, panel, title, back } = createDebugPanel(scene, 'DEBUG: 戦闘勝利確認', 620, 280, showEnemyDebugPanel);
  overlay.add([
    shade,
    panel,
    title,
    scene.add.text(640, 300, '最後の敵です。戦闘に勝利しますか？', {
      ...debugTextStyle(20),
      align: 'center',
    }).setOrigin(0.5),
    createDebugButton(scene, 555, 405, 170, 48, 'はい', () => {
      void forceDebugVictory(scene, enemy);
    }),
    createDebugButton(scene, 725, 405, 170, 48, 'いいえ', back),
  ]);
  overlay.setVisible(true);
}

function createDebugCardPileTab(
  scene: DebugScene,
  x: number,
  y: number,
  labelText: string,
  selected: boolean,
  onClick: () => void,
): Phaser.GameObjects.Container {
  const button = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, 220, 40, selected ? 0xfacc15 : 0x334155, 1);
  bg.setStrokeStyle(2, selected ? 0xfff2a8 : 0x64748b, selected ? 1 : 0.9);
  const label = scene.add.text(0, 0, labelText, {
    fontFamily: GAME_FONT,
    fontSize: '14px',
    fontStyle: 'bold',
    color: selected ? '#1f2937' : '#f8fafc',
  });
  label.setOrigin(0.5);
  if (!selected) {
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(0x475569));
    bg.on('pointerout', () => bg.setFillStyle(0x334155));
    onPrimaryClick(bg, (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation();
      onClick();
    });
  }
  button.add([bg, label]);
  button.setDepth(7100);
  return button;
}

function showDebugButtonDenied(scene: DebugScene, button: Phaser.GameObjects.Container): void {
  const bg = button.getAt(0) as Phaser.GameObjects.Rectangle | undefined;
  const baseX = (button.getData('debugBaseX') as number | undefined) ?? button.x;
  button.setX(baseX);
  bg?.setFillStyle(0x991b1b, 1);
  bg?.setStrokeStyle(2, 0xfca5a5, 1);
  scene.tweens.killTweensOf(button);
  scene.tweens.add({
    targets: button,
    x: baseX + 7,
    duration: 30,
    yoyo: true,
    repeat: 4,
    ease: 'Sine.easeInOut',
    onComplete: () => {
      button.setX(baseX);
      bg?.setFillStyle(0x514826, 1);
      bg?.setStrokeStyle(2, 0xfacc15, 0.9);
    },
  });
}

function createDebugPanel<T extends PlayerDebugScene>(scene: T, label: string, width: number, height: number, parent: (scene: T) => void = showSettingsMenuFromDebug): {
  shade: Phaser.GameObjects.Rectangle;
  panel: Phaser.GameObjects.Rectangle;
  title: Phaser.GameObjects.Text;
  back: () => void;
} {
  const shade = scene.createMenuShade(0.62);
  const back = () => { playSe('back'); parent(scene); };
  scene.modalBack = () => parent(scene); // goBack already plays the sound for right click / Esc.
  onPrimaryClick(shade, back);
  const panel = scene.add.rectangle(640, 360, width, height, 0x1d2633, 0.98);
  panel.setStrokeStyle(3, 0xfacc15, 0.95);
  panel.setInteractive();
  const title = scene.add.text(640, 82, label, {
    fontFamily: GAME_FONT,
    fontSize: '28px',
    fontStyle: 'bold',
    color: '#facc15',
  });
  title.setOrigin(0.5);
  return { shade, panel, title, back };
}

function createDebugScrollArea(
  scene: PlayerDebugScene,
  overlay: Phaser.GameObjects.Container,
  x: number,
  y: number,
  width: number,
  height: number,
  options: DebugScrollAreaOptions = {},
): DebugScrollArea {
  const content = scene.add.container(0, 0);
  content.setDepth(7100);

  const maskGraphics = scene.make.graphics({});
  maskGraphics.fillStyle(0xffffff, 1);
  maskGraphics.fillRect(x, y, width, height);
  const mask = maskGraphics.createGeometryMask();
  content.setMask(mask);

  const trackHeight = height - 8;
  const track = scene.add.rectangle(x + width - 8, y + height / 2, 5, trackHeight, 0x0f172a, 0.75);
  const thumb = scene.add.rectangle(x + width - 8, y + 18, 7, 36, 0xfacc15, 0.9);
  track.setDepth(7200);
  thumb.setDepth(7201);
  track.setVisible(false);
  thumb.setVisible(false);

  let contentBottom = y + height;
  let scroll = Math.max(0, options.initialScroll ?? 0);

  const applyScroll = () => {
    const maxScroll = Math.max(0, contentBottom - (y + height));
    scroll = Phaser.Math.Clamp(scroll, 0, maxScroll);
    content.setY(-scroll);
    options.onScroll?.(scroll);
    const hasOverflow = maxScroll > 0;
    track.setVisible(hasOverflow);
    thumb.setVisible(hasOverflow);
    if (!hasOverflow) {
      return;
    }

    const contentHeight = Math.max(height, contentBottom - y);
    const thumbHeight = Phaser.Math.Clamp((height / contentHeight) * trackHeight, 36, trackHeight);
    const thumbTravel = trackHeight - thumbHeight;
    const ratio = maxScroll > 0 ? scroll / maxScroll : 0;
    thumb.setDisplaySize(7, thumbHeight);
    thumb.setY(y + 4 + thumbHeight / 2 + thumbTravel * ratio);
  };

  const wheelHandler = (pointer: Phaser.Input.Pointer, _gameObjects: Phaser.GameObjects.GameObject[], _deltaX: number, deltaY: number) => {
    if (!overlay.visible) {
      return;
    }
    if (logical(pointer.x) < x || logical(pointer.x) > x + width || logical(pointer.y) < y || logical(pointer.y) > y + height) {
      return;
    }
    scroll += deltaY > 0 ? 42 : -42;
    applyScroll();
  };

  scene.input.on('wheel', wheelHandler);
  addDebugCleanup(overlay, () => {
    scene.input.off('wheel', wheelHandler);
    mask.destroy();
    maskGraphics.destroy();
  });

  overlay.add([content, track, thumb]);
  // Geometry masks only clip drawing in Phaser. Clip row hit tests as well so
  // scrolled-away buttons cannot intercept the fixed target tabs or footer.
  const clippedInputs = new WeakSet<Phaser.GameObjects.GameObject>();
  const point = new Phaser.Math.Vector2();
  const clipInputs = (object: Phaser.GameObjects.GameObject) => {
    if (object instanceof Phaser.GameObjects.Container) object.list.forEach(clipInputs);
    if (!object.input || clippedInputs.has(object)) return;
    clippedInputs.add(object);
    const callback = object.input.hitAreaCallback;
    const shape = object as Phaser.GameObjects.Rectangle;
    object.input.hitAreaCallback = (area, localX, localY, gameObject) => {
      shape.getWorldTransformMatrix().transformPoint(localX - shape.displayOriginX, localY - shape.displayOriginY, point);
      return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height
        && callback(area, localX, localY, gameObject);
    };
  };
  return {
    content,
    setContentBottom: (bottom: number) => {
      contentBottom = bottom;
      content.list.forEach(clipInputs);
      applyScroll();
    },
  };
}

function createDebugNumberInput(
  scene: PlayerDebugScene,
  overlay: Phaser.GameObjects.Container,
  x: number,
  y: number,
  width: number,
  height: number,
  id: string,
  row: DebugStatRow,
  rerender: () => void,
): Phaser.GameObjects.Container {
  const input = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, width, height, 0x0f172a, 1);
  bg.setStrokeStyle(1, 0x64748b, 0.9);
  const label = scene.add.text(0, 0, String(row.value()), {
    fontFamily: GAME_FONT,
    fontSize: '14px',
    color: '#f8fafc',
  });
  label.setOrigin(0.5);
  bg.setInteractive({ useHandCursor: true });

  const setSelected = (selected: boolean) => {
    bg.setStrokeStyle(selected ? 2 : 1, selected ? 0xfacc15 : 0x64748b, selected ? 1 : 0.9);
  };
  const refresh = () => {
    label.setText(String(row.value()));
    row.onRefresh?.();
  };

  const selectionState = debugStatSelectionState(overlay);
  selectionState.entries.set(id, { row, setSelected, refresh });
  addDebugCleanup(overlay, () => {
    selectionState.entries.delete(id);
    selectionState.selectedIds.delete(id);
    if (selectionState.primaryId === id) {
      selectionState.primaryId = undefined;
    }
    if (selectionState.anchorId === id) selectionState.anchorId = undefined;
  });

  onPrimaryClick(bg, (pointer: Phaser.Input.Pointer) => {
    const event = pointer.event as MouseEvent | undefined;
    selectDebugStat(selectionState, id, Boolean(event?.ctrlKey || event?.metaKey), Boolean(event?.shiftKey));
  });

  const keyHandler = (event: KeyboardEvent) => {
    const state = debugStatSelectionState(overlay);
    if (state.primaryId !== id) {
      return;
    }
    if (!event.ctrlKey && !event.metaKey) {
      return;
    }

    const key = event.key.toLowerCase();
    if (key !== 'c' && key !== 'v') {
      return;
    }

    event.preventDefault();
    if (key === 'c') {
      void navigator.clipboard?.writeText(String(row.value()));
      return;
    }

    void navigator.clipboard?.readText().then((text) => {
      if (!overlay.active || !isDebugMode() || debugStatSelectionState(overlay).primaryId !== id) {
        return;
      }
      const pasted = text.trim();
      if (/^-?[0-9]+$/.test(pasted)) {
        applyDebugStatValueToSelection(scene, overlay, Number.parseInt(pasted, 10), rerender);
      }
    });
  };

  scene.input.keyboard?.on('keydown', keyHandler);
  addDebugCleanup(overlay, () => scene.input.keyboard?.off('keydown', keyHandler));

  input.add([bg, label]);
  input.setDepth(7100);
  return input;
}

function addDebugCleanup(overlay: Phaser.GameObjects.Container, cleanup: () => void): void {
  const previousCleanup = overlay.getData('debugCleanup') as (() => void) | undefined;
  overlay.setData('debugCleanup', () => {
    previousCleanup?.();
    cleanup();
  });
}

function persistedDebugScroll(key: string): DebugScrollAreaOptions {
  return {
    initialScroll: debugPanelScrollPositions.get(key) ?? 0,
    onScroll: (scroll) => debugPanelScrollPositions.set(key, scroll),
  };
}

function debugStatSelectionState(overlay: Phaser.GameObjects.Container): DebugStatSelectionState {
  const existing = overlay.getData('debugStatSelection') as DebugStatSelectionState | undefined;
  if (existing) {
    return existing;
  }

  const state: DebugStatSelectionState = {
    selectedIds: new Set<string>(),
    entries: new Map<string, DebugStatSelectionEntry>(),
  };
  overlay.setData('debugStatSelection', state);
  addDebugCleanup(overlay, () => overlay.setData('debugStatSelection', undefined));
  return state;
}

function selectDebugStat(state: DebugStatSelectionState, id: string, multiSelect: boolean, rangeSelect: boolean): void {
  const ids = [...state.entries.keys()];
  if (!state.entries.has(id)) return;
  const anchor = state.anchorId ?? id;
  const anchorIndex = ids.indexOf(anchor);
  if (rangeSelect && anchorIndex >= 0) {
    if (!multiSelect) state.selectedIds.clear();
    const end = ids.indexOf(id);
    ids.slice(Math.min(anchorIndex, end), Math.max(anchorIndex, end) + 1).forEach(key => state.selectedIds.add(key));
    state.anchorId = anchor;
    state.primaryId = id;
  } else {
    if (!multiSelect) state.selectedIds.clear();
    if (multiSelect && state.selectedIds.has(id)) state.selectedIds.delete(id);
    else state.selectedIds.add(id);
    state.anchorId = id;
    state.primaryId = state.selectedIds.has(id) ? id : state.selectedIds.values().next().value;
  }
  state.entries.forEach((entry, key) => entry.setSelected(state.selectedIds.has(key)));
}

function selectedDebugStatEntries(
  overlay: Phaser.GameObjects.Container,
  fallbackId: string,
  fallbackRow: DebugStatRow,
): DebugStatSelectionEntry[] {
  const state = debugStatSelectionState(overlay);
  if (state.selectedIds.has(fallbackId)) {
    const entries = Array.from(state.selectedIds)
      .map((id) => state.entries.get(id))
      .filter((entry): entry is DebugStatSelectionEntry => Boolean(entry));
    if (entries.length > 0) {
      return entries;
    }
  }

  return [{ row: fallbackRow, setSelected: () => undefined, refresh: () => undefined }];
}

function applyDebugStatDelta(
  scene: PlayerDebugScene,
  overlay: Phaser.GameObjects.Container,
  rowId: string,
  row: DebugStatRow,
  delta: number,
  _rerender: () => void,
): void {
  selectedDebugStatEntries(overlay, rowId, row).forEach((entry) => {
    entry.row.set(entry.row.value() + delta);
  });
  clampPlayerAfterStatChange(scene);
  refreshBattleScene(scene);
  refreshDebugStatInputs(overlay);
}

function applyDebugStatValueToSelection(
  scene: PlayerDebugScene,
  overlay: Phaser.GameObjects.Container,
  value: number,
  _rerender: () => void,
): void {
  const state = debugStatSelectionState(overlay);
  Array.from(state.selectedIds)
    .map((id) => state.entries.get(id))
    .filter((entry): entry is DebugStatSelectionEntry => Boolean(entry))
    .forEach((entry) => entry.row.set(value));
  clampPlayerAfterStatChange(scene);
  refreshBattleScene(scene);
  refreshDebugStatInputs(overlay);
}

function refreshDebugStatInputs(overlay: Phaser.GameObjects.Container): void {
  debugStatSelectionState(overlay).entries.forEach((entry) => entry.refresh());
}

function createDebugButton(
  scene: PlayerDebugScene,
  x: number,
  y: number,
  width: number,
  height: number,
  labelText: string,
  onClick: () => void,
  options: { disabled?: boolean; checked?: boolean; checkbox?: boolean } = {},
): Phaser.GameObjects.Container {
  const button = scene.add.container(x, y);
  button.setData('debugBaseX', x);
  const { disabled, checked, checkbox } = options;
  const fill = disabled ? 0x343942 : checked ? 0xfacc15 : checked === false ? 0x334155 : 0x514826;
  const hover = checked ? 0xffdf62 : checked === false ? 0x475569 : 0x6b5d2c;
  const bg = scene.add.rectangle(0, 0, width, height, fill, 1);
  bg.setStrokeStyle(2, disabled || checked === false ? 0x6b7280 : 0xfacc15, disabled ? 0.65 : 0.9);
  const label = scene.add.text(checkbox ? 11 : 0, 0, labelText, {
    fontFamily: GAME_FONT,
    fontSize: '14px',
    fontStyle: 'bold',
    color: disabled ? '#8b93a1' : checked ? '#1f2937' : '#fff7d6',
  });
  label.setOrigin(0.5);
  if (!disabled) {
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => bg.setFillStyle(hover));
    bg.on('pointerout', () => bg.setFillStyle(fill));
    onPrimaryClick(bg, (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation();
      onClick();
    });
  }
  button.add([bg, label]);
  if (checkbox) {
    const box = scene.add.graphics({ x: -width / 2 + 21 });
    box.lineStyle(2, checked ? 0x1f2937 : 0xf8fafc).strokeRoundedRect(-8, -8, 16, 16, 3);
    if (checked) box.beginPath().moveTo(-5, 0).lineTo(-1, 4).lineTo(5, -4).strokePath();
    button.add(box);
  }
  button.setDepth(7100);
  return button;
}

function debugTextStyle(fontSize: number, disabled = false): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: GAME_FONT,
    fontSize: `${fontSize}px`,
    color: disabled ? '#7b8494' : '#f8fafc',
  };
}

function statRow(label: string, value: () => number, set: (value: number) => void): DebugStatRow {
  return { label, value, set };
}

function resetOverlay(scene: PlayerDebugScene): Phaser.GameObjects.Container {
  const overlay = scene.modalOverlay as Phaser.GameObjects.Container;
  const cleanup = overlay.getData('debugCleanup') as (() => void) | undefined;
  cleanup?.();
  overlay.setData('debugCleanup', undefined);
  overlay.removeAll(true);
  return overlay;
}

function showSettingsMenuFromDebug(scene: PlayerDebugScene): void {
  resetOverlay(scene);
  scene.showSettingsMenu();
}

function refreshBattleScene(scene: PlayerDebugScene): void {
  scene.updateHud?.();
  scene.renderHand?.();
  scene.refreshHandCardUsabilities?.();
}

function refreshRelicsForDebug(scene: DebugScene): void {
  scene.relicIcons?.destroy?.(true);
  scene.relicIconViews?.clear?.();
  scene.indexPlayerRelics?.();
  scene.createRelicHud?.();
  refreshBattleScene(scene);
}

async function forceDebugVictory(scene: DebugScene, enemy: Enemy): Promise<void> {
  const overlay = scene.modalOverlay as Phaser.GameObjects.Container | undefined;
  overlay?.removeAll(true);
  overlay?.setVisible(false);

  enemy.hp = 0;
  scene.updateHud?.();

  if (typeof scene.defeatEnemy === 'function') {
    scene.isAnimating = true;
    await scene.defeatEnemy(enemy);
    return;
  }

  scene.enemies.forEach((candidate: Enemy) => {
    candidate.hp = 0;
  });
  scene.updateHud?.();
}

function rebuildEnemyViews(scene: DebugScene, preferredIndex: number): void {
  destroyEnemyViews(scene);
  setCurrentEncounterEnemyIds(scene.enemies.map((enemy: Enemy) => enemy.definition.id));

  if (scene.enemies.length <= 0) {
    return;
  }

  const overlay = scene.modalOverlay as Phaser.GameObjects.Container | undefined;
  const wasOverlayVisible = overlay?.visible ?? false;
  overlay?.setVisible(false);

  const selectedIndex = Phaser.Math.Clamp(preferredIndex, 0, scene.enemies.length - 1);
  scene.selectedEnemyIndex = selectedIndex;
  scene.enemy = scene.enemies[selectedIndex];
  scene.createEnemy?.();
  scene.selectEnemy?.(selectedIndex);

  overlay?.setVisible(wasOverlayVisible);
  refreshBattleScene(scene);
}

function destroyEnemyViews(scene: DebugScene): void {
  if (scene.reticlePulse) {
    scene.tweens.killTweensOf(scene.reticlePulse);
  }
  scene.reticle?.destroy?.();
  scene.reticle = undefined;

  for (const view of scene.enemyViews ?? []) {
    // The expanded pointer target is independent of the enemy container.
    view.clickArea?.destroy?.();
    view.area?.destroy?.();
    view.hudText?.destroy?.();
    view.statusIcons?.destroy?.();
    view.intentText?.destroy?.();

    for (const value of Object.values(view.bars ?? {})) {
      if (value && typeof value === 'object' && 'destroy' in value) {
        (value as Phaser.GameObjects.GameObject).destroy();
      }
    }
  }

  scene.enemyViews = [];
}

function clampPlayerAfterStatChange(scene: PlayerDebugScene): void {
  const player = scene.player;
  player.hp = Phaser.Math.Clamp(player.hp, 0, player.maxHp);
  player.ep = Phaser.Math.Clamp(player.ep, 0, scene.playerEffectiveMaxEp());
  setPlayerEpReserveForDebug(scene, Phaser.Math.Clamp(scene.playerEpReserveValue, 0, scene.playerEffectiveMaxEp()));
  player.energy = Math.max(0, player.energy);
}

function setMutableNumber(target: Record<string, number>, key: string, value: number): void {
  target[key] = value;
}

function armEpHoldForDebug(scene: PlayerDebugScene): void {
  // STOP always starts a fresh test, even when there was already a stored amount.
  scene.epHold = undefined;
  scene.armEpHold();
  refreshBattleScene(scene);
}

function setHeldEpForDebug(scene: PlayerDebugScene, value: number): void {
  if (!Number.isFinite(value)) return;
  const amount = Math.max(0, Math.floor(value));
  if (!amount) {
    scene.epHold = undefined;
    scene.playerBars.ribbon.clearHold();
    return;
  }

  const previous: EpHold | undefined = scene.epHold;
  if (previous && heldEpTotal(previous) > 0) {
    resizeHeldEp(previous, amount);
    previous.armed = false;
  } else {
    const parts: EpDamagePart[] = [...scene.player.lastEpDamageParts];
    scene.epHold = { armed: false, stored: [{ amount, parts, multiplier: scene.playerEpDamageMultiplier(parts) }] };
  }
}

function setPlayerEpForDebug(scene: PlayerDebugScene | BarDebugScene, value: number): void {
  const ep = Phaser.Math.Clamp(value, 0, scene.playerEffectiveMaxEp());
  scene.player.ep = ep;
  if (scene.playerEpReserveValue > ep) setPlayerEpReserveForDebug(scene, ep);
}

function setPlayerEpFloorForDebug(scene: PlayerDebugScene | BarDebugScene, value: number): void {
  const floor = Phaser.Math.Clamp(value, 0, scene.playerEffectiveMaxEp());
  scene.player.ep = Math.max(scene.player.ep, floor);
  setPlayerEpReserveForDebug(scene, floor);
}

function setPlayerEpReserveForDebug(scene: PlayerDebugScene | BarDebugScene, value: number): void {
  const maxEp = scene.playerEffectiveMaxEp();
  const clamped = Phaser.Math.Clamp(value, 0, maxEp);
  if (typeof scene.setPlayerEpReserveValue === 'function') {
    scene.setPlayerEpReserveValue(clamped, maxEp, false);
    return;
  }

  scene.playerEpReserveValue = clamped;
}

function debugTargets(scene: PlayerDebugScene): DebugTarget[] {
  const enemyNames = enemyDebugDisplayNames(scene);
  return [
    { id: 'player', label: 'Player', value: scene.player, owner: 'player', disabled: false },
    ...scene.enemies.map((enemy: any, index: number) => ({
      id: `enemy-${index}`,
      label: `${enemyNames[index] ?? `Enemy ${index + 1}`}${enemy.isDefeated ? ' (撃破)' : ''}`,
      value: enemy,
      owner: 'enemy' as const,
      disabled: !!enemy.isDefeated,
    })),
  ];
}

function isSensitivityStatus(status: StatusEffect): boolean {
  return /^(A|B|C|V|M)SensitivityLv[1-6]$/.test(status);
}

function sensitivityLevelForDebug(target: { statuses: Map<StatusEffect, number> }, part: EpDamagePart): number {
  for (let level = 6; level >= 1; level -= 1) {
    if (target.statuses.has(sensitivityStatusId(part, level as SensitivityLevel))) {
      return level;
    }
  }

  return 0;
}

function setSensitivityLevelForDebug(
  target: Pick<Player, 'statuses' | 'orgasmByPart' | 'epDamageByPart'>,
  part: EpDamagePart,
  level: number,
): void {
  // Set both prerequisites so the selected level survives the next progress calculation,
  // including when lowering a level or switching the configured rule from OR to AND.
  const config = level > 0 ? PART_SENSITIVITY_LEVELS[level as BaseSensitivityLevel] : undefined;
  target.orgasmByPart[part] = config?.requiredOrgasmCount ?? 0;
  target.epDamageByPart[part] = config?.requiredEpDamage ?? 0;
  syncSensitivityForDebug(target, part);
}

function syncSensitivityForDebug(
  target: Pick<Player, 'statuses' | 'orgasmByPart' | 'epDamageByPart'>,
  part: EpDamagePart,
  base?: number,
): void {
  const bonus = RUN_STATE.playerSensitivityBonus[part];
  // Direct gains from defeat can exceed the level earned from counters alone.
  const level = base === undefined ? sensitivityLevelForProgress(target.orgasmByPart[part], target.epDamageByPart[part], bonus) : base + bonus;
  for (let currentLevel = 1; currentLevel <= 6; currentLevel += 1) {
    target.statuses.delete(sensitivityStatusId(part, currentLevel as SensitivityLevel));
  }

  if (level > 0) {
    target.statuses.set(sensitivityStatusId(part, level as SensitivityLevel), 1);
  }
}

function applyStrongDebugPreset(scene: DebugScene): void {
  if (!isDebugMode()) return;
  const { hp, energy } = DEBUG_PRESETS.strong;
  setMutableNumber(scene.player, 'maxHp', hp);
  setMutableNumber(scene.player, 'maxEnergy', energy);
  scene.player.hp = hp;
  scene.player.energy = energy;
  refreshBattleScene(scene);
}

function applySensitivityDebugPreset(scene: DebugScene): void {
  if (!isDebugMode()) return;
  const preset = DEBUG_PRESETS.sensitivity;
  for (const part of EP_DAMAGE_PARTS) {
    const before = sensitivityLevelForDebug(scene.player, part);
    setSensitivityLevelForDebug(scene.player, part, preset.level);
    const after = sensitivityLevelForDebug(scene.player, part);
    if (after && before !== after) scene.statusLabels?.add(scene.player, sensitivityStatusId(part, after as SensitivityLevel));
  }
  const group = STATUS_DESCRIPTIONS[preset.status].exclusiveGroup;
  for (const status of scene.player.statuses.keys() as Iterable<StatusEffect>) {
    if (group && STATUS_DESCRIPTIONS[status]?.exclusiveGroup === group) scene.player.statuses.delete(status);
  }
  scene.player.addStatus(preset.status, 1);
  scene.statusLabels?.add(scene.player, preset.status);
  scene.player.orgasmCount = preset.orgasms;
  refreshBattleScene(scene);
}

function addAllRelicsForDebug(scene: DebugScene): void {
  if (!isDebugMode()) return;
  for (const { id } of Object.values(RELIC_DEFINITIONS)) {
    if (!scene.player.relicIds.includes(id)) scene.player.relicIds.push(id);
    if (!RUN_STATE.relicIds.includes(id)) RUN_STATE.relicIds.push(id);
  }
  refreshRelicsForDebug(scene);
}

function enemyDebugDisplayNames(scene: PlayerDebugScene): string[] {
  if (typeof scene.enemyDisplayNames === 'function') {
    return scene.enemyDisplayNames(scene.enemies);
  }

  return scene.enemies.map((enemy: Enemy) => localize(enemy.definition.name));
}

function isLastAliveEnemy(scene: DebugScene, enemy: Enemy): boolean {
  if (enemy.isDefeated) {
    return false;
  }

  return scene.enemies.filter((candidate: Enemy) => !candidate.isDefeated).length <= 1;
}

function debugCardPileCount(scene: DebugScene, mode: DebugCardPileMode, cardId: string): number {
  if (mode === 'deck') {
    return RUN_STATE.deckIds.filter((id) => id === cardId).length;
  }

  return debugCardPile(scene, mode).filter((card) => card.definition.id === cardId).length;
}

function addCardForDebug(scene: DebugScene, mode: DebugCardPileMode, card: CardDefinition): boolean {
  if (mode === 'deck') {
    RUN_STATE.deckIds.push(card.id);
    scene.deck?.drawPile?.push(debugCardInstance(card));
    return true;
  }

  if (mode === 'hand') {
    const hand = debugCardPile(scene, 'hand');
    if (hand.length >= DEBUG_MAX_HAND_SIZE) {
      return false;
    }
    hand.push(debugCardInstance(card));
    RUN_STATE.deckIds.push(card.id);
    return true;
  }

  debugCardPile(scene, 'discard').push(debugCardInstance(card));
  RUN_STATE.deckIds.push(card.id);
  return true;
}

function removeCardForDebug(scene: DebugScene, mode: DebugCardPileMode, cardId: string): void {
  if (mode === 'deck') {
    const runIndex = RUN_STATE.deckIds.lastIndexOf(cardId);
    if (runIndex >= 0) {
      RUN_STATE.deckIds.splice(runIndex, 1);
    }
    removeCardFromAnyDebugPile(scene, cardId);
    return;
  }

  if (removeCardFromPile(debugCardPile(scene, mode), cardId)) {
    removeFirst(RUN_STATE.deckIds, cardId);
  }
}

function debugCardPile(scene: DebugScene, mode: Exclude<DebugCardPileMode, 'deck'>): CardInstance[] {
  if (mode === 'hand') {
    return scene.deck?.hand ?? [];
  }
  return scene.deck?.discardPile ?? [];
}

function removeCardFromPile(pile: CardInstance[] | undefined, cardId: string): boolean {
  if (!pile) {
    return false;
  }

  const index = pile.findIndex((card) => card.definition.id === cardId);
  if (index >= 0) {
    pile.splice(index, 1);
    return true;
  }
  return false;
}

function removeCardFromAnyDebugPile(scene: DebugScene, cardId: string): void {
  const piles = [scene.deck?.drawPile, scene.deck?.discardPile, scene.deck?.hand].filter(Boolean) as CardInstance[][];
  for (const pile of piles) {
    if (removeCardFromPile(pile, cardId)) {
      return;
    }
  }
}

function debugCardInstance(definition: CardDefinition): CardInstance {
  return { uid: debugUid(definition.id), definition };
}

function addRelicForDebug(scene: DebugScene, relicId: string): void {
  if (!scene.player.relicIds.includes(relicId)) {
    scene.player.relicIds.push(relicId);
  }
  if (!RUN_STATE.relicIds.includes(relicId)) {
    RUN_STATE.relicIds.push(relicId);
  }
  refreshRelicsForDebug(scene);
}

function removeRelicForDebug(scene: DebugScene, relicId: string): void {
  removeFirst(scene.player.relicIds, relicId);
  removeFirst(RUN_STATE.relicIds, relicId);
  refreshRelicsForDebug(scene);
}

function removeFirst(values: string[], value: string): void {
  const index = values.indexOf(value);
  if (index >= 0) {
    values.splice(index, 1);
  }
}

function debugUid(cardId: string): string {
  return `debug-${cardId}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}
// DEBUG_MODE_END

