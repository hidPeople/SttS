import {previewDraft,samePreviewValue} from './editor-session.js';
import {draftBadge} from './draft-badge.js';
import { literal } from './sprite-values.js';
import { patchFields } from './conversation-fields.js';

function bindingsFor(model) {
    const bindings = {};
    for (const {name,node} of model.declarations) bindings[name]=literal(node,bindings);
    return bindings;
}

export function soundTable(model) {
    return tableFrom(bindingsFor(model));
}
function tableFrom(bindings) {
    if (!bindings.SE_FILES) throw Error('効果音の登録表を読み込めません。');
    return Object.fromEntries(Object.entries(bindings.SE_FILES).map(([id,files])=>[id,{
        files: [files].flat().filter(x=>typeof x==='string'), mix:bindings.SE_MIX[id]??{}
    }]));
}

// Only requested short clips are decoded. Preview instances own their sources, not the shared clock.
let audio;
const buffers = new Map();
async function decode(file) {
    audio ??= new AudioContext();
    if (!buffers.has(file)) {
        const loading=fetch('/se-asset?name='+encodeURIComponent(file+'.mp3')).then(r=>{
            if (!r.ok) throw Error(file+' を読み込めません。');
            return r.arrayBuffer();
        }).then(bytes=>audio.decodeAudioData(bytes)).catch(error=>{buffers.delete(file);throw error;});
        buffers.set(file,loading);
        if(buffers.size>12)buffers.delete(buffers.keys().next().value);
    }
    return buffers.get(file);
}
export async function soundClips(ids,model) {
    const table=soundTable(model);
    return Promise.all(ids.map(id=>loadClip(table,id)));
}

export async function loadClip(table,id,variant) {
    const item=table[id], files=item?.files;
    if (!files?.length) return {id,error:'未登録の効果音 '+id};
    const file=variant??files[Math.floor(Math.random()*files.length)];
    try {
        const buffer=await decode(file);
        return {id,file,buffer,gain:item.mix.gain??1,ms:Math.ceil(buffer.duration*1000)};
    } catch {return {id,error:file+'.mp3 を再生できません。'};}
}
export async function conversationSounds(model,heartbeat,rewind) {
    const bindings=bindingsFor(model),table=tableFrom(bindings);
    const tone=heartbeat?.tone??'sigil';
    const files=heartbeat?table[tone]?.files??[]:[];
    const hearts=heartbeat && heartbeat.sound!==false
        ? await Promise.all(files.map(file=>loadClip(table,tone,file))) : [];
    const take=rewind?bindings.TURN_REWIND_SE:undefined;
    const layers=typeof take==='string'?[{sound:take}]:take??[];
    const clock=await Promise.all(layers.map(async layer=>{
        const clip=await loadClip(table,layer.sound);
        return {...clip,delayMs:layer.delayMs??0,durationMs:layer.durationMs,gain:clip.gain*(layer.gain??1)};
    }));
    return {files,hearts,clock};
}

export function playClips(clips, offset=0, rate=1, limit=Infinity, volume=1) {
    const playing=[];
    if(clips.length)audio?.resume();
    const at=audio?.currentTime;
    for (const {buffer,gain,delayMs=0,durationMs=Infinity,perClip=false} of clips) {
        if(!buffer)continue;
        const skip=Math.max(0,offset-delayMs)/1000,when=at+Math.max(0,delayMs-offset)/1000/rate;
        const cap=Math.min(durationMs,perClip?limit:limit-delayMs)/1000;
        const length=Math.min(buffer.duration,cap)-skip;
        if(length<=0)continue;
        const source=audio.createBufferSource(),level=audio.createGain();
        source.buffer=buffer;source.playbackRate.value=rate;
        level.gain.value=gain*volume;
        if(cap<buffer.duration) {
            level.gain.setValueAtTime(gain*volume,when+Math.max(0,length-.08)/rate);
            level.gain.linearRampToValueAtTime(0,when+length/rate);
        }
        source.connect(level).connect(audio.destination);
        source.start(when,skip,length);
        playing.push(source);
    }
    return ()=>playing.forEach(n=>n.stop());
}

export function editSound(model,id,files,gain) {
    const table=soundTable(model);
    if (!/^[a-zA-Z_$][\w$]*$/.test(id) || id==='__proto__')throw Error('IDは半角英数字と _ で、数字以外から始めてください。');
    if (!files.length || files.some(f=>!f))throw Error('音源を選んでください。');
    if (!Number.isFinite(gain)||gain<0) throw Error('音量は0以上にしてください。');
    const changes={};
    if(JSON.stringify(table[id]?.files)!==JSON.stringify(files))changes.SE_FILES=files.length===1?files[0]:files;
    if((table[id]?.mix.gain??1)!==gain)changes.SE_MIX={...table[id]?.mix,gain};
    let source=model.source;
    for(const {name,node} of [...model.declarations].sort((a,b)=>b.node.start-a.node.start)) {
        if(!Object.hasOwn(changes,name))continue;
        source=source.slice(0,node.start)+patchFields(node,{[id]:changes[name]})+source.slice(node.end);
    }
    return source;
}

export function soundEditor(host,model,catalog,entry,{save,refresh,changeEntry,navigate,registerPreview}) {
    const table=soundTable(model), all=(catalog.seFiles??[]).map(x=>x.slice(0,-4));
    const registered=new Set(Object.values(table).flatMap(s=>s.files));
    const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
    const btn=(name,run)=>{const b=node('button',name);b.onclick=run;return b;};
    const input=(type,placeholder)=>{const n=node('input');n.type=type;n.placeholder=placeholder;return n;};
    const line=()=>{const n=node('div');n.className='cv-line';return n;};
    host.classList.add('se-panel');
    const editor=node('section'),head=line(),list=node('div'),note=node('output');
    const search=input('search','ID・ファイル名で検索'), filter=node('select');
    for(const text of ['登録済み','未登録の素材','全素材'])filter.append(new Option(text,text));
    let active='', selected=[], stop, ticket=0;
    const gain=input('number','音量'),id=input('text','新しい効果音ID');
    gain.min='0';gain.step='0.01';
    function silence(){ticket++;stop?.();note.textContent='';}
    async function listen(file,level) {
        silence(); const key=ticket;
        try{
            audio ??= new AudioContext(); await audio.resume();
            const buffer=await decode(file);
            if(key!==ticket)return;
            note.textContent=file+'  ·  '+buffer.duration.toFixed(2)+' 秒';
            stop=playClips([{buffer,gain:level}]);
        }catch{if(key===ticket)note.textContent=file+' を再生できません。';}
    }
    const submit=btn('下書きに反映');
    submit.className='primary';
    const syncDraft=registerPreview(previewDraft('効果音の登録・編集',()=>Number(
        id.value!==active || gain.valueAsNumber!==(table[active]?.mix.gain??1) ||
        !samePreviewValue(selected,table[active]?.files??[])
    ),()=>{
        if(!active && Object.hasOwn(table,id.value))throw Error('既に登録済みのIDです。');
        if(selected.some(name=>!all.includes(name)))throw Error('素材が見つかりません。再読込してください。');
        return {id:id.value,value:editSound(model,id.value,selected,gain.valueAsNumber)};
    },save),submit);
    id.oninput=gain.oninput=syncDraft;
    const definition=name=>model.declarations.find(d=>d.name===name)?.node.entries??[];
    const savedNodes=new Map();
    for(const e of [...definition('SE_FILES'),...definition('SE_MIX')]){
        if(!savedNodes.has(e.key))savedNodes.set(e.key,[]);
        savedNodes.get(e.key).push(e.node);
    }
    function pick(key='',file) {
        silence(); active=key;
        id.disabled=!!key;id.value=key;gain.value=table[key]?.mix.gain??1;
        selected=key?[...table[key].files]:file?[file]:[];
        draw();rows();
    }
    function draw() {
        const title=line(),tools=line();
        title.append(node('strong',active?'登録内容を編集':'新しい効果音を登録'),id,'音量倍率',gain);
        syncDraft();
        tools.append(btn('▶ 試聴',()=>{if(selected.length)listen(selected[Math.floor(Math.random()*selected.length)],gain.valueAsNumber);}),btn('停止',silence),submit,note);
        editor.replaceChildren(title,node('small','候補が複数あるときは再生ごとに1件を等確率で選択します。音量は1で原音。'),tools);
        for(const [i,f] of selected.entries()){
            const row=line(),field=node('select');field.dataset.media='se-file';field.addEventListener('media-open',silence);
            for(const x of new Set([f,...all]))field.append(new Option(x+(all.includes(x)?'':'（ファイルなし）'),x));
            field.onchange=()=>{selected[i]=field.value;syncDraft();};
            row.append('候補 '+(i+1),field,btn('▶',()=>listen(selected[i],gain.valueAsNumber)),btn('外す',()=>{selected.splice(i,1);draw();}));
            editor.append(row);
        }
        editor.append(btn('変更を戻す',()=>pick(active)),btn('＋ 候補',()=>{if(all.length)selected.push(all.find(f=>!selected.includes(f))??all[0]);draw();}));
    }
    function rows(){
        list.replaceChildren();
        const registeredOnly=filter.selectedIndex===0;
        const values=registeredOnly?Object.entries(table):all.filter(f=>filter.selectedIndex===2||!registered.has(f)).map(f=>['',{files:[f],mix:{}}]);
        for (const [key,{files,mix}] of values){
            if(!(key+' '+files.join(' ')).toLowerCase().includes(search.value.toLowerCase()))continue;
            const row=line();
            if(key&&active===key)row.classList.add('current');
            row.append(btn('▶',()=>{if(files.length)listen(files[Math.floor(Math.random()*files.length)],mix.gain??1);}),
                draftBadge(btn(key||files[0],()=>key?changeEntry(key,()=>pick(key)):navigate(()=>pick(key,files[0]))),...savedNodes.get(key)??[]),node('small',key?'×'+(mix.gain??1)+'   '+files.join(' / '):registered.has(files[0])?'登録済み':'未登録'));
            if(!key)row.append(btn('＋ 候補に追加',()=>{if(!selected.includes(files[0]))selected.push(files[0]);draw();}));
            list.append(row);
        }
        if(!list.childElementCount)list.append(node('p','該当する音源がありません。'));
    }
    head.append(filter,search,btn('＋ 新規登録',()=>navigate(()=>{pick();filter.selectedIndex=1;search.value='';rows();})),btn('素材を再読込',refresh));
    search.oninput=filter.onchange=rows;
    host.append(editor,node('p','assets/se に MP3 を置いて素材を再読込。素材名で新規登録、＋ で編集中の候補に追加できます。'),head,list);
    pick(entry||'');
    return silence;
}
