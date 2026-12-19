import {labels} from './help.js';
import {entryTitle,outlineTitle} from './editor-outline.js';

export function indexRelations({pages,edges}) {
    const groups=new Map(),out=new Map(),into=new Map();
    function add(map,k,v){
        if(!map.has(k))map.set(k,new Set());
        map.get(k).add(v);
    }
    pages.forEach(([,name,key],id)=>{
        if(!groups.has(name))groups.set(name,new Map());
        groups.get(name).set(key,id);
    });
    for(const [from,...list] of edges)for(const to of list){
        add(out,from,to);add(into,to,from);
    }
    return ({declaration,entry})=>{
        const group=groups.get(declaration);
        const ids=entry==null?[...group?.values()??[]]:[group?.get(entry),group?.get(null)];
        function collect(graph){
            const result=new Set();
            for(const id of ids)for(const other of graph.get(id)??[]) {
                const [,name,key]=pages[other];
                if(name!==declaration||entry!=null&&key!==entry)result.add(other);
            }
            // All fields of this preview use the same sound controls. Link back to the preview once.
            let tactics=false;
            const rows=[];
            for(const id of result){
                const [file,name]=pages[id];
                if(graph===into&&name==='CARD_TACTICS_UI'){
                    if(!tactics)rows.push([file,name,null]);
                    tactics=true;
                }else rows.push(pages[id]);
            }
            return rows;
        }
        return [collect(out),collect(into)];
    };
}

// A prompt can exist before its image does. Match the exact file, including battle and part.
function slotFor({file,id}) {
    const prefix='card/'+id;
    if(!file?.startsWith(prefix))return;
    const match=/^([^_]*)_(.+)\.png$/i.exec(file.slice(prefix.length));
    if(match)return match[2]+match[1];
}

export function illustrationLinks(page,rows,{refs,imageFiles}) {
    const {entry,declaration,special,prompt,image}=page;
    const links=[];
    const promptLink=(r,label)=>['prompts','イラストプロンプト › '+label,r.key];
    if(special==='background'){
        for(const row of rows)if(row.file===image)links.push(promptLink(row,image.split('/').at(-1)));
        return links;
    }
    if(special==='prompts'&&prompt&&!prompt.section.includes('カード')){
        if(prompt.file&&imageFiles.includes(prompt.file)&&/^(event|background)\//.test(prompt.file))
            links.push(['background','背景・スチル › '+prompt.file.split('/').at(-1),JSON.stringify(['',prompt.file])]);
        if(prompt.id)links.push(['src/data/conversations.ts','CONVERSATIONS',prompt.id]);
        return links;
    }
    const id=prompt?.id??entry;
    if(!id||!prompt&&!['CARD_DEFINITIONS','CARD_ARTWORK','CARD_ARTWORK_VARIANTS'].includes(declaration))return links;
    const art=refs.cardArtwork??[],card=refs.cards?.find(r=>r.key===id);
    const seen=new Set();
    let owner=id;
    while(!seen.has(owner)){
        seen.add(owner);
        const next=art.find(r=>r.key===owner)?.shared;
        if(!next)break;
        owner=next;
    }
    if(declaration!=='CARD_DEFINITIONS'&&card)links.push(['src/data/cards.ts','CARD_DEFINITIONS',id]);
    if(declaration!=='CARD_ARTWORK'&&art.some(r=>r.key===id))
        links.push(['src/data/cardAppearance.ts','CARD_ARTWORK',id,prompt&&slotFor(prompt)]);
    if(!prompt){
        const matches=rows.filter(r=>r.id===owner&&r.file.startsWith('card/'));
        const selected=r=>slotFor(r)===page.position;
        matches.sort((a,b)=>Number(selected(b))-Number(selected(a)));
        for(const row of matches){
            const slot=slotFor(row)?.replace(/^normal/,'通常').replace(/^prologue/,'プロローグ');
            links.push(promptLink(row,(card?.label??owner)+' ／ '+(slot??row.file)));
        }
    }
    return links;
}

export function relatedBar({api,refs,button,open,images}) {
    const host=document.getElementById('related');
    let cached,timer,version=0,current,prompts=[];
    function show(page) {
        current=page;
        const token=++version;
        clearTimeout(timer);
        if(!page){
            host.hidden=true;
            document.body.classList.remove('has-related');
            return;
        }
        host.inert=true;
        timer=setTimeout(async()=>{
            try{
                cached??=api('related-pages').then(indexRelations);
                const lookup=await cached;
                if(token!==version)return;
                const lists=page.special?[page.links??[],[]]:lookup(page);
                const direct=illustrationLinks(page,prompts,{refs:refs(),imageFiles:images()});
                if(direct.length){
                    for(const i of [0,1])lists[i]=lists[i].filter(([,name,key])=>!direct.some(([,d,k])=>name===d&&key===k));
                    lists[0].unshift(...direct);
                }
                if(page.declaration==='VOICE_TRACKS'&&page.entry)
                    lists[0].unshift(['voice','ボイス試聴',page.entry]);
                if(page.declaration==='CHARACTER_PORTRAITS'||page.declaration==='PORTRAIT_FACTORS')
                    lists[0].unshift(['portrait','立ち絵の派生',null]);
                if(page.declaration==='CONVERSATIONS'||page.declaration==='BATTLE_BACKGROUNDS')
                    lists[0].unshift(['background','背景・スチル',null]);
                host.inert=false;
                const columns=['参照先','参照元'];
                host.replaceChildren();
                for(const [i,rows] of lists.entries()){
                    if(!rows.length)continue;
                    const group=document.createElement('div'),heading=document.createElement('strong');
                    heading.textContent=columns[i]+' '+rows.length;
                    const strip=document.createElement('div');strip.dataset.wheelStrip='';
                    function more(start){
                        for(const [file,declaration,entry,position] of rows.slice(start,start+24)){
                            const stem=file.split('/').at(-1).replace(/\.ts$/,'');
                            const special=!file.includes('/');
                            const title=special?declaration:outlineTitle(declaration);
                            const name=entry==null?title:entryTitle(declaration,entry,entry,refs());
                            const section=declaration==='SE_MIX'?title:labels[stem]??stem;
                            const label=special||section===name?title:section+' › '+name;
                            const link=button(label,()=>open(special?{special:file,position:entry}:{file,declaration,entry,position}));
                            link.title=title+(entry==null?'':' ／ '+entry);
                            strip.append(link);
                        }
                        if(rows.length>start+24){
                            const extra=document.createElement('button');
                            extra.textContent='さらに表示（残り'+(rows.length-start-24)+'）';
                            extra.onclick=()=>{extra.remove();more(start+24);};
                            strip.append(extra);
                        }
                    }
                    more(0);group.append(heading,strip);host.append(group);
                }
                host.hidden=!host.childElementCount;
                document.body.classList.toggle('has-related',!host.hidden);
            }catch(error){
                if(token===version){host.hidden=true;document.body.classList.remove('has-related');cached=undefined;console.warn('関連ページを取得できません',error);}
            }
        },cached?0:120);
    }
    return {show,setPrompts(rows){
        prompts=rows.filter(r=>r.file).map(({key,id,file})=>({key,id,file}));
        if(current?.special==='background'||current?.declaration?.startsWith('CARD_ARTWORK')||current?.declaration==='CARD_DEFINITIONS')show(current);
    },refresh(){cached=undefined;show(current);}};
}
