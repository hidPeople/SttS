import type settings from '../data/reactionPlacement.json';
import type { ReactionAim } from './reactionShape';
import type { JoinChance } from './quoteReaction';

export type Point = { x:number; y:number };
export type Box = { left:number; right:number; top:number; bottom:number };
type Ellipse = Point & { rx:number; ry:number; angle:number; cos:number; sin:number };
export type Guard = { face:Point; ellipse:Ellipse; split:Ellipse[]; vac:Ellipse };
export type Placement = typeof settings.placement & { logBox?:Box; intersectBody?:boolean };
export type Size = { w:number; h:number; lobes:number[][]; centers:number[][]; lobe:{w:number;h:number} };
export type Path = { at:number; point:Point|null }[];
type Step = {seed:number; f:{flash:number|null}};
type Cue = {step:Step; link?:Step; behind:boolean};
export function enclosingEllipse(points:Point[]):Ellipse;
export function writingPlacement(s:Placement,vertical:boolean):Placement;
export function measure(g:{w:number;h:number;scale:number;joinX:number;joinY:number},s:Placement):Size;
export function rect(p:Point,w:number,h:number):Box;
export type JoinHint = {anchor:true} | {chance:JoinChance; pair?:Size};
export function pick(cue:Cue,size:Size,guards:Guard[],s:Placement,others:Box[],prior:Point|null,exclude:Box|null,masks:Box[],hint?:JoinHint):Point|null;
export function positionAt(path:Path,time:number,duration:number):Point|undefined;
export function speakerPlan(path:Path,poses:{at:number;guard:Guard}[],duration:number,scale:number,visibleAt:number):{aim:ReactionAim;hideAt:number}|undefined;

export function hoverBounds(art:unknown):Box|null;
