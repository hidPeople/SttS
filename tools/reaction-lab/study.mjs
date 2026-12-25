import {actingPool, CONTACT_QUOTE_CHANCE} from '../../src/models/quoteActing.ts';
import {features,classify,bands,matches,lineConditions} from './rules.mjs';

const scenarios={'連続アクメ拷問':'torture','イキ地獄':'hell','快楽渇望':'craving',Breathless:'breathless',Aroused:'aroused','満身創痍':'battered'};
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
  let previous,elapsed=0;
  const chain=stages.map(([event,flash,duration],index)=>{
    // Start with zero prior peaks in the cycle. The 5th adds the chain, the 10th promotes it.
    const initial=scenarios[scenario]??'general';
    const role=initial==='torture'||initial==='hell'?initial:index>=10?'hell':index>=5?'breathless':initial;
    const release=initial==='craving'&&index===5;
    const regular=rows.filter(r=>r.event===event&&r.gag===gag&&r.state==='一般'&&
      r.flash===flash&&(event!=='被快感'||r.band===rank)&&
      (source==='カード'?!['カード除外','敵行動のみ'].includes(r.origin):r.origin!=='敵行動以外'));
    let pool=release?rows.filter(r=>r.state==='渇望解除'&&r.gag===gag):actingPool(regular,role,true);
    if(index===0&&rank>3&&['挿入','侵入'].includes(source)&&random()<CONTACT_QUOTE_CHANCE){
      const contact=actingPool(rows.filter(r=>r.state===source&&r.gag===gag&&r.range[0]<=rank&&r.range[1]>=rank),role,true);
      if(contact.length)pool=contact;
    }
    const choices=pool.length>1?pool.filter(r=>r.text!==previous):pool;
    const r=choices[Math.floor(random()*choices.length)];
    if(!r)throw Error('No quote for '+[event,flash,rank,gag]);
    previous=r.text;
    const current=role===initial?scenario:role==='hell'?'イキ地獄':'Breathless';
    // Resolve shared lines after the draw so they don't gain weight. Reuse the game's fallback order.
    const acting=r.acting?.length>1?actingPool(r.acting.map(key=>({acting:[key]})),role,true)[0].acting:r.acting;
    const f=features(r.state==='挿入'||r.state==='侵入'?{...r,band:rank}:r,current,rank,acting),draw=random();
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
    matches:results.filter(({f})=>rule.when.every(c=>matches(f,c))).length
  }));
  const fallback={name:'該当なし（通常）',items:[]};
  for(const entry of results)(groups[entry[side].contour]??fallback).items.push(entry);
  return [...groups,fallback];
}
