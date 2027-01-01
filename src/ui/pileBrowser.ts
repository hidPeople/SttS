import { logical } from '../models/renderResolution';
import { onBackdropClick, onButtonClick, onPrimaryClick } from './pointerActions';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from './layout';
import { GAME_FONT } from './fonts';
import { CrayonPatch, CRAYON_COLORS } from './crayon';
import { KeyboardNavigation } from './keyboardNavigation';
import Phaser from 'phaser';
import { CARD_HEIGHT, CARD_WIDTH, createCardShell } from './cardPresentation';
import { CARD_INSPECTION } from '../data/ui';
import { compareCardCategories } from '../models/cardOrder';
import { localizeGameText } from '../models/gameText';
import { SETTINGS_STATE } from '../models/localization';
import type { CardDefinition, CardInstance } from '../models/types';
import type { LocalizedText } from '../models/localization';
import { cardDescriptionLines } from '../models/cardDescription';
import { cardInstanceDefinition } from '../models/cardTactics';
import { renderCardText } from './cardText';
import { battleLogColor } from './battleLogStyle';
import { bindCardTermHover } from './cardTermHover';
import type { HoverTooltip } from './hoverTooltip';

type Localizer = (text: LocalizedText) => string;
export function createPilePreview(scene: Phaser.Scene, definition: CardDefinition, x: number, y: number, scale: number, localize: Localizer) {
  const { container, description } = createCardShell(scene, definition, localize(definition.name));
  renderCardText(scene, description, cardDescriptionLines(definition).map(line =>
    line.map(segment => ({ ...segment, text: localize(segment.text) }))), battleLogColor('status'));
  return container.setPosition(x, y).setScale(scale);
}

export function populatePileBrowser(scene: Phaser.Scene, host: Phaser.GameObjects.Container, cards: CardInstance[], options: {
  title: string; subtitle: string; close: () => void;
  localize: Localizer;
  hover: HoverTooltip;
  tips: (view: Phaser.GameObjects.Container) => Parameters<typeof bindCardTermHover>[3];
  removal?: { limit: number; confirm: (indices: number[]) => void };
}): void {
  const previewCard = (card: CardInstance, x: number, y: number, size: number) =>
    createPilePreview(scene, cardInstanceDefinition(card), x, y, size, options.localize);
  const bindTips = (view: Phaser.GameObjects.Container, hit: Phaser.GameObjects.Rectangle, inView: () => boolean) => {
    const tips = options.tips(view);
    bindCardTermHover(scene, view.getData('cardDescription'), options.hover, {
      ...tips, enabled: () => host.visible && tips.enabled() && inView() && Boolean(hit.input?.enabled)
        && hit.getBounds().contains(logical(scene.input.activePointer.x), logical(scene.input.activePointer.y)),
    });
  };
  const ja = SETTINGS_STATE.language === 'ja';
  const navigation = KeyboardNavigation.for(scene);
  const removal = options.removal;
  const columns = 6, rowHeight = 188, scale = 0.74;
  const viewport = new Phaser.Geom.Rectangle(88, 143, 800, removal ? rowHeight * 2 : 490);
  const compareCategories = (a: CardInstance, b: CardInstance) => compareCardCategories(a.definition, b.definition);
  // Never expose the draw order or mutate a live pile.
  let ordered = [...cards].sort(compareCategories), scrollY = 0;
  const contentHeight = Math.ceil(cards.length / columns) * rowHeight;
  const maxScroll = Math.max(0, contentHeight - viewport.height);
  const shade = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x080d16, 0.88).setInteractive();
  onBackdropClick(shade, options.close);
  const panel = scene.add.rectangle(640, 360, 1184, 648, 0x171e2a).setStrokeStyle(1, 0x9a8561, 0.85).setInteractive();
  const heading = scene.add.text(88, 67, `${options.title}  /  ${cards.length}`, { fontFamily: GAME_FONT, fontSize: '27px', color: '#f3e6cd', fontStyle: 'bold' });
  const subtitle = scene.add.text(89, 106, options.subtitle, { fontFamily: GAME_FONT, fontSize: '13px', color: '#a4afbf' });
  const divider = scene.add.rectangle(913, 380, 1, 480, 0x8794a9, 0.25);
  const grid = scene.add.container(0, 0).setName('pile-scroll-grid');
  const detail = scene.add.container(0, 0);
  const clip = scene.add.graphics().fillStyle(0xffffff).fillRect(viewport.x, viewport.y, viewport.width, viewport.height).setVisible(false);
  const mask = clip.createGeometryMask();
  grid.setMask(mask);
  const detailTitle = scene.add.text(CARD_INSPECTION.detailX, 156, ja ? 'カード詳細' : 'CARD DETAILS', { fontFamily: GAME_FONT, fontSize: '12px', color: '#c5b391', letterSpacing: 2 }).setOrigin(0.5);
  const track = scene.add.rectangle(899, viewport.centerY, 6, viewport.height, 0x303c4d).setInteractive();
  const thumbHeight = Math.max(36, viewport.height * Math.min(1, viewport.height / Math.max(1, contentHeight)));
  const thumb = scene.add.rectangle(899, viewport.y, 6, thumbHeight, 0xb6a584).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
  host.add([shade, panel, heading, subtitle, divider, grid, detail, detailTitle, track, thumb]);
  const showDetail = (card: CardInstance) => {
    detail.removeAll(true);
    const preview = previewCard(card, CARD_INSPECTION.detailX, CARD_INSPECTION.detailY, CARD_INSPECTION.detailScale);
    const hit = scene.add.rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, 0xffffff, 0).setInteractive();
    preview.add(hit);
    detail.add(preview);
    bindTips(preview, hit, () => true);
    detail.add(scene.add.text(CARD_INSPECTION.detailX, CARD_INSPECTION.detailY + CARD_HEIGHT * CARD_INSPECTION.detailScale / 2 + 25, localizeGameText(card.definition.name), {
      fontFamily: GAME_FONT, fontSize: '15px', color: '#eee1cb', align: 'center', wordWrap: { width: 270, useAdvancedWrap: true },
    }).setOrigin(0.5));
  };
  const views: { view: Phaser.GameObjects.Container; hit: Phaser.GameObjects.Rectangle; y: number }[] = [];
  const scrollTo = (value: number) => {
    scrollY = Phaser.Math.Clamp(value, 0, maxScroll);
    grid.setY(-scrollY);
    for (const item of views) {
      const centerY = item.y - scrollY;
      const visible = centerY + CARD_HEIGHT * scale / 2 >= viewport.top && centerY - CARD_HEIGHT * scale / 2 <= viewport.bottom;
      item.view.setVisible(visible);
      if (item.hit.input) item.hit.input.enabled = visible;
    }
    thumb.setY(viewport.y + (maxScroll ? scrollY / maxScroll : 0) * (viewport.height - thumbHeight));
  };
  // Identity follows the original deck entry, even for duplicates and after sorting.
  const selected = new Set<CardInstance>();
  const updateSelection: Array<() => void> = [];
  let refreshConfirm = () => {};
  const render = () => {
    updateSelection.length = 0;
    grid.removeAll(true);
    views.length = 0;
    ordered.forEach((card, index) => {
      const x = viewport.x + ((index % columns) + 0.5) * viewport.width / columns;
      const y = viewport.y + rowHeight / 2 + Math.floor(index / columns) * rowHeight;
      const view = previewCard(card, x, y, scale);
      const hit = scene.add.rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, 0xffffff, 0);
      // A geometry mask clips rendering only; clip hit testing as well.
      hit.setInteractive(new Phaser.Geom.Rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT), (area: Phaser.Geom.Rectangle, x: number, y: number) => (
        area.contains(x, y) && viewport.contains(logical(scene.input.activePointer.x), logical(scene.input.activePointer.y))
      ));
      if (hit.input) hit.input.cursor = 'pointer';
      view.add(hit);
      grid.add(view);
      views.push({ view, hit, y });
      bindTips(view, hit, () => view.visible && viewport.contains(logical(scene.input.activePointer.x), logical(scene.input.activePointer.y)));
      let over = false;
      const check = removal && scene.add.text(CARD_WIDTH / 2 - 7, -CARD_HEIGHT / 2 + 7, ' ✓ ', {
        fontFamily: GAME_FONT, fontSize: 22, color: '#241623', backgroundColor: '#ffcf7e',
      }).setOrigin(1, 0);
      if (check) view.add(check);
      const refresh = () => {
        const picked = selected.has(card);
        check?.setVisible(picked);
        hit.setStrokeStyle(picked ? 5 : over ? 2 : 0, picked ? 0xffcf7e : 0xffe2ac);
        if (removal) view.setAlpha(picked || selected.size < removal.limit ? 1 : .56);
      };
      updateSelection.push(refresh);
      refresh();
      hit.on('pointerover', () => { over = true; refresh(); showDetail(card); });
      hit.on('pointerout', () => { over = false; refresh(); });
      onPrimaryClick(hit, () => {
        showDetail(card);
        if (!removal) return;
        if (!selected.delete(card) && selected.size < removal.limit) selected.add(card);
        updateSelection.forEach(update => update());
        refreshConfirm();
      });
      navigation.register(hit, { group: 'pile-card', clip: viewport, reveal: () => {
        const top = y - CARD_HEIGHT * scale / 2, bottom = y + CARD_HEIGHT * scale / 2;
        if (top - scrollY < viewport.top) scrollTo(top - viewport.top);
        else if (bottom - scrollY > viewport.bottom) scrollTo(bottom - viewport.bottom);
      } });
    });
    scrollTo(0);
    if (ordered.length) showDetail(ordered[0]);
  };
  const button = (x: number, width: number, label: string, click: () => void) => {
    const bg = new CrayonPatch(scene, x, 79, width, 32, CRAYON_COLORS.button, 1, { surface: 'button' }).setStrokeStyle(1, 0x706b60).setInteractive({ useHandCursor: true });
    const text = scene.add.text(x, 79, label, { fontFamily: GAME_FONT, fontSize: '13px', color: '#eee1cb' }).setOrigin(0.5);
    bg.on('pointerover', () => bg.setHoverColor(CRAYON_COLORS.hover));
    bg.on('pointerout', () => bg.setHoverColor());
    onButtonClick(bg, click, click === options.close ? 'back' : 'confirm');
    navigation.register(bg, { group: 'pile-buttons' });
    host.add([bg, text]);
    return { bg, text };
  };
  const categoryLabel = ja ? '並び順：種別' : 'ORDER: CATEGORY';
  const sortLabel = scene.add.text(682, 107, categoryLabel, { fontFamily: GAME_FONT, fontSize: '11px', color: '#a4afbf' });
  host.add(sortLabel);
  const compareNames = (a: CardInstance, b: CardInstance) =>
    localizeGameText(a.definition.name).localeCompare(localizeGameText(b.definition.name), ja ? 'ja' : 'en');
  button(725, 84, ja ? 'コスト' : 'Cost', () => {
    ordered = [...cards].sort((a, b) => a.definition.cost - b.definition.cost || compareCategories(a, b));
    sortLabel.setText(ja ? '並び順：コスト' : 'ORDER: COST');
    render();
  });
  button(823, 84, ja ? '名前' : 'Name', () => {
    ordered = [...cards].sort(compareNames);
    sortLabel.setText(ja ? '並び順：名前' : 'ORDER: NAME');
    render();
  });
  button(921, 84, ja ? '種別' : 'Category', () => {
    ordered = [...cards].sort(compareCategories);
    sortLabel.setText(categoryLabel);
    render();
  });
  button(1145, 110, ja ? '閉じる  ×' : 'Close  ×', options.close);
  if (removal) {
    const line = scene.add.rectangle(viewport.centerX, 539, viewport.width, 1, 0x8794a9, .38);
    const count = scene.add.text(viewport.left, 562, '', { fontFamily: GAME_FONT, fontSize: 16, color: '#ffcf7e' });
    const names = scene.add.text(viewport.left, 608, '', { fontFamily: GAME_FONT, fontSize: 21, color: '#fff0db' }).setOrigin(0, .5);
    const bg = new CrayonPatch(scene, 748, 595, 280, 66, 0x993851, 1, { surface: 'button' })
      .setStrokeStyle(2, 0xffbdab).setInteractive({ useHandCursor: true });
    const text = scene.add.text(748, 595, ja ? '削除を確定' : 'Confirm removal', {
      fontFamily: GAME_FONT, fontSize: 23, fontStyle: 'bold', color: '#fff4ee',
    }).setOrigin(.5);
    bg.on('pointerover', () => bg.setHoverColor(0xc54b69));
    bg.on('pointerout', () => bg.setHoverColor());
    onButtonClick(bg, () => removal.confirm([...selected].map(card => cards.indexOf(card))), 'confirm', () => selected.size > 0);
    navigation.register(bg, { group: 'pile-confirm' });
    host.add([line, count, names, bg, text]);
    refreshConfirm = () => {
      count.setText((ja ? '削除するカード' : 'Cards to remove') + '   ' + selected.size + ' / ' + removal.limit);
      const labels = [...selected].map(card => options.localize(card.definition.name));
      names.setText(labels.length ? labels.join('  /  ') : (ja ? '未選択' : 'None selected'));
      // Custom rest settings allow up to 24 picks. Keep the footer readable.
      while (names.width > 600 && labels.length > 1) {
        labels.pop();
        names.setText(labels.join('  /  ') + (ja ? '  ほか' + (selected.size - labels.length) + '枚' : '  +' + (selected.size - labels.length)));
      }
      names.setScale(Math.min(1, 490 / Math.max(1, names.width))).setAlpha(selected.size ? 1 : .55);
      if (bg.input) bg.input.enabled = selected.size > 0;
      bg.setAlpha(selected.size ? 1 : .45);
      text.setAlpha(selected.size ? 1 : .6);
    };
    refreshConfirm();
  }
  const key = (event: KeyboardEvent) => {
    if (event.key === 'Home') scrollTo(0);
    else if (event.key === 'End') scrollTo(maxScroll);
  };
  const wheel = (_p: unknown, _over: unknown, _dx: number, dy: number) => scrollTo(scrollY + dy * 0.65);
  let dragOffset: number | undefined;
  thumb.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.button !== 0) return; dragOffset = logical(pointer.y) - thumb.y; });
  track.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.button === 0) scrollTo((logical(pointer.y) - viewport.y - thumbHeight / 2) / (viewport.height - thumbHeight) * maxScroll); });
  const move = (pointer: Phaser.Input.Pointer) => {
    if (dragOffset === undefined) return;
    // A foreground tip can consume the release after a drag leaves the scrollbar.
    if (!pointer.leftButtonDown()) { dragOffset = undefined; return; }
    scrollTo((logical(pointer.y) - dragOffset - viewport.y) / (viewport.height - thumbHeight) * maxScroll);
  };
  const release = () => { dragOffset = undefined; };
  scene.input.keyboard?.on('keydown', key);
  scene.input.on('wheel', wheel);
  scene.input.on('pointermove', move);
  scene.input.on('pointerup', release);
  scene.input.on('gameout', release);
  panel.once('destroy', () => {
    scene.input.keyboard?.off('keydown', key);
    scene.input.off('wheel', wheel);
    scene.input.off('pointermove', move);
    scene.input.off('pointerup', release);
    scene.input.off('gameout', release);
    navigation.clearScopeMove(host);
    grid.clearMask();
    mask.destroy();
    clip.destroy();
  });
  navigation.setScopeMove(host, (direction, current, items) => {
    const cards = items.filter(item => item.group === 'pile-card');
    const buttons = items.filter(item => item.group === 'pile-buttons');
    const confirm = items.find(item => item.group === 'pile-confirm');
    if (!current) return cards[0] ?? buttons[0];
    if (current === confirm) return direction === 'up' ? cards[cards.length - 1] : buttons[0];
    if (current.group === 'pile-card') {
      const delta = direction === 'left' ? -1 : direction === 'right' ? 1 : direction === 'up' ? -columns : columns;
      if (confirm && direction === 'down' && cards.indexOf(current) + columns >= cards.length) return confirm;
      return cards[cards.indexOf(current) + delta] ?? buttons[0];
    }
    if (direction === 'down') return cards[0] ?? current;
    if (direction === 'up') return confirm ?? cards[cards.length - 1] ?? current;
    return buttons[(buttons.indexOf(current) + (direction === 'left' ? -1 : 1) + buttons.length) % buttons.length];
  });
  render();
  if (!cards.length) {
    host.add(scene.add.text(480, 350, ja ? 'カードはありません' : 'No cards here', { fontFamily: GAME_FONT, fontSize: '23px', color: '#a4afbf' }).setOrigin(0.5));
    detailTitle.setVisible(false);
  }
  if (!maxScroll) {
    track.setVisible(false).disableInteractive();
    thumb.setVisible(false).disableInteractive();
  }
  host.setAlpha(0).setVisible(true);
  scene.tweens.add({ targets: host, alpha: 1, duration: 160, ease: 'Sine.easeOut' });
}
