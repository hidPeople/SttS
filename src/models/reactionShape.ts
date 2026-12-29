import type { ReactionBubble, ReactionCry } from './types';

export type ThoughtDot = { x: number; y: number; radius: number; aspect?: number; delay?: number };
export interface ReactionShape {
  outline?: 'round' | 'cloud' | 'heart';
  width?: number; height?: number; textX?: number; textY?: number;
  cornerX?: number; cornerY?: number; lobes?: number; swell?: number;
  length?: number; tip?: number; upper?: number; lower?: number; curve?: number;
  dots?: ThoughtDot[];
  follow?: number;
  transparency?: number;
  textTransparency?: number;
  fill?: string; edge?: string; ink?: string;
  duration?: number;
}
export type ReactionShapes = Record<ReactionBubble, { speech: ReactionShape; thought: ReactionShape; cry: ReactionShape }>;
export const bounded = (v:number|undefined, min:number, max:number, fallback:number) =>
  Math.max(min,Math.min(max,Number.isFinite(v) ? v! : fallback));

// Mouth offset from a freely placed bubble's center, in painter coordinates.
export type ReactionAim = { right:boolean; x:number; y:number; hidden?:boolean; firstOnly?:boolean };
export type ReactionFormat = { vertical?:boolean; cry?:ReactionCry; link?:string; joinDelay?:number; aim?:ReactionAim;
  automatic?:boolean; light?:boolean };
// Coordinates are local to the reaction strip. The dots precede the body at x=90.
export type ReactionLengths = { thoughtLength?:number; bodyToMiddle?:number; middleToSmall?:number; speechLength?:number };
export type ReactionAppearance = ReactionLengths & { thoughtTransparency?:number; speechTransparency?:number; thoughtTextTransparency?:number; speechTextTransparency?:number; thoughtFollow?:number; speechFollow?:number };
export function reactionAlpha(speech:boolean, shape:ReactionShape={}, defaults:ReactionAppearance={}, text=false) {
  const shared=text ? (speech?defaults.speechTextTransparency:defaults.thoughtTextTransparency) : speech?defaults.speechTransparency:defaults.thoughtTransparency;
  return (100-bounded(text?shape.textTransparency:shape.transparency,0,100,bounded(shared,0,100,0)))/100;
}
export function thoughtDots(i:number, dots?:ThoughtDot[], lengths:ReactionLengths={}) {
  const ratio=bounded(lengths.thoughtLength,50,150,100)/100;
  // Reserve the left animation margin and keep the two automatic dots distinct.
  const middle=bounded(90-bounded(lengths.bodyToMiddle,15,55,26)*ratio,38,75.5,64);
  const small=Math.min(middle-18,middle-bounded(lengths.middleToSmall,12,55,29)*ratio);
  const source:ThoughtDot[]=dots??[{x:small,y:15,radius:i>=6?6.3:6.4},{x:middle,y:5,radius:10.5}];
  return source.slice(0,5).map((d,k)=>{
    const radius=bounded(d.radius,2,15,6);
    return {radius,x:bounded(d.x,radius+13,86-radius,35),y:bounded(d.y,-42,42,0),
      aspect:bounded(d.aspect,.5,1.5,1),delay:bounded(d.delay,0,95,k*100/source.length)};
  });
}

// Shared by the painter, hit testing and the editor. Distances are deltas from
// a text-sized frame. No value here feeds back into the line breaker.
export function reactionGeometry(i:number, speech:boolean, rows:number, font:number, lineWidth:number, input:ReactionShape={}, lengths:ReactionAppearance={}, format:ReactionFormat={}) {
  const vertical=!!format.vertical,cry=format.cry,comic=i>=10;
  const cryIndex=['sharp','twitch','double','loose','lean','waist'].indexOf(cry??'');
  const pairHeight=420;
  const stageHeight=vertical||format.link||comic||cry?pairHeight:240;
  const index=i;
  if(comic)i=2;
  const tired=i>=6;
  const baseW=vertical?Math.max(49,rows*.66*font+(cry||comic?32:25)):tired?Math.max(78,lineWidth/2+39):Math.max(77,lineWidth/2+33);
  const baseH=vertical?Math.max(78,lineWidth/2+(cry||comic||i===9?42:30)):tired?rows*.66*font+27:Math.max(44,font*rows*.66+23);
  const outline=(speech&&input.outline==='cloud'?'round':input.outline)??(i===5?'paper':speech?i===3?'heart':'round':i<2?'cloud':'puff');
  const dw=[5,5,5,24,8,0][i]??0, dh=[speech?2:0,4,0,speech?22:6,0,-3][i]??0;
  const ext=[10,14,5,24,8,0][i]??0;
  const tail=!cry&&speech&&outline!=='paper';
  const heart=outline==='heart';
  const [len,tip]=[[37,20],[33,11],[33,18],[32,9],[34,16],[33,12],[34,13],[],[31,18],[31,12]][i];
  const ranges:Record<string,[number,number]>={};
  function limit(key:string,v:number|undefined,lo:number,hi:number,def:number) {
    ranges[key]=[Math.ceil(lo),Math.max(Math.ceil(lo),Math.floor(hi))];
    return bounded(v,...ranges[key],def);
  }
  const width=limit('width',input.width,-12,Math.min(24,186-baseW-ext),0);
  const height=limit('height',input.height,-10,Math.max(0,Math.min(21,(vertical?170:96)-baseH-dh)),0);
  const a=baseW+width,b=baseH+height,half=a+ext;
  const w=a+(i===0&&!speech?-1:i===3&&!speech?17:dw), h=b+dh;
  const inkH=vertical?lineWidth/2:rows*font*.66,inkW=vertical?rows*font*.66:lineWidth/2;
  const cy=limit('textY',input.textY,Math.max(-15,-(b-inkH-6)),Math.min(15,b-inkH-6),0);
  const cx=limit('textX',input.textX,Math.max(-20,inkW+8-a),Math.min(20,a-inkW-8),0);
  const upper=limit('upper',input.upper,-Math.min(29,h-7),-3,heart?-7:-9);
  const lower=limit('lower',input.lower,3,Math.min(29,h-7),heart?16:14);
  const length=limit('length',input.length,12,Math.min(60,226-w),len+bounded(lengths.speechLength,12,60,34)-34);
  const lift=limit('tip',input.tip,-Math.min(39,h-3),Math.min(39,h-3),tip);
  const originalTail=length===len&&lift===tip&&upper===(heart?-7:-9)&&lower===(heart?16:14)&&!input.curve;
  const curve=limit('curve',input.curve,-Math.min(8,(lower-upper)/3),Math.min(8,(lower-upper)/3),0);
  const [rx,ry]=[ [w,h],[b*.88,b*.76],[b*.9,b*.87],[24,24],[24,24],[12,12],[w,h],[],[w*.78,h],[21,17] ][i];
  const cornerX=limit('cornerX',input.cornerX,0,100,100*Math.min(1,rx/w));
  const cornerY=limit('cornerY',input.cornerY,0,100,100*Math.min(1,ry/h));
  const lobes=Math.round(limit('lobes',input.lobes,8,22,i===0&&rows>1?14:12-(i===0?1:0)));
  const swell=limit('swell',input.swell,3,outline==='cloud'?Math.min(18,lobes+4):22,[12,12,15,16,13,12,11,9,14,10][i]);
  const duration=limit('duration',input.duration,100,2500,comic?([1,3,5,6,8].includes(index-10)?310:205):[330,335,395,550,330,450][i]??1190);
  const dotStroke=1.9;
  const strokeWidth=[2,3.5,3,3.5,4.5,1,2,0,8,4.5][i];
  const pairX=vertical?-w*1.65:w*.6,pairY=vertical?h*.36:h*1.6;
  const joinX=format.link?pairX:0,joinY=format.link?pairY:0;
  const tailRight=!!format.aim?.right&&!cry;
  const tailSecond=!!format.link&&!format.aim?.firstOnly&&vertical!==tailRight;
  return {tailRight,tailSecond,joinDelay:format.joinDelay??445,vertical,cry,cryIndex,comic,stageHeight,joinX,joinY,seed:0,second:undefined as string[]|undefined,bodyAlpha:reactionAlpha(speech,input,lengths),textAlpha:reactionAlpha(speech,input,lengths,true),style:index,strokeWidth,dotStroke,speech,a,b,w,h,half,width,height,outline,tail,originalTail,upper,lower,length,tip:lift,curve,cornerX,cornerY,lobes,swell,
    pairX,pairY,pairHeight,automatic:!!format.automatic,light:!!format.light,
    textX:cx,textY:cy,duration,ranges,dots:cry?[]:thoughtDots(i,input.dots,lengths),input};
}
export type BubbleGeometry = ReturnType<typeof reactionGeometry>;

type Point = {x:number; y:number};
export type ReactionTarget = {boundary:number; mouth?:Point};
export type ReactionView = ReactionTarget & ReactionAppearance & {
  top?: number; enemyLimit?:boolean; enemyLeft?:number;
  left:number; right:number; bottom:number; touchGap:number; thoughtFollow:number; speechFollow:number;
};
type Layout = BubbleGeometry & Point & {scale:number; font:number};

// Apply after text layout. Tail placement must not affect the fitted size or
// line breaks, including when the same frame is rebuilt without a tail.
export function aimFreeReaction(g:Layout,aim:ReactionAim,defaults:ReactionAppearance){
  if(aim.hidden){g.tail=false;g.dots=[];return}
  if(g.cry||g.speech&&!g.tail)return;
  const side=g.tailRight?1:-1, offset=g.tailSecond ? .5 : -.5;
  const weight=bounded(g.input.follow??(g.speech?defaults.speechFollow:defaults.thoughtFollow),0,100,0)/100;
  const anchorX=(g.joinX*offset+side*g.w)*g.scale;
  const anchorY=g.joinY*offset*g.scale;
  const dx=Math.max(1,side*(aim.x-anchorX));
  const dy=aim.y-anchorY;
  if(g.tail){
    const mid=(g.upper+g.lower)/2;
    const slope=bounded((dy-mid*g.scale)/dx,-1.65,1.65,0);
    const reach=Math.min(g.length,90/Math.max(.01,Math.abs(slope)));
    g.length+=(reach-g.length)*weight;
    g.tip+=(mid+reach*slope-g.tip)*weight;
    if(weight)g.originalTail=false;
  }else{
    const slope=bounded(dy/dx,-1.35,1.35,0);
    for(const d of g.dots){
      const distance=90-d.x;
      d.x=g.x+anchorX+side*distance;
      d.y=anchorY+d.y*(1-weight)+distance*slope*weight;
    }
  }
}

// The texture includes transparent room for the entrance animation. Position
// the resting outline, keeping the original text layout and bottom anchor.
export function reactionPlacement(left:number,right:number,boundary:number,gap=4,inset=0,end=Infinity,limit=right) {
  const start=left-90;
  const width=Math.max(1,right-start);
  const edge=boundary>0?Math.max(0,boundary+gap):start+inset;
  const span=Math.max(1,Math.min(width,end)-inset);
  const scale=bounded((limit-edge)/span,0,1,1);
  return {x:edge-inset*scale,width,scale,edge,limit};
}

// The entrance renderer limits wide designs at the right-hand edge, even at rest.
export function reactionStretch(half:number,margin:number,x:number,s:number){
  return (400-x)/((half+margin)*s);
}

// Aim in the final screen coordinate system, including both stages of scaling.
// Each dot follows the same ray by its own distance from the body. Preserve
// horizontal reach for ordinary angles, shortening it only at steep angles.
export function placeReaction(g:Layout,view:ReactionView) {
  const {stageHeight}=g;
  const {left,right,boundary,mouth,bottom,touchGap}=view;
  // Keep line breaking and the unscaled silhouette tied to the log layout.
  const limit=view.enemyLimit && view.enemyLeft!=null ? view.enemyLeft : right;
  const weight=bounded(g.input.follow??(g.speech?view.speechFollow:view.thoughtFollow),0,100,0)/100;
  const amount=mouth&&(g.tail||!g.speech&&g.dots.length)?weight:0;
  const s=g.scale,angle=g.style===5?-.048:0;
  const margin=g.style===1?38:g.style===4?22:16;
  const stretch=g.style>=6?1:Math.min(1,reactionStretch(g.half,margin,g.x,s));
  const sx=s*stretch, cx=g.x-(1-stretch)*(g.speech?g.half+26:g.half*(g.style===4?1:.62))*s;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const axis=(g.upper+g.lower)/2;
  // Vertical writing starts at the right. Attach the tail to the left lobe in both layouts.
  const tailX=cx-Math.abs(g.joinX)*sx/2, tailY=g.y+(g.vertical?1:-1)*g.joinY*s/2;
  const root=g.tail?{x:tailX-(cos*g.w+sin*axis)*sx,y:tailY+(cos*axis-sin*g.w)*s}:{x:90,y:tailY};
  const stroke=g.strokeWidth*sx;
  const pad=(g.cry==='lean'?g.w*.16:g.outline==='cloud'||g.outline==='puff'?g.swell:g.outline==='paper'?g.h*.05:0)*sx;
  const far=cx+(g.w+Math.abs(g.joinX)/2)*sx+Math.max(pad+stroke,(g.style===1?29:10)*sx);
  const original={length:g.length,tip:g.tip,dots:g.dots};
  function position() {
    let inset=cx-(g.w+Math.abs(g.joinX)/2)*sx-pad-stroke;
    if(g.tail)inset=Math.min(inset,tailX-((g.w+g.length)*cos+g.tip*sin)*sx-stroke);
    if(!g.speech)for(const d of g.dots)inset=Math.min(inset,d.x-d.radius-g.dotStroke/2);
    const pose=reactionPlacement(left,right,boundary,touchGap,Math.max(0,inset),far,limit);
    if(g.vertical||g.joinY){
      const height=stageHeight-g.y+(g.h*(g.cry||g.comic?1.22:1)+Math.abs(g.joinY)/2+g.swell+6)*s;
      pose.scale=Math.min(pose.scale,Math.max(0,bottom-(view.top??87))/height);
      pose.x=pose.edge-Math.max(0,inset)*pose.scale;
    }
    return pose;
  }
  let pose=position();
  if(amount&&mouth){
    // Shortening changes the left edge and thus the fitted scale. Resolve this
    // small feedback only on placement changes, never during the animation.
    for(let i=0;i<12&&pose.scale>0;i++){
      const dx=(mouth.x-pose.x)/pose.scale-root.x;
      const dy=(mouth.y-bottom)/pose.scale+stageHeight-root.y;
      if(dx>=0)break;
      if(g.tail){
        const slope=(dy*cos-dx/stretch*sin)/Math.max(.001,-dx/stretch*cos-dy*sin);
        const length=Math.min(original.length,Math.min(94,(tailY-8)/s,(stageHeight-8-tailY)/s)/Math.max(.001,Math.abs(slope)));
        g.length=original.length+(length-original.length)*amount;
        g.tip=original.tip+(axis+length*slope-original.tip)*amount;
        g.originalTail=false;
      }else{
        const slope=dy/-dx;
        const farthest=Math.max(...original.dots.map(d=>90-d.x));
        const room=Math.max(0,(dy<0?tailY:stageHeight-tailY)-26);
        const ratio=Math.min(1,room/Math.max(.001,farthest*Math.abs(slope)));
        g.dots=original.dots.map(d=>{
          const reach=(90-d.x)*ratio;
          return {...d,x:d.x+(90-reach-d.x)*amount,y:d.y+(reach*slope-d.y)*amount};
        });
      }
      const prev=pose;
      pose=position();
      if(Math.abs(prev.x-pose.x)+Math.abs(prev.scale-pose.scale)*240<.001)break;
    }
  }
  const y=bottom-stageHeight*pose.scale;
  const screen=(x:number,dy:number)=>({x:pose.x+x*pose.scale,y:y+dy*pose.scale});
  const tip=g.tail?screen(tailX-((g.w+g.length)*cos+g.tip*sin)*sx,tailY+(g.tip*cos-(g.w+g.length)*sin)*s):undefined;
  return {...pose,y,root:screen(root.x,root.y),tip,font:g.font*s*pose.scale,follow:amount*100,
    clip:pose.scale>0?Math.max(0,(Math.min(boundary,pose.edge)-pose.x)/pose.scale):0};
}
