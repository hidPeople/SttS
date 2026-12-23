import fs from 'node:fs';
import ts from 'typescript';

const eventNames = {PlayerEpDamageQuote:'被快感',PlayerOrgasmFirstQuote:'初回絶頂',PlayerOrgasmRepeatQuote:'連続絶頂'};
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
        const ep=event==='被快感', weak=opts.has('Starvation')||opts.has('ExtremeFatigue');
        const state=opts.has('Starvation')?'飢餓':weak?'極限疲労':opts.has('epHoldCardRoll_countPrimes')?'素数':opts.has('epHoldArmed')?'我慢':'一般';
        const band=ep&&!weak?[11,44,88,143,242,484,Infinity].indexOf(Number(opts.get('epDamagePercentOfRange')??Infinity))+1:null;
        const flash=event==='連続絶頂'?Number(opts.get('flashCount')):null;
        if(band===0||Number.isNaN(flash))throw Error('Unknown trigger at '+row);
        const limited=(prop(line,'conditions')?.elements??[]).some(c=>prop(c.arguments[2],'valueKey')?.text==='epHoldTriggered'&&prop(c.arguments[2],'value')?.getText(source)==='false');
        rows.push({event,text,row,band,flash,state,gag:opts.has('Gagged'),limited});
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
    const list=queue.get(r.event+r.text);
    if(!list?.length||!list[0].review||list.some(i=>i.review!==list[0].review))throw Error('Review mismatch at '+r.row);
    Object.assign(r,list.sort((a,b)=>a.id-b.id).shift());
  }
  if(rows.length!==283||new Set(rows.map(r=>r.id)).size!==283||[...queue.values()].some(q=>q.length))throw Error('Expected 283 reviewed definitions');
  return rows;
}
