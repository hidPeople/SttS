import type { CharacterPortraitPlacement, PortraitPoint, EpDamagePart } from './types';
import { DEFAULT_PORTRAIT_EP_POINTS as defaults } from '../data/characterPortraits';
import { PLAYER_STATUS_HUD_LAYOUT as hud } from '../data/ui';
import { PLAYER_PORTRAIT } from '../data/player';
import { enclosingEllipse } from './reactionPlacement.mjs';
import { touchCircles, touchRight } from './portraitTouch';
import { PORTRAIT_TOUCH } from '../data/portraitTouch';
import { cardHoverPose } from './cardHover';

export const energyBox={left:24,top:552,right:156,bottom:648};
export const handCenter=605;
export const handGap=132;
export const handMaxSpan=690;
export function cardX(count:number,index:number){
  const span=Math.min((count-1)*handGap,handMaxSpan);
  return handCenter-span/2+index*span/Math.max(1,count-1);
}
export function handMasks(count:number,w:number,h:number){
  const masks=[energyBox];
  if(count>0){
    const first=cardHoverPose(cardX(count,0),count,2,h);
    const last=cardHoverPose(cardX(count,count-1),count,2,h);
    masks.push({left:first.x-first.scale*w/2,right:last.x+last.scale*w/2,
      top:first.y-first.scale*h/2,bottom:720});
  }
  return masks;
}

export function portraitBox(p:CharacterPortraitPlacement,img:{naturalWidth:number;naturalHeight:number}){
  const scale=PLAYER_PORTRAIT.battleScale;
  const height=p.displayHeight*scale,width=height*img.naturalWidth/img.naturalHeight;
  const top=hud.y+hud.iconSize/2;
  const x=145+(p.offsetX??0)*scale-width/2,y=top+(p.offsetY??0)*scale;
  const world=(point:PortraitPoint)=>({x:x+point.x*width,y:y+point.y*height});
  const circles=touchCircles(p,world);
  // Do not introduce a distant default point for a missing member of a
  // partially specified group. Unconfigured groups keep their fallback.
  const group=(keys:EpDamagePart[])=>{
    const points=circles.filter(c=>keys.some(key=>key===c.target));
    return points.length?points:keys.map(key=>({x:defaults[key].x*290,y:top+defaults[key].y*(720-top)}));
  };
  const [face]=group(['M']);
  const chest=group(['B']);
  const lower=group(['C','V','A']);
  const parts=[face,...chest,...lower];
  const target={boundary:touchRight(circles,PORTRAIT_TOUCH.radii),mouth:circles.find(c=>c.target==='M')};
  const split=[enclosingEllipse([face,...chest]),enclosingEllipse([...chest,...lower])];
  const vac=enclosingEllipse(lower);
  return {x,y,width,height,img,target,guard:{face,parts,ellipse:enclosingEllipse(parts),split,vac}};
}
