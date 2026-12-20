import type { ReactionBubble } from './types';

export type ThoughtDot = { x: number; y: number; radius: number; aspect?: number; delay?: number };
export interface ReactionShape {
  outline?: 'round' | 'cloud' | 'heart';
  width?: number; height?: number; textX?: number; textY?: number;
  cornerX?: number; cornerY?: number; lobes?: number; swell?: number;
  length?: number; tip?: number; upper?: number; lower?: number; curve?: number;
  dots?: ThoughtDot[];
  fill?: string; edge?: string; ink?: string;
  duration?: number;
}
export type ReactionShapes = Record<ReactionBubble, { speech: ReactionShape; thought: ReactionShape }>;
export const bounded = (v:number|undefined, min:number, max:number, fallback:number) =>
  Math.max(min,Math.min(max,Number.isFinite(v) ? v! : fallback));

// Coordinates are local to the 240px reaction strip. The dots precede the body at x=90.
export function thoughtDots(i:number, dots?:ThoughtDot[]) {
  const source:ThoughtDot[]=dots??[{x:35,y:15,radius:i>=6?6.3:6.4},{x:64,y:5,radius:10.5}];
  return source.slice(0,5).map((d,k)=>{
    const radius=bounded(d.radius,2,15,6);
    return {radius,x:bounded(d.x,radius+13,86-radius,35),y:bounded(d.y,-42,42,0),
      aspect:bounded(d.aspect,.5,1.5,1),delay:bounded(d.delay,0,95,k*100/source.length)};
  });
}

// Shared by the painter, hit testing and the editor. Distances are deltas from
// a text-sized frame. No value here feeds back into the line breaker.
export function reactionGeometry(i:number, speech:boolean, rows:number, font:number, lineWidth:number, input:ReactionShape={}) {
  const tired=i>=6;
  const baseW=tired?Math.max(78,lineWidth/2+39):Math.max(77,lineWidth/2+33);
  const baseH=tired?rows*.66*font+27:Math.max(44,font*rows*.66+23);
  const outline=(speech&&input.outline==='cloud'?'round':input.outline)??(i===5?'paper':speech?i===3?'heart':'round':i<2?'cloud':'puff');
  const dw=[5,5,5,24,8,0][i]??0, dh=[speech?2:0,4,0,speech?22:6,0,-3][i]??0;
  const ext=[10,14,5,24,8,0][i]??0;
  const tail=speech&&outline!=='paper';
  const heart=outline==='heart';
  const [len,tip]=[[37,20],[33,11],[33,18],[32,9],[34,16],[33,12],[34,13],[],[31,18],[31,12]][i];
  const ranges:Record<string,[number,number]>={};
  function limit(key:string,v:number|undefined,lo:number,hi:number,def:number) {
    ranges[key]=[Math.ceil(lo),Math.max(Math.ceil(lo),Math.floor(hi))];
    return bounded(v,...ranges[key],def);
  }
  const width=limit('width',input.width,-12,Math.min(24,186-baseW-ext),0);
  const height=limit('height',input.height,-10,Math.max(0,Math.min(21,96-baseH-dh)),0);
  const a=baseW+width,b=baseH+height,half=a+ext;
  const w=a+(i===0&&!speech?-1:i===3&&!speech?17:dw), h=b+dh;
  const cy=limit('textY',input.textY,Math.max(-15,-(b-rows*font*.66-6)),Math.min(15,b-rows*font*.66-6),0);
  const cx=limit('textX',input.textX,Math.max(-20,lineWidth/2+8-a),Math.min(20,a-lineWidth/2-8),0);
  const upper=limit('upper',input.upper,-Math.min(29,h-7),-3,heart?-7:-9);
  const lower=limit('lower',input.lower,3,Math.min(29,h-7),heart?16:14);
  const length=limit('length',input.length,12,Math.min(60,226-w),len);
  const lift=limit('tip',input.tip,-Math.min(39,h-3),Math.min(39,h-3),tip);
  const originalTail=length===len&&lift===tip&&upper===(heart?-7:-9)&&lower===(heart?16:14)&&!input.curve;
  const curve=limit('curve',input.curve,-Math.min(8,(lower-upper)/3),Math.min(8,(lower-upper)/3),0);
  const [rx,ry]=[ [w,h],[b*.88,b*.76],[b*.9,b*.87],[24,24],[24,24],[12,12],[w,h],[],[w*.78,h],[21,17] ][i];
  const cornerX=limit('cornerX',input.cornerX,0,100,100*Math.min(1,rx/w));
  const cornerY=limit('cornerY',input.cornerY,0,100,100*Math.min(1,ry/h));
  const lobes=Math.round(limit('lobes',input.lobes,8,22,i===0&&rows>1?14:12-(i===0?1:0)));
  const swell=limit('swell',input.swell,3,outline==='cloud'?Math.min(18,lobes+4):22,[12,12,15,16,13,12,11,9,14,10][i]);
  const duration=limit('duration',input.duration,100,2500,[330,335,395,550,330,450][i]??1190);
  return {a,b,w,h,half,width,height,outline,tail,originalTail,upper,lower,length,tip:lift,curve,cornerX,cornerY,lobes,swell,
    textX:cx,textY:cy,duration,ranges,dots:thoughtDots(i,input.dots),input};
}
export type BubbleGeometry = ReturnType<typeof reactionGeometry>;

// Keep the full canvas, including entrance overshoot and shadows, outside touch regions.
export function reactionPlacement(left:number,right:number,boundary:number) {
  const start=left-90;
  const width=Math.max(1,right-start);
  const x=Math.max(start,Math.ceil(boundary)+4);
  return {x,width,scale:Math.max(0,Math.min(1,(right-x)/width))};
}
