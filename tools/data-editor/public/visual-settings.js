import {bindVisualRange} from './visual-range.js';
import {snappedStart,timePatch} from './timeline.js';
import { inspectionTitles } from './inspection-values.js';
import {textGroups,textStudio} from './text-studio.js';
import {resolvePortraitTouch} from '/shared/portraitTouch.js';
import {backgroundShakeY} from '/shared/conversationTransition.js';
import {child,readPage,timingFor,transitions,moveFrame,shakePatterns} from './conversation-fields.js';
import {createPreview} from './conversation-preview.js';
import {portraitAnchorPositions} from './portrait-anchors.js';
import {portraitGameRect,handSmokePreview} from './portrait-preview.js';
import {literal,portraitValues} from './sprite-values.js';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
const row=()=>el('div',null,'cv-line');
const btn=(name,fn)=>{const b=el('button',name);b.onclick=fn;return b;};
function field(title,input){
    const wrap=el('label',title,'cv-field');wrap.append(input);return wrap;
}
const touchState={id:'Succubus_normal_idle_1',pass:1,guides:true};
const example={speed:'1',text:false,loop:false,lang:'ja',type:'flash',shake:true};
export function visualEditor(host,o) {
    const {group,model,save}=o,root=model.declarations.find(d=>d.name===group).node;
    const config=literal(root);
    const panel=el('div',null,'rule-panel visual-settings'),edit=el('div',null,'rule-inputs'),view=el('div',null,'rule-output');
    panel.append(edit,view);host.append(panel);
    const handlers=[],cleanup=[];
    let dead=false;
    const update=()=>{if(!dead)handlers.forEach(fn=>fn());};
    function number(parent,obj,key,title,step=1,min=0,max,after){
        const input=el('input'),wrap=field(title,input),n=child(parent,key);
        input.type='number';input.step=step;input.min=min;if(max!=null)input.max=max;
        input.value=obj[key];input.oninput=()=>{
            if(!input.validity.valid||!Number.isFinite(input.valueAsNumber))return;
            obj[key]=input.valueAsNumber;after?.();update();
        };
        input.onchange=()=>{
            if(!input.validity.valid||!Number.isFinite(input.valueAsNumber)){input.value=n.value;obj[key]=n.value;update();return;}
            save(n,obj[key],wrap,key);
        };
        bindVisualRange(input,wrap,key,{title,group});
        return wrap;
    }
    const context={...o,root,config,edit,view,handlers,cleanup,update,number,alive:()=>!dead};
    const render={PORTRAIT_TOUCH:touchView,CONVERSATION_TRANSITIONS:transitionView,HAND_BACKGROUND:handBackgroundView};
    const start=Object.hasOwn(inspectionTitles,group)?async ctx=>{const {inspect}=await import('./inspection.js');if(!dead)await inspect(ctx);}: (Object.hasOwn(textGroups,group)||group==='CARD_TACTICS_UI'&&o.node?.callee==='l'?textStudio:render[group])??(async ctx=>{
        const {presentationStudio}=await import('./presentation-studio.js');
        if(!dead)await presentationStudio(ctx);
    });
    start(context).catch(e=>{if(!dead)view.append(el('p',e.message+'　詳細フォームでも編集できます。'));});
    return {update,position:()=>o.position?.flavorRow!=null?o.position:undefined,preview:(n,value)=>context.preview?.(n,value),dispose(){dead=true;cleanup.forEach(fn=>fn());}};
}

async function handBackgroundView({root,config,edit,view,api,number,save,cleanup,alive}){
    let enemy=false;
    for(const [side,caption] of [['back','奥（左右反転）'],['front','手前']]){
        const colors=row(),motion=row();
        for(const [turn,title] of [['Player','プレイヤー'],['Enemy','敵']]){
            const key=side+turn+'Color';
            const input=el('input'),wrap=field(title,input),code=el('output',config[key]);
            input.type='color';input.value=config[key];
            input.oninput=()=>{enemy=turn==='Enemy';code.textContent=config[key]=input.value;};
            input.onchange=()=>save(child(root,key),input.value,wrap,key);
            wrap.append(code);colors.append(wrap);
        }
        colors.append(number(root,config,side+'Alpha','不透明度（0〜1）',0.01,0,1));
        motion.append(number(root,config,side+'Speed','速度（px/秒）',0.5,''),
            number(root,config,side+'Height','高さ（px）',1,1,720));
        edit.append(el('strong',caption),colors,motion);
    }
    edit.append(el('small','速度は正で右へ、負で左へ流れます。0で停止します。不透明度は0で非表示、1で素材の濃さです。'),
        el('strong','両層の共通設定'),
        number(root,config,'turnFadeMs','左から右への色変更（ms・0で即時）',1,0),
        number(root,config,'solidHeight','下端からの不透明補正（px）',1,0,720));
    edit.append(el('small','高さを0にして保存すると、ゲームでも下端を不透明にする補正を外せます。'));
    const canvas=el('canvas'),ctx=canvas.getContext('2d'),controls=row(),status=el('output');
    const compare=el('input'),toggle=el('label','補正なしで比較（プレビューのみ）');
    compare.type='checkbox';toggle.prepend(compare);
    controls.append(btn('プレイヤーターン',()=>enemy=false),btn('敵ターン',()=>enemy=true),status);
    canvas.style.width='100%';
    view.append(controls,toggle,canvas,el('small','戦闘画面の下部を表示。ターンを切り替えても煙の位置は維持します。'));
    const {width,height,backgrounds}=await api('portrait-preview');
    if(!alive())return;
    canvas.width=width;canvas.height=Math.min(320,height);
    const bg=new Image(),smoke=handSmokePreview();
    bg.src='/asset?name='+encodeURIComponent('background/'+backgrounds.fallback);
    let last=performance.now(),frame;
    function draw(now){
        const visibleHeight=Math.min(height,Math.max(320,config.backHeight,config.frontHeight,compare.checked?0:config.solidHeight));
        if(canvas.height!==visibleHeight)canvas.height=visibleHeight;
        ctx.fillStyle='#394149';ctx.fillRect(0,0,width,canvas.height);
        if(bg.naturalWidth)ctx.drawImage(bg,0,canvas.height-height,width,height);
        smoke(ctx,width,canvas.height,config,enemy,now-last,compare.checked ? 0 : config.solidHeight);
        last=now;
        const label=enemy?'敵ターン':'プレイヤーターン';
        if(status.textContent!==label)status.textContent=label;
        frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    cleanup.push(()=>cancelAnimationFrame(frame));
}

async function touchView({root,config,edit,view,readModel,catalog,api,number,handlers,alive,cleanup}){
    const state=touchState,controls=row(),select=el('select'),canvas=el('canvas'),label=el('output','準備中…');
    canvas.width=820;canvas.height=720;canvas.className='touch-canvas';
    const ctx=canvas.getContext('2d'),tog=el('input'),toggle=el('label','判定範囲 ');
    tog.type='checkbox';tog.checked=state.guides;toggle.append(tog);
    const main=el('div',null,'cv-line');main.append(select,toggle);
    view.append(main,canvas,label,controls);
    const choices=row();controls.append(el('span','反応の段階'),choices);
    const scenario=pass=>{state.pass=pass;for(const [i,b] of [...choices.children].entries())b.classList.toggle('primary',pass===i+1);};
    const phases=()=>{
        choices.replaceChildren();
        for(let i=1;i<=Math.max(2,Math.min(12,config.sigilIntensity.maximum));i++)choices.append(btn(i+'回目',()=>scenario(i)));
        scenario(Math.min(state.pass,choices.childElementCount));
    };
    phases();
    const radii=row();
    edit.append(el('strong','クリックできる半径（px）'),el('small','重なる範囲は中心に近い部位を優先。口より上にある立ち絵の不透明な部分は頭の判定です。'),radii);
    for(const key of Object.keys(config.radii))radii.append(number(child(root,'radii'),config.radii,key,key==='sigil'?'淫紋':key));
    function motion(node,obj,keys,title,id,pass){
        const box=el('section'),head=row(),fields=row();
        head.append(el('strong',title),btn('▶ 試す',()=>run(id,pass??state.pass)));box.append(head,fields);
        for(const [key,t] of Object.entries(keys))fields.append(number(node,obj,key,t,key.endsWith('Step') ? .01 : 1,0,undefined,key==='maximum'?phases:null));
        edit.append(box);
    }
    for(const [i,k] of ['first','second'].entries())motion(child(child(root,'bodyShake'),k),config.bodyShake[k],
        {distance:'横幅（px）',duration:'片道（ms）',repeat:'追加往復数'},'部位の揺れ · '+(i+1)+'回目','B',i+1);
    motion(child(root,'headSink'),config.headSink,{distance:'沈み幅（px）',duration:'片道（ms）'},'頭を押した時','head');
    motion(child(root,'sigilIntensity'),config.sigilIntensity,{scaleStep:'幅の増分（倍率）',alphaStep:'濃さの増分（倍率）',maximum:'最大段階'},'淫紋の広がり','sigil');
    edit.append(el('small','試す回数は右側で指定。通常部位は3回目から快感値の処理に移るため、この窓では揺らしません。'));
    let img,rect,marks=[],ticket=0,hover,mask,fx,sigil,version=0;
    function draw(dx=0,dy=0,progress){
        ctx.clearRect(0,0,canvas.width,canvas.height);
        if(!img)return;
        ctx.drawImage(img,rect.x+dx,rect.y+dy,rect.width,rect.height);
        const center=marks.find(m=>m.target==='sigil');
        if(progress!=null&&center&&sigil){
            const opt=config.sigilIntensity,extra=Math.max(0,Math.min(state.pass,opt.maximum)-1);
            const w=rect.width*fx.widthRatio*(1+extra*opt.scaleStep)*(1+(fx.expansion-1)*progress),h=w*sigil.naturalHeight/sigil.naturalWidth;
            ctx.globalAlpha=Math.min(1,fx.alpha*(1+extra*opt.alphaStep))*Math.min(1,progress/.15)*(1-progress);
            ctx.drawImage(sigil,center.x-w/2,center.y-h/2,w,h);ctx.globalAlpha=1;
        }
        if(state.guides)for(const m of marks){
            ctx.strokeStyle=m.target===hover?'#fff':'#72f2dd';ctx.lineWidth=2;
            ctx.fillStyle=m.target===hover?'#fb7cb966':'#67f3cf22';
            ctx.beginPath();ctx.arc(m.x+dx,m.y+dy,Math.max(0,config.radii[m.target]),0,Math.PI*2);ctx.fill();ctx.stroke();
            ctx.font='bold 16px sans-serif';ctx.fillStyle='#132438';ctx.fillText(m.name,m.x+dx+5,m.y+dy-5);
        }
    }
    function run(id,pass){
        if(!img)return;
        cancelAnimationFrame(ticket);ticket=0;scenario(pass);
        label.textContent=({head:'頭',sigil:'淫紋'})[id]??id+' · '+pass+'回目';
        if(id==='sigil'&&!marks.some(m=>m.target==='sigil')){label.textContent='この立ち絵に淫紋位置がありません';draw();return;}
        const head=id==='head',seal=id==='sigil',start=performance.now();
        if(!seal&&!head&&pass>2){label.textContent+='　快感値の処理';draw();return;}
        const m=head?config.headSink:config.bodyShake[pass===1?'first':'second'];
        const total=seal?fx.duration:m.duration*2*(1+(m.repeat??0));
        function tick(now){
            if(!alive()||now-start>=total){ticket=0;draw();return;}
            if(seal)draw(0,0,(now-start)/total);
            else{
                const p=1-Math.abs((now-start)/m.duration%2-1);
                if(head)draw(0,m.distance*Math.sin(p*Math.PI/2));else draw(-m.distance*p);
            }
            ticket=requestAnimationFrame(tick);
        }
        ticket=requestAnimationFrame(tick);
    }
    cleanup.push(()=>cancelAnimationFrame(ticket));handlers.push(()=>draw());
    tog.onchange=()=>{state.guides=tog.checked;draw();};
    const [portraits,layout,effects]=await Promise.all([readModel('characterPortraits'),api('portrait-preview'),readModel('epPresentation')]);
    if(!alive())return;
    fx=literal(effects.declarations.find(d=>d.name==='PORTRAIT_SIGIL_EFFECT').node);
    sigil=new Image();sigil.src='/asset?name=ui/Sigil.png';
    try{await sigil.decode();}catch{sigil=null;edit.append(el('small','淫紋の画像を読み込めません。'));}
    if(!alive())return;
    const ids=new Set(catalog.assets.filter(f=>f.startsWith('character/')).map(f=>f.slice(10,-4)));
    for(const {key} of catalog.refs.characterSprites)if(ids.has(key))select.append(new Option(key,key));
    if(!select.options.length)throw Error('立ち絵素材がありません。');
    select.value=ids.has(state.id)?state.id:select.options[0].value;
    async function load(){
        cancelAnimationFrame(ticket);ticket=0;hover=undefined;
        const id=state.id=select.value,seq=++version,p=portraitValues(id,portraits);
        img=null;draw();const image=new Image();image.src='/asset?name='+encodeURIComponent(p.source);
        await image.decode();if(!alive()||seq!==version)return;
        img=image;rect=portraitGameRect(img,p,{...layout,player:{...layout.player,x:canvas.width/2}});
        const points=p.epPoints?portraitAnchorPositions(p,{},rect):{};
        if(p.epPoints?.B1||p.epPoints?.B2)for(const k of ['B1','B2'])if(!p.epPoints[k])delete points[k];
        if(p.epPoints?.B&&!p.epPoints.B1&&!p.epPoints.B2){points.B=points.B1;delete points.B1;delete points.B2;}
        marks=Object.entries(points).map(([key,v])=>({...v,name:key==='sigil'?'淫紋':key,target:key.startsWith('B')?'B':key,bOrigin:key==='B1'||key==='B2'?key:undefined}));
        ctx.drawImage(img,rect.x,rect.y,rect.width,rect.height);mask=ctx.getImageData(0,0,canvas.width,canvas.height).data;draw();
        label.textContent=marks.length?'立ち絵をクリックして反応を確認':'この立ち絵にはタッチ位置がありません。';
    }
    function hit(e){
        if(!img)return;
        const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
        const mouth=marks.find(m=>m.target==='M');
        return resolvePortraitTouch({x,y},marks,config.radii,!!mouth&&y<mouth.y&&mask[(Math.floor(y)*canvas.width+Math.floor(x))*4+3]>0)?.target;
    }
    canvas.onpointermove=e=>{const id=hit(e);if(id!==hover){hover=id;canvas.style.cursor=id?'pointer':'';if(!ticket)draw();}};
    canvas.onclick=e=>{const id=hit(e);if(id)run(id,state.pass);};
    select.onchange=()=>load().catch(e=>label.textContent=e.message);
    await load();
}

async function transitionView({root,config,edit,view,readModel,api,handlers,number,alive,cleanup,save,catalog,entry}){
    const choices=row(),stage=el('div',null,'cv-view'),mode=el('select'),shake=el('input');
    const old=el('select'),next=el('select'),caption=el('small');
    shake.type='checkbox';shake.checked=example.shake;
    const check=el('label','振動を試す ');check.append(shake);
    for(const [key,title] of Object.entries(transitions))mode.append(new Option(title,key));
    const patterns={shakeFrames:'smooth',trembleFrames:'tremble',bounceFrames:'bounce'};
    const shape=el('select');
    for(const [id,label] of Object.entries(shakePatterns))shape.append(new Option(label,id));
    if(Object.hasOwn(patterns,entry)){
        example.shake=shake.checked=true;
        example.shape=patterns[entry];
    }
    shape.value=example.shape??'smooth';
    if(entry?.startsWith('jagged'))example.type='jaggedPan';
    if(entry?.startsWith('wake'))example.type='wake';
    if(entry==='flashFrames'||entry==='flashSwitchAt')example.type='flash';
    if(['originX','originY','feather'].includes(entry))example.type='radial';
    if(['pageFoldWidth','pageFoldAlpha'].includes(entry))example.type='pageTurn';
    mode.value=example.type;
    choices.append(mode,check,shape);view.append(choices,stage,caption,field('前の画像',old),field('次の画像',next));
    const pane=el('section'),times=row();
    pane.append(el('strong','切り替え時間（ms）'),times);
    const d=child(root,'durations');
    for(const key of Object.keys(config.durations))times.append(number(d,config.durations,key,transitions[key],1,0,undefined,()=>{mode.value=example.type=key;}));
    const graphPanels={};
    let preview,page;
    for(const [key,axis,title] of [['flashFrames','alpha','白フラッシュ · 明るさ'],...Object.entries(patterns).map(([key,pattern])=>[key,'y',shakePatterns[pattern]+' · 下が正（px）'])]){
        const frames=config[key],source=child(root,key),section=el('section'),header=row();
        const graph=el('canvas',null,'time-graph'),output=el('output');
        graph.width=900;graph.height=210;
        header.append(el('strong',title),output);section.append(header,graph,el('small','点を左右に動かしてタイミング、上下で強さを変更。両端の時刻は固定です。'));
        graphPanels[key]=section;edit.append(section);
        const ctx=graph.getContext('2d');
        let extent,drag;
        const x=t=>20+t*860,y=v=>axis==='alpha'?182-162*v:101+81*v/extent;
        function draw(){
            if(!drag)extent=Math.max(12,...frames.map(p=>Math.abs(p[axis])))*1.25;
            ctx.clearRect(0,0,900,210);ctx.font='17px sans-serif';ctx.fillStyle='#aac0d3';
            for(let i=0;i<=4;i++){
                ctx.fillRect(x(i/4),20,1,163);ctx.fillText(i*25+'%',x(i/4)-15,204);
            }
            ctx.fillRect(20,y(0),860,1);ctx.strokeStyle=axis==='alpha'?'#ffe495':'#79dfcc';ctx.lineWidth=3;ctx.beginPath();
            if(axis==='y')for(let i=0;i<=430;i++)ctx.lineTo(x(i/430),y(backgroundShakeY(i/430,config,patterns[key])));
            else for(const f of frames)ctx.lineTo(x(f.at),y(f[axis]));
            ctx.stroke();
            for(const f of frames){
                ctx.fillStyle=f===drag?.point?'white':ctx.strokeStyle;
                ctx.beginPath();ctx.arc(x(f.at),y(f[axis]),8,0,Math.PI*2);ctx.fill();
            }
            if(axis==='alpha'){ctx.fillStyle='#f482ac';ctx.fillRect(x(config.flashSwitchAt),12,3,175);}
        }
        handlers.push(draw);draw();
        function coords(e){
            const r=graph.getBoundingClientRect();
            return [(e.clientX-r.left)*graph.width/r.width,(e.clientY-r.top)*graph.height/r.height];
        }
        graph.onpointerdown=e=>{
            if(e.button!==0)return;
            const [px,py]=coords(e);
            const distance=f=>Math.hypot(x(f.at)-px,y(f[axis])-py);
            const point=[...frames].sort((a,b)=>distance(a)-distance(b))[0];
            if(drag||!point||distance(point)>24)return;
            if(axis==='alpha')mode.value=example.type='flash';
            else {shake.checked=example.shake=true;shape.value=example.shape=patterns[key];}
            graph.setPointerCapture(e.pointerId);
            drag={point,index:frames.indexOf(point),start:{...point}};
            redraw();draw();
        };
        graph.onpointermove=e=>{
            if(!drag)return;
            const [px,py]=coords(e),{index,point}=drag;
            const targets=[0,.25,.5,.75,1,...(axis==='alpha'?[config.flashSwitchAt]:[])].map(at=>({at}));
            const snap=snappedStart((px-20)/860,[0],targets,e.altKey?-1:7/graph.getBoundingClientRect().width);
            moveFrame(frames,index,axis,snap.start,axis==='alpha'?(182-py)/162:Math.max(-1,Math.min(1,(py-101)/81))*extent);
            output.textContent=Number((point.at*100).toFixed(2))+'%  ·  '+(axis==='alpha'?Math.round(point.alpha*100)+'%':point.y+' px');
            draw();
            const t=page?.backgroundTransition;
            if(t)preview?.seek(axis==='alpha'?(t.delayMs??0)+point.at*t.duration:t.shakeStartMs+point.at*t.shakeDurationMs);
        };
        graph.onpointerup=()=>{
            if(!drag)return;
            const {point,index,start}=drag;drag=null;
            for(const prop of ['at',axis])if(start[prop]!==point[prop])save(child(source.items[index],prop),point[prop],section,prop);
            draw();redraw();preview?.replay();
        };
        graph.onpointercancel=()=>{if(drag){Object.assign(drag.point,drag.start);drag=null;draw();redraw();}};
        if(axis==='alpha')section.append(number(root,config,'flashSwitchAt','ピンクの線 · 画像を交換する時点（0〜1）',.01,0,1,()=>{mode.value=example.type='flash';}));
    }
    edit.append(pane);
    const radial=row();
    for(const [key,title] of [['originX','中心 X'],['originY','中心 Y'],['feather','ぼかし幅']])radial.append(number(root,config,key,title,.01,0,key==='feather' ? .9 : 1,()=>{mode.value=example.type='radial';}));
    pane.append(el('strong','中心から広がる演出'),radial);
    const fold=row();
    for(const [k,title,step,max] of [['pageFoldWidth','影の幅（px）',1],['pageFoldAlpha','影の濃さ',.01,1]])fold.append(number(root,config,k,title,step,0,max,()=>{mode.value=example.type='pageTurn';}));
    pane.append(el('strong','ページめくり'),fold);
    for(const [type,fields] of [
        ['jaggedPan',[['jaggedHeight','高低差（px）',1,0],['jaggedTeeth','山の数',1,1,100]]],
        ['wake',[['wakeDarkAt','暗転位置（0〜1）',.01,.01,.99],['wakeFeather','境界の幅（px）',1,0]]]
    ]){
        const section=row();
        for(const [key,label,step,min,max] of fields)section.append(number(root,config,key,label,step,min,max,()=>mode.value=example.type=type));
        pane.append(el('strong',transitions[type]),section);
    }
    if(graphPanels[entry])edit.prepend(graphPanels[entry]);
    if(entry==='durations')edit.prepend(pane);
    let sounds;
    const context={config:await api('portrait-preview'),sounds:()=>sounds??=readModel('soundEffects')};
    const events=await readModel('conversations');
    if(!alive())return;
    const all=events.declarations.find(d=>d.name==='CONVERSATIONS').node.entries;
    const examplePages=all.map(e=>e.node.items?.map(readPage)??[]).find(pages=>pages.some((p,i)=>p.backgroundTransition?.shakeDurationMs&&p.background&&pages[i-1]?.background))??[];
    const index=examplePages.findIndex((p,i)=>p.backgroundTransition?.shakeDurationMs&&p.background&&examplePages[i-1]?.background);
    const files=(catalog.imageFiles??[]).filter(f=>/^(event|background)\//i.test(f));
    for(const f of files)for(const s of [old,next])s.append(new Option(f,f));
    old.value=example.from??examplePages[index-1]?.background??files[0];
    next.value=example.to??examplePages[index]?.background??files[1];
    let offsets={};
    context.moveTime=(key,ms)=>{
        Object.assign(offsets,timePatch(page,key,ms).backgroundTransition);
        redraw();
    };
    function redraw(){
        if(!page)return;
        const type=mode.value,duration=config.durations[type]??0;
        if(preview && (type==='rewind')!==(page.backgroundTransition?.type==='rewind'))return load();
        const timing=timingFor(type,config,{duration});
        page.backgroundTransition={type,duration,delayMs:offsets.delayMs??0,...(shake.checked?{...timing,shakeStartMs:offsets.shakeStartMs??timing.shakeStartMs,shakePattern:shape.value}:{})};
        caption.textContent='開始位置のドラッグは試写のみ。会話ページの個別指定は変更しません。';
        preview?.update();
    }
    function load(autoplay=false){
        preview?.dispose();preview=null;
        const before={background:old.value};
        page={background:next.value,text:examplePages[index]?.text??{ja:'背景切り替えの確認',en:'Transition preview'}};redraw();
        const event=all.find(e=>e.node.items?.some(n=>child(n,'background')?.value===next.value))?.key??'';
        preview=createPreview(stage,example,config,event,context,before,page,0,autoplay);
        stage.querySelector('[data-se]').closest('label').hidden=mode.value!=='rewind';
    }
    old.onchange=next.onchange=()=>{example.from=old.value;example.to=next.value;load();};
    shape.onchange=()=>{example.shape=shape.value;shake.checked=example.shake=true;redraw();preview?.replay();};
    mode.onchange=()=>{offsets={};example.type=mode.value;load(true);};
    shake.onchange=()=>{example.shake=shake.checked;redraw();preview.replay();};
    handlers.push(redraw);cleanup.push(()=>preview?.dispose());load();
}
