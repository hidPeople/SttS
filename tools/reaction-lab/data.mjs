import fs from 'node:fs';
import ts from 'typescript';

const eventNames = {PlayerOrgasmFatalQuote:'初回絶頂',PlayerEpDamageQuote:'被快感',PlayerOrgasmFirstQuote:'初回絶頂',PlayerOrgasmRepeatQuote:'連続絶頂'};
const fatalRoles={DesperateToCum:'craving',MultipleOrgasmsTorture:'torture',OrgasmsHell:'hell'};
const shapes = ['normal','sharp','twitch','double','loose','waist','lean'];
const headings = ['現状維持','叫び Lv1 鋭角','叫び Lv2 ひきつり','叫び Lv3 二重の角','ふにゃ Lv1 緩み','ふにゃ Lv2 くびれ','ふにゃ Lv3 片寄り'];
export const here = new URL('../../',import.meta.url);
export const read = path => fs.readFileSync(new URL(path,here),'utf8');

// Review headings are labels only. Resolve the old links by event, text and occurrence,
// and reject ambiguous edits instead of relying on an offset in the TypeScript file.
export function dataset(){
  const source=ts.createSourceFile('flavorCatalog.ts',read('src/data/flavorCatalog.ts'),ts.ScriptTarget.Latest,true);
  const table=source.statements.flatMap(s=>s.declarationList?.declarations??[]).find(d=>d.name.text==='GLOBAL_FLAVORS').initializer;
  const prop=(obj,key)=>obj.properties.find(p=>p.name.text===key)?.initializer;
  const rows=[];
  const oldText=new Map([
    ['「ん……この感じヤバいっ…」','「ん……この感じっ…」'],
    ['「（ん……この感じヤバいっ…）」','「（ん……この感じっ…）」'],
    ['「（膝が…震えて…）」','「んっ……(膝が…震えて…)」'],
    ['「（頭がぼうっとする…）」','「はぁ……(頭がぼうっとする…)」'],
    ['「（もう…力が入らない…）」','「んんぁ～♡ (もう…力が入らない…)」'],
    ['「（体が震える…！）」','「はぁっ♡ (体が震える…！)」'],
  ]);
  for(const entry of table.properties){
    const event=eventNames[entry.name?.expression?.name?.text];
    if(!event)continue;
    for(const group of entry.initializer.elements){
      const conditions=prop(group,'conditions')?.elements??[];
      const opts=new Map(conditions.map(c=>{
        const opt=c.arguments[2],key=['valueKey','status','playerState'].map(k=>prop(opt,k)?.text).find(Boolean);
        return [key,prop(opt,'value')?.getText(source)??true];
      }));
      for(const line of prop(group,'lines').elements){
        const text=prop(line,'text').arguments[1].text;
        const row=source.getLineAndCharacterOfPosition(line.getStart(source)).line+1;
        const ep=event==='被快感',fatal=entry.name.expression.name.text==='PlayerOrgasmFatalQuote';
        const weak=conditions.some(c=>prop(c.arguments[2],'statuses')?.elements.some(e=>e.text==='ExtremeFatigue'));
        const state=fatal?'HP0直前':opts.has('cravingReleased')?'渇望解除':weak?'極限疲労・飢餓':
          opts.has('epInsert')?'挿入':opts.has('epIntruded')?'侵入':
          opts.has('Starvation')?'飢餓':opts.has('ExtremeFatigue')?'極限疲労':opts.has('epHoldCardRoll_countPrimes')?'素数':opts.has('epHoldArmed')?'我慢':'一般';
        const band=opts.has('epSpecialRank')?Number(opts.get('epSpecialRank')):
          ep&&['我慢','素数','一般'].includes(state)?[11,44,88,143,242,484,Infinity].indexOf(Number(opts.get('epDamagePercentOfRange')??Infinity))+1:null;
        const flash=opts.has('flashCount')?Number(opts.get('flashCount')):null;
        if(band===0||Number.isNaN(flash))throw Error('Unknown trigger at '+row);
        // Fatal lines have direct group-level status checks instead of an acting pool.
        const acting=fatal?conditions.flatMap(c=>{
          const opt=c.arguments[2];
          return [prop(opt,'status'),...prop(opt,'statuses')?.elements??[]].map(x=>fatalRoles[x?.text]).filter(Boolean);
        }):prop(line,'acting')?.elements.map(el=>el.text);
        const epOutcome=prop(line,'epOutcome')?.text??(opts.has('epSpecialRank')?(band===4?'below':'peak'):undefined);
        const tests=prop(line,'conditions')?.elements??[];
        const test=k=>tests.find(c=>prop(c.arguments[2],'valueKey')?.text===k);
        const value=c=>prop(c.arguments[2],'value').getText(source);
        const limited=!!test('epHoldTriggered')&&value(test('epHoldTriggered'))==='false';
        const origin=test('epDamageFromCard')?'カード除外':test('epDamageFromEnemy')?
          (value(test('epDamageFromEnemy'))==='true'?'敵行動のみ':'敵行動以外'):'';
        const range=[1,7];
        for(const c of tests)if(prop(c.arguments[2],'valueKey')?.text==='epRank')range[c.arguments[1].text==='gte'?0:1]=Number(value(c));
        const gag=opts.has('Gagged')||fatal&&text.startsWith('「（');
        rows.push({event,text,row,band,flash,state,gag,limited,acting,epOutcome,origin,range});
      }
    }
  }
  const queue=new Map();
  let label;
  for(const line of read('docs/outputs/reaction-cry-review.md').split('## 参考　被快感と絶頂のログ')[1].split(/\r?\n/)){
    if(line.startsWith('### '))label=shapes[headings.indexOf(line.slice(4).split('（')[0])];
    for(const [,event,id] of line.matchAll(/(初回絶頂|連続絶頂|被快感) \[(\d+)\]/g)){
      const key=event+line.split('|')[1].trim();
      if(!queue.has(key))queue.set(key,[]);
      queue.get(key).push({review:label,id:+id});
    }
  }
  for(const r of rows){
    const list=queue.get(r.event+(oldText.get(r.text)??r.text));
    if(!list?.length){r.id=10000+r.row;continue;}
    if(oldText.has(r.text))r.revised=true;
    if(!list?.length||!list[0].review||list.some(i=>i.review!==list[0].review))throw Error('Review mismatch at '+r.row);
    Object.assign(r,list.sort((a,b)=>a.id-b.id).shift());
  }
  if(rows.filter(r=>r.review).length!==283||new Set(rows.map(r=>r.id)).size!==rows.length||[...queue.values()].some(q=>q.length))throw Error('Expected 283 reviewed definitions');
  return rows;
}
