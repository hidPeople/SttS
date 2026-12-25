import {reactionPainter,reactionLayers} from '../../src/ui/reactionArt.ts';
import {reactionLine} from '../../src/models/reactionLayout.ts';
import {REACTION_UI as ui,REACTION_SHAPES as shapes} from '../../src/data/reactions.ts';
import {CHARACTER_PORTRAITS as poses,DEFAULT_CHARACTER_PLACEMENT} from '../../src/data/characterPortraits.ts';
import {RIBBON_HUD,PLAYER_STATUS_HUD_LAYOUT as hud} from '../../src/data/ui.ts';
import {ENEMY_SPRITES} from '../../src/data/enemySprites.ts';
import {VoiceVibration,liftOffset} from '../../src/models/voiceMotion.ts';
import {ORGASM_FLASH_CYCLE_DURATION as cycle} from '../../src/models/peakTiming.ts';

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
const portrait=id=>image('image/character/'+id+'.png');
export async function loadStage(id){
  await Promise.all([bg,paper,fog,sprite,portrait(id),...cards].map(i=>i.decode()));
  await document.fonts.load('bold 20px KeiJi').catch(()=>{});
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
export function paintStage(c,time,track,pose,mode,rank,motion){
  c.setTransform(1.5,0,0,1.5,0,0);
  c.drawImage(bg,0,0,1280,720);
  c.fillStyle='#09061550';c.fillRect(0,0,1280,720);
  const {offset,pulse}=motion;
  const p=poses[pose]??DEFAULT_CHARACTER_PLACEMENT,img=portrait(pose);
  if(img.naturalWidth){
    const h=p.displayHeight??700,w=h*img.naturalWidth/img.naturalHeight;
    c.save();
    if(pulse>.01)c.filter='brightness('+(1+pulse*.72)+') saturate('+(1+pulse*.88)+')';
    c.drawImage(img,145+(p.offsetX??0)-w/2,hud.y+hud.iconSize/2+(p.offsetY??0)+offset,w,h);
    c.restore();
  }
  const enemy=ENEMY_SPRITES.grunt;
  for(const [i,x] of [777,1037].entries()){
    const f=Math.floor(time*enemy.frameRate/1000+i*5)%enemy.frameCount;
    const sw=enemy.frameWidth,sh=enemy.frameHeight,cols=sprite.naturalWidth/sw;
    c.drawImage(sprite,f%cols*sw,Math.floor(f/cols)*sh,sw,sh,x-enemy.displayWidth/2,241,enemy.displayWidth,enemy.displayHeight);
    label(c,'下級兵 '+(i?'B':'A'),x,182);
    bar(c,x-80,202,160,false,.84);bar(c,x-80,227,160,true,.26);
  }
  box(c,305,334,288,141,'#0f0d1c93',10);
  label(c,'戦闘ログ',319,361,16,'left','#d4ccd0');
  const active=track.events.filter(e=>e.start<=time);
  active.slice(-3).forEach((e,i)=>label(c,e.f.event+'　強さ '+e.f.level,320,395+i*28,16,'left','#d5cad5'));
  c.drawImage(fog,0,494,1280,226);
  label(c,'サキュバス',23,32,21,'left');
  bar(c,26,53,273,false,.7);label(c,'HP   21 / 30',158,60);
  const peak=active.at(-1),below=mode==='below'||mode==='holdBelow';
  const travel=track.peakAt-track.tail.duration-160;
  const rise=track.fast?Math.min(1,time/track.peakAt):time<travel?0:time<travel+160?
    Math.sin((time-travel)/160*Math.PI/4):Math.SQRT1_2+(1-Math.SQRT1_2)*track.tail.ease(Math.min(1,(time-travel-160)/track.tail.duration));
  const value=active.length<=1?.32+rise*(below?.48:.68):1-.68*Math.max(0,1-(time-peak.start)/Math.max(peak.duration,1));
  bar(c,26,84,273,true,value,pulse);
  label(c,'EP   '+Math.round(value*10)+' / 10',158,91);
  if(mode.startsWith('hold'))label(c,'STOP',319,91,16,'center','#ff7fb4');
  if(time<700){
    c.save();c.globalAlpha=Math.min(1,(700-time)/220);label(c,'+'+[0,1,3,6,10,19,36,55][rank],155,429-time*.11,31,'center','#ff95d2');c.restore();
  }
}
export function hand(c){
  cards.forEach((img,i)=>{
    c.save();c.translate(640+(i-2)*131,664+7*(i-2)**2);c.rotate((i-2)*.065);
    box(c,-74,-101,148,208,'#170d20',11);box(c,-71,-98,142,202,'#e3cbac',9);
    c.save();c.beginPath();c.roundRect(-66,-93,132,106,6);c.clip();
    const size=Math.max(132/img.naturalWidth,106/img.naturalHeight);
    c.drawImage(img,-size*img.naturalWidth/2,-40-size*img.naturalHeight/2,size*img.naturalWidth,size*img.naturalHeight);c.restore();
    label(c,['防御魔法','素数を数えて…','三日月斬り','適応','寝落ち'][i],0,40,16);
    c.restore();
  });
  box(c,1050,603,178,48,'#31283f');label(c,'ターン終了',1139,634,21);
}
export function panel(canvas){
  const ctx=canvas.getContext('2d'),slots=[];
  return (backdrop,cues,settings,time,vertical,guides)=>{
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(backdrop,0,0);ctx.scale(1.5,1.5);
    for(const [i,cue] of cues.entries()){
      const elapsed=time-cue.start,exit=Math.max(0,time-cue.end);
      if(elapsed<0||exit>235)continue;
      const slot=slots[i%4]??={layer:reactionLayers()};
      const {card,r,seed}=cue.step;
      const x=settings.x+settings.gap*cue.lane+cue.dx,y=settings.y+cue.lane*40+cue.dy;
      if(slot.cue!==cue||slot.vertical!==vertical){
        const {speech,text}=reactionLine(card.bubble,r.text);
        const cry=card.cry==='normal'?undefined:card.cry;
        const shape=shapes[card.bubble][cry?'cry':speech?'speech':'thought'];
        const link=cue.link&&reactionLine(card.bubble,cue.link.r.text).text;
        slot.art=reactionPainter(ctx,[paper],card.bubble,speech,text,ui.fontSize,35,317,slot.layer,
          shape,undefined,ui,seed,{vertical,cry,link,joinDelay:link?cue.joinAt-cue.start:undefined});
        slot.cue=cue;slot.vertical=vertical;
      }
      const art=slot.art;
      if(elapsed<art.wait||exit>art.exitMs)continue;
      ctx.save();ctx.translate(x,y);ctx.scale(settings.scale/100,settings.scale/100);
      ctx.translate(-art.geometry.x,-art.geometry.y);
      art.draw(elapsed,exit);ctx.restore();
    }
    hand(ctx);
    if(guides){
      ctx.strokeStyle='#ffe8ac';ctx.lineWidth=1;ctx.setLineDash([7,5]);
      for(const y of [96,485,settings.y]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(760,y);ctx.stroke()}
      ctx.beginPath();ctx.moveTo(settings.x,100);ctx.lineTo(settings.x,500);ctx.stroke();ctx.setLineDash([]);
    }
  };
}
