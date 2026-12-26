import {PortraitSelection} from '../../src/models/portraitSelection.ts';
import {PORTRAIT_FACTORS} from '../../src/data/portraitFactors.ts';
import {CHARACTER_PORTRAIT_CARD_ALIASES,DEFAULT_PORTRAIT_EP_POINTS as defaults} from '../../src/data/characterPortraits.ts';
import {PLAYER_STATUS_HUD_LAYOUT as hud} from '../../src/data/ui.ts';
import {PLAYER_PORTRAIT} from '../../src/data/player.ts';
import {scenarioStatuses} from '../../src/models/quoteReaction.ts';
import {enclosingEllipse} from './placement.mjs';
import {portraitReturnAt} from './timing.mjs';
import {touchCircles,touchRight} from '../../src/models/portraitTouch.ts';
import {PORTRAIT_TOUCH} from '../../src/data/portraitTouch.ts';

export function portraitChanges(ids,events,options,fixed){
  if(fixed)return [{id:fixed,at:0}];
  const changes=[];
  let seed=options.seed;
  const selection=new PortraitSelection(ids,PORTRAIT_FACTORS,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),CHARACTER_PORTRAIT_CARD_ALIASES);
  for(const [i,e] of events.entries()){
    const index=e.peakNo??i;
    const states=e.f.scenario;
    const statuses=new Set(Object.keys(scenarioStatuses).filter(id=>states.includes(scenarioStatuses[id])));
    if(index)statuses.add('Aftershocks');
    const context={playerId:'Succubus',category:'prologue',statuses,relics:new Set(),
      stateLevels:{Desire:states.includes('Desire')?1:0},statusStacks:new Map([['Aftershocks',index]]),
      hasInserted:options.source==='挿入',hasIntruded:options.source==='侵入',
      hpRatio:e.priority==='silent'?0:.7,epReserveRatio:options.keepHover?.8:0,
      epRatio:index?1:options.keepHover?.8:states.includes('Aroused')?1:.32};
    const record=at=>{
      const id=selection.select(context);
      if(!id)throw Error('立ち絵の候補がありません');
      if(changes.at(-1)?.id!==id)changes.push({id,at});
    };
    if(!i&&e.start>0)record(0);
    if(e.use)context.lastCardId='rubOneOut';
    const end=selection.begin(index?'orgasm':'EPdamage');
    record(e.start);
    end();
    if(e.priority==='fatal')context.hpRatio=0;
    const at=e.priority==='fatal'?e.start+e.duration:portraitReturnAt(events,i);
    if(at>e.start)record(at);
  }
  return changes;
}

export function portraitBox(p,img){
  const scale=PLAYER_PORTRAIT.battleScale;
  const height=p.displayHeight*scale,width=height*img.naturalWidth/img.naturalHeight;
  const top=hud.y+hud.iconSize/2;
  const x=145+(p.offsetX??0)*scale-width/2,y=top+(p.offsetY??0)*scale;
  const world=point=>({x:x+point.x*width,y:y+point.y*height});
  const circles=touchCircles(p,world);
  // Do not introduce a distant default point for a missing member of a
  // partially specified group. Unconfigured groups keep their fallback.
  const group=keys=>{
    const points=circles.filter(c=>keys.includes(c.target));
    return points.length?points:keys.map(key=>({x:defaults[key].x*290,y:top+defaults[key].y*(720-top)}));
  };
  const [face]=group(['M']);
  const chest=group(['B']);
  const lower=group(['C','V','A']);
  const parts=[face,...chest,...lower];
  const target={boundary:touchRight(circles,PORTRAIT_TOUCH.radii),mouth:circles.find(c=>c.target==='M')};
  const split=[enclosingEllipse([face,...chest]),enclosingEllipse([...chest,...lower])];
  const vac=enclosingEllipse(lower);
  return {x,y,width,height,img,target,guard:{face,parts,ellipse:enclosingEllipse(parts),split,vac}};
}
