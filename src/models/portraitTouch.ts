import type { CharacterPortraitPlacement, PortraitPoint } from './types';

export type PortraitTouchTarget = 'sigil' | 'M' | 'B' | 'C' | 'V' | 'A' | 'head';
export type PortraitTouchCircleTarget = Exclude<PortraitTouchTarget, 'head'>;
export type PortraitTouchBOrigin = 'B1' | 'B2';

export interface PortraitTouchHit {
  target: PortraitTouchTarget;
  bOrigin?: PortraitTouchBOrigin;
}

export interface PortraitTouchCandidate extends PortraitPoint {
  target: PortraitTouchCircleTarget;
  bOrigin?: PortraitTouchBOrigin;
}

const PRIORITY: readonly PortraitTouchTarget[] = ['sigil', 'M', 'B', 'C', 'V', 'A', 'head'];

export function touchCircles(placement: CharacterPortraitPlacement, world: (p:PortraitPoint)=>PortraitPoint) {
  const points=placement.epPoints, result:PortraitTouchCandidate[]=[];
  if(!points)return result;
  if(placement.sigilPoint)result.push({target:'sigil',...world(placement.sigilPoint)});
  for(const target of ['M','C','V','A'] as const){
    if(points[target])result.push({target,...world(points[target]!)});
  }
  if(points.B1||points.B2){
    for(const bOrigin of ['B1','B2'] as const)if(points[bOrigin])result.push({target:'B',bOrigin,...world(points[bOrigin]!)});
  }else if(points.B)result.push({target:'B',...world(points.B)});
  return result;
}

// Head touches use opaque pixels above the mouth. Keep only the normalized
// right edge, never the pixel buffer. Alias portraits share the source.
const heads=new WeakMap<object,Map<string,number>>();
function headRight(image:CanvasImageSource & {width:number;height:number}, mouth:number, flip:boolean) {
  let cache=heads.get(image);
  if(!cache)heads.set(image,cache=new Map());
  const w=image.width,h=Math.min(image.height,Math.ceil(mouth*image.height));
  if(!w||h<=0)return 0;
  const key=h+':'+flip;
  if(cache.has(key))return cache.get(key)!;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.drawImage(image,0,0,w,h,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  let right=0;
  for(let y=0;y<h;y++)for(let x=w-1;x>=right;x--){
    if(pixels[(y*w+(flip?w-1-x:x))*4+3]>8){right=x+1;break;}
  }
  canvas.width=canvas.height=0;
  cache.set(key,right/w);return right/w;
}

export function touchRight(circles:PortraitTouchCandidate[],radii:Readonly<Record<PortraitTouchCircleTarget,number>>,
  placement:CharacterPortraitPlacement,world:(p:PortraitPoint)=>PortraitPoint,
  image?:CanvasImageSource & {width:number;height:number},flip=false) {
  let right=0;
  for(const point of circles)right=Math.max(right,point.x+Math.max(0,radii[point.target]));
  const mouth=placement.epPoints?.M;
  if(mouth&&image){
    const u=headRight(image,mouth.y,flip);
    if(u>0)for(const y of [0,mouth.y])right=Math.max(right,world({x:flip?1-u:u,y}).x);
  }
  return right;
}

/** Select the closest configured point; exact ties use the documented body-part priority. */
export function resolvePortraitTouch(
  pointer: PortraitPoint,
  candidates: readonly PortraitTouchCandidate[],
  radii: Readonly<Record<PortraitTouchCircleTarget, number>>,
  headEligible: boolean,
): PortraitTouchHit | undefined {
  const matches = candidates
    .map((candidate) => ({ candidate, distance: (pointer.x - candidate.x) ** 2 + (pointer.y - candidate.y) ** 2 }))
    .filter(({ candidate, distance }) => distance <= Math.max(0, radii[candidate.target]) ** 2)
    .sort((left, right) => left.distance - right.distance
      || PRIORITY.indexOf(left.candidate.target) - PRIORITY.indexOf(right.candidate.target));
  const match = matches[0]?.candidate;
  return match
    ? { target: match.target, ...(match.bOrigin ? { bOrigin: match.bOrigin } : {}) }
    : (headEligible ? { target: 'head' } : undefined);
}
