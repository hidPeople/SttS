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

export function relatedBar({api,refs,button,open}) {
    const host=document.getElementById('related');
    let cached,timer,version=0,current;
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
                        for(const [file,declaration,entry] of rows.slice(start,start+24)){
                            const stem=file.split('/').at(-1).replace(/\.ts$/,'');
                            const special=!file.includes('/');
                            const title=special?declaration:outlineTitle(declaration);
                            const name=entry==null?title:entryTitle(declaration,entry,entry,refs());
                            const section=declaration==='SE_MIX'?title:labels[stem]??stem;
                            const label=special||section===name?title:section+' › '+name;
                            const link=button(label,()=>open(special?{special:file,position:entry}:{file,declaration,entry}));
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
    return {show,refresh(){cached=undefined;show(current);}};
}
