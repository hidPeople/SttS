import { literal } from './sprite-values.js';
import { soundTable, soundClips, playClips, loadClip } from './sound-library.js';

const kinds={peaks:'絶頂区間',ends:'絶頂終了区間',hpDamage:'ダメージ',headTouch:'頭タッチ',
    aftershockBreath:'余韻消費',gaggedRelease:'Gagged解除',titleSigil:'タイトル淫紋タッチ'};
const heartName=({tone,intervalMs})=>(tone==='blackLove'?'沈む鼓動':'鼓動の余韻')+' · '+(intervalMs?intervalMs+' ms':'周期ごとに抽選');
const seconds=ms=>(ms/1000).toFixed(3);
const span=r=>seconds(r.start)+' ～ '+seconds(r.end)+' 秒';
const pick=a=>a[Math.floor(Math.random()*a.length)];
export function soundGroup(id){
    if(/^(titleNeon|newGameStroke|hover|confirm|back|menu|tip|log|galleryStep|controlOn|controlOff|hideText|showText|save|handHover)$/.test(id))return 'UI系';
    if(/^(miss|hpHeal|blockGuard|blockBreak|strike|crescent|slice|overflow.*|love.*|blackLove|enemyRelease|swallow|orgasmSigil)$/.test(id))return 'ダメージ系';
    if(/^(timeAbility|rewindClock|footsteps|walk|cellStep|tvNoise|touchHead|touchBody|sigil)$/.test(id))return 'その他';
    return '戦闘行動系';
}
export function ranges(index){
    return Object.entries(index).flatMap(([file,track])=>Object.keys(kinds).flatMap(kind=>
        (track[kind]??[]).map(({start,end,climax},i)=>({file,kind,start,end,climax,number:i+1}))));
}

// Only load compressed media for the current selection. Never decode an entire voice into PCM.
function voicePlayer(){
    const cache=new Map(), abort=new AbortController();
    let current;
    async function url(file,track){
        const response=await fetch('/api/voice-audio?'+new URLSearchParams({name:file,sha256:track.sha256}),
            {headers:{'X-Editor-Token':document.querySelector('meta[name=editor-token]').content},signal:abort.signal});
        if(!response.ok)throw Error(file+' を読み込めません。音源と区間の保存状態を確認してください。');
        const bytes=await response.arrayBuffer();
        abort.signal.throwIfAborted();
        return URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}));
    }
    function media(file,track){
        if(!cache.has(file)){
            cache.set(file,url(file,track).catch(e=>{cache.delete(file);throw e;}));
            if(cache.size>3){
                const oldest=cache.keys().next().value;
                cache.get(oldest).then(u=>URL.revokeObjectURL(u),()=>{});
                cache.delete(oldest);
            }
        }
        return cache.get(file);
    }
    function stop(){
        current?.audio.pause();current=undefined;
    }
    function sync(track,file,key,offset,loop,rate,error){
        if(!track){stop();return;}
        if(current?.key===key){
            if(current.audio.playbackRate!==rate)current.audio.playbackRate=rate;
            if(current.held){
                const item=current;
                item.held=false;
                item.audio.play().catch(e=>{if(current===item)error(e.message);});
            }
            return;
        }
        stop();
        const audio=new Audio(), item=current={key,audio};
        media(file,track).then(async src=>{
            if(current!==item)return;
            audio.src=src;audio.loop=loop;audio.playbackRate=rate;
            audio.currentTime=(offset??pick(track.starts)??0)/1000;
            if(!item.held)await audio.play();
        }).catch(e=>{if(current===item)error(e.message);});
    }
    // Keep a playing excerpt at its precise media position during a page change.
    function hold(){
        if(!current)return;
        current.held=true;
        current.audio.pause();
    }
    return {sync,stop,hold,media,dispose(){
        stop();abort.abort();
        for(const u of cache.values())u.then(v=>URL.revokeObjectURL(v),()=>{});
        cache.clear();
    }};
}

const el=(tag,text='',cls='')=>{
    const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
};
function button(text,run,cls){
    const b=el('button',text,cls);b.type='button';b.onclick=run;return b;
}
function toggle(title,checked,run,disabled=false){
    const label=el('label'), input=el('input');
    input.type='checkbox';input.checked=checked;input.disabled=disabled;
    input.onchange=()=>{input.checked=checked;run(!checked);};
    label.append(input,' '+title);return label;
}

export function createConversationAudio({api,readModel,sounds,pause,state}){
    const player=voicePlayer();
    let loading, index, profiles, restrictions, logic, dialog, dead=false, inherited, mode=state.voiceFilter??'file';
    function load(){
        return loading??=Promise.all([api('conversation-voices'),readModel('baseVoice'),readModel('voices'),import('/shared/conversationVoice.js')])
            .then(([tracks,m,v,lib])=>{
                index=tracks;logic=lib;
                restrictions=new Set(literal(v.declarations.find(d=>d.name==='VOICE_RESTRICTIONS')?.node)?.Gagged??[]);
                profiles=literal(m.declarations.find(d=>d.name==='BASE_VOICE_PROFILES')?.node)??{};
            }).catch(e=>{loading=undefined;throw e;});
    }
    const name=file=>file.replace(/\.mp3$/i,'')+'　指標 '+(profiles[file]?.intensity??'–');
    async function timeline(page,enabled=true){
        if(!inherited && !page.baseVoice && !page.voiceClips?.length)return;
        await load();
        const cues=logic.conversationVoicePlan(page.voiceClips,index);
        const invalid=cues.length!==(page.voiceClips?.length??0)||page.baseVoice&&!index[page.baseVoice]?.starts.length ||
            cues.some(c=>page.voiceClips[c.index].ending&&!c.ending);
        if(inherited)cues.unshift(inherited);
        inherited=undefined;
        const base=page.baseVoice;
        const first=logic.voiceAt(cues,0)?.range.file??base;
        let warning;
        if(enabled&&first&&index[first]){
            try{await player.media(first,index[first]);}catch(e){warning=e.message;}
        }
        let next=0;
        const prepared=new Set();
        return {cues,base,invalid,warning,
            reroll(){
                if(!cues.some(c=>c.loop&&c.index>=0))return false;
                const carry=cues.filter(c=>c.index<0);
                cues.splice(0,cues.length,...carry,...logic.conversationVoicePlan(page.voiceClips,index));
                next=0;prepared.clear();
                return true;
            },
            sync(ms,rate,error){
                const part=logic.voiceAt(cues,ms);
                while(next<cues.length && cues[next].at<=ms+800){
                    const file=cues[next++].range.file;
                    if(index[file])player.media(file,index[file]).catch(()=>{});
                }
                if(part){
                    const r=part.range;
                    if(part.ending && part.ending.file!==r.file && r.end-r.start-part.offset<=800 && !prepared.has(part.cue)){
                        prepared.add(part.cue);
                        const file=part.ending.file;
                        player.media(file,index[file]).catch(()=>{});
                    }
                    const offset=r.start+part.offset;
                    player.sync(index[r.file],r.file,r,part.cue.loop?offset%index[r.file].duration:offset,!!part.cue.loop,rate,error);
                } else player.sync(index[base],base,base,undefined,true,rate,error);
            },
            carry(ms){
                const part=logic.voiceAt(cues,ms);
                inherited=part && {...part.cue,at:part.cue.at-ms,index:-1};
                if(part)player.hold();
            }
        };
    }

    let audition, cancel;
    function silence(){
        cancel?.();cancel=undefined;
        if(audition)audition.textContent='▶';
        audition=undefined;
    }
    function test(value){
        const b=button('▶',async()=>{
            pause();
            const same=b===audition;silence();if(same)return;
            audition=b;b.textContent='■';
            const controller=new AbortController(), live=()=>!controller.signal.aborted&&!dead;
            let finish=()=>{};
            cancel=()=>{controller.abort();finish();};
            try{
                if(value.tone||typeof value==='string'&&!value.endsWith('.mp3')){
                    const model=await sounds(), table=value.tone&&soundTable(model);
                    const variant=value.intervalMs && table[value.tone]?.files.find(f=>f.endsWith('-'+value.intervalMs));
                    const clips=value.tone?[await loadClip(table,value.tone,variant)]:await soundClips([value],model);
                    if(!live())return;
                    if(clips[0].error)throw Error(clips[0].error);
                    const stop=playClips(clips), timer=setTimeout(silence,clips[0].ms);
                    finish=()=>{clearTimeout(timer);stop();};
                } else {
                    await load();
                    const base=typeof value==='string';
                    const cue=base?null:logic.conversationVoicePlan([value],index)[0];
                    if(!base&&!cue)throw Error('登録済み区間と一致しません。再選択してください。');
                    for(const range of base?[{file:value}]:[cue.range,cue.ending].filter(Boolean)){
                        if(!live())return;
                        const src=await player.media(range.file,index[range.file]);
                        if(!live())return;
                        const a=new Audio(src);
                        a.loop=!!cue?.loop;
                        let last=range.start??0,wrap=0;
                        a.currentTime=(base?pick(index[value].starts)??0:range.start)/1000;
                        await new Promise((resolve,reject)=>{
                            let frame;
                            finish=()=>{cancelAnimationFrame(frame);a.pause();resolve();};
                            a.onended=finish;
                            const check=()=>{
                                const now=a.currentTime*1000;
                                if(a.loop&&last-now>50)wrap+=index[range.file].duration;
                                last=now;
                                if(!base&&now+wrap>=range.end)finish();
                                else frame=requestAnimationFrame(check);
                            };
                            a.play().then(()=>{if(live())check();},reject);
                        });
                    }
                    if(live())silence();
                }
            }catch(e){if(live()){silence();alert(e.message);}}
        },'cv-audition');
        b.title='試聴 / 停止';b.setAttribute('aria-label',b.title);return b;
    }

    // Native option elements cannot host a separate audition control.
    function picker(title,type,selected,choose){
        const b=button(title,async()=>{
            pause();silence();
            const box=dialog=el('dialog','','cv-audio-menu');
            const top=el('div','','cv-line'),filters=el('div','','cv-line'),list=el('div','読込中…','cv-audio-list');
            const search=el('input');search.type='search';search.placeholder='音源名・種類で検索';
            top.append(el('strong',({base:'ベースボイス',effect:'効果音',heart:'心音と二拍目までの間隔',range:'区間ボイス',ending:'絶頂終了区間'})[type]),
                button('閉じる',()=>box.close()));
            box.append(top,filters,search,list);
            box.onclose=()=>{if(dialog===box){silence();dialog=undefined;}box.remove();};
            box.onclick=e=>{
                const r=box.getBoundingClientRect();
                if(e.target===box&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))box.close();
            };
            document.body.append(box);box.showModal();
            const rect=b.getBoundingClientRect();
            box.style.left=Math.max(8,Math.min(rect.left,innerWidth-box.offsetWidth-8))+'px';
            box.style.top=Math.max(8,Math.min(rect.bottom+3,innerHeight-box.offsetHeight-8))+'px';
            search.focus();
            try{
                const se=type==='effect'?soundTable(await sounds()):null;
                if(!se&&type!=='heart')await load();
                if(dead||!box.open)return;
                let tracks=[],all=[];
                const voiceMenu=!se&&type!=='heart';
                const filter=toggle('Gagged',!!state.gagged,v=>{
                    state.gagged=v;filter.firstChild.checked=v;setup();
                });
                filter.title='チェック時はGagged対応音源だけを表示します';
                const active=r=>r.tone?heartName(r)===heartName(selected):typeof r==='string'?selected===r:r.file===selected?.file && r.kind===(selected.kind??'ends') && r.start===selected.start && r.end===selected.end;
                let group, options;
                function draw(){
                    silence();list.replaceChildren();
                    const query=search.value.trim().toLowerCase();
                    for(const [value,label] of options){
                        if(!label.toLowerCase().includes(query))continue;
                        const row=el('div','','cv-audio-option');
                        const commit=button(label,()=>{
                            silence();box.close();
                            if(!active(value))choose(value);
                        },active(value)?'current':'');
                        row.append(commit,test(value));list.append(row);
                    }
                    if(!list.childElementCount)list.append(el('small','一致する候補がありません。'));
                }
                function optionsFor(key){
                    if(type==='heart')options=['sigil','blackLove'].flatMap(tone=>[undefined,160,180,200].map(intervalMs=>{
                        const cfg={tone,intervalMs};return [cfg,heartName(cfg)];
                    }));
                    else if(se)options=Object.entries(se).filter(([id])=>soundGroup(id)===key)
                        .map(([id,o])=>[id,id+'  ·  '+o.files.join(' / ')]);
                    else if(type==='base')options=tracks.filter(file=>index[file].starts.length).map(file=>[file,name(file)]);
                    else options=all.filter(r=>type==='ending'?r.kind==='ends':mode==='file'?r.file===key:r.kind===key)
                        .map(r=>[r,name(r.file)+'  ·  '+kinds[r.kind]+' #'+r.number+'　'+span(r)+(r.climax?'　◆ 本絶頂あり':'')]);
                    if(type==='range'&&mode==='file'&&index[key]?.starts.length)
                        options.unshift([{kind:'base',file:key,count:1},'ベースボイス切り出し　·　'+name(key)+'　ランダム開始']);
                    draw();
                }
                function setup(){
                    filters.replaceChildren();
                    if(voiceMenu){
                        tracks=Object.keys(index).sort().filter(file=>!state.gagged||restrictions.has(file));
                        all=ranges(Object.fromEntries(tracks.map(file=>[file,index[file]])));
                        if(type!=='range')filters.append(filter);
                    }
                    if(type==='base'||type==='ending'||type==='heart'){optionsFor();return;}
                    group=el('select');group.addEventListener('media-open',silence);if(mode==='file'&&voiceMenu)group.dataset.media='voice';
                    group.setAttribute('aria-label',se?'効果音の分類':mode==='file'?'音源':'区間種別');
                    if(se){
                        for(const key of ['UI系','戦闘行動系','ダメージ系','その他'])group.append(new Option(key,key));
                        if(selected)group.value=soundGroup(selected);
                        else if(state.seGroup)group.value=state.seGroup;
                    }else{
                        for(const [key,label] of [['file','音源から'],['kind','種類から']])
                            filters.append(button(label,()=>{mode=state.voiceFilter=key;setup();},mode===key?'current':''));
                        const choices=mode==='file'?tracks.filter(file=>index[file].starts.length||all.some(r=>r.file===file)).map(f=>[f,name(f)]):
                            Object.entries(kinds).filter(([kind])=>all.some(r=>r.kind===kind));
                        for(const [key,label] of choices)group.append(new Option(label,key));
                        const initial=selected?.[mode]??state['voiceGroup_'+mode];
                        if(choices.some(([key])=>key===initial))group.value=initial;
                    }
                    group.onchange=()=>{
                        state[se?'seGroup':'voiceGroup_'+mode]=group.value;
                        search.value='';optionsFor(group.value);
                    };
                    filters.append(group);if(voiceMenu)filters.append(filter);group.onchange();
                }
                search.oninput=draw;setup();
            }catch(e){list.textContent=e.message;}
        },'cv-audio-pick');
        b.setAttribute('aria-haspopup','dialog');return b;
    }

    function render(voice,sound,page,save){
        const effects=page.se??[], clips=page.voiceClips??[];
        function editSE(i,id){
            const next=effects.slice();next.splice(i,1,...(id?[id]:[]));
            save(next.length?{se:next}:{se:undefined,seDurationMs:undefined});
        }
        function editClip(i,clip){
            const next=clips.slice();
            next.splice(i,1,...(clip?[Object.fromEntries(Object.entries(clip).filter(([,v])=>v!==undefined))]:[]));
            save({voiceClips:next.length?next:undefined});
        }
        function row(host,pick,value,remove){
            const line=el('div','','cv-line');line.append(pick);
            if(value)line.append(test(value));
            if(remove)line.append(button('削除',remove));
            host.append(line);return line;
        }
        function number(label,value,min,save){
            const input=el('input');input.type='number';input.min=min;input.step=1;input.value=value;
            input.onchange=()=>{
                const n=input.valueAsNumber;
                if(!Number.isSafeInteger(n)||n<min){input.value=value;return;}
                if(n!==value)save(n);
            };
            const field=el('label',label+' ','cv-cue-time');field.append(input);return field;
        }
        sound.append(el('small','開始時刻はページ表示からのミリ秒です。同じ時刻の音は同時に鳴ります。'));
        effects.forEach((item,i)=>{
            const id=item.sound??item,delay=item.delayMs??0;
            const update=(sound,delayMs)=>editSE(i,delayMs?{sound,delayMs}:sound);
            row(sound,picker(id,'effect',id,v=>update(v,delay)),id,()=>editSE(i))
                .prepend(number('開始 (ms)',delay,0,n=>update(id,n)));
        });
        row(sound,picker('＋ 効果音','effect',null,v=>editSE(effects.length,v)));
        voice.append(el('small','ベースは未設定で停止。前後のページで同じ音源なら継続します。'));
        const base=page.baseVoice;
        row(voice,picker(base??'ベースボイスを選択','base',base,v=>save({baseVoice:v})),base,base?()=>save({baseVoice:undefined}):null);
        voice.append(el('small','区間はページ表示からの開始時刻で指定。後から始まる声を優先し、同時刻なら下の行を再生します。'));
        const range=({file,start,end})=>({file,start,end});
        function choose(i){
            const old=clips[i];
            return picker(old?old.kind==='base'?'ベース切り出し · '+old.file+'　ランダム':kinds[old.kind]+'  ·  '+old.file+'　'+span(old):'＋ 区間ボイス','range',old,r=>{
                const last=clips.at(-1);
                const delayMs=old?.delayMs??(old||!last?0:Math.max(0,...logic.conversationVoicePlan(clips,index).map(c=>c.at+c.duration)));
                if(r.kind==='base')return editClip(i,{kind:r.kind,file:r.file,count:old?.count??1,delayMs});
                editClip(i,{kind:r.kind,...range(r),delayMs,
                    coreOnly:r.climax?old?.coreOnly:undefined,ending:r.kind==='peaks'?old?.ending:undefined});
            });
        }
        clips.forEach((clip,i)=>{
            const panel=el('div','','cv-voice-clip'), line=el('div','','cv-line');
            const field=el('input');field.type='number';field.min=0;field.step=1;field.value=clip.delayMs??0;
            field.onchange=()=>{
                if(!field.value||!field.reportValidity()){field.value=clip.delayMs??0;return;}
                if(+field.value!==(clip.delayMs??0))editClip(i,{...clip,delayMs:+field.value});
            };
            const label=el('label','開始 (ms) ');label.append(field);
            line.append(el('strong','区間 '+(i+1)),label);
            if(clips.some((other,k)=>k>i&&(other.delayMs??0)===(clip.delayMs??0)))line.append(el('small','同時刻の後の行で上書き'));
            panel.append(line);
            row(panel,choose(i),clip,()=>editClip(i));
            if(clip.kind==='base')line.append(number('区間数',clip.count,1,count=>editClip(i,{...clip,count})));
            if(clip.kind==='peaks'){
                const ending=clip.ending;
                const menu=picker(ending?ending.file+'　'+span(ending):'絶頂終了区間を選択','ending',ending,r=>editClip(i,{...clip,ending:range(r)}));
                const core=toggle('本絶頂区間のみ',!!clip.coreOnly,v=>editClip(i,{...clip,coreOnly:v||undefined}),!clip.coreOnly);
                const extras=el('div','','cv-line');
                extras.append(core,toggle('絶頂終了区間をつける',!!ending,v=>v?menu.click():editClip(i,{...clip,ending:undefined})));
                panel.append(extras);
                if(ending)row(panel,menu,{...ending,kind:'ends'});
                load().then(()=>{
                    const peak=index[clip.file]?.peaks.find(r=>r.start===clip.start&&r.end===clip.end);
                    core.firstChild.disabled=!peak?.climax&&!clip.coreOnly;
                    core.append(el('small',peak?.climax?span(peak.climax):'本絶頂未登録'));
                }).catch(e=>core.append(el('small',e.message)));
            }
            voice.append(panel);
        });
        row(voice,choose(clips.length));
    }
    return {render,timeline,silence,heartbeat:(cfg,save)=>picker(heartName(cfg),'heart',cfg,save),stop(){player.stop();inherited=undefined;},
        dispose(){dead=true;dialog?.close();silence();player.dispose();}};
}
