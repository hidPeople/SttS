import { playSe } from '../platform/soundEffects';
import { crayonArtwork, drawTipPaper } from './crayonMaterial';
import { clipTipReveal, normalTipRevealMs } from './tipReveal';
import Phaser from 'phaser';
import { childTipContext, relatedTip, relatedTipCards, tipSpans, type InlineTip, type TipContext, type TipSpan } from '../models/tipTerms';
import { CARD_SYSTEM_TERMS } from '../data/cardText';
import { CARD_DEFINITIONS } from '../data/cards';
import { cardDescriptionLines } from '../models/cardDescription';
import { localizeGameText } from '../models/gameText';
import { CARD_WIDTH, CARD_HEIGHT, createCardShell } from './cardPresentation';
import { renderCardText } from './cardText';
import { GAME_FONT } from './fonts';
import { paintCanvasText } from './canvasUiText';
import { TOOLTIP_LAYOUT, tooltipPosition, wrapTextSegments } from './textLayout';

let nextTexture = 0;
const resolution = 2;
const inset = TOOLTIP_LAYOUT.screenMargin;

/** One local texture for the paper, glyphs and reveal. Works in nested containers and both renderers. */
export class TipPanel extends Phaser.GameObjects.Container {
  private paper = document.createElement('canvas');
  private texture: Phaser.Textures.CanvasTexture;
  readonly surface: Phaser.GameObjects.Image;
  private motion?: Phaser.Tweens.Tween;
  private content?: string;
  private cardLinks: readonly string[] = [];
  private inlineTips: readonly InlineTip[] = [];
  private links: { id: string; box: Phaser.Geom.Rectangle }[] = [];
  private child?: TipPanel;
  private childId?: string;
  private childLink?: Phaser.Geom.Rectangle;
  private excluded: Set<string>;
  private branchTerms = new Set<string>();

  constructor(scene: Phaser.Scene, private context?: () => TipContext, private light = false, ancestors: Iterable<string> = []) {
    super(scene);
    this.excluded = new Set(ancestors);
    this.texture = scene.textures.createCanvas('tip-paper-' + nextTexture++, 1, 1)!;
    this.surface = new Phaser.GameObjects.Image(scene, 0, 0, this.texture.key).setOrigin(0).setScale(1 / resolution);
    this.surface.setInteractive(); // setSizeToFrame also resizes Phaser's default hit area.
    // Let pointer movement reach the related-term navigator. Consume clicks and scrolls
    // before scene-wide handlers (enemy selection, log scrolling, right-click menu).
    const stopClick = (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => event.stopPropagation();
    this.surface.on('pointerdown', stopClick);
    this.surface.on('pointerup', stopClick);
    this.surface.on('wheel', (_pointer: Phaser.Input.Pointer, _dx: number, _dy: number, _dz: number, event: Phaser.Types.Input.EventData) => event.stopPropagation());
    this.add(this.surface);
    scene.add.existing(this);
    this.setVisible(false);
    this.once('destroy', () => {
      this.motion?.remove();
      scene.textures.remove(this.texture.key);
    });
  }

  show(text: string, relatedCards: readonly string[] = [], inline: readonly InlineTip[] = []): void {
    const opening = !this.visible;
    const linksChanged = inline.length !== this.inlineTips.length || inline.some(({ start, end, description, kind }, i) =>
      kind !== this.inlineTips[i].kind ||
      start !== this.inlineTips[i].start || end !== this.inlineTips[i].end || description !== this.inlineTips[i].description);
    const changed = linksChanged || text !== this.content || relatedCards.length !== this.cardLinks.length
      || relatedCards.some((id, index) => id !== this.cardLinks[index]);
    if (!opening && !changed) return;
    if (changed) {
      this.inlineTips = inline;
      if (linksChanged && this.childId?.startsWith('inline:')) this.clearChild();
      this.compose(text, relatedCards);
      this.content = text;
      this.cardLinks = [...relatedCards];
      if (this.child && !this.links.some(link => link.id === this.childId)) this.clearChild();
    }
    this.setVisible(true);
    if (opening) {
      playSe('tip');
      this.motion?.remove();
      this.draw(0);
      this.motion = this.scene.tweens.addCounter({ from: 0, to: 1, duration: this.light ? 200 : normalTipRevealMs,
        onUpdate: tween => this.draw(tween.getValue() ?? 0),
        onComplete: () => { this.motion = undefined; },
      });
    } else if (!this.motion) this.draw(1);
  }

  hide(): void {
    this.setVisible(false);
    this.motion?.remove(); this.motion = undefined;
    this.clearChild();
  }

  clearChild(): void {
    this.child?.destroy();
    this.child = undefined;
    this.childId = undefined;
    this.childLink = undefined;
  }

  private compose(text: string, relatedCards: readonly string[]): void {
    const ctx = this.paper.getContext('2d')!;
    const heading = this.light ? null : text.match(/^([^\n]+?)[：:]\n/);
    const excluded = new Set(this.excluded);
    // An action can have the exact same name as a status it applies.
    for (const span of heading && !this.context?.().intent ? tipSpans(heading[1], new Set()) : []) {
      if (!span.term) continue;
      excluded.add(span.term);
    }
    this.branchTerms = excluded;
    const body = text.slice(heading?.[0].length ?? 0);
    const paragraphs: TipSpan[][] = [];
    if (heading) {
      const [title, variant] = heading[1].split(' ｜ ');
      paragraphs.push([{ text: title, heading: true }, ...(variant ? [{ text: '  │  ' + variant, secondary: true }] : [])]);
    }
    // Named Tips place the introductory prose before the effect list. Keep the
    // separate blank line before live values and any authored line breaks intact.
    const flavorEnd = heading && !/^[・•]/u.test(body) ? body.search(/\n\n(?=[・•])/u) : -1;
    const spansFor = (section: string) => this.context ? tipSpans(section, excluded, undefined, relatedCards, this.inlineTips) : [{ text: section }];
    if (flavorEnd >= 0) paragraphs.push(spansFor(body.slice(0, flavorEnd)));
    const effects = spansFor(flavorEnd >= 0 ? body.slice(flavorEnd + 2) : body);
    const maxWidth = Math.min(TOOLTIP_LAYOUT.maxWidth, this.scene.scale.width - inset * 2);
    let font = TOOLTIP_LAYOUT.fontSize;
    const measure = (s: TipSpan) => {
      ctx.font = (s.heading ? 'bold ' : '') + (font + (s.heading ? 2 : 0)) + 'px ' + GAME_FONT;
      return ctx.measureText(s.text).width;
    };
    const extraPadding = () => font * TOOLTIP_LAYOUT.edgePaddingRatio * (this.light ? 2 : 1);
    const padding = () => ({ x: TOOLTIP_LAYOUT.paddingX + extraPadding(), y: TOOLTIP_LAYOUT.paddingY + extraPadding() });
    const layout = () => {
      const width = maxWidth - 2 * padding().x;
      const intro = wrapTextSegments(paragraphs, width, measure);
      const lines = intro.concat(wrapTextSegments([effects], width, measure));
      const gap = flavorEnd >= 0 ? (font + 7) / 2 : 0;
      return { lines, effectStart: intro.length, gap, height: lines.length * (font + 7) + gap };
    };
    let fitted = layout();
    while (font > 1 && fitted.height + 2 * padding().y > this.scene.scale.height - inset * 2) {
      font--; fitted = layout();
    }
    const { lines, effectStart, gap, height } = fitted;
    const pad = padding();
    const w = Math.ceil(2 * pad.x + Math.max(...lines.map(line => line.reduce((total, s) => total + measure(s), 0))));
    const h = Math.ceil(2 * pad.y + height);
    this.setSize(w, h);
    this.paper.width = w * resolution; this.paper.height = h * resolution;
    ctx.scale(resolution, resolution);
    drawTipPaper(this.scene, ctx, crayonArtwork(w, h), this.light);
    ctx.textBaseline = 'middle';
    this.links = [];
    lines.forEach((line, index) => {
      let x = pad.x;
      const y = pad.y + index * (font + 7) + (index >= effectStart ? gap : 0);
      for (const span of line) {
        const width = measure(span);
        const cardLink = span.term?.startsWith('card:');
        const damage = span.term?.startsWith('inline:') ? this.inlineTips[Number(span.term.slice(7))]?.kind : undefined;
        if (damage) ctx.fillStyle = damage === 'EP' ? '#ff82b9' : '#ed4049';
        else if (cardLink) ctx.fillStyle = this.light ? '#78579c' : '#dbc2ff';
        else if (this.light) ctx.fillStyle = '#242026';
        else if (span.term) ctx.fillStyle = span.term.startsWith('part:') || span.term.startsWith('inline:') || span.term in CARD_SYSTEM_TERMS ? '#99d6ff' : '#ffaace';
        else ctx.fillStyle = span.secondary ? '#f4c5d9' : '#fff9fc';
        paintCanvasText(ctx, span.text, x, y + (font + 7) / 2, font + (span.heading ? 2 : 0), !!span.heading, resolution);
        if (span.term && (!this.light || cardLink)) this.links.push({ id: span.term, box: new Phaser.Geom.Rectangle(x, y, width, font + 7) });
        x += width;
      }
    });
    this.texture.setSize(this.paper.width, this.paper.height);
    this.surface.setSizeToFrame();
  }

  private showCard(id: string): void {
    const card = CARD_DEFINITIONS[id];
    const { container, description } = createCardShell(this.scene, card, localizeGameText(card.name));
    container.setPosition(CARD_WIDTH / 2, CARD_HEIGHT / 2);
    renderCardText(this.scene, description, cardDescriptionLines(card));
    this.branchTerms = new Set(this.excluded);
    // Measure the final wrapped/scaled glyphs before parenting the shell.
    // Their current world bounds are the card panel's local coordinates.
    for (const line of description.list as Phaser.GameObjects.Container[]) {
      for (const glyph of line.list) {
        if (!(glyph instanceof Phaser.GameObjects.Text)) continue;
        const term = glyph.getData('cardTerm');
        if (term && !this.excluded.has(term)) this.links.push({ id: term, box: glyph.getBounds() });
      }
    }
    this.setSize(CARD_WIDTH, CARD_HEIGHT);
    this.surface.setDisplaySize(CARD_WIDTH, CARD_HEIGHT);
    this.add(container);
    this.setVisible(true);
  }

  private draw(progress: number): void {
    const ctx = this.texture.context;
    ctx.clearRect(0, 0, this.paper.width, this.paper.height);
    if (progress > 0) {
      ctx.save();
      ctx.scale(resolution, resolution);
      if (progress < 1) clipTipReveal(ctx, this.width, this.height, progress);
      ctx.drawImage(this.paper, 0, 0, this.width, this.height);
      ctx.restore();
    }
    this.texture.refresh();
  }

  place(x: number, y: number, above = false): void {
    const pos = tooltipPosition(x, y, this.width, this.height, this.scene.scale.width, this.scene.scale.height, above);
    this.setPosition(pos.x, pos.y);
  }

  private placeChild(child: TipPanel, row: number): void {
    const world = this.getWorldTransformMatrix();
    const candidates = [
      { x: world.tx + this.width, y: world.ty + row },
      { x: world.tx - child.width, y: world.ty + row },
      { x: world.tx + 16, y: world.ty + this.height },
      { x: world.tx + 16, y: world.ty - child.height },
    ];
    // Prefer a free side. Deeper links can otherwise double back across the original tip.
    let leastOverlap = Infinity;
    for (const candidate of candidates) {
      const pos = tooltipPosition(candidate.x, candidate.y, child.width, child.height, this.scene.scale.width, this.scene.scale.height);
      let overlap = 0;
      for (let panel: Phaser.GameObjects.Container = this; panel instanceof TipPanel; panel = panel.parentContainer) {
        const { tx, ty } = panel.getWorldTransformMatrix();
        const w = Math.min(pos.x + child.width, tx + panel.width) - Math.max(pos.x, tx);
        const h = Math.min(pos.y + child.height, ty + panel.height) - Math.max(pos.y, ty);
        overlap += Math.max(0, w) * Math.max(0, h);
      }
      if (overlap < leastOverlap) {
        child.setPosition(Math.round(pos.x) - world.tx, Math.round(pos.y) - world.ty);
        leastOverlap = overlap;
      }
      if (!overlap) break;
    }
  }

  /** Nested panels use local coordinates; hit regions use the very same wrapped spans as the ink. */
  visit(x: number, y: number): boolean {
    if (!this.visible) return false;
    const px = x - this.x, py = y - this.y;
    if (this.child && this.child.visit(px, py)) return true;
    if (px < 0 || py < 0 || px > this.width || py > this.height) return false;
    const link = this.links.find(entry => entry.box.contains(px, py));
    if (link && link.id !== this.childId && this.context) {
      this.clearChild();
      this.childId = link.id;
      this.childLink = link.box;
      const context = () => childTipContext(link.id, this.context!());
      this.child = new TipPanel(this.scene, context, false, [...this.branchTerms, link.id]);
      this.add(this.child);
      if (link.id.startsWith('card:')) this.child.showCard(link.id.slice(5));
      else if (link.id.startsWith('inline:')) this.child.show(this.inlineTips[Number(link.id.slice(7))].description);
      else this.child.show(relatedTip(link.id, context()), relatedTipCards(link.id, context().extraTriggers));
      this.placeChild(this.child, link.box.y);
    }
    return true;
  }

  containsTree(x: number, y: number): boolean {
    if (!this.visible) return false;
    const px = x - this.x, py = y - this.y;
    return (px >= 0 && py >= 0 && px <= this.width && py <= this.height) || Boolean(this.child?.containsTree(px, py));
  }

  /** Keep the direct route from a term to its open child usable even below the parent corner. */
  onPathToChild(x: number, y: number): boolean {
    if (!this.child || !this.childLink) return false;
    const px = x - this.x, py = y - this.y;
    if (this.child.onPathToChild(px, py)) return true;
    const dx = px - this.childLink.centerX, dy = py - this.childLink.centerY;
    const length = Math.hypot(dx, dy);
    if (!length) return true;
    const reach = Math.hypot(this.scene.scale.width, this.scene.scale.height) / length;
    return Phaser.Geom.Intersects.LineToRectangle(
      new Phaser.Geom.Line(px, py, px + dx * reach, py + dy * reach),
      new Phaser.Geom.Rectangle(this.child.x, this.child.y, this.child.width, this.child.height),
    );
  }
}
