import { holdBend, HOLD_PULSE_MS } from '../../src/models/epHold.ts';
import {reactionPainter,reactionLayers} from '../../src/ui/reactionArt.ts';
import {reactionLine,defeatReactionAlpha} from '../../src/models/reactionLayout.ts';
import {REACTION_UI as ui,REACTION_SHAPES as shapes} from '../../src/data/reactions.ts';
import {CHARACTER_PORTRAITS as poses,DEFAULT_CHARACTER_PLACEMENT} from '../../src/data/characterPortraits.ts';
import {RIBBON_HUD,PLAYER_STATUS_HUD_LAYOUT as hud,PLAYER_PORTRAIT_RENDERING} from '../../src/data/ui.ts';
import {resolvePortraitRegistry} from '../../src/models/portraitRegistry.ts';
import {portraitBox,portraitChanges} from './poses.mjs';
import {logBox,placementAreas,bodyZones,writingPlacement,protectedFrames,layout,measure,positionAt,hoverBounds,moveCount,forecastPoses,speakerPlan} from './placement.mjs';
import {ENEMY_SPRITES} from '../../src/data/enemySprites.ts';
import {VoiceVibration,liftOffset} from '../../src/models/voiceMotion.ts';
import {ORGASM_FLASH_CYCLE_DURATION as cycle} from '../../src/models/peakTiming.ts';

import {sampleCard,drawHand,drawCardGuide,handChanges,energyBox} from './hand.mjs';
import {hoverTop,playbackEp,hoverCutoff,defeatPlayback} from './timing.mjs';
import {ICON_HUD_LAYOUT as icons} from '../../src/data/ui.ts';
const cache=new Map();
function image(path){
  if(!cache.has(path)){
    const img=new Image();
    img.src='../../assets/'+path;
    cache.set(path,img);
  }
  return cache.get(path);
}
const bg=image('image/background/Prison.png'),paper=image('ui/menu-paper.webp');
const fog=image('image/overlay/HandBackground.png'),sprite=image('sprite/grunt_idle.png');
const cards=['defend','countPrimes','crescentSlash','adapt','dozeOff'].map(k=>image('image/card/'+k+'_normal.png'));
const statusImages=['Aftershocks','Horny','Aphrodisiac','Focused','BSensitivityLv1','CSensitivityLv2','VSensitivityLv3','EdgingAddiction1']
  .map(key=>image('image/icon/fhd/Status/'+key+'.png'));
const rubImage=image('image/card/rubOneOut_prologue.png');
let rubCard;
const portrait=id=>image('image/character/'+id+'.png');
export async function loadStage(){
  await Promise.all([bg,paper,fog,sprite,...cards,rubImage,...statusImages].map(i=>i.decode()));
  await document.fonts.load('bold 20px KeiJi').catch(()=>{});
  rubCard=sampleCard(rubImage,label);
}
const {assets}=resolvePortraitRegistry(Object.fromEntries(__PORTRAITS__.map(id=>[id,id])),poses,DEFAULT_CHARACTER_PLACEMENT);
export async function preparePortraits(track,options,fixed){
  const changes=portraitChanges(Object.keys(assets),track.events,options,fixed);
  const boxes=new Map();
  await Promise.all([...new Set(changes.map(p=>p.id))].map(async id=>{
    const p=assets[id],img=portrait(p.source);
    await img.decode();
    boxes.set(id,portraitBox(p,img));
  }));
  return changes.map(change=>({...change,...boxes.get(change.id)}));
}
function box(c,x,y,w,h,fill,r=6){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function label(c,s,x,y,size=18,align='center',color='#fff'){
  c.font='bold '+size+'px KeiJi,sans-serif';c.textAlign=align;
  c.lineJoin='round';c.strokeStyle='#231925';c.lineWidth=3;c.strokeText(s,x,y);
  c.fillStyle=color;c.fillText(s,x,y);
}
function bar(c,x,y,w,ep,fraction,pulse=0){
  const h=17+9*pulse;
  const gradient=c.createLinearGradient(0,y+h/2,0,y-h/2);
  (ep?RIBBON_HUD.epColors:RIBBON_HUD.hpColors).forEach((color,i)=>gradient.addColorStop(i*.5,color));
  box(c,x-3,y-h/2-3,w+6,h+6,'#190e1bea',10);
  if(fraction>0)box(c,x,y-h/2,w*fraction,h,gradient,10);
}
export function sceneMotion(track,cut){
  let last=-1,vibration;
  return time=>{
    const current=track.events.findLast(e=>time>=e.start&&time<e.start+e.duration);
    const t=current?time-current.start:0;
    if(current?.holdPulse)return {offset:0,pulse:0,hold:holdBend(t/HOLD_PULSE_MS)};
    let offset=0;
    if(time<last)vibration=undefined;
    if(time<track.peakAt){
      const progress=time/track.peakAt;
      offset=10*progress+(cut?liftOffset({motion:cut.motion,elapsed:time}):0);
    }else if(current===track.events[1]&&current&&cut){
      if(!vibration)vibration=new VoiceVibration(cut.motion,track.peakAt);
      offset=vibration.sample(time);
    }else if(current)offset=-6+3*Math.sin(t/17)+Math.sin(t/48)*4;
    last=time;
    return {offset,pulse:current?Math.sin(Math.PI*t/cycle)**2:0};
  };
}
function backdrop(c){
  c.setTransform(1.5,0,0,1.5,0,0);
  c.drawImage(bg,0,0,1280,720);
  c.fillStyle='#09061550';c.fillRect(0,0,1280,720);
}
export function paintStage(c,time,track,portraits,mode,rank,motion){
  c.setTransform(1.5,0,0,1.5,0,0);
  c.clearRect(0,0,1280,720);
  const {offset,pulse}=motion;
  const index=portraits.findLastIndex(p=>p.at<=time);
  const current=portraits[index],duration=PLAYER_PORTRAIT_RENDERING.transitionDuration;
  const fade=index&&duration?Math.min(1,(time-current.at)/duration):1;
  function show({img,x,y,width,height},alpha){
    c.save();
    c.globalAlpha=alpha;
    if(pulse>.01)c.filter='brightness('+(1+pulse*.72)+') saturate('+(1+pulse*.88)+')';
    c.drawImage(img,x,y+offset,width,height);
    c.restore();
  }
  if(fade<1)show(portraits[index-1],Math.min(1,2-2*fade));
  show(current,Math.min(1,2*fade));
  const enemy=ENEMY_SPRITES.grunt;
  for(const [i,x] of [777,1037].entries()){
    const f=Math.floor(time*enemy.frameRate/1000+i*5)%enemy.frameCount;
    const sw=enemy.frameWidth,sh=enemy.frameHeight,cols=sprite.naturalWidth/sw;
    c.drawImage(sprite,f%cols*sw,Math.floor(f/cols)*sh,sw,sh,x-enemy.displayWidth/2,241,enemy.displayWidth,enemy.displayHeight);
    label(c,'下級兵 '+(i?'B':'A'),x,182);
    bar(c,x-80,202,160,false,.84);bar(c,x-80,227,160,true,.26);
  }
  const active=track.events.filter(e=>e.start<=time);
  c.drawImage(fog,0,494,1280,226);
  label(c,'サキュバス',23,32,21,'left');
  const defeated=time>=track.zeroAt;
  bar(c,26,53,273,false,defeated?0:.7);label(c,defeated?'HP   0 / 30':'HP   21 / 30',158,60);
  const peak=active.at(-1),below=mode==='below'||mode==='holdBelow';
  const number=peak?.peakNo??Math.max(0,active.length-1);
  const travel=track.peakAt-track.tail.duration-160;
  const rise=track.fast?Math.max(0,Math.min(1,(time-(track.hitAt??0))/(track.peakAt-(track.hitAt??0)))):time<travel?0:time<travel+160?
    Math.sin((time-travel)/160*Math.PI/4):Math.SQRT1_2+(1-Math.SQRT1_2)*track.tail.ease(Math.min(1,(time-travel-160)/track.tail.duration));
  const value=playbackEp(track,time,peak,number,rise,below);
  bar(c,26,84,273,true,value,motion.hold??pulse);
  if(track.reserve!=null){
    c.fillStyle='#ffe2a8';c.fillRect(26+273*track.reserve/10-1,72,2,24);
    label(c,'下限 '+track.reserve,316,90,15,'left','#ffe2a8');
  }
  label(c,'EP   '+Math.round(value*10)+' / 10',158,91);
  if(mode.startsWith('hold'))label(c,'STOP',319,91,16,'center','#ff7fb4');
  const age=time-(peak?.start??0);
  if(peak&&!peak.holdPulse&&!number&&age<700){
    const amount=track.gain??(peak.use&&peak.use<3?2:[0,1,3,6,10,19,36,55][rank]);
    return {amount,age};
  }
}
function drawGain(c,{amount,age}){
  c.save();c.globalAlpha=Math.min(1,(700-age)/220);
  label(c,'+'+amount,155,429-age*.11,31,'center','#ff95d2');
  c.restore();
}
function drawLog(c,view,time){
  box(c,logBox.left,logBox.top,logBox.right-logBox.left,logBox.bottom-logBox.top,view.logActive?'#151326f5':'#0f0d1c93',10);
  label(c,view.logActive?'戦闘ログ　閲覧中':'戦闘ログ',319,178,16,'left','#d4ccd0');
  const active=view.track.events.filter(e=>e.start<=time);
  active.slice(-3).forEach((e,i)=>label(c,e.f.event+'　強さ '+e.f.level,320,395+i*28,16,'left','#d5cad5'));
}
function drawStatus(c,track,time,guides){
  const index=track.events.findLastIndex(e=>e.start<=time);
  const count=track.events[index]?.peakNo??index;
  const size=hud.iconSize;
  const columns=guides?Math.max(1,Math.floor(icons.statusColumns)):count>0?1:0;
  for(let i=0;i<columns;i++){
    const x=hud.x+i*(size+icons.gap);
    c.drawImage(statusImages[i%statusImages.length],x-size/2,hud.y-size/2,size,size);
    if(!i&&count>0)label(c,count,x+14,hud.y-4,14);
  }
}
function hand(c,view,time){
  function draw(i){
    const img=cards[i];
    box(c,-74,-101,148,208,'#170d20',11);box(c,-71,-98,142,202,'#e3cbac',9);
    c.save();c.beginPath();c.roundRect(-66,-93,132,106,6);c.clip();
    const size=Math.max(132/img.naturalWidth,106/img.naturalHeight);
    c.drawImage(img,-size*img.naturalWidth/2,-40-size*img.naturalHeight/2,size*img.naturalWidth,size*img.naturalHeight);c.restore();
    label(c,['防御魔法','素数を数えて…','三日月斬り','適応','寝落ち'][i],0,40,16);
  }
  const {left,top,right,bottom}=energyBox;
  box(c,left,top,right-left,bottom-top,'#182230f2',10);
  label(c,'ENERGY',64,581,14,'left','#d8a84c');
  label(c,'3',64,622,34,'left','#ffd36e');
  label(c,'/ 3',89,622,24,'left','#ffd36e');
  drawHand(c,view,time,rubCard,draw);
  box(c,1050,603,178,48,'#31283f');label(c,'ターン終了',1139,634,21);
}
import { lightArt,frameMs,settleMs } from '../../src/models/reactionTuning.mjs';
function light(s,cue){
  const use=step=>lightArt(s,step.f.flash,step.r.event==='初回絶頂',cue.behind);
  return s.type==='auto' && use(cue.step) && (!cue.link||use(cue.link));
}
function makeArt(ctx,cue,vertical,s,aim){
  const transparent=s.transparent;
  const {card,r,seed}=cue.step;
  const {speech,text}=reactionLine(card.bubble,r.text);
  const cry=card.cry==='normal'?undefined:card.cry;
  const shape=shapes[card.bubble][cry?'cry':speech?'speech':'thought'];
  const link=cue.link&&reactionLine(card.bubble,cue.link.r.text).text;
  return reactionPainter(ctx,[paper],card.bubble,speech,text,ui.fontSize,s.leadMs??35,317,reactionLayers(),
    transparent==null?shape:{...shape,transparency:transparent,textTransparency:0},undefined,ui,seed,
    {automatic:s.type==="auto",light:light(s,cue),vertical,cry,link,aim,joinDelay:link?cue.joinAt-cue.start:undefined});
}

function drawGuides(ctx,s,poses,pose,behind,exclusion){
  ctx.save();ctx.lineWidth=1.5;
  const [area,outer]=placementAreas(s,behind);
  ctx.strokeStyle='#9bf7dc';ctx.fillStyle='#9bf7dc0c';
  ctx.fillRect(area.left,area.top,area.right-area.left,area.bottom-area.top);
  ctx.strokeRect(area.left,area.top,area.right-area.left,area.bottom-area.top);
  ctx.setLineDash([5,4]);
  if(outer)
    ctx.strokeRect(outer.left,outer.top,outer.right-outer.left,outer.bottom-outer.top);
  ctx.strokeStyle='#ffda8d';
  ctx.strokeRect(logBox.left,logBox.top,logBox.right-logBox.left,logBox.bottom-logBox.top);
  for(const {guard:g} of s.movement==='follow'?[pose]:poses){
    const current=g===pose.guard;
    ctx.globalAlpha=current?1:.42;
    ctx.setLineDash(current?[]:[3,4]);
    ctx.strokeStyle='#ffaccb';ctx.fillStyle='#ffaccb1a';
    if(!behind){
      ctx.beginPath();ctx.arc(g.face.x,g.face.y-s.faceUp,s.face,0,2*Math.PI);ctx.stroke();ctx.fill();
    }
    for(const e of bodyZones(g,s)){
      ctx.beginPath();
      if(e.vertices){
        ctx.moveTo(e.vertices[0].x,e.vertices[0].y);
        for(const p of e.vertices)ctx.lineTo(p.x,p.y);
        ctx.closePath();
      }else ctx.ellipse(e.x,e.y,e.rx*s.body/100,e.ry*s.body/100,e.angle,0,2*Math.PI);
      ctx.stroke();ctx.fill();
    }
    if(current)for(const p of g.parts){ctx.fillStyle='#fff';ctx.fillRect(p.x-2,p.y-2,4,4)}
  }
  if(exclusion&&!behind&&s.hoverPolicy!=='overlap'){
    const {left,top,right,bottom}=exclusion;
    ctx.globalAlpha=1;ctx.setLineDash([6,3]);
    ctx.fillStyle='#c59aff1c';ctx.strokeStyle='#d5afff';
    ctx.fillRect(left,top,right-left,bottom-top);
    ctx.strokeRect(left,top,right-left,bottom-top);
  }
  ctx.restore();
}

export function panel(canvas){
  const ctx=canvas.getContext('2d');
  let slots=[],previous,writing,paths,sizes,sequence,hovers=[],fixed=[],hands=[],moves=0;
  function prepareHovers(lines,poses,vertical){
    const right=logBox.right,bottom=hoverTop(2)-ui.cardGap,enemy=ENEMY_SPRITES.grunt;
    const enemyLeft=777+enemy.displayWidth*(enemy.opaqueBounds.left/enemy.frameWidth-.5);
    return (lines??[]).flatMap(cue=>{
      const line=cue.line,cache=new Map();
      const shape=shapes[line.bubble][line.cry?'cry':line.speech?'speech':'thought'];
      return poses.flatMap((pose,i)=>{
        const start=Math.max(pose.at,cue.start),end=Math.min(poses[i+1]?.at??Infinity,cue.end);
        if(start>=end)return [];
        if(!cache.has(pose.target)){
          const art=reactionPainter(ctx,[paper],line.bubble,line.speech,line.text,ui.fontSize,ui.thoughtLeadMs,
            right-ui.left-5,reactionLayers(),shape,{...ui,right,bottom,enemyLeft,...pose.target},ui,cue.seed,{vertical,cry:line.cry});
          cache.set(pose.target,{art,box:hoverBounds(art)});
        }
        return [{cue,start,end,...cache.get(pose.target)}];
      });
    });
  }
  function drawBubble(art,elapsed,exit,alpha){
    const g=art.geometry,{bodyAlpha,textAlpha}=g;
    g.bodyAlpha*=alpha;g.textAlpha*=alpha;
    art.draw(elapsed,exit);
    g.bodyAlpha=bodyAlpha;g.textAlpha=textAlpha;
  }
  function drawHover(lines,time,cutoff,alpha=1){
    const active=lines.findLast(h=>h.start<cutoff&&time>=h.start&&
      (time<h.end||h.end===h.cue.end&&time<h.end+h.art.exitMs||h.end>=cutoff&&time<cutoff+h.art.exitMs));
    if(!active)return;
    const {art,cue}=active,p=art.placement;
    const end=Math.min(cue.end,cutoff);
    const exit=Math.max(0,time-end),elapsed=Math.min(art.duration,Math.min(time,end)-cue.start);
    if(!p.scale||elapsed<=art.wait||exit>=art.exitMs)return;
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale);drawBubble(art,elapsed,exit,alpha);ctx.restore();
  }
  return (foreground,cues,s,time,vertical,guides,poses,view)=>{
    const auto=s.type==='auto';
    if(auto)s=writingPlacement(s,vertical);
    if(previous!==cues||writing!==vertical||sequence!==poses){
      const timing={...view.track};
      defeatPlayback(timing,ui,s.handoffMs);
      fixed=prepareHovers(timing.fixed,poses,vertical);
      if(writing!==vertical||sequence!==poses){
        hovers=prepareHovers(view.track.hovers,poses,vertical);

        hands=handChanges(view.track.hovers);
      }
      slots=cues.map((cue,i)=>{
        const last=slots[i],delay=cue.link?cue.joinAt-cue.start:0;
        const key=[s.leadMs,s.transparent,light(s,cue),cue.behind].join('/');
        if(last&&last.key===key&&writing===vertical&&last.step===cue.step&&last.link===cue.link&&last.delay===delay&&last.auto===auto)return last;
        const art=makeArt(ctx,cue,vertical,s);
        return {key,step:cue.step,link:cue.link,delay,auto,art,geometry:art.geometry,wait:art.wait,used:false};
      });
      if(auto){
        sizes=slots.map(({geometry:g},i)=>{
          const cue=cues[i];
          if(!cue.link && cue.chance && cue.chance!=='none'){
            cue.pair=measure({w:g.w,h:g.h,joinX:g.pairX,joinY:g.pairY,scale:g.project(g.width,g.height,true).scale},s);
          }
          return measure(g,s);
        });
        paths=layout(cues,s,poses,sizes,hovers,hands);
        moves=moveCount(paths);
        for(const [i,slot] of slots.entries()){
          const g=slot.geometry;
          if(g.cry||g.speech&&!g.tail)continue;
          slot.speaker=speakerPlan(paths[i],poses,s.moveMs,s.scale,cues[i].start+slot.wait);
          slot.art=null;
        }
      }
      previous=cues;writing=vertical;sequence=poses;
    }
    const current=poses.findLast(p=>p.at<=time);
    let missing=0,front=0,back=0;
    const guideFrames=[];
    backdrop(ctx);
    const zeroAt=view.track.zeroAt??Infinity;
    const alpha=defeatReactionAlpha(time-zeroAt,s.defeatFadeMs);
    function paint(behind,time){
      for(const [i,cue] of cues.entries()){
        if(!!cue.behind!==behind)continue;
        const elapsed=time-cue.start,exit=Math.max(0,time-cue.end);
        const slot=slots[i];
        if(!alpha||elapsed<0||exit>235){
          // Release large drawing buffers when rewinding or leaving a cue.
          if(slot.used){slot.art=null;slot.used=false}
          continue;
        }
        const point=auto?positionAt(paths[i],time,s.moveMs):
          {x:s.x+s.gap*cue.lane+cue.dx,y:s.y+cue.lane*40+cue.dy};
        if(!point){missing++;continue}
        const speaker=slot.speaker;
        const hidden=speaker&&time>=speaker.hideAt;
        const firstOnly=speaker&&cue.link&&vertical!==speaker.aim.right&&time<cue.joinAt+slot.wait;
        if(slot.hidden!==hidden||slot.firstOnly!==firstOnly){
          slot.art=null;slot.hidden=hidden;slot.firstOnly=firstOnly;
        }
        const art=slot.art??=makeArt(ctx,cue,vertical,s,speaker&&{...speaker.aim,hidden,firstOnly});
        if(auto)art.geometry.bodyAlpha=1-s.transparent/100;
        if(elapsed<art.wait||exit>art.exitMs)continue;
        slot.used=true;
        if(behind)back++;else front++;
        ctx.save();ctx.translate(point.x,point.y);ctx.scale(s.scale/100,s.scale/100);
        ctx.translate(-art.geometry.x,-art.geometry.y);
        let sample=elapsed;
        if(light(s,cue)){
          const age=time-(cue.joinAt??cue.start),interval=frameMs(s,behind,age);
          const stop=settleMs(s,behind,!cue.link,art.geometry.duration);
          sample=age>=stop?Math.max(stop+elapsed-age,art.duration):elapsed-Math.max(0,age)%interval;
          if(behind){
            const f=Math.min(1,(elapsed-art.wait)/Math.min(s.batchRiseMs,cue.link?cue.joinAt-cue.start:s.batchRiseMs));
            const z=1-.32*(1-f)**3+.045*Math.sin(Math.PI*f);
            const [x,y]=sizes[i].lobes[0],g=art.geometry;
            ctx.translate((1-z)*(g.x+x*100/s.scale),(1-z)*(g.y+y*100/s.scale));ctx.scale(z,z);
          }
        }
        drawBubble(art,sample,exit,alpha);ctx.restore();
        if(auto&&guides){
          guideFrames.push({point,frames:protectedFrames(sizes[i],s,cue)});
        }
      }
    }
    const batchTime=auto && cues.length>=s.busyCount && cues.some(c=>c.behind&&c.start<=time&&time<=c.end)
      ? Math.floor(time*s.batchFps/1000)*1000/s.batchFps : time;
    paint(true,Math.min(batchTime,zeroAt));
    ctx.drawImage(foreground,0,0,1280,720);
    if(!view.logActive)drawLog(ctx,view,time);
    paint(false,Math.min(time,zeroAt));
    const takeover=view.track.fixed?.[0].start??Infinity;
    const hoverAlpha=defeatReactionAlpha(time-takeover,s.defeatFadeMs);
    if(hoverAlpha)drawHover(hovers,Math.min(time,takeover),hoverCutoff(view.track,s.hoverPolicy),hoverAlpha);
    if(time>=takeover)drawHover(fixed,time,Infinity);
    if(view.gain)drawGain(ctx,view.gain);
    if(view.logActive)drawLog(ctx,view,time);
    drawStatus(ctx,view.track,time,guides);
    hand(ctx,view,time);
    if(guides&&auto){
      const cue=cues.findLast(c=>c.start<=time&&time<c.end);
      const shown=s.movement==='forecast'?(cue?forecastPoses(poses,time,cue):[current]):poses;
      drawGuides(ctx,s,shown,current,cues.some(c=>c.behind&&c.start<=time&&time<=c.end+235),
        s.hoverPolicy==='move'||s.hoverPolicy==='new'?hovers.find(h=>time>=h.start&&time<h.end)?.box:null);
      ctx.save();ctx.lineWidth=1.5;ctx.setLineDash([4,3]);
      ctx.strokeStyle=ctx.fillStyle='#8deaff';
      for(const {point,frames} of guideFrames){
        for(const {x,y,w,h,r} of frames){
          const cx=point.x+x,cy=point.y+y;
          ctx.fillRect(cx-2,cy-2,4,4);
          if(!r)continue;
          ctx.beginPath();ctx.roundRect(cx-w,cy-h,w*2,h*2,r);ctx.stroke();
        }
      }
      ctx.restore();
    }
    if(guides)drawCardGuide(ctx,view.level,label,hands.findLast(h=>h.at<=time));
    if(guides&&!auto){
      ctx.strokeStyle='#ffe8ac';ctx.lineWidth=1;ctx.setLineDash([7,5]);
      for(const y of [96,485,s.y]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(760,y);ctx.stroke()}
      ctx.beginPath();ctx.moveTo(s.x,100);ctx.lineTo(s.x,500);ctx.stroke();ctx.setLineDash([]);
    }
    return {front,back,missing,moves};
  };
}
