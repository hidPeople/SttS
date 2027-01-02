export type Tile = {
  id:string; d:number; i:number; kind:'start'|'battle'|'boss'|'rest'|'trap'|'gate'|'event'|'exit';
  edges:{to:string;trap?:string}[]; parents:string[]; threat?:number; trap?:string; gate?:string;
  event?:string; mayFight?:boolean; team?:string[]; camp?:boolean;
};
export type Graph = {entryRisk?:number;seed:string;depth:number;side:string|null;nodes:Record<string,Tile>;rows:Tile[][]};
export function generate(config:object,seed:string,side?:string,entryRisk?:number):Graph;
export function riskAt(config:object,d:number):number;
export function random(seed:string):()=>number;
export function pick<T>(rng:()=>number,items:T[]):T;
export function visible(n:Tile,d:number,config:object):Record<string,boolean>;

export function stageMaps(c:object,seed:string,events:object):Record<string,Graph>;
