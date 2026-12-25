import {reactionLine} from '../../src/models/reactionLayout.ts';

export const bands=['指定なし','～11%','11%超～44%','44%超～88%','88%超～143%','143%超～242%','242%超～484%','484%超'];
export const roles={torture:'連続アクメ拷問',hell:'イキ地獄',craving:'快楽渇望',breathless:'息も絶え絶え',
  battered:'満身創痍',aroused:'興奮状態',general:'一般時',common:'共通'};
const outcomes={peak:'絶頂直前',below:'非絶頂'};
export const conditionGroups={
  '状態別の候補':Object.values(roles),
  '快感値を受けた結果':Object.values(outcomes),
  '専用の場面':['挿入','侵入','渇望解除','HP0直前','我慢','素数','極限疲労','飢餓','極限疲労・飢餓'],
  '発生元の制限':['カード除外','敵行動のみ','敵行動以外'],
  '登録枠':['一般']
};
// Saved plans use 一般 for the whole regular pool, including its specialist lines.
export const playerNames=typeof __PLAYER_STATES__==='undefined'?{}:__PLAYER_STATES__;
export const stateKey=id=>id==='Battered'?'満身創痍':id;
export const stateList=v=>(Array.isArray(v)?v:[v]).filter(x=>x&&x!=='追加なし');
export const stateLabels=Object.fromEntries(Object.entries(playerNames).map(([id,name])=>[stateKey(id),name+' ('+id+')']));
export const conditionLabel=(field,v)=>field==='scenario'?stateLabels[v]??v:field==='state'&&v==='一般'?'通常枠全体':v;
export function lineConditions(r,acting=r.acting){
  return [...(acting??[]).map(k=>roles[k]),outcomes[r.epOutcome],r.origin].filter(Boolean);
}
export const fields={
  event:['発生場面',['被快感','初回絶頂','連続絶頂']],mode:['種類',['台詞','思考']],
  state:['台詞の条件',Object.values(conditionGroups).flat()],
  gag:['Gagged 指定',['あり','なし']],limited:['未発動限定',['あり','なし']],
  scenario:['プレイヤーの状態',[...new Set(['追加なし','Breathless','Aroused','快楽渇望','連続アクメ拷問','HP 0','イキ地獄','満身創痍',
    'Gagged','失神','飢餓','極限疲労','イキ我慢','素数',...Object.keys(stateLabels)])]],
  contains:['含む語'],level:['共通強さ',7],band:['被快感の段階',7],triggerBand:['絶頂の元の被快感',7],flash:['本来の点滅数',4],
  bang:['！',20],heart:['♡',20],mark:['追加濁点',20],pause:['…',50],length:['文字数',100]
};
export const peakLabels=['初回','点滅 4 回','点滅 3 回','点滅 2 回','点滅 1 回・一括'];
// Keep saved thresholds in their five original slots. Display the common strength everywhere.
const offset=k=>k==='peak'?2:0;
export const strength=(k,slot)=>slot+offset(k);
export const placementLevel=f=>f.level-offset(f.event==='被快感'?'ep':'peak');
export const peakStrength=(base,rank)=>Math.max(base,rank??0);
export const features=(r,scenario='追加なし',rank=null,acting=r.acting)=>{
  const {speech,text}=reactionLine('cloud',r.text);
  const count=re=>text.match(re)?.length??0;
  // Use the branch in the data, never the shortened number of rendered flashes.
  const base=r.event==='初回絶頂'?3:r.event==='連続絶頂'?Math.min(7,8-(r.flash??4)):null;
  // Keep band exclusive to damage quotes so their existing rules cannot match peaks.
  const triggerBand=base===null?null:rank;
  const band=r.band??(['挿入','侵入'].includes(r.state)?Math.min(r.range[1],Math.max(r.range[0],rank??1)):null);
  const level=base===null?band??1:peakStrength(base,triggerBand);
  return {event:r.event,mode:speech?'台詞':'思考',scenario,level,base,triggerBand,state:r.state,band,flash:r.flash,
    fixed:r.fixed,conditions:lineConditions(r,acting),
    gag:r.gag?'あり':'なし', limited:r.limited?'あり':'なし',contains:text, bang:count(/[!！]/g),
    heart:count(/[♡♥]/g),mark:count(/[゛\u3099]/g),pause:count(/…/g),length:[...text].length};
};
export function matches(f,[k,op,v]){
  if(f[k]==null)return false;
  if(k==='scenario'){
    const active=stateList(f.scenario);
    const found=v==='追加なし'?!active.length:active.includes(v);
    return op==='!='?!found:found;
  }
  if(k==='state'){
    const found=f.state===v||f.conditions.includes(v);
    return op==='!='?!found:found;
  }
  if(k==='contains'){
    const terms=v.split(/[,、，\n]/).map(s=>s.trim()).filter(Boolean);
    if(!terms.length)return false;
    const found=terms.some(term=>f.contains.includes(term));
    return op==='!='?!found:found;
  }
  return op==='>='?f[k]>=v:op==='<='?f[k]<=v:op==='!='?f[k]!==v:f[k]===v;
}
const rule=(name,out,...when)=>({name,out,when,enabled:true});
export const operations={'>=':'以上','<=':'以下','=':'一致','!=':'以外'};
export function valid(s,styles,cry){
  const validRank=r=>Array.isArray(r)&&new Set(r).size===r.length&&r.every(b=>Object.hasOwn(styles,b));
  const levels=(p,k)=>{
    const buckets=p.levels?.[k],ops=p.bounds?.[k];
    return Array.isArray(buckets)&&buckets.length===(k==='peak'?peakLabels.length:7)&&buckets.every(validRank)
      &&Array.isArray(ops)&&ops.length===buckets.length&&ops.every(op=>op==='>='||op==='<=');
  };
  const index=i=>Number.isInteger(i)&&!!s.plans[i];
  return Array.isArray(s?.plans)&&s.plans.length>=2&&index(s.index)&&index(s.other)&&s.index!==s.other&&
    (Array.isArray(s.scene)?s.scene.every(x=>fields.scenario[1].includes(x)):fields.scenario[1].includes(s.scene))
    &&(s.triggerBand==null||Number.isInteger(s.triggerBand)&&s.triggerBand>=1&&s.triggerBand<=7)
    &&s.plans.every(p=>(p.special==null||typeof p.special==='object'&&!Array.isArray(p.special)&&Object.values(p.special).every(x=>Object.hasOwn(styles,x.bubble)&&Object.hasOwn(cry,x.cry)))&&
      [0,1,2].includes(p.kind)&&typeof p.name==='string'&&validRank(p.ep)&&validRank(p.peak)&&levels(p,"ep")&&levels(p,"peak")&&['contour','style'].every(k=>
      Array.isArray(p[k])&&p[k].every(r=>typeof r.name==='string'&&typeof r.enabled==='boolean'&&Object.hasOwn(k==='style'?styles:cry,r.out)
        &&Array.isArray(r.when)&&r.when.every(([f,o,v])=>Object.hasOwn(fields,f)&&Object.hasOwn(operations,o)&&
          (f==='contains'?typeof v==='string':typeof fields[f][1]==='number'?Number.isFinite(v):fields[f][1].includes(v))))));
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
export function preset(kind=0){
  return withLevels(structuredClone({kind,name:['A　文脈優先','B　強さ優先','C　折衷案'][kind],
    contour:[start,simple,compact][kind],style:kind===1?[]:rules,
    ep:['cloud','milk','pant','dizzy','heart','honey','splash','bleed','gasp','nectar','breach','avalanche','pulse','rupture','overload'],
    peak:['heart','honey','nectar','splash','burst','avalanche','bleed','gasp','breach','pulse','rupture','overload']}));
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
// Only the two adjacent occupied thresholds bound a gap. A more distant
// threshold cannot bypass an intervening placement.
export function resolveLevel(plan,k,level){
  const slots=plan.levels[k],ops=plan.bounds[k];
  const occupied=i=>slots[i]?.some(id=>plan[k].includes(id));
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
export function classify(plan,f,draw){
  if(f.fixed){
    const {bubble,cry}=plan.special?.[f.fixed.key]??f.fixed;
    return {fixed:true,bubble,cry,contour:-1,style:-1,source:null,pool:[bubble]};
  }
  const k=f.event==='被快感'?'ep':'peak',active=plan[k];
  const match=rows=>rows.findIndex(r=>r.enabled&&r.when.every(c=>matches(f,c))&&(rows!==plan.style||active.includes(r.out)));
  const contour=match(plan.contour),style=match(plan.style);
  const source=style<0?resolveLevel(plan,k,placementLevel(f)):null;
  const pool=source===null?[]:plan.levels[k][source-1].filter(id=>active.includes(id));
  // Keep the original text-based pick until this line is explicitly rerolled.
  let hash=5381;
  for(const ch of f.contains)hash=(Math.imul(hash,33)^ch.codePointAt(0))>>>0;
  const index=draw===undefined?hash%(pool.length||1):Math.floor(draw*pool.length);
  const bubble=plan.style[style]?.out??pool[index]??null;
  return {contour,style,source,cry:plan.contour[contour]?.out??'normal',bubble,pool:style<0?pool:[bubble]};
}

export function gamePatch({ep,peak,levels,bounds,contour,style,special={}},inventory){
  const byKey=new Map(inventory.map(r=>[r.fixed.key,r]));
  const overrides=Object.entries(special).map(([key,{bubble,cry}])=>{
    const row=byKey.get(key);
    if(!row)throw Error('現在の定義にない専用枠があります。全案をJSON保存して確認してください。');
    const {file,scope,condition,text,gag,fixed}=row;
    return {key,file,scope,condition,text,gag,original:{bubble:fixed.bubble,cry:fixed.cry},bubble,cry};
  });
  return {format:'stts-reaction-rules',version:1,ep,peak,levels,bounds,style,contour,overrides};
}

export function importPatch(raw,state,inventory){
  const {version,ep,peak,levels,bounds,style,contour,overrides}=raw;
  const keys=new Set(inventory.map(r=>r.fixed.key));
  if(raw.format!=='stts-reaction-rules'||version!==1||overrides.some(o=>!keys.has(o.key)))throw Error('Unknown dedicated line');
  const imported={name:'本体用JSON',kind:0,ep,peak,levels,bounds,style,contour,
    special:Object.fromEntries(overrides.map(({key,bubble,cry})=>[key,{bubble,cry}]))};
  return {...state,plans:[...state.plans,imported],other:state.index,index:state.plans.length};
}
