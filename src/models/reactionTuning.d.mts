import type { Placement } from './reactionPlacement.mjs';
export function canJoin(s:Placement, elapsed:number, behind:boolean, previous?:number|null, current?:number|null):boolean;
export function batchDelay(s:Placement, elapsed:number):number;
export function lightArt(s:Placement, flash:number|null, initial:boolean, behind:boolean):boolean;
export function settleMs(s:Placement, behind:boolean, single:boolean, duration:number):number;
export function frameMs(s:Placement, behind:boolean, age:number):number;
