// File stems are stable across title/localization changes. Special pages have independent keys.
const extra={cardAppearance:'prompts',battlePresentation:'background',bgm:'voice',characterPortraits:'portrait'};
export const specialLabels={prompts:'イラストプロンプト',background:'背景・スチル',voice:'ボイス試聴',portrait:'立ち絵の派生'};
export function tabGroup(id){
    if(['cards','cardAppearance','rarities','cardCategories','prompts'].includes(id))return 'cards';
    if(['background','battlePresentation','conversationTransitions'].includes(id))return 'scene';
    if(['portrait','characterPortraits','portraitFactors','portraitTouch','enemySprites','sprites'].includes(id))return 'images';
    if(['voice','bgm','soundEffects','voices','baseVoice'].includes(id))return 'audio';
    if(/ui$|Presentation$|Tips$|Appearance$|Text$/i.test(id))return 'ui';
    if(['conversations','eventBattles','flavorCatalog','reactions','reactionRules','reactionPlacement'].includes(id))return 'story';
    return 'rules';
}
export function orderedTabs(files,{favorites=[],order=[]}={}){
    const priority=new Map(order.map((k,i)=>[k,i]));
    const tabs=[];
    for(const f of files){
        const id=f.file.split('/').at(-1).replace(/\.(?:ts|json)$/,'');
        tabs.push({...f,id});
        if(extra[id])tabs.push({id:extra[id]});
    }
    for(const t of tabs)t.favorite=favorites.includes(t.id);
    const rank=t=>priority.get(t.id)??Infinity;
    return tabs.sort((a,b)=>Number(b.favorite)-Number(a.favorite)||rank(a)-rank(b));
}
export function moveTab(settings,tabs,id,target,after){
    const item=tabs.find(t=>t.id===id),other=tabs.find(t=>t.id===target);
    if(!item||!other||item===other||item.favorite!==other.favorite)return settings;
    const group=tabs.filter(t=>t.favorite===item.favorite).map(t=>t.id);
    const moved=group.filter(k=>k!==id);
    moved.splice(moved.indexOf(target)+Number(after),0,id);
    if(moved.every((k,i)=>k===group[i]))return settings;
    // Only pin the changed prefix. Keep unlisted tabs in the data catalog's natural order.
    const end=Math.max(moved.indexOf(id),group.indexOf(id))+1;
    const prefix=moved.slice(0,end);
    return {...settings,order:[...prefix,...settings.order.filter(k=>!prefix.includes(k))]};
}
export function tabBar(host,make,choose,save){
    let nodes=new Map(),settings,tabs,drag;
    const clear=()=>{
        drag=null;
        for(const b of nodes.values())b.classList.remove('drop-before','drop-after','moving');
    };
    function create(id){
        const b=make('',()=>choose(id));
        b.draggable=true;
        const select=b.onclick;
        b.onclick=e=>{if(e.detail<2)select();};
        b.ondblclick=()=>{
            const f=new Set(settings.favorites);
            if(!f.delete(id))f.add(id);
            save({...settings,favorites:[...f]},id);
        };
        b.ondragstart=e=>{
            drag=id;b.classList.add('moving');e.dataTransfer.effectAllowed='move';
            e.dataTransfer.setData('text/plain',id);
        };
        b.ondragend=clear;
        return b;
    }
    function location(e){
        if(!drag)return;
        const b=e.target.closest('button');
        const group=tabs.filter(t=>t.favorite===tabs.find(t=>t.id===drag).favorite);
        const hit=group.find(t=>nodes.get(t.id)===b);
        if(!hit)return;
        const r=b.getBoundingClientRect();
        return {target:hit.id,after:e.clientX>=r.left+r.width/2};
    }
    host.ondragover=e=>{
        if(!drag)return;
        const rect=host.getBoundingClientRect();
        if(e.clientX<rect.left+36)host.scrollLeft-=24;
        if(e.clientX>rect.right-36)host.scrollLeft+=24;
        const hit=location(e);
        for(const b of nodes.values())b.classList.remove('drop-before','drop-after');
        if(!hit)return;
        e.preventDefault();e.dataTransfer.dropEffect='move';
        nodes.get(hit.target).classList.add(hit.after?'drop-after':'drop-before');
    };
    host.ondrop=e=>{
        const hit=location(e),id=drag;
        clear();if(!hit)return;e.preventDefault();
        const next=moveTab(settings,tabs,id,hit.target,hit.after);
        if(next!==settings)save(next,id);
    };
    return (files,prefs,active,labels,draftCount,missing,reveal)=>{
        tabs=orderedTabs(files,prefs);settings=prefs;
        const next=new Map();
        tabs.forEach(({id,favorite,dirty,conflict},i)=>{
            const b=nodes.get(id)??create(id), warning=id==='prompts'&&missing>0;
            next.set(id,b);
            const name=specialLabels[id]??labels[id]??id;
            const label=name+((dirty||id==='prompts'&&draftCount)?' ●':'')+(conflict?' ⚠':'');
            if(b.textContent!==label)b.textContent=label;
            b.dataset.group=tabGroup(id);
            b.classList.toggle('favorite',favorite);
            b.classList.toggle('active',id===active);
            b.classList.toggle('missing',warning);
            b.title=name+(warning?' · 不足枠 '+missing+'件':'')+'　ダブルクリックでお気に入り'+(favorite?'解除':'登録')+' ／ 同じグループ内でドラッグして並べ替え　ID '+id;
            if(host.children[i]!==b)host.insertBefore(b,host.children[i]??null);
        });
        for(const [id,b] of nodes)if(!next.has(id))b.remove();
        nodes=next;
        if(reveal)nodes.get(reveal)?.scrollIntoView({block:'nearest',inline:'nearest'});
    };
}
