import { HOLD_PULSE_MS, holdBend } from '../models/epHold';
import { EpHoldSign } from './epHoldSign';
import { playSe } from '../platform/soundEffects';
import Phaser from 'phaser';
import { PresentationDelay } from '../models/presentationDelay';
import type { EpResidueSnapshot } from '../models/battleSave';
import { ignorePortraitHoverOcclusion } from './portraitHover';
import { RIBBON_HUD as STYLE } from '../data/ui';
import { GAME_FONT } from './fonts';
import { paintCanvasText } from './canvasUiText';
import {
  clamp, mix, createPlayerOverflow, createSoakedRim, enemyRelease, enemyPulseTimes, ejectionBend, idleCompression, damageBend, riseBend, flashBend,
  ageResidue, stainRim, settleRim, restoreRim, type RimState, type Residue, type ResidueBand, type BaseRhythm, type Outlet,
} from './ribbonMotion';
import { ribbon, ribbonPath, reserve, reserveMarker, shield, gradient, playerDrain, enemyEjection, paintRimDrops, beadPositions, restoreBeads } from './ribbonDrawing';

interface Sources {
  hpBg: Phaser.GameObjects.Rectangle; hpFill: Phaser.GameObjects.Rectangle;
  epBg: Phaser.GameObjects.Rectangle; epFill: Phaser.GameObjects.Rectangle;
  epReserveFill: Phaser.GameObjects.Rectangle;
}
let serial=0;
interface EpFrame extends Residue {
  visible: boolean; width: number; color: number; alpha: number; floor: number;
  bend: number;
  peakProgress?: number;
  peakWait?: number;
  hold?: { amount: number; maxEp: number; armed: boolean } | { foldAt: number; onRelease?: () => void };
  releaseElapsed?: number; releaseFromMax: boolean;
  overflow?: { elapsed: number; duration: number; outlets: Outlet[] };
  rim?: RimState; rimElapsed?: number; outward?: number;
  text?: { key: string; apply: () => void };
}
/** Presentation only. Existing hidden fill rectangles remain the tween state and the
 * transparent background rectangles remain the real input targets. No game logic waits
 * for these textures; scene delta already includes Ctrl speed. */
export class RibbonHud {
  readonly hp: Phaser.GameObjects.Image;
  readonly ep: Phaser.GameObjects.Image;
  private hpTexture: Phaser.Textures.CanvasTexture;
  private epTexture: Phaser.Textures.CanvasTexture;
  private epEffectsTexture?: Phaser.Textures.CanvasTexture;
  private clock=0; private frame=0; private lastHpPaint='';
  private lastEpPaint='';
  private lastEpOutlets?: Outlet[];
  private lastEpBands?: readonly ResidueBand[];
  private lastRim?: RimState;
  private maxHp=1; private block=0; private blockTarget=0; private retained=false;
  private hpTarget=1; private trail=1; private trailElapsed=1000;
  private hpDamaged=false;
  private blockHit?: { elapsed: number; before: number; after: number; broken: boolean };
  private releaseElapsed: number | undefined;
  private releaseFromMax=false;
  private readonly releaseSounds: { at: number; sound: 'enemyRelease' | 'swallow' }[] = [];
  private soundedOutlets?: Outlet[];
  private lastDropSound?: 'overflowA' | 'overflow' | 'overflowD';
  private overflowStartPauses=0;
  private overflow?: { elapsed: number; duration: number; repeat: boolean; last:boolean; outlets: Outlet[]; floor:number };
  private rim?: RimState;
  private outward=0;
  private dead=false;
  private readonly left=36; private readonly top=16;
  private readonly width: number; private readonly height: number;
  private readonly resolution=Math.max(1,STYLE.resolution);
  private epHistory: PresentationDelay<EpFrame>;
  private epFrame?: EpFrame;
  private epText?: EpFrame['text'];
  private paintedText?: string;
  private hold?: EpFrame['hold'];
  private holdSign?: EpHoldSign;
  private holdStart = -Infinity;
  private rise=0;
  private peakProgress?: number;
  private peakWait?: number;
  private pulses:0|1|2=1;
  private idleBeat=-1;
  private idleScale=1;
  private turn=0;
  private wet=0;
  private bands:ResidueBand[]=[];
  private fadeStart=-Infinity;
  private resetStart=-Infinity;

  constructor(private scene: Phaser.Scene,private sources: Sources,private player=false,private overflowBlocked=()=>false,private epDelay=0,
    private baseRhythm?:()=>BaseRhythm|undefined,
    private bindHoldSign?: (image: Phaser.GameObjects.Image) => void) {
    this.epHistory=new PresentationDelay(epDelay);
    this.width=sources.hpBg.width;this.height=sources.hpBg.height;
    const id=++serial;
    this.hpTexture=scene.textures.createCanvas(`ribbon-hp-${id}`,(this.width+76)*this.resolution,(this.height+40)*this.resolution)!;
    this.epTexture=scene.textures.createCanvas(`ribbon-ep-${id}`,(this.width+56)*this.resolution,(this.height+40)*this.resolution)!;
    this.hp=scene.add.image(sources.hpBg.x-this.left,sources.hpBg.y-this.height/2-this.top,this.hpTexture).setOrigin(0).setScale(1/this.resolution).setDepth(2);
    this.ep=scene.add.image(sources.epBg.x-this.left,sources.epBg.y-this.height/2-this.top,this.epTexture).setOrigin(0).setScale(1/this.resolution).setDepth(2);
    // Below the gauge the canvas is reserved for falling droplets; it can overlap the portrait's hair.
    ignorePortraitHoverOcclusion(this.ep, (_x, y) => y > sources.epBg.y + this.height / 2 + 2);
    scene.events.on('update',this.update,this);
    scene.events.once('shutdown',this.destroy,this);
    sources.hpBg.once('destroy',this.destroy,this);
    this.update(0,0);
  }

  setEpText(key: string,apply: () => void): void {
    if(this.epText?.key!==key)this.epText={key,apply};
    if(this.paintedText===undefined||this.epDelay<=0){apply();this.paintedText=key;}
  }
  get epEntryX(): number {return this.sources.epBg.x+(this.epFrame?.floor??clamp(this.sources.epReserveFill.scaleX))*this.width;}
  seedFullResidue():void {
    this.wet=1;
    this.rim=createSoakedRim(this.width);
    // Replace the initial delayed frame before the first paint.
    this.epFrame=this.epHistory.sample(this.clock,this.sampleEp());
  }
  snapshotResidue():EpResidueSnapshot {
    // The last overflow can outlive the action. Save its resting result without
    // advancing the live animation or relying on the delayed frame on screen.
    const run=this.overflow;
    let rim=this.rim;
    if(run)rim=stainRim(rim,run.outlets,this.width,run.floor,this.clock,run.last);
    if(rim?.release)rim=settleRim(rim,this.width);
    return {
      wet:Math.max(this.wet,clamp(this.sources.epFill.displayWidth/this.width)),
      bands:this.bands.map(b=>({...b})),fade:this.residueFade,
      beads:beadPositions(this.epTexture.context),
      marks:rim?.marks.map(({x,radius})=>({x:x/this.width,radius})),
      drops:rim?.drops.map(({x,radius,height,drift})=>({x:x/this.width,radius,height,drift})),
    };
  }
  restoreResidue(saved:EpResidueSnapshot,turn:number):void {
    this.turn=turn;
    this.wet=saved.wet;
    this.bands=saved.bands.map(b=>({...b}));
    this.fadeStart=saved.fade>=1?-Infinity:this.clock-saved.fade*STYLE.epResidue.fadeMs;
    this.rim=restoreRim(saved,this.width);
    if(saved.beads)restoreBeads(this.epTexture.context,this.width,this.height,clamp(this.sources.epFill.displayWidth/this.width),saved.beads);
    this.epFrame=this.epHistory.sample(this.clock,this.sampleEp());
  }
  damageRise(progress:number,damage:number):void {
    this.rise=damageBend(progress,damage);
  }
  /** Drop queued visual frames on a skip. The next update samples the settled
   * state, then subsequent hits follow the usual heart-flight delay again. */
  skipEpHistory(): void {
    this.epHistory = new PresentationDelay(this.epDelay);
  }
  /** Read the same delayed frame as the bar, including resistance and extra flashes. */
  get presentedPeak(): number | 'flash' | undefined {
    return this.epFrame?.color===0xffd1ea ? 'flash' : this.epFrame?.peakProgress;
  }
  get presentedPeakWait(): number { return this.epFrame?.peakWait ?? 0; }
  peakRise(progress:number,phase?:'head'|Parameters<typeof riseBend>[1]):void {
    const tail=phase==='head'?undefined:phase;
    this.peakProgress=phase==='head'?progress/2:tail?(1+progress)/2:progress||undefined;
    this.peakWait=tail?.extra;
    this.rise=riseBend(progress,tail);
    if(this.rise<0)this.outward=-this.rise;
  }
  beginFlash(mode:'normal'|'single'|'continuous'):void {
    if(mode==='continuous')this.pulses=Math.random()<.5?0:1;
    else this.pulses=mode==='normal'&&Math.random()<.5?2:1;
  }
  setHold(amount: number, maxEp: number, armed: boolean): void {
    if (this.hold && 'amount' in this.hold && this.hold.amount === amount
      && this.hold.maxEp === maxEp && this.hold.armed === armed) return;
    this.hold = { amount, maxEp, armed };
  }
  shakeHold(offset: number): void { this.holdSign?.shake(offset); }
  pulseHold(): void { this.holdStart = this.clock; }
  clearHold(onRelease?: () => void): void {
    this.hold = onRelease ? { foldAt: this.clock, onRelease } : undefined;
  }
  private paintHold(frame: EpFrame): void {
    const state = frame.hold;
    if (state && 'amount' in state) {
      const bg = this.sources.epBg;
      if (!this.holdSign) {
        this.holdSign = new EpHoldSign(this.scene, this.epTexture.key + '-hold', bg.x + this.width, bg.y);
        this.bindHoldSign?.(this.holdSign.image);
      }
      this.holdSign.show(state.amount, state.maxEp, state.armed);
    } else if (state) {
      state.onRelease?.();
      state.onRelease = undefined;
      const progress = clamp((this.clock - this.epDelay - state.foldAt) / 230);
      if (progress >= 1) {
        if (this.hold === state) this.hold = undefined;
        this.removeHoldSign();
      } else this.holdSign?.fold(progress);
    } else this.removeHoldSign();
    this.holdSign?.setVisible(frame.visible);
  }
  private removeHoldSign(): void {
    this.holdSign?.destroy();
    this.holdSign = undefined;
  }
  private playerBend():number {
    const elapsed = this.clock - this.holdStart;
    if (elapsed < HOLD_PULSE_MS) return holdBend(elapsed / HOLD_PULSE_MS);
    const fill=this.sources.epFill;
    if(fill.fillColor===0xffd1ea){
      this.resetStart=Infinity;
      return flashBend(fill.alpha,this.pulses);
    }
    // Effects can hold MAX after the last flash. Recoil with the actual reset.
    if(this.resetStart===Infinity){
      if(fill.displayWidth>=this.width-.01&&!this.rise)return 1;
      this.resetStart=this.clock;
    }
    const reset=clamp((this.clock-this.resetStart)/STYLE.epFlex.resetDuration);
    return mix(this.rise,1,(1-reset)**2);
  }
  private get residueFade():number {
    return clamp((this.clock-this.fadeStart)/Math.max(1,STYLE.epResidue.fadeMs));
  }
  private sampleEp(): EpFrame {
    const s=this.sources;
    // Track the actual fill before idle stretching. Carry the wet areas through
    // the same presentation delay as the liquid that uncovers them.
    this.wet=Math.max(this.wet,clamp(s.epFill.displayWidth/this.width));
    const rim=this.rim;
    const rimElapsed=rim?Math.min(this.clock-rim.start,rim.release?rim.release.duration+STYLE.epRim.fallMs:STYLE.epRim.appearMs):undefined;
    return {visible:s.epBg.visible,width:s.epFill.displayWidth,color:s.epFill.fillColor,alpha:s.epFill.alpha,
      rim,rimElapsed,outward:rim&&!rim.release?this.outward:0,
      wet:this.wet,bands:this.bands,fade:this.residueFade,
      bend:this.player?this.playerBend():this.rise,peakProgress:this.peakProgress,peakWait:this.peakWait,hold:this.hold,
      floor:clamp(s.epReserveFill.scaleX),releaseElapsed:this.releaseElapsed,releaseFromMax:this.releaseFromMax,
      overflow:this.overflow?{...this.overflow}:undefined,text:this.epText};
  }

  setVitals(hp: number,maxHp: number,block: number,retained: boolean,animate: boolean,turn=this.turn): void {
    if(turn!==this.turn){
      this.bands=turn>this.turn?ageResidue({wet:this.wet,bands:this.bands,fade:this.residueFade},turn-this.turn):[];
      this.fadeStart=this.bands.some(band=>band.from!==band.to)?this.clock:-Infinity;
      // Capture the level before turn-start recovery lowers it.
      this.wet=clamp(this.sources.epFill.displayWidth/this.width);
      this.turn=turn;
    }
    const target=clamp(hp/Math.max(1,maxHp));
    if(target!==this.hpTarget){
      this.hpDamaged=animate&&target<this.hpTarget;
      this.trail=animate?Math.max(target,this.sources.hpFill.displayWidth/this.width):target;
      this.trailElapsed=animate?0:1000;this.hpTarget=target;
    }
    this.maxHp=Math.max(1,maxHp);this.retained=retained;
    if(block!==this.blockTarget){
      this.blockHit=undefined;
      this.scene.tweens.killTweensOf(this);
      this.blockTarget=Math.max(0,block);
      if(animate)this.scene.tweens.add({targets:this,block:this.blockTarget,duration:STYLE.blockDuration,ease:'Sine.easeOut'});
      else this.block=this.blockTarget;
    }
    this.paint();
  }
  impactBlock(before: number,after: number,broken: boolean): void {
    this.scene.tweens.killTweensOf(this);
    this.blockTarget=Math.max(0,after);this.block=before;
    this.blockHit={elapsed:0,before,after:this.blockTarget,broken};
  }
  startEnemyRelease(oral=false): void {
    this.releaseElapsed=0;this.releaseFromMax=true;this.wet=1;
    // The next hit may take over the gauge before the previous spray finishes.
    const start = this.clock + this.epDelay;
    for (const pulse of enemyPulseTimes) {
      this.releaseSounds.push({ at: start + pulse.startMs, sound: 'enemyRelease' });
      if (oral) this.releaseSounds.push({ at: start + pulse.endMs, sound: 'swallow' });
    }
    this.releaseSounds.sort((a,b)=>a.at-b.at);
  }
  // A new EP hit takes over the gauge immediately, but already-emitted liquid finishes.
  cancelEnemyRelease(): void {this.releaseFromMax=false;}
  private recordOverflowCycle(leaveDrops:boolean):void {
    const run=this.overflow;
    if(!run)return;
    const outlets=run.outlets.filter(o=>o.delay<run.elapsed/run.duration);
    if(outlets.length)this.rim=stainRim(this.rim,outlets,this.width,run.floor,this.clock,leaveDrops);
  }
  startOverflow(duration: number,mode:'once'|'continuous'|'last'='once'): () => void {
    // A short flash can be replaced before its overflow completes.
    if(this.overflow)this.recordOverflowCycle(this.overflow.last);
    const runDuration=Math.max(1,duration,STYLE.playerDrain.minDuration);
    // Keep snapshots immutable: the visible ribbon can still be showing the previous hit.
    if(this.rim?.drops.length&&!this.rim.release){
      const pan=clamp((this.clock-this.rim.start)/STYLE.epRim.appearMs);
      const moveMs=Math.max(1,Math.min(duration,runDuration-STYLE.epRim.fallMs));
      this.rim={...this.rim,start:this.clock,release:{duration:moveMs,outward:this.outward,pan}};
    }
    this.outward=0;
    const run={elapsed:0,duration:runDuration,repeat:mode!=='once',
      last:mode==='last',outlets:createPlayerOverflow(),floor:clamp(this.sources.epReserveFill.scaleX)};
    this.overflow=run;
    // Ending the flash stops repetition, not the in-flight overflow. A newer
    // climax replaces this run; an older stop callback must not affect it.
    return ()=>{if(this.overflow===run)run.repeat=false;};
  }
  pauseOverflowStarts(): () => void {
    this.overflowStartPauses++;
    let released=false;
    return ()=>{if(!released){released=true;this.overflowStartPauses--;}};
  }
  private update(_time: number,delta: number): void {
    if(this.dead)return;
    this.clock+=delta;this.frame+=delta;this.trailElapsed+=delta;
    if(this.releaseElapsed!==undefined){
      this.releaseElapsed+=delta;
      // Hooks or a tutorial may keep the model at MAX for longer. Keep the emptied
      // visual until the model resets; never flash back to full between the two.
      if(enemyRelease(this.releaseElapsed).complete&&(!this.releaseFromMax||this.sources.epFill.displayWidth<.1))this.releaseElapsed=undefined;
    }
    const run=this.overflow;
    if(run){
      const advancing=run.elapsed<run.duration;
      if(advancing)run.floor=clamp(this.sources.epReserveFill.scaleX);
      run.elapsed=Math.min(run.elapsed+delta,run.duration);
      if(run.elapsed>=run.duration){
        // Stamp each set of mouths once, even if the next cycle is paused.
        const leaveDrops=run.last&&!run.repeat;
        if(advancing||leaveDrops)this.recordOverflowCycle(leaveDrops);
        if(!run.repeat)this.overflow=undefined;
        else if(!this.overflowStartPauses&&!this.overflowBlocked()){
          run.elapsed=0;run.outlets=createPlayerOverflow();
        }
      }
    }
    if(this.rim?.release&&this.clock-this.rim.start>=this.rim.release.duration+STYLE.epRim.fallMs){
      this.rim=settleRim(this.rim,this.width);
    }
    if(this.blockHit){
      const hit=this.blockHit;hit.elapsed+=delta;
      const t=clamp(hit.elapsed/Math.max(1,STYLE.blockDuration));this.block=mix(hit.before,hit.after,Math.sin(t*Math.PI/2));
      if(hit.elapsed>=STYLE.blockDuration+STYLE.blockBreakDuration)this.blockHit=undefined;
    }
    this.hp.setVisible(this.sources.hpBg.visible);
    this.epFrame=this.epHistory.sample(this.clock,this.sampleEp());
    const frame=this.epFrame;
    if (frame.hold || this.holdSign) this.paintHold(frame);
    if(frame.text&&frame.text.key!==this.paintedText){frame.text.apply();this.paintedText=frame.text.key;}
    this.ep.setVisible(frame.visible||this.hasReleaseParticles(frame));
    if(this.frame<1000/Math.max(1,STYLE.fps))return;this.frame=0;this.paint();
  }
  private prepare(texture: Phaser.Textures.CanvasTexture): CanvasRenderingContext2D {
    const ctx=texture.context;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,texture.width,texture.height);
    ctx.setTransform(this.resolution,0,0,this.resolution,this.left*this.resolution,this.top*this.resolution);return ctx;
  }
  private hasReleaseParticles(frame: EpFrame): boolean {
    return frame.releaseElapsed!==undefined&&!enemyRelease(frame.releaseElapsed).complete;
  }
  // Upload only the narrow strip during ordinary liquid motion. Falling drops
  // and enemy ejections need the original overscan, including their delayed tails.
  private epSurface(extended: boolean): Phaser.Textures.CanvasTexture {
    if (!extended) return this.epTexture;
    return this.epEffectsTexture ??= this.scene.textures.createCanvas(
      this.epTexture.key+'-effects', (this.width+120)*this.resolution, (this.height+110)*this.resolution,
    )!;
  }
  private paint(): void {
    if(this.dead)return;
    const s=this.sources,w=this.width,h=this.height;
    const hp=clamp(s.hpFill.displayWidth/w),trail=mix(this.trail,this.hpTarget,clamp((this.trailElapsed-120)/500));
    const signature=JSON.stringify([hp,trail,this.hpDamaged,this.block,this.blockTarget,this.retained,this.blockHit?.elapsed]);
    if(signature!==this.lastHpPaint){
      this.lastHpPaint=signature;const ctx=this.prepare(this.hpTexture);
      ribbon(ctx,w,h,hp,this.hpTarget<1/3?STYLE.lowHpColors:STYLE.hpColors,this.clock/1000);
      if(this.hpDamaged&&trail>hp){ctx.save();ribbonPath(ctx,0,0,w,h);ctx.clip();ctx.fillStyle='#e4bd7a';ctx.fillRect(w*hp,0,w*(trail-hp),h);ctx.restore();}
      if(this.hpDamaged&&this.trail>this.hpTarget&&this.trailElapsed<250){ctx.save();ribbonPath(ctx,0,0,w,h);ctx.clip();ctx.globalAlpha=Math.sin(Math.PI*this.trailElapsed/250)*.4;ctx.fillStyle='#ff656e';ctx.fillRect(0,0,w,h);ctx.restore();}
      this.paintBlock(ctx);
      if(this.player&&this.block<=0&&this.blockTarget<=0&&!this.blockHit)this.paintLabel(ctx,'HP','#9eeac7');
      this.hpTexture.refresh();
    }
    const frame=this.epDelay>0&&this.epFrame?this.epFrame:this.sampleEp();
    while (this.releaseSounds.length && this.clock >= this.releaseSounds[0].at) {
      playSe(this.releaseSounds.shift()!.sound);
    }
    if(!frame.visible&&!this.hasReleaseParticles(frame))return;
    const release=frame.releaseElapsed===undefined?undefined:enemyRelease(frame.releaseElapsed);
    const ep=frame.releaseFromMax&&release?release.value:clamp(frame.width/w);
    const bright=frame.color===0xffd1ea;
    const floor=frame.floor;
    // Peak and release motion travels with the delayed fill. Breathing follows live audio.
    const beat=this.player&&!frame.bend?this.baseRhythm?.():undefined;
    const beatIndex=beat?Math.floor(beat.elapsed*beat.bpm/60000):-1;
    if(beatIndex!==this.idleBeat){
      this.idleBeat=beatIndex;
      if(beat)this.idleScale=1-Math.random()*STYLE.epFlex.idleVariation;
    }
    const idle=idleCompression(beat);
    const expansion = STYLE.epFlex.idleMax > 0 ? STYLE.epFlex.idleSpread * clamp(idle / STYLE.epFlex.idleMax) : 0;
    if (frame.hold && 'amount' in frame.hold && frame.hold.amount > 0) {
      // MAX leaves no room to stretch the bar. The sign still follows the same beat.
      this.holdSign?.surface(this.clock / 1000, expansion * this.idleScale);
    }
    const bend=frame.releaseElapsed!==undefined?ejectionBend(frame.releaseElapsed):frame.bend-idle*this.idleScale;
    // Scale after capping the width so even near MAX both movements vary together.
    const spread=idle&&ep>floor?Math.min((1-ep)*.5,expansion/w)*this.idleScale:0;
    // Empty, unchanged bars have no liquid motion. Repeated HUD updates within
    // the same liquid-animation frame also reuse the uploaded texture.
    const animated=frame.visible&&ep>0;
    const epSignature=JSON.stringify([frame.visible,ep,bright,floor,frame.alpha,bend,spread,frame.releaseFromMax,frame.wet,frame.fade,
      release?.complete?undefined:frame.releaseElapsed,frame.overflow?.elapsed,frame.overflow?.duration,frame.rimElapsed,frame.outward,
      animated?Math.floor(this.clock*Math.max(1,STYLE.fps)/1000):0]);
    if(epSignature===this.lastEpPaint&&this.lastEpOutlets===frame.overflow?.outlets&&this.lastEpBands===frame.bands&&this.lastRim===frame.rim)return;
    this.lastRim=frame.rim;
    this.lastEpBands=frame.bands;
    this.lastEpPaint=epSignature;this.lastEpOutlets=frame.overflow?.outlets;
    const texture=this.epSurface(!!frame.overflow || !!frame.rim?.release || !!release && !release.complete);
    if(this.ep.texture!==texture)this.ep.setTexture(texture.key);
    const ctx=this.prepare(texture);
    if(frame.visible){
      if(frame.rim?.drops.length)paintRimDrops(ctx,w,h,bend,frame.rim,frame.rimElapsed!,frame.outward!);
      ribbon(ctx,w,h,ep+spread,bright?['#ffc0e0','#ffd1ea','#fff1f9']:STYLE.epColors,this.clock/1000,true,Boolean(release)&&frame.releaseFromMax,frame.alpha,bend,frame,this.epTexture.context);
      reserve(ctx,w,h,floor,bend);
      if(this.player)this.paintLabel(ctx,'EP','#ffc9eb');
      if(frame.overflow){
        const {elapsed,duration,outlets}=frame.overflow;
        const progress=elapsed/duration;
        // The presented EP frame trails the battle clock. Sound the first visible outlet only.
        if(this.soundedOutlets!==outlets && floor<1 && progress>0 && progress<1 && outlets.some(outlet=>progress>=outlet.delay)){
          this.soundedOutlets=outlets;
          const choices=(['overflowA','overflow','overflowD'] as const).filter(id=>id!==this.lastDropSound);
          this.lastDropSound=choices[Math.floor(Math.random()*choices.length)];
          playSe(this.lastDropSound);
        }
        playerDrain(ctx,0,0,w,h,progress,floor,true,outlets,bend);
      }
    }
    if(release)enemyEjection(ctx,0,0,w,h,release.pulses,true);
    // Keep the boundary above droplets. No floor caption or extra vertical lane.
    if(frame.visible&&this.player)reserveMarker(ctx,w,h,floor,bend);
    texture.refresh();
  }
  private paintLabel(ctx: CanvasRenderingContext2D,text: string,color: string): void {
    ctx.save();ctx.font=`500 10px ${GAME_FONT}`;ctx.textAlign='right';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='rgba(16,14,25,.8)';ctx.fillStyle=color;
    paintCanvasText(ctx,text,-12,this.height/2,10,false,this.resolution,true);ctx.restore();
  }
  private paintBlock(ctx: CanvasRenderingContext2D): void {
    const hit=this.blockHit,breaking=Boolean(hit?.broken),fracture=breaking?clamp((hit!.elapsed-STYLE.blockDuration)/Math.max(1,STYLE.blockBreakDuration)):0;
    if(this.block<=0&&(!breaking||fracture>=1))return;
    const colors=this.retained?STYLE.retainedBlockColors:STYLE.blockColors;
    const rows=Math.ceil(this.block/this.maxHp),h=STYLE.blockRowHeight;
    // Very large debug values show two full layers plus their exact total, never spill below HP.
    for(let i=0;i<Math.min(rows,2);i++){
      const width=this.width*clamp((this.block-i*this.maxHp)/this.maxHp),y=STYLE.blockTopOffset+i*(h+STYLE.blockRowGap);
      ctx.beginPath();ctx.moveTo(0,y+1);ctx.lineTo(width,y);ctx.lineTo(Math.max(0,width-2),y+h);ctx.lineTo(Math.min(2,width),y+h-1);ctx.closePath();
      ctx.fillStyle=gradient(ctx,0,y,width,h,colors);ctx.fill();ctx.strokeStyle=colors[0];ctx.lineWidth=.8;ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,y+h*.6);ctx.quadraticCurveTo(width*.5,y+h*.2,width,y+h*.7);ctx.strokeStyle=colors[0]+'99';ctx.stroke();
    }
    if(hit&&hit.elapsed<STYLE.blockDuration){ctx.save();ctx.globalAlpha=Math.sin(Math.PI*hit.elapsed/STYLE.blockDuration)*.8;ctx.fillStyle=colors[0];ctx.fillRect(0,STYLE.blockTopOffset,this.width*clamp(this.block/this.maxHp),h);ctx.restore();}
    const sx=STYLE.shieldOffsetX,sy=this.height/2;
    if(breaking&&hit!.elapsed>=STYLE.blockDuration){
      for(const side of [-1,1]){
        ctx.save();ctx.globalAlpha=1-fracture;ctx.translate(sx+side*fracture*10,sy+fracture*5);ctx.rotate(side*fracture*.3);
        ctx.beginPath();ctx.rect(side<0?-20:0,-20,20,40);ctx.clip();shield(ctx,0,0,colors);ctx.restore();
      }
    }else shield(ctx,sx,sy,colors);
    ctx.save();ctx.globalAlpha=1-fracture;ctx.font=`bold 12px ${GAME_FONT}, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.strokeStyle='#eef8ff';ctx.fillStyle=this.retained?STYLE.retainedBlockTextColor:STYLE.blockTextColor;ctx.lineWidth=2.5;ctx.lineJoin='round';
    const text=String(Math.round(this.block));paintCanvasText(ctx,text,sx,sy,12,true,this.resolution,true);ctx.restore();
  }
  destroy(): void {
    if(this.dead)return;this.dead=true;
    this.scene.events.off('update',this.update,this);this.scene.events.off('shutdown',this.destroy,this);
    this.sources.hpBg.off('destroy',this.destroy,this);this.scene.tweens.killTweensOf(this);
    this.removeHoldSign();
    this.hp.destroy();this.ep.destroy();
    if(this.epEffectsTexture)this.scene.textures.remove(this.epEffectsTexture.key);
    this.scene.textures.remove(this.hpTexture.key);this.scene.textures.remove(this.epTexture.key);
    for(const state of [this.sources.hpFill,this.sources.epFill,this.sources.epReserveFill]){this.scene.tweens.killTweensOf(state);state.destroy();}
  }
}
