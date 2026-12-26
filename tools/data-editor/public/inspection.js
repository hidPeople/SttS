import {inspectionTitles,sceneGroups,pageNames,fieldNames,definition,entries,unwrap,bindings,sensitivity,summarizeDeck,soundRows,soundValue,soundPair} from './inspection-values.js';
import {literal} from './sprite-values.js';
import {el,button} from './presentation-canvas.js';
import {child,lineText} from './conversation-fields.js';
import {soundClips,playClips} from './sound-library.js';
import {createBgmPreview} from './bgm-preview.js';
import {reactionStyles,cryNames,touchEvents} from './reaction-labels.js';

const filters=new Map(),voiceTrial={};
const listGroups=new Set(['VOICE_TRACKS','BASE_VOICE_PROFILES','SE_MIX','GLOBAL_FLAVORS','PLAYER_STATE_CONDITIONS','EVENT_BATTLES','ENEMY_TRAIT_REACTIONS',
    'DAMAGE_SPRITE_EFFECTS','BODY_PART_NAMES','BODY_PART_DEFAULT_NAMES','CARD_BOOLEAN_CONDITIONS','PORTRAIT_OVERLAY_RULES','intentSounds','attackSounds']);
const eventNames={card:'カード使用',breath:'余韻消費',breathRange:'余韻消費・専用区間',ep:'快感値',peak:'絶頂',hpRange:'ダメージ・専用区間'};
const number=n=>Number.isFinite(n)?String(Math.round(n*100)/100):'—';
const jp=n=>lineText(n).ja?.value;
function table(labels,rows,highlight){
    const wrap=el('div','','inspect-table'),t=el('table');
    const head=t.createTHead().insertRow();
    for(const label of labels)head.append(el('th',label));
    const body=t.createTBody();
    for(const [i,values] of rows.entries()){
        const r=body.insertRow();if(highlight===i)r.className='current';
        for(const value of values)r.insertCell().append(value??'—');
    }
    wrap.append(t);
    if(!rows.length)wrap.append(el('p','該当する設定はありません。','hint'));
    return wrap;
}
function mount(o,draw){
    const box=el('section');o.view.append(box);
    function refresh(){
        const scroll=box.querySelector('.inspect-table')?.scrollTop;
        try{box.replaceChildren(...draw());}catch(e){box.replaceChildren(el('p',e.message,'warning'));}
        const table=box.querySelector('.inspect-table');if(table&&scroll)table.scrollTop=scroll;
    }
    o.handlers.push(refresh);
}
function slider(o,title,max,start=0){
    const row=el('label',title,'studio-slider'),input=el('input'),value=el('output',start);
    input.type='range';input.min=0;input.max=max;input.value=start;
    input.oninput=()=>{value.textContent=input.value;o.update();};
    row.append(input,value);o.view.append(row);return ()=>input.valueAsNumber;
}
function line(s){return el('div',s,'inspect-stat');}
function localized(o,id){
    return o.lookup.get(id)??id;
}
function format(o,n){
    n=unwrap(n);
    if(!n)return '—';
    if(n.callee==='l')return jp(n);
    if(n.callee==='condition'||n.callee==='effect')return n.args.map(a=>format(o,a)).join(' · ');
    if(n.args)return (eventNames[n.callee]??n.callee)+'（'+n.args.map(a=>format(o,a)).join('、')+'）';
    if(n.items)return n.items.map(i=>format(o,i)).join('、');
    if(n.entries)return n.entries.map(({key,node})=>(fieldNames[key]??key)+' '+format(o,node)).join(' ／ ');
    if(n.kind==='boolean')return n.value?'有効':'無効';
    return String(localized(o,n.value??n.source));
}
const keysFor={PLAYER_STATE_CONDITIONS:'playerStates',ENEMY_TRAIT_REACTIONS:'enemies',DEFEAT_CONVERSATIONS:'enemies',EVENT_BATTLES:'eventBattles'};
function navigation(o,rows){
    const filter=el('input','','inspect-filter'),list=el('div','','inspect-list');
    filter.type='search';filter.placeholder='名前・ID・条件・本文で絞り込み';
    const buttons=rows.map(({key,node},i)=>{
        const excerpt=o.group==='GLOBAL_FLAVORS'?jp(child(child(node.items?.[0],'lines')?.items?.[0],'text'))?.slice(0,24):null;
        const caption=Object.values(touchEvents).find(t=>t.entry===key)?.label??excerpt??o.catalog.refs[keysFor[o.group]]?.find(r=>r.key===key)?.label??jp(child(unwrap(node),'name'))??node.value?.name??
            child(node,'part')?.value??child(node,'material')?.value??pageNames[o.group]?.[key]??key;
        const b=button(caption,()=>o.selectEntry(key));b.classList.toggle('primary',key===o.selected);
        b.append(el('small',caption===key?'›':key));list.append(b);
        return {b,source:[caption,key,node.source].join(' ').toLowerCase()};
    });
    filter.value=filters.get(o.group)??'';
    filter.oninput=()=>{filters.set(o.group,filter.value);for(const {b,source} of buttons)b.hidden=!source.includes(filter.value.trim().toLowerCase());};
    filter.oninput();
    if(buttons.some(({b})=>b.hidden&&b.classList.contains('primary'))){filter.value='';filter.oninput();}
    o.edit.append(filter,list);
    if(o.entry!==null)list.querySelector('.primary')?.scrollIntoView({block:'nearest'});
}
function editor(o){
    const rows=entries(o.root);
    if(listGroups.has(o.group)&&rows.length){
        const active=rows.find(r=>r.key===o.entry)??(o.group==='BASE_VOICE_PROFILES'?null:rows[0]);
        o.selected=active?.key??null;
        navigation(o,rows);
        if(!active)return;
        const title=el('strong','編集中　'+(child(active.node,'part')?.value??child(active.node,'material')?.value??active.key));
        o.edit.append(title,o.detail(active.node,active.key));
        if(o.group==='GLOBAL_FLAVORS' && Number.isInteger(o.position?.flavorRow)){
            const block=active.node.items[o.position.flavorRow];
            const target=child(block,'lines')?.items[o.position.slot]??block;
            const field=o.edit.querySelector('.field[data-start="'+target?.start+'"]');
            if(field)requestAnimationFrame(()=>{
                if(!o.alive())return;
                for(let parent=field.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
                field.scrollIntoView({block:'center'});
                field.classList.add('definition-highlight');
                field.querySelector('[aria-label="ja"]')?.focus({preventScroll:true});
                setTimeout(()=>field.classList.remove('definition-highlight'),2500);
            });
        }
    }else{
        if(o.entry!==null)o.edit.append(button('全項目を編集',()=>o.selectEntry(null)));
        const target=o.entry===null?o.root:o.node;
        if(!target)return;
        if(target===o.root&&o.root.entries&&rows.length&&rows.length<24&&!o.root.entries.some(e=>e.key===null)){
            for(const {key,node} of rows){
                const section=el('section');
                section.append(el('strong',pageNames[o.group]?.[key]??fieldNames[key]??key),o.detail(node,key));
                o.edit.append(section);
            }
        }else o.edit.append(o.detail(target,o.entry??o.group));
    }
}
// Mirror transient values without writing to the syntax tree while a save is queued.
export async function inspect(o){
    o.edit.classList.add('inspect-inputs');o.view.classList.add('inspect-results');
    o.root=unwrap(o.root);o.selected=o.entry;
    o.lookup=new Map(['cards','enemies','statuses','relics','conversationEvents','playerStates'].flatMap(k=>(o.catalog.refs[k]??[]).map(v=>[v.key,v.label??v.key])));
    const pending=new WeakMap();
    function read(n){
        n=unwrap(n);if(!n)return;
        if(pending.has(n))return pending.get(n);
        if(n.items)return n.items.map(read);
        if(n.entries)return Object.fromEntries(entries(n).map(e=>[e.key,read(e.node)]));
        return literal(n);
    }
    o.sound=node=>soundValue(node,o.model,pending);
    o.preview=(node,value)=>{
        if(Number.isFinite(value)||typeof value==='string'&&/^#[\da-f]{6}$/i.test(value))pending.set(node,value);
        else pending.delete(node);
        o.update();
    };
    let cache=new WeakMap();
    o.handlers.push(()=>{cache=new WeakMap();});
    o.data=(id=o.group,model=o.model)=>{
        const node=definition(model,id);
        if(!node)return;
        if(!cache.has(node))cache.set(node,read(node));
        return cache.get(node);
    };
    o.view.append(el('strong',inspectionTitles[o.group]));
    editor(o);
    o.edit.append(el('small','数値の見本は入力時に更新し、確定時に下書きへ保存します。構造の編集は「詳細フォーム」も使えます。'));
    if(sceneGroups.has(o.group)){
        const {inspectionStage}=await import('./inspection-stage.js');
        if(!o.alive())return;
        await inspectionStage(o);
        if(!o.alive())return;
        if(o.group==='PLAYER_DEFINITION'||o.group==='EVENT_BATTLES')battleSheet(o);
    }else if(o.model.file.endsWith('/baseVoice.ts'))await baseVoice(o);
    else if(o.model.file.endsWith('/voices.ts'))voiceSheet(o);
    else if(o.model.file.endsWith('/soundEffects.ts'))seSheet(o);
    else if(o.group==='BGM_BINDINGS')bgmSheet(o);
    else if(['PART_SENSITIVITY_LEVELS','MARKED_SENSITIVITY_MULTIPLIER'].includes(o.group))sensitivitySheet(o);
    else if(o.group==='CARD_ARTWORK_VARIANTS')await variants(o);
    else if(o.group==='TIP_STATUS_GROUPS'){
        const terms=definition(await o.readModel('cardText'),'CARD_SYSTEM_TERMS');
        if(o.alive())mount(o,()=>[table(['まとめる用語','一致する状態'],o.data().map(r=>[
            jp(child(child(terms,r.term),'name'))??r.term,r.statuses.map(id=>localized(o,id)).join(' ／ ')
        ]))]);
    }
    else details(o);
    if(o.alive())o.update();
}
function battleSheet(o){
    mount(o,()=>{
        const event=o.group==='EVENT_BATTLES',data=event?o.data()[o.selected]:o.data(),deck=data.startingDeckIds??data.deckIds??[];
        const list=ids=>(ids??[]).map(id=>localized(o,id)).join('、')||'なし';
        const result=[line('山札 '+deck.length+'枚 ／ '+new Set(deck).size+'種類'),table(['カード','枚数'],summarizeDeck(deck).map(([id,count])=>[localized(o,id),count]))];
        if(event){
            const eventNode=child(o.root,o.selected);
            const flow=[['戦闘前',data.introConversationId],['開始時',data.battleStartConversationId],
                ...data.beforeDrawEvents.map(e=>['ターン '+e.turn+(e.repeatWhileStatus?' 以降 · '+localized(o,e.repeatWhileStatus)+'中':''),[e.conversationId,e.cardIds?.length?'追加 '+list(e.cardIds):''].filter(Boolean).join(' ／ ')]),
                ['勝利',data.victoryConversationId],['勝利後',data.victory==='title'?'タイトル':'ニューゲーム'],
                ...entries(child(eventNode,'defeatConversations')).map(({node},i)=>['敗北 '+(i+1)+' · '+(format(o,child(node,'conditions'))==='—'?'その他':format(o,child(node,'conditions'))),child(node,'conversationId')?.value])];
            result.unshift(line('初期状態　'+list(data.statuses.map(s=>s.effect))+' ／ 除外レリック　'+list(data.excludedRelicIds)),table(['発生順・条件','会話・入手カード'],flow.filter(r=>r[1]).map(([k,id])=>[k,localized(o,id)])));
        }else result.unshift(line('初期レリック　'+list(data.relics)),table(['部位','累計快感値','絶頂回数'],Object.entries(data.initialEpProgress??{}).map(([k,v])=>[k,v.epDamage,v.orgasmCount])));
        return result;
    });
}
function sensitivitySheet(o){
    const ep=slider(o,'累計快感値',6000,100),count=slider(o,'絶頂回数',1200,20),bonus=slider(o,'敗北刻印',1);
    mount(o,()=>{
        const levels=o.data('PART_SENSITIVITY_LEVELS'),level=sensitivity(levels,ep(),count(),bonus());
        return [line('感度 Lv.'+level+'　×'+(level===6?o.data('MARKED_SENSITIVITY_MULTIPLIER'):levels[level]?.epDamageMultiplier??1)),
            table(['Lv','快感値','判定','絶頂回数','倍率'],Object.entries(levels).map(([k,v])=>[k,v.requiredEpDamage,v.conditionMode==='and'?'かつ':'または',v.requiredOrgasmCount,'×'+v.epDamageMultiplier]),level-1)];
    });
}

async function variants(o){
    const {cardArtworkCandidates}=await import('/shared/cardArtworkVariants.js');
    if(!o.alive())return;
    const files=new Set(o.catalog.imageFiles);
    const input=el('input'),label=el('label','戦闘ID','cv-field');
    input.value='normal';input.oninput=o.update;label.append(input);o.view.append(label);
    mount(o,()=>[table(['カード','指定','画像候補（検索順）','採用'],Object.entries(o.data()).flatMap(([id,parts])=>['',...parts].map(part=>{
        const candidates=cardArtworkCandidates(id,input.value.trim()||'normal',parts,part).map(c=>c.file);
        return [localized(o,id),part||'なし',candidates.join('\n'),candidates.find(f=>files.has('card/'+f))??'該当なし'];
    })))]);
}
function details(o){
    const group=o.group;
    const level=group==='BODY_PART_NAMES'?slider(o,'感度Lv',5):null;
    mount(o,()=>{
        const root=o.root,rows=entries(root),value=o.data(),current=child(root,o.selected);
        switch(group){
        case 'CHARACTER_PORTRAIT_CARD_ALIASES':return [table(['カード','立ち絵選択用の名前','該当する素材'],Object.entries(value).map(([id,alias])=>[
            localized(o,id),alias,(o.catalog.imageFiles??[]).filter(f=>f.startsWith('character/')&&f.split('_').includes(alias)).map(f=>f.slice(10)).join('\n')||'該当なし'
        ]))];
        case 'BODY_PART_NAMES':
        case 'BODY_PART_DEFAULT_NAMES':
            return [table(['部位','日本語','English','感度参照'],rows.map(({node})=>{
                const key=child(node,'part').value;
                const name=level?child(child(node,'names'),String(level())):child(node,'name');
                return [key,jp(name),lineText(name).en?.value,o.data('BODY_PART_STAT_PART')[key]];
            }),Number(o.selected))];
        case 'BODY_PART_ALIASES':
        case 'BODY_PART_TOKENS':
        case 'BODY_PART_STAT_PART':{
            const stats=o.data('BODY_PART_STAT_PART'),aliases=o.data('BODY_PART_ALIASES');
            const names=entries(definition(o.model,'BODY_PART_DEFAULT_NAMES'));
            const keys=group==='BODY_PART_ALIASES'?aliases:[...new Set([...Object.keys(stats),...aliases])];
            return [table(['置換文字','標準名','感度参照'],keys.map(key=>[
                '{default'+key+'}',jp(child(names.find(v=>child(v.node,'part')?.value===key)?.node,'name')),stats[key]
            ]))];
        }
        case 'TIP_PLAIN_PHRASES':return [line('単語の一部を用語としてリンクしない表現'),table(['対象の表現'],rows.map(({node})=>[format(o,node)]))];
        case 'CARD_SYSTEM_TERM_COLOR':{
            const paper=el('article','','rule-paper'),term=el('strong','ブロック');
            term.style.color=value;paper.append('衣類を強化して、',term,'を得る。');
            return [paper,line('用語の色　'+value)];
        }
        case 'CARD_BLOCK_CARRY_DESCRIPTION':return [el('article',jp(root),'rule-paper'),el('p',lineText(root).en?.value,'readout')];
        case 'CARD_BOOLEAN_CONDITIONS':return [table(['条件','成立','不成立'],rows.map(({key,node})=>[key,jp(child(node,'yes')),jp(child(node,'no'))]),rows.findIndex(e=>e.key===o.selected))];
        case 'NOVEL_CONTROLS':return [line('スキップ　'+value.skip.intervalMs+' ms 間隔'),table(['入力','動作','重複'],bindings(value))];
        case 'AUDIO_SETTINGS':{
            const ratio=v=>Math.min(1,Math.max(0,v/Math.max(1,value.maxVolume)));
            return [line('マスター '+value.defaultMaster+' / '+value.maxVolume+'　フェード '+value.fadeOutSeconds+' 秒'),
                table(['音量','初期値','マスター込み','基準倍率込み'],[['BGM',value.defaultBgm],['ボイス',value.defaultVoice],['効果音',value.defaultSe]].map(([k,v])=>{
                    const gain=ratio(value.defaultMaster)*ratio(v);
                    return [k,v,number(gain*100)+'%',number(gain*(k==='BGM'?value.defaultBgmBaseVolume:1)*100)+'%'];
                })),el('small','個別音量を適用する前の初期設定です。現在のプレイヤーの設定は変わりません。')];
        }
        case 'PLAYER_STATE_CONDITIONS':{
            const n=unwrap(current);
            return [line(jp(child(n,'name'))+'　いずれかの行が成立。行内の条件はすべて必要です。'),
                table(['候補','条件'],entries(child(n,'anyOf')).map(({node},i)=>[i+1,entries(node).map(e=>format(o,e.node)).join(' ＋ ')])),
                ...['sumStacks','rankGroup'].filter(k=>child(n,k)).map(k=>line((k==='rankGroup'?'グループ段階　':'合計スタック　')+format(o,child(n,k))))];
        }
        case 'GLOBAL_FLAVORS':{
            const lines=entries(current).flatMap(({node},i)=>entries(child(node,'lines')).map(({node:ln})=>[
                (i+1)+' · '+(child(node,'conditions')?format(o,child(node,'conditions')):'常時'),
                [child(ln,'kind')?.value,reactionStyles[child(ln,'bubble')?.value],cryNames[child(ln,'cry')?.value]].filter(Boolean).join('\n'),
                [jp(child(ln,'text')),lineText(child(ln,'text')).en?.value,child(ln,'conditions')&&format(o,child(ln,'conditions'))].filter(Boolean).join('\n')]));
            return [line('候補 '+lines.length+'件 ／ 置換前の原文'),table(['グループ・条件','種類','日本語・英語'],lines)];
        }
        case 'DEFEAT_CONVERSATIONS':return [table(['敗北時の相手','再生する会話'],Object.entries(value).map(([k,v])=>[k==='default'?'共通':localized(o,k),localized(o,v)]))];
        case 'ENEMY_AFTERSHOCKS_OVERLOAD':return [line('余韻の上限超過　'+localized(o,value.effect)+' ×'+value.stacks)];
        case 'ENEMY_ORGASM_AFTERSHOCKS_INTENT':{
            const intent=root.args?.[0]??root;
            return [el('article',jp(child(intent,'label')),'rule-paper'),line('効果　'+(format(o,child(intent,'effects'))||'なし')),
                table(['種別','表示候補'],entries(child(intent,'flavors')).flatMap(e=>entries(e.node).map(x=>[child(x.node,'kind')?.value,jp(child(x.node,'text'))])))];
        }
        case 'ENEMY_TRAIT_REACTIONS':return [table(['タイミング','優先度','条件・効果'],entries(current).map(({node})=>[child(node,'timing')?.value,child(node,'priority')?.value,format(o,node)]))];
        default:return [table(['設定','適用内容'],entries(root.args?.[0]??root).map(({key,node})=>[key,format(o,node)]))];
        }
    });
}
function voicePlayer(o){
    const audio=el('audio'),label=el('small','音声は試聴を押したときだけ読み込みます。');
    audio.controls=true;audio.volume=.35;o.view.append(label,audio);
    let url,controller;
    const stop=()=>{
        controller?.abort();audio.pause();audio.removeAttribute('src');audio.load();
        if(url)URL.revokeObjectURL(url);url=null;
    };
    o.cleanup.push(stop);
    return file=>button('▶ '+file,async()=>{
        stop();
        controller=new AbortController();
        const {signal}=controller;
        label.textContent='読み込み中…';
        try{
            const data=await o.api('voice-review?name='+encodeURIComponent(file));
            if(signal.aborted)return;
            const response=await fetch('/api/voice-audio?'+new URLSearchParams({name:file,sha256:data.sha256}),{headers:{'X-Editor-Token':document.querySelector('meta[name=editor-token]').content},signal});
            if(!response.ok)throw Error('音源を読み込めません。');
            const bytes=await response.arrayBuffer();
            if(signal.aborted)return;
            url=URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
            audio.src=url;label.textContent=file+' ／ 全体を試聴 · 開始点 '+data.enabled.length+'件 · 絶頂区間 '+data.peaks.length+'件';
            await audio.play();
        }catch(e){if(!signal.aborted)label.textContent=e.message;}
    });
}
async function baseVoice(o){
    const [{baseVoiceFormula,desireStatuses},voices]=await Promise.all([import('/shared/baseVoiceFormula.js'),o.readModel('voices')]);
    if(!o.alive())return;
    const gagged=new Set(o.data('VOICE_RESTRICTIONS',voices).Gagged);
    const fields=el('div','','inspect-grid'),controls={};
    o.view.append(fields);
    for(const [key,title,max] of [['desire','欲情Lv',desireStatuses.length],['after','余韻',100],['chain','連続絶頂系',3],['insert','挿入 V/A',2],['intrude','侵入 V/A',2],['parasites','寄生',100],['ep','快感値 %',100],['floor','下限 %',100],['mouth','口',['なし','挿入M','侵入M']],['oral','直前に口を使った',1],['turnedOn','発情',1],['hungry','飢餓',1],['fainted','失神',1]]){
        const lab=el('label',title,'cv-field'),input=el(Array.isArray(max)?'select':'input');
        if(Array.isArray(max))max.forEach((v,i)=>input.add(new Option(v,i)));
        else if(max===1)input.type='checkbox';
        else {input.type='number';input.min=0;input.max=max;input.value=key==='ep'?80:0;}
        if(Object.hasOwn(voiceTrial,key)){
            if(max===1)input.checked=voiceTrial[key];else input.value=voiceTrial[key];
        }
        input.oninput=()=>{voiceTrial[key]=max===1?input.checked:input.value;o.update();};
        lab.append(input);fields.append(lab);
        controls[key]=()=>max===1?input.checked:Math.min(Array.isArray(max)?max.length-1:max,Math.max(0,Math.floor(Number(input.value)||0)));
    }
    const play=voicePlayer(o);
    mount(o,()=>{
        const d=Object.fromEntries(['BASE_VOICE_PROFILES','FAINTED_BASE_VOICE','weights','oralProfiles','afters','epThresholds','reserves'].map(k=>[k,o.data(k)]));
        const state=Object.fromEntries(Object.entries(controls).map(([k,f])=>[k,f()]));
        state.gagged=state.mouth!==0;state.mouth=[undefined,'insert','intrude'][state.mouth];
        if(state.insert+state.intrude>2||state.floor>state.ep)return [line('挿入と侵入は合計2以下、下限は快感値以下にしてください。')];
        const {target,files}=baseVoiceFormula(d,gagged).chooseBaseVoice(state);
        const result=[line('目標指標 '+number(target.intensity)+' ／ '+number(target.bpm)+' BPM ／ '+number(target.lufs)+' LUFS'),
            el('strong',files.length?'選ばれる候補（前回の指標なし）':'該当するベース音声なし'),...files.map(play)];
        if(o.group==='BASE_VOICE_PROFILES')result.push(table(['音源を編集','指標','BPM','LUFS','条件'],Object.entries(d.BASE_VOICE_PROFILES).sort((a,b)=>a[1].intensity-b[1].intensity).map(([file,p])=>[
            button((files.includes(file)?'◆ ':'')+file,()=>o.selectEntry(file)),p.intensity,p.bpm,p.lufs,[gagged.has(file)?'Gagged':'',p.requires].flat().filter(Boolean).join(' / ')])));
        if(o.selected&&o.group==='BASE_VOICE_PROFILES')result.unshift(play(o.selected));
        return result;
    });
}
function voiceSheet(o){
    const play=voicePlayer(o);
    const score=o.group==='VOICE_COOLDOWN'?slider(o,'直前の指標',100,50):null;
    mount(o,()=>{
        const data=o.data(),rows=entries(o.root);
        if(score){
            const files=data.bands.find(b=>score()>=b.minIntensity)?.files??[];
            return [line(files.join(' → ')||'該当なし'),...Array.from(new Set(files)).map(play),line('強い解除音の境界　'+data.releaseThreshold),play(data.strongReleaseFile)];
        }
        if(o.group==='TURN_START_VOICE_STATUSES')return [table(['優先順','ターン開始時の状態'],rows.map(({node},i)=>[i+1,localized(o,definition(o.model,node.source)?.value??node.value??node.source)]))];
        if(o.group==='VOICE_TRACKS')return [play(o.selected),table(['用途','選択条件'],entries(child(o.root,o.selected)).map(({node})=>[eventNames[node.callee]??node.callee??'個別指定',node.args?.map(a=>format(o,a)).join(' ／ ')||node.source]))];
        if(typeof data==='string')return [play(data)];
        if(o.group==='TITLE_VOICES')return [table(['場面','試聴'],Object.entries(data).map(([k,v])=>[k,play(v)]))];
        return [table(['項目','適用内容'],rows.map(({key,node},i)=>[o.root.items?i+1:key,format(o,node)]))];
    });
}

function bgmSheet(o){
    const panel=el('div');let current;
    o.view.append(panel);o.cleanup.push(()=>current?.dispose());
    mount(o,()=>{
        const rows=[];
        function walk(record,title=''){
            for(const [key,value] of Object.entries(record)){
                const label=[title,key].filter(Boolean).join(' / ');
                if(typeof value==='string')rows.push([label,button('▶ '+value,()=>{
                    current?.dispose();
                    current=createBgmPreview(value,o.catalog.bgmFiles??[],()=>o.data('BGM_TRACKS')[value],()=>o.data('AUDIO_SETTINGS').defaultBgmBaseVolume);
                    panel.replaceChildren(current.panel);
                    void current.play(false);
                })]);
                else if(value)walk(value,label);
            }
        }
        walk(o.data());return [table(['使用場面','曲を選んで試聴'],rows)];
    });
}
function seSheet(o){
    const mixPage=o.group==='SE_MIX'||o.group==='hover';
    const interval=mixPage?slider(o,'2回目まで（ms）',600,120):null;
    const state=el('small','ボタンを押すと割り当てた音を試聴できます。');
    let generation=0,stops=[];
    const stop=()=>{generation++;stops.forEach(fn=>fn());stops=[];};
    o.cleanup.push(stop);o.view.append(button('■ 停止',stop),state);
    const play=async take=>{
        stop();const key=generation;
        try{
            const clips=await soundClips(take.map(v=>v.sound),o.model);
            if(generation!==key)return;
            const mix=o.data('SE_MIX');
            state.textContent=clips.map(c=>c.error??c.file).join(' ＋ ');
            clips.forEach((clip,i)=>{
                const layer=take[i];
                if(!clip.buffer)return;
                const start=()=>{if(key===generation)stops.push(playClips([{...clip,gain:(mix[layer.sound]?.gain??1)*(layer.gain??1)}],0,1,layer.durationMs,.45));};
                if(layer.delayMs){const timer=setTimeout(start,layer.delayMs);stops.push(()=>clearTimeout(timer));}
                else start();
            });
        }catch(e){if(generation===key)state.textContent=e.message;}
    };
    mount(o,()=>{
        if(mixPage){
            const id=o.group==='hover'?'hover':o.selected;
            const mix=o.data('SE_MIX')[id]??o.data(child(definition(o.model,'SE_MIX'),id)?.source);
            const take=soundPair(id,mix,interval());
            return [line('音量 '+number((mix?.gain??1)*100)+' % ／ 間隔 '+(mix?.gapMs??12)+' ms 未満は抑制'),
                button('「'+id+'」の音量倍率・音源を編集',()=>o.goGroup('SE_FILES',id)),
                el('small','この画面の試聴は設定した音量の45%です。「効果音の登録と試聴」では設定した倍率で再生します。'),
                button('▶ '+id,()=>play([{sound:id}])),button('▶ 2回試す',()=>play(take)),
                line(take.length<2?'2回目は鳴りません':'2回目は通常の '+number(take[1].gain*100)+' %')];
        }
        if(['slimeInfestations','REPEAT_INTENT_UNTIL_APPLIED','STATUS_TRIGGER_SOUNDS'].includes(o.group)){
            const ids=o.data('slimeInfestations');
            const runs=['statusSoundOverrides','STATUS_TRIGGER_SOUNDS'].map(k=>definition(o.model,k)?.source.match(/slimeInfestations\.map\([^,]+,\s*['"]([^'"]+)['"]/u)?.[1]);
            return [line('付与まで繰り返す状態　'+ids.map(id=>localized(o,id)).join(' ／ ')),
                ...runs.map((sound,i)=>sound?button('▶ '+(i?'発動':'付与')+' · '+sound,()=>play([{sound}])):line('共通音を特定できません。詳細フォームを確認してください。'))];
        }
        if(o.group==='BLOCK_SOUND_GAP_MS'){
            const delayMs=o.data();
            return [line('打撃から '+delayMs+' ms 後に再生'),...['blockGuard','blockBreak'].map((sound,i)=>
                button(i?'▶ 打撃 → 盾の破壊':'▶ 打撃 → 盾の防御',()=>play([{sound:'strike'},{sound,delayMs}])) )];
        }
        const node=o.entry!=null&&!['TURN_REWIND_SE','intrusion','intrusionRemoval','parasite'].includes(o.group)?child(o.root,o.entry):o.root;
        const rows=soundRows(o.sound(node));
        return [table(['行動・候補','開始時刻と音量'],rows.map(([key,take])=>[button('▶ '+(key||o.selected||'試聴'),()=>play(take)),
            take.map(l=>l.sound+'　+'+(l.delayMs??0)+' ms · '+number((l.gain??1)*100)+'%'+(l.durationMs?' ／ '+l.durationMs+' ms':'')).join('\n')]))];
    });
}
