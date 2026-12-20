import {reactionStyles} from './reaction-labels.js';
import {literal} from './sprite-values.js';
import {child} from './conversation-fields.js';
import {sourceValue} from './source-format.js';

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

export function shapeHandles(g){
    const {x,y,scale:s,w,h}=g;
    const points=[];
    function add(label,px,py,axes,dot=-1){
        points.push({label,x:px,y:py,axes,dot});
    }
    const body=(label,dx,dy,axes)=>add(label,x+dx*s,y+dy*s,axes);
    body('左右の余白',w,0,[['width',s,0]]);
    body('上下の余白',0,-h,[['height',0,-s]]);
    body('文字位置',g.textX,g.textY,[['textX',s,0],['textY',0,s]]);
    if(g.outline==='round')body('角の丸み',w-g.cornerX*w/200,-h+g.cornerY*h/200,[['cornerX',-s*w/200,0],['cornerY',0,s*h/200]]);
    if(['cloud','puff'].includes(g.outline))body('雲の膨らみ',-.44*w,-h-g.swell,[['swell',0,-s]]);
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
        return pose.x+(g.w+value-g.width)*pose.scale;
    }
    const pose=g.project(g.width,value);
    return pose.y-(g.h+value-g.height)*pose.scale;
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

export function shapeEditor(panel,edit,view,o,root,ui,assets,{placementPreview,drawPlacement,metrics}){
    panel.classList.add('rx-shape');
    const source=literal(root),pos=o.position??{};
    let style=pos.style??o.entry??'cloud',mode=pos.mode??'thought',disposed=false,raf,art,layers,g,points=[],drag,hover;
    const patches={},fields=new Map();
    const id=()=>style+'/'+mode;
    const current=()=>patches[id()]??source[style][mode];
    const nav=el('div','','cv-line'),variants=el('div','','cv-line'),form=el('div'),buttons=el('div','','cv-line');
    const samples=el('div','','cv-line'),text=el('textarea'),canvas=el('canvas','','rx-board'),status=el('div','','rx-help'),range=el('small'),rows=el('div','', 'rx-lines');
    const apply=button('下書きへ反映',()=>o.write(root,()=>shapeSource(root,patches)));
    const undo=button('変更を取り消す',()=>{delete patches[id()];refresh();});
    const reset=button('この種類を初期形状に戻す',()=>{patches[id()]={};refresh();});
    text.rows=2;text.value=pos.sample??examples[1];text.setAttribute('aria-label','確認する本文');
    const guides=el('input'),toggle=el('label');guides.type='checkbox';guides.checked=true;
    toggle.append(guides,' 制御点');
    for(const [i,name] of ['短文','中文','長文'].entries())samples.append(button(name,()=>{text.value=examples[i];refresh();}));
    const together=el('input'),combine=el('label'),portraits=el('div','','cv-line rx-portrait');
    const borders=el('input'),boundaryLabel=el('label'),screen=el('canvas','','rx-combined'),details=el('small');
    together.type=borders.type='checkbox';together.checked=!!pos.together;borders.checked=!!pos.borders;
    combine.append(together,' 立ち絵と合わせる');boundaryLabel.append(borders,' タッチ境界');
    portraits.append(boundaryLabel);
    samples.append(button('▶ 登場・退場',()=>draw(true)),toggle,combine);
    let placement,loading=false,sceneLayers;
    function setCombined(){
        const active=together.checked;
        panel.classList.toggle('rx-with-portrait',active);
        portraits.hidden=details.hidden=!active;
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
    together.onchange=()=>{setCombined();o.rememberPreview();};
    borders.onchange=()=>{draw();o.rememberPreview();};
    buttons.append(apply,undo,reset);
    edit.append(nav,variants,form);
    view.append(el('strong','形を調整'),samples,text,portraits,screen,details,canvas,status,range,rows,buttons,
        el('small','付け根の上下は中心線を越えず、しっぽの上下の曲線が途中で交差しないようにします。その他の赤い端点は、描画領域や文字の余白を考慮した編集上の制限です。'),
        el('small','このページで試した変更をまとめて下書きに反映します。別のページに移ると未反映の調整は破棄されます。'));
    status.textContent='描画素材を読み込んでいます…';
    canvas.width=880;canvas.height=480;
    const ctx=canvas.getContext('2d');
    const location=()=>({style,mode,sample:text.value,together:together.checked,borders:borders.checked,portrait:placement?.portrait??pos.portrait});
    setCombined();
    function dirty(){
        if(JSON.stringify(patches[id()])===JSON.stringify(source[style][mode]))delete patches[id()];
        const count=Object.keys(patches).length;
        apply.disabled=!count;apply.textContent=count?'下書きへ反映（'+count+'件）':'下書きへ反映';
        undo.disabled=!patches[id()];
        for(const b of nav.children)b.textContent=(Object.keys(patches).some(k=>k.startsWith(b.dataset.style+'/'))?'● ':'')+reactionStyles[b.dataset.style];
        for(const b of variants.children)b.textContent=(patches[style+'/'+b.dataset.mode]?'● ':'')+(b.dataset.mode==='speech'?'台詞':'思考');
    }
    function refresh(){
        if(!art||disposed)return;
        hover=drag=null;nav.replaceChildren();variants.replaceChildren();
        for(const [key,name] of Object.entries(reactionStyles)){
            const b=button(name,()=>{style=key;refresh();o.rememberPreview();},key===style);b.dataset.style=key;nav.append(b);
        }
        for(const key of ['thought','speech']){
            const b=button('',()=>{mode=key;refresh();o.rememberPreview();},mode===key);b.dataset.mode=key;variants.append(b);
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
            hint.textContent=lo+' ～ '+hi;
            hint.classList.toggle('limit',val===lo||val===hi);
        }
        dirty();
    }
    function controls(){
        form.replaceChildren();fields.clear();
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
        form.append(family);
        if(g.tail||!g.speech){
            const box=el('section'),line=el('div','','cv-line'),label=el('label'),own=el('input'),slider=el('input'),num=el('input');
            const common=clamp(ui[g.speech?'speechFollow':'thoughtFollow'],[0,100]);
            own.type='checkbox';own.checked=current().follow!=null;
            label.append(own,' 固有値');
            slider.type='range';num.type='number';num.setAttribute('aria-label','自動追尾（%）');
            slider.setAttribute('aria-label','自動追尾の重み');
            for(const control of [slider,num]){
                control.min=0;control.max=100;control.step=1;
                control.value=clamp(current().follow??common,[0,100]);
                control.oninput=()=>{
                    if(!Number.isFinite(control.valueAsNumber))return;
                    const value=clamp(Math.round(control.valueAsNumber),[0,100]);
                    own.checked=true;slider.value=value;if(control!==num)num.value=value;
                    write({follow:value});draw();dirty();
                };
            }
            num.onblur=()=>num.value=slider.value;
            own.onchange=()=>{
                const v={...current()};
                if(own.checked)v.follow=Number(slider.value);else delete v.follow;
                patches[id()]=v;refresh();
            };
            line.append(label,slider,num,el('span','%'));line.classList.add('rx-follow');
            box.append(el('strong','自動追尾　共通 '+common+'%'),line,
                el('small','0%で元の位置、100%でM方向。数値変更で固有値になり、チェックを外すと共通値に戻ります。共通値と間隔は「位置・時間・タッチ」で設定します。'));
            form.append(box);
        }
        section('本体・文字（px）',[...baseKeys,...(g.outline==='round'?['cornerX','cornerY']:g.outline==='cloud'?['lobes','swell']:g.outline==='puff'?['swell']:[])]);
        if(g.tail)section('台詞のしっぽ（px）',['length','tip','upper','lower','curve']);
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
        const make=(c,cache,frame)=>art.reactionPainter(c,art.images,style,speech,text.value||'…',ui.fontSize,ui.thoughtLeadMs,
            Math.max(1,right-ui.left-5),cache,current(),frame);
        const painter=make(ctx,layers);
        let live,game;
        if(scene){
            game=screen.getContext('2d');
            game.setTransform(1.5,0,0,1.5,0,0);
            live=make(game,sceneLayers??=art.reactionLayers(),{...ui,right,bottom:scene.top-ui.cardGap,boundary:scene.boundary,mouth:scene.mouth});
            details.textContent=metrics(scene,live)+'　／　下の制御点で追尾前の形を調整';
        }
        g=painter.geometry;points=shapeHandles(g);
        range.textContent=(speech?'台詞':'思考')+' · '+reactionStyles[style]+' / '+outlines[g.outline]+'　余白は元の形からの増減。範囲は本文の長さに応じて変わります。';
        rows.textContent=g.rows.join('\n');
        const start=performance.now(),end=painter.duration+550;
        function tick(now){
            if(disposed)return;
            const t=animate?now-start:painter.duration;
            if(live){
                game.save();
                game.clearRect(0,0,scene.screen.width,scene.screen.height);
                drawPlacement(game,scene,live,borders.checked);
                game.beginPath();game.rect(0,0,live.placement.width,240);game.clip();
                if(live.placement.scale&&t>live.wait)live.draw(Math.min(t,live.duration),Math.max(0,t-end));
                game.restore();
            }
            ctx.clearRect(0,0,440,240);
            if(t>painter.wait)painter.draw(Math.min(t,painter.duration),Math.max(0,t-end));
            if(!animate){if(!guides.checked)status.textContent='完成見本';guide();}
            else if(t<end+painter.exitMs)raf=requestAnimationFrame(tick);
            else draw();
        }
        tick(start);
    }
    function point(e){
        const r=canvas.getBoundingClientRect();
        return {x:(e.clientX-r.left)*440/r.width,y:(e.clientY-r.top)*240/r.height};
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
        if(!guides.checked)return;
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
