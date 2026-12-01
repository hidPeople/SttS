import { onPrimaryClick } from './pointerActions';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from './layout';
import { GAME_FONT } from './fonts';
import { CrayonPatch, CRAYON_COLORS } from './crayon';
import { KeyboardNavigation } from './keyboardNavigation';
import Phaser from 'phaser';
import { CARD_HEIGHT, CARD_WIDTH } from './cardPresentation';
import { CARD_INSPECTION } from '../data/ui';
import { CARD_CATEGORY_NAMES } from '../data/cardCategories';
import { localizeGameText } from '../models/gameText';
import { SETTINGS_STATE } from '../models/localization';
import type { CardInstance } from '../models/types';

export function populatePileBrowser(scene: Phaser.Scene, host: Phaser.GameObjects.Container, cards: CardInstance[], options: {
  title: string; subtitle: string; close: () => void;
  preview: (card: CardInstance, x: number, y: number, scale: number) => Phaser.GameObjects.Container;
  bindTips: (view: Phaser.GameObjects.Container, hit: Phaser.GameObjects.Rectangle, pointerInView: () => boolean) => void;
}): void {
  const ja = SETTINGS_STATE.language === 'ja';
  const navigation = KeyboardNavigation.for(scene);
  const viewport = new Phaser.Geom.Rectangle(88, 143, 800, 490);
  const columns = 6, rowHeight = 188, scale = 0.74;
  let ordered = [...cards], scrollY = 0;
  const contentHeight = Math.ceil(cards.length / columns) * rowHeight;
  const maxScroll = Math.max(0, contentHeight - viewport.height);
  const shade = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x080d16, 0.88).setInteractive();
  onPrimaryClick(shade, options.close);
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
  const hint = scene.add.text(480, 653, ja ? '矢印 / WASD：選択　Enter / Z：詳細　Esc：閉じる' : 'Arrows / WASD: select · Enter / Z: details · Esc: close', { fontFamily: GAME_FONT, fontSize: '13px', color: '#a4afbf' }).setOrigin(0.5);
  const track = scene.add.rectangle(899, viewport.centerY, 6, viewport.height, 0x303c4d).setInteractive();
  const thumbHeight = Math.max(36, viewport.height * Math.min(1, viewport.height / Math.max(1, contentHeight)));
  const thumb = scene.add.rectangle(899, viewport.y, 6, thumbHeight, 0xb6a584).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
  host.add([shade, panel, heading, subtitle, divider, grid, detail, detailTitle, hint, track, thumb]);
  const showDetail = (card: CardInstance) => {
    detail.removeAll(true);
    const preview = options.preview(card, CARD_INSPECTION.detailX, CARD_INSPECTION.detailY, CARD_INSPECTION.detailScale);
    const hit = scene.add.rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, 0xffffff, 0).setInteractive();
    preview.add(hit);
    detail.add(preview);
    options.bindTips(preview, hit, () => true);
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
  const render = () => {
    grid.removeAll(true);
    views.length = 0;
    ordered.forEach((card, index) => {
      const x = viewport.x + ((index % columns) + 0.5) * viewport.width / columns;
      const y = viewport.y + rowHeight / 2 + Math.floor(index / columns) * rowHeight;
      const view = options.preview(card, x, y, scale);
      const hit = scene.add.rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, 0xffffff, 0);
      // A geometry mask clips rendering only; clip hit testing as well.
      hit.setInteractive(new Phaser.Geom.Rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT), (area: Phaser.Geom.Rectangle, x: number, y: number) => (
        area.contains(x, y) && viewport.contains(scene.input.activePointer.x, scene.input.activePointer.y)
      ));
      if (hit.input) hit.input.cursor = 'pointer';
      view.add(hit);
      grid.add(view);
      views.push({ view, hit, y });
      options.bindTips(view, hit, () => view.visible && viewport.contains(scene.input.activePointer.x, scene.input.activePointer.y));
      hit.on('pointerover', () => { hit.setStrokeStyle(2, 0xffe2ac); showDetail(card); });
      hit.on('pointerout', () => hit.setStrokeStyle(0));
      onPrimaryClick(hit, () => showDetail(card));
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
    const bg = new CrayonPatch(scene, x, 79, width, 32, CRAYON_COLORS.button, 1, { staggeredEdges: true }).setStrokeStyle(1, 0x706b60).setInteractive({ useHandCursor: true });
    const text = scene.add.text(x, 79, label, { fontFamily: GAME_FONT, fontSize: '13px', color: '#eee1cb' }).setOrigin(0.5);
    bg.on('pointerover', () => bg.setHoverColor(CRAYON_COLORS.hover));
    bg.on('pointerout', () => bg.setHoverColor());
    onPrimaryClick(bg, click);
    navigation.register(bg, { group: 'pile-buttons' });
    host.add([bg, text]);
  };
  const sortLabel = scene.add.text(682, 107, ja ? '並び順：標準' : 'ORDER: DEFAULT', { fontFamily: GAME_FONT, fontSize: '11px', color: '#a4afbf' });
  host.add(sortLabel);
  const categoryOrder = Object.keys(CARD_CATEGORY_NAMES);
  const compareNames = (a: CardInstance, b: CardInstance) =>
    localizeGameText(a.definition.name).localeCompare(localizeGameText(b.definition.name), ja ? 'ja' : 'en');
  const compareCategories = (a: CardInstance, b: CardInstance) => {
    const left = a.definition.categories;
    const right = b.definition.categories;
    const primaryOrder = categoryOrder.indexOf(left[0]) - categoryOrder.indexOf(right[0]);
    if (primaryOrder !== 0) return primaryOrder;
    if (left.length !== right.length) return left.length - right.length;
    for (let i = 1; i < left.length; i++) {
      const difference = categoryOrder.indexOf(left[i]) - categoryOrder.indexOf(right[i]);
      if (difference !== 0) return difference;
    }
    return compareNames(a, b) || a.definition.id.localeCompare(b.definition.id);
  };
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
    sortLabel.setText(ja ? '並び順：種別' : 'ORDER: CATEGORY');
    render();
  });
  button(1145, 110, ja ? '閉じる  ×' : 'Close  ×', options.close);
  const key = (event: KeyboardEvent) => {
    if (event.key === 'Home') scrollTo(0);
    else if (event.key === 'End') scrollTo(maxScroll);
  };
  const wheel = (_p: unknown, _over: unknown, _dx: number, dy: number) => scrollTo(scrollY + dy * 0.65);
  let dragOffset: number | undefined;
  thumb.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.button !== 0) return; dragOffset = pointer.y - thumb.y; });
  track.on('pointerdown', (pointer: Phaser.Input.Pointer) => { if (pointer.button === 0) scrollTo((pointer.y - viewport.y - thumbHeight / 2) / (viewport.height - thumbHeight) * maxScroll); });
  const move = (pointer: Phaser.Input.Pointer) => {
    if (dragOffset === undefined) return;
    // A foreground tip can consume the release after a drag leaves the scrollbar.
    if (!pointer.leftButtonDown()) { dragOffset = undefined; return; }
    scrollTo((pointer.y - dragOffset - viewport.y) / (viewport.height - thumbHeight) * maxScroll);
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
    grid.clearMask();
    mask.destroy();
    clip.destroy();
  });
  navigation.setScopeMove(host, (direction, current, items) => {
    const cards = items.filter(item => item.group === 'pile-card');
    const buttons = items.filter(item => item.group === 'pile-buttons');
    if (!current) return cards[0] ?? buttons[0];
    if (current.group === 'pile-card') {
      const delta = direction === 'left' ? -1 : direction === 'right' ? 1 : direction === 'up' ? -columns : columns;
      return cards[cards.indexOf(current) + delta] ?? buttons[0];
    }
    if (direction === 'down') return cards[0] ?? current;
    if (direction === 'up') return cards[cards.length - 1] ?? current;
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
    hint.setVisible(false);
  }
  host.setAlpha(0).setVisible(true);
  scene.tweens.add({ targets: host, alpha: 1, duration: 160, ease: 'Sine.easeOut' });
}
