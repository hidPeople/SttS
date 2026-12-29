import { entryTitle, orderedDeclarations, outlineTitle } from './editor-outline.js';
import { labels } from './help.js';

const normalize = text => text.normalize('NFKC').toLowerCase();
const ranks = ['タブ名','見出し名','小項目名','見出しの内容','小項目の内容'];
const lookup = { CONVERSATIONS:'conversationEvents', CONVERSATION_EVENTS:'conversationEvents', INTENT_POOL_NAMES:'intentPools' };
export function pageIndex(models, refs, special) {
    const pages = [];
    for (const model of models) {
        const stem = model.file.split('/').at(-1).replace(/\.ts$/, '');
        const tab = labels[stem] ?? stem;
        const page = { file:model.file, tab };
        pages.push({...page, name:tab+' '+stem, rank:0});
        for (const d of orderedDeclarations(model.declarations)) {
            const title = outlineTitle(d.name);
            const base = {...page, title, declaration:d.name, entry:null};
            const children = d.node.entries ?? d.node.items?.map((node,i)=>({key:String(i),node})) ?? [];
            const own = d.node.source && !children.length ? d.node.source : children.filter(e=>!e.key).map(e=>e.node.source).join(' ');
            pages.push({...base, name:title+' '+d.name, content:own, rank:1});
            for (const {key,node} of children) {
                if (!key) continue;
                const alias = refs[lookup[d.name]]?.find(r=>r.key===key)?.label;
                const label = entryTitle(d.name,key,node.label || alias || key,refs);
                pages.push({...base, entry:key, label, name:label+' '+key, content:node.source, rank:2});
            }
        }
    }
    for (const name of special) pages.push({tab:name, special:name, name, rank:0});
    return pages.map(page=>({...page, heading:normalize(page.name), body:normalize(page.content??'')}));
}

export function findPages(pages, query) {
    const needle = normalize(query.trim());
    const groups = ranks.map(()=>[]);
    if (!needle) return [];
    for (const p of pages) {
        let rank = p.rank, excerpt = '';
        if (!p.heading.includes(needle)) {
            const i = p.body.indexOf(needle);
            if (i < 0) continue;
            rank += 2;
            excerpt = (i>25?'…':'')+p.content.slice(Math.max(0,i-25),i+needle.length+45).replace(/\s+/g,' ');
        }
        groups[rank].push({page:p,kind:ranks[rank],excerpt});
    }
    return groups.flat();
}

export function installPageSearch({api, getCatalog, special, button, open}) {
    const input = document.getElementById('search'), list = document.getElementById('search-results');
    let index, revision = 0, timer;
    function close() {
        revision++; clearTimeout(timer);
        list.hidden = true; list.replaceChildren(); index = undefined;
    }
    function message(text) {
        const header = document.createElement('strong');
        header.textContent = text; list.replaceChildren(header); list.hidden = false;list.scrollTop = 0;
        return header;
    }
    async function search() {
        const query = input.value.trim();
        if (!query) return close();
        const request = ++revision;
        message('全タブから検索中…');
        try {
            const catalog = getCatalog();
            if (!catalog) return close();
            index ??= api('search-index').then(models=>pageIndex(models,catalog.refs,Object.keys(special)));
            const hits = findPages(await index,query);
            if(request!==revision)return;
            const header = message(hits.length ? hits.length+'件 · 名前と内容の一致' : '該当するページがありません');
            let count = 0;
            function append() {
                for(const {page:p,kind,excerpt} of hits.slice(count,count+60)){
                    const name = [p.tab,p.title,p.label].filter(Boolean).join(' › ');
                    const item = button(name,async()=>{
                        close();
                        if (p.special) await special[p.special]();
                        else await open(p);
                    });
                    const detail = document.createElement('small');
                    detail.textContent = [kind,p.declaration!==p.title?p.declaration:null,p.label!==p.entry?p.entry:null,excerpt].filter(Boolean).join(' · ');
                    item.append(detail);list.append(item);
                    count++;
                }
                if(count<hits.length){
                    const more = document.createElement('button');
                    more.textContent = '続きを表示（残り'+(hits.length-count)+'件）';
                    more.onclick = ()=>{more.remove();append();};list.append(more);
                }
                header.textContent = hits.length ? hits.length+'件中 '+count+'件を表示' : '該当するページがありません';
            }
            append();
        } catch(error){if(request===revision){index=undefined;message(error.message);}}
    }
    input.oninput = ()=>{
        clearTimeout(timer);revision++;
        if(!input.value.trim())return close();
        message('全タブから検索中…');
        timer=setTimeout(search,130);
    };
    input.onfocus = ()=>{if(list.hidden && input.value.trim())search();};
    input.onclick = input.onfocus;
    input.parentElement.onkeydown = e=>{
        if(e.isComposing)return;
        if(e.key==='Escape'){e.preventDefault();close();input.value='';input.blur();}
        if(e.key==='Enter' && e.target===input){e.preventDefault();list.querySelector('button')?.click();}
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){
            e.preventDefault();
            const items=[input,...list.querySelectorAll('button')];
            items[items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)]?.focus();
        }
    };
    document.addEventListener('pointerdown',e=>{if(!list.hidden&&!input.parentElement.contains(e.target))close();});
    document.addEventListener('focusin',e=>{if(!input.parentElement.contains(e.target)&&!list.hidden)close();});
}
