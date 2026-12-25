import {player,drawPool} from './simulation.mjs';
import {features,stateList,classify,bands,matches,lineConditions} from './rules.mjs';


export function actingLabel(r,conditions=lineConditions(r)){
  return [...conditions,['挿入','侵入'].includes(r.state)?'ランク'+r.range.join('～'):'',r.revised?'改稿':''].filter(Boolean).join(' / ');
}

export function paletteOrder(styles,saved){
  const known=Array.isArray(saved)?saved.filter(id=>typeof id==='string'&&Object.hasOwn(styles,id)):[];
  return [...new Set([...known,...Object.keys(styles)])];
}

// Illustrate one complete countdown. Rank alone cannot determine the number of
// peaks, so run through five single flashes and show two examples of the batch.
export function sequence(rows,plans,rank,scenario,gag,trial='',random=Math.random,source='敵行動'){
  const stages=[['被快感',null,1750],['初回絶頂',null,1850],
    ...[4,3,2,1,1,1,1,1,0,0].map(n=>['連続絶頂',n,n===0?980:950+155*n])];
  const start=player([...stateList(scenario),...(gag?['Gagged']:[])],source);
  if(start.silent)return [];
  if(start.armed)stages.splice(1);
  let previous,elapsed=0;
  const chain=stages.map(([event,flash,duration],index)=>{
    const states=new Set(start.states);
    const continuing=!['hell','torture'].includes(start.role);
    const release=continuing&&states.has('快楽渇望')&&index===5;
    if(continuing&&index>=5){
      states.add('Breathless');
      if(states.delete('快楽渇望'))states.delete('Desire');
      if(index>=10)states.add('イキ地獄');
    }
    const person=player([...states],source);
    const pool=drawPool(rows,person,{event:release?'初回絶頂':event,flash,rank,source,release,random});
    const choices=pool.length>1?pool.filter(r=>r.text!==previous):pool;
    const r=choices[Math.floor(random()*choices.length)];
    if(!r)throw Error('No quote for '+[event,flash,rank,gag]);
    previous=r.text;
    const current=Array.isArray(scenario)||index>=5?person.states:scenario;
    const f=features(r,current,rank),draw=random();
    const [a,b]=plans.map(p=>classify(p,f,draw));
    const cards=[{...a,cry:r.review??"normal"},a,b].map(o=>({bubble:trial||o.bubble,cry:o.cry}));
    const step={r,f,cards,duration,at:elapsed,seed:Math.floor(random()*100000)};
    elapsed+=duration;
    return step;
  });
  // The game's joined painter accepts one skin and one outline, and two texts.
  // Pair independently in each column, preserving the original shared time axis.
  chain.forEach((step,i)=>step.cards.forEach((card,col)=>{
    if(!card.bubble||card.continuation)return;
    const next=chain[i+1]?.cards[col];
    if(next?.bubble===card.bubble){
      card.link=chain[i+1].r.text;
      next.continuation=true;
    }
  }));
  return chain;
}

export function sourceGroup({r}){
  return [r.event,actingLabel(r),r.state==='一般'?'':r.state,r.band?'ランク '+r.band+'（'+bands[r.band]+'）':
    r.flash===0?'一括':r.flash?'点滅 '+r.flash+' 回':'',r.state==='素数'?'口の状態を問わない':r.gag?'Gagged':'通常',
    r.limited?'我慢未発動のみ':''].filter(Boolean).join(' ・ ');
}

export function breakdown(results,plan,side){
  if(side==='source'){
    const bySource=new Map();
    for(const entry of results){
      const name=sourceGroup(entry);
      if(!bySource.has(name))bySource.set(name,{name,items:[]});
      bySource.get(name).items.push(entry);
    }
    return [...bySource.values()];
  }
  const groups=plan.contour.map((rule,i)=>({
    name:(i+1)+'. '+rule.name,rule,index:i,items:[],
    matches:results.filter(({f})=>!f.fixed&&rule.when.every(c=>matches(f,c))).length
  }));
  const fallback={name:'該当なし（通常）',items:[]};
  const fixed={name:'専用枠（通常ルールの対象外）',items:[]};
  for(const entry of results)(entry.f.fixed?fixed:groups[entry[side].contour]??fallback).items.push(entry);
  return [...groups,fallback,fixed];
}
