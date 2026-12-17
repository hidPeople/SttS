import { renderScale } from '../models/renderResolution';
import Phaser from 'phaser';
import { crayonArtwork, drawCrayon, paintCanvas, prepareButtonPaint, type CrayonSurface } from './crayonMaterial';
import { CRAYON_ANIMATION } from '../data/ui';

// Colour choices are shared; every generated patch has its own random strokes.
export const CRAYON_COLORS = {
  player: 0x244e83,
  enemy: 0x852d42,
  hpIntent: 0x171a24,
  epIntent: 0x552b72,
  button: 0x344860,
  hover: 0x526b86,
  dangerHover: 0x934753,
};

interface CrayonPatchOptions {
  animateChanges?: boolean;
  surface?: CrayonSurface;
}

type CrayonArtwork = ReturnType<typeof crayonArtwork>;
let nextPatchId = 0;

/** Painted surface with the same colour controls used by existing button states. */
export class CrayonPatch extends Phaser.GameObjects.Image {
  private paintColor: number;
  private accentColor = 0;
  private accentAmount = 0;
  private targetColor?: number;
  private artwork?: CrayonArtwork;
  get brushArtwork() { return this.artwork; }
  private canvasTexture: Phaser.Textures.CanvasTexture;
  private redrawTween?: Phaser.Tweens.Tween;
  private hoverColor?: number;
  private renderFrame?: () => void;
  private presentedLastFrame = false;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number, color: number, alpha = 1,
    private readonly paintOptions: CrayonPatchOptions = {}) {
    const key = `crayon-patch-${nextPatchId++}`;
    const texture = scene.textures.createCanvas(key, Math.ceil(Math.max(8, Math.ceil(width)) * renderScale), Math.ceil(Math.max(8, Math.ceil(height)) * renderScale))!;
    super(scene, x, y, key);
    this.canvasTexture = texture;
    this.paintColor = color;
    scene.add.existing(this);
    this.setName('crayon-patch').setDisplaySize(width, height).setAlpha(alpha);
    this.redraw(false);
    // Construction is followed by border, size and enabled-state setup. None of
    // those changes replace a visible surface until the scene has rendered it.
    const onRendered = () => { this.presentedLastFrame = this.isPaintVisible(); };
    scene.events.on(Phaser.Scenes.Events.RENDER, onRendered);
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.events.off(Phaser.Scenes.Events.RENDER, onRendered);
      this.redrawTween?.stop();
      this.renderFrame = undefined;
      this.artwork = undefined;
      scene.textures.remove(key);
    });
  }

  setFillStyle(color: number, alpha = 1): this {
    this.paintColor = color;
    this.setAlpha(alpha);
    return this.refreshPaint();
  }

  // Old border highlights become a lighter pigment instead of a geometric outline.
  setStrokeStyle(width: number, color = 0xffffff, alpha = 1): this {
    this.accentColor = color;
    this.accentAmount = Math.min(0.22, width * 0.04) * alpha;
    return this.refreshPaint();
  }

  private refreshPaint(): this {
    if (this.targetColor !== this.resolvedColor()) this.redraw(true);
    return this;
  }

  /** Hover only recolours the current frame; it never regenerates or restarts a wipe. */
  setHoverColor(color?: number): this {
    if (this.hoverColor !== color) {
      this.hoverColor = color;
      this.renderFrame?.();
    }
    return this;
  }

  private resolvedColor(color = this.paintColor): number {
    const mix = (shift: number) => Math.round(((color >> shift) & 255) * (1 - this.accentAmount) + ((this.accentColor >> shift) & 255) * this.accentAmount);
    return (mix(16) << 16) | (mix(8) << 8) | mix(0);
  }

  /** Reveal the already generated button without changing its strokes or paper grain. */
  drawEntrance(progress: number): void {
    if (!this.artwork) return;
    const { context, canvas } = this.canvasTexture;
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawCrayon(this.scene, context, this.artwork, this.resolvedColor(), progress, true);
    this.canvasTexture.refresh();
  }

  /** Scrub a left-to-right repaint without rebuilding either texture on each frame. */
  beginFillSweep(color: number, oldAlpha = 1): (progress: number) => boolean {
    const { canvas, context } = this.canvasTexture;
    const original = paintCanvas(canvas.width, canvas.height);
    // Only the old paint is translucent. The untouched side must stay as dim as it was.
    const old = original.getContext('2d')!;
    old.globalAlpha = oldAlpha;
    old.drawImage(canvas, 0, 0);
    const pigment = this.resolvedColor(color);
    const sweep = prepareButtonPaint(this.scene, original, this.artwork, pigment);
    let step = sweep.paint(context, 0);
    this.canvasTexture.refresh();
    return progress => {
      if (progress <= 0) {
        this.renderFrame?.();
        return false;
      }
      const next = sweep.paint(context, progress);
      this.canvasTexture.refresh();
      if (progress >= 1) {
        this.artwork = sweep.art;
        this.paintColor = color;
        this.targetColor = pigment;
        return false;
      }
      const advanced = next > step;
      step = next;
      return advanced;
    };
  }

  /** Force a fresh shape, including when only the associated intent changed. */
  regenerate(width = this.displayWidth, height = this.displayHeight, color = this.paintColor): this {
    this.paintColor = color;
    this.redraw(true, width, height);
    return this;
  }

  fit(width: number, height: number): this {
    if (Math.abs(this.displayWidth - width) > 0.01 || Math.abs(this.displayHeight - height) > 0.01) this.regenerate(width, height);
    return this;
  }

  private isPaintVisible(): boolean {
    let current: Phaser.GameObjects.Image | Phaser.GameObjects.Container = this;
    while (true) {
      if (!current.visible || current.alpha <= 0 || current.scaleX === 0 || current.scaleY === 0) return false;
      if (!current.parentContainer) return Boolean(current.displayList);
      current = current.parentContainer;
    }
  }

  private redraw(animate: boolean, width = this.displayWidth, height = this.displayHeight): void {
    const interrupted = Boolean(this.redrawTween);
    this.redrawTween?.stop();
    this.redrawTween = undefined;
    const oldArt = this.artwork;
    const oldColor = this.targetColor;
    const oldWidth = this.canvasTexture.canvas.width, oldHeight = this.canvasTexture.canvas.height;
    const logicalWidth = Math.max(8, Math.ceil(width)), logicalHeight = Math.max(8, Math.ceil(height));
    const w = Math.ceil(logicalWidth * renderScale), h = Math.ceil(logicalHeight * renderScale);
    const seconds = CRAYON_ANIMATION.redrawDuration;
    const duration = (Number.isFinite(seconds) ? Math.max(0, seconds) : .25) * 1000;
    const wipe = animate && this.presentedLastFrame && this.isPaintVisible() && duration > 0
      && this.paintOptions.animateChanges !== false && oldArt && oldColor !== undefined;
    let snapshot: HTMLCanvasElement | undefined;
    if (wipe && interrupted) {
      snapshot = paintCanvas(w, h);
      const hover = this.hoverColor;
      this.hoverColor = undefined;
      this.renderFrame?.();
      this.hoverColor = hover;
      snapshot.getContext('2d')!.drawImage(this.canvasTexture.canvas, 0, 0, w, h);
    }
    if (oldWidth !== w || oldHeight !== h) {
      this.canvasTexture.setSize(w, h);
      this.setTexture(this.canvasTexture.key);
    }
    this.setDisplaySize(width, height);
    const ctx = this.canvasTexture.context;
    const artwork = this.artwork = crayonArtwork(logicalWidth, logicalHeight, this.paintOptions.surface, oldArt?.paperOrigin, renderScale);
    const color = this.targetColor = this.resolvedColor();
    const pigment = (base: number) => this.hoverColor === undefined ? base : this.resolvedColor(this.hoverColor);
    const finish = () => {
      ctx.clearRect(0, 0, w, h);
      drawCrayon(this.scene, ctx, this.artwork ?? artwork, pigment(this.targetColor ?? color));
      this.canvasTexture.refresh();
    };
    this.renderFrame = finish;
    if (!wipe) { finish(); return; }

    const state = { progress: 0 };
    const draw = () => {
      if (state.progress >= 1) return finish();
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.scale(w / oldWidth, h / oldHeight);
      if (snapshot) ctx.drawImage(snapshot, 0, 0, oldWidth, oldHeight);
      else drawCrayon(this.scene, ctx, oldArt, pigment(oldColor));
      ctx.globalCompositeOperation = 'destination-out';
      drawCrayon(this.scene, ctx, oldArt, pigment(oldColor), state.progress);
      ctx.restore();
      drawCrayon(this.scene, ctx, artwork, pigment(color), state.progress);
      this.canvasTexture.refresh();
    };
    this.renderFrame = draw;
    draw();
    this.redrawTween = this.scene.tweens.add({
      targets: state, progress: 1, duration, ease: 'Linear', onUpdate: draw,
      onComplete: () => { this.renderFrame = finish; finish(); this.redrawTween = undefined; },
    });
  }
}

/** Static menus share a bounded set of materials per size and reuse tinted textures across scenes.
 * No stroke regeneration, wipe tween, or per-frame visibility listener on these surfaces. */
export class CachedCrayonPatch extends Phaser.GameObjects.Image {
  private static readonly materials = new WeakMap<Phaser.Textures.TextureManager, Map<string, CrayonArtwork>>();
  private static nextButton = 0;
  private readonly artwork: CrayonArtwork;
  get brushArtwork() { return this.artwork; }
  private accentColor = 0;
  private accentAmount = 0;
  private hoverColor?: number;
  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number,
    private paintColor: number, alpha = 1, options: CrayonPatchOptions & { menuPaper?: boolean } = {}) {
    const variation = options.surface ? ':' + options.surface + '-' + (CachedCrayonPatch.nextButton++ % 6) : '';
    const materialKey = `menu-crayon:${Math.ceil(width)}x${Math.ceil(height)}${variation}${options.menuPaper ? ':paper' : ''}`;
    super(scene, x, y, '__WHITE');
    let materials = CachedCrayonPatch.materials.get(scene.textures);
    if (!materials) {
      materials = new Map();
      CachedCrayonPatch.materials.set(scene.textures, materials);
    }
    const artwork = materials.get(materialKey) ?? crayonArtwork(width, height, options.menuPaper ? 'panel' : options.surface, undefined, renderScale);
    materials.set(materialKey, artwork);
    this.artwork = artwork;
    this.setData('materialKey', materialKey);
    scene.add.existing(this);
    this.setSize(width, height).setAlpha(alpha);
    this.refreshPaint();
    this.setDisplaySize(width, height);
  }
  setFillStyle(color: number, alpha = 1): this {
    this.paintColor = color; this.setAlpha(alpha); return this.refreshPaint();
  }
  setStrokeStyle(width: number, color = 0xffffff, alpha = 1): this {
    this.accentColor = color;
    this.accentAmount = Math.min(0.22, width * 0.04) * alpha;
    return this.refreshPaint();
  }
  setHoverColor(color?: number): this {
    if (this.texture?.key.startsWith('panel-paint-')) return this;
    this.hoverColor = color;
    return this.refreshPaint();
  }
  private refreshPaint(): this {
    const color = this.hoverColor ?? this.paintColor;
    const mix = (shift: number) => Math.round(((color >> shift) & 255) * (1 - this.accentAmount) + ((this.accentColor >> shift) & 255) * this.accentAmount);
    const pigment = (mix(16) << 16) | (mix(8) << 8) | mix(0);
    const materialKey = this.getData('materialKey') as string;
    const key = `${materialKey}:${pigment}`;
    if (!this.scene.textures.exists(key)) {
      const texture = this.scene.textures.createCanvas(key, Math.ceil(this.artwork.w), Math.ceil(this.artwork.h))!;
      drawCrayon(this.scene, texture.context, this.artwork, pigment);
      texture.refresh();
    }
    return this.setTexture(key);
  }
}

/** Root HUD labels keep their original coordinates, bounds, hit areas and lifetime. */
export function paintBehindLabel(text: Phaser.GameObjects.Text, color: number, paddingX = 10, paddingY = 4, options: CrayonPatchOptions = {}): CrayonPatch {
  const scene = text.scene;
  text.setStroke('#141a25', 2);
  const patch = new CrayonPatch(scene, text.x, text.y,
    Math.max(8, text.width + paddingX * 2), Math.max(8, text.height + paddingY * 2), color, 1, options);
  scene.children.moveBelow(patch, text);
  const sync = () => {
    const width = Math.max(8, text.width + paddingX * 2), height = Math.max(8, text.height + paddingY * 2);
    if (patch.displayWidth !== width || patch.displayHeight !== height) patch.fit(width, height);
    patch.setPosition(text.x + (0.5 - text.originX) * text.width, text.y + (0.5 - text.originY) * text.height);
    if (patch.depth !== text.depth) patch.setDepth(text.depth);
    patch.setVisible(text.visible && Boolean(text.text)).setAlpha(text.alpha);
  };
  sync();
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, sync);
  text.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, sync);
    patch.destroy();
  });
  return patch;
}
