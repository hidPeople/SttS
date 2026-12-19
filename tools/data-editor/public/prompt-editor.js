const storage='stts.illustration-prompts.v1';
export function promptDrafts(){return JSON.parse(localStorage.getItem(storage)??'{}');}
export function promptEditor(host,api,changed,dirty){
    host.innerHTML=`<aside><h2>イラストプロンプト</h2>
        <input type="search" placeholder="カード名・会話ID・画像名・本文" aria-label="プロンプト検索">
        <select aria-label="区分"></select>
        <div class="cv-line"><label><input type="checkbox" data-missing> 不足枠</label>
        <label><input type="checkbox" data-edits> 下書き</label></div>
        <button data-add>不足枠をまとめて準備</button><nav></nav></aside>
        <section><div class="cv-line"><strong>illustration-prompts.md</strong><button data-refresh>再読込</button>
        <button data-apply class="primary">Markdown に適用</button></div>
        <output role="status"></output><article></article></section>`;
    const get=s=>host.querySelector(s),list=get('nav'),panel=get('article'),notice=get('output');
    const search=get('[type=search]'),filter=get('select'),edits=get('[data-edits]'),missing=get('[data-missing]');
    const apply=get('[data-apply]'),add=get('[data-add]');
    let data,rows=[],drafts={},key,request=0;
    const title=r=>[r.name,r.subtitle||r.part].filter(Boolean).join(' / ');
    const pending=()=>Object.keys(drafts);
    function store(refresh=true){
        localStorage.setItem(storage,JSON.stringify(drafts));
        if(refresh){dirty();buttons();}
    }
    function buttons(){
        const count=pending().length;
        apply.disabled=!count||rows.some(r=>r.conflict);
        apply.textContent='Markdown に適用（'+count+'件）';
        const left=rows.filter(r=>r.missing&&!drafts[r.key]).length;
        add.textContent='不足枠を準備（'+left+'件）';add.disabled=!left;
        notice.textContent=rows.some(r=>r.conflict)?'外部の変更があります。該当下書きの内容を確認してください。':
            '下書きはこのブラウザに保存します。適用対象はこのタブの全下書きです。';
    }
    function drawList(){
        list.replaceChildren();
        const q=search.value.trim().toLowerCase();
        for(const row of rows){
            if(filter.value&&row.section!==filter.value||missing.checked&&!row.missing||edits.checked&&!drafts[row.key])continue;
            if(![row.name,row.subtitle,row.id,row.file,drafts[row.key]?.text??row.text].join(' ').toLowerCase().includes(q))continue;
            const b=document.createElement('button');
            b.textContent=(row.conflict?'⚠ ':row.missing?'＋ ':'')+title(row);
            const meta=document.createElement('small');meta.textContent=row.file||row.id||row.section;b.append(meta);
            b.classList.toggle('primary',row.key===key);b.classList.toggle('is-draft',!!drafts[row.key]);
            b.onclick=()=>{select(row);changed();};
            list.append(b);
        }
        if(!list.childElementCount)list.textContent='該当する枠はありません。';
    }
    function stage(r,text){drafts[r.key]={text,original:r.text,name:r.name,file:r.file,id:r.id,section:r.section};}
    function select(r){
        if(!r){panel.replaceChildren();return;}
        key=r.key;drawList();
        panel.innerHTML=`<h2></h2><small></small><div class="prompt-body"><div><label>プロンプト本文<textarea spellcheck="false"></textarea></label></div><figure></figure></div>
            <div class="cv-line"><button data-copy>本文をコピー</button><button data-stage>この枠を準備</button>
            <button data-drop>この下書きを破棄</button></div>`;
        get('article h2').textContent=title(r);
        get('article small').textContent=[r.section,r.id,r.file].filter(Boolean).join('　/　');
        const input=get('textarea'),drop=get('[data-drop]'),stageButton=get('[data-stage]'),figure=get('figure');
        if(r.file){
            const image=new Image();image.alt=r.file;
            image.onerror=()=>image.replaceWith('画像未配置');
            image.src='/asset?name='+encodeURIComponent(r.file);figure.append(image);
        }
        if(r.conflict){
            const pre=document.createElement('pre');pre.textContent='本体の本文\n'+r.text;
            figure.append(pre);
        }
        input.value=drafts[key]?.text??(r.text==='未記入'?'':r.text);
        input.disabled=!!r.conflict;
        function update(){
            drop.disabled=!drafts[key];stageButton.hidden=!r.missing||!!drafts[key];
            drawList();buttons();
        }
        input.oninput=()=>{
            const existing=!!drafts[key];
            if(!r.missing&&(input.value||'未記入')===r.text)delete drafts[key];
            else stage(r,input.value);
            const changed=existing!==!!drafts[key];
            store(changed);
            if(changed)update();
        };
        get('[data-copy]').onclick=()=>navigator.clipboard.writeText(input.value);
        stageButton.onclick=()=>{stage(r,input.value);store();update();};
        drop.onclick=()=>{
            if(!confirm('この枠の下書きを破棄しますか？'))return;
            delete drafts[key];store();install(data,key);
        };
        update();
    }
    function install(result,preferred){
        data=result;drafts=promptDrafts();rows=result.rows.map(r=>({...r,conflict:!!drafts[r.key]&&drafts[r.key].original!==r.text}));
        for(const key of pending())if(!rows.some(r=>r.key===key))rows.unshift({...drafts[key],key,text:'該当枠なし',conflict:true});
        const section=filter.value;
        filter.replaceChildren(new Option('全区分',''),...[...new Set(rows.map(r=>r.section))].map(s=>new Option(s,s)));
        if(rows.some(r=>r.section===section))filter.value=section;
        const current=rows.find(r=>r.key===preferred)??rows.find(r=>preferred==='add|'+r.file)??rows[0];
        select(current);
        if(preferred&&current&&!list.querySelector('.primary')){
            filter.value=search.value='';edits.checked=missing.checked=false;drawList();
        }
        buttons();list.querySelector('.primary')?.scrollIntoView({block:'nearest'});
    }
    async function open(preferred=key){
        const id=++request;notice.textContent='カード・会話と照合中…';host.inert=true;
        try{const result=await api('illustration-prompts');if(id===request)install(result,preferred);}
        finally{if(id===request)host.inert=false;}
    }
    get('[data-refresh]').onclick=()=>open().catch(e=>notice.textContent=e.message);
    for(const field of [search,filter,edits,missing])field.oninput=drawList;
    add.onclick=()=>{
        for(const r of rows)if(r.missing&&!drafts[r.key])stage(r,'');
        store();missing.checked=true;filter.value=search.value='';select(rows.find(r=>r.missing));
    };
    apply.onclick=async()=>{
        if(!confirm('次の枠を docs/illustration-prompts.md に反映します。\n'+pending().map(k=>drafts[k].file||drafts[k].name).join('\n')))return;
        host.inert=true;
        const saved=JSON.stringify(drafts);
        try{
            const result=await api('illustration-prompts',{revision:data.revision,changes:Object.fromEntries(pending().map(k=>[k,drafts[k].text]))});
            if(localStorage.getItem(storage)===saved)localStorage.removeItem(storage);
            install(result,key);changed();dirty();notice.textContent='Markdown に適用しました。';
        }catch(e){notice.textContent=e.message;}finally{host.inert=false;}
    };
    return {open,position:()=>key,current:()=>rows.find(r=>r.key===key)};
}
