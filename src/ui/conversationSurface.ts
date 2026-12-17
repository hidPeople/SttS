import { logical } from '../models/renderResolution';
import { playSe } from '../platform/soundEffects';
import type Phaser from 'phaser';
import { CONVERSATION_APPEARANCE, CONVERSATION_THEMES, type ConversationDesign } from '../data/conversationAppearance';
import { localize, text as l } from '../models/localization';
import type { NovelPlaybackMode } from '../models/novelPlayback';
import type { ConversationPage } from '../data/conversations';
import { CrayonPatch } from './crayon';
import { paintConversationPanel } from './conversationPaint';
import { GAME_FONT } from './fonts';
import { onPrimaryClick, markPointerActionHandled } from './pointerActions';
import { setPunctuationAwareWordWrap } from './textLayout';
import { USER_SETTINGS } from '../models/userSettings';

const designs: ConversationDesign[] = ['graphite', 'paper', 'night'];
const OPACITY_SLIDER = { left: 300, width: 148, hitPadding: 16, hitHeight: 40, wheelStep: 0.05 };
const CONTROLS_HIDE_TRANSPARENCY = 0.5;
const PAPER_RULES = {
  color: 0x6d7f91, alpha: 0.3, width: 0.8,
  // Small, fixed pen deviations keep redraws stable and avoid random grain generation.
  offsets: [0, 0.25, -0.15, -0.3, 0.1, 0.35, 0.15, -0.2, 0.05, -0.1, 0.2, 0],
};
type Host = { enabled: () => boolean; mode: (mode: NovelPlaybackMode) => void; hide: () => void; log: () => void };

/** Three selectable window designs sharing exactly the same text and input layout. */
export class ConversationSurface {
  readonly root: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Text;
  private name: Phaser.GameObjects.Text;
  private namePlate: Phaser.GameObjects.Container;
  private namePaint!: CrayonPatch;
  private paint: Phaser.GameObjects.Container;
  private revealPaint?: (fraction: number) => void;
  private decorations: Phaser.GameObjects.Container;
  private paperRules?: Phaser.GameObjects.Graphics;
  private toolbar: Phaser.GameObjects.Container;
  private closeButton: Phaser.GameObjects.Container;
  private pageNumber: Phaser.GameObjects.Text;
  private designLabel: Phaser.GameObjects.Text;
  private progress: Phaser.GameObjects.Rectangle;
  private sliderKnob: Phaser.GameObjects.Arc;
  private sliderValue: Phaser.GameObjects.Text;
  private sliderLabel: Phaser.GameObjects.Text;
  private hoveredButton?: string;
  private buttons = new Map<string, { paint: CrayonPatch; label: Phaser.GameObjects.Text }>();
  private speaker: ConversationPage['speaker'] = 'narration';
  private dragging = false;
  private mode: NovelPlaybackMode = 'off';
  private get prefs() {
    const saved = USER_SETTINGS.value.conversation;
    return { design: saved.design ?? CONVERSATION_APPEARANCE.design,
      opacity: saved.opacity ?? CONVERSATION_APPEARANCE.backgroundOpacity };
  }

  constructor(private scene: Phaser.Scene, private battle: boolean, private host: Host) {
    this.root = scene.add.container(640, 596);
    const hit = scene.add.rectangle(0, 0, 1100, 192, 0, 0).setInteractive();
    this.paint = scene.add.container(0, 0);
    this.decorations = scene.add.container(0, 0);
    this.namePlate = scene.add.container(-385, -94);
    this.name = scene.add.text(0, 0, '', { fontFamily: GAME_FONT, fontSize: 19, fontStyle: 'bold' }).setOrigin(0.5);
    this.namePlate.add(this.name);
    this.body = scene.add.text(-502, -57, '', { fontFamily: GAME_FONT, fontSize: 26, lineSpacing: 7, strokeThickness: 2, padding: { x: 3, y: 3 } });
    setPunctuationAwareWordWrap(this.body, 988);
    this.toolbar = scene.add.container(0, 77);
    const tray = new CrayonPatch(scene, 5, 0, 1070, 33, 0x111a28, 0.87, { animateChanges: false });
    this.toolbar.add(tray);
    this.pageNumber = scene.add.text(-502, 0, '', { fontFamily: GAME_FONT, fontSize: 14, color: '#d9dfec' }).setOrigin(0, .5);
    this.designLabel = scene.add.text(-388, 0, localize(l('DESIGN', 'デザイン')), { fontFamily: GAME_FONT, fontSize: 13, color: '#edf0f5' }).setOrigin(0, .5).setVisible(CONVERSATION_APPEARANCE.showDesignSelector);
    this.toolbar.add([this.pageNumber, this.designLabel]);
    if (CONVERSATION_APPEARANCE.showDesignSelector) {
      designs.forEach((design, i) => this.button(-269 + (i - 1) * 40, 0, 36, String.fromCharCode(65 + i), design, () => {
        USER_SETTINGS.update({ conversation: { design } }); this.redraw();
      }));
    }
    this.button(-144, 0, 80, localize(l('LOG', 'ログ')), 'log', host.log);
    this.button(-33, 0, 98, localize(l('AUTO', 'オート')), 'auto', () => host.mode('auto'), 1);
    this.button(92, 0, 114, localize(l('SKIP', 'スキップ')), 'skip', () => host.mode('skip'), 2);
    this.sliderLabel = scene.add.text(274, 0, localize(l('TRANSPARENCY', '透過度')), { fontFamily: GAME_FONT, fontSize: 13, color: '#edf0f5' }).setOrigin(1, .5);
    const { left, width, hitPadding, hitHeight } = OPACITY_SLIDER;
    const track = scene.add.rectangle(left + width / 2, 0, width + hitPadding * 2, hitHeight, 0, 0).setInteractive({ useHandCursor: true });
    const rail = scene.add.rectangle(left + width / 2, 0, width, 2, 0xa8b6cb, .85);
    const start = scene.add.circle(left, 0, 3, 0xa8b6cb), end = scene.add.circle(left + width, 0, 3, 0xa8b6cb);
    this.sliderKnob = scene.add.circle(left, 0, 6, 0xf3dfb7).setStrokeStyle(2, 0x192434);
    this.sliderValue = scene.add.text(486, 0, '', { fontFamily: GAME_FONT, fontSize: 14, color: '#f3dfb7' }).setOrigin(.5);
    track.on('pointerdown', (pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      if (pointer.button !== 0 || !host.enabled()) return;
      event.stopPropagation(); this.dragging = true; playSe('controlOn'); this.slide(pointer);
    });
    track.on('pointerup', (pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      if (pointer.button === 0) event.stopPropagation();
      this.pointerUp(pointer);
    });
    this.toolbar.add([this.sliderLabel, rail, start, end, this.sliderKnob, this.sliderValue, track]);
    this.progress = scene.add.rectangle(-502, 55, 1004, 2, 0xe3bc8a).setOrigin(0, .5).setScale(0, 1);
    this.closeButton = scene.add.container(514, -73);
    const closePaint = new CrayonPatch(scene, 0, 0, 35, 30, 0x26364a, .92, { animateChanges: false, surface: 'button' });
    const cross = scene.add.graphics().lineStyle(1.5, 0xf6ece0).lineBetween(-5, -5, 5, 5).lineBetween(5, -5, -5, 5);
    const closeHit = scene.add.rectangle(0, 0, 38, 34, 0, 0).setInteractive({ useHandCursor: true });
    onPrimaryClick(closeHit, (_p, _x, _y, event: Phaser.Types.Input.EventData) => { event?.stopPropagation(); if (this.dragging) { this.pointerUp(_p); return; } if (host.enabled()) host.hide(); });
    closeHit.on('pointerover', () => { playSe('hover'); closePaint.setHoverColor(0x57697f); });
    closeHit.on('pointerout', () => closePaint.setHoverColor());
    this.closeButton.add([closePaint, cross, closeHit]);
    this.root.add([hit, this.paint, this.decorations, this.namePlate, this.body, this.progress, this.toolbar, this.closeButton]);
    scene.input.on('pointermove', this.pointerMove, this);
    scene.input.on('pointerup', this.pointerUp, this);
    scene.input.on('pointerupoutside', this.pointerUp, this);
    this.root.once('destroy', () => {
      scene.input.off('pointermove', this.pointerMove, this);
      scene.input.off('pointerup', this.pointerUp, this);
      scene.input.off('pointerupoutside', this.pointerUp, this);
    });
    this.redraw();
  }

  get design(): ConversationDesign { return this.prefs.design; }

  private button(x: number, y: number, width: number, text: string, id: string, action: () => void, triangles = 0): void {
    const paint = new CrayonPatch(this.scene, x, y, width, 28, 0x344459, .9, { animateChanges: false, surface: 'button' });
    const label = this.scene.add.text(x + (triangles ? 9 : 0), y, text, { fontFamily: GAME_FONT, fontSize: 14, color: '#f4eee4' }).setOrigin(.5);
    const icon = this.scene.add.graphics().fillStyle(0xf4eee4);
    for (let i = 0; i < triangles; i++) { const left = x - width / 2 + 22 + i * 7; icon.fillTriangle(left, y - 5, left, y + 5, left + 6, y); }
    const hit = this.scene.add.rectangle(x, y, width, 32, 0, 0).setInteractive({ useHandCursor: true });
    onPrimaryClick(hit, (_p, _x, _y, event: Phaser.Types.Input.EventData) => { event?.stopPropagation(); if (this.dragging) { this.pointerUp(_p); return; } if (this.host.enabled()) { if (id !== 'log') playSe('confirm'); action(); } });
    hit.on('pointerover', () => { if (this.host.enabled()) playSe('hover'); this.hoveredButton = id; this.updateButtons(); });
    hit.on('pointerout', () => { this.hoveredButton = undefined; this.updateButtons(); });
    this.buttons.set(id, { paint, label }); this.toolbar.add([paint, label, icon, hit]);
  }

  private redraw(): void {
    this.paint.removeAll(true); this.decorations.removeAll(true);
    this.paperRules = undefined;
    const { design } = this.prefs, theme = CONVERSATION_THEMES[design];
    this.revealPaint = paintConversationPanel(this.scene, design, 1100, 192, this.paint, this.decorations);
    const nameColor = design === 'paper' ? 0x805350 : 0x304360;
    if (this.namePaint) this.namePaint.setFillStyle(nameColor);
    else {
      this.namePaint = new CrayonPatch(this.scene, 0, 0, 208, 34, nameColor, 1, { animateChanges: false, surface: 'label' });
      this.namePlate.addAt(this.namePaint, 0);
    }
    this.name.setColor('#fff0e7').setStroke('#16202e', 2);
    this.body.setColor(theme.ink[this.speaker]).setStroke(theme.outline, 2);
    this.progress.setFillStyle(theme.progressColor);
    this.refreshPaperRules();
    this.syncOpacity(); this.updateButtons();
  }

  setOpeningProgress(fraction: number): void {
    if (!this.revealPaint) {
      this.root.setScale(Math.max(.001, Math.sin(fraction * Math.PI / 2)));
      return;
    }
    this.root.setScale(1);
    this.revealPaint(fraction);
    const ink = Math.min(1, Math.max(0, (fraction - .55) / .45));
    this.body.setAlpha(ink);
    this.namePlate.setAlpha(ink);
    this.toolbar.setAlpha(ink);
    this.closeButton.setAlpha(ink);
  }

  /** Dialogue only: follow the final font metrics, including long-page font shrinking. */
  private refreshPaperRules(): void {
    this.paperRules?.destroy();
    this.paperRules = undefined;
    if (this.prefs.design !== 'paper' || !this.body.text) return;
    const rules = this.scene.add.graphics();
    this.paperRules = rules;
    this.decorations.add(rules);
    const lineHeight = this.body.getTextMetrics().fontSize + this.body.style.strokeThickness;
    const spacing = this.body.lineSpacing;
    const step = lineHeight + spacing;
    const top = this.body.y + (this.body.padding.top ?? 0);
    const left = this.body.x + (this.body.padding.left ?? 0) - 6;
    const width = 1000;
    const bottom = this.body.y + 150 - (this.body.padding.bottom ?? 0);
    rules.lineStyle(PAPER_RULES.width, PAPER_RULES.color, PAPER_RULES.alpha);
    let row = 0;
    for (let y = top + lineHeight + spacing / 2; y < bottom; y += step, row++) {
      rules.beginPath();
      PAPER_RULES.offsets.forEach((offset, i) => {
        const x = left + width * i / (PAPER_RULES.offsets.length - 1);
        const penY = y + offset * (row % 2 ? -1 : 1);
        if (i === 0) rules.moveTo(x, penY);
        else rules.lineTo(x, penY);
      });
      rules.strokePath();
    }
  }

  private syncOpacity(): void {
    this.paint.setAlpha(this.prefs.opacity); this.decorations.setAlpha(this.prefs.opacity);
    // Keep the speaker readable even against a completely transparent panel.
    this.namePaint.setAlpha(this.prefs.opacity);
    const transparency = 1 - this.prefs.opacity;
    this.sliderKnob.x = OPACITY_SLIDER.left + transparency * OPACITY_SLIDER.width;
    this.sliderValue.setText(Math.round(transparency * 100) + '%');
  }
  private slide(pointer: Phaser.Input.Pointer): void {
    const point = this.root.getLocalPoint(logical(pointer.x), logical(pointer.y));
    USER_SETTINGS.update({ conversation: { opacity: 1 - Math.max(0, Math.min(1, (point.x - OPACITY_SLIDER.left) / OPACITY_SLIDER.width)) } });
    this.syncOpacity();
  }
  scrollOpacity(pointer: Phaser.Input.Pointer, delta: number): boolean {
    if (!this.host.enabled() || !this.root.visible || !this.toolbar.visible || !delta) return false;
    const point = this.toolbar.getLocalPoint(logical(pointer.x), logical(pointer.y));
    const { left, width, hitPadding, hitHeight, wheelStep } = OPACITY_SLIDER;
    if (point.x < left - hitPadding || point.x > left + width + hitPadding || Math.abs(point.y) > hitHeight / 2) return false;
    // Wheel down moves the transparency knob right; wheel up moves it left.
    USER_SETTINGS.update({ conversation: { opacity: Math.max(0, Math.min(1, this.prefs.opacity - Math.sign(delta) * wheelStep)) } });
    this.syncOpacity();
    return true;
  }
  private pointerMove(pointer: Phaser.Input.Pointer): void { if (this.dragging && this.host.enabled()) this.slide(pointer); }
  private pointerUp(pointer: Phaser.Input.Pointer): void {
    if (!this.dragging || pointer.button !== 0) return;
    this.dragging = false;
    markPointerActionHandled(pointer);
    playSe('controlOff');
  }

  setPage(text: string, name: string, speaker: ConversationPage['speaker'], index: number, count: number): void {
    if (speaker !== 'narration' && (speaker !== this.speaker || name !== this.name.text)) this.namePaint.regenerate();
    this.speaker = speaker;
    this.buttons.get('log')?.label.setText(localize(l('LOG', 'ログ')));
    this.buttons.get('auto')?.label.setText(localize(l('AUTO', 'オート')));
    this.buttons.get('skip')?.label.setText(localize(l('SKIP', 'スキップ')));
    this.sliderLabel.setText(localize(l('TRANSPARENCY', '透過度')));
    this.designLabel.setText(localize(l('DESIGN', 'デザイン')));
    const theme = CONVERSATION_THEMES[this.prefs.design];
    this.body.setText(text).setColor(theme.ink[speaker]).setFontSize(26);
    while (this.body.height > 110 && parseInt(String(this.body.style.fontSize)) > 12) this.body.setFontSize(parseInt(String(this.body.style.fontSize)) - 1);
    this.refreshPaperRules();
    this.name.setText(name); this.namePlate.setVisible(speaker !== 'narration');
    this.pageNumber.setText(String(index + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0') + ' Page');
  }
  setPlayback(mode: NovelPlaybackMode, progress: number): void {
    if (this.mode !== mode) { this.mode = mode; this.updateButtons(); }
    this.progress.setVisible(mode === 'auto').setScale(progress, 1);
  }
  private updateButtons(): void {
    for (const [id, button] of this.buttons) if (button.paint.active) button.paint.setHoverColor(
      id === this.hoveredButton ? 0x627086 : id === this.mode || id === this.prefs.design ? 0x7a665b : undefined);
  }
  update(): void {
    const pointer = this.scene.input.activePointer;
    const point = this.root.getLocalPoint(logical(pointer.x), logical(pointer.y));
    const nearToolbar = point.x >= -555 && point.x <= 555 && point.y >= 40 && point.y <= 118;
    const nearClose = point.x >= 475 && point.x <= 560 && point.y >= -115 && point.y <= -35;
    const reveal = this.prefs.opacity > 1 - CONTROLS_HIDE_TRANSPARENCY || this.dragging;
    this.toolbar.setVisible(reveal || nearToolbar);
    this.closeButton.setVisible(reveal || nearClose);
  }
}
