import { fitBackground } from './backgroundFrame';
import { logical } from '../models/renderResolution';
import Phaser from 'phaser';
import { CARD_DEFINITIONS } from '../data/cards';
import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { compareCardCategories } from '../models/cardOrder';
import { cardDescriptionLines } from '../models/cardDescription';
import { markedPart, defeatMarkTip, cycleInheritanceSelection, groupInheritanceItems, inheritanceCardGroups, inheritanceChoices, INHERIT_LIMIT } from '../models/defeat';
import { localizeGameText } from '../models/gameText';
import { SETTINGS_STATE } from '../models/localization';
import type { RunStateSnapshot } from '../models/RunState';
import { relatedTip, relatedTipCards } from '../models/tipTerms';
import { playSe } from '../platform/soundEffects';
import { CardInspection } from './cardInspection';
import { bindCardTermHover } from './cardTermHover';
import { createCardShell } from './cardPresentation';
import { renderCardText } from './cardText';
import { createDataIcon } from './dataIcon';
import { GAME_FONT } from './fonts';
import { HoverTooltip } from './hoverTooltip';
import { KeyboardNavigation } from './keyboardNavigation';
import { onPrimaryClick } from './pointerActions';
import { TipPanel } from './tipPanel';

type Container = Phaser.GameObjects.Container;
type Hit = Phaser.GameObjects.Rectangle;

function scrollArea(scene: Phaser.Scene, root: Container, bounds: Phaser.Geom.Rectangle, height: number,
  move: (offset: number) => void, blocked: () => boolean) {
  const max = Math.max(0, height - bounds.height);
  let offset = 0;
  let thumb: Hit | undefined;
  const thumbHeight = Math.max(36, bounds.height ** 2 / Math.max(height, bounds.height));
  const scroll = (target: number) => {
    const next = Phaser.Math.Clamp(target, 0, max);
    if (next === offset) return;
    offset = next;
    move(offset);
    thumb?.setY(bounds.top + offset / max * (bounds.height - thumbHeight));
  };
  if (max) {
    const track = scene.add.rectangle(bounds.right + 4, bounds.centerY, 8, bounds.height, 0x384051).setInteractive();
    thumb = scene.add.rectangle(track.x, bounds.top, 8, thumbHeight, 0xf1bf91).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    root.add([track, thumb]);
    const dragTo = (y: number) => scroll((y - bounds.top) * max / (bounds.height - thumbHeight));
    scene.input.setDraggable(thumb);
    thumb.on('drag', (_: unknown, _x: number, y: number) => dragTo(y));
    track.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!p.button) dragTo(logical(p.y) - thumbHeight / 2); });
    const wheel = (p: Phaser.Input.Pointer, _: unknown, _dx: number, dy: number) => {
      if (!blocked() && bounds.contains(logical(p.x), logical(p.y))) scroll(offset + dy * 0.65);
    };
    scene.input.on('wheel', wheel);
    root.once('destroy', () => {
      scene.input.off('wheel', wheel);
    });
  }
  return (top: number, bottom: number) => {
    if (top < offset) scroll(top);
    else if (bottom > offset + bounds.height) scroll(bottom - bounds.height);
  };
}

// Sections start on fresh rows. Both sections scroll and clip as one inventory.
function inventoryGrid(scene: Phaser.Scene, root: Container, bounds: Phaser.Geom.Rectangle,
  count: number, columns: number, pitch: number, clear: () => void, blocked: () => boolean, split = 0) {
  const nav = KeyboardNavigation.for(scene);
  const grid = scene.add.container(0, 0);
  root.add(grid);
  const firstRows = split > 0 && split < count ? Math.ceil(split / columns) : 0;
  const gap = firstRows ? 12 : 0;
  const rowCount = firstRows + Math.ceil((count - (firstRows ? split : 0)) / columns);
  const height = rowCount * pitch + gap;
  if (firstRows) grid.add(scene.add.rectangle(bounds.centerX, bounds.top + firstRows * pitch + gap / 2,
    bounds.width - 28, 1, 0xffd686, 0.32));
  if (height > bounds.height) {
    const clip = scene.add.graphics().fillStyle(0xffffff).fillRect(bounds.x, bounds.y, bounds.width, bounds.height).setVisible(false);
    const mask = clip.createGeometryMask();
    grid.setMask(mask);
    root.once('destroy', () => { grid.clearMask(); mask.destroy(); clip.destroy(); });
  }
  const rows: Container[] = [];
  const topOf = (row: number) => row * pitch + (row >= firstRows ? gap : 0);
  const reveal = scrollArea(scene, root, bounds, height, offset => {
    clear();
    grid.setY(-offset);
    rows.forEach((row, i) => row.setVisible(topOf(i) < offset + bounds.height && topOf(i) + pitch > offset));
  }, blocked);
  return (index: number, width: number, itemHeight: number) => {
    const below = firstRows > 0 && index >= split;
    const local = below ? index - split : index;
    const row = (below ? firstRows : 0) + Math.floor(local / columns);
    const top = topOf(row);
    if (!rows[row]) {
      rows[row] = scene.add.container(0, bounds.top + top + pitch / 2).setVisible(top < bounds.height);
      grid.add(rows[row]);
    }
    const cell = scene.add.container(bounds.left + (local % columns + 0.5) * bounds.width / columns, 0);
    rows[row].add(cell);
    const hit = scene.add.rectangle(0, 0, width, itemHeight, 0, 0);
    hit.setInteractive(new Phaser.Geom.Rectangle(0, 0, width, itemHeight), (area: Phaser.Geom.Rectangle, x: number, y: number) =>
      area.contains(x, y) && bounds.contains(logical(scene.input.activePointer.x), logical(scene.input.activePointer.y)));
    hit.input!.cursor = 'pointer';
    cell.add(hit);
    nav.register(hit, { group: 'inventory', clip: bounds, reveal: () => {
      if (nav.hasKeyboardSelection) reveal(top, top + pitch);
    } });
    return { cell, hit };
  };
}

export function populateInheritance(scene: Phaser.Scene, root: Container, run: RunStateSnapshot, backdrop: string, cover?: { file: string; scope: string }) {
  const ja = SETTINGS_STATE.language === 'ja';
  const choices = inheritanceChoices(run);
  const cards = new Set<number>(), relics = new Set<number>();
  const { starter, acquired } = inheritanceCardGroups(choices.cards);
  const byType = (a: { id: string }, b: { id: string }) => compareCardCategories(CARD_DEFINITIONS[a.id], CARD_DEFINITIONS[b.id]);
  const groups = [...starter.sort(byType), ...acquired.sort(byType)];
  const keepsakes = groupInheritanceItems(choices.relics).sort((a, b) =>
    localizeGameText(RELIC_DEFINITIONS[a.id].name).localeCompare(localizeGameText(RELIC_DEFINITIONS[b.id].name), SETTINGS_STATE.language));
  const label = (x: number, y: number, text: string, size: number, color = '#f7ead5') =>
    scene.add.text(x, y, text, { fontFamily: GAME_FONT, fontSize: size, fontStyle: 'bold', color }).setOrigin(0.5);
  const gold = 0xffd686;
  const bg = scene.add.rectangle(640, 360, 1280, 720, 0x11131d).setInteractive();
  root.add(bg);
  const showBackdrop = () => {
    if (!root.active || !scene.textures.exists(backdrop)) return;
    const image = scene.add.image(640, 360, backdrop).setAlpha(0.40);
    root.addAt(cover ? fitBackground(image, cover.file, cover.scope, 1280, 720) : image.setDisplaySize(1280, 720), 1);
  };
  if (scene.textures.exists(backdrop)) showBackdrop();
  else if (scene.load.isLoading()) {
    scene.load.once('complete', showBackdrop);
    root.once('destroy', () => scene.load.off('complete', showBackdrop));
  }

  const cardCount = label(872, 132, '', 20, '#ffdb96');
  const relicCount = label(1193, 132, '', 20, '#ffdb96');
  const summary = label(602, 671, '', 16, '#ffe2a7');
  root.add([
    label(640, 34, ja ? '引き継ぐ持ち物を選択' : 'Choose what to keep', 29),
    scene.add.rectangle(292, 34, 295, 1, gold, 0.55), scene.add.rectangle(988, 34, 295, 1, gold, 0.55),
    scene.add.rectangle(478, 373, 912, 544, 0x101725, 0.69).setStrokeStyle(1, gold, 0.38),
    scene.add.rectangle(1101, 373, 314, 544, 0x101725, 0.69).setStrokeStyle(1, gold, 0.38),
    label(49, 132, ja ? 'カード' : 'Cards', 22).setOrigin(0, 0.5), cardCount,
    label(966, 132, ja ? 'レリック' : 'Relics', 22).setOrigin(0, 0.5), relicCount,
    label(479, 132, ja ? 'クリックで枚数を変更　／　長押しで拡大' : 'Click to change quantity  /  Hold to inspect', 14, '#b7c4d8'),
    scene.add.rectangle(478, 155, 870, 1, gold, 0.26), scene.add.rectangle(1101, 155, 270, 1, gold, 0.26),
    summary,
  ]);

  let panel: TipPanel | undefined;
  const hide = () => { panel?.destroy(); panel = undefined; };
  const hover = new HoverTooltip(scene, hide, () => panel);
  root.once('destroy', () => hover.destroy());
  const context = { orgasms: run.playerOrgasmCount, carryBlock: run.relicIds.includes('livingClothes') };
  let relicDetails: TipPanel | undefined;
  const clearTips = () => { hover.cancel(); relicDetails?.clearChild(); };
  const inspection = new CardInspection(scene, clearTips);
  root.once('destroy', inspection.dispose);
  const blocked = () => inspection.active || hover.coversPointer();
  const details = (hit: Hit, id: string) => hover.bind(hit, () => {
    hide();
    relicDetails?.clearChild();
    const bounds = hit.getBounds();
    panel = new TipPanel(scene, () => context, false, [id]).setDepth(6200);
    panel.show(relatedTip(id, context), relatedTipCards(id), undefined, defeatMarkTip(id, run));
    const x = bounds.centerX > 640 ? bounds.left - panel.width - 3 : bounds.right + 3;
    panel.place(x, bounds.centerY - panel.height / 2);
  });
  const conditions = run.playerStatuses;
  const gap = Math.min(42, 900 / Math.max(1, conditions.length));
  const start = (1280 - conditions.length * gap) / 2;
  root.add(label(start - 12, 77, ja ? '身体の状態' : 'Condition', 16, '#ffc2d9').setOrigin(1, 0.5));
  if (!conditions.length) root.add(label(677, 77, ja ? 'なし' : 'None', 16));
  conditions.forEach(({ effect, stacks }, i) => {
    const { group, icon } = createDataIcon(scene, 'Status', effect, STATUS_DESCRIPTIONS[effect], gap - 7, { stacks, defeatMark: Boolean(markedPart(effect, run)) });
    root.add(group.setPosition(start + gap * (i + 0.5), 77));
    details(icon, effect);
  });

  const updates: (() => void)[] = [];
  const refresh = () => {
    cardCount.setText(cards.size + ' / ' + INHERIT_LIMIT);
    relicCount.setText(relics.size + ' / ' + INHERIT_LIMIT);
    const names = [...Array.from(cards, i => localizeGameText(CARD_DEFINITIONS[choices.cards[i]].name)),
      ...Array.from(relics, i => localizeGameText(RELIC_DEFINITIONS[choices.relics[i]].name))];
    summary.setText(names.join('  /  ') || (ja ? '何も選ばずに開始することもできます' : 'You can start without taking anything.'));
    summary.setScale(Math.min(1, 640 / Math.max(1, summary.width)));
    updates.forEach(update => update());
  };
  const selectionHandler = (indices: number[], selected: Set<number>, paint: (count: number, full: boolean) => void) => {
    updates.push(() => paint(indices.filter(i => selected.has(i)).length, selected.size === INHERIT_LIMIT));
    return () => {
      if (selected.size === INHERIT_LIMIT && !selected.has(indices[0])) return;
      cycleInheritanceSelection(selected, indices);
      playSe('confirm');
      refresh();
    };
  };

  const cardCell = inventoryGrid(scene, root, new Phaser.Geom.Rectangle(29, 161, 890, 477),
    groups.length, 6, 211, clearTips, blocked, starter.length);
  groups.forEach(({ id, indices }, i) => {
    const { cell, hit } = cardCell(i, 138, 204);
    const definition = CARD_DEFINITIONS[id];
    const layers = scene.add.graphics();
    const { container, selectionGlow, description } = createCardShell(scene, definition, localizeGameText(definition.name));
    container.setScale(0.8).setPosition(-3, -4);
    renderCardText(scene, description, cardDescriptionLines(definition));
    const rim = scene.add.graphics();
    const badge = label(64, 98, '', 15).setOrigin(1, 1).setPadding(5, 2, 5, 2);
    cell.add([layers, container, rim, badge]);
    let picked = 0, over = false;
    const outline = () => {
      rim.clear();
      if (picked || over) rim.lineStyle(picked ? 3 : 2, picked ? gold : 0xa3e5ff).strokeRoundedRect(-68, -98, 130, 188, 9);
    };
    hit.on('pointerover', () => { over = true; outline(); });
    hit.on('pointerout', () => { over = false; outline(); });
    const select = selectionHandler(indices, cards, (count, full) => {
      picked = count;
      layers.clear();
      for (let j = Math.min(indices.length - 1, 2); j > 0; j--) {
        const x = -67 + j * 4, y = -97 + j * 6;
        const selected = count > j;
        if (selected) layers.lineStyle(9, gold, 0.34).strokeRoundedRect(x, y, 128, 186, 8);
        layers.fillStyle(selected ? 0x926630 : 0x393949).fillRoundedRect(x, y, 128, 186, 8)
          .lineStyle(2, selected ? gold : 0xb6ac9c).strokeRoundedRect(x, y, 128, 186, 8);
      }
      if (count) selectionGlow.setSteady(gold, 1);
      else selectionGlow.set(false);
      badge.setText(count ? count + ' / ' + indices.length : '×' + indices.length)
        .setVisible(count > 0 || indices.length > 1).setBackgroundColor(count ? '#ffd686' : '#29293d')
        .setColor(count ? '#312234' : '#f6ebde');
      outline();
      hit.input!.cursor = full && !count ? 'zoom-in' : 'pointer';
    });
    inspection.bind(hit, () => root.active && !inspection.active, select, () => {
      const preview = createCardShell(scene, definition, localizeGameText(definition.name));
      renderCardText(scene, preview.description, cardDescriptionLines(definition));
      bindCardTermHover(scene, preview.description, hover, {
        enabled: () => inspection.active && preview.container.active && preview.container.visible,
        describe: term => relatedTip(term, context),
        visible: () => Boolean(panel?.visible),
        show: (text, bounds, term) => {
          hide();
          panel = new TipPanel(scene, () => context, false, [term]).setDepth(9600);
          panel.show(text, relatedTipCards(term), undefined, undefined, term);
          panel.place(bounds.centerX - panel.width / 2, bounds.top - 4, true);
        },
      });
      return preview.container;
    });
  });

  const relicBounds = new Phaser.Geom.Rectangle(952, 161, 290, 207);
  const descriptionBounds = new Phaser.Geom.Rectangle(956, 383, 286, 252);
  const relicCell = inventoryGrid(scene, root, relicBounds, keepsakes.length, 4, 69, clearTips, blocked);
  const hint = label(1101, 499, ja ? 'レリックを選択すると説明を表示' : 'Select a relic to see its details', 14, '#b7c4d8');
  root.add([scene.add.rectangle(1101, 375, 270, 1, gold, 0.26), hint.setVisible(Boolean(keepsakes.length))]);
  if (!keepsakes.length) root.add(label(1101, 260, ja ? '引き継げるレリックはありません' : 'No relics to keep', 15, '#b7c4d8'));
  let descriptionRoot: Container | undefined;
  const describeRelic = (id: string) => {
    clearTips();
    descriptionRoot?.destroy();
    hint.setVisible(false);
    descriptionRoot = scene.add.container(0, 0);
    root.add(descriptionRoot);
    const detail = new TipPanel(scene, () => context, false, [id]);
    relicDetails = detail;
    descriptionRoot.add(detail);
    detail.showEmbedded(relatedTip(id, context), relatedTipCards(id), descriptionBounds, id);
    scrollArea(scene, descriptionRoot, descriptionBounds, detail.height, offset => detail.scrollEmbedded(offset), blocked);
  };
  const visitDescription = (p: Phaser.Input.Pointer) => {
    if (!relicDetails || blocked()) return;
    if (!relicDetails.visit(logical(p.x), logical(p.y)) && !relicDetails.onPathToChild(logical(p.x), logical(p.y))) relicDetails.clearChild();
  };
  scene.input.on('pointermove', visitDescription);
  scene.input.on('gameout', clearTips);
  root.once('destroy', () => {
    scene.input.off('pointermove', visitDescription);
    scene.input.off('gameout', clearTips);
  });
  keepsakes.forEach(({ id, indices }, i) => {
    const { cell, hit } = relicCell(i, 66, 66);
    const plate = scene.add.rectangle(0, 0, 60, 60, 0x303744);
    const { group } = createDataIcon(scene, 'Relic', id, RELIC_DEFINITIONS[id], 46, { interactive: false });
    const check = label(23, 22, '✓', 21, '#ffda92').setStroke('#231826', 4);
    cell.add([plate, group, check]);
    let picked = false, over = false;
    const outline = () => plate.setStrokeStyle(picked ? 3 : 1, picked ? gold : over ? 0xa3e5ff : 0x586576);
    hit.on('pointerover', () => { over = true; outline(); });
    hit.on('pointerout', () => { over = false; outline(); });
    const select = selectionHandler(indices, relics, count => {
      picked = count > 0;
      plate.setFillStyle(picked ? 0x664729 : 0x303744);
      check.setVisible(picked);
      outline();
    });
    onPrimaryClick(hit, () => { describeRelic(id); select(); });
  });
  refresh();
  return { cards, relics };
}
