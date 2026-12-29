// Keep only locations and scroll positions in memory. The browser supplies native
// Back/Forward (including side buttons), while EditorSession owns current drafts.
export function pageHistory(history, {open,confirm,update,failed}) {
    const session=crypto.randomUUID(), pages=[];
    let current=-1, restoring=0, ticket=0, undoPop=false;
    const refresh=()=>update(current>0,current+1<pages.length);
    function remember(page,replace=false) {
        if(restoring||!page)return;
        const key=JSON.stringify(page);
        if(pages[current]?.key===key)return;
        const initial=current<0;
        if(initial||!replace){current++;pages.length=current;}
        pages[current]={key,page,scroll:{}};
        if(initial||!replace)history[initial?'replaceState':'pushState']({session,index:current},'');
        refresh();
    }
    function scroll(name,x,y){
        if(!restoring&&pages[current])pages[current].scroll[name]=[x,y];
    }
    async function pop(state){
        if(state?.session!==session||!pages[state.index])return;
        if(undoPop&&state.index===current){undoPop=false;return;}
        const from=current,to=state.index;
        const turn=++ticket;
        restoring=turn;
        try{
            confirm();
            const target=pages[to];
            await open(target.page,{...target.scroll});
            if(turn===ticket)current=to;
        }catch(error){
            if(turn!==ticket)return;
            if(from!==to){undoPop=true;history.go(from-to);}
            failed(error);
        }finally{
            if(turn===ticket){restoring=0;refresh();}
        }
    }
    return {remember,pop,scroll};
}

const panes=['#tabs','main > aside','.workspace','.code-pane','#source','.cv-strip','.cv-edit','.rule-inputs',
    '.rule-output','.voice-sidebar','.frame-list','.branch-images','.branch-options','.branch-results'];
export function connectNavigation({read,open,confirm,failed}) {
    const back=document.getElementById('page-back'),next=document.getElementById('page-next');
    const nav=pageHistory(window.history,{
        open:async(page,positions)=>{
            await open(page);
            for(const [selector,[x,y]] of Object.entries(positions)){
                if(selector==='window')window.scrollTo(x,y);
                else document.querySelector(selector)?.scrollTo(x,y);
            }
        },
        confirm,failed,update:(before,after)=>{back.disabled=!before;next.disabled=!after;}
    });
    history.scrollRestoration='manual';
    document.addEventListener('scroll',event=>{
        const target=event.target;
        if(target===document)nav.scroll('window',window.scrollX,window.scrollY);
        else {
            const name=panes.find(s=>target.matches(s));
            if(name)nav.scroll(name,target.scrollLeft,target.scrollTop);
        }
    },true);
    back.onclick=()=>history.back();
    next.onclick=()=>history.forward();
    window.addEventListener('popstate',event=>nav.pop(event.state));
    return replace=>nav.remember(read(),replace);
}
