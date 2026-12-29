import {outcomes,roles,lineConditions,stateList,stateKey,choicesOf,restrictionValue,peakStrength,strength,placementLevel,features,matches,ruleMatches,resolveLevel,winningRule,sameConditions,winningRules,classify,frameIndices} from '../../src/models/reactionRules.ts';
export {roles,lineConditions,stateList,stateKey,choicesOf,restrictionValue,peakStrength,strength,placementLevel,features,matches,ruleMatches,resolveLevel,winningRule,sameConditions,winningRules,classify,frameIndices};

export const bands=['指定なし','～11%','11%超～44%','44%超～88%','88%超～143%','143%超～242%','242%超～484%','484%超'];
export const conditionGroups={
  '状態別の候補':Object.values(roles),
  '快感値を受けた結果':Object.values(outcomes),
  '専用の場面':['挿入','侵入','渇望解除','HP0直前','我慢','素数','極限疲労','飢餓','極限疲労・飢餓'],
  '発生元の制限':['カード除外','敵行動のみ','敵行動以外'],
  '登録枠':['一般']
};
// Saved plans use 一般 for the whole regular pool, including its specialist lines.
export const playerNames=typeof __PLAYER_STATES__==='undefined'?{}:__PLAYER_STATES__;
const stateNames={...playerNames,Infestation:'寄生あり（合計1以上）',Invasion:'侵襲（寄生・挿入・侵入のいずれか）'};
export const stateLabels=Object.fromEntries(Object.entries(stateNames).map(([id,name])=>[stateKey(id),name+' ('+id+')']));
stateLabels['イキ我慢']='我慢中（イキ我慢待機）';
export const desireLevels=['ムラムラ','火照り','快楽焦燥','快楽渇望'];
export const chainLevels=['連続絶頂','イキ地獄','連続アクメ拷問'];
export const conditionLabel=(field,v)=>field==='scenario'?stateLabels[v]??v:field==='state'&&v==='一般'?'通常枠全体':v;
export const fields={
  event:['発生場面',['被快感','初回絶頂','連続絶頂']],mode:['種類',['台詞','思考']],
  state:['台詞の条件',Object.values(conditionGroups).flat()],
  gag:['Gagged 指定',['あり','なし']],limited:['イキ我慢の台詞制限',['あり','なし','発動限定','共通']],
  scenario:['プレイヤーの状態',[...new Set(['追加なし','Breathless',...chainLevels,'Aroused',...desireLevels,'HP 0','満身創痍',
    'Gagged','失神','飢餓','極限疲労','イキ我慢','我慢値あり','素数',...Object.keys(stateLabels)])]],
  outcome:['絶頂関連',['絶頂','非絶頂','イキ我慢発動前','イキ我慢発動','イキ我慢未発動','我慢解放絶頂']],
  contains:['含む語'],level:['共通強さ',7],band:['被快感の段階',7],triggerBand:['絶頂の元の被快感',7],flash:['本来の点滅数',5],
  bang:['！',20],heart:['♡',20],mark:['追加濁点',20],pause:['…',50],length:['文字数',100]
};
export const peakLabels=['初回','点滅 4 回','点滅 3 回','点滅 2 回','点滅 1 回・一括'];
// Editors mutate individual conditions in place. Shared predicate constants
// must not link the inputs of different rows before the first JSON reload.
const rule=(name,out,...when)=>({name,out,when:structuredClone(when),enabled:true});
export const operations={'>=':'以上','<=':'以下','=':'一致','!=':'以外'};
const shortStates=Object.fromEntries(Object.entries(stateNames).map(([id,name])=>[stateKey(id),name]));
shortStates['イキ我慢']='我慢中';
// Only these fields are single-valued. State and scenario may have multiple
// simultaneous values, so disjoint selections in different rows can be valid.
export function contradictoryFields(rule){
  return ['event','mode','gag','limited','outcome'].filter(field=>{
    const conditions=rule.when.filter(([key])=>key===field);
    return conditions.length&&!fields[field][1].some(value=>
      conditions.every(test=>matches({[field]:value},test)));
  });
}
export const choiceLabel=(field,value)=>choicesOf(value).map(v=>
  field==='scenario'?shortStates[v]??v:conditionLabel(field,v)).join(' または ');
export const restrictionLabels={'発動限定':'発動時だけの台詞','あり':'未発動時だけの台詞','共通':'発動・未発動共通の我慢台詞','なし':'未発動限定以外（他の台詞を含む）',all:'すべて',none:'該当なし'};
export function conditionTitle(rule){
  return rule.when.map(([field,op,value])=>{
    if(field==='limited')return 'イキ我慢：'+restrictionLabels[restrictionValue([field,op,value])];
    const label=field==='scenario'?'状態':fields[field][0];
    const text=choiceLabel(field,value);
    const comparison=field==='contains'?(op==='!='?'含まない':'含む'):operations[op];
    return label+'：'+(text===''?'未入力':text)+'('+comparison+')';
  }).join(' ＋ ')||'常に一致';
}
export const ruleName=rule=>rule&&(rule.name.trim()||conditionTitle(rule));

function clearStateNames(plan){
  for(const rule of [...plan.style,...plan.contour]){
    if(rule.when.length!==1)continue;
    const [field,,value]=rule.when[0];
    if(!Array.isArray(value)&&(field==='scenario'||field==='state'&&
      (Object.values(roles).includes(value)||['挿入','侵入','我慢','極限疲労','飢餓','極限疲労・飢餓'].includes(value))))rule.name='';
  }
  return plan;
}

// Upgrade the original A only once. A renamed rule must survive subsequent reloads.
export function upgradeNames(state){
  if(state.autoRuleNames)return state;
  const a=state.plans[0];
  const plans=state.plans.slice();
  if(a.kind===0)plans[0]=clearStateNames(structuredClone(a));
  return {...state,plans,autoRuleNames:true};
}
function validCondition([field,op,value]){
  if(!Object.hasOwn(fields,field)||!Object.hasOwn(operations,op))return false;
  const def=fields[field][1];
  if(!['=','!='].includes(op))return typeof def==='number'&&Number.isFinite(value);
  if(field==='contains')return typeof value==='string';
  if(!Array.isArray(value))return typeof def==='number'?Number.isFinite(value):def.includes(value);
  return value.length>0&&new Set(value).size===value.length&&value.every(v=>
    typeof def==='number'?Number.isInteger(v)&&v>=0&&v<=def:def.includes(v));
}
export function validPlan(p,styles,cry){
  const validRank=r=>Array.isArray(r)&&new Set(r).size===r.length&&r.every(b=>Object.hasOwn(styles,b));
  const levels=(p,k)=>{
    const buckets=p.levels?.[k],ops=p.bounds?.[k];
    return Array.isArray(buckets)&&buckets.length===(k==='peak'?peakLabels.length:7)&&buckets.every(validRank)
      &&Array.isArray(ops)&&ops.length===buckets.length&&ops.every(op=>op==='>='||op==='<=');
  };
  return (p.special==null||typeof p.special==='object'&&!Array.isArray(p.special)&&Object.values(p.special).every(x=>Object.hasOwn(styles,x.bubble)&&Object.hasOwn(cry,x.cry)))&&
      [0,1,2,3].includes(p.kind)&&typeof p.name==='string'&&validRank(p.ep)&&validRank(p.peak)&&levels(p,"ep")&&levels(p,"peak")&&['contour','style'].every(k=>
      Array.isArray(p[k])&&p[k].every(r=>typeof r.name==='string'&&typeof r.enabled==='boolean'&&Object.hasOwn(k==='style'?styles:cry,r.out)
        &&Array.isArray(r.when)&&r.when.every(validCondition)));
}
export function valid(s,styles,cry){
  const index=i=>Number.isInteger(i)&&!!s.plans[i];
  return Array.isArray(s?.plans)&&s.plans.length>=2&&index(s.index)&&index(s.other)&&s.index!==s.other&&
    (Array.isArray(s.scene)?s.scene.every(x=>fields.scenario[1].includes(x)):fields.scenario[1].includes(s.scene))
    &&[s.triggerBand,s.reviewBand].every(n=>n==null||Number.isInteger(n)&&n>=1&&n<=7)
    &&s.plans.every(p=>validPlan(p,styles,cry));
}
const mode=s=>['mode','=',s],state=s=>['state','=',s],event=s=>['event','=',s],word=s=>['contains','=',s];
const min=(k,n)=>[k,'>=',n],max=(k,n)=>[k,'<=',n],low=n=>max('level',n),high=n=>min('level',n);
const thought=mode('思考'),voice=mode('台詞'),ep=event('被快感'),repeat=event('連続絶頂');
const start=[
  rule('考えながら数える','normal',state('素数'),low(2)),
  rule('数が続かない','lean',state('素数'),high(7)),
  rule('言い直し','waist',state('素数'),['level','=',5]),
  rule('数える間が延びる','loose',state('素数')),
  rule('息が尽きる','lean',word('真っ白,考えられない,力が入らない,くるしい'),high(4)),
  rule('上限手前の迷い','waist',state('我慢'),['band','=',2],['limited','=','あり']),
  rule('我慢の限界','lean',state('我慢'),word('休ませて')),
  rule('耐えた後のつぶやき','normal',state('我慢'),word('平気,耐えた。')),
  rule('弱い刺激への反射','sharp',voice,min('band',1),max('band',1),word('っ'),['contains','!=','んっ']),
  rule('余力のある我慢','normal',state('我慢'),thought,word('平気,耐え,負け,落ち着,何も考えるな,頑張,危なっ,まだ、大丈夫')),
  rule('こらえる声','sharp',state('我慢'),voice,word('！,だめ,我慢,まって')),
  rule('抑えた思考','waist',state('我慢'),thought,min('band',2),['limited','=','あり']),
  rule('我慢の余韻','loose',state('我慢')),
  rule('弱々しい拒否','lean',word('ぃ…ゃ')),
  rule('疲れを訴える','waist',word('きつい')),
  rule('激しい声の反復','double',repeat,voice,high(6),min('bang',2)),
  rule('限界の吐息','lean',word('息が,はぁ゛,もう、無理'),repeat),
  rule('途切れる息','waist',voice,word('はっ……♡,休ませて,堕ちる,暇がない,息がっ,～ぁ～')),
  rule('意識が遠い','loose',voice,word('ぼうっと'),repeat),
  rule('ほとんど無音','normal',ep,low(1),['length','<=',3],['contains','!=','っ,ぁ,んん']),
  rule('高い刺激・声が割れる','double',voice,min('band',7),min('mark',2)),
  rule('高い刺激・叫び','twitch',voice,min('band',7)),
  rule('声の後の独白','sharp',voice,min('bang',1),word('(')),
  rule('ためらい・脱力','waist',ep,word('まって,だめかも,震えて,ぼうっと,おかしくなる')),
  rule('短い驚き','sharp',ep,voice,low(4),word('すごい,強いぃ,イきそう,だめ、まだ,我慢っ,身体が…？')),
  rule('軽い刺激の思考','loose',thought,ep,low(4)),
  rule('短い思考','loose',thought,low(5),max('length',12),max('heart',0)),
  rule('心の声が重なる','lean',thought,min('heart',3)),
  rule('思考の限界','lean',thought,high(6)),
  rule('思考が崩れる','waist',thought,high(3)),
  rule('声が割れる','double',voice,high(6),min('mark',1)),
  rule('強い衝撃','twitch',voice,high(5)),
  rule('叫びが重なる','twitch',voice,min('bang',2)),
  rule('強い感情','twitch',voice,min('heart',2),word('～,待って')),
  rule('感嘆・短い叫び','sharp',voice,min('bang',1)),
  rule('弱い吐息','loose')
];
const simple=[
  rule('思考・強','lean',thought,high(6)),rule('思考・中','waist',thought,high(3)),rule('思考・弱','loose',thought),
  rule('追加濁点','double',min('mark',1)),rule('強い声','twitch',high(5)),
  rule('感嘆','sharp',min('bang',1)),rule('短い声','loose')
];
const compact=[
  rule('数え始め','normal',state('素数'),low(2)),
  rule('耐えている間','normal',state('我慢'),thought,word('耐え,まだ,大丈夫,負け,平気,落ち着')),
  rule('我慢中の思考','loose',state('我慢'),thought),
  rule('力が抜ける','lean',word('力が入らない,考えられない,くるしい')),
  rule('息切れ','waist',word('息が,まって,だめかも,ぼうっと,震えて')),
  rule('途切れる思考','lean',thought,high(6)),
  rule('強い思考','waist',thought,high(3)),
  rule('弱い思考','loose',thought),
  rule('強い濁点','double',min('mark',1),high(6)),
  rule('反復する声','twitch',high(5)),
  rule('感嘆の連続','twitch',min('bang',2)),
  rule('声を張る','sharp',min('bang',1)),
  rule('短い反射','sharp',word('すごい,強い,我慢,だめ,イきそう')),
  rule('小さな声','loose')
];
// Kept flat for JSON and editing. Earlier rows have priority within each branch.
const hold=state('我慢'),prime=state('素数'),fired=['outcome','=','イキ我慢発動'];
const general=[
  rule('数え始め','normal',prime,low(2)),
  rule('数え方が崩れる','lean',prime,high(7)),
  rule('数えながら息が乱れる','waist',prime,high(5)),
  rule('数えながら耐える','loose',prime),

  rule('弱い刺激を受け流す','normal',hold,low(1),min('length',5)),
  rule('我慢が発動・限界','lean',hold,fired,high(7)),
  rule('我慢が発動・強い余韻','waist',hold,fired,high(6)),
  rule('我慢が発動・静かな反応','loose',hold,fired,max('bang',0)),
  rule('こらえる声','sharp',hold,voice,high(3)),
  rule('気を張る思考','normal',hold,thought,min('bang',1)),
  rule('静かに耐えている途中','waist',hold,['outcome','=','イキ我慢未発動'],high(2),max('bang',0)),

  rule('限界の思考','lean',thought,high(6)),
  rule('感情があふれる','lean',thought,min('heart',3)),
  rule('初回の短い反応','loose',thought,event('初回絶頂'),max('bang',1),max('heart',0)),
  rule('強い思考','waist',thought,high(3)),
  rule('言葉にならない間','normal',thought,max('length',3),min('pause',2)),
  rule('静かな思考','loose',thought),

  rule('息が何度も途切れる','lean',voice,min('pause',7),max('bang',1)),
  rule('強い濁点','double',voice,high(6),min('mark',2)),
  rule('限界での絶叫','double',voice,high(7),min('bang',2)),
  rule('連続で声が濁る','double',voice,repeat,high(7),min('mark',1)),
  rule('強い声','twitch',voice,high(5),min('bang',1)),
  rule('重なる感嘆','twitch',voice,min('bang',2)),
  rule('初回に弾む声','twitch',voice,event('初回絶頂'),min('heart',2)),
  rule('声を張る','sharp',voice,min('bang',1)),
  rule('長く力が抜ける','waist',voice,high(3),min('length',13)),
  rule('反射的な声','sharp',voice,ep,high(3),max('heart',0)),
  rule('声にならない間','normal',voice,max('length',3),min('pause',2)),
  rule('小さな声','loose',voice)
];
const rules=[
  rule('連続アクメ拷問','overload',['scenario','=','連続アクメ拷問']),
  rule('息が続かない','gasp',['scenario','=','Breathless']),
  rule('快楽渇望','avalanche',['scenario','=','快楽渇望']),
  rule('興奮状態','heart',['scenario','=','Aroused']),
  rule('極限疲労','pant',state('極限疲労')),
  rule('飢餓','dizzy',state('飢餓')),
  rule('数字に集中','cloud',state('素数'),low(2)),
  rule('意識がぼやける','bleed',thought,word('頭,意識,考えられ,わから,真っ白')),
  rule('一括処理','overload',['flash','=',0]),
  rule('混じる息','gasp',word('息が,息も,くるしい,苦しい'),high(4)),
  rule('ハートが連なる','avalanche',min('heart',3),high(4))
];
// Convert a legacy order once, including its nearest-frame fallback for sparse lists.
function withLevels(plan){
  function expand(order){
    return Array.from({length:7},(_,n)=>{
      const bucket=order.filter((_,i)=>(order.length===1?3:Math.round(i*6/(order.length-1)))===n);
      if(!bucket.length&&order.length)bucket.push(order[Math.round((order.length-1)*n/6)]);
      return bucket;
    });
  }
  if(plan.bounds!==undefined)return plan;
  const {ep,peak}=plan.levels??{ep:expand(plan.ep),peak:expand(plan.peak)};
  if(peak.length!==7||ep.length!==7)throw Error('Invalid legacy levels');
  // Legacy peak 1 and 2 had no matching lines. Preserve the five reachable pools.
  return {...plan,levels:{ep,peak:peak.slice(2)},bounds:{ep:Array(7).fill('<='),peak:Array(peakLabels.length).fill('<=')}};
}
export function loadPlans(s,styles,cry){
  if(!s)return null;
  try{
    const result={...s,plans:s.plans.map(withLevels)};
    return valid(result,styles,cry)?result:null;
  }catch{return null}
}
// Migrate a saved workspace once, even if the user later deletes D.
// Only replace the contour list. All other settings start as an independent snapshot.
export function withPlanD(state){
  if(state.addedPlanD||state.plans.some(p=>p.kind===3))return state;
  const source=state.plans.findIndex(p=>p.kind===0);
  if(source<0)return state;
  const {kind,name,contour}=preset(3);
  const d={...structuredClone(state.plans[source]),kind,name,contour};
  return {...state,addedPlanD:true,plans:[...state.plans,d],index:state.plans.length,other:source};
}
export function preset(kind=0){
  const plan=withLevels(structuredClone({kind,name:['A　文脈優先','B　強さ優先','C　折衷案','D　場面と記号'][kind],
    contour:[start,simple,compact,general][kind],style:kind===1?[]:rules,
    ep:['cloud','milk','pant','dizzy','heart','honey','splash','bleed','gasp','nectar','breach','avalanche','pulse','rupture','overload'],
    peak:['heart','honey','nectar','splash','burst','avalanche','bleed','gasp','breach','pulse','rupture','overload']}));
  return kind===0?clearStateNames(plan):plan;
}
// A missing source means copy from the palette. Never remove the original on a duplicate drop.
export function assignLevel(plan,k,id,to,from=null){
  const pools=plan.levels[k];
  if(!plan[k].includes(id)||!pools[to]||pools[to].includes(id))return false;
  if(from!==null){
    const i=pools[from]?.indexOf(id)??-1;
    if(i<0)return false;
    pools[from].splice(i,1);
  }
  pools[to].push(id);
  return true;
}
// Show the grouping while editing, even when the state isn't encoded in a line's registration.
export function lotteryIndices(plan){
  const grouped=new Set(),list=plan.style;
  for(let i=0;i<list.length;){
    let end=i+1;
    while(sameConditions(list[i],list[end]))end++;
    if(end>i+1)for(const [active,events] of [[plan.ep,['被快感']],[plan.peak,['初回絶頂','連続絶頂']]]){
      if(!events.some(event=>list[i].when.every(test=>test[0]!=='event'||matches({event},test))))continue;
      let first=i;
      while(first<end&&(!list[first].enabled||!active.includes(list[first].out)))first++;
      if(first===end)continue;
      const indices=frameIndices(list,first,active);
      if(indices.length>1)for(const index of indices)grouped.add(index);
    }
    i=end;
  }
  return grouped;
}

export function gamePatch({ep,peak,levels,bounds,contour,style,special={}},inventory){
  const byKey=new Map(inventory.map(r=>[r.fixed.key,r]));
  const overrides=Object.entries(special).map(([key,{bubble,cry}])=>{
    const row=byKey.get(key);
    if(!row)throw Error('現在の定義にない専用枠があります。参照先の台詞と発生条件を確認してください。');
    const {file,scope,condition,text,gag,fixed}=row;
    return {slot:row.slot,key,file,scope,condition,text,gag,original:{bubble:fixed.bubble,cry:fixed.cry},bubble,cry};
  });
  const multiple=[...style,...contour].some(rule=>rule.when.some(([, ,v])=>Array.isArray(v)));
  const extended=style.some((rule,i)=>sameConditions(rule,style[i-1]))||
    [...style,...contour].some(rule=>rule.when.some(([key,,v])=>key==='outcome'||key==='limited'&&choicesOf(v).some(x=>['発動限定','共通'].includes(x))||key==='scenario'&&
      choicesOf(v).some(x=>[...desireLevels.slice(0,3),'連続絶頂','我慢値あり'].includes(x))));
  return {format:'stts-reaction-rules',version:extended?3:multiple?2:1,ep,peak,levels,bounds,style,contour,overrides};
}

export function importPatch(raw,state,inventory){
  const {version,ep,peak,levels,bounds,style,contour,overrides}=raw;
  const keys=new Set(inventory.map(r=>r.fixed.key));
  if(raw.format!=='stts-reaction-rules'||![1,2,3].includes(version)||overrides.some(o=>!keys.has(o.key)))throw Error('Unknown reaction patch');
  const imported={name:'本体用JSON',kind:0,ep,peak,levels,bounds,style,contour,
    special:Object.fromEntries(overrides.map(({key,bubble,cry})=>[key,{bubble,cry}]))};
  return {...state,plans:[...state.plans,imported],other:state.index,index:state.plans.length};
}

// The editor owns one mutable ruleset. Keep a separate snapshot for comparison,
// including when both bindings initially point at the same JSON.
export function studioRules({applied,initial,reportMissing},inventory){
  const known=new Set(inventory.map(row=>row.fixed.key));
  const read=(raw,name)=>{
    const patch=structuredClone(raw);
    const missing=patch.overrides.filter(o=>!known.has(o.key));
    if(missing.length){
      if(name==='編集中')reportMissing(missing);
      patch.overrides=patch.overrides.filter(o=>known.has(o.key));
    }
    const [plan]=importPatch(patch,{plans:[]},inventory).plans;
    return {...plan,name};
  };
  return {plans:[read(initial,'編集中'),read(applied,'本体')],index:0,other:1,scene:'追加なし',autoRuleNames:true};
}
export function outputChanged({a,b}){
  return a.cry!==b.cry||a.bubble!==b.bubble;
}
