import {features,classify,bands,matches} from './rules.mjs';

export function paletteOrder(styles,saved){
  const known=Array.isArray(saved)?saved.filter(id=>typeof id==='string'&&Object.hasOwn(styles,id)):[];
  return [...new Set([...known,...Object.keys(styles)])];
}

// Illustrate one complete countdown. Rank alone cannot determine the number of
// peaks, so run through five single flashes and show two examples of the batch.
export function sequence(rows,plans,rank,scenario,gag,trial='',random=Math.random){
  const stages=[['被快感',null,1750],['初回絶頂',null,1850],
    ...[4,3,2,1,1,1,1,1,0,0].map(n=>['連続絶頂',n,n===0?980:950+155*n])];
  let previous,elapsed=0;
  const chain=stages.map(([event,flash,duration])=>{
    const pool=rows.filter(r=>r.event===event&&r.gag===gag&&r.state==='一般'&&
      r.flash===flash&&(event!=='被快感'||r.band===rank));
    const choices=pool.length>1?pool.filter(r=>r.text!==previous):pool;
    const r=choices[Math.floor(random()*choices.length)];
    if(!r)throw Error('No quote for '+[event,flash,rank,gag]);
    previous=r.text;
    const f=features(r,scenario,rank),draw=random();
    const [a,b]=plans.map(p=>classify(p,f,draw));
    const cards=[{...a,cry:r.review},a,b].map(o=>({bubble:trial||o.bubble,cry:o.cry}));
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
  return [r.event,r.state==='一般'?'':r.state,r.band?'ランク '+r.band+'（'+bands[r.band]+'）':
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
    matches:results.filter(({f})=>rule.when.every(c=>matches(f,c))).length
  }));
  const fallback={name:'該当なし（通常）',items:[]};
  for(const entry of results)(groups[entry[side].contour]??fallback).items.push(entry);
  return [...groups,fallback];
}
