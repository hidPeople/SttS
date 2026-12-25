import settings from '../data/reactionRules.json';
import { actingPool, quoteRole, EP_QUOTE_LIMITS } from './quoteActing';
import { classify, features, stateKey, type QuoteRegistration, type QuoteRulePlan } from './reactionRules';
import { FLAVOR_EVENTS, type BattleFlavorLine, type BattleEventContext, type ConditionDefinition, type StatusEffect,
  type ReactionBubble, type ReactionCry } from './types';

// Validate the JSON against the same schema as the lab at build/test time.
function parseRules(rows:typeof settings.style | typeof settings.contour):QuoteRulePlan['style']{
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
  const acting=line.acting && line.acting.length>1
    ? actingPool(line.acting.map(k=>({acting:[k]})),quoteRole(ctx,states),!!values.epWillPeak)[0]?.acting
    : line.acting;
  const row:QuoteRegistration={
    text, acting, event:ep?'被快感':repeat?'連続絶頂':'初回絶頂', state:quoteGroup(group),
    band:ep?hit.rank:null, flash:ep?null:Number(values.flashCount),
    gag:[...group,...conditions].some(c=>c.playerState==='Gagged'&&c.operator==='has'),
    holdTrigger:trigger===true, limited:trigger===false,
    epOutcome:line.epOutcome??(group.some(c=>c.valueKey==='epSpecialRank')?(hit.rank===4?'below':'peak'):undefined),
    origin:conditions.some(c=>c.valueKey==='epDamageFromCard')?'カード除外':origin?(origin.value?'敵行動のみ':'敵行動以外'):'',
    outcome:quoteOutcome(ep,!!(armed?values.epHoldTriggered:values.epWillPeak),armed,hit.stored,repeat)
  };
  const f=features(row,scenario,hit.rank);
  const result=classify(quoteRules,f,draw);
  return {event:row.event, text, level:f.level, pool:result.pool, bubble:result.bubble as ReactionBubble|null,
    cry:result.cry==='normal'?undefined:result.cry as ReactionCry};
}
