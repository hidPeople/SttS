import { hoverBounds } from '../models/reactionPlacement.mjs';
import type Phaser from 'phaser';
import type { ReactionTarget } from '../models/reactionShape';
import { REACTION_SHAPES, REACTION_UI as ui } from '../data/reactions';
import { cardHoverPose } from '../models/cardHover';
import { renderScale } from '../models/renderResolution';
import type { CardInstance } from '../models/types';
import { IdleDraw } from '../models/idleDraw.mjs';
import type { Reaction, idleReactionPool } from '../models/reactions';
import { defeatFadeMs, defeatReactionAlpha, peakHandoffMs } from '../models/reactionLayout';
import { reactionLayers, reactionPainter, reactionSurface } from './reactionArt';
import { ignorePortraitHoverOcclusion } from './portraitHover';
import { onPrimaryClick } from './pointerActions';

type Trigger = 'portrait' | 'idle' | CardInstance;
let serial = 0;

export class BattleReactions {
  static readonly depth = 46;
  get hoverBox(){
    return typeof this.trigger==='object' && this.art?.placement ? hoverBounds(this.art) : null;
  }
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly materials: CanvasImageSource[];
  private readonly width: number;
  private readonly bounds: ReturnType<typeof reactionSurface>;
  private readonly layer = reactionLayers();
  private art?: ReturnType<typeof reactionPainter>;
  private elapsed = 0;
  private exit = 0;
  private timer = 0;
  private trigger?: Trigger | 'touch' | 'peak';
  private readonly pendingPeaks: Reaction[] = [];
  private defeatFade?: number;
  private readonly idleDraw = new IdleDraw();
  private idle?: ReturnType<typeof idleReactionPool>;
  private idleCheck = 0;
  private target?: object;
  private suppressPortrait = false;
  private upTime = 0;
  private portraitId?: string;
  private enemyLeft?: number;
  private line?: Reaction;
  private decorSeed = 0;
  private readonly bottom: number;

  constructor(scene: Phaser.Scene, cardHeight: number, private logRight: number,
    private choose: (trigger: Exclude<Trigger,'idle'>) => Reaction,
    private getIdle: () => ReturnType<typeof idleReactionPool>,
    private touchTarget?: () => ReactionTarget, private portrait?: () => string|undefined,
    private enemyBoundary?: () => number|undefined, private japanese:()=>boolean=()=>false) {
    const x = ui.left - 90;
    const pose = cardHoverPose(0, 1, 2, cardHeight);
    const bottom = this.bottom = pose.y - cardHeight * pose.scale / 2 - ui.cardGap;
    this.width = logRight - x;
    this.materials = [scene.textures.get('shared-menu-paper').getSourceImage() as HTMLImageElement];
    const bounds=this.bounds=reactionSurface(this.width);
    this.texture = scene.textures.createCanvas('battle-reaction-' + serial++, bounds.width*renderScale, bounds.height*renderScale)!;
    this.texture.context.scale(renderScale, renderScale);
    this.image = ignorePortraitHoverOcclusion(scene.add.image(x, bottom, this.texture.key)
      .setOrigin(bounds.left/bounds.width,bounds.anchorY/bounds.height).setScale(1 / renderScale).setDepth(BattleReactions.depth).setVisible(false),
      (px, py) => {
        const p=this.art?.placement;
        return this.trigger !== 'idle'||!p?.scale||!this.art?.contains((px-p.x)/p.scale,(py-bottom)/p.scale+this.art.geometry.stageHeight);
      });
    // Only the idle bubble consumes input. No pixel readback during pointer movement.
    this.image.setInteractive({}, (_area: unknown, px: number, py: number) =>
      this.trigger === 'idle' && !!this.art?.contains(px/renderScale-bounds.left, py/renderScale-bounds.anchorY+this.art.geometry.stageHeight));
    onPrimaryClick(this.image, (pointer, _x, _y, event) => {
      if (this.trigger !== 'idle') return;
      event?.stopPropagation();
      this.upTime = pointer.upTime;
      const pool = this.getIdle();
      if (pool.options.length !== 1 || pool.options[0].text !== this.line?.text) this.advanceIdle(pool);
    });
    scene.events.once('shutdown', () => {
      this.art = undefined;
      scene.textures.remove(this.texture.key);
    });
  }

  private advanceIdle(pool: ReturnType<typeof idleReactionPool>) {
    this.idle = pool;
    if (pool.options.length) this.show('idle', this.idleDraw.next(pool.options));
    else {
      this.trigger = undefined;
      this.timer = 0;
    }
  }

  yieldToEp() {
    this.suppressPortrait = true;
    if (this.trigger === 'peak') return;
    this.trigger = undefined;
    this.timer = 0;
  }

  touch(line: Reaction) {
    if (this.trigger === 'peak' || this.defeatFade !== undefined) return;
    this.suppressPortrait = true;
    this.show('touch', line);
  }

  peak(line: Reaction) {
    // The fatal line can arrive just before the damage, and the silent thought
    // in the same frame. Neither should erase a pending line during the fade.
    if (this.trigger !== 'peak' && this.image.visible) this.fadeOrdinary();
    if (this.trigger === 'peak' || this.defeatFade !== undefined) this.pendingPeaks.push(line);
    else this.show('peak', line);
  }

  fadeOrdinary() {
    // The fatal line and the silent thought own the regular hover slot.
    // Freeze any other visible frame, including a card already closing.
    if (this.trigger === 'peak' || this.defeatFade !== undefined) return;
    this.trigger = undefined;
    this.art = undefined;
    this.timer = 0;
    if (this.image.visible) this.defeatFade = 0;
  }

  // Only the result banner waits. Combat and the player's collapse keep moving.
  get peakReadTimeLeft(): number {
    const minimum = peakHandoffMs(ui.thoughtLeadMs);
    const current = this.trigger === 'peak' ? Math.max(0, minimum - this.timer) : 0;
    if (!this.pendingPeaks.length) return current;
    const fade = this.defeatFade === undefined ? 0 : Math.max(0, defeatFadeMs - this.defeatFade);
    return fade + current + minimum * this.pendingPeaks.length;
  }

  private align(line:Reaction) {
    this.portraitId=this.portrait?.();
    this.enemyLeft=ui.enemyLimit?this.enemyBoundary?.():undefined;
    const shape=REACTION_SHAPES[line.bubble][line.cry?'cry':line.speech?'speech':'thought'];
    this.art = reactionPainter(this.texture.context, this.materials, line.bubble, line.speech,
      line.text, ui.fontSize, Math.max(0, ui.thoughtLeadMs), this.width - 95, this.layer,
      shape,
      {...ui,right:this.logRight,enemyLeft:this.enemyLeft,bottom:this.bottom,...(this.touchTarget?.()??{boundary:0})},
      ui, this.decorSeed, {vertical:ui.verticalJa&&this.japanese(),cry:line.cry,link:line.link});
    this.image.alpha=this.art.geometry.bodyAlpha || this.art.geometry.textAlpha ? 1 : 0;
    const p=this.art.placement!;
    this.image.x=p.x;
    this.image.setScale(p.scale/renderScale);
  }

  private show(trigger: Trigger | 'touch' | 'peak', line: Reaction) {
    // Keep the ornaments in place if the portrait or the enemy layout changes mid-line.
    this.decorSeed++;
    this.line=line;
    this.align(line);
    this.trigger = trigger;
    this.timer = this.elapsed = this.exit = 0;
    this.image.setVisible(false);
  }

  update(delta: number, enabled: boolean, card: CardInstance | undefined, target: object | undefined,
    portrait: boolean, idleAllowed: boolean, upTime: number, allowPeak = true) {
    const pressed = this.upTime !== upTime;
    this.upTime = upTime;
    if (this.defeatFade !== undefined) {
      this.defeatFade += delta;
      this.image.alpha = defeatReactionAlpha(this.defeatFade);
      if (allowPeak && this.image.alpha > 0) return;
      this.image.setVisible(false);
      this.defeatFade = undefined;
      if (!allowPeak) this.pendingPeaks.length = 0;
      const pending = this.pendingPeaks.shift();
      if (pending) this.show('peak',pending);
    }
    if (!portrait && this.trigger !== 'touch') this.suppressPortrait = false;
    this.timer += delta;
    if (!enabled || card || portrait || !idleAllowed || pressed) this.idle = undefined;
    if (this.trigger === 'peak' && allowPeak) {
      // Finish independently of turn input locks, without delaying combat or defeat.
      if (this.pendingPeaks.length && this.timer >= peakHandoffMs(ui.thoughtLeadMs)) {
        this.show('peak', this.pendingPeaks.shift()!);
      } else if (this.timer >= ui.touchMs && !this.pendingPeaks.length) this.trigger = undefined;
    } else if (!enabled) {
      this.pendingPeaks.length = 0;
      this.timer = 0;
      if (typeof this.trigger !== 'object' && !this.exit) {
        this.trigger = this.art = undefined;
        this.image.setVisible(false);
        return;
      }
      // The card leaves the hand before the usual pointerout can finish.
      this.trigger = undefined;
    } else if (card) {
      if (this.trigger !== card || target !== this.target) this.show(card, this.choose(card));
      this.target = target;
      this.suppressPortrait = false;
    } else if (this.trigger === 'touch' && this.timer < ui.touchMs) {
      // Moving off the portrait does not cut off a touch response.
    } else if (portrait && !this.suppressPortrait) {
      if (this.trigger !== 'portrait') this.show('portrait', this.choose('portrait'));
    } else {
      if ((this.trigger && this.trigger !== 'idle') || !idleAllowed || pressed || portrait) {
        this.trigger = undefined;
        this.timer = 0;
      } else {
        // Check eligibility during quiet frames only, not on every render.
        this.idleCheck -= delta;
        if (!this.idle || this.idleCheck <= 0 || this.timer >= ui.idleMs) {
          const previous = this.idle;
          const pool = this.idle = this.getIdle();
          this.idleCheck = 200;
          const visible = this.trigger === 'idle';
          if (!pool.options.length || (previous && !previous.options.length) ||
              (visible && (previous?.group !== pool.group || !pool.options.some(r => r.text === this.line?.text)))) {
            this.trigger = undefined;
            this.timer = 0;
          } else if (this.timer >= ui.idleMs) {
            if (visible && (pool.rest || pool.options.length === 1)) {
              this.trigger = undefined;
              this.timer = 0;
            } else if (pool.options.length === 1 && this.line?.text === pool.options[0].text && previous) {
              this.timer = 0;
            } else this.advanceIdle(pool);
          }
        }
      }
    }
    if (!this.art) return;
    const changed=this.portrait?.()!==this.portraitId || (ui.enemyLimit && this.enemyBoundary?.()!==this.enemyLeft);
    if(changed)this.align(this.line!);
    const art = this.art;
    const next = this.trigger ? Math.min(art.duration, this.elapsed + delta) : this.elapsed;
    if (!this.trigger) this.exit += delta;
    if (!this.trigger && (this.exit >= art.exitMs || next <= art.wait)) {
      this.art = undefined;
      this.image.setVisible(false);
    } else if (next <= art.wait || this.image.alpha===0) {
      this.image.setVisible(false);
    } else if (changed || next !== this.elapsed || this.exit > 0) {
      const ctx = this.texture.context;
      const {left,anchorY,width,height}=this.bounds;
      ctx.clearRect(0,0,width,height);
      ctx.save();ctx.translate(left,anchorY-art.geometry.stageHeight);
      art.draw(next, this.exit);
      ctx.restore();
      this.texture.refresh();
      this.image.setVisible(!!art.placement?.scale);
    }
    this.elapsed = next;
  }
}
