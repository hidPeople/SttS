import {actingPool,quoteRole,epQuoteValues,EP_QUOTE_LIMITS} from '../../src/models/quoteActing.ts';
import {stateKey,stateList} from './rules.mjs';

const statusNames={MultipleOrgasmsTorture:'連続アクメ拷問',OrgasmsHell:'イキ地獄',DesperateToCum:'快楽渇望',
  Starvation:'飢餓',ExtremeFatigue:'極限疲労',Fainted:'失神'};

export function player(scene,source='敵行動'){
  const states=new Set(stateList(scene));
  const hasStatus=id=>states.has(statusNames[id]??id);
  if(hasStatus('MultipleOrgasmsTorture')||hasStatus('OrgasmsHell'))states.add('Breathless');
  if(hasStatus('Starvation')||hasStatus('ExtremeFatigue'))states.add('満身創痍');
  if(states.has('素数'))states.add('イキ我慢');
  if(hasStatus('DesperateToCum')){
    states.add('Desire');
    states.add('Aroused');
  }
  if(states.has('Breathless'))states.delete('Aroused');
  if(['挿入','侵入'].includes(source)){
    states.add('Invasion');
    states.add('BoundOrConnected');
  }
  if(states.has('Infestation'))states.add('Invasion');
  const role=quoteRole({player:{hasStatus}},{
    Battered:states.has('満身創痍'),Breathless:states.has('Breathless'),Aroused:states.has('Aroused')
  });
  return {states:[...states],role,hasStatus,silent:states.has('HP 0')||hasStatus('Fainted'),armed:states.has('イキ我慢')};
}

// The lab reads only the groups needed for quote selection. Keep their source order,
// and share rank thresholds, contact exclusions, acting priority and fallback with battle.
export function drawPool(rows,person,{event,rank=1,flash,source='敵行動',peak=true,release=false,random=Math.random}){
  if(person.silent)return [];
  const fatal=event==='HP0直前',ep=event==='被快感';
  const reached=peak,armed=ep&&person.armed;
  peak=ep&&reached&&!armed;
  const percent=rank===1?1:EP_QUOTE_LIMITS[rank-2]+1;
  const ctx={source:source==='カード'?'card':source==='その他'?'system':'enemyIntent',
    actor:{hasStatus:id=>source==='挿入'?id==='InsertV':source==='侵入'&&id==='IntrudedV'}};
  const values={...epQuoteValues(ctx,['V'],percent,peak,armed,random),epDamagePercentOfRange:percent,
    epHoldArmed:armed,epHoldTriggered:armed&&reached,epHoldCardRoll_countPrimes:person.states.includes('素数')?random():1,
    epDamageFromCard:source==='カード',epDamageFromEnemy:ctx.source==='enemyIntent',cravingReleased:release,flashCount:flash};
  function eligible([kind,op,key,v]){
    if(kind==='flavorValue'){
      const x=values[key];
      return op==='eq'?x===v:op==='lt'?x<v:op==='lte'?x<=v:x>=v;
    }
    const found=kind==='playerState'?person.states.includes(stateKey(key)):[key].flat().some(person.hasStatus);
    return op==='has'?found:!found;
  }
  for(let i=0;i<rows.length;){
    const r=rows[i++];
    if((r.state==='HP0直前'?'HP0直前':r.event)!==event)continue;
    const group=[r];
    while(rows[i]?.group===r.group)group.push(rows[i++]);
    if(!r.checks.every(eligible))continue;
    const pool=group.filter(x=>x.tests.every(eligible));
    const useRole=pool.some(x=>x.useRole);
    const selected=useRole?actingPool(pool,person.role,peak):pool;
    if(!selected.length)continue;
    return selected.map(line=>{
      const acting=useRole&&line.acting?.length>1?
        actingPool(line.acting.map(k=>({acting:[k]})),person.role,peak)[0]?.acting:line.acting;
      const resolved=fatal?acting?.filter(k=>k==='craving'||k===person.role):acting;
      return {...line,acting:resolved,band:ep?rank:line.band,flash:flash??line.flash};
    });
  }
  return [];
}

// Show each definition once, including both outcomes of probabilistic branches.
export function candidates(rows,person,{rank,source='敵行動',outcome='both'}={}){
  if(person.silent)return [];
  if(outcome==='fatal')return drawPool(rows,person,{event:'HP0直前',source});
  if(outcome==='release')return drawPool(rows,person,{event:'初回絶頂',source,release:true});
  const selected=new Map();
  const add=opts=>{
    for(const r of drawPool(rows,person,{...opts,source}))if(!selected.has(r.id))selected.set(r.id,r);
  };
  for(const n of rank?[rank]:[1,2,3,4,5,6,7]){
    for(const peak of outcome==='both'?[true,false]:[outcome==='peak']){
      for(const roll of [0,.99999])add({event:'被快感',rank:n,peak,random:()=>roll});
    }
  }
  if(outcome!=='below'&&!person.armed){
    add({event:'初回絶頂'});
    for(const flash of [4,3,2,1,0])add({event:'連続絶頂',flash});
  }
  return [...selected.values()];
}
