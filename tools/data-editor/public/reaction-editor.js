import { draftBadge } from './draft-badge.js';
import { shapeEditor, sharedControl, followMode, lengthKeys, lengthHint, transparencyKeys, transparencyHint } from './reaction-shape-editor.js';
import { reactionList } from './reaction-list.js';
import { simulation } from './reaction-simulation.js';
import { literal,portraitValues,spriteValues } from './sprite-values.js';
import { child, lineText, patchFields } from './conversation-fields.js';
import { reactionGroups, reactionStyles, reactionTables, reactionSettings, reactionWhen, idleHelp, cryNames, touchEvents } from './reaction-labels.js';

import { arraySource, sourceValue } from './source-format.js';

// Keep overrides attached to the localized quote, including identical strings in different pools.
export function reactionFormatSource(row, fields, overrides) {
    const changes = new Map();
    for(const key of ['quotes','gagged']){
        const list=child(row,key);
        if(!list?.items.some(n=>overrides.has(n)))continue;
        const items=list.items.map(n=>{
            if(!overrides.has(n))return n;
            const cry=overrides.get(n)||undefined;
            const source=n.kind==='object'?patchFields(n,{cry}):
                sourceValue({en:lineText(n).en.value,ja:lineText(n).ja.value,cry});
            return {...n,source};
        });
        changes.set(list,arraySource(items,list));
    }
    return patchFields(row,fields,changes);
}

function el(tag,text='',cls=''){
    const node=document.createElement(tag);
    node.className=cls;node.textContent=text;
    return node;
}
function button(label,fn,active=false){
    const b=el('button',label,active?'primary':'');
    b.type='button';b.onclick=fn;
    return b;
}
const unwrap=n=>n?.kind==='wrap'?unwrap(n.inner):n;
const items=(n,key)=>child(n,key)?.items??[];
const tableGroup='REACTION_TABLES',routeGroup='REACTION_ROUTES',settings='REACTION_UI';
let assets;
async function loadArt(){
    const [art,layout,images,geometry]=await Promise.all([
        import('/shared/reactionArt.js'),import('/models/reactionLayout'),
        loadPaper(),
        import('/models/reactionShape'),
        new FontFace('KeiJi','url("/reaction-font.ttf")').load().then(face=>document.fonts.add(face)),
    ]);
    return {...art,...layout,...geometry,images};
}
async function loadPaper(){
    const image=new Image();
    image.src='/asset?name=menu-paper.webp';
    await image.decode();
    return [image];
}


// Capture a still of the placement preview; no portrait scaling or decoding per frame.
async function placementPreview(o,host,selected,ready,alive){
    const [actors,config,ui,{drawPortraitGame},{frameSetting},{cardHoverPose},{bindPresentation},touch,{touchCircles,touchRight},sprites,formation]=await Promise.all([
        o.readModel('characterPortraits'),o.api('portrait-preview'),o.readModel('ui'),
        import('./portrait-preview.js'),import('../../../src/models/backgroundFrame.mjs'),
        import('/shared/cardHover.js'),import('/data/ui'),o.readModel('portraitTouch'),import('/shared/portraitTouch.js'),o.readModel('enemySprites'),import('/models/enemyLayout'),
    ]);
    if(!alive())return;
    const available=new Set(o.catalog.assets.filter(f=>/^character\/.*\.png$/i.test(f)).map(f=>f.slice(10,-4)));
    const ids=o.catalog.refs.characterSprites.map(item=>item.key).filter(id=>available.has(id)).sort();
    if(!ids.length)throw Error('立ち絵がありません。');
    const select=el('select'),search=el('input'),status=el('small'),faint=el('input'),label=el('label');
    search.type='search';search.placeholder='立ち絵を絞り込み';select.setAttribute('aria-label','確認する立ち絵');
    faint.type='checkbox';faint.checked=!!o.position?.fainted;label.append(faint,' 失神位置');
    const enemy=el('select'),count=el('select');
    enemy.setAttribute('aria-label','右端の見本に使う敵');count.setAttribute('aria-label','見本の敵数');
    const sheet=sprites.declarations.find(d=>d.name==='ENEMY_SPRITES')?.node;
    const names={grunt:'下級兵',gruntCharm:'下級兵（誘惑）',slime:'スライム',aphrodisiacSlime:'媚毒スライム',slimeColony:'スライム群生体',ForcedOrgasmMachine:'鬼イカせマシン'};
    for(const {key} of sheet?.entries??[])enemy.append(new Option(names[key]??key,key));
    enemy.value=o.position?.enemySample??'grunt';
    for(const n of [1,2,3])count.append(new Option(n+'体',String(n)));
    let groupCount=String(o.position?.enemyCount??3);
    count.value=groupCount;
    host.append(search,select,label,el('small','右端の見本'),enemy,count,status);
    let portrait=[selected,'Succubus_normal_idle_1'].find(id=>ids.includes(id))??ids[0],revision=0;
    function filter(){
        const q=search.value.trim().toLowerCase();
        select.replaceChildren(...ids.filter(id=>id===portrait||id.toLowerCase().includes(q)).map(id=>new Option(id,id)));
        select.value=portrait;
    }
    async function image(path){
        const img=new Image();img.src='/asset?name='+encodeURIComponent(path);await img.decode();return img;
    }
    const name='background/'+config.backgrounds.fallback;
    const background=image(name).catch(()=>null);
    let cachedFile,cachedActor,enemyFile,enemySheet;
    function enemySample(){
        const data=spriteValues(child(sheet,enemy.value),sprites);
        if(!data.source||!data.opaqueBounds)return;
        if(enemyFile!==data.source){
            enemyFile=data.source;
            enemySheet=image(data.source).catch(()=>null);
        }
        return {data,bitmap:enemySheet};
    }
    const frame=frameSetting(config.framing,name,'');
    const hover=literal(ui.declarations.find(d=>d.name==='CARD_HOVER').node);
    bindPresentation('CARD_HOVER',hover);
    const pose=cardHoverPose(config.width/2,1,2,config.hand.height);
    const top=pose.y-config.hand.height*pose.scale/2;
    async function refresh(){
        const ticket=++revision;
        const giant=enemy.value==='slimeColony';
        count.disabled=giant;
        count.value=giant?'1':groupCount;
        const n=Number(count.value);
        status.textContent='読み込み中…';
        try{
            const placement=portraitValues(portrait,actors);
            if(cachedFile!==placement.source){cachedFile=placement.source;cachedActor=image(cachedFile);}
            const sample=enemySample();
            const [actor,bg,bitmap]=await Promise.all([cachedActor,background,sample?.bitmap]);
            if(ticket!==revision||!alive())return;
            const screen=el('canvas');screen.width=config.width;screen.height=config.height;
            const ctx=screen.getContext('2d');
            const rect=drawPortraitGame(ctx,actor,placement,config,{background:bg,framing:frame,fainted:faint.checked,anchor:false});
            let enemyLeft;
            if(sample){
                const v=sample.data,b=v.opaqueBounds;
                const lift=formation.enemyBottomLift(n),scale=formation.enemyDisplayScale(v.displayHeight,lift);
                const width=v.displayWidth*scale,height=v.displayHeight*scale;
                const hit={x:((b.left+b.right+1)/(2*v.frameWidth)-.5)*width,width:Math.max(40,(b.right+1-b.left)*width/v.frameWidth)};
                for(let i=0;i<n;i++){
                    const {x,y}=formation.enemySlot(n,i,giant);
                    if(i===0)enemyLeft=formation.enemyRestLeft(x,hit);
                    if(bitmap)ctx.drawImage(bitmap,0,0,v.frameWidth,v.frameHeight,x-width/2,y-lift-(b.bottom+1)*height/v.frameHeight,width,height);
                }
            }
            const w=config.hand.width*pose.scale;
            ctx.fillStyle='#273548';ctx.fillRect(pose.x-w/2,top,w,config.hand.height*pose.scale);
            ctx.strokeStyle='#bc995a';ctx.strokeRect(pose.x-w/2,top,w,config.hand.height*pose.scale);
            ctx.fillStyle='#eee';ctx.font='18px sans-serif';ctx.textAlign='center';
            ctx.fillText('手札（最大拡大）',pose.x,top+30);
            status.textContent=[!bg&&'背景の読み込みに失敗しました',!bitmap&&'敵の見本を表示できません'].filter(Boolean).join(' ／ ');
            const world=p=>({x:rect.x+p.x*rect.width,y:rect.y+p.y*rect.height});
            const radii=literal(touch.declarations.find(d=>d.name==='PORTRAIT_TOUCH').node).radii;
            const circles=touchCircles(placement,world);
            const boundary=touchRight(circles,radii);
            ready({screen,top,portrait,enemyLeft,enemySample:enemy.value,enemyCount:Number(groupCount),fainted:faint.checked,mouth:circles.find(p=>p.target==='M'),right:config.log.x+config.log.width,boundary,circles,radii});
        }catch(error){if(ticket===revision)status.textContent='立ち絵を表示できません。'+error.message;}
    }
    search.oninput=filter;select.onchange=()=>{portrait=select.value;refresh();};faint.onchange=refresh;
    enemy.onchange=refresh;
    count.onchange=()=>{groupCount=count.value;refresh();};
    filter();await refresh();
}
// One screen transform for placement, candidate previews and shape editing.
function drawPlacement(ctx,placement,painter,showGuides){
    const {screen,boundary,circles,radii,mouth}=placement;
    const {edge,x,y,scale,root}=painter.placement;
    ctx.drawImage(screen,0,0,screen.width,screen.height);
    if(showGuides){
        ctx.save();
        ctx.strokeStyle='#5bf1da';ctx.lineWidth=1.6;
        for(const p of circles){ctx.beginPath();ctx.arc(p.x,p.y,radii[p.target],0,Math.PI*2);ctx.stroke();}
        ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(boundary,0);ctx.lineTo(boundary,screen.height);ctx.stroke();
        if(mouth){
            ctx.strokeStyle='#ff96c8';ctx.beginPath();ctx.moveTo(mouth.x,mouth.y);ctx.lineTo(root.x,root.y);ctx.stroke();
        }
        ctx.strokeStyle='#ffc66f';
        const limit=painter.placement.limit;
        ctx.beginPath();ctx.moveTo(limit,0);ctx.lineTo(limit,screen.height);ctx.stroke();
        ctx.strokeRect(edge,y,limit-edge,painter.geometry.stageHeight*scale);
        ctx.restore();
    }
    ctx.translate(x,y);ctx.scale(scale,scale);
}
function metrics(placement,painter){
    const p=painter.placement;
    if(!p.scale)return '表示スペースがありません。間隔を小さくしてください。';
    const g=painter.geometry;
    const lengths=g.tail?'しっぽ '+g.length.toFixed(1)+' px'+(g.input.length!=null?'（個別）':''):
        !g.speech&&g.dots.length===2?'本体→中丸 '+(90-g.dots[1].x).toFixed(1)+' px　中丸→小丸 '+(g.dots[1].x-g.dots[0].x).toFixed(1)+' px'+(g.input.dots?'（個別）':''):'';
    return (lengths?'調整後の横幅（縮小前） '+lengths+'　／　':'')+'右端上限 '+p.limit.toFixed(1)+' px　間隔 '+(p.edge-placement.boundary).toFixed(1)+' px　表示倍率 '+Math.round(p.scale*100)+'%　文字 '+p.font.toFixed(1)+' px　'+
        (placement.mouth?'自動追尾 '+Math.round(p.follow)+'%':'M未設定');
}
export function previewTiming(painter,touchMs){
    const end=Math.max(0,touchMs??(painter.duration+500));
    const total=end+painter.exitMs;
    return {end,total,at:t=>({elapsed:Math.min(t,painter.duration,end),exit:Math.max(0,t-end)})};
}

export function reactionCards(data){
    const definitions=unwrap(data.declarations.find(d=>d.name==='CARD_DEFINITIONS')?.node);
    const cards=[];
    for(const {key:id,node} of (definitions?.args?.[0]??definitions)?.entries??[]){
        const def=unwrap(node.args?.[0]??node);
        const pool=items(child(def,'flavors'),'card.hover').flatMap(row=>child(row,'lines')?.items??[row])
            .filter(line=>child(line,'kind')?.value==='quote');
        if(pool.length)cards.push({id,name:lineText(child(def,'name')).ja?.value??id,pool});
    }
    return cards;
}

export function reactionEditor(form,o){
    const {model,group,entry,goGroup}=o;
    const root=name=>unwrap(model.declarations.find(d=>d.name===name)?.node);
    const tables=root(tableGroup), routes=root(routeGroup).items, ui=root(settings);
    const panel=el('div','','rule-panel rx'),edit=el('div','','rule-inputs'),view=el('div','','rule-output');
    panel.append(edit,view);form.append(panel);
    const sections=el('div','','cv-strip');
    const all=!!o.position?.allLines,simulate=all||!!o.position?.simulate;
    let disposeSimulation,selectedLine,placement;
    sections.append(button('全特殊吹き出し台詞一覧',()=>goGroup(tableGroup,null,{allLines:true}),all));
    sections.append(button('条件から抽選',()=>goGroup(tableGroup,null,{simulate:true}),simulate&&!all));
    for(const [name,label] of Object.entries(reactionGroups)){
        sections.append(button(label,()=>goGroup(name),!simulate&&group===name));
    }
    edit.append(sections);
    sections.querySelector('.primary')?.scrollIntoView({block:'nearest',inline:'nearest'});
    const shapes=root('REACTION_SHAPES');
    const design=literal(shapes);
    if(group==='REACTION_SHAPES')return shapeEditor(panel,edit,view,o,shapes,ui,assets??=loadArt(),{placementPreview,drawPlacement,metrics});
    const pending=new Map();
    const get=n=>pending.get(n)??n?.value;
    let editingFormat;
    let rule,current,field,theme,art,layers,frame,disposed=false,lang='ja',sample,context=false;
    const followControls=new Map(),followNotice=el('small','','rx-follow-notice');
    const title=el('strong','動作確認'), tools=el('div','','cv-line'), stage=el('canvas','','rx-screen'),
        range=el('input'),stamp=el('small'),palette=el('div','','rx-palette'),info=el('small','素材を読み込んでいます');
    const apply=button('この枠に変更',()=>{if(field&&theme!==get(field))o.save(field,theme,palette,'bubble');});
    apply.disabled=true;
    range.type='range';range.min=0;range.step=1;range.value=0;
    const portraits=el('div','','cv-line rx-portrait');
    const guides=el('input'),guideLabel=el('label');guides.type='checkbox';
    guides.onchange=()=>play(false);guideLabel.append(guides,' タッチ境界');portraits.append(guideLabel);
    let loadingPlacement=false;
    function setLayout(enabled){
        context=enabled;
        layout.classList.toggle('primary',enabled);
        portraits.hidden=!enabled;
        if(enabled&&!placement&&!loadingPlacement){
            loadingPlacement=true;
            view.insertBefore(portraits,stage);
            placementPreview(o,portraits,o.position?.portrait,data=>{
                placement=data;cardTop=data.top;
                if(context)play(false);
                if(group===settings&&panel.location)o.rememberPreview();
            },()=>!disposed).catch(error=>{
                loadingPlacement=false;
                portraits.textContent='配置を取得できません。'+error.message;
            });
        }
        play(false);
    }
    const replay=button('▶ 登場・退場',()=>play()),layout=button('配置',()=>setLayout(!context));
    let previewSeed=o.position?.previewSeed??42;
    const vary=button('輪郭・装飾を再抽選',()=>{previewSeed++;play(false);});
    const testCry=el('select'),testLink=el('input');
    testCry.add(new Option('設定の形で表示',''));
    for(const [value,label] of Object.entries(cryNames))testCry.add(new Option(label,value));
    testCry.title='嬌声を試す（プレビューのみ）';
    testLink.type='text';testLink.placeholder='連結する文を試す';testLink.title='同じ種類で連結（プレビューのみ）';
    testCry.onchange=()=>play(true);testLink.oninput=()=>play(false);
    function format(){
        const next=rule&&child(rule,'link');
        const sample=simulate?selectedLine:undefined;
        const override=editingFormat?.overrides.get(current)??child(current,'cry')?.value;
        if(editingFormat)return {vertical:lang==='ja'&&setting('verticalJa'),cry:testCry.value||(override==='normal'?undefined:override||editingFormat.cry.value||undefined),
            link:testLink.value||editingFormat[lang].value.trim()};
        return {vertical:lang==='ja'&&setting('verticalJa'),cry:testCry.value||(sample?sample.cry:override==='normal'?undefined:override||(rule&&get(child(rule,'cry')))),
            link:testLink.value||sample?.linkQuote?.[lang]||(next&&get(next.kind==='string'?next:lineText(next)[lang]))};
    }
    const language=button('English',()=>{lang=lang==='ja'?'en':'ja';language.textContent=lang==='ja'?'English':'日本語';play(false);});
    const adjust=button('この文で形状調整',()=>{
        if(!art)return;
        const style=theme??get(child(current,'bubble'))??get(field)??'cloud';
        const line=art.reactionLine(style,sampleLine()??'');
        goGroup('REACTION_SHAPES',style,{style,previewSeed,...format(),mode:format().cry?'cry':line.speech?'speech':'thought',sample:line.text,
            together:context,portrait:placement?.portrait,enemySample:placement?.enemySample,enemyCount:placement?.enemyCount,fainted:placement?.fainted,borders:guides.checked});
    });
    tools.append(replay,button('静止画',()=>play(false)),layout,language,adjust,stamp,testCry,testLink,vary);
    view.append(title,stage,tools,range,info,el('h4','枠を試す'),palette,apply);
    function sampleLine(){
        if(simulate)return selectedLine?.quote?.[lang]??selectedLine?.text;
        if(current)return get(lineText(current)[lang]);
        if(sample==='speech')return lang==='ja'?'「ちょっと待って……」':'"Wait a moment..."';
        return sample??(lang==='ja'?'（ちょっと待って……）':'(Wait a moment...)');
    }
    const setting=key=>get(unwrap(child(ui,key)));
    function play(animate=true){
        cancelAnimationFrame(frame);
        if(!art||disposed)return;
        if(simulate&&!selectedLine){stage.hidden=true;range.hidden=true;tools.hidden=true;info.hidden=true;title.hidden=true;return;}
        stage.hidden=range.hidden=tools.hidden=info.hidden=title.hidden=false;
        const style=theme??get(child(current,'bubble'))??get(field)??'cloud';
        const line=art.reactionLine(style,sampleLine()??'');
        const speech=line.speech,options=format();
        const lead=Math.max(0,setting('thoughtLeadMs'));
        const left=setting('left'),right=placement?.right??580,width=Math.max(1,right-left+90);
        const defaults=Object.fromEntries([...lengthKeys,...transparencyKeys].map(k=>[k,setting(k)]));
        const frameView=context&&placement?{left,right,enemyLimit:setting('enemyLimit'),enemyLeft:placement.enemyLeft,
            bottom:cardTop-setting('cardGap'),boundary:placement.boundary,mouth:placement.mouth,
            touchGap:setting('touchGap'),thoughtFollow:setting('thoughtFollow'),speechFollow:setting('speechFollow')}:undefined;
        const bounds=art.reactionSurface(Math.min(1280,Math.max(320,width)));
        const w=context?(placement?.screen.width??1280):bounds.width,h=context?(placement?.screen.height??720):bounds.height;
        const ratio=context?1.5:2;
        stage.width=Math.ceil(w*ratio);stage.height=h*ratio;
        const ctx=stage.getContext('2d');ctx.scale(ratio,ratio);
        const shape=design?.[style]?.[options.cry?'cry':speech?'speech':'thought'];
        const painter=art.reactionPainter(ctx,art.images,style,speech,line.text,setting('fontSize'),lead,Math.max(1,width-95),layers,shape,frameView,defaults,previewSeed,options);
        const touch=group===settings||!!selectedLine?.touch;
        if(touch){
            for(const [key,control] of followControls)control.box.classList.toggle('is-preview',followMode(key)===(speech?'speech':'thought'));
            const override=design?.[style]?.[speech?'speech':'thought']?.follow;
            followNotice.textContent=!(speech?painter.geometry.tail:painter.geometry.dots.length)?'この枠にはしっぽがありません。「枠を試す」で別の枠を選べます。':
                override!=null?'この枠は固有値 '+override+'% を優先しています。「この文で形状調整」で解除できます。':
                '見本に'+(speech?'台詞':'思考')+'の共通値を使用中。スライダー操作で見本も切り替わります。';
        }
        const {end,total,at}=previewTiming(painter,touch?setting('touchMs'):undefined);
        range.max=total;
        title.textContent=(options.cry?cryNames[options.cry]:speech?'台詞':'思考')+'  ·  '+reactionStyles[style]+'  ·  枠 '+Math.round(100-100*painter.geometry.bodyAlpha)+'%'+(shape?.transparency!=null?'（固有値）':'')+' / 文字 '+Math.round(100-100*painter.geometry.textAlpha)+'%'+(shape?.textTransparency!=null?'（固有値）':'');
        info.textContent=(frameView?metrics(placement,painter)+' · ログと手札は目安。 ':'')+'本体の出現 '+lead+' ms  /  '+(touch?'タッチから退場開始 '+end+' ms  /  ':'')+'退場 '+painter.exitMs+' ms';
        let last;
        function draw(t,still=false){
            const {elapsed,exit}=at(t);
            stamp.textContent=still?'静止画':Math.round(t)+' / '+Math.round(total)+' ms';
            range.value=t;
            if(last===elapsed&&!exit&&!still)return;
            last=still||exit?undefined:elapsed;
            ctx.clearRect(0,0,w,h);
            ctx.save();
            if(frameView)drawPlacement(ctx,placement,painter,guides.checked);
            else ctx.translate(bounds.left,(h-painter.geometry.stageHeight)/2);
            if(still)painter.draw(painter.duration);
            else if(elapsed>painter.wait&&t<total)painter.draw(elapsed,exit);
            ctx.restore();
        }
        range.oninput=()=>{cancelAnimationFrame(frame);draw(Number(range.value));};
        const start=performance.now();
        function step(now){
            if(disposed)return;
            const t=Math.max(0,now-start);
            draw(Math.min(total,t));
            if(t<total)frame=requestAnimationFrame(step);
        }
        if(animate)step(start);else draw(Math.min(end,painter.duration),true);
        for(const b of palette.children)b.classList.toggle('primary',b.dataset.style===style);
        apply.disabled=!field||!theme||theme===get(field);
        apply.textContent=apply.disabled?'設定中の枠':'「'+reactionStyles[theme]+'」に変更';
    }

    let cardTop=394,refresh=()=>{};
    const rowsFor=key=>items(tables,key);
    const routeLabel=(row,i)=>(i+1)+' · '+reactionWhen(row);
    const routeLinks=row=>{
        const flow=el('div','','cv-line');
        items(row,'tables').forEach(({value},i)=>{
            if(i)flow.append(el('span','→'));
            flow.append(button(reactionTables[value]??value,()=>goGroup(tableGroup,value)));
        });
        return flow;
    };
    function details(node,key,label){
        const fold=el('details');
        fold.append(el('summary',label));
        fold.ontoggle=()=>{if(fold.open&&fold.children.length===1)fold.append(o.detail(node,key));};
        return fold;
    }
    const strip=el('div','','cv-strip');
    edit.append(strip);
    if(simulate){
        panel.classList.add('rx-simulation');
        strip.remove();palette.previousElementSibling.remove();palette.remove();apply.remove();
        disposeSimulation=(all?reactionList:simulation)(panel,edit,view,o,(r,animate=false)=>{
            if(all){testCry.value='';testLink.value='';}
            selectedLine=r;theme=r?.bubble;play(animate);
        });
    } else if(group===settings){
        panel.classList.add('rx-settings');
        setLayout(true);layout.remove();
        replay.textContent='▶ タッチを再生';
        stage.title='クリックでタッチを再生';stage.onclick=()=>play();
        const touch=['head','headExcited','body','repeated'];
        function select(key){
            for(const b of strip.children)b.classList.toggle('primary',b.dataset.key===key);
            field=unwrap(child(ui,key));theme=undefined;play(false);
            if(panel.location)o.rememberPreview();
        }
        for(const key of touch){
            const b=button(reactionSettings[key],()=>select(key));b.dataset.key=key;strip.append(b);
        }
        select(touch.includes(o.position?.touch)?o.position.touch:touch.includes(entry)?entry:'head');
        panel.location=()=>({touch:strip.querySelector('.primary')?.dataset.key,portrait:placement?.portrait,enemySample:placement?.enemySample,enemyCount:placement?.enemyCount,
            fainted:placement?.fainted,mode:sample??'thought',borders:guides.checked});
        guides.checked=!!o.position?.borders;
        const mode=button('',()=>showMode(sample==='speech'?'thought':'speech'));
        function showMode(next){
            if(!next)return;
            const changed=(sample??'thought')!==next;
            sample=next==='speech'?'speech':undefined;
            mode.textContent=sample?'思考で確認':'台詞で確認';
            if(changed){play(false);o.rememberPreview();}
        }
        showMode(followMode(entry)??o.position?.mode??'thought');
        tools.append(mode);
        edit.append(el('small','タッチ箇所を切り替え、右の見本で枠を変更できます。間隔は部位の円の右端が基準です。0で接し、負の値で重なります。追尾は0%で元の位置、100%でM方向。「形状・しっぽ」の固有値を優先します。'));
        for(const [name,keys] of [['自動追尾の共通値（0～100%）',['thoughtFollow','speechFollow']],['透明度の共通値',transparencyKeys],['長さの共通値',lengthKeys],['位置と登場',['verticalJa','touchGap','enemyLimit','thoughtLeadMs','left','cardGap','fontSize']],['立ち絵タッチ',['touchMs','touchHeartFrom']],['放置',['idleMs','idleIntensityBelow']]]){
            const section=el('section');section.append(el('strong',name));
            for(const k of keys){
                const node=child(ui,k);
                let control;
                if(followMode(k)||k==='touchGap'||k==='enemyLimit'){
                    const widget=sharedControl(k,get(node),showMode,value=>{
                        pending.set(node,value);
                        cancelAnimationFrame(frame);
                        frame=requestAnimationFrame(()=>play(false));
                    },(value,box)=>o.save(node,value,box,k));
                    draftBadge(widget.label,node);
                    control=widget.box;
                    if(followMode(k))followControls.set(k,widget);
                }else{
                    control=el('div','','rx-setting');
                    control.append(el('span',reactionSettings[k]),o.detail(node,k));
                }
                section.append(control);
                if(entry===k)requestAnimationFrame(()=>control.scrollIntoView({block:'nearest'}));
            }
            if(keys.includes('thoughtFollow'))section.append(followNotice);
            if(keys===lengthKeys)section.append(el('small',lengthHint));
            if(keys===transparencyKeys)section.append(el('small',transparencyHint));
            edit.append(section);
        }
    } else if(group===routeGroup){
        const custom=el('details'),cards=el('div');
        custom.append(el('summary','② カード固有の候補を確認'),cards);
        custom.ontoggle=async()=>{
            if(!custom.open||cards.childElementCount)return;
            cards.append(el('small','カードを読み込んでいます…'));
            try{
                const data=await o.readModel('cards');
                if(disposed)return;
                cards.replaceChildren(el('small','本文を押すと試し表示します。変更は各カードのフレーバーで行います。'));
                for(const {id,name,pool} of reactionCards(data)){
                    const links=el('div','','rx-choices');
                    cards.append(button(name+' を編集 ↗',()=>o.goCard(id,name)),links);
                    for(const line of pool){
                        const quote=child(line,'text');
                        links.append(button(lineText(quote).ja?.value??'台詞',()=>{
                            rule=line;current=quote;theme=child(line,'bubble')?.value??'cloud';play(false);
                        }));
                    }
                }
            }catch(error){cards.textContent=error.message;}
        };
        edit.append(button('① 使用不可の反応へ',()=>goGroup(tableGroup,'blocked')),custom,
            el('p','③ 使用可能で固有の反応がない時、最初に一致する行の表を左から調べます。'));
        const list=el('div');edit.append(list);
        const blocks=routes.map((row,i)=>{
            const block=el('section'),key=String(i);
            const b=button(routeLabel(row,i),()=>goGroup(group,key),entry===key);
            const flow=routeLinks(row);
            block.append(draftBadge(b,row),flow);
            if(entry===key){
                block.append(el('small','右は先頭の表の候補例。各表を押すと条件と本文を確認できます。'),o.detail(row,key));
                requestAnimationFrame(()=>block.scrollIntoView({block:'nearest'}));
            }
            list.append(block);
            return {b,flow};
        });
        refresh=()=>{
            routes.forEach((row,i)=>{
                const {b,flow}=blocks[i];
                b.textContent=routeLabel(row,i);
                flow.replaceChildren(...routeLinks(row).childNodes);
            });
            const first=rowsFor(items(routes[Number(entry)],'tables')[0]?.value)[0];
            rule=first;current=items(first,'quotes')[0];sample=current?undefined:'（……）';
            theme=get(child(first,'bubble'));
        };
        refresh();apply.hidden=true;
        edit.append(details(root(group),group,'経路の追加・優先順の変更'));
    } else {
        const isTable=group===tableGroup;
        const key=isTable?(entry??tables.entries[0]?.key):group;
        const rows=isTable?rowsFor(key):[root(group)];
        if(isTable){
            for(const {key:id,node} of tables.entries){
                const b=button(reactionTables[id]??id,()=>goGroup(group,id),id===key);
                b.title=id;strip.append(draftBadge(b,node));
                if(id==='portrait')for(const {entry:event,label} of Object.values(touchEvents)){
                    const link=button(label+' ↗',()=>o.goFlavor(event));
                    link.title='共通フレーバーで条件と台詞を編集';strip.append(link);
                }
            }
            strip.querySelector('.primary')?.scrollIntoView({block:'nearest',inline:'nearest'});
            const links=el('div','','cv-line');
            routes.forEach((route,i)=>{
                if(items(route,'tables').some(n=>n.value===key))
                    links.append(button('判定 '+routeLabel(route,i),()=>goGroup(routeGroup,String(i))));
            });
            edit.append(links,el('small',key==='idle'?idleHelp:key==='portrait'?'先頭で一致した条件と同じ行をまとめて抽選':'最初の一致行から抽選。同じ抽選グループに属する一致行も候補になります。'));
        }else edit.append(el('p',group==='SILENT_REACTION'?'失神中はほかの反応に優先します。':'口が塞がっていて使える候補がない場合に表示します。'));
        const search=el('input'),list=el('div','','rx-list'),body=el('div'),choices=el('div','','rx-choices');
        search.type='search';search.placeholder='条件・枠名・日英の本文を検索';
        search.value=o.position?.query??'';
        if(isTable)edit.append(search,list);
        edit.append(body);
        let index=Math.min(o.position?.row??0,Math.max(0,rows.length-1)),slot=o.position?.slot??0;
        const quotes=row=>['quotes','gagged'].flatMap(kind=>items(row,kind).map(n=>({n,kind})));
        const text=n=>get(lineText(n).ja)??'';
        const poolLabel=kind=>kind==='gagged'||items(rows[index],'when').some(n=>n.value==='Gagged')?'口が塞がっている時':'通常';
        function rowList(){
            const query=search.value.toLowerCase().trim(),top=list.scrollTop;
            list.replaceChildren();
            rows.forEach((row,i)=>{
                const pool=quotes(row),label=reactionStyles[get(child(row,'bubble'))];
                const match=n=>[text(n),get(lineText(n).en)].join(' ').toLowerCase().includes(query);
                const found=pool.findIndex(({n})=>match(n));
                if(found<0&&![reactionWhen(row,key==='idle'),label].join(' ').toLowerCase().includes(query))return;
                const b=button('',()=>select(i,Math.max(0,found)),i===index);
                b.append(el('strong',(i+1)+'  '+reactionWhen(row,key==='idle')),el('small',label+' · '+pool.length+'件'+(child(row,'pool')?' · '+child(row,'pool').value:'')),el('span',text(pool[Math.max(0,found)]?.n)||'候補なし'));
                list.append(draftBadge(b,row));
            });
            list.scrollTop=top;
            if(!list.children.length)list.append(el('small','一致する条件や本文がありません'));
        }
        search.oninput=rowList;
        const editor=el('div');
        function formatEditor(row){
            const section=el('section'),cry=el('select'),link=child(row,'link');
            cry.add(new Option('通常の台詞・思考',''));
            for(const [code,title] of Object.entries(cryNames))cry.add(new Option(title,code));
            cry.value=child(row,'cry')?.value??'';
            const controls=editingFormat={cry,overrides:new Map()};
            const commit=button('嬌声・連結を下書きへ反映',()=>{
                const ja=controls.ja.value.trim(),en=controls.en.value.trim();
                o.write(row,()=>reactionFormatSource(row,{cry:cry.value||undefined,link:ja&&en?{ja,en}:undefined},controls.overrides));
            });
            const warn=el('small');
            function update(){
                const ja=controls.ja.value.trim(),en=controls.en.value.trim();
                commit.disabled=!!ja!==!!en;
                warn.textContent=commit.disabled?'続きの本文は日英の両方を入力してください。':'両方を空欄にすると連結を解除します。行の全候補に適用されます。';
            }
            section.append(el('strong','行の既定の輪郭・連結'),cry);
            cry.onchange=()=>{testCry.value='';play(true);};
            for(const code of ['ja','en']){
                const box=el('label',code==='ja'?'続きの本文（日本語）':'続きの本文（English）','cv-field');
                const input=controls[code]=el('input');
                input.value=link?.kind==='string'?link.value:lineText(link)[code]?.value??'';
                input.oninput=()=>{testLink.value='';lang=code;language.textContent=lang==='ja'?'English':'日本語';update();play(false);};
                box.append(input);section.append(box);
            }
            update();section.append(warn,commit);return section;
        }
        function select(i,j,record=true){
            index=i;slot=j;
            const row=rows[i],pool=quotes(row);
            const previousRule=rule;
            rule=row;field=child(row,'bubble');theme=undefined;
            const selected=pool[j]??pool[0];current=selected?.n;
            if(!current)sample='（……）';
            rowList();choices.replaceChildren();editor.replaceChildren();
            body.replaceChildren(el('h4',(i+1)+' · '+reactionWhen(row,key==='idle')),choices,editor);
            if(key==='idle')body.append(el('small','口が塞がっている時は思考のみ。候補が空の時は表示しません。'));
            else if(isTable&&!child(row,'gagged')&&!items(row,'when').some(n=>n.value==='Gagged'))
                body.append(el('small','口が塞がっている時は思考のみ。候補がなければ代替の反応を使います。'));
            for(const [choice,{n,kind}] of pool.entries()){
                const b=button(poolLabel(kind)+'   '+text(n),()=>select(i,choice),current===n);
                choices.append(draftBadge(b,n));
            }
            if(current){
                for(const [code,label] of [['ja','日本語'],['en','English']]){
                    const node=lineText(current)[code];
                    if(node?.kind!=='string')continue;
                    const box=el('label',label,'cv-field'),input=el('textarea');
                    input.value=get(node);input.lang=code;input.rows=2;
                    input.onfocus=()=>{lang=code;language.textContent=lang==='ja'?'English':'日本語';play(false);};
                    input.oninput=()=>{pending.set(node,input.value);play(false);};
                    input.onchange=()=>o.save(node,input.value,box,code);
                    box.append(input);editor.append(box);
                }
            }
            if(previousRule!==rule){testCry.value='';testLink.value='';}
            body.append(previousRule===rule&&editingFormat?editingFormat.cry.parentNode:formatEditor(row));
            if(current && lineText(current).ja){
                const box=el('label','選択した候補の輪郭','cv-field'),item=el('select');
                item.add(new Option('行の設定に従う',''));
                item.add(new Option('通常の台詞・思考','normal'));
                for(const [code,label] of Object.entries(cryNames))item.add(new Option(label,code));
                const initial=child(current,'cry')?.value??'';
                const edits=editingFormat.overrides;
                item.value=edits.get(current)??initial;
                item.onchange=()=>{
                    if(item.value===initial)edits.delete(current);else edits.set(current,item.value);
                    testCry.value='';play(true);
                };
                box.append(item);editor.prepend(box);
            }
            body.append(el('small','「台詞」 / （思考）  ·  英語は "..." / (...)  ·  候補ごとの輪郭を優先します'),
                details(row,String(i),'条件・候補・嬌声（cry）・続きの文（link）・抽選グループ（pool）・待機の追加先（idleFor）'));
            if(isTable)body.append(details(child(tables,key),key,'判定行の追加・削除と並べ替え'));
            choices.querySelector('.primary')?.scrollIntoView({block:'nearest'});
            play(false);
            if(record)o.changed();
        }
        refresh=()=>{
            rowList();
            const heading=body.querySelector('h4');
            if(heading)heading.textContent=(index+1)+' · '+reactionWhen(rows[index],key==='idle');
            for(const input of editor.querySelectorAll('textarea')){
                if(input!==document.activeElement)input.value=get(lineText(current)[input.lang])??'';
            }
            quotes(rows[index]).forEach(({n,kind},j)=>{
                const b=choices.children[j];
                if(b)b.textContent=poolLabel(kind)+'   '+text(n);
            });
        };
        if(rows.length){
            select(index,slot,false);
            list.querySelector('.primary')?.scrollIntoView({block:'nearest'});
        }else if(isTable)edit.append(o.detail(child(tables,key),key));
        panel.location=()=>({row:index,slot,query:search.value});
    }

    (assets??=loadArt()).then(module=>{
        if(disposed)return;
        art=module;layers=art.reactionLayers();
        if(!simulate)for(const [id,name] of Object.entries(reactionStyles)){
            const b=button('',()=>{theme=id;play(false);});
            b.dataset.style=id;
            const icon=el('canvas');icon.width=410;icon.height=240;
            const ctx=icon.getContext('2d');
            const mini=art.reactionPainter(ctx,art.images,id,false,'……',20,0,317,layers,design?.[id]?.thought);
            ctx.translate(icon.width/2-mini.geometry.x,icon.height/2-mini.geometry.y);mini.draw(mini.duration);
            b.append(icon,el('span',name));palette.append(b);
        }
        play(false);
    }).catch(error=>{assets=undefined;info.textContent='描画素材の読み込みに失敗しました。'+error.message;});
    return {
        position:()=>panel.location?.(),
        preview(n,value){if(Number.isFinite(value)||typeof value==='string'){pending.set(n,value);play(false);}},
        update(n){if(pending.get(n)===n.value)pending.delete(n);if(n===field)theme=undefined;refresh();play(false);},
        dispose(){disposed=true;disposeSimulation?.();cancelAnimationFrame(frame);},
    };
}
