import {bindVisualRange,syncVisualRange} from './visual-range.js';
import {reactionStyles,cryNames} from './reaction-labels.js';
import {literal} from './sprite-values.js';
import {child} from './conversation-fields.js';
import {sourceValue} from './source-format.js';
import {previewDraft} from './editor-session.js';
import {draftBadge} from './draft-badge.js';
import {numericPolicy} from './field-policy.js';

function el(tag,text='',cls=''){
    const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
}
function button(text,fn,active=false){
    const b=el('button',text,active?'primary':'');b.type='button';b.onclick=fn;return b;
}
const examples=['……？','ねぇ、ちょっと待って！ どうしたらいいの？','なになに…？Ctrlキーで演出速度UP……？ そんなことまでできるの？'];
const names={width:'左右の余白',height:'上下の余白',textX:'文字 X',textY:'文字 Y',cornerX:'横の丸み %',cornerY:'縦の丸み %',
    lobes:'山の数',swell:'膨らみ',upper:'付け根・上',lower:'付け根・下',length:'長さ',tip:'先端 Y',curve:'しなり',
    x:'中心 X',y:'中心 Y',radius:'半径',aspect:'縦倍率',delay:'出始め %',duration:'登場時間 ms'};
const baseKeys=['width','height','textX','textY','duration'];
export const lengthKeys=['thoughtLength','bodyToMiddle','middleToSmall','speechLength'];
export const transparencyKeys=['thoughtTransparency','speechTransparency','thoughtTextTransparency','speechTextTransparency'];
export const transparencyHint='枠は本体・しっぽ・装飾をまとめて透かし、文字は別に設定します。0%で不透明、100%で非表示です。';
const sharedKeys={thoughtFollow:'思考の追尾',speechFollow:'台詞の追尾',
    thoughtTransparency:'思考の枠',speechTransparency:'台詞の枠',
    thoughtTextTransparency:'思考の文字',speechTextTransparency:'台詞の文字',
    thoughtLength:'思考全体',bodyToMiddle:'本体 → 中丸',middleToSmall:'中丸 → 小丸',speechLength:'台詞の基準長',
    touchGap:'部位との間隔',enemyLimit:'右位置上限'};
export const followMode=key=>key==='speechFollow'||key==='speechTransparency'||key==='speechTextTransparency'||key==='speechLength'?'speech':
    key==='thoughtFollow'||key==='thoughtTransparency'||key==='thoughtTextTransparency'||lengthKeys.includes(key)?'thought':undefined;
export const lengthHint='思考は丸の中心までの横幅に全体の倍率を掛けます。重なりや端の見切れを防ぐため、自動配置の間隔には限度があります。台詞は34pxで元の形。個別に決めた丸の配置・しっぽの長さが優先されます。';

// Same scale in both editors. Preview each movement locally and commit only
// on release or confirmation. Never turn a shared edit into a style override.
export function sharedControl(key,initial,activate,preview,commit){
    const mode=followMode(key),name=sharedKeys[key],unit=key.endsWith('Follow')||transparencyKeys.includes(key)||key==='thoughtLength'?'%':'px';
    const {min,max,step}=numericPolicy(key,{declaration:'REACTION_UI'});
    const box=el('div','','rx-shared-control'),row=el('div','','rx-shared-row');
    const label=el('label',name),slider=el('input'),num=el('input'),quick=el('div','','rx-quick');
    if(key==='enemyLimit'){
        const choices=el('div','','cv-line');
        const buttons=['ログ右端','敵スプライト左端'].map((caption,i)=>button(caption,()=>{
            if(value===!!i)return;
            syncLimit(!!i);preview(value);commit?.(value,box);
        }));
        let value;
        function syncLimit(v){
            value=v;
            buttons.forEach((b,i)=>{b.classList.toggle('primary',v===!!i);b.setAttribute('aria-pressed',String(v===!!i));});
        }
        choices.append(label,...buttons);box.append(choices);syncLimit(initial);
        return {box,label,sync:syncLimit};
    }
    let value=initial;
    slider.type='range';num.type='number';label.htmlFor=num.id='rx-shared-'+key;
    for(const input of [slider,num]){
        input.min=min;input.step=step;
        if(max!=null)input.max=max;
        input.setAttribute('aria-label','共通 '+name+'（'+unit+'）');
        input.onfocus=()=>activate(mode);
        input.oninput=()=>{
            if(!Number.isFinite(input.valueAsNumber))return;
            change(clamp(input.valueAsNumber,[min,max??Infinity]));
        };
        input.onchange=()=>{
            num.value=value;
            commit?.(value,box);
        };
    }
    num.onblur=()=>num.value=value;
    row.append(label,slider,num,el('span',unit));box.append(row);
    if(key.endsWith('Follow')){
        for(const n of [0,25,50,75,100]){
            const b=button(n===0?'0% 元の位置':n===100?'100% M方向':n+'%',()=>{
                change(n);commit?.(n,box);
            });
            b.dataset.value=n;quick.append(b);
        }
        box.append(quick);
    }
    function change(v){
        activate(mode);sync(v);preview(v);
    }
    function sync(v){
        value=v;
        if(max==null)slider.max=Math.max(80,v,initial,Number(slider.max));
        slider.value=v;
        if(document.activeElement!==num)num.value=v;
        for(const b of quick.children)b.classList.toggle('primary',Number(b.dataset.value)===v);
    }
    sync(value);
    return {box,label,sync};
}
const outlines={round:'楕円・角丸',cloud:'雲',heart:'ハート',puff:'わた雲',paper:'ちぎり紙'};
const clamp=(v,[lo,hi])=>Math.max(lo,Math.min(hi,v));
const dotRanges=d=>({x:[13+d.radius,86-d.radius],y:[-42,42],radius:[2,Math.min(15,d.x-13,86-d.x)],aspect:[.5,1.5],delay:[0,95]});

// Keep other entries and comments byte-for-byte intact when updating individual overrides.
export function shapeSource(root,changes){
    let result=root.source;
    const edits=[];
    for(const [id,patch] of Object.entries(changes)){
        const [style,mode]=id.split('/');
        const n=child(child(root,style),mode);
        edits.push({start:n.start-root.start,end:n.end-root.start,value:Object.keys(patch).length?sourceValue(patch):'{}'});
    }
    for(const e of edits.sort((a,b)=>b.start-a.start))result=result.slice(0,e.start)+e.value+result.slice(e.end);
    return result;
}

// Submit both declarations in one draft revision. Keep comments, whitespace
// and any declarations between the two edited ranges intact.
export function shapeDraft(source,root,patches,uiNode,ui){
    const edits=[];
    if(Object.keys(patches).length)edits.push({node:root,value:shapeSource(root,patches)});
    for(const key of Object.keys(sharedKeys)){
        const node=child(uiNode,key);
        if(ui[key]!==node.value)edits.push({node,value:String(ui[key])});
    }
    if(!edits.length)return;
    edits.sort((a,b)=>a.node.start-b.node.start);
    const start=edits[0].node.start;
    let end=start,value='';
    for(const edit of edits){
        value+=source.slice(end,edit.node.start)+edit.value;
        end=edit.node.end;
    }
    return {start,end,value};
}

export function shapeHandles(g){
    const {x,y,scale:s,w,h}=g;
    const points=[];
    function add(label,px,py,axes,dot=-1){
        points.push({label,x:px,y:py,axes,dot});
    }
    const left=-Math.abs(g.joinX)/2, top=(g.vertical?1:-1)*g.joinY/2;
    const body=(label,dx,dy,axes)=>add(label,x+(left+dx)*s,y+(top+dy)*s,axes);
    add('左右の余白',x+(w-left)*s,y-top*s,[['width',s,0]]);
    add('上下の余白',x-g.joinX*s/2,y-(h+g.joinY/2)*s,[['height',0,-s]]);
    body('文字位置',g.textX,g.textY,[['textX',s,0],['textY',0,s]]);
    if(!g.cry&&!g.comic&&g.outline==='round')body('角の丸み',w-g.cornerX*w/200,-h+g.cornerY*h/200,[['cornerX',-s*w/200,0],['cornerY',0,s*h/200]]);
    if(!g.cry&&!g.comic&&['cloud','puff'].includes(g.outline))body('雲の膨らみ',-.44*w,-h-g.swell,[['swell',0,-s]]);
    if(g.tail){
        body('先端',-w-g.length,g.tip,[['length',-s,0],['tip',0,s]]);
        body('付け根・上',-w,g.upper,[['upper',0,s]]);
        body('付け根・下',-w,g.lower,[['lower',0,s]]);
        body('しなり',-w-g.length*.52,g.tip+g.curve-16,[['curve',0,s]]);
    }
    if(!g.speech)g.dots.forEach((d,i)=>{
        add('丸 '+(i+1)+' の中心',d.x,y+d.y,[['x',1,0],['y',0,1]],i);
        add('半径',d.x,y+d.y-d.radius*d.aspect-6,[['radius',0,-d.aspect]],i);
    });
    return points;
}

// The bubble scales to fit the log. Invert the final handle position, including
// scale and the fixed bottom edge, rather than treating 1px as 1 unit of padding.
export function projectedAxis(g,key,value){
    if(key==='width'){
        const pose=g.project(value,g.height);
        return pose.x+(g.w+value-g.width)*(1+Math.abs(g.joinX)/(2*g.w))*pose.scale;
    }
    const pose=g.project(g.width,value);
    return pose.y-(g.h+value-g.height)*(1+g.joinY/(2*g.h))*pose.scale;
}
function sizeAt(g,key,offset){
    const [lo,hi]=g.ranges[key],target=projectedAxis(g,key,g[key])+offset;
    let best=g[key],error=Math.abs(offset);
    for(let v=lo;v<=hi;v++){
        const d=Math.abs(projectedAxis(g,key,v)-target);
        if(d<error){best=v;error=d;}
    }
    return best;
}

export function shapePreview(art,ctx,layers,style,mode,text,ui,shape,right,frame,format={}){
    return art.reactionPainter(ctx,art.images,style,mode==='speech',text||'…',ui.fontSize,ui.thoughtLeadMs,
        Math.max(1,right-ui.left-5),layers,shape,frame,ui,format.previewSeed??42,{vertical:ui.verticalJa,...format,cry:mode==='cry'?(format.cry||'sharp'):undefined});
}

export function shapeEditor(panel,edit,view,o,root,uiNode,assets,{placementPreview,drawPlacement,metrics}){
    panel.classList.add('rx-shape');
    const ui=literal(uiNode);
    const source=literal(root),pos=o.position??{};
    let style=pos.style??o.entry??'cloud',mode=pos.mode??'thought',disposed=false,raf,art,layers,g,points=[],drag,hover;
    const patches={},fields=new Map();
    const id=()=>style+'/'+mode;
    const current=()=>patches[id()]??source[style][mode];
    const nav=el('div','','cv-line'),variants=el('div','','cv-line'),form=el('div'),buttons=el('div','','cv-line');
    const samples=el('div','','cv-line'),text=el('textarea'),canvas=el('canvas','','rx-board'),status=el('div','','rx-help'),range=el('small'),rows=el('div','', 'rx-lines');
    const apply=button('下書きへ反映');
    const changedShared=()=>Object.keys(sharedKeys).filter(key=>ui[key]!==original(key)).length;
    const undo=button('この種類の変更を取り消す',()=>{delete patches[id()];refresh();});
    const reset=button('この種類を初期形状に戻す',()=>{patches[id()]={};refresh();});
    text.rows=2;text.value=pos.sample??examples[1];text.setAttribute('aria-label','確認する本文');
    const guides=el('input'),toggle=el('label');guides.type='checkbox';guides.checked=true;
    toggle.append(guides,' 制御点');
    for(const [i,name] of ['短文','中文','長文'].entries())samples.append(button(name,()=>{text.value=examples[i];refresh();}));
    const together=el('input'),combine=el('label'),portraits=el('div','','cv-line rx-portrait');
    const borders=el('input'),boundaryLabel=el('label'),screen=el('canvas','','rx-combined'),details=el('small');
    together.type=borders.type='checkbox';together.checked=!!pos.together;borders.checked=!!pos.borders;
    const sharedMark=el('span');
    combine.append(together,' 立ち絵と合わせる',sharedMark);boundaryLabel.append(borders,' タッチ境界');
    portraits.append(boundaryLabel);
    const vertical=el('input'),join=el('input'),second=el('input'),level=el('select');
    const dirLabel=el('label'),joinLabel=el('label');
    join.type=vertical.type='checkbox';
    vertical.checked=pos.vertical??ui.verticalJa;
    dirLabel.append(vertical,' 縦書き');joinLabel.append(join,' 連結');
    second.placeholder='続きの本文';second.value=pos.link||'もうっ！';join.checked=!!pos.link;
    for(const [key,name] of Object.entries(cryNames))level.add(new Option(name,key));
    level.value=pos.cry||'sharp';
    vertical.onchange=join.onchange=level.onchange=()=>{refresh();o.rememberPreview();};
    second.oninput=()=>draw();
    samples.append(dirLabel,joinLabel,level,second);
    let previewSeed=pos.previewSeed??42;
    const vary=button('輪郭・装飾を再抽選',()=>{previewSeed++;draw();o.rememberPreview();});
    samples.append(button('▶ 登場・退場',()=>draw(true)),vary,toggle,combine);
    const shared=el('section','','rx-shared'),heading=el('div','','cv-line'),sharedInfo=el('small');
    const sharedControls=new Map();
    const syncPercentages=[];
    const original=key=>child(uiNode,key).value;
    const syncDraft=o.registerPreview(previewDraft('形状・しっぽ',
        ()=>Object.keys(patches).length+changedShared(),
        ()=>shapeDraft(o.model.source,root,patches,uiNode,ui)),apply);
    const undoShared=button('共通値だけ戻す',()=>{
        for(const key of sharedControls.keys())ui[key]=original(key);
        syncShared();draw();sync();
    });
    heading.append(el('strong','全デザインの共通値'),undoShared);
    shared.append(heading);
    for(const key of Object.keys(sharedKeys)){
        if(key===transparencyKeys[0])shared.append(el('strong','透明度の共通値'),el('small',transparencyHint));
        if(key==='thoughtLength')shared.append(el('strong','長さの共通値'),el('small',lengthHint));
        if(key==='touchGap')shared.append(el('strong','位置と上限'));
        const control=sharedControl(key,ui[key],next=>{
            if(next&&mode!==next){mode=next;refresh();o.rememberPreview();}
        },value=>{
            ui[key]=value;syncShared();dirty();
            cancelAnimationFrame(raf);
            raf=requestAnimationFrame(()=>{draw();sync();});
        });
        draftBadge(control.label,child(uiNode,key));
        shared.append(control.box);sharedControls.set(key,control);
    }
    shared.append(sharedInfo);
    function syncShared(){
        for(const [key,control] of sharedControls)control.sync(ui[key]);
        for(const sync of syncPercentages)sync();
    }
    syncShared();
    let placement,loading=false,sceneLayers;
    function setCombined(){
        const active=together.checked;
        panel.classList.toggle('rx-with-portrait',active);
        shared.hidden=portraits.hidden=details.hidden=!active;
        screen.hidden=!active||!placement;
        if(active&&!placement&&!loading){
            loading=true;
            details.textContent='立ち絵を読み込んでいます…';
            placementPreview(o,portraits,pos.portrait,data=>{
                placement=data;screen.hidden=!together.checked;
                screen.width=data.screen.width*1.5;screen.height=data.screen.height*1.5;
                draw();o.rememberPreview();
            },()=>!disposed).catch(error=>{
                loading=false;details.textContent='配置を取得できません。'+error.message;
            });
        }
        draw();
    }
    together.onchange=()=>{
        setCombined();
        if(together.checked)shared.scrollIntoView({block:'nearest'});
        o.rememberPreview();
    };
    borders.onchange=()=>{draw();o.rememberPreview();};
    buttons.append(apply,undo,reset);
    edit.append(nav,variants,shared,form);
    view.append(el('strong','形を調整'),samples,text,portraits,screen,details,canvas,status,range,rows,buttons,
        el('small','付け根の上下は中心線を越えず、しっぽの上下の曲線が途中で交差しないようにします。その他の赤い端点は、描画領域や文字の余白を考慮した編集上の制限です。'),
        el('small','上部の適用ボタンでも、調整中の全デザインと共通値をまとめて保存します。本体に適用せずにページを移るときは、先に「下書きへ反映」を押してください。'));
    status.textContent='描画素材を読み込んでいます…';
    let board;
    const ctx=canvas.getContext('2d');
    const location=()=>({style,mode,previewSeed,vertical:vertical.checked,link:join.checked?second.value:'',cry:level.value,sample:text.value,together:together.checked,borders:borders.checked,
        portrait:placement?.portrait??pos.portrait,enemySample:placement?.enemySample??pos.enemySample,enemyCount:placement?.enemyCount??pos.enemyCount,fainted:placement?.fainted??pos.fainted});
    setCombined();
    function dirty(){
        if(JSON.stringify(patches[id()])===JSON.stringify(source[style][mode]))delete patches[id()];
        const reset=form.querySelector('[data-reset-length]');
        if(reset)reset.disabled=current()[reset.dataset.resetLength]==null;
        const changed=changedShared();
        undoShared.disabled=!changed;
        syncDraft();
        sharedMark.textContent=changed?'（共通値 未保存）':'';
        const hasTail=mode==='speech'?g?.tail:g?.dots.length;
        sharedInfo.textContent=!hasTail?'この形状に追尾するしっぽはありません。':
            current().follow!=null?'この'+(mode==='speech'?'台詞':'思考')+'は固有値 '+current().follow+'% を優先中です。':
            '自動追尾は'+(mode==='speech'?'台詞':'思考')+'の共通値を使用します。';
        for(const [key,control] of sharedControls)control.box.classList.toggle('is-preview',followMode(key)===mode);
        undo.disabled=!patches[id()];
    }
    function refresh(){
        if(!art||disposed)return;
        hover=drag=null;nav.replaceChildren();variants.replaceChildren();
        for(const [key,name] of Object.entries(reactionStyles)){
            const b=button(name,()=>{style=key;refresh();o.rememberPreview();},key===style);
            nav.append(draftBadge(b,child(root,key)));
        }
        level.hidden=mode!=='cry';second.hidden=!join.checked;
        for(const key of ['thought','speech','cry']){
            const b=button(key==='cry'?'嬌声':key==='speech'?'台詞':'思考',()=>{mode=key;refresh();o.rememberPreview();},mode===key);
            variants.append(draftBadge(b,child(child(root,style),key)));
        }
        draw();controls();dirty();
    }
    function write(patch,dot=-1){
        const v=structuredClone(current());
        if(dot<0)Object.assign(v,patch);
        else{
            v.dots=structuredClone(g.dots);Object.assign(v.dots[dot],patch);
        }
        patches[id()]=v;
    }
    const limits=(key,dot)=>dot<0?g.ranges[key]:dotRanges(g.dots[dot])[key];
    const read=(key,dot)=>dot<0?g[key]:g.dots[dot][key];
    function sync(){
        for(const [input,{key,dot,hint}] of fields){
            const [lo,hi]=limits(key,dot);input.min=lo;input.max=hi;
            const val=read(key,dot);
            if(document.activeElement!==input)input.value=+val.toFixed(2);
            syncVisualRange(input);
            hint.textContent=lo+' ～ '+hi;
            hint.classList.toggle('limit',val===lo||val===hi);
        }
        dirty();
    }
    function controls(){
        form.replaceChildren();fields.clear();syncPercentages.length=0;
        function section(title,keys,dot=-1){
            const box=el('section'),grid=el('div','','rx-grid');
            box.append(el('strong',title),grid);form.append(box);
            for(const key of keys){
                const label=el('label',names[key]),input=el('input'),hint=el('small');
                input.type='number';input.step=key==='aspect'?.05:key==='radius'?.1:1;
                input.oninput=()=>{
                    if(input.value===''||!Number.isFinite(input.valueAsNumber))return;
                    const value=clamp(input.valueAsNumber,limits(key,dot));
                    write({[key]:key==='lobes'?Math.round(value):value},dot);
                    draw();sync();
                };
                input.onblur=()=>{input.value=+read(key,dot).toFixed(2);};
                label.append(input,hint);grid.append(label);fields.set(input,{key,dot,hint});
                bindVisualRange(input,label,key,{title:names[key],dynamic:true});
            }
            return box;
        }
        const family=el('div','','cv-line');
        for(const [key,name] of [['','元の輪郭'],['round','楕円・角丸'],['heart','ハート'],...(mode==='thought'?[['cloud','雲']]:[])]){
            family.append(button(name,()=>{
                const next={...current()};if(key)next.outline=key;else delete next.outline;
                patches[id()]=next;refresh();
            },(current().outline??'')===key));
        }
        if(!g.cry&&!g.comic)form.append(family);
        for(const [key,title,sharedKey,hint] of [
            ['follow','自動追尾',g.speech?'speechFollow':'thoughtFollow','0%で元の位置、100%でM方向。'],
            ['transparency','枠の透明度',g.speech?'speechTransparency':'thoughtTransparency','本体・しっぽ・装飾のみ透かします。'],
            ['textTransparency','文字の透明度',g.speech?'speechTextTransparency':'thoughtTextTransparency','0%で文字は不透明、100%で非表示です。'],
        ]){
            if(key==='follow'&&(g.cry||!g.tail&&g.speech))continue;
            const box=el('section'),line=el('div','','cv-line'),label=el('label'),own=el('input'),slider=el('input'),num=el('input');
            const caption=el('strong');
            const syncPercent=()=>{
                const common=clamp(ui[sharedKey],[0,100]);
                caption.textContent=title+'　共通 '+common+'%';
                if(!own.checked)slider.value=num.value=common;
            };
            own.type='checkbox';own.checked=current()[key]!=null;
            label.append(own,' 固有値');
            slider.type='range';num.type='number';num.setAttribute('aria-label',title+'（%）');
            slider.setAttribute('aria-label',key==='follow'?'自動追尾の重み':title);
            for(const control of [slider,num]){
                control.min=0;control.max=100;control.step=1;
                if(own.checked)control.value=clamp(current()[key],[0,100]);
                control.oninput=()=>{
                    if(!Number.isFinite(control.valueAsNumber))return;
                    const value=clamp(Math.round(control.valueAsNumber),[0,100]);
                    own.checked=true;slider.value=value;if(control!==num)num.value=value;
                    write({[key]:value});draw();dirty();
                };
            }
            num.onblur=()=>num.value=slider.value;
            own.onchange=()=>{
                const v={...current()};
                if(own.checked)v[key]=Number(slider.value);else delete v[key];
                patches[id()]=v;refresh();
            };
            line.append(label,slider,num,el('span','%'));line.classList.add('rx-follow');
            syncPercentages.push(syncPercent);syncPercent();
            box.append(caption,line,
                el('small',hint+'数値変更で固有値になり、チェックを外すと共通値に戻ります。「立ち絵と合わせる」で共通値も調整できます。'));
            form.append(box);
        }
        section('本体・文字（px）',[...baseKeys,...(g.cry||g.comic?[]:g.outline==='round'?['cornerX','cornerY']:g.outline==='cloud'?['lobes','swell']:g.outline==='puff'?['swell']:[])]);
        if(g.cry)form.append(el('small','嬌声はしっぽ無し。輪郭は判定行で指定します。'));
        else if(g.tail)section('台詞のしっぽ（px）',['length','tip','upper','lower','curve']);
        else if(g.speech)form.append(el('small','ちぎり紙はしっぽなし。楕円・角丸またはハートで付けられます。'));
        else{
            const add=button('＋ 丸を追加',()=>{
                const dots=[...g.dots,{x:24,y:-20,radius:5}];
                write({dots:dots.map((d,i)=>({...d,delay:Math.round(100*i/dots.length)}))});refresh();
            });
            add.disabled=g.dots.length>=5;form.append(add);
            g.dots.forEach((d,i)=>{
                section('思考の丸 '+(i+1),['x','y','radius','aspect','delay'],i)
                    .append(button('この丸を削除',()=>{write({dots:g.dots.filter((_,j)=>j!==i)});refresh();}));
            });
        }
        const ownLength=g.speech?'length':'dots';
        const resetLength=button(g.speech?'しっぽの長さを共通値に戻す':'丸の配置を共通値に戻す',()=>{
            const v={...current()};delete v[ownLength];patches[id()]=v;refresh();
        });
        resetLength.dataset.resetLength=ownLength;
        if(!g.cry&&(!g.speech||g.tail))form.append(resetLength);
        const colors=section('色の上書き',[]);
        for(const [key,name] of [['fill','背景'],['edge','縁'],['ink','文字']]){
            const label=el('label',name,'cv-line'),input=el('input');
            input.type='color';input.value=current()[key]??'#ffffff';
            input.oninput=()=>{write({[key]:input.value});draw();sync();};
            label.append(input,button('元の色',()=>{const v={...current()};delete v[key];patches[id()]=v;refresh();}));
            colors.append(label);
        }
        sync();
    }
    function guide(){
        if(!guides.checked)return;
        const active=drag?.point??hover;
        const p=active&&points.find(b=>b.label===active.label&&b.dot===active.dot);
        if(p){
            const descriptions=[];
            for(const [key,dx,dy] of p.axes){
                const val=read(key,p.dot),[lo,hi]=limits(key,p.dot);
                descriptions.push(names[key]+' '+(+val.toFixed(1))+'（'+lo+' ～ '+hi+'）');
                ctx.lineWidth=1;ctx.strokeStyle='#fff';ctx.beginPath();
                for(const bound of [lo,hi]){
                    const x=key==='width'?projectedAxis(g,key,bound):p.x+(bound-val)*dx;
                    const y=key==='height'?projectedAxis(g,key,bound):p.y+(bound-val)*dy;
                    ctx.moveTo(p.x,p.y);ctx.lineTo(x,y);
                    ctx.fillStyle='#ed4747';ctx.fillRect(x-2,y-2,4,4);
                }
                ctx.stroke();
            }
            status.textContent=descriptions.join('　');
        }else status.textContent='制御点をドラッグ。白線が可動範囲、赤い端点が設定限界です。';
        for(const b of points){
            ctx.beginPath();ctx.arc(b.x,b.y,b===p?4.8:3.6,0,Math.PI*2);
            ctx.fillStyle=b===p?'#ffab41':b.dot>=0?'#ff86bc':'#67ffe8';ctx.fill();
            ctx.lineWidth=1;ctx.strokeStyle='#151426';ctx.stroke();
        }
    }
    function draw(animate=false){
        cancelAnimationFrame(raf);
        if(!art||disposed)return;
        ctx.setTransform(2,0,0,2,0,0);
        const speech=mode==='speech';
        const scene=together.checked&&placement;
        const right=scene?.right??580;
        const make=(c,cache,frame)=>shapePreview(art,c,cache,style,mode,text.value,ui,current(),right,frame,{previewSeed,vertical:vertical.checked,cry:level.value,link:join.checked?second.value:undefined});
        const painter=make(ctx,layers);
        board=art.reactionSurface(412,painter.geometry.stageHeight);
        if(canvas.width!==board.width*2)canvas.width=board.width*2;
        if(canvas.height!==board.height*2)canvas.height=board.height*2;
        ctx.setTransform(2,0,0,2,board.left*2,board.top*2);
        let live,game;
        if(scene){
            game=screen.getContext('2d');
            game.setTransform(1.5,0,0,1.5,0,0);
            live=make(game,sceneLayers??=art.reactionLayers(),{...ui,right,enemyLeft:scene.enemyLeft,bottom:scene.top-ui.cardGap,boundary:scene.boundary,mouth:scene.mouth});
            details.textContent=metrics(scene,live)+'　／　下の制御点で追尾前の形を調整';
        }
        g=painter.geometry;points=shapeHandles(g);
        range.textContent=(g.cry?cryNames[g.cry]:speech?'台詞':'思考')+' · '+reactionStyles[style]+' / '+((g.cry||g.comic)?'漫画枠':outlines[g.outline])+'　余白は元の形からの増減。範囲は本文の長さに応じて変わります。';
        rows.textContent=g.rows.join('\n');
        const start=performance.now(),end=painter.duration+550;
        function tick(now){
            if(disposed)return;
            const t=animate?now-start:painter.duration;
            if(live){
                game.save();
                game.clearRect(0,0,scene.screen.width,scene.screen.height);
                drawPlacement(game,scene,live,borders.checked);
                if(live.placement.scale&&t>live.wait)live.draw(Math.min(t,live.duration),Math.max(0,t-end));
                game.restore();
            }
            ctx.clearRect(-board.left,-board.top,board.width,board.height);
            if(t>painter.wait)painter.draw(Math.min(t,painter.duration),Math.max(0,t-end));
            if(!animate){if(!guides.checked)status.textContent='完成見本';guide();}
            else if(t<end+painter.exitMs)raf=requestAnimationFrame(tick);
            else draw();
        }
        tick(start);
    }
    function point(e){
        const r=canvas.getBoundingClientRect();
        return {x:(e.clientX-r.left)*board.width/r.width-board.left,y:(e.clientY-r.top)*board.height/r.height-board.top};
    }
    function closest(pt){
        let best=9,selected;
        for(const p of points){
            const dist=Math.hypot(pt.x-p.x,pt.y-p.y);
            if(dist<best){best=dist;selected=p;}
        }
        return selected;
    }
    canvas.onpointerdown=e=>{
        if(!guides.checked||e.button!==0||drag||!g)return;
        const pt=point(e),p=closest(pt);
        if(!p)return;
        canvas.setPointerCapture(e.pointerId);
        drag={point:p,geometry:g,pt,id:e.pointerId,values:p.axes.map(([key])=>read(key,p.dot)),before:structuredClone(current())};
        draw();
    };
    canvas.onpointermove=e=>{
        if(!guides.checked||!board)return;
        const pt=point(e);
        if(!drag){
            const p=closest(pt);
            if(p!==hover){hover=p;canvas.style.cursor=p?'grab':'';draw();hover=closest(pt);}
            return;
        }
        if(drag.id!==e.pointerId)return;
        const {point:p,pt:from,values}=drag,patch={};
        p.axes.forEach(([key,dx,dy],i)=>{
            const v=values[i]+(dx?(pt.x-from.x)/dx:(pt.y-from.y)/dy);
            patch[key]=key==='width'||key==='height'?sizeAt(drag.geometry,key,dx?pt.x-from.x:pt.y-from.y):clamp(Math.round(v),limits(key,p.dot));
        });
        write(patch,p.dot);draw();sync();
    };
    canvas.onpointerleave=()=>{if(!drag&&hover){hover=null;draw();}};
    canvas.onlostpointercapture=()=>{drag=hover=null;draw();};
    canvas.onpointercancel=()=>{if(drag){patches[id()]=drag.before;refresh();}};
    text.oninput=()=>{draw();sync();};text.onchange=()=>o.rememberPreview();
    guides.onchange=()=>draw();
    assets.then(module=>{
        if(disposed)return;
        art=module;layers=art.reactionLayers();refresh();
    }).catch(e=>{status.textContent='形状を読み込めません。'+e.message;});
    return {position:location,update:refresh,dispose(){disposed=true;cancelAnimationFrame(raf);}};
}
