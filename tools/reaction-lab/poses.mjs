import {PortraitSelection} from '../../src/models/portraitSelection.ts';
import {PORTRAIT_FACTORS} from '../../src/data/portraitFactors.ts';
import {CHARACTER_PORTRAIT_CARD_ALIASES} from '../../src/data/characterPortraits.ts';
import {scenarioStatuses} from '../../src/models/quoteReaction.ts';
import {portraitReturnAt} from './timing.mjs';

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

export {portraitBox} from '../../src/models/reactionGuards.ts';
