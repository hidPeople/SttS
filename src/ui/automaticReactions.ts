import type Phaser from 'phaser';
import settings from '../data/reactionPlacement.json';
import { REACTION_SHAPES, REACTION_UI as ui } from '../data/reactions';
import { handMasks, portraitBox } from '../models/reactionGuards';
import { defeatReactionAlpha, type Reaction } from '../models/reactionLayout';
import { measure, pick, positionAt, rect, speakerPlan, writingPlacement,
  type Box, type Guard, type Path, type Placement, type Point, type Size } from '../models/reactionPlacement.mjs';
import type { ReactionAim } from '../models/reactionShape';
import type { CharacterPortraitDefinition } from '../models/types';
import { renderScale } from '../models/renderResolution';
import { reactionLayers, reactionPainter } from './reactionArt';
import { ignorePortraitHoverOcclusion } from './portraitHover';

declare const __PORTRAIT_RATIOS__:Record<string,number>;
const ratios = typeof __PORTRAIT_RATIOS__ === 'undefined' ? {} : __PORTRAIT_RATIOS__;
const config = settings.placement;
const lead = 35;
let serial = 0;
type Step = { line:Reaction; seed:number; f:{flash:number|null} };
type Cue = {
  step:Step; link?:Step; behind:boolean; start:number; end:number; joinAt:number;
  layer:ReturnType<typeof reactionLayers>; art:ReturnType<typeof reactionPainter>;
  size:Size; path:Path; aim?:ReactionAim; poses:{at:number;guard:Guard}[];
};
type Plane = { texture:Phaser.Textures.CanvasTexture; image:Phaser.GameObjects.Image };
type Stage = { portrait?:string; vertical:boolean; hand:number; log:Box };

// The study knows the entire timeline. Battle learns about each quote only
// when combat resolves it, so keep the paths and append only new decisions.
export class AutomaticReactions {
  private readonly planes = new Map<boolean,Plane>();
  private readonly guards = new Map<string,Guard>();
  private readonly paper:CanvasImageSource[];
  private readonly cues:Cue[] = [];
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
      for (const plane of this.planes.values()) scene.textures.remove(plane.texture.key);
      this.planes.clear();
    });
  }

  private peakStarted = false;
  get hideHover() { return config.hoverPolicy === 'hide' && this.peakStarted; }
  beginPeak() { this.peakStarted = true; }
  endHit() { this.peakStarted = false; }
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
      plane = { texture, image:ignorePortraitHoverOcclusion(image) };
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
        old.hand === stage.hand && old.log.top === stage.log.top && old.log.bottom === stage.log.bottom) return;
    this.stage = stage;
    this.options = writingPlacement({...config,logBox:stage.log},stage.vertical);
    this.masks = handMasks(stage.hand,this.cardWidth,this.cardHeight);
    this.current = this.guard(stage.portrait);
    if (!this.current) return;
    for (const cue of this.cues) {
      if (cue.end-this.now < config.stillMs) continue;
      const prior = cue.path[cue.path.length-1]?.point;
      const next = this.place(cue,[],prior);
      if (next === prior) continue;
      cue.path.push({at:this.now,point:next});
      cue.poses.push({at:this.now,guard:this.current});
    }
  }

  private paint(cue:Pick<Cue,'step'|'link'|'start'|'joinAt'|'behind'|'layer'|'aim'>) {
    const { bubble,speech,text,cry } = cue.step.line;
    const shape = REACTION_SHAPES[bubble][cry ? 'cry' : speech ? 'speech' : 'thought'];
    const context = this.plane(cue.behind).texture.context;
    const art = reactionPainter(context,this.paper,bubble,speech,text,
      ui.fontSize,lead,317,cue.layer,{...shape,transparency:config.transparent,textTransparency:0},
      undefined,ui,cue.step.seed,{vertical:this.stage!.vertical,cry,link:cue.link?.line.text,
        joinDelay:cue.joinAt-cue.start,aim:cue.aim},context);
    art.geometry.bodyAlpha = 1-config.transparent/100;
    return art;
  }

  private place(cue:Cue, forecast:Guard[], prior:Point|null) {
    const boxes:Box[] = [];
    if (cue.behind || !config.ignorePrevious) for (const other of this.cues) {
      if (other.step === cue.step || other.behind !== cue.behind || other.end+180 <= this.now) continue;
      const p = other.path[other.path.length-1]?.point;
      if (p) boxes.push(rect(p,other.size.w,other.size.h));
    }
    const find = (guards:Guard[]) => pick(cue,cue.size,guards,this.options,boxes,prior,null,this.masks);
    if (forecast.length) {
      const point = find([this.current!,...forecast]);
      if (point) return point;
    }
    return find([this.current!]);
  }

  show(line:Reaction, flash:number|null, forecastIds:string[]) {
    if (this.fading !== undefined) return;
    this.syncStage();
    if (!this.current) return;
    const forecast = [...new Set(forecastIds.map(id=>this.guard(id)))]
      .filter((g):g is Guard=>!!g && g!==this.current);
    const start = this.now + (flash===null ? 0 : config.delay);
    const end = config.life === 'seconds' ? start+config.hold : Infinity;
    const behind = config.behind && flash===0;
    // Separate from the combat PRNG. Rebuilding the art never rerolls its details.
    const step = {line,seed:Math.imul(++this.serial,0x9e3779b1)>>>0,f:{flash}};
    const last = this.cues[this.cues.length-1];
    const join = config.join && last && !last.link && last.end>start &&
      last.behind===behind && last.step.line.bubble===line.bubble;
    const build = (prev?:Cue) => {
      const init = {step:prev?.step??step,link:prev?step:undefined,start:prev?.start??start,
        joinAt:start,end,behind,layer:prev?.layer??reactionLayers(),aim:prev?.aim};
      const art = this.paint(init);
      const cue:Cue = {...init,art,size:measure(art.geometry,this.options),path:[],poses:[]};
      const origin = prev && positionAt(prev.path,this.now,config.moveMs);
      // Preserve the first lobe's current centre when growing a pair.
      const [dx,dy] = cue.size.lobes[0];
      const prior = origin ? {x:origin.x-dx,y:origin.y-dy} : null;
      const point = this.place(cue,forecast,prior);
      if (!point) return;
      cue.poses.push({at:cue.start,guard:this.current!});
      cue.path.push({at:cue.start,point:prior??point});
      if (prior && point!==prior) cue.path.push({at:start,point});
      return cue;
    };
    const pair = join && build(last);
    if (pair) { this.cues[this.cues.length-1] = pair; return; }
    const cue = build();
    if (!cue) return;
    if (config.life==='count' && this.cues.length>=config.keep)
      this.cues[this.cues.length-config.keep].end=start;
    this.cues.push(cue);
  }

  fade() {
    if (this.cues.length) this.fading ??= 0;
  }
  clear() {
    this.cues.length=0;
    this.fading=undefined;
    for (const {image} of this.planes.values()) image.setVisible(false);
  }

  update(delta:number, hidden:boolean) {
    if (!this.cues.length) return;
    if (hidden) { this.clear(); return; }
    if (this.fading!==undefined) {
      const alpha = defeatReactionAlpha(this.fading+=delta);
      for (const {image} of this.planes.values()) image.setAlpha(alpha);
      if (!alpha) this.clear();
      return;
    }
    this.now += delta;
    this.syncStage();
    while (this.cues.length && this.now>=this.cues[0].end+235) this.cues.shift();
    for (const [behind,{texture,image}] of this.planes) {
      const c = texture.context;
      let visible = false;
      for (const cue of this.cues) {
        const ms=this.now-cue.start, exit=Math.max(0,this.now-cue.end);
        if (cue.behind!==behind || ms<cue.art.wait || exit>=cue.art.exitMs) continue;
        const p=positionAt(cue.path,this.now,config.moveMs);
        if (!p) continue;
        const g=cue.art.geometry;
        if (!g.cry && (!g.speech || g.tail || cue.aim)) {
          const speaker=speakerPlan(cue.path,cue.poses,config.moveMs,config.scale,cue.start+cue.art.wait);
          if (speaker) {
            const aim=cue.aim??speaker.aim;
            const hidden=!!aim.hidden || this.now>=speaker.hideAt;
            const firstOnly=!!cue.link && this.stage!.vertical!==aim.right && this.now<cue.joinAt+cue.art.wait;
            if (!cue.aim || hidden!==aim.hidden || firstOnly!==aim.firstOnly) {
              cue.aim={...aim,hidden,firstOnly};
              cue.art=this.paint(cue);
            }
          }
        }
        if (!visible) c.clearRect(0,0,this.width,720);
        visible=true;
        c.save();
        c.translate(p.x,p.y);
        c.scale(config.scale/100,config.scale/100);
        c.translate(-cue.art.geometry.x,-cue.art.geometry.y);
        cue.art.draw(ms,exit);
        c.restore();
      }
      if (visible) texture.refresh();
      image.setAlpha(1).setVisible(visible);
    }
  }
}
