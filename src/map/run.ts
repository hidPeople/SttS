import { CARD_DEFINITIONS } from '../data/cards';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { MAP_STAGES, MAP_EVENTS, MAP_TRAPS, MAP_SIDES, type MapStage } from '../data/map';
import { ENCOUNTER_RULES, ENEMY_DEFINITIONS } from '../data/enemies';
import { localize, SETTINGS_STATE } from '../models/localization';
import type { Encounter } from '../models/encounter';
import { random, stageMaps, type Graph, type Tile } from './graph.mjs';
import { encounters } from './forecast.mjs';

type Phase = 'move'|'gate'|'rest'|'calm'|'purge'|'event'|'fight'|'battle'|'clear';
type Departure = {key:string;path:string[];previous?:Encounter;visited:Record<string,boolean>;phase:'move'};
export interface Journey {
  seed:string;
  graphs:Record<string,Omit<Graph,'nodes'>>;
  key:string;
  path:string[];
  parent?:string[];
  previous?:Encounter;
  initialPrevious?:Encounter;
  visited:Record<string,boolean>;
  history:Departure[];
  phase:Phase;
  restClimaxes?:number;
  calmCount?:number;
  campUsed?:('sleep'|'calm'|'purge'|'deck')[];
  offer?:{choice:number;ids:string[]};
  purgeTarget?:import('../models/types').StatusEffect;
  inheritance?:boolean;
  cycle:number;
}
export function mapConfig(stage:MapStage) {
  const names = SETTINGS_STATE.language === 'en' ? {start:'Start',battle:'Battle',event:'Event',trap:'Trap',rest:'Rest',boss:'Boss',gate:'Side path',exit:'Exit',hidden:'?'} : undefined;
  const traps=Object.fromEntries(stage.trapPool.map(k=>[k,{...MAP_TRAPS[k],name:localize(MAP_TRAPS[k].name)}]));
  const sides=Object.fromEntries(stage.sidePool.map(k=>[k,{...MAP_SIDES[k],name:localize(MAP_SIDES[k].name)}]));
  return {...stage,names,traps,sides};
}
export function newJourney(stage:number,seed=String(Math.random()),legacyDepth=0,previous?:Encounter):Journey {
  const c=mapConfig(MAP_STAGES[stage]);
  const graphs:Journey['graphs']={};
  for(const [key,{nodes,...g}] of Object.entries(stageMaps(c,seed,MAP_EVENTS))) graphs[key]=g;
  const main=graphs.main;
  const j:Journey={seed,graphs,key:'main',path:['0-0'],history:[],visited:{},phase:'move',cycle:0,previous,initialPrevious:previous};
  for(let i=0;i<Math.min(legacyDepth,main.depth-1);i++){
    const n=here(j);
    j.path.push(n.edges[0].to);
    j.visited[here(j).id]=true;
  }
  if(legacyDepth>=main.depth-1)j.phase='rest';
  return j;
}
export function here(j:Journey):Tile {
  return j.graphs[j.key].rows[j.path.length-1].find(n=>n.id===j.path[j.path.length-1])!;
}
export function isJourney(value:unknown):value is Journey {
  const j=value as Journey;
  try {
    const validTeam=(team?:Encounter)=>!team||Number.isInteger(team.threat)&&Array.isArray(team.ids)&&team.ids.every(id=>Object.prototype.hasOwnProperty.call(ENEMY_DEFINITIONS,id));
    if(!j || !Number.isInteger(j.cycle)||j.cycle<0||!validTeam(j.previous)||!validTeam(j.initialPrevious)|| typeof j.seed!=='string'|| !Array.isArray(j.history)|| !j.visited ||
      !['move','gate','rest','calm','purge','event','fight','battle','clear'].includes(j.phase))return false;
    if(!j.graphs.main || !Object.prototype.hasOwnProperty.call(j.graphs,j.key))return false;
    for(const [key,g] of Object.entries(j.graphs)){
      if(key!=='main'&&(!Object.prototype.hasOwnProperty.call(MAP_SIDES,key)||g.side!==key))return false;
      if(!Number.isInteger(g.depth)||g.depth<2||typeof g.seed!=='string'||g.rows.length!==g.depth+1||g.rows[0][0].id!=='0-0')return false;
      for(const [d,row] of g.rows.entries())for(const n of row){
        if(!['start','battle','rest','boss','gate','event','trap','exit'].includes(n.kind)||
          !Number.isInteger(n.i)||row[n.i]!==n||n.d!==d||n.id!==d+'-'+n.i||!Array.isArray(n.parents)||!Array.isArray(n.edges)||
          (d<g.depth&&!n.edges.length)||(d>0&&!n.parents.length)||
          n.parents.some(id=>!g.rows[d-1]?.some(m=>m.id===id&&m.edges.some(e=>e.to===n.id)))||
          n.edges.some(e=>!g.rows[d+1]?.some(m=>m.id===e.to&&m.parents.includes(n.id))||e.trap&&!Object.prototype.hasOwnProperty.call(MAP_TRAPS,e.trap))||
          n.gate&&(key!=='main'||n.gate==='main'||!Object.prototype.hasOwnProperty.call(j.graphs,n.gate))||n.trap&&!Object.prototype.hasOwnProperty.call(MAP_TRAPS,n.trap)||
          n.team&&(!Array.isArray(n.team)||!n.team.length||n.team.length>3||n.team.some(id=>!Object.prototype.hasOwnProperty.call(ENEMY_DEFINITIONS,id)))||
          n.kind==='event'&&(!n.event||!Object.prototype.hasOwnProperty.call(MAP_EVENTS,n.event)))return false;
      }
    }
    const pathOk=(key:string,path:string[])=>path.length>0&&path.every((id,d)=>j.graphs[key].rows[d].some(n=>n.id===id&&(!d||n.parents.includes(path[d-1]))));
    const n=here(j);
    if(j.campUsed&&(!n.camp||!Array.isArray(j.campUsed)||j.campUsed.some(id=>!['sleep','calm','purge','deck'].includes(id))))return false;
    if(j.offer && (j.phase!=='event'||!n.event||!MAP_EVENTS[n.event].choices[j.offer.choice]?.chooseCard||
      !Array.isArray(j.offer.ids)||!j.offer.ids.length||j.offer.ids.length>3||new Set(j.offer.ids).size!==j.offer.ids.length||
      !j.offer.ids.every(id=>Object.prototype.hasOwnProperty.call(CARD_DEFINITIONS,id))))return false;
    if(j.calmCount!==undefined&&(j.phase!=='calm'||!Number.isSafeInteger(j.calmCount)||j.calmCount<0))return false;
    if(j.restClimaxes!==undefined&&(j.phase!=='purge'||!Number.isSafeInteger(j.restClimaxes)||j.restClimaxes<0))return false;
    if(j.purgeTarget!==undefined&&(j.phase!=='purge'||!/^Infested[VA]_/.test(j.purgeTarget)||!STATUS_DESCRIPTIONS[j.purgeTarget]))return false;
    if(['rest','purge','calm'].includes(j.phase)&&n.kind!=='rest'||j.phase==='clear'&&!mainBoss(j))return false;
    if(['fight','battle'].includes(j.phase)&&!(n.kind==='boss'||n.kind==='battle'&&j.previous||n.kind==='event'&&n.mayFight))return false;
    return pathOk(j.key,j.path)&&(j.key==='main'||!!j.parent&&pathOk('main',j.parent))&&
      j.history.every(s=>s.visited&&validTeam(s.previous)&&pathOk(s.key,s.path))&&(!['gate','event'].includes(j.phase)||!!(j.phase==='gate'?here(j).gate:here(j).event));
  } catch {return false;}
}
export function projection(j:Journey,stage:number) {
  const maps:Record<string,Graph>={};
  for(const [key,g] of Object.entries(j.graphs))maps[key]={...g,nodes:Object.fromEntries(g.rows.flat().map(n=>[n.id,n]))};
  const s={...j,log:[]};
  const {boss,sideBoss}=MAP_STAGES[stage];
  return {maps,s,history:j.history,here:()=>here(j),...encounters(maps,s,{enemies:Object.values(ENEMY_DEFINITIONS),stage,rules:ENCOUNTER_RULES,boss,sideBoss,sides:MAP_SIDES})};
}
export function offerCards(j:Journey,choice:number){
  if(j.phase!=='event'||j.offer)return;
  const n=here(j),opt=MAP_EVENTS[n.event!].choices[choice].chooseCard;
  if(!opt)return;
  const rng=random(j.graphs[j.key].seed+'/cards/'+n.id+'/'+choice);
  const pool=Object.values(CARD_DEFINITIONS).filter(card=>card.categories.includes(opt.category)&&card.rarity!=='starter'&&card.rarity!=='event');
  const ids:string[]=[];
  while(pool.length&&ids.length<opt.count)ids.push(pool.splice(Math.floor(rng()*pool.length),1)[0].id);
  if(ids.length)j.offer={choice,ids};
}
export function resolveTile(j:Journey) {
  delete j.offer;
  delete j.purgeTarget;
  delete j.restClimaxes;
  delete j.calmCount;
  j.phase=here(j).gate&&!j.visited[here(j).id]?'gate':'move';
}
export function advance(j:Journey,id:string) {
  if(j.phase!=='move'||!here(j).edges.some(e=>e.to===id))throw new Error('Invalid map exit');
  j.history.push({key:j.key,phase:'move',path:[...j.path],previous:j.previous,visited:{...j.visited}});
  j.path.push(id);
  const n=here(j);
  j.phase=n.kind==='rest'?'rest':n.kind==='event'?'event':n.kind==='boss'||n.kind==='battle'?'fight':'move';
  if(j.phase==='move')resolveTile(j);
}
export function gate(j:Journey,enter:boolean) {
  if(j.phase!=='gate')return;
  const n=here(j);
  j.visited[n.id]=true;
  if(enter){j.parent=j.path;j.path=['0-0'];j.key=n.gate!;}
  j.phase='move';
}
export function leaveSide(j:Journey) {
  if(!j.parent)return;
  delete j.campUsed;
  j.key='main'; j.path=j.parent; delete j.parent; j.phase='move';
}
export function mapRewardPolicy(j?:Journey){
  if(!j||j.phase!=='battle'||j.key==='main'||here(j).kind==='event')return;
  const zone=MAP_SIDES[j.key];
  return zone.finalRare&&here(j).kind==='boss'?'rare':zone.rewardRates;
}
export function mainBoss(j?:Journey) {
  return !!j&&j.key==='main'&&here(j).kind==='boss';
}
export function sameLocation(a?:Journey,b?:Journey) {
  return a?.seed===b?.seed && a?.key===b?.key && a?.path.join('/')===b?.path.join('/');
}
