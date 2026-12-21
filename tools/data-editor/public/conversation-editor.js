import {bindVisualRange} from './visual-range.js';
import {timePatch} from './timeline.js';
import {draftBadge} from './draft-badge.js';
import { createConversationAudio } from './conversation-audio.js';
import { child, editPages, lineText, patchFields, readPage, speakers, timingFor, transitionFor, transitions } from './conversation-fields.js';
import { portraitChoices, sourceValue } from './source-format.js';
import { shakePatterns } from './conversation-fields.js';
import { createPreview } from './conversation-preview.js';
import { literal } from './sprite-values.js';
import { SMOG_DEFAULTS, CONVERSATION_TRANSITIONS as defaults } from '/data/conversationTransitions';

const states=new Map();
const el=(tag,text,cls)=>{
    const node=document.createElement(tag);
    if (text!=null)node.textContent=text;
    if (cls)node.className=cls;
    return node;
};
function action(text,run,cls) {
    const b=el('button',text,cls); b.onclick=run;return b;
}
function check(text,value,change) {
    const input=el('input');input.type='checkbox';input.checked=value;
    const label=el('label');label.append(input,document.createTextNode(' '+text));
    input.onchange=()=>change(input.checked);return label;
}
function select(title,options,current,change) {
    const field=el('select');field.setAttribute('aria-label',title);
    if(!options.some(([v])=>v===current)) options.push([current,current]);
    for(const [key,name] of options) field.append(new Option(name,key));
    field.value=current;field.onchange=()=>change(field.value);return field;
}
function labeled(text,input) {
    const label=el('label',text,'cv-field');label.append(input);return label;
}
const fileChoices=(values,none)=>values.map(id=>[id,id||none]);

export function conversationPosition(id){return states.get(id)?.index??0;}
export function conversationEditor(host, {list,eventId,model,catalog,api,readModel,save,structural,failed,position,changed=()=>{}}) {
    const state=states.get(eventId) ?? {index:0,lang:'ja',loop:false,speed:'1',text:true,scroll:0};
    if(Number.isInteger(position))state.index=position;
    states.set(eventId,state);
    const items=list.items;
    const root=el('div',null,'cv-editor');
    host.append(root);
    const context={config:items.length?api('portrait-preview'):undefined,portraits:()=>readModel('characterPortraits')};
    let sounds,battle,flash;
    context.flash=()=>flash??=readModel('ui').then(m=>literal(m.declarations.find(d=>d.name==='PLAYER_PORTRAIT_FLASH').node));
    context.sounds=()=>sounds??=readModel('soundEffects');
    context.voices=createConversationAudio({api,readModel,state,sounds:context.sounds,pause:()=>preview?.pause()});
    context.battle=()=>battle??=Promise.all([readModel('eventBattles'),readModel('battlePresentation')]).then(([events,stages])=>{
        const value=(model,name)=>literal(model.declarations.find(d=>d.name===name)?.node);
        const found=Object.entries(value(events,'EVENT_BATTLES')??{}).find(([,v])=>
            v?.battleStartConversationId===eventId || v?.beforeDrawEvents?.some(e=>e?.conversationId===eventId));
        const backgrounds=value(stages,'BATTLE_BACKGROUNDS');
        if(found&&backgrounds)return {file:'background/'+(backgrounds.events[found[0]]??backgrounds.fallback),key:found[0]};
    });
    const style={...defaults};
    context.smoke=readModel('conversationTransitions').then(m=>{
        const value=name=>literal(m.declarations.find(d=>d.name===name)?.node);
        Object.assign(style,value('CONVERSATION_TRANSITIONS'));
        return {defaults:{...SMOG_DEFAULTS,...value('SMOG_DEFAULTS')},layers:value('SMOG_LAYERS')};
    }).catch(()=>({defaults:SMOG_DEFAULTS}));
    let preview, disposed=false;
    root.addEventListener('media-open',()=>{preview?.pause();context.voices.silence();});
    const dimMs=literal(model.declarations.find(d=>d.name==='CONVERSATION_WINDOW')?.node)?.backgroundDimDuration ?? 500;
    const pages=items.map(readPage);
    const line=el('div',null,'cv-line cv-head'), strip=el('div',null,'cv-strip');
    const work=el('div',null,'cv-work'), edit=el('div',null,'cv-edit'), view=el('div',null,'cv-view');
    root.append(line,strip,work);work.append(edit,view);
    let scrollable;
    function jump(index, autoplay=false) {
        if(scrollable)state.scroll=scrollable.scrollTop;
        context.voices.silence();preview?.dispose(autoplay);preview=undefined;edit.replaceChildren();line.replaceChildren();strip.replaceChildren();
        const last=state.index;
        state.index=Math.max(0,Math.min(items.length-1,index));
        if(last!==state.index)changed();
        const i=state.index, node=items[i], page=pages[i];
        const disabled=(caption,fn,off)=>{const b=action(caption,fn);b.disabled=off;return b;};
        function pagesChange(mode) {
            if(mode==='delete'&&!confirm('このページを下書きから削除しますか？'))return;
            structural(list,()=>{
                const result=editPages(list,i,mode,model.source);
                state.index=result.next;
                return result.source;
            });
        }
        line.append(disabled('‹ 前',()=>jump(i-1),!i),el('strong',items.length?(i+1)+' / '+items.length+' ページ':'ページなし'),
            disabled('次 ›',()=>jump(i+1,true),i>=items.length-1),action('＋ ページ',()=>pagesChange('new'),'primary'));
        if(!node) {view.replaceChildren();return;}
        line.append(action('複製',()=>pagesChange('copy')),disabled('← 前へ移動',()=>pagesChange('up'),!i),
            disabled('後ろへ移動 →',()=>pagesChange('down'),i===items.length-1),
            disabled('削除',()=>pagesChange('delete'),items.length===1));
        const smokeChange=(p,n)=>!!p.smog!==!!pages[n-1]?.smog;
        const effect=(p,n)=>p.backgroundTransition||p.heartbeat||p.pageFlash||p.pageMotion||p.baseVoice||p.voiceClips?.length||p.se?.length||smokeChange(p,n)||(p.backgroundDim??0)!==(pages[n-1]?.backgroundDim??0);
        const nextEffect=pages.findIndex((p,n)=>n>i && effect(p,n));
        const firstEffect=pages.findIndex(effect);
        if(firstEffect>=0)line.append(action('次の演出へ ↷',()=>jump(nextEffect<0?firstEffect:nextEffect)));
        const tiles=pages.map((p,n)=>{
            const b=action('',()=>jump(n,n===i+1),i===n?'current':'');
            const t=p.backgroundTransition;
            const tags=[t&&transitions[t.type],p.heartbeat&&'鼓動',p.pageMotion&&'動き',p.pageFlash&&'点滅',t?.shakeDurationMs>0&&'振動',smokeChange(p,n)&&(p.smog?'煙＋':'煙－'),(p.baseVoice||p.voiceClips?.length)&&'声',p.se?.length&&'SE',p.showWhen&&'条件'].filter(Boolean);
            b.append(el('small',String(n+1).padStart(2,'0')+'  '+(speakers[p.speaker]??'')+(tags.length?'  · '+tags.join(' / '):'')),
                el('span',p.text[state.lang]||'（未入力）'));
            b.title=p.text[state.lang];return draftBadge(b,items[n]);
        });
        strip.append(...tiles);
        requestAnimationFrame(()=>{if(root.isConnected)strip.scrollLeft=tiles[i].offsetLeft-(strip.clientWidth-tiles[i].offsetWidth)/2;});
        function change(target,values) {
            structural(target,()=>patchFields(target,values));
        }
        const set=(key,value)=>change(node,{[key]:value});
        function valueOf(n) {return failed(n)?.value??n.value;}
        function stored(n,v,wrap,key) {if(v!==n.value || failed(n))save(n,v,wrap,key);}
        function number(group,key,label,initial,max,step=1) {
            const field=el('input');field.type='number';field.min=['cycleMs','zoom','seDurationMs'].includes(key)||group==='pageFlash'&&key==='count'?1:key==='scale' ? .01 : key.startsWith('anchor')?-9999:0;field.step=step;
            field.setAttribute('aria-label',label);
            if(max!=null)field.max=max;
            const groupNode=group?child(node,group):node;
            const n=child(groupNode,key);
            const wrap=labeled(label,field);
            field.value=n?valueOf(n):initial;
            let range,seconds;
            if(group==='backgroundTransition' && ['duration','delayMs','textDelayMs','shakeStartMs','shakeDurationMs'].includes(key)){
                range=el('input');range.type='range';range.min=0;range.max=Math.max(2400,+field.value);range.step=1;range.value=field.value;
                range.setAttribute('aria-label',label+' スライダー');
                seconds=el('small',(+field.value/1000).toFixed(3)+' 秒');
                range.oninput=()=>{field.value=range.value;field.oninput();};
                range.onchange=()=>field.onchange();
                wrap.append(range,seconds);
            }
            const update=()=>{
                if(!field.value || !field.validity.valid)return;
                if(range){
                    range.max=Math.max(2400,+range.max,field.valueAsNumber);
                    range.value=field.value;seconds.textContent=(field.valueAsNumber/1000).toFixed(3)+' 秒';
                }
                (group?(page[group]??={}):page)[key]=field.valueAsNumber;
                preview?.update();
            };
            field.oninput=update;
            field.onchange=()=>{
                if(!field.value||!field.validity.valid){field.value=n?valueOf(n):initial;update();return;}
                if(n?.kind==='number'){
                    stored(n,field.valueAsNumber,wrap,key);
                    if(key==='shakeDurationMs' && !field.valueAsNumber)controls();
                }
                else if(!groupNode)set(group,{[key]:field.valueAsNumber});
                else change(groupNode,{[key]:field.valueAsNumber});
            };
            if(!range&&group!=='showWhen'&&key!=='seDurationMs'){
                const bounds=key==='anchorX'?{min:-1280,max:1280}:key==='anchorY'?{min:-720,max:720}:{};
                bindVisualRange(field,wrap,key,{title:label,group:'CONVERSATIONS',...bounds});
            }
            return wrap;
        }
        const section=name=>{const area=el('div',null,'cv-section');area.append(el('h3',name));edit.append(area);return area;};
        const body=section('本文');
        const lang=select('言語',[['ja','日本語'],['en','English']],state.lang,v=>{state.lang=v;jump(i);});
        const who=select('種別',Object.entries(speakers).map(([key,v])=>[key,v+' · '+key]),page.speaker,v=>set('speaker',v));
        const top=el('div',null,'cv-line');top.append(who,lang);
        body.append(top);
        const pair=lineText(child(node,'text'));
        function textInput(key) {
            const field=el('textarea'); const n=pair[key];
            field.rows=3;field.setAttribute('aria-label',key==='ja'?'日本語の本文':'英語の本文');
            field.value=page.text[key]=valueOf(n);
            field.oninput=()=>{
                page.text[key]=field.value;
                if(key===state.lang)tiles[i].lastChild.textContent=field.value||'（未入力）';
                preview?.redraw();
            };
            field.onchange=()=>stored(n,field.value,body,key);
            return field;
        }
        const other=el('details');other.append(el('summary',state.lang==='ja'?'英語の本文':'日本語の本文'),textInput(state.lang==='ja'?'en':'ja'));
        body.append(textInput(state.lang),other);
        const motion=section('背景の切り替え');
        function controls() {
            const t=page.backgroundTransition;
            const autoType=transitionFor(pages[i-1],{background:page.background}).type;
            const auto=transitions[autoType];
            motion.replaceChildren(el('h3','背景の切り替え'));
            const type=select('切り替え方法',[['','自動（'+auto+'）'],...Object.entries(transitions)],t?.type??'',v=>{
                if(!v)return set('backgroundTransition',undefined);
                set('backgroundTransition',{type:v,...(v==='rewind'?{}:{rewindSound:undefined}),duration:style.durations[v],...(v==='radial'?{}:{originX:undefined,originY:undefined,feather:undefined})});
            });
            const row=el('div',null,'cv-line');row.append(type);
            if(t && t.type!=='cut') row.append(number('backgroundTransition','duration','切り替え (ms)',style.durations[t.type]));
            if(t)row.append(number('backgroundTransition','delayMs','切り替え開始 (ms)',0));
            motion.append(row);
            const enabled=!!t?.shakeDurationMs;
            const checks=el('div',null,'cv-line');
            const shake=value=>{
                const kind=t?.type??autoType;
                set('backgroundTransition',{type:kind,...(value?timingFor(kind,style,t):{shakeStartMs:undefined,shakeDurationMs:undefined,shakePattern:undefined})});
            };
            if(t?.type==='rewind')checks.append(check('発動音と時計音を同期',t.rewindSound??true,
                v=>change(child(node,'backgroundTransition'),{rewindSound:v})));
            checks.append(check('背景を振動',enabled,shake));
            if(t){
                const timing=t.textDelayMs!=null?'delay':(t.showText??style.showText)?'during':'after';
                checks.append(select('本文の表示',[['during','演出中も本文を表示'],['after','演出後に本文を表示'],['delay','秒数を指定']],timing,
                    v=>change(child(node,'backgroundTransition'),{showText:v==='delay'?undefined:v==='during',textDelayMs:v==='delay'?500:undefined})));
                if(timing==='delay') checks.append(number('backgroundTransition','textDelayMs','ページ開始から (ms)',500));
            }
            motion.append(checks);
            if(enabled) {
                const timing=el('div',null,'cv-line');
                timing.append(select('振動の形',Object.entries(shakePatterns),t.shakePattern??'smooth',
                    v=>change(child(node,'backgroundTransition'),{shakePattern:v==='smooth'?undefined:v})));
                timing.append(number('backgroundTransition','shakeStartMs','振動開始 (ms)',0),number('backgroundTransition','shakeDurationMs','振動時間 (ms)',500));
                if(t.type==='flash')timing.append(action('最後の光に合わせる',()=>change(child(node,'backgroundTransition'),timingFor('flash',style,t))));
                motion.append(timing);
            }
            if(t?.type==='radial'){
                const pos=el('div',null,'cv-line');
                pos.append(number('backgroundTransition','originX','中心 X',style.originX,1,.01),number('backgroundTransition','originY','中心 Y',style.originY,1,.01),
                    number('backgroundTransition','feather','ぼかし',style.feather,.9,.01));
                motion.append(pos);
            }
            motion.append(el('small','1000 ms ＝ 1 秒。各開始時刻はページ表示からの時間です。'));
        }
        controls();
        const extras=section('ページに重ねる演出');
        extras.append(el('small','切り替えとは独立して合成。開始はページ表示からのms。ページ送りで停止します。'));
        const toggle=el('div',null,'cv-line');
        extras.append(toggle);
        for(const [group,title,initial] of [
            ['heartbeat','鼓動',{delayMs:0,cycleMs:880,count:1,zoom:1.06,blur:2.4,vignette:'dark'}],
            ['pageFlash','点滅',{type:'damage',delayMs:0}],
            ['pageMotion','呼吸・痙攣・突き上げ',{pattern:'breath',delayMs:0,strength:1}]
        ]){
            const cfg=page[group];
            toggle.append(check(title,!!cfg,v=>set(group,v?initial:undefined)));
            if(!cfg)continue;
            const line=el('div',null,'cv-line');
            const choose=(key,name,choices,fallback)=>labeled(name,select(name,Object.entries(choices),cfg[key]??fallback,
                v=>set(group,{[key]:v||undefined})));
            const num=(key,name,value,step=1)=>number(group,key,name,value,undefined,step);
            line.append(el('strong',title),num('delayMs','開始 (ms)',0));
            if(group!=='heartbeat')line.append(choose('target','対象',{'':'立ち絵優先',portrait:'立ち絵だけ',background:'背景だけ',both:'両方'},''));
            if(group==='heartbeat'){
                line.append(check('心音を同期',cfg.sound??true,v=>set(group,{sound:v})),
                    context.voices.heartbeat(cfg,v=>set(group,v)),
                    choose('vignette','周辺光',{dark:'暗転',red:'赤',pink:'ピンク',white:'白',none:'なし'},'dark'),
                    num('zoom','拡大倍率',1.06,.01),num('blur','ぼかし (px)',2.4,.1),
                    num('cycleMs','二拍の周期 (ms)',880),num('count','周期数（0で継続）',1));
            }else if(group==='pageMotion'){
                line.append(choose('pattern','動き',{breath:'呼吸',tremor:'上端で痙攣',thrust:'斜め突き上げ'},'breath'),
                    num('strength','振幅倍率',1,.1),num('durationMs','時間 (ms、0で継続)',cfg.pattern==='breath'?600:0));
            }else{
                line.append(choose('type','色',{damage:'ダメージ',pleasure:'快感'},'damage'),
                    num('cycleMs','周期 (ms)',160),num('count','点滅回数',cfg.type==='damage'?2:5));
            }
            extras.append(line);
        }
        const visuals=section('画面');
        const files=(catalog.imageFiles??[]).filter(f=>/^(event|background)\/[^/]+\.(png|webp|jpe?g)$/i.test(f));
        visuals.append(labeled('背景・スチル',select('背景・スチル',fileChoices(['',...files],'背景なし'),page.background??'',v=>set('background',v))),
            labeled('立ち絵',select('立ち絵',fileChoices(portraitChoices(catalog.refs.characterSprites??[],page.portrait),'指定なし'),(page.portrait??'').replace(/\.png$/i,''),v=>set('portrait',v))));
        const visualOptions=el('div',null,'cv-line');
        visualOptions.append(number(null,'backgroundDim','暗さ（0 〜 1）',0,1,.01),check('煙を表示',!!page.smog,v=>set('smog',v||undefined)));
        visuals.append(visualOptions);
        if(i>0)visualOptions.append(number(null,'backgroundDimDelayMs','暗さの変更開始 (ms)',0));
        if(smokeChange(page,i)) {
            const smoke=section(page.smog?'煙の出現':'煙の消去');
            const row=el('div',null,'cv-line');
            const fields=page.smog?
                {anchorX:'中心 X',anchorY:'中心 Y',scale:'大きさ',delayMs:'開始待ち',intervalMs:'各層の間隔',fadeMs:'フェード',shrinkMs:'収縮',expandMs:'拡大'}:
                {exitDelayMs:'開始待ち',exitIntervalMs:'各層の間隔',exitFadeMs:'フェード'};
            for(const [key,label] of Object.entries(fields))row.append(number('smogSettings',key,label,smokeDefaults[key],undefined,key==='scale' ? .01 : 1));
            if(page.smog)row.append(check('タイトルと左右反対の配置',page.smogSettings?.mirrorX??smokeDefaults.mirrorX,v=>set('smogSettings',{mirrorX:v})));
            smoke.append(el('small',page.smog?'1280 × 720 の基準位置。手前から奥へ表示します。時間はミリ秒。':'奥から手前へ消します。時間はミリ秒。'),row);
            if(page.smogSettings)smoke.append(action('標準に戻す',()=>set('smogSettings',undefined)));
        } else if(page.smog)visuals.append(el('small','前ページから煙を維持中。配置は出現ページで変更できます。'));
        const sound=section('音楽・効果音');
        sound.append(labeled('BGM',select('BGM',[['','前の曲を継続'],['-','停止'],...catalog.refs.bgm.map(x=>[x.key,x.key])],page.bgm===null?'-':page.bgm??'',v=>set('bgm',v==='-'?null:v||undefined))));
        const se=page.se??[];
        context.voices.render(section('ボイス'),sound,page,values=>change(node,values));
        if(se.length) {
            sound.append(check('再生時間を制限',!!page.seDurationMs,v=>set('seDurationMs',v?1000:undefined)));
            if(page.seDurationMs)sound.append(number(null,'seDurationMs','各音の再生上限 (ms)',1000));
        }
        const when=section('表示する戦闘ターン');
        const bounds=el('div',null,'cv-line');
        for (const [key,label] of [['minBattleTurn','開始'],['maxBattleTurn','終了']]) {
            const checked=page.showWhen?.[key]!=null;
            bounds.append(check(label+'を指定',checked,v=>{
                const values={...page.showWhen,[key]:v?1:undefined};
                set('showWhen',Object.values(values).some(x=>x!==undefined)?values:undefined);
            }));
            if(checked)bounds.append(number('showWhen',key,label+'ターン',1));
        }
        when.append(bounds,el('small','プレビューはイベント一覧と同じく全ページを表示します。'));
        context.moveTime=(key,ms)=>{
            if(disposed)return;
            state.timelineScroll={index:i,top:view.scrollTop};
            const patch=timePatch(page,key,ms,transitionFor(pages[i-1],page).type);
            const [group,index]=key.split('.');
            if(group==='se'||group==='voiceClips'){
                const cue=child(node,group)?.items?.[index];
                if(cue?.kind==='object'&&typeof patch[group][index]==='object'){
                    change(cue,{delayMs:ms});return;
                }
                if(cue){
                    structural(cue,()=>sourceValue(patch[group][index]));return;
                }
            }
            change(node,patch);
        };
        context.afterLoad=()=>{
            if(state.timelineScroll?.index===i)view.scrollTop=state.timelineScroll.top;
            delete state.timelineScroll;
        };
        function drawPreview() {
            preview?.dispose();
            let first=i-1;
            while(first>0 && pages[first-1].smog) first--;
            context.previousSmoke=pages[first]?.smogSettings;
            preview=createPreview(view,state,style,eventId,context,pages[i-1],page,dimMs,autoplay);
            autoplay=false;
        }
        drawPreview();
        scrollable=edit;
        edit.scrollTop=state.scroll;
    }
    let smokeDefaults=SMOG_DEFAULTS;
    context.smoke.then(config=>{
        if(disposed)return;
        smokeDefaults=config.defaults;
        jump(state.index);
    });
    return ()=>{disposed=true;state.scroll=scrollable?.scrollTop??0;preview?.dispose();context.voices.dispose();};
}
