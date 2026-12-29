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

// Only the configured circles anchor the bubble. Head hit testing is independent.
export function touchRight(circles:PortraitTouchCandidate[],radii:Readonly<Record<PortraitTouchCircleTarget,number>>) {
  let right=0;
  for(const point of circles)right=Math.max(right,point.x+Math.max(0,radii[point.target]));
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
