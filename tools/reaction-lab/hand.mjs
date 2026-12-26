import {CARD_WIDTH as w,CARD_HEIGHT as h} from '../../src/ui/cardPresentation.ts';
import {CARD_FRAME,CARD_RARITY_FINISH,CARD_ARTWORK} from '../../src/data/cardAppearance.ts';
import {cardArtworkPlacement} from '../../src/models/cardArtworkGeometry.ts';
import {drawCardFrame,drawCardArtwork} from '../../src/ui/cardArtworkCanvas.ts';
import {cardHoverPose} from '../../src/models/cardHover.ts';
import {hoverTop} from './timing.mjs';

// BattleScene.handBasePositions and createEnergyHud, in logical pixels.
const initialCount=5,center=605;
export const energyBox={left:24,top:552,right:156,bottom:648};
function cardX(count,index){
  const span=Math.min((count-1)*132,690);
  return center-span/2+index*span/Math.max(1,count-1);
}
export function handGuard(count){
  const masks=[energyBox];
  if(count>0){
    const first=cardHoverPose(cardX(count,0),count,2,h);
    const last=cardHoverPose(cardX(count,count-1),count,2,h);
    masks.push({left:first.x-first.scale*w/2,right:last.x+last.scale*w/2,
      top:hoverTop(2),bottom:720});
  }
  return {count,masks};
}
export function handChanges(hovers=[]){
  const times=[0,...hovers.map(cue=>cue.end).filter(Number.isFinite)];
  return times.map((at,i)=>({at,...handGuard(initialCount-i)}));
}

export function sampleCard(img,label){
  const res=CARD_FRAME.textureResolution;
  const surface=document.createElement('canvas');
  surface.width=w*res;surface.height=h*res;
  const c=surface.getContext('2d');
  c.scale(res,res);
  const art=CARD_ARTWORK.rubOneOut.prologue;
  const rim=2*CARD_FRAME.rimWidth+CARD_FRAME.decorationWidth;
  drawCardArtwork(c,img,w,h,CARD_FRAME,art,cardArtworkPlacement(art,img.naturalWidth,img.naturalHeight,w-rim,h-rim));
  c.globalCompositeOperation='destination-over';
  drawCardFrame(c,w,h,CARD_FRAME,CARD_RARITY_FINISH.uncommon);
  c.globalCompositeOperation='source-over';
  c.fillStyle='#191426d9';c.fillRect(6,h-106,w-12,100);
  label(c,'0',19,26,19,'center','#ffd67a');
  label(c,'自慰',w/2,27,19);
  label(c,'欲情Lvを1段階上げる。',w/2,h-70,13);
  label(c,'自身に最大EP20%分の',w/2,h-48,13,'center','#ff9bc6');
  label(c,'快感値を与える。',w/2,h-30,13,'center','#ff9bc6');
  return surface;
}

export function handLayout(hovers,time,level){
  const used=hovers.filter(h=>h.end<=time).length;
  const handCount=initialCount-used;
  const cards=[];
  for(let i=0;i<initialCount;i++){
    const cue=hovers[i];
    const age=cue?time-cue.end:-Infinity;
    if(age>300)continue;
    const before=age>=0?i:used;
    const rest=cardX(initialCount-before,i-before);
    const slide=before&&age<0?Math.max(0,1-(time-hovers[before-1].end)/210):0;
    const base=rest+slide*(cardX(initialCount-before+1,i-before-1)-rest);
    const pose=cardHoverPose(base,handCount,level,h);
    const amount=cue?1-(1-Math.max(0,Math.min(1,(time-cue.start)/150)))**3:0;
    const progress=Math.max(0,age/300);
    const restY=660+12*((base-center)/345)**2;
    cards.push({i,x:base+(pose.x-base)*amount+progress*66,y:restY+(pose.y-restY)*amount-progress*120,
      angle:(1-amount)*(base-center)/345*5,scale:(1+(pose.scale-1)*amount)*(1-.33*progress),alpha:1-progress,
      priority:amount+(age>=0?1:0)});
  }
  return cards.sort((a,b)=>a.priority-b.priority);
}

export function drawHand(c,view,time,card,other){
  for(const {i,x,y,angle,scale,alpha} of handLayout(view.track.hovers??[],time,view.level)){
    c.save();c.translate(x,y);c.rotate(angle*Math.PI/180);c.scale(scale,scale);c.globalAlpha=alpha;
    if(view.track.hovers&&i<3)c.drawImage(card,-w/2,-h/2,w,h);
    else other(i);
    c.restore();
  }
}

export function drawCardGuide(c,level,label,{count,masks}){
  c.save();c.strokeStyle='#89daff';c.fillStyle='#89daff12';c.lineWidth=1.5;
  for(const {left,top,right,bottom} of masks){
    c.fillRect(left,top,right-left,bottom-top);
    c.strokeRect(left,top,right-left,bottom-top);
  }
  const card=masks[1];
  if(card){
    label(c,'手札 '+count+'枚・最大ホバー　X '+card.left.toFixed(1)+'　Y '+card.top.toFixed(2),card.right,card.top-8,15,'right','#89daff');
    if(level!==2){
      const y=hoverTop(level);
      c.setLineDash([8,4]);
      c.beginPath();c.moveTo(card.left,y);c.lineTo(card.right,y);c.stroke();
      label(c,'選択中（'+'小中'[level]+'） Y '+y.toFixed(2),card.right,y+17,14,'right','#89daff');
    }
  }
  c.restore();
}
