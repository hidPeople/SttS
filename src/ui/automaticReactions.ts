import type Phaser from 'phaser';
// 正本はこのJSON。コンフィグツールの「吹き出し配置」で下書きを適用すると更新される。
import settings from '../data/reactionPlacement.json';
import { canJoin, batchDelay, lightArt, settleMs, frameMs } from '../models/reactionTuning.mjs';
import { REACTION_SHAPES, REACTION_UI as ui } from '../data/reactions';
import { handMasks, portraitBox } from '../models/reactionGuards';
import { defeatReactionAlpha, type Reaction } from '../models/reactionLayout';
import { measure, pick, positionAt, rect, speakerPlan, writingPlacement,
  type Box, type Guard, type JoinHint, type Path, type Placement, type Point, type Size } from '../models/reactionPlacement.mjs';
import type { JoinChance } from '../models/quoteReaction';
import type { ReactionAim } from '../models/reactionShape';
import type { CharacterPortraitDefinition } from '../models/types';
import { renderScale } from '../models/renderResolution';
import { reactionLayers, reactionPainter, reactionSurface } from './reactionArt';
import { surface } from './reactionDecor';
import { ignorePortraitHoverOcclusion } from './portraitHover';

declare const __PORTRAIT_RATIOS__:Record<string,number>;
const ratios = typeof __PORTRAIT_RATIOS__ === 'undefined' ? {} : __PORTRAIT_RATIOS__;
const config = settings.placement;
const lead = config.leadMs;
// Sample a settled first half, even while the second half is still opening.
const batchPreroll = 2600;
const artWidth = 317;
const bounds = reactionSurface(artWidth+95);
const scale = config.scale/100;
// Keep late quotes at their actual on-screen resolution. The padding
// matches the painter, including artwork that extends outside the text area.
type Frame = { ctx:CanvasRenderingContext2D; painted:number; layer:ReturnType<typeof reactionLayers> };
let serial = 0;
type Step = { line:Reaction; seed:number; f:{flash:number|null} };
type Cue = {
  step:Step; link?:Step; behind:boolean; start:number; end:number; joinAt:number;
  layer:ReturnType<typeof reactionLayers>; art:ReturnType<typeof reactionPainter>;
  size:Size; path:Path; aim?:ReactionAim; poses:{at:number;guard:Guard}[];
  frame?:Frame; speaker?:ReturnType<typeof speakerPlan>;
};
type Plane = { texture:Phaser.Textures.CanvasTexture; image:Phaser.GameObjects.Image; renderedAt:number; stillUntil:number };
type Stage = { portrait?:string; vertical:boolean; hand:number; hover?:Box|null; log:Box };

type BatchLine = {line:Reaction; forecastIds:string[]; at:number};

// Batch quotes are rolled by combat. Keep at most one undisplayed line so
// we can measure a real pair before choosing its position, without rerolls.
export class AutomaticReactions {
  private readonly planes = new Map<boolean,Plane>();
  private readonly guards = new Map<string,Guard>();
  private readonly paper:CanvasImageSource[];
  private readonly cues:Cue[] = [];
  private pending?:BatchLine;
  private readonly freeFrames:Frame[] = [];
  private readonly width = Math.min(1280, Math.ceil(config.right + config.spillRight + 150));
  private now = 0;
  private serial = 0;
  private fading?:number;
  private stage?:Stage;
  private options!:Placement;
  private masks:Box[] = [];
  private current?:Guard;

  constructor(private scene:Phaser.Scene, private assets:Record<string,CharacterPortraitDefinition>,
    private readStage:()=>Stage, private cardWidth:number, private cardHeight:number) {
    this.paper = [scene.textures.get('shared-menu-paper').getSourceImage() as HTMLImageElement];
    scene.events.once('shutdown', () => {
      this.clear();
      this.freeFrames.length=0;
      for (const plane of this.planes.values()) scene.textures.remove(plane.texture.key);
      this.planes.clear();
    });
  }

  private peakStarted = false;
  get hideHover() { return config.hoverPolicy === 'hide' && this.peakStarted; }
  beginPeak() { this.peakStarted = true; }
  endHit(skipped=false) {
    this.peakStarted = false;
    if(skipped)this.pending=undefined;
    else this.finishBatch();
  }
  finishBatch() {
    const prior=this.pending;
    this.pending=undefined;
    if(prior && this.current)this.placeLine(prior.line,0,prior.forecastIds,false);
  }
  get afterFlash() { return config.after; }

  private plane(behind:boolean) {
    let plane = this.planes.get(behind);
    if (!plane) {
      const texture = this.scene.textures.createCanvas('battle-quotes-' + serial++,
        Math.ceil(this.width * renderScale), 720 * renderScale)!;
      texture.context.scale(renderScale, renderScale);
      // Background -20, portrait 0, inactive log 28, cards 30+, active log 45.
      const image = this.scene.add.image(0,0,texture.key).setOrigin(0,0)
        .setScale(1/renderScale).setDepth(behind ? -1 : 29).setVisible(false);
      plane = { texture, image:ignorePortraitHoverOcclusion(image), renderedAt:-Infinity, stillUntil:-Infinity };
      this.planes.set(behind,plane);
    }
    return plane;
  }

  private guard(id?:string) {
    if (!id) return;
    const prior = this.guards.get(id);
    if (prior) return prior;
    const asset = this.assets[id];
    if (!asset) return;
    const frame = this.scene.textures.exists(asset.textureKey) && this.scene.textures.getFrame(asset.textureKey);
    const ratio = frame && frame.realHeight ? frame.realWidth/frame.realHeight : ratios[asset.textureKey];
    if (!ratio) return;
    const { guard } = portraitBox(asset,{ naturalWidth:ratio, naturalHeight:1 });
    this.guards.set(id,guard);
    return guard;
  }

  private syncStage() {
    const stage = this.readStage(), old = this.stage;
    if (old && old.vertical !== stage.vertical) this.clear();
    if (old && this.current && old.portrait === stage.portrait && old.vertical === stage.vertical &&
        (config.hoverPolicy!=='move' && config.hoverPolicy!=='new' || old.hover?.top===stage.hover?.top && old.hover?.left===stage.hover?.left && old.hover?.bottom===stage.hover?.bottom && old.hover?.right===stage.hover?.right) &&
        old.hand === stage.hand && old.log.top === stage.log.top && old.log.bottom === stage.log.bottom) return;
    this.stage = stage;
    this.options = writingPlacement({...config,logBox:stage.log},stage.vertical);
    this.masks = handMasks(stage.hand,this.cardWidth,this.cardHeight);
    this.current = this.guard(stage.portrait);
    if (!this.current) return;
    for (const cue of this.cues) {
      if ((config.movement==='common' && config.hoverPolicy!=='move') || (config.movement==='forecast' && cue.end-this.now < config.stillMs)) continue;
      const prior = cue.path[cue.path.length-1]?.point;
      const next = this.place(cue,[],prior);
      if (next === prior) continue;
      cue.path.push({at:this.now,point:next});
      this.plane(cue.behind).stillUntil=-Infinity;
      cue.poses.push({at:this.now,guard:this.current});
      cue.speaker=undefined;
    }
  }

  private acquireFrame():Frame {
    const spare=this.freeFrames.pop();
    if (spare) return spare;
    const frameDensity = renderScale*scale;
    const ctx=surface(Math.ceil(bounds.width*frameDensity),Math.ceil(bounds.height*frameDensity));
    ctx.scale(frameDensity,frameDensity);
    ctx.translate(bounds.left,bounds.top);
    return {ctx,painted:-Infinity,layer:reactionLayers(Math.max(1,Math.ceil(frameDensity*2)/2))};
  }

  private releaseFrame(cue:Cue) {
    // Bound idle memory even after an exceptionally long chain.
    if (cue.frame && this.freeFrames.length<3) this.freeFrames.push(cue.frame);
  }

  private paint(cue:Pick<Cue,'step'|'link'|'start'|'joinAt'|'behind'|'layer'|'aim'|'frame'>) {
    const { bubble,speech,text,cry } = cue.step.line;
    const shape = REACTION_SHAPES[bubble][cry ? 'cry' : speech ? 'speech' : 'thought'];
    const context = this.plane(cue.behind).texture.context;
    const art = reactionPainter(cue.frame?.ctx??context,this.paper,bubble,speech,text,
      ui.fontSize,lead,artWidth,cue.layer,{...shape,transparency:config.transparent,textTransparency:0},
      undefined,ui,cue.step.seed,{vertical:this.stage!.vertical,cry,link:cue.link?.line.text,
        joinDelay:cue.joinAt-cue.start+(cue.behind && cue.link ? batchPreroll : 0),
        aim:cue.aim,automatic:true,light:!!cue.frame},context);
    art.geometry.bodyAlpha = 1-config.transparent/100;
    return art;
  }

  private place(cue:Cue, forecast:Guard[], prior:Point|null, hint?:JoinHint) {
    const boxes:Box[] = [];
    if (cue.behind || !config.ignorePrevious) for (const other of this.cues) {
      if (other.step === cue.step || other.behind !== cue.behind || other.end+config.avoidExitMs <= this.now) continue;
      const p = other.path[other.path.length-1]?.point;
      if (p) boxes.push(rect(p,other.size.w,other.size.h));
    }
    const exclude = !cue.behind && (config.hoverPolicy==='move' || config.hoverPolicy==='new' && !prior)
      ? this.stage?.hover??null : null;
    const find = (guards:Guard[]) => pick(cue,cue.size,guards,this.options,boxes,prior,exclude,this.masks,hint);
    if (config.movement!=='follow' && forecast.length) {
      const point = find([this.current!,...forecast]);
      if (point) return point;
    }
    return find([this.current!]);
  }

  show(line:Reaction, flash:number|null, forecastIds:string[], initial=false, chance:JoinChance='none') {
    if (this.fading !== undefined) return;
    this.syncStage();
    if (!this.current) return;
    if (config.behind && canJoin(config,0,true) && flash===0) {
      const prior=this.pending;
      this.pending=undefined;
      if(prior){
        const link=prior.line.bubble===line.bubble && canJoin(config,this.now-prior.at,true) ? {
          line, delay:batchDelay(config,this.now-prior.at), forecastIds
        } : undefined;
        if(this.placeLine(prior.line,0,prior.forecastIds,false,link))return;
      }
      this.pending={line,forecastIds,at:this.now};
      return;
    }
    this.finishBatch();
    this.placeLine(line,flash,forecastIds,initial,undefined,chance);
  }

  // Return true only when the next line has actually been included.
  private placeLine(line:Reaction, flash:number|null, forecastIds:string[], initial:boolean,
    planned?:{line:Reaction;delay:number;forecastIds:string[]},chance:JoinChance='none') {
    const ids=planned?[...forecastIds,...planned.forecastIds]:forecastIds;
    const forecast = [...new Set(ids.map(id=>this.guard(id)))]
      .filter((g):g is Guard=>!!g && g!==this.current);
    const start = this.now + (flash===null ? 0 : config.delay);
    const end = config.life === 'seconds' ? start+config.hold : Infinity;
    const behind = config.behind && flash===0;
    // This is the logical count, independent of Ctrl and click-to-skip.
    const light = lightArt(config,flash,initial,behind);
    // Separate from the combat PRNG. Rebuilding the art never rerolls its details.
    const step = {line,seed:Math.imul(++this.serial,0x9e3779b1)>>>0,f:{flash}};
    const last = this.cues[this.cues.length-1];
    const join = !behind && last && canJoin(config,start-last.start,false,last.step.f.flash,flash) && !last.link && last.end>start &&
      last.behind===behind && last.step.line.bubble===line.bubble;
    const build = (prev?:Cue, next?:typeof planned) => {
      // A link keeps full quality if either half is an early reaction.
      const frame=light ? (prev ? prev.frame : this.acquireFrame()) : undefined;
      const layer=frame?.layer??(prev && !prev.frame ? prev.layer : reactionLayers());
      const link=next ? {line:next.line,seed:Math.imul(this.serial+1,0x9e3779b1)>>>0,f:{flash}} : prev?step:undefined;
      const delay=next?.delay??0;
      const init = {step:prev?.step??step,link,start:prev?.start??start,
        joinAt:start+delay,end:end+delay,behind,frame,layer,aim:prev?.aim};
      const art = this.paint(init);
      const cue:Cue = {...init,art,size:measure(art.geometry,this.options),path:[],poses:[]};
      const origin = prev && (positionAt(prev.path,this.now,config.moveMs)??prev.path[prev.path.length-1]?.point);
      // Preserve the first lobe's current centre when growing a pair.
      const [dx,dy] = cue.size.lobes[0];
      const prior = origin ? {x:origin.x-dx,y:origin.y-dy} : null;
      let hint:JoinHint|undefined;
      if(prev)hint={anchor:true};
      else if(!behind && config.predictJoin && canJoin(config,0,false,flash,1)){
        hint={chance};
        if(chance!=='none'){
          // Estimate with the same text length and fitted scale. No extra
          // painter, layout pass, canvas allocation or battle random draw.
          const g=art.geometry;
          hint.pair=measure({w:g.w,h:g.h,joinX:g.pairX,joinY:g.pairY,
            scale:g.project(g.width,g.height,true).scale},this.options);
        }
      }
      const point = this.place(cue,forecast,prior,hint);
      if (!point) {
        if (!prev) this.releaseFrame(cue);
        return;
      }
      if (frame) frame.painted=-Infinity;
      this.plane(behind).stillUntil=-Infinity;
      cue.poses.push({at:cue.start,guard:this.current!});
      cue.path.push({at:cue.start,point});
      return cue;
    };
    const pair = join && build(last);
    if (pair) {
      if(last.frame!==pair.frame)this.releaseFrame(last);
      this.cues[this.cues.length-1] = pair;
      return;
    }
    const reserved=planned && build(undefined,planned);
    const cue = reserved ?? build();
    if (!cue) return;
    if (config.life==='count' && this.cues.length>=config.keep) {
      const oldest=this.cues[this.cues.length-config.keep];
      oldest.end=start;
      this.plane(oldest.behind).stillUntil=-Infinity;
    }
    this.cues.push(cue);
    if(reserved)this.serial++;
    return !!reserved;
  }

  fade() {
    this.pending=undefined;
    if (this.cues.length) this.fading ??= 0;
  }
  clear() {
    this.pending=undefined;
    for (const cue of this.cues) this.releaseFrame(cue);
    this.cues.length=0;
    this.fading=undefined;
    for (const plane of this.planes.values()) {
      plane.renderedAt=plane.stillUntil=-Infinity;
      plane.image.setVisible(false);
    }
  }

  update(delta:number, hidden:boolean) {
    if (!this.cues.length && !this.pending) return;
    if (hidden) { this.clear(); return; }
    if (this.fading!==undefined) {
      const alpha = defeatReactionAlpha(this.fading+=delta);
      for (const {image} of this.planes.values()) image.setAlpha(alpha);
      if (!alpha) this.clear();
      return;
    }
    this.now += delta;
    this.syncStage();
    while (this.cues.length && this.now>=this.cues[0].end+235) this.releaseFrame(this.cues.shift()!);
    for (const [behind,plane] of this.planes) {
      // Reuse the Phaser texture itself while every visible bitmap is still.
      // New quotes, joins and position changes explicitly wake their plane.
      if (this.now<plane.stillUntil) continue;
      const {texture,image}=plane;
      const c = texture.context;
      const busy=behind && this.cues.length>=config.busyCount;
      // Bound full texture uploads during bursts, but keep the clock and
      // lifetime on the battle timeline. Never replay missed frames.
      if (busy && this.now-plane.renderedAt<1000/config.batchFps-.1 && this.cues.some(c=>c.behind)) continue;
      plane.renderedAt=this.now;
      let stillUntil=Infinity;
      let visible = false;
      for (const cue of this.cues) {
        const ms=this.now-cue.start, exit=Math.max(0,this.now-cue.end);
        if (cue.behind!==behind || exit>=cue.art.exitMs) continue;
        if (ms<cue.art.wait) {
          stillUntil=Math.min(stillUntil,cue.start+cue.art.wait);
          continue;
        }
        const p=positionAt(cue.path,this.now,config.moveMs);
        if (!p) continue;
        const g=cue.art.geometry;
        if (!g.cry && (!g.speech || g.tail || cue.aim)) {
          const speaker=cue.speaker??=speakerPlan(cue.path,cue.poses,config.moveMs,config.scale,cue.start+cue.art.wait);
          if (speaker) {
            const aim=cue.aim??speaker.aim;
            const hidden=!!aim.hidden || this.now>=speaker.hideAt;
            const firstOnly=!!cue.link && this.stage!.vertical!==aim.right && this.now<cue.joinAt+cue.art.wait;
            if (!cue.aim || hidden!==aim.hidden || firstOnly!==aim.firstOnly) {
              cue.aim={...aim,hidden,firstOnly};
              cue.art=this.paint(cue);
              if(cue.frame)cue.frame.painted=-Infinity;
            }
          }
        }
        if (!visible) c.clearRect(0,0,this.width,720);
        visible=true;
        const {frame,art}=cue;
        if (frame) {
          // A batch single only needs one rasterization. A join still grows
          // its second lobe without making the first one reappear.
          const age=this.now-cue.joinAt;
          const single=behind && !cue.link;
          const settle=settleMs(config,behind,single,g.duration);
          const interval=frameMs(config,behind,age);
          const offset=(cue.step.seed/4294967296)*interval;
          const next=(Math.floor((frame.painted+offset)/interval)+1)*interval-offset;
          if (frame.painted===-Infinity || (age>=0 && frame.painted<cue.joinAt+settle &&
              (age>=settle || this.now>=next-.1))) {
            frame.ctx.clearRect(-bounds.left,-bounds.top,bounds.width+2,bounds.height+2);
            const elapsed=behind && cue.link ? ms+batchPreroll : ms;
            art.draw(behind && age>=settle ? Math.max(elapsed,art.duration) : elapsed);
            frame.painted=this.now;
          }
          // Animate the cached bitmap, including its text, on the combat clock.
          const t=behind?Math.min(1,(ms-art.wait)/Math.min(config.batchRiseMs,cue.link?cue.joinAt-cue.start:config.batchRiseMs)):1;
          const moving=cue.path.length>1 && this.now<cue.path[cue.path.length-1].at+config.moveMs;
          stillUntil=Math.min(stillUntil,t<1 || moving || frame.painted<cue.joinAt+settle ? this.now : cue.end);
          const zoom=1-.32*(1-t)**3+.045*Math.sin(Math.PI*t);
          const [dx,dy]=cue.size.lobes[0];
          const x=Math.round((p.x+(1-zoom)*dx-zoom*scale*(g.x+bounds.left))*renderScale);
          const y=Math.round((p.y+(1-zoom)*dy-zoom*scale*(g.y+bounds.top))*renderScale);
          const canvas=frame.ctx.canvas;
          c.globalAlpha=Math.min(1,t*2.5)*(1-exit/art.exitMs);
          c.drawImage(canvas,x/renderScale,y/renderScale,zoom*canvas.width/renderScale,zoom*canvas.height/renderScale);
          c.globalAlpha=1;
        } else {
          stillUntil=this.now;
          c.save();
          c.translate(p.x,p.y);
          c.scale(scale,scale);
          c.translate(-art.geometry.x,-art.geometry.y);
          art.draw(ms,exit);
          c.restore();
        }
      }
      plane.stillUntil=stillUntil;
      if (visible) texture.refresh();
      image.setAlpha(1).setVisible(visible);
    }
  }
}
