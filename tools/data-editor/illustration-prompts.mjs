import fs from 'node:fs/promises';
import path from 'node:path';
import { analyze,hash } from './schema.mjs';
import { atomicWrite } from './transaction.mjs';

const sections=['通常カード','プロローグ専用カード','通常イベントスチル','プロローグイベントスチル'];
const entries=n=>n?.entries??[];
const field=(n,key)=>entries(n).find(e=>e.key===key)?.node;
const local=n=>n?.args?.[1]?.value;
const label=value=>String(value).replace(/[\r\n\x60]/g,' ').trim();
const quote=v=>'\x60'+label(v)+'\x60';
export function promptTargets(program,root){
    const read=file=>{
        const model=analyze(program,root,'src/data/'+file+'.ts');
        return name=>model.declarations.find(d=>d.name===name)?.node;
    };
    const art=read('cardAppearance'), events=read('conversations');
    const placements=art('CARD_ARTWORK'),variants=art('CARD_ARTWORK_VARIANTS');
    const intro=field(read('eventBattles')('EVENT_BATTLES'),'prologue');
    const deck=new Set([...(field(intro,'deckIds')?.items??[]),...(field(intro,'beforeDrawEvents')?.items??[]).flatMap(n=>field(n,'cardIds')?.items??[])].map(n=>n.value));
    const targets=[];
    for(const {key:id,node} of entries(read('cards')('CARD_DEFINITIONS'))){
        if(!id)continue;
        const config=field(placements,id);
        if(config?.kind==='string')continue;
        const name=local(field(node.args?.[0]??node,'name'))??id;
        const parts=field(variants,id)?.items?.map(n=>n.value)??[];
        for(const category of ['normal','prologue']){
            const slots=entries(config).map(e=>e.key).filter(k=>k?.startsWith(category));
            if(category==='prologue'&&!deck.has(id)&&!slots.length)continue;
            const specific=slots.filter(k=>k!==category).map(k=>k.slice(category.length));
            const list=parts.length?(category==='normal'||!specific.length?parts:specific):[''];
            for(const part of new Set([...list,...specific])){
                targets.push({section:sections[Number(category==='prologue')],id,name,part,
                    file:'card/'+id+part+'_'+category+'.png'});
            }
        }
    }
    for(const {key:id,node} of entries(events('CONVERSATIONS'))){
        const meta=field(events('CONVERSATION_EVENTS'),id);
        const prologue=field(meta,'category')?.value==='prologue'||id.startsWith('prologue');
        const name=local(field(meta,'title'))??id;
        const files=new Set((node.items??[]).map(page=>field(page,'background')?.value).filter(f=>f?.startsWith('event/')));
        for(const file of files)targets.push({section:sections[prologue?3:2],id,name,file});
    }
    return targets;
}

// Keep offsets in the original Markdown. Only replace a selected fenced body.
function scan(text){
    const rows=[], headings=[], counts=new Map();
    let section='',title='',subtitle='',id='',file='',open;
    for(const match of text.matchAll(/^([^\r\n]*)(?:\r?\n|$)/gm)){
        const line=match[1],at=match.index;
        if(open){
            if(!/^\x60{3}\s*$/.test(line))continue;
            const raw=text.slice(open.start,at);
            if(open.edit){
                const base=section+'|'+(file||id+'|'+title+'|'+subtitle);
                const n=counts.get(base)??0;counts.set(base,n+1);
                rows.push({key:base+'|'+n,section,name:title,subtitle,id,file,start:open.start,end:at,
                    text:raw.replace(/\r?\n$/,'').replace(/\r\n/g,'\n')});
            }
            open=null;file='';continue;
        }
        if(line.startsWith('\x60\x60\x60')){
            open={start:at+match[0].length,edit:/^\x60{3}(?:text)?\s*$/.test(line)&&section!=='追加用の雛形'};continue;
        }
        if(line.startsWith('## ')){
            section=line.slice(3).trim();title=subtitle=id=file='';headings.push({section,at});
        }else if(line.startsWith('### ')){
            title=line.slice(4).trim();subtitle=id=file='';
            headings.push({section,at,title});
        }else if(line.startsWith('#### '))subtitle=line.slice(5).trim();
        const ref=line.match(/^- (?:カード|会話)ID：\x60([^\x60]+)\x60/);
        if(ref){id=ref[1];headings.at(-1).id=id;}
        const path=line.match(/^- 画像ファイル：\x60assets\/image\/([^\x60]+)\x60/);
        if(path)file=path[1];
    }
    if(open)throw Error('閉じていないコード枠があります。Markdownを確認してください。');
    return {rows,headings};
}
export function promptCatalog(text,targets){
    const {rows,headings}=scan(text);
    const known=new Set(rows.map(r=>r.file));
    for(const target of targets){
        const {section,id,file}=target;
        if(known.has(file))continue;
        if(!/^(card|event)\/[^\\/\x60\r\n]+\.(png|jpe?g|webp)$/i.test(file))continue;
        known.add(file);
        const parent=headings.findIndex(h=>h.section===section&&h.id===id&&h.title);
        const group=headings.findIndex(h=>h.section===section&&!h.title);
        if(group<0)throw Error('見出しが見つかりません。'+section);
        const anchor=parent<0?headings.find((h,i)=>i>group&&!h.title):headings[parent+1];
        rows.push({...target,key:'add|'+file,missing:true,append:parent>=0,start:anchor?.at??text.length,text:'未記入'});
    }
    return {revision:hash(text),rows};
}
function template(r,includeHead,body){
    const intro=r.section.startsWith('プロローグ'),card=r.file.startsWith('card/');
    const title=label(r.name),wardrobe=intro?'プロローグ':'通常';
    const head=card?'### '+title+' '+label(r.id)+'\n\n- カードID：'+quote(r.id):
        '### '+title+'\n\n- 会話ID：'+quote(r.id)+'\n- 区分：'+wardrobe+'\n- 背景・明かり：未記入。\n- 服装・外見：'+wardrobe+'の共通情報を基準とする。\n- イベント固有の変更点：未記入。';
    const sub=card?(r.part||!includeHead?'#### '+(r.part?'部位 '+label(r.part):'共通画像')+'\n\n':''):
        '#### スチル '+label(path.parse(r.file).name)+'\n\n- 種類：スチル\n';
    return (includeHead?head+'\n\n':'')+sub+'- 画像ファイル：'+quote('assets/image/'+r.file)+'\n'+
        (card?'- 衣装・外見：'+wardrobe+'時':'- 使用する場面・衣装：未記入')+
        '\n- 使用AI・モデル・生成設定：未記入\n- メモ：未記入\n\n\x60\x60\x60text\n'+body+'\n\x60\x60\x60\n\n';
}
export function applyPrompts(text,catalog,input){
    if(input.revision!==hash(text))throw Error('プロンプト集が外部で更新されています。下書きを保持したまま再読込してください。');
    const edits=[],groups=new Map(),eol=text.includes('\r\n')?'\r\n':'\n';
    const rows=new Map(catalog.rows.map(r=>[r.key,r]));
    for(const [key,value] of Object.entries(input.changes)){
        const row=rows.get(key);
        if(!row||typeof value!=='string'||/^\s*\x60{3}/m.test(value))throw Error('更新対象またはコード枠の区切りを確認してください。');
        const body=value.replace(/\r\n?/g,'\n')||'未記入';
        if(row.missing){
            const group=row.section+'|'+row.id;
            if(!groups.has(group))groups.set(group,{start:row.start,end:row.start,value:''});
            const item=groups.get(group);
            item.value+=template(row,!row.append&&!item.value,body);
        }else if(body!==row.text)edits.push({...row,value:body+'\n'});
    }
    edits.push(...groups.values());
    for(const {start,end,value} of edits.sort((a,b)=>b.start-a.start))
        text=text.slice(0,start)+value.replace(/\n/g,eol)+text.slice(end);
    return text;
}
export async function illustrationPrompts(root,program,input){
    const file=path.join(root,'docs/illustration-prompts.md');
    const text=await fs.readFile(file,'utf8'),targets=promptTargets(program,root);
    const catalog=promptCatalog(text,targets);
    if(!input)return catalog;
    const next=applyPrompts(text,catalog,input);
    const result=promptCatalog(next,targets);
    if(next!==text){
        await atomicWrite(path.join(root,'tools/data-editor/.state/illustration-prompts.bak.md'),text);
        if(await fs.readFile(file,'utf8')!==text)throw Error('適用中に外部変更を検出しました。再読込してください。');
        await atomicWrite(file,next);
    }
    return result;
}
