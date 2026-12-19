import {soundClips,playClips} from './sound-library.js';
import {literal} from './sprite-values.js';

function node(type,text='',cls=''){
    const n=document.createElement(type);n.textContent=text;n.className=cls;return n;
}
export function mediaItems(select,catalog){
    const kind=select.dataset.media, label=select.getAttribute('aria-label')??'';
    const values=[...select.options].map(o=>o.dataset.asset??o.dataset.key??o.value);
    const keys=new Set(values);
    const files=(list,attr='key')=>(list??[]).filter(x=>keys.has(x[attr]));
    const map=new Map();
    const put=(key,type,file)=>map.set(key,{type,file});
    const refs=catalog.refs, ref=select.dataset.group;
    const isGroup=group=>ref?ref===group:files(refs[group]).length>keys.size/2;
    const images=new Set(catalog.imageFiles),sprites=new Set(catalog.assets);
    if(kind==='se-file')values.forEach(k=>put(k,'se',k+'.mp3'));
    else if(kind==='Relic'||kind==='Status'){
        for(const k of values){
            const file='icon/'+kind+'/'+k+'.png';
            if(images.has(file))put(k,'image',file);
        }
    }else if(kind==='image')values.filter(Boolean).forEach(k=>put(k,'image',k));
    else if(kind==='card'||label==='カード画像の参照先'){
        for(const k of values){
            const file='card/'+k+'_normal.png';
            if(images.has(file))put(k,'image',file);
        }
    }else if(kind==='bgm'||label==='BGM'||isGroup('bgm')){
        for(const f of catalog.bgmFiles)put(f.replace(/\.[^.]+$/,''),'bgm',f);
    }else if(kind==='voice'||isGroup('voices')){
        for(const k of values)if(/\.(wav|mp3|ogg)$/i.test(k))put(k,'voice',k);
    }else if(kind==='se'||(!/attackAttribute|攻撃演出|spriteIds/.test(label)&&isGroup('soundEffects'))){
        for(const f of files(refs.soundEffects))put(f.key,'effect',f.key);
    }else{
        for(const k of values){
            if(!k)continue;
            if(sprites.has(k)||images.has(k))put(k,'image',k);
            else if(images.has('background/'+k))put(k,'image','background/'+k);
        }
        for(const group of ['characterSprites','effectSprites','uiSprites','enemySprites']){
            if(/spriteIds|attackAttribute|攻撃演出/.test(label)?group!=='effectSprites':!isGroup(group))continue;
            for(const f of files(refs[group]))if(f.assetFile)put(f.key,'image',(group==='characterSprites'?'character/':'')+f.assetFile);
        }
    }
    if(!values.some(k=>map.has(k)))return;
    return [...select.options].map((option,i)=>({option,...map.get(values[i])}));
}

// Native select options cannot host audition buttons or render a hover image.
// Keep the original select as the value owner, including its change handlers.
export function installMediaPickers(getCatalog,readModel,api){
    function open(event){
        const select=event.target;
        if(select.tagName!=='SELECT'||select.disabled||select.multiple||select.size>1)return;
        if(event.type==='keydown'&&!['Enter',' ','ArrowDown','ArrowUp'].includes(event.key))return;
        if(event.type==='pointerdown'&&event.button!==0)return;
        const catalog=getCatalog();
        if(!catalog)return;
        const items=mediaItems(select,catalog);
        if(!items?.length)return;
        event.preventDefault();event.stopPropagation();
        select.focus();
        select.dispatchEvent(new Event('media-open',{bubbles:true}));
        const box=node('dialog','','cv-audio-menu media-menu'),list=node('div','','cv-audio-list');
        const bar=node('div','','cv-line'),search=node('input'),notice=node('small','候補名で選択します。');
        const close=node('button','閉じる'), image=node('img');
        const visual=items.some(x=>x.type==='image');
        box.classList.toggle('has-image',visual);
        search.type='search';search.placeholder='候補を検索';
        bar.append(node('strong',select.getAttribute('aria-label')||'素材を選択'),close);
        box.append(bar,search,list,notice);
        if(visual)box.append(image);
        document.body.append(box);box.showModal();
        const r=select.getBoundingClientRect();
        box.style.left=Math.max(8,Math.min(r.left,innerWidth-box.offsetWidth-8))+'px';
        box.style.top=Math.max(8,Math.min(r.bottom+2,innerHeight-box.offsetHeight-8))+'px';
        let cancel, version=0, active, library, hover;
        function stop(){
            version++;cancel?.();cancel=undefined;
            if(active)active.textContent='▶';active=undefined;
        }
        function clear(){stop();clearTimeout(hover);image.removeAttribute('src');}
        function dismiss(){clear();box.close();}
        close.onclick=dismiss;
        box.onclose=()=>{clear();box.remove();};
        box.onclick=e=>{
            const b=box.getBoundingClientRect();
            if(e.target===box&&(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom))dismiss();
        };
        async function play(row,b){
            const same=b===active;stop();if(same)return;
            const ticket=version,abort=new AbortController();cancel=()=>abort.abort();
            active=b;b.textContent='■';notice.textContent=row.file;
            try{
                if(row.type==='effect'){
                    const clips=await soundClips([row.file],await readModel('soundEffects'));
                    if(ticket!==version)return;
                    if(clips[0].error)throw Error(clips[0].error);
                    const end=playClips(clips),timer=setTimeout(stop,clips[0].ms);
                    cancel=()=>{end();clearTimeout(timer);};return;
                }
                let url='/'+row.type+'-asset?name='+encodeURIComponent(row.file), volume=1,blob;
                const audio=new Audio();
                if(row.type==='voice'){
                    const data=await (library??=api('conversation-voices'));
                    if(ticket!==version)return;
                    const query=new URLSearchParams({name:row.file,sha256:data[row.file]?.sha256});
                    const response=await fetch('/api/voice-audio?'+query,{signal:abort.signal,
                        headers:{'X-Editor-Token':document.querySelector('meta[name=editor-token]').content}});
                    if(!response.ok)throw Error('音源を読み込めません。');
                    const bytes=await response.arrayBuffer();
                    if(ticket!==version)return;
                    url=blob=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
                }else if(row.type==='bgm'){
                    const m=await readModel('bgm');
                    const tracks=literal(m.declarations.find(d=>d.name==='BGM_TRACKS')?.node);
                    volume=tracks?.[row.file.replace(/\.[^.]+$/,'')]?.baseVolume??1/9;
                }
                if(ticket!==version)return;
                cancel=()=>{audio.onended=null;audio.pause();audio.removeAttribute('src');if(blob)URL.revokeObjectURL(blob);};
                audio.volume=Math.min(1,Math.max(0,volume));audio.src=url;audio.onended=stop;
                await audio.play();
            }catch(e){if(ticket===version){stop();notice.textContent=e.message;}}
        }
        function draw(){
            clear();list.replaceChildren();
            const q=search.value.trim().toLowerCase();
            for(const item of items){
                const {option,type,file}=item;
                if(!(option.text+' '+(file??'')).toLowerCase().includes(q))continue;
                const row=node('div','','cv-audio-option'),b=node('button',option.text,option.selected?'current':'');
                b.disabled=option.disabled;
                b.onclick=()=>{
                    dismiss();
                    if(!option.selected){
                        select.selectedIndex=option.index;
                        for(const event of ['input','change'])select.dispatchEvent(new Event(event,{bubbles:true}));
                    }
                };
                row.append(b);
                if(type==='image'){
                    b.onmouseenter=b.onfocus=()=>{
                        clearTimeout(hover);
                        notice.textContent=file;
                        hover=setTimeout(()=>{image.alt=file;image.src=(catalog.imageFiles.includes(file)?'/catalog-image?name=':'/asset?name=')+encodeURIComponent(file);},70);
                    };
                }else if(visual){
                    b.onmouseenter=b.onfocus=()=>{clearTimeout(hover);image.removeAttribute('src');notice.textContent=option.text;};
                }else if(type){
                    const audition=node('button','▶','cv-audition');audition.title='試聴 / 停止';
                    audition.onclick=()=>play(item,audition);row.append(audition);
                }
                list.append(row);
            }
            if(!list.childElementCount)list.append('一致する候補がありません。');
        }
        search.oninput=draw;draw();search.focus();
        const current=list.querySelector('.current');
        current?.scrollIntoView({block:'nearest'});current?.onfocus?.();
    }
    for(const type of ['pointerdown','keydown'])document.addEventListener(type,open,true);
}
