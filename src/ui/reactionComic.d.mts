import type { BubbleGeometry } from '../models/reactionShape';
import type * as Decor from './reactionDecor';
export function reactionCells(line: string, vertical: boolean): number;
export function write(c: Decor.Ctx, rows: string[], size: number, ink: string, vertical: boolean, font: string, heavy?: boolean, classic?: boolean): void;
export function comicOutline(id: number,w: number,h: number,seed: number,vertical: boolean): Path2D;
export function hasUpperLobe(path: Path2D): boolean;
export function prepareComic(i: number,g: BubbleGeometry & {font:number}, rows:string[], secondRows:string[]|undefined,seed:number,
    helpers: Pick<typeof Decor,'surface'|'paint'|'pen'|'spot'> & {spiral: (c:Decor.Ctx,x:number,y:number,r:number,sign:number)=>void; GAME_FONT:string}):
    {draw(c:Decor.Ctx,ms:number,skin:boolean,alpha:number):void; font:number; paper:string; outer:string; lip:string};
