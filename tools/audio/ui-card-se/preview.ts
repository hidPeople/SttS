// Bundled into the offline audition page only. The game does not import the lab.
import {ribbon, reserve, reserveMarker, playerDrain, paintRimDrops, enemyEjection} from '../../../src/ui/ribbonDrawing';
import {createPlayerOverflow, flashBend, enemyRelease, ejectionBend, clamp, stainRim} from '../../../src/ui/ribbonMotion';
import {RIBBON_HUD as style} from '../../../src/data/ui';
import {ORGASM_FLASH_CYCLE_DURATION as cycle, ORGASM_BASE_FLASH_COUNT as count} from '../../../src/models/peakTiming';
import {PORTRAIT_SIGIL_EFFECT as sigil} from '../../../src/data/epPresentation';
import {DAMAGE_SPRITE_EFFECTS as effects, EFFECT_SPRITES as sprites} from '../../../src/data/sprites';
import {ENEMY_SPRITES} from '../../../src/data/enemySprites';

export { prepareIntentLoop, startIntentLoop } from '../../../src/platform/intentSoundLoop';

type SpriteId=keyof typeof effects;
type EffectId=SpriteId|'vanish'|'sigil'|'epDrops';
type Ctx=CanvasRenderingContext2D;
type Pics=Record<string,HTMLImageElement>;
const easeOut=(t:number)=>1-(1-clamp(t))**3;
const sine=(t:number)=>Math.sin(Math.PI*.5*clamp(t));
const flashMs=cycle*count;
const drainMs=Math.max(flashMs,style.playerDrain.minDuration);
const width=190, h=16;
function assets(id:EffectId){
  if(id==='sigil')return ['sigil'];
  if(id==='epDrops'||id==='vanish')return [];
  return effects[id]?.spriteIds.map(key=>sprites[key].source.split('/').pop()!.slice(0,-4))||[];
}

function epFrame(random:()=>number){
  const outlets=createPlayerOverflow(random);
  const pulses:(1|2)[]=Array.from({length:count},()=>random()<.5?1:2);
  const rim=stainRim(undefined,outlets,width,.2,drainMs,true,random);
  return (ctx:Ctx,t:number)=>{
    const p=clamp(t/flashMs), flashing=t>=0 && p<1;
    const floor=.1+.1*(1-Math.cos(Math.PI*p))*.5;
    const alpha=flashing?1-.65*(1-Math.abs(2*(t%cycle)/cycle-1)):1;
    const bend=t<0?0:flashing?flashBend(alpha,pulses[Math.floor(t/cycle)]):(1-clamp((t-flashMs)/style.epFlex.resetDuration))**2;
    const trace=t>=drainMs?{wet:1,bands:[],fade:1,rim}:undefined;
    ctx.save();
    ctx.scale(1.45,1.45);
    ctx.translate(-width/2,-45);
    if(trace)paintRimDrops(ctx,width,h,bend,rim,t-drainMs,0);
    ribbon(ctx,width,h,p<1?1:floor,flashing?['#ffc0e0','#ffd1ea','#fff1f9']:style.epColors,Math.max(0,t)/1000,true,false,alpha,bend,trace);
    reserve(ctx,width,h,floor,bend);
    if(t>=0 && t<drainMs)playerDrain(ctx,0,0,width,h,t/drainMs,floor,true,outlets,bend);
    reserveMarker(ctx,width,h,floor,bend);
    ctx.restore();
  };
}

function sigilFrame(ctx:Ctx,t:number,image:HTMLImageElement){
  const u=t<0 ? .15:clamp(t/sigil.duration);
  const w=556*sigil.widthRatio*(1+(sigil.expansion-1)*u);
  const h=w*image.naturalHeight/image.naturalWidth;
  ctx.globalAlpha=t<0 ? .45:sigil.alpha*Math.min(1,u/.15)*(1-u);
  ctx.drawImage(image,-w/2,-h/2,w,h);
}

function spriteFrame(id:SpriteId,pics:Pics,random:()=>number,n:number){
  const fx=effects[id], names=fx.spriteIds.slice();
  const frames=Array.from({length:Math.min(n,fx.count?.max??1)},()=>{
    const pick=Math.floor(random()*names.length);
    const info=sprites[fx.uniqueSprites?names.splice(pick,1)[0]:names[pick]];
    const img=pics[info.source.split('/').pop()!.slice(0,-4)];
    const dx=(2*random()-1)*(fx.scatter?.x??0),dy=(2*random()-1)*(fx.scatter?.y??0);
    const angle=random()*2*Math.PI;
    return (ctx:Ctx,t:number)=>{
      const life=info.frameCount*1000/info.frameRate;
      const ms=t<0?life*.39:t;
      const frame=Math.min(info.frameCount-1,Math.floor(ms*info.frameRate/1000));
      const fade=sine((ms-life)/fx.finish.duration);
      const size=1+fade*(fx.finish.scaleMultiplier-1);
      const w=info.displayWidth*size, h=info.displayHeight*size;
      const motion=fx.motion,travel=motion?info.displayWidth*motion.distanceRatio*sine(ms/motion.duration):0;
      const x=dx+travel*Math.cos(angle),y=dy+travel*Math.sin(angle)*(motion?.verticalRatio??1);
      const columns=img.naturalWidth/info.frameWidth;
      ctx.globalAlpha=t<0 ? .55:fx.alpha*(1-fade);
      ctx.drawImage(img,frame%columns*info.frameWidth,Math.floor(frame/columns)*info.frameHeight,info.frameWidth,info.frameHeight,x-w/2,y-h/2,w,h);
    };
  });
  return (ctx:Ctx,t:number)=>{
    const scale=fx.motion ? .45 : .64;
    ctx.scale(scale,scale);
    for(const draw of frames)draw(ctx,t);
  };
}

// BattleScene.animateCardVanish + cardMotion.cardBurst, on plain sample cards.
function vanish(ctx:Ctx,t:number,n:number,gap:number){
  for(let i=0;i<n;i++){
    const ms=t-i*gap;
    const p=clamp(ms/420)**3;
    ctx.save();
    ctx.translate((i-(n-1)/2)*89,6);
    ctx.save();ctx.translate(0,-44*p);ctx.scale(1-.35*p,1+.12*p);ctx.globalAlpha=1-p;
    ctx.fillStyle=['#f8d9b7','#dcead0','#ded1fb','#c4e8eb','#f9d1c0'][i%5];
    ctx.strokeStyle='#cfab75';ctx.lineWidth=3;
    ctx.beginPath();ctx.roundRect(-39,-55,78,110,6);ctx.fill();ctx.stroke();
    ctx.lineWidth=1;ctx.strokeStyle='#70527d';ctx.strokeRect(-33,-49,66,98);
    ctx.fillStyle='#563f61';ctx.textAlign='center';ctx.font='26px Georgia';
    ctx.fillText(['♢','♧','♤','♡','♢'][i%5],0,2);
    ctx.font='12px sans-serif';ctx.fillText(['ストライク','防御','準備','集中','三日月斬り'][i%5],0,31);ctx.restore();
    if(ms>=0){
      ctx.translate(0,-20);
      const ring=easeOut(ms/360);
      ctx.globalAlpha=.8*(1-ring);ctx.lineWidth=2*(1+1.4*ring);ctx.strokeStyle='#e5beed';
      ctx.beginPath();ctx.arc(0,0,30*(1+1.4*ring),0,2*Math.PI);ctx.stroke();
      for(let k=0;k<10;k++){
        const angle=k*Math.PI/5, f=easeOut(ms/(420+12*k));
        ctx.save();ctx.translate(Math.cos(angle)*(20+60*f),Math.sin(angle)*(20+40*f)-20*f);
        ctx.rotate(angle+f*80*Math.PI/180);ctx.scale(1-f*.8,1-f*.8);
        ctx.globalAlpha=1-f;ctx.fillStyle='#e5beed';ctx.fillRect(-1.5,-3.5,3,7);ctx.restore();
      }
    }
    ctx.restore();
  }
}
export {assets};
export function releaseFrame(ctx:Ctx,ms:number){
  const t=Math.max(0,ms);
  const release=enemyRelease(t);
  ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
  ctx.save();
  ctx.scale(ctx.canvas.width/384,ctx.canvas.height/138);
  ctx.translate(41,62);
  ribbon(ctx,width,h,release.value,style.epColors,t/1000,true,true,1,ejectionBend(t));
  enemyEjection(ctx,0,0,width,h,release.pulses,true);
  ctx.restore();
}

export function actorSheet(actor:string){
  return ENEMY_SPRITES[actor].source.split('/').pop()!.slice(0,-4);
}
export function moveFrame(actor:string,kind:'hp'|'ep'|'miss',effect:SpriteId|undefined,amount:number,pics:Pics){
  const info=ENEMY_SPRITES[actor],img=pics[actorSheet(actor)];
  const count=effect?effects[effect]?.count:undefined;
  let seed=4321;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const draw=effect?spriteFrame(effect,pics,random,effect==='love'?amount:count?Math.ceil(amount/count.amountPerSprite):1):undefined;
  return (ctx:Ctx,ms:number)=>{
    const t=Math.max(0,ms);
    const frame=Math.floor(t*info.frameRate/1000)%info.frameCount;
    const columns=img.naturalWidth/info.frameWidth;
    const dx=kind==='hp'&&t<240?-32*Math.sin(t*Math.PI/240):0;
    const dy=kind==='ep'&&t<560?-7*(1-Math.cos(t*Math.PI/70)):0;
    const size=actor==='slimeColony'?189:actor==='grunt'||actor==='gruntCharm'||actor==='ForcedOrgasmMachine'?164:112;
    ctx.save();
    ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
    ctx.scale(ctx.canvas.width/512,ctx.canvas.height/184);
    ctx.drawImage(img,(frame%columns)*info.frameWidth,Math.floor(frame/columns)*info.frameHeight,
      info.frameWidth,info.frameHeight,348+dx-size/2,(size>150?79:103)+dy-size/2,size,size);
    if(ms>=0 && draw){
      ctx.translate(155,94);
      draw(ctx,ms);
    }
    ctx.restore();
  };
}
export function create(id:EffectId,pics:Pics,seed:number,n:number,gap:number){
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const draw=id==='epDrops'?epFrame(random):id==='sigil'?(c:Ctx,t:number)=>sigilFrame(c,t,pics.sigil):
    id==='vanish'?(c:Ctx,t:number)=>vanish(c,t,n,gap):spriteFrame(id,pics,random,n);
  return (ctx:Ctx,t:number)=>{
    ctx.save();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
    ctx.scale(ctx.canvas.width/512,ctx.canvas.height/184);ctx.translate(256,92);
    draw(ctx,t);ctx.restore();
  };
}
