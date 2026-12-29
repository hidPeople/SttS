import { RIBBON_HUD } from '../data/ui';
import { liquidWave, clamp, mix, outletMouth, residueAlpha, rimDropPose, type RimState, type Residue, type Outlet } from './ribbonMotion';

export function gradient(ctx: CanvasRenderingContext2D,x: number,y: number,w: number,h: number,colors: string[],vertical=true): CanvasGradient {
  const g=ctx.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
export function ribbonPath(ctx: CanvasRenderingContext2D,x: number,y: number,w: number,h: number,bend=0): void {
  // Equal displacements of the two cubic controls give 4t(1-t) at the edge.
  const dy=bend*4/3;
  ctx.beginPath();ctx.moveTo(x,y+2);ctx.bezierCurveTo(x+w*.35,y-2-dy,x+w*.7,y+3-dy,x+w,y);
  ctx.lineTo(x+w-3,y+h);ctx.bezierCurveTo(x+w*.7,y+h-1+dy,x+w*.35,y+h+3+dy,x+2,y+h);ctx.closePath();
}
export function frameBend(bend:number):number {
  const {frame,frameContraction}=RIBBON_HUD.epFlex;
  return bend*(bend<0?frameContraction:frame);
}
// Separate translucent passes let overlapping streaks darken each other.
// Both paths stay fixed to the glass, even as the rim bends.
function residueStreaks(w:number,h:number,widthRange:number,gapRange:number) {
  const path=new Path2D();
  const top=-RIBBON_HUD.epFlex.liquid-2;
  for(let x=-Math.random()*widthRange;x<w;){
    const width=2+Math.random()**1.5*widthRange;
    const center=x+width*(.35+Math.random()*.3);
    path.moveTo(x,top);
    if(Math.random()<RIBBON_HUD.epResidue.flareChance){
      // Both sides narrow to a vertical tangent, then fan out beyond the
      // most expanded rim so the bottom of the path always stays clipped.
      const neck=h*(.2+Math.random()*.48),bottom=h-top;
      const half=width*(.14+Math.random()*.14);
      const left=center-half,right=center+half;
      const upper=(top+neck)/2,lower=neck+(h-neck)*.55;
      const spread=()=>2+Math.random()*(width*.6+3);
      path.quadraticCurveTo(left,upper,left,neck);
      path.quadraticCurveTo(left,lower,left-spread(),bottom);
      path.lineTo(right+spread(),bottom);
      path.quadraticCurveTo(right,lower,right,neck);
      path.quadraticCurveTo(right,upper,x+width,top);
    }else{
      const tip=h*(.12+Math.random()*1.8);
      path.quadraticCurveTo(center,2*tip-top,x+width,top);
    }
    path.closePath();
    x+=width+Math.random()**2*gapRange;
  }
  return path;
}
function innerBead(i:number,count:number,limit=1) {
  const left=(i+.2)/count,right=Math.min((i+.8)/count,limit);
  return {t:mix(left,right,Math.random()),radius:2.6+Math.random()*4.9,height:1.1+Math.random()**2*2.2};
}
function residuePattern(w:number,h:number) {
  const streaks=residueStreaks(w,h,14,6);
  const wisps=residueStreaks(w,h,8,17);
  const count=Math.ceil(w/RIBBON_HUD.epResidue.dropSpacing);
  const beads=Array.from({length:count},(_,i)=>innerBead(i,count));
  return {streaks,wisps,beads,level:0,low:0,ejecting:false};
}
const residuePatterns=new WeakMap<CanvasRenderingContext2D,ReturnType<typeof residuePattern>>();
export function beadPositions(ctx:CanvasRenderingContext2D):number[]|undefined {
  return residuePatterns.get(ctx)?.beads.map(bead=>bead.t);
}
export function restoreBeads(ctx:CanvasRenderingContext2D,w:number,h:number,level:number,positions:readonly number[]):void {
  const pattern=residuePattern(w,h);
  const count=pattern.beads.length;
  if(positions.length===count){
    pattern.beads.forEach((bead,i)=>{
      const t=positions[i];
      if(t>=(i+.2)/count&&t<=(i+.8)/count)bead.t=t;
    });
  }
  pattern.low=pattern.level=level;
  residuePatterns.set(ctx,pattern);
}
function trackBeads(pattern:ReturnType<typeof residuePattern>,level:number,fromRight:boolean) {
  // Re-seed only the portion submerged on this rise, just before it is
  // uncovered. This also catches a full refill with no visible residue.
  if(fromRight&&!pattern.ejecting)pattern.level=1;
  pattern.ejecting=fromRight;
  if(level<pattern.level){
    const {low,beads}=pattern;
    if(low<pattern.level){
      for(let i=0;i<beads.length;i++){
        if(beads[i].t>low&&beads[i].t<=pattern.level)beads[i]=innerBead(i,beads.length,pattern.level);
      }
    }
    pattern.low=level;
  }
  pattern.level=level;
}

// Normalized cycloid arch, sampled once for all beads.
const arch=Array.from({length:21},(_,i)=>{
  const a=i*Math.PI/10;
  return {x:(a-Math.sin(a))/Math.PI-1,y:(1-Math.cos(a))/2};
});

function paintResidue(ctx:CanvasRenderingContext2D,w:number,h:number,inner:number,value:number,fromRight:boolean,trace:Residue,pattern:ReturnType<typeof residuePattern>):void {
  const {streaks,wisps,beads}=pattern;
  const {fresh,dropFollow}=RIBBON_HUD.epResidue;
  const pad=Math.max(0,inner)+2;
  function coat(left:number,right:number,opacity:number){
    if(right<=left)return;
    ctx.save();
    ctx.beginPath();ctx.rect(left*w,-pad,(right-left)*w,h+2*pad);ctx.clip();
    ctx.globalAlpha=opacity;
    ctx.fillStyle='rgba(255,143,199,.38)';ctx.fillRect(0,-pad,w,h+2*pad);
    ctx.fillStyle='rgba(255,153,207,.35)';ctx.fill(streaks);
    ctx.strokeStyle='rgba(255,182,215,.26)';ctx.lineWidth=.65;ctx.stroke(streaks);
    ctx.fillStyle='rgba(255,164,211,.29)';ctx.fill(wisps);
    ctx.restore();
  }
  // Enemy ejection uncovers the left end instead of the right end.
  let end=fromRight?1-value:trace.wet;
  if(fromRight)coat(0,end,fresh);
  else {
    coat(value,trace.wet,fresh);
    end=Math.max(value,trace.wet);
    for(const band of trace.bands){
      if(band.end<=end)continue;
      coat(end,band.end,residueAlpha(band,trace.fade));
      end=band.end;
    }
  }
  // The streaks age with turns, but the beads keep their original tint.
  const start=fromRight?0:value;
  ctx.save();
  if(start>0||end<1){
    ctx.beginPath();ctx.rect(start*w,-pad,(end-start)*w,h+2*pad);ctx.clip();
  }
  for(const {t,radius:r,height} of beads){
    const x=t*w;
    if(x+r<=start*w||x-r>=end*w)continue;
    const y=h+lip(t,inner*dropFollow);
    ctx.globalAlpha=.68;
    ctx.fillStyle='#f4a5dc';
    ctx.beginPath();ctx.moveTo(x-r,h+pad);
    for(const point of arch)ctx.lineTo(x+r*point.x,y-height*point.y);
    ctx.lineTo(x+r,h+pad);ctx.closePath();ctx.fill();
    ctx.globalAlpha=.58;
    droplet(ctx,x-r*.1,y-height*.72,Math.min(1.2,r*.3),'#ffd1eb',.32);
  }
  ctx.restore();
}
// Lower edge of the ribbon, including its asymmetric curve at rest.
function lip(t:number,offset:number):number {
  return t*(1-t)*(3*(3-4*t)+4*offset);
}

// Painted behind the frame. The top of the flattened drop overlaps the rim
// even when the frame is flexing; only the hanging portion remains visible.
export function paintRimDrops(ctx:CanvasRenderingContext2D,w:number,h:number,bend:number,rim:RimState,elapsed:number,outward:number):void {
  ctx.save();
  for(const drop of rim.drops){
    const {x,pan,pull,fall}=rimDropPose(drop,w,elapsed,outward,rim.release);
    if(!pan||fall>=1)continue;
    const edge=h+4+lip(x/w,frameBend(bend));
    const width=drop.radius*mix(1.55,.64,pull);
    const depth=mix(drop.height,drop.radius*3.6,pull);
    const y=edge-1+(depth+1)*pan+RIBBON_HUD.playerDrain.fallDistance*fall*fall;
    const radius=mix(drop.height*.8,drop.radius*.87,pull);
    const paint=gradient(ctx,x,y-2*radius,1,2*radius,['#dc6eaf','#f4a5dc','#ffd1eb']);
    ctx.globalAlpha=1-fall*fall;
    if(!fall){
      const neck=width*(1-.87*pull),top=edge-2.5;
      ctx.fillStyle=paint;
      ctx.beginPath();ctx.moveTo(x-neck,top);
      ctx.bezierCurveTo(x-neck,edge+1,x-width*1.35,y-radius,x-width,y-radius*.52);
      ctx.bezierCurveTo(x-width*.72,y+radius*.18,x+width*.72,y+radius*.18,x+width,y-radius*.52);
      ctx.bezierCurveTo(x+width*1.35,y-radius,x+neck,edge+1,x+neck,top);
      ctx.closePath();ctx.fill();
    }else{
      droplet(ctx,x,y-radius,width,paint,1.32-.3*fall);
      if(fall<.65)droplet(ctx,x-drop.drift,edge+4+(y-edge)*.55,radius*.25,'#ffcae9',1.5);
    }
    droplet(ctx,x-width*.24,y-radius*.48,width*.23,'#fff0f8b0',.45+pull*.6);
  }
  ctx.restore();
}

function paintRimMarks(ctx:CanvasRenderingContext2D,w:number,h:number,inner:number,outer:number,rim:RimState):void {
  ctx.save();
  ctx.clip(); // Current path is the outside of the black frame.
  ribbonPath(ctx,0,0,w,h,inner);
  ctx.rect(-4,h/2,w+8,h);
  ctx.clip('evenodd'); // Exclude the liquid, including the empty part of the gauge.
  ctx.beginPath();
  for(const {x,radius:r} of rim.marks){
    const top=h+lip(x/w,inner)-1.5,bottom=h+4+lip(x/w,outer)+1;
    ctx.moveTo(x-r*1.25,top);
    ctx.quadraticCurveTo(x-r*.54,(top+bottom)/2,x-r*.46,bottom);
    ctx.lineTo(x+r*.46,bottom);
    ctx.quadraticCurveTo(x+r*.54,(top+bottom)/2,x+r*1.25,top);
    ctx.closePath();
  }
  ctx.fillStyle='rgba(244,165,220,.74)';ctx.fill();
  ctx.restore();
}

export function ribbon(ctx: CanvasRenderingContext2D,w: number,h: number,value: number,colors: string[],time: number,liquid=false,fromRight=false,alpha=1,bend=0,trace?:Residue & {rim?:RimState;width?:number},residueOwner=ctx): void {
  const outer=frameBend(bend),inner=bend*RIBBON_HUD.epFlex.liquid;
  ribbonPath(ctx,-4,-4,w+8,h+8,outer);ctx.fillStyle='#161721';ctx.fill();
  if(trace?.rim?.marks.length)paintRimMarks(ctx,w,h,inner,outer,trace.rim);
  ctx.beginPath();ctx.moveTo(-4,h+5);ctx.quadraticCurveTo(w/2,h+9+2*outer,w+4,h+4);ctx.strokeStyle='#c5a5c16b';ctx.lineWidth=1;ctx.stroke();
  const stained=trace&&value<Math.max(trace.wet,trace.bands[trace.bands.length-1]?.end??0);
  // The gauge and its larger effects surface share one stationary residue pattern.
  let pattern=trace&&residuePatterns.get(residueOwner);
  if(stained&&!pattern){
    pattern=residuePattern(w,h);
    residuePatterns.set(residueOwner,pattern);
  }
  // Ignore the extra width from the idle breathing animation.
  if(pattern&&trace)trackBeads(pattern,fromRight||trace.width===undefined?value:clamp(trace.width/w),fromRight);
  if(value<=0&&!stained)return;
  ctx.save();ribbonPath(ctx,0,0,w,h,inner);ctx.clip();
  if(stained&&pattern)paintResidue(ctx,w,h,inner,value,fromRight,trace,pattern);
  if(value<=0){ctx.restore();return;}
  ctx.globalAlpha=alpha;
  if(fromRight){ctx.translate(w,0);ctx.scale(-1,1);}
  const filled=w*clamp(value);
  const bleed=liquid?Math.max(0,inner)+2:0;
  ctx.fillStyle=gradient(ctx,0,-inner,w,h+2*inner,[colors[1],colors[0],colors[1]]);
  ctx.beginPath();ctx.moveTo(0,-bleed);ctx.lineTo(filled,-bleed);
  for(let n=0;n<=8;n++)ctx.lineTo(Math.max(0,Math.min(w,filled+(liquid&&value<.998?liquidWave(time,n):0))),n*(h+2*bleed)/8-bleed);
  ctx.lineTo(0,h+bleed);ctx.closePath();ctx.fill();
  ctx.fillStyle=gradient(ctx,0,-inner,w,h+2*inner,[colors[2]+'a0',colors[2]+'00']);ctx.fillRect(2,1-inner,Math.max(0,filled-4),(h+2*inner)*.45);
  if(liquid){for(let i=0;i<7;i++){
    const x=(i*29+11)%w,y=h-((time*(3+i%3)+i*7)%h);if(x>filled-4)continue;
    ctx.beginPath();ctx.arc(x,y,.55+(i%3)*.3,0,Math.PI*2);ctx.strokeStyle='#ffe7f29c';ctx.lineWidth=.65;ctx.stroke();
  }}
  ctx.restore();
}
export function reserve(ctx: CanvasRenderingContext2D,w: number,h: number,value: number,bend=0): void {
  const width=w*clamp(value);if(width<=0)return;
  const inner=bend*RIBBON_HUD.epFlex.liquid,bleed=Math.max(0,inner)+2;
  ctx.save();ribbonPath(ctx,0,0,w,h,inner);ctx.clip();ctx.beginPath();ctx.rect(0,-bleed,width,h+2*bleed);ctx.clip();
  ctx.fillStyle=gradient(ctx,0,-inner,w,h+2*inner,RIBBON_HUD.reserveColors);ctx.fillRect(0,-bleed,width,h+2*bleed);
  ctx.strokeStyle='#d6b8e040';ctx.lineWidth=.8;
  for(let i=-h;i<width+bleed;i+=7){ctx.beginPath();ctx.moveTo(i-bleed*.55,h+bleed);ctx.lineTo(i+(h+bleed)*.55,-bleed);ctx.stroke();}
  ctx.restore();
}
/** Competition marker without its separate floor caption/underline. */
export function reserveMarker(ctx: CanvasRenderingContext2D,w: number,h: number,value: number,bend=0): void {
  const t=clamp(value),x=w*t,dy=4*t*(1-t)*frameBend(bend);
  ctx.save();ctx.shadowBlur=3;ctx.shadowColor='#171022';ctx.strokeStyle='#ffedd4';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x,-3-dy);ctx.lineTo(x,h+3+dy);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x,h+7+dy);ctx.lineTo(x-3,h+3+dy);ctx.lineTo(x+3,h+3+dy);ctx.closePath();
  ctx.fillStyle='#ffedd4';ctx.fill();ctx.restore();
}
export function shield(ctx: CanvasRenderingContext2D,x: number,y: number,colors: string[]): void {
  ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x+12,y-8);ctx.lineTo(x+11,y+1);
  ctx.quadraticCurveTo(x+10,y+6,x,y+12);ctx.quadraticCurveTo(x-10,y+6,x-11,y+1);ctx.lineTo(x-12,y-8);ctx.closePath();
  ctx.fillStyle=gradient(ctx,x-12,y-12,24,24,colors);ctx.fill();ctx.strokeStyle=colors[0];ctx.lineWidth=1;ctx.stroke();
}
function droplet(ctx: CanvasRenderingContext2D,x: number,y: number,r: number,color: string | CanvasGradient,stretch=1){ctx.beginPath();ctx.ellipse(x,y,r,r*stretch,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
export function playerDrain(ctx: CanvasRenderingContext2D,x: number,y: number,w: number,h: number,p: number,floor: number,liquid: boolean,outlets: Outlet[],bend=0) {
  const opacity=Math.min(1,p*8,(1-p)*7);if(opacity<=0)return;
  const effect=RIBBON_HUD.playerDrain, minX=x+w*clamp(floor), maxX=x+w;
  if(minX>=maxX)return;
  ctx.save();
  ctx.beginPath();ctx.rect(minX,y+h-1+Math.min(0,bend*RIBBON_HUD.epFlex.liquid),maxX-minX,effect.fallDistance+40);ctx.clip();
  // Playback-specific outlets keep scrubbing deterministic. Each pool grows, stretches a
  // thinning neck, then breaks free and accelerates, rather than spraying continuously.
  for(const outlet of outlets){
    if(p<outlet.delay)continue;
    const phase=((p-outlet.delay)/outlet.cycle)%1;
    const grow=clamp(phase/.45), stretch=clamp((phase-.45)/.23);
    const detached=phase>=.68, fall=clamp((phase-.68)/.32);
    const {x:offset,radius}=outletMouth(outlet,w,floor,liquid);
    const xx=x+offset,t=offset/w;
    const yy=y+h-1+4*t*(1-t)*bend*RIBBON_HUD.epFlex.liquid*(1-fall);
    const bulbRadius=radius*(.35+.65*grow);
    const length=2+grow*6+stretch*stretch*12;
    const drift=outlet.drift*(detached?1+fall:stretch);
    const bulbX=xx+drift, bulbY=yy+length+effect.fallDistance*fall*fall;
    const poolWidth=radius*(1.2+.35*Math.sin(grow*Math.PI));
    ctx.globalAlpha=opacity;
    // A shallow meniscus remains attached to the lower lip even after a drop separates.
    ctx.fillStyle='#f69cd5';ctx.beginPath();
    ctx.ellipse(xx,yy,poolWidth,1.3+(detached?(1-fall):grow)*1.4,0,0,Math.PI);ctx.fill();
    const paint=gradient(ctx,xx,yy,1,Math.max(10,bulbY-yy+bulbRadius),['#ed8ecb','#f4a5dc','#ffd1eb']);
    if(!detached){
      const neck=radius*(.55*(1-stretch)+.035);
      ctx.fillStyle=paint;ctx.beginPath();ctx.moveTo(xx-poolWidth,yy);
      ctx.bezierCurveTo(xx-neck,yy+2,bulbX-neck,bulbY-bulbRadius*1.8,bulbX-bulbRadius*.7,bulbY);
      ctx.lineTo(bulbX+bulbRadius*.7,bulbY);
      ctx.bezierCurveTo(bulbX+neck,bulbY-bulbRadius*1.8,xx+neck,yy+2,xx+poolWidth,yy);
      ctx.closePath();ctx.fill();
    }
    ctx.globalAlpha=opacity*(1-fall*.75);
    droplet(ctx,bulbX,bulbY,bulbRadius,paint,1+stretch*.25-fall*.15);
    droplet(ctx,bulbX-bulbRadius*.25,bulbY-bulbRadius*.3,bulbRadius*.22,'#fff0f899',.6);
    if(detached&&fall<.65){
      // A small satellite follows a broken neck; no evenly spaced particle curtain.
      droplet(ctx,xx+drift*.4,yy+12+effect.fallDistance*fall*fall*.6,radius*.24,'#f5b0dc',1.5);
    }
  }
  ctx.restore();
}
export function enemyEjection(ctx: CanvasRenderingContext2D,x: number,y: number,w: number,h: number,pulses: {progress: number}[],liquid: boolean) {
  const effect=RIBBON_HUD.enemyEjection;
  for(const pulse of pulses){
    const p=clamp(pulse.progress),fade=Math.sin(Math.PI*p);
    ctx.save();ctx.globalAlpha=fade;
    const startX=x+w+4, startY=y+h/2;
    ctx.lineCap='round';
    // A continuous broad stream plus staggered droplets makes both bursts feel abundant.
    for(let i=0;i<effect.streamCount;i++){
      const lane=i/Math.max(1,effect.streamCount-1)-.5;
      const reach=effect.reach*(.65+.35*Math.sin(i*2.4)**2)*Math.min(1,p*4);
      const yy=startY+lane*effect.spread+14*p*p;
      ctx.strokeStyle=gradient(ctx,startX,startY,reach,0,['#f394d2','#ffc5e7cc','#ef7bc000'],false);
      ctx.lineWidth=effect.streamWidth*(liquid?1:.85)*(1-Math.abs(lane));
      ctx.beginPath();ctx.moveTo(startX,startY+lane*5);
      ctx.bezierCurveTo(startX+reach*.35,startY+lane*8-3,startX+reach*.7,yy-5,startX+reach,yy);ctx.stroke();
    }
    for(let i=0;i<effect.dropletCount;i++){
      const age=(p-(i/effect.dropletCount)*.58)/.42;
      if(age<=0||age>=1)continue;
      const lane=Math.sin(i*2.399);
      const xx=startX+effect.reach*(.7+.3*Math.cos(i*1.7)**2)*age;
      const yy=startY+lane*effect.spread*age+23*age*age;
      ctx.globalAlpha=fade*Math.min(1,(1-age)*5);
      const radius=effect.dropletRadius*(.65+(i%4)*.2);
      ctx.strokeStyle='#f69ad7';ctx.lineWidth=radius;
      ctx.beginPath();ctx.moveTo(xx-4,yy-1.5);ctx.lineTo(xx,yy);ctx.stroke();
      droplet(ctx,xx,yy,radius,i%3?'#ffb8e2':'#ffe1f2',liquid?.8:1);
    }
    ctx.globalAlpha=fade;
    droplet(ctx,startX,startY,3+fade*2,'#ffe2f4',1.2);
    ctx.restore();
  }
}

