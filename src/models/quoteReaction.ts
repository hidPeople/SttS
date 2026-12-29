// 正本はこのJSON。コンフィグツールの「吹き出しルール」で下書きを適用すると更新される。
import settings from '../data/reactionRules.json';
import { actingPool, holdApproachRole, quoteRole, EP_QUOTE_LIMITS } from './quoteActing';
import { choicesOf, classify, features, frameIndices, matches, placementLevel, resolveLevel, stateKey,
  type QuoteRegistration, type QuoteRulePlan } from './reactionRules';
import { PLAYER_STATE_CONDITIONS } from '../data/playerStates';
import { FLAVOR_EVENTS, type BattleFlavorLine, type BattleEventContext, type ConditionDefinition, type StatusEffect,
  type ReactionBubble, type ReactionCry } from './types';

// Validate the JSON against the same schema as the lab at build/test time.
// Use the schema even when both arrays in a saved plan happen to be empty.
type RuleValue = string | number;
type StoredRule = {name:string;enabled:boolean;out:string;when:(RuleValue|RuleValue[])[][]};
function parseRules(rows:StoredRule[]):QuoteRulePlan['style']{
  return rows.map(row=>({...row, when:row.when.map(([key,op,value])=>{
    if(typeof key!=='string'||typeof op!=='string'||value==null)throw Error('Invalid quote rule: '+row.name);
    return [key,op,value];
  })}));
}
export const quoteRules:QuoteRulePlan={...settings, style:parseRules(settings.style), contour:parseRules(settings.contour)};
export const QUOTE_REACTION_EVENT = 'player-quote-reaction';
export const rankOfHit = (percent: number) => 1 + EP_QUOTE_LIMITS.filter(max => percent > max).length;

export const scenarioStatuses = {
  MultipleOrgasmsTorture:'連続アクメ拷問', OrgasmsHell:'イキ地獄', DesperateToCum:'快楽渇望',
  MultipleOrgasms:'連続絶頂', Horny:'ムラムラ', InHeat:'火照り', Frustrated:'快楽焦燥',
  Starvation:'飢餓', ExtremeFatigue:'極限疲労', Fainted:'失神',
} satisfies Partial<Record<StatusEffect,string>>;

type Chain = 'MultipleOrgasms'|'OrgasmsHell'|'MultipleOrgasmsTorture';
type NextPeak = {first:boolean; flash:number; rank:number; stored:boolean; chain?:Chain; mayRelease:boolean};
export type JoinChance = 'none'|'possible'|'certain';

// Resolve only predicates known before the next line is rolled. Text, acting
// role and other undecided conditions can add candidates but cannot block
// lower rules. A guaranteed match ends the search after its whole random group.
export function createPeakForecast(plan:QuoteRulePlan) {
  const cache=new Map<string,Set<string>>();
  const knownKeys=new Set(['event','level','band','triggerBand','flash','base','outcome']);
  const chainLabels:string[]=[scenarioStatuses.MultipleOrgasmsTorture,scenarioStatuses.OrgasmsHell,scenarioStatuses.MultipleOrgasms];
  function candidates({flash,rank,chain,stored}:NextPeak,first:boolean) {
    const key=[first,flash,rank,chain,stored].join('/');
    const prior=cache.get(key);
    if(prior)return prior;
    const active:string[]=chain?[scenarioStatuses[chain]]:[];
    if(chain && PLAYER_STATE_CONDITIONS.Breathless.anyOf.some(row=>row.length===1 &&
      row[0].kind==='status' && row[0].operator==='has' && row[0].statuses?.includes(chain)))active.push('Breathless');
    const f=features({event:first?'初回絶頂':'連続絶頂',flash,state:'',text:'',
      outcome:quoteOutcome(false,true,false,stored,!first)},active,rank);
    const pool=new Set<string>();
    cache.set(key,pool);
    for(const [i,rule] of plan.style.entries()){
      if(!rule.enabled || !plan.peak.includes(rule.out))continue;
      let definite=true;
      const viable=rule.when.every(test=>{
        const [field,,value]=test;
        if(knownKeys.has(field))return matches(f,test);
        if(field==='scenario' && choicesOf(value).every(v=>v==='HP 0' || v==='失神' ||
          chainLabels.includes(String(v)) || active.includes(String(v))))return matches(f,test);
        definite=false;
        return true;
      });
      if(!viable)continue;
      pool.add(rule.out);
      if(definite){
        for(const j of frameIndices(plan.style,i,plan.peak))pool.add(plan.style[j].out);
        return pool;
      }
    }
    const slot=resolveLevel(plan,'peak',placementLevel(f));
    if(slot)for(const id of plan.levels.peak[slot-1])if(plan.peak.includes(id))pool.add(id);
    return pool;
  }
  return (bubble:string,next:NextPeak):JoinChance=>{
    if(!plan.peak.includes(bubble))return 'none';
    const pools=[candidates(next,next.first)];
    if(!next.first && next.mayRelease)pools.push(candidates(next,true));
    if(!pools.some(p=>p.has(bubble)))return 'none';
    return pools.every(p=>p.size===1 && p.has(bubble))?'certain':'possible';
  };
}
export const peakJoinChance=createPeakForecast(quoteRules);

export function quoteOutcome(ep:boolean, reached:boolean, armed:boolean, stored:boolean, repeat:boolean){
  if(ep && armed)return reached?'イキ我慢発動':'イキ我慢未発動';
  if(ep && !reached)return '非絶頂';
  return stored && !repeat?'我慢解放絶頂':'絶頂';
}

export function quoteGroup(conditions:readonly ConditionDefinition[]){
  const has=(key:string)=>conditions.some(c=>c.valueKey===key);
  if(has('cravingReleased'))return '渇望解除';
  if(conditions.some(c=>c.statuses?.includes('ExtremeFatigue')))return '極限疲労・飢餓';
  if(has('epInsert'))return '挿入';
  if(has('epIntruded'))return '侵入';
  if(conditions.some(c=>c.status==='Starvation'))return '飢餓';
  if(conditions.some(c=>c.status==='ExtremeFatigue'))return '極限疲労';
  if(has('epHoldCardRoll_countPrimes'))return '素数';
  return has('epHoldArmed')?'我慢':'一般';
}

export function resolveQuoteReaction(line:BattleFlavorLine, group:ConditionDefinition[], text:string,
  ctx:BattleEventContext, states:Record<string,number>, event:string, hit:{rank:number; stored:boolean}, draw:number){
  const values=ctx.flavorValues??{};
  const ep=event===FLAVOR_EVENTS.Battle.PlayerEpDamageQuote;
  const repeat=event===FLAVOR_EVENTS.Battle.PlayerOrgasmRepeatQuote;
  const armed=ep && !!values.epHoldArmed;
  const conditions=line.conditions??[];
  const trigger=conditions.find(c=>c.valueKey==='epHoldTriggered')?.value;
  const origin=conditions.find(c=>c.valueKey==='epDamageFromEnemy');
  const scenario=Object.keys(states).filter(key=>states[key]>0).map(stateKey);
  for(const [id,label] of Object.entries(scenarioStatuses)){
    if(ctx.player.hasStatus(id as StatusEffect))scenario.push(label);
  }
  if(armed)scenario.push('イキ我慢');
  if(armed && values.epHoldCardRoll_countPrimes!=null)scenario.push('素数');
  if(hit.stored&&!repeat)scenario.push('我慢値あり');
  const approach=!!values.epHoldApproach;
  const roles=approach?line.holdApproach?.acting:line.acting;
  const role=quoteRole(ctx,states);
  const acting=roles && roles.length>1
    ? actingPool(roles.map(k=>({acting:[k]})),approach?holdApproachRole(role,hit.rank,!!values.hasDesireLevel):role,!!values.epWillPeak)[0]?.acting
    : roles;
  const row:QuoteRegistration={
    text, acting, event:ep?'被快感':repeat?'連続絶頂':'初回絶頂', state:quoteGroup(group),
    band:ep?hit.rank:null, flash:ep?null:Number(values.flashCount),
    gag:[...group,...conditions].some(c=>c.playerState==='Gagged'&&c.operator==='has'),
    holdTrigger:trigger===true, limited:trigger===false,
    epOutcome:approach?undefined:line.epOutcome??(group.some(c=>c.valueKey==='epSpecialRank')?(hit.rank===4?'below':'peak'):undefined),
    origin:conditions.some(c=>c.valueKey==='epDamageFromCard')?'カード除外':origin?(origin.value?'敵行動のみ':'敵行動以外'):'',
    outcome:approach?'イキ我慢発動前':quoteOutcome(ep,!!(armed?values.epHoldTriggered:values.epWillPeak),armed,hit.stored,repeat)
  };
  const f=features(row,scenario,hit.rank);
  const result=classify(quoteRules,f,draw);
  return {event:row.event, text, level:f.level, pool:result.pool, bubble:result.bubble as ReactionBubble|null,
    cry:result.cry==='normal'?undefined:result.cry as ReactionCry};
}
