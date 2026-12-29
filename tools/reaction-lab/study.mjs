import {player,drawPool} from './simulation.mjs';
import {features,stateList,classify,bands,ruleMatches,lineConditions,ruleName,roles,winningRules,desireLevels} from './rules.mjs';

function possibleOutcomes(row){
  if(row.holdApproach)return [row.outcome];
  if(row.holdTrigger!==undefined)return [row.holdTrigger?'イキ我慢発動':'イキ我慢未発動'];
  if(row.state==='我慢'||row.state==='素数')return ['イキ我慢未発動','イキ我慢発動'];
  if(row.event==='連続絶頂'||row.state==='渇望解除')return ['絶頂'];
  if(row.epOutcome==='below')return ['非絶頂'];
  const peaks=['絶頂','我慢解放絶頂'];
  if(row.event==='初回絶頂'||row.epOutcome==='peak')return peaks;
  return ['非絶頂',...peaks];
}

// Only states implied by a registration count here. Never borrow the state,
// source or triggering EP rank selected on the simulation side.
export function registeredFeatures(row,rank=null){
  const f=features(row,[],rank);
  if(row.fixed)return f;
  const states=row.gag?['Gagged']:[];
  if(row.state==='我慢'||row.holdApproach)states.push('イキ我慢');
  if(row.state==='渇望解除')states.push('連続絶頂');
  if(['素数','極限疲労','飢餓'].includes(row.state))states.push(row.state);
  const groups=row.state==='極限疲労・飢餓'?['極限疲労','飢餓']:row.sharedMouth?[null,'Gagged']:[null];
  const acting=row.acting?.length?row.acting:[null];
  const outcomes=possibleOutcomes(row);
  // These higher priority pools can still supply the line during a hold.
  if(row.event==='被快感'&&row.epOutcome!=='peak'&&['極限疲労','飢餓','極限疲労・飢餓'].includes(row.state)){
    outcomes.push('イキ我慢未発動','イキ我慢発動');
  }
  f.registrations=groups.flatMap(group=>acting.flatMap(role=>{
    const status=role==='aroused'?'Aroused':role==='breathless'?'Breathless':
      role==='general'||role==='common'?null:roles[role];
    const variants=role==='aroused'&&row.holdApproach&&row.band===1?desireLevels.slice(0,3):
      role==='aroused'?[status,...desireLevels.slice(0,3)]:role==='breathless'?[status,'連続絶頂']:[status];
    const conditions=lineConditions(row,role?[role]:[]);
    return variants.flatMap(v=>{
      const base=player([...states,group,v],row.state).states;
      return outcomes.map(outcome=>{
        const scenario=outcome==='我慢解放絶頂'?[...base,'我慢値あり']:
          (outcome==='イキ我慢発動'||outcome==='イキ我慢未発動')&&!base.includes('イキ我慢')?[...base,'イキ我慢']:base;
        return {...f,scenario,conditions,outcome};
      });
    });
  }));
  return f;
}

// Each registration has its own priority chain. Keep the first concrete example
// for each winning rule, so the badge, drill-down and preview agree.
export function ruleExamples(plan,tab,f){
  const examples=new Map();
  if(f.fixed)return examples;
  for(const registration of f.registrations??[f]){
    for(const index of winningRules(plan,registration,tab)){
      if(!examples.has(index))examples.set(index,registration);
    }
  }
  return examples;
}

export function ruleTotals(plan,tab,definitions){
  const totals=plan[tab].map(()=>0);
  for(const f of definitions){
    for(const index of ruleExamples(plan,tab,f).keys())if(index>=0)totals[index]++;
  }
  return totals;
}

// The same line can reach several branches. Follow each registration separately,
// then count a line just once per rule, blocker and replacement shape.
export function contourReport(plan,definitions){
  const rules=plan.contour;
  const report=rules.map(()=>({matched:0,used:0,blocked:new Map(),next:new Map()}));
  const perRegistration=rules.some(r=>r.when.some(([k])=>['state','scenario','outcome'].includes(k)));
  const increment=(map,key)=>map.set(key,(map.get(key)??0)+1);
  for(const f of definitions){
    if(f.fixed)continue;
    const matched=new Set(),used=new Set(),blocked=new Set(),next=new Set();
    const entries=f.registrations??[f];
    for(const entry of perRegistration?entries:entries.slice(0,1)){
      let winner=-1,replacement='normal',found=false;
      rules.forEach((rule,i)=>{
        if(!ruleMatches(entry,rule))return;
        matched.add(i);
        if(winner!==-1){
          const pair=winner*rules.length+i;
          if(!blocked.has(pair))increment(report[i].blocked,winner);
          blocked.add(pair);
          if(rule.enabled&&!found){
            replacement=rule.out;
            found=true;
          }
        }else if(rule.enabled)winner=i;
      });
      if(winner===-1)continue;
      used.add(winner);
      const key=winner+':'+replacement;
      if(!next.has(key))increment(report[winner].next,replacement);
      next.add(key);
    }
    for(const i of matched)report[i].matched++;
    for(const i of used)report[i].used++;
  }
  return report;
}


export function actingLabel(r,conditions=lineConditions(r)){
  return [...conditions,['挿入','侵入'].includes(r.state)?'ランク'+r.range.join('～'):'',r.revised?'改稿':''].filter(Boolean).join(' / ');
}

export function paletteOrder(styles,saved){
  const known=Array.isArray(saved)?saved.filter(id=>typeof id==='string'&&Object.hasOwn(styles,id)):[];
  return [...new Set([...known,...Object.keys(styles)])];
}

// Illustrate one complete countdown. Rank alone cannot determine the number of
// peaks, so run through five single flashes and show two examples of the batch.
export function sequence(rows,plans,rank,scenario,gag,trial='',random=Math.random,source='敵行動',batchCount=2,below=false,includeReview=true){
  const stages=[['被快感',null,1750],['初回絶頂',null,1850],
    ...[4,3,2,1,1,1,1,1,...Array(batchCount).fill(0)].map(n=>['連続絶頂',n,n===0?980:950+155*n])];
  const start=player([...stateList(scenario),...(gag?['Gagged']:[])],source);
  if(start.silent)return [];
  if(start.armed||below){
    const hit={event:'被快感',rank,source,random,peak:!below};
    const result=drawPool(rows,start,hit);
    if(!result.length)return [];
    const pre=!below&&['素数','我慢'].includes(result[0].state)?drawPool(rows,start,{...hit,approach:true}):[];
    stages.splice(0,stages.length,...[pre,result].filter(pool=>pool.length).map(pool=>['被快感',null,1750,pool]));
  }
  let previous,elapsed=0;
  const chain=stages.map(([event,flash,duration,prepared],index)=>{
    const states=new Set(start.states);
    if(index>1)states.delete('我慢値あり');
    const continuing=!['hell','torture'].includes(start.role);
    const release=continuing&&!states.has('連続絶頂')&&states.has('快楽渇望')&&index===5;
    if(continuing&&index>=5){
      states.add(index>=10?'イキ地獄':'連続絶頂');
      if(!start.states.includes('連続絶頂')&&states.delete('快楽渇望'))states.delete('Desire');
      if(index>=10)states.delete('連続絶頂');
    }
    const person=player([...states],source);
    const pool=prepared??drawPool(rows,person,{event:release?'初回絶頂':event,flash,rank,source,release,random});
    const choices=pool.length>1?pool.filter(r=>r.text!==previous):pool;
    const r=choices[Math.floor(random()*choices.length)];
    if(!r)throw Error('No quote for '+[event,flash,rank,gag]);
    previous=r.text;
    const current=Array.isArray(scenario)||index>=5?person.states:scenario;
    const f=features(r,current,rank),draw=random();
    const [a,b]=plans.map(p=>classify(p,f,draw));
    const cards=(includeReview?[{...a,cry:r.review??"normal"},a,b]:[a,b]).map(o=>({bubble:trial||o.bubble,cry:o.cry}));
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
    r.flash===0?'一括':r.flash?'点滅 '+r.flash+' 回':'',r.sharedMouth?'口の状態を問わない':r.gag?'Gagged':'通常',
    r.holdApproach?r.outcome:r.limited?'我慢未発動のみ':r.holdTrigger?'我慢発動のみ':['素数','我慢'].includes(r.state)?'発動・未発動共通':''].filter(Boolean).join(' ・ ');
}

export function breakdown(results,plan,side,compare){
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
    name:(i+1)+'. '+ruleName(rule),rule,index:i,items:[],
    matches:results.filter(({f})=>!f.fixed&&ruleMatches(f,rule)).length
  }));
  const fallback={name:'該当なし（通常）',items:[]};
  const fixed={name:'専用枠（通常ルールの対象外）',items:[]};
  for(const entry of results){
    if(entry.f.fixed){fixed.items.push(entry);continue}
    for(const [index,f] of ruleExamples(plan,'contour',entry.f)){
      const item=f===entry.f?entry:compare(entry.r,f);
      (groups[index]??fallback).items.push(item);
    }
  }
  return [...groups,fallback,fixed];
}
