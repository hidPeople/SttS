import { ORGASM_BASE_FLASH_COUNT } from './peakTiming';
import { reactionLine } from './reactionLayout';
import type { QuoteActing } from './types';

type Value = string | number;
type Test = [string, string, Value | Value[]];
type Rule = { enabled: boolean; when: Test[]; out: string };
type Pool = 'ep'|'peak';
type Tab = 'style'|'contour';
type Fixed = {key:string; bubble:string; cry:string};
export interface QuoteRulePlan {
  ep:string[]; peak:string[];
  style:Rule[]; contour:Rule[];
  levels:Record<Pool,string[][]>;
  bounds:Record<Pool,string[]>;
  special?:Record<string,Omit<Fixed,'key'>>;
}
export interface QuoteRegistration {
  event:'被快感'|'初回絶頂'|'連続絶頂';
  text:string; state:string; gag?:boolean; band?:number|null; flash?:number|null;
  fixed?:Fixed; range?:number[]; epOutcome?:'peak'|'below'; acting?:QuoteActing[];
  holdTrigger?:boolean; limited?:boolean; outcome?:string; origin?:string;
}
type Scenario = string | string[];
type Feature = { [key:string]:unknown; scenario?:Scenario; conditions?:string[]; registrations?:Feature[] };
const restrictions=['あり','なし','発動限定','共通'];
export const roles={torture:'連続アクメ拷問',hell:'イキ地獄',craving:'快楽渇望',breathless:'息も絶え絶え',
  battered:'満身創痍',aroused:'興奮状態',general:'一般時',common:'共通'};
export const outcomes={peak:'絶頂直前',below:'非絶頂'};
export const stateKey=(id:string)=>id==='Battered'?'満身創痍':id;
export const stateList=(v?:Scenario):string[]=>(Array.isArray(v)?v:[v]).filter((x):x is string=>!!x&&x!=='追加なし');
export function lineConditions(r:QuoteRegistration,acting=r.acting):string[]{
  return [...(acting??[]).map(k=>roles[k]),r.epOutcome&&outcomes[r.epOutcome],r.origin].filter((s):s is string=>!!s);
}
// Keep saved thresholds in their five original slots. Display the common strength everywhere.
const offset=(k:Pool)=>k==='peak'?2:0;
export const strength=(k:Pool,slot:number)=>slot+offset(k);
export const placementLevel=(f:{event:string;level:number})=>f.level-offset(f.event==='被快感'?'ep':'peak');
export const peakStrength=(base:number,rank?:number|null)=>Math.max(base,rank??0);
export const features=(r:QuoteRegistration,scenario:Scenario='追加なし',rank:number|null=null,acting=r.acting)=>{
  const {speech,text}=reactionLine('cloud',r.text);
  const count=(re:RegExp)=>text.match(re)?.length??0;
  // Use the branch in the data, never the shortened number of rendered flashes.
  const base=r.event==='初回絶頂'?3:r.event==='連続絶頂'?Math.min(7,8-(r.flash??4)):null;
  // Keep band exclusive to damage quotes so their existing rules cannot match peaks.
  const triggerBand=base===null?null:rank;
  const band=r.band??(r.range&&['挿入','侵入'].includes(r.state)?Math.min(r.range[1],Math.max(r.range[0],rank??1)):null);
  const level=base===null?band??1:peakStrength(base,triggerBand);
  const outcome=r.outcome??(base!==null||r.epOutcome==='peak'?'絶頂':r.holdTrigger?'イキ我慢発動':r.limited?'イキ我慢未発動':r.epOutcome==='below'?'非絶頂':null);
  const limited=r.limited?'あり':r.holdTrigger?'発動限定':['素数','我慢'].includes(r.state)?'共通':'なし';
  return {event:r.event,mode:speech?'台詞':'思考',scenario,level,base,triggerBand,state:r.state,band,flash:r.flash??(r.event==='初回絶頂'?ORGASM_BASE_FLASH_COUNT:null),outcome,
    fixed:r.fixed,conditions:lineConditions(r,acting),
    gag:r.gag?'あり':'なし', limited,contains:text, bang:count(/[!！]/g),
    heart:count(/[♡♥]/g),mark:count(/[゛\u3099]/g),pause:count(/…/g),length:[...text].length};
};
export function matches(f:Feature,[k,op,v]:Test):boolean{
  if(f[k]==null)return false;
  if(Array.isArray(v)){
    // Exclude the union, not an OR of negations (which would almost always pass).
    const found=v.some(value=>matches(f,[k,'=',value]));
    return op==='!='?!found:found;
  }
  // Original plans used なし for every line without an untriggered-only restriction.
  if(k==='limited'&&v==='なし')return op==='!='?f.limited==='あり':f.limited!=='あり';
  if(k==='outcome'){
    const found=f.outcome===v||v==='絶頂'&&f.outcome==='我慢解放絶頂'||
      v==='非絶頂'&&(f.outcome==='イキ我慢発動'||f.outcome==='イキ我慢未発動'||f.outcome==='イキ我慢発動前');
    return op==='!='?!found:found;
  }
  if(k==='scenario'){
    const active=stateList(f.scenario);
    const found=v==='追加なし'?!active.length:active.includes(String(v));
    return op==='!='?!found:found;
  }
  if(k==='state'){
    const found=f.state===v||!!f.conditions?.includes(String(v));
    return op==='!='?!found:found;
  }
  if(k==='contains'){
    const terms=String(v).split(/[,、，\n]/).map(s=>s.trim()).filter(Boolean);
    if(!terms.length)return false;
    const found=terms.some(term=>String(f.contains).includes(term));
    return op==='!='?!found:found;
  }
  return op==='>='?Number(f[k])>=Number(v):op==='<='?Number(f[k])<=Number(v):op==='!='?f[k]!==v:f[k]===v;
}
// A shared quote can be registered for several roles. Test a whole rule within
// one registration so mutually exclusive states never satisfy it together.
export function ruleMatches(f:Feature,rule:Rule){
  const matchesOne=(entry:Feature)=>rule.when.every(c=>matches(entry,c));
  return f.registrations?f.registrations.some(matchesOne):matchesOne(f);
}
export const choicesOf=(value:Value|Value[])=>Array.isArray(value)?value:[value];
export function restrictionValue(test:Test){
  const allowed=restrictions.filter(limited=>matches({limited},test));
  if(allowed.length===restrictions.length)return 'all';
  if(allowed.length===3&&!allowed.includes('あり'))return 'なし';
  return allowed[0]??'none';
}
// Only the two adjacent occupied thresholds bound a gap. A more distant
// threshold cannot bypass an intervening placement.
export function resolveLevel(plan:QuoteRulePlan,k:Pool,level:number){
  const slots=plan.levels[k],ops=plan.bounds[k];
  const occupied=(i:number)=>slots[i]?.some(id=>plan[k].includes(id));
  const at=level-1;
  if(occupied(at))return level;
  let lo=at-1,hi=at+1;
  while(lo>=0&&!occupied(lo))lo--;
  while(hi<slots.length&&!occupied(hi))hi++;
  if(lo<0)return hi<slots.length?hi+1:null;
  if(hi>=slots.length)return lo+1;
  const fromLow=ops[lo]==='>=',fromHigh=ops[hi]==='<=';
  // Both, or neither: choose the closer neighbour, favouring the lower on ties.
  const lower=fromLow===fromHigh?at-lo<=hi-at:fromLow;
  return (lower?lo:hi)+1;
}
export function winningRule(plan:QuoteRulePlan,f:Feature,tab:Tab){
  if(f.fixed)return -1;
  const active=plan[f.event==='被快感'?'ep':'peak'];
  return plan[tab].findIndex(r=>r.enabled&&(tab!=='style'||active.includes(r.out))&&ruleMatches(f,r));
}
// Compare the actual predicate, independent of rule titles, AND row order and OR selection order.
function signature(rule:Rule){
  return JSON.stringify(rule.when.map(test=>{
    const [key,op,value]=test;
    if(key==='limited')return JSON.stringify([key,restrictionValue(test)]);
    const values=key==='contains'?String(value).split(/[,、，\n]/).map(s=>s.trim()).filter(Boolean):choicesOf(value);
    return JSON.stringify([key,op,[...new Set(values)].sort()]);
  }).sort());
}
export function sameConditions(left:Rule,right?:Rule){
  return !!left&&!!right&&left.when.length===right.when.length&&signature(left)===signature(right);
}
export function frameIndices(list:Rule[],first:number,active:string[]){
  const indices=[first];
  for(let i=first+1;sameConditions(list[first],list[i]);i++){
    if(list[i].enabled&&active.includes(list[i].out)&&!indices.some(j=>list[j].out===list[i].out))indices.push(i);
  }
  return indices;
}
export function winningRules(plan:QuoteRulePlan,f:Feature,tab:Tab){
  const first=winningRule(plan,f,tab);
  if(first<0||tab!=='style')return [first];
  return frameIndices(plan.style,first,plan[f.event==='被快感'?'ep':'peak']);
}
export function classify(plan:QuoteRulePlan,f:ReturnType<typeof features>,draw?:number){
  if(f.fixed){
    const {bubble,cry}=plan.special?.[f.fixed.key]??f.fixed;
    return {fixed:true,bubble,cry,contour:-1,style:-1,source:null,pool:[bubble]};
  }
  const k=f.event==='被快感'?'ep':'peak',active=plan[k];
  const contour=winningRule(plan,f,'contour'),indices=winningRules(plan,f,'style');
  const source=indices[0]<0?resolveLevel(plan,k,placementLevel(f)):null;
  const pool=indices[0]>=0?indices.map(i=>plan.style[i].out):source===null?[]:plan.levels[k][source-1].filter(id=>active.includes(id));
  // Keep the original text-based pick until this line is explicitly rerolled.
  let hash=5381;
  for(const ch of f.contains)hash=(Math.imul(hash,33)^ch.codePointAt(0)!)>>>0;
  const index=draw===undefined?hash%(pool.length||1):Math.floor(draw*pool.length);
  return {contour,style:indices[index]??-1,source,cry:plan.contour[contour]?.out??'normal',bubble:pool[index]??null,pool};
}
