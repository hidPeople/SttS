import Phaser from 'phaser';
import { relatedTip, tipSpans, type TipContext, type TipSpan } from '../models/tipTerms';
import { CARD_SYSTEM_TERMS } from '../data/cardText';
import { GAME_FONT } from './fonts';
import { TOOLTIP_LAYOUT, tooltipPosition, wrapTextSegments } from './textLayout';

let nextTexture = 0;
const SLOPE = 1.42;
const resolution = 2;
const inset = TOOLTIP_LAYOUT.screenMargin;
const revealDuration = { normal: 120, tutorial: 200 };

function paintPaper(ctx: CanvasRenderingContext2D, w: number, h: number, light: boolean) {
  let seed = 48271;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const corners = [[3, 3], [w - 3, 3], [w - 3, h - 3], [3, h - 3]];
  const path = new Path2D();
  corners.forEach(([x, y], side) => {
    const [endX, endY] = corners[(side + 1) % 4];
    const steps = Math.ceil(Math.hypot(endX - x, endY - y) / 9);
    for (let i = 0; i < steps; i++) {
      const wobble = (random() - .5) * 3.2;
      const px = x + (endX - x) * i / steps + (side % 2 ? wobble : 0);
      const py = y + (endY - y) * i / steps + (side % 2 ? 0 : wobble);
      if (!side && !i) path.moveTo(px, py); else path.lineTo(px, py);
    }
  });
  path.closePath();
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = light ? '#faf6ee' : '#302934';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = light ? 'rgba(107,88,99,.09)' : 'rgba(197,166,193,.105)';
  for (let x = -h * SLOPE; x < w; x += 3 + random() * 2.4) {
    ctx.lineWidth = .6 + random() * 1.1;
    ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h * SLOPE, 0); ctx.stroke();
  }
  ctx.fillStyle = light ? 'rgba(104,84,86,.13)' : 'rgba(232,208,221,.14)';
  for (let i = 0; i < w * h / 18; i++) ctx.fillRect(random() * w, random() * h, .5 + random(), .7);
  ctx.restore();
  ctx.strokeStyle = light ? '#d1bfbc' : '#957e92';
  ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke(path);
}

/** One local texture for the paper, glyphs and reveal. Works in nested containers and both renderers. */
export class TipPanel extends Phaser.GameObjects.Container {
  private paper = document.createElement('canvas');
  private texture: Phaser.Textures.CanvasTexture;
  readonly surface: Phaser.GameObjects.Image;
  private motion?: Phaser.Tweens.Tween;
  private content?: string;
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

  show(text: string): void {
    const opening = !this.visible;
    const changed = text !== this.content;
    if (!opening && !changed) return;
    if (changed) {
      this.compose(text);
      this.content = text;
      if (this.child && !this.links.some(link => link.id === this.childId)) this.clearChild();
    }
    this.setVisible(true);
    if (opening) {
      this.motion?.remove();
      this.draw(0);
      this.motion = this.scene.tweens.addCounter({ from: 0, to: 1, duration: this.light ? revealDuration.tutorial : revealDuration.normal,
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

  private clearChild(): void {
    this.child?.destroy();
    this.child = undefined;
    this.childId = undefined;
    this.childLink = undefined;
  }

  private compose(text: string): void {
    const ctx = this.paper.getContext('2d')!;
    const heading = this.light ? null : text.match(/^([^\n]+?)[：:]\n/);
    const excluded = new Set(this.excluded);
    for (const span of heading ? tipSpans(heading[1], excluded) : []) if (span.term) excluded.add(span.term);
    this.branchTerms = excluded;
    const body = text.slice(heading?.[0].length ?? 0);
    const spans = this.context ? tipSpans(body, excluded) : [{ text: body }];
    const paragraphs: TipSpan[][] = [];
    if (heading) {
      const [title, variant] = heading[1].split(' ｜ ');
      paragraphs.push([{ text: title, heading: true }, ...(variant ? [{ text: '  │  ' + variant, secondary: true }] : [])]);
    }
    paragraphs.push(spans);
    const maxWidth = Math.min(TOOLTIP_LAYOUT.maxWidth, this.scene.scale.width - inset * 2);
    let font = TOOLTIP_LAYOUT.fontSize;
    const measure = (s: TipSpan) => {
      ctx.font = (s.heading ? 'bold ' : '') + (font + (s.heading ? 2 : 0)) + 'px ' + GAME_FONT;
      return ctx.measureText(s.text).width;
    };
    const extraPadding = () => font * TOOLTIP_LAYOUT.edgePaddingRatio * (this.light ? 2 : 1);
    const padding = () => ({ x: TOOLTIP_LAYOUT.paddingX + extraPadding(), y: TOOLTIP_LAYOUT.paddingY + extraPadding() });
    const layout = () => wrapTextSegments(paragraphs, maxWidth - 2 * padding().x, measure);
    let lines = layout();
    while (font > 1 && lines.length * (font + 7) + 2 * padding().y > this.scene.scale.height - inset * 2) {
      font--; lines = layout();
    }
    const pad = padding();
    const w = Math.ceil(2 * pad.x + Math.max(...lines.map(line => line.reduce((total, s) => total + measure(s), 0))));
    const h = Math.ceil(2 * pad.y + lines.length * (font + 7));
    this.setSize(w, h);
    this.paper.width = w * resolution; this.paper.height = h * resolution;
    ctx.scale(resolution, resolution);
    paintPaper(ctx, w, h, this.light);
    ctx.textBaseline = 'middle';
    this.links = [];
    lines.forEach((line, index) => {
      let x = pad.x;
      const y = pad.y + index * (font + 7);
      for (const span of line) {
        const width = measure(span);
        ctx.fillStyle = this.light ? '#242026' : span.term ? (span.term in CARD_SYSTEM_TERMS ? '#99d6ff' : '#ffaace') : span.secondary ? '#f4c5d9' : '#fff9fc';
        ctx.fillText(span.text, x, y + (font + 7) / 2);
        if (span.term) this.links.push({ id: span.term, box: new Phaser.Geom.Rectangle(x, y, width, font + 7) });
        x += width;
      }
    });
    this.texture.setSize(this.paper.width, this.paper.height);
    this.surface.setSizeToFrame();
  }

  private draw(progress: number): void {
    const ctx = this.texture.context;
    ctx.clearRect(0, 0, this.paper.width, this.paper.height);
    if (progress > 0) {
      ctx.save();
      ctx.scale(resolution, resolution);
      if (progress < 1) {
        const front = progress * (this.width + SLOPE * this.height + 20) - 10;
        ctx.beginPath(); ctx.moveTo(0, 0);
        for (let y = 0; y < this.height; y += 5) {
          const jitter = Math.sin(y * 73.17) * 6.5;
          for (const dy of [0, 3, 5]) {
            const row = Math.min(this.height, y + dy);
            ctx.lineTo(Math.max(0, Math.min(this.width, front - SLOPE * row + jitter + (dy === 3 ? 2 : -1))), row);
          }
        }
        ctx.lineTo(0, this.height); ctx.closePath(); ctx.clip();
      }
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
        child.setPosition(pos.x - world.tx, pos.y - world.ty);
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
      this.child = new TipPanel(this.scene, this.context, false, [...this.branchTerms, link.id]);
      this.add(this.child);
      this.child.show(relatedTip(link.id, this.context()));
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
