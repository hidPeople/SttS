import type {Graph, Tile} from './graph.mjs';
export function encounters(maps:Record<string,Graph>,s:object,game:object):{
  opponents:(n:Tile)=>string[]; guaranteed:(n:Tile,state?:object)=>string[];
};
