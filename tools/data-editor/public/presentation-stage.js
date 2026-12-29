import {el,button,picture,mix,box,text} from './presentation-canvas.js';
import {portraitStage,conversationStage,tacticsStage} from './presentation-extras.js';
import { relicGrid, settingsBounds } from '../../../src/models/relicLayout.mjs';
import {entranceSchedule,entranceProgress} from '/shared/battlePresentation.js';
import {cardHoverPose} from '/shared/cardHover.js';
import {bindPresentation} from '/data/ui';
import {handPreviewRects,portraitGameRect} from './portrait-preview.js';
import {literal,portraitValues,spriteValues} from './sprite-values.js';
import {drawBackground,frameSetting} from '../../../src/models/backgroundFrame.mjs';
import {hex,clamp,ratio,actionStarts,promptBrightness,holdProgress,tintMs,pct} from './presentation-values.js';

export function clock(o,canvas,scene){
    const controls=el('div','','studio-clock'),seek=el('input'),speed=el('select'),out=el('output'),note=el('small');
    const ctx=canvas.getContext('2d');
    let elapsed=0,last=0,frame,playing=false;
    const total=()=>Math.max(0,Math.ceil(scene.duration?.()||0));
    let stopAudio;
    const silence=()=>{stopAudio?.();stopAudio=undefined;};
    const schedule=()=>{silence();stopAudio=scene.audio?.(elapsed,Number(speed.value));};
    const pause=(ended=false)=>{if(!ended)silence();playing=false;cancelAnimationFrame(frame);play.textContent='▶ 再生';};
    const paint=()=>{
        const length=total();
        elapsed=Math.min(elapsed,length);
        seek.max=length;seek.value=elapsed;out.textContent=Math.round(elapsed)+' / '+length+' ms';
        controls.hidden=!length;
        if(!length&&playing)pause();
        ctx.save();
        try{
            ctx.clearRect(0,0,canvas.width,canvas.height);
            const description=scene.draw(elapsed);
            if(note.textContent!==description)note.textContent=description??'';
        }catch(e){pause();note.textContent='設定を確認してください。'+e.message;}
        finally{ctx.restore();}
    };
    const tick=now=>{
        elapsed+=Math.max(0,now-last)*Number(speed.value);last=now;
        paint();
        if(elapsed>=total()){
            if(playing&&loop.checked&&total()>0){elapsed=0;schedule();frame=requestAnimationFrame(tick);}
            else pause(true);
        }
        else if(playing)frame=requestAnimationFrame(tick);
    };
    const start=()=>{
        if(!o.alive())return;
        cancelAnimationFrame(frame);last=performance.now();
        playing=true;schedule();play.textContent='Ⅱ 停止';paint();
        if(playing)frame=requestAnimationFrame(tick);
    };
    const play=button('▶ 再生',()=>{if(playing)return pause();if(elapsed>=total())elapsed=0;start();});
    seek.type='range';seek.min=0;seek.step=1;seek.setAttribute('aria-label','確認位置（ms）');
    seek.oninput=()=>{pause();elapsed=seek.valueAsNumber;paint();};
    for(const value of [1,.5,.25])speed.add(new Option(value+'倍速',value));
    speed.onchange=()=>{if(playing)schedule();};
    speed.setAttribute('aria-label','再生速度');
    const loop=el('input'),label=el('label','繰り返す','cv-line');
    loop.type='checkbox';label.append(loop);
    controls.append(play,button('最初から',()=>{elapsed=0;start();}),speed,label,seek,out);
    o.view.append(controls,note);
    o.handlers.push(()=>{paint();if(playing && scene.audio)schedule();});
    o.cleanup.push(()=>pause());
    if(total())start();else paint();
    return ()=>{elapsed=0;start();};
}
export async function stage(o,entranceState){
    const {group,view,config:c}=o;
    const layout=await o.api('portrait-preview');
    if(!o.alive())return;
    const canvas=el('canvas','','studio-canvas'),ctx=canvas.getContext('2d');
    canvas.width=layout.width;canvas.height=layout.height;
    const controls=el('div','','cv-line');
    view.append(controls,canvas);
    let replay=()=>{};
    function choices(names,initial=0){
        let choice=initial;
        const buttons=names.map((name,i)=>button(name,()=>{choice=i;mark();replay();}));
        const mark=()=>buttons.forEach((b,i)=>b.classList.toggle('primary',i===choice));
        mark();controls.append(...buttons);
        const read=()=>choice;
        read.select=i=>{if(buttons[i]&&i!==choice)buttons[i].onclick();};
        return read;
    }
    function slider(title,min,max,initial){
        const label=el('label',title,'studio-slider'),input=el('input'),value=el('output',initial);
        input.type='range';input.min=min;input.max=max;input.value=initial;
        input.oninput=()=>{value.textContent=input.value;o.update();};
        label.append(input,value);view.append(label);return ()=>input.valueAsNumber;
    }
    const related=key=>key===group?c:literal(o.model.declarations.find(d=>d.name===key)?.node);
    const bgName='background/'+layout.backgrounds.fallback;
    const needBody=['EP_HEART_EFFECT','PORTRAIT_SIGIL_EFFECT','BLOCK_PRESENTATION','PLAYER_PORTRAIT_FLASH','BATTLE_ENTRANCE'].includes(group);
    const needEnemy=['EP_HEART_EFFECT','PORTRAIT_IDLE_MOTION','BATTLE_ENTRANCE','BATTLE_ACTION_TIMING','ENEMY_INTENT_TEXT','ENEMY_INTENT_COLORS','CARD_HOVER'].includes(group);
    const needCard=['CARD_TACTICS_UI','CARD_HOVER','CARD_INSPECTION'].includes(group);
    const [bg,body,portraits,enemyModel,art]=await Promise.all([
        picture(bgName),needBody&&picture('character/Succubus_normal_idle_1.png'),needBody&&o.readModel('characterPortraits'),
        needEnemy&&o.readModel('enemySprites'),needCard&&picture('card/strike_normal.png')
    ]);
    if(!o.alive())return;
    const sheet=enemyModel&&spriteValues(enemyModel.declarations.find(d=>d.name==='ENEMY_SPRITES')?.node.entries?.find(e=>e.key==='grunt')?.node,enemyModel);
    const enemy=sheet?.source&&await picture(sheet.source);
    if(!o.alive())return;
    const W=canvas.width,H=canvas.height,mid=W/2;
    const base=document.createElement('canvas');base.width=W;base.height=H;
    const baseCtx=base.getContext('2d');
    if(bg)drawBackground(baseCtx,bg,frameSetting(layout.framing,bgName),0,0,W,H);
    baseCtx.fillStyle='#0c121ccc';baseCtx.fillRect(0,0,W,H);
    const background=()=>ctx.drawImage(base,0,0);
    const placement=body&&portraitGameRect(body,portraitValues('Succubus_normal_idle_1',portraits),layout);
    const actor=(x,y,p=1)=>{
        ctx.save();ctx.translate(x,y);ctx.scale(Math.cos(p*2*Math.PI),1);ctx.globalAlpha=p;
        if(body)ctx.drawImage(body,-placement.width/2,-placement.height/2,placement.width,placement.height);
        else box(ctx,-90,-200,180,400,'#bf849f',80);
        ctx.restore();
    };
    function foe(x,y,p=1){
        const size=sheet?.displayWidth??230;
        ctx.save();ctx.beginPath();ctx.rect(x-size/2,y+size*(.5-p),size,size*p);ctx.clip();
        if(enemy)ctx.drawImage(enemy,0,0,sheet.frameWidth,sheet.frameHeight,x-size/2,y-size/2,size,size);
        else box(ctx,x-size*.25,y-size*.45,size*.5,size*.9,'#899fbc',30);
        ctx.restore();
    }
    function card(x,y,s=1,angle=0){
        ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.scale(s,s);
        box(ctx,-80,-116,160,232,'#efd1d2');box(ctx,-73,-108,146,125,'#a0697e');
        if(art)ctx.drawImage(art,-73,-108,146,125);
        text(ctx,'ストライク',0,42,19,'#342432',true);text(ctx,'対象に6ダメージ。',0,80,15,'#342432');
        ctx.restore();
    }
    let scene;
    const preview={o,body,placement,portraits,ctx,layout,controls,background,foe,card,choices,slider,related,restart:()=>replay()};
    if(group==='CRAYON_ANIMATION'){
        scene=await (await import('./effect-preview.js')).crayonStage(preview);
    }else if(group==='ENCOUNTER_RULES'){
        scene=await (await import('./encounter-preview.js')).encounterStage(preview);
    }else if(['ICON_APPEARANCE','EP_HEART_EFFECT','PORTRAIT_SIGIL_EFFECT'].includes(group)){
        scene=await (await import('./effect-preview.js')).effectStage(preview);
    }else if(['PLAYER_PORTRAIT_HOVER','PLAYER_PORTRAIT_RENDERING','PORTRAIT_IDLE_MOTION'].includes(group)){
        scene=await portraitStage(preview);
        if(!o.alive())return;
    }else if(group==='CARD_TACTICS_UI')scene=tacticsStage(preview);
    else if(group.startsWith('CONVERSATION_')||group==='NOVEL_AUTO')scene=conversationStage(preview);
    else if(group==='BATTLE_ENTRANCE'){
        const counts=[...new Set([1,2,3,...Object.keys(c.enemyOrder).map(Number)])].filter(n=>n>0&&n<=12);
        const count=choices(counts.map(n=>n+'体'),Math.max(0,counts.indexOf(entranceState.count)));
        const schedule=()=>entranceSchedule(counts[count()],c);
        scene={duration:()=>Math.max(c.playerDuration,...schedule().map(e=>e.delay+e.duration)),draw(t){
            background();entranceState.count=counts[count()];const steps=schedule(),space=850/steps.length;
            actor(214,340,entranceProgress(t,c.playerDuration));
            for(const e of steps){
                const x=405+space*(.5+e.index);
                foe(x,365,entranceProgress(t,e.duration,e.delay));
                text(ctx,(e.index+1)+'番',x,570,28);
            }
            return '登場開始　'+steps.map(e=>(e.index+1)+'番 '+Math.round(e.delay)+'ms').join(' → ');
        }};
    }else if(group==='BATTLE_ACTION_TIMING'){
        const samples=[1,2,3].map((n,i)=>slider(n+'体目の動作例（ms）',0,3000,[350,1350,600][i]));
        const steps=()=>actionStarts(c.minStartIntervalMs,samples.map(read=>read()));
        const total=()=>{const last=steps().at(-1);return last.start+last.duration;};
        scene={duration:total,draw(t){
            background();const list=steps(),scale=1120/Math.max(1,total());
            list.forEach(({start,duration,wait},i)=>{
                const active=t>=start&&t<start+duration;
                ctx.globalAlpha=active?1:.45;foe(240+400*i,200);ctx.globalAlpha=1;
                const y=405+i*80;
                text(ctx,(i+1)+'番',44,y,21);
                box(ctx,85+start*scale,y-18,duration*scale,36,'#66c2ad');
                if(i<2)box(ctx,85+(start+duration)*scale,y-18,wait*scale,36,'#9a7744');
            });
            box(ctx,85+t*scale,365,3,235,'white');
            return '緑は動作、黄は待機。次の敵までの待機は '+list.slice(0,2).map(e=>e.wait+'ms').join('、')+'。動作時間は試作用です。';
        }};
    }else if(group==='END_TURN_PROMPT'){
        canvas.height=420;
        scene={duration:()=>c.cycleDuration*2,draw(t){
            background();const v=promptBrightness(t,c);
            for(const [x,k,title] of [[335,1,'通常'],[945,v,'使用可能な手札なし']]){
                text(ctx,title,x,92,32);box(ctx,x-204,165,408,123,'rgb('+[236,133,66].map(n=>Math.round(n*k))+')',16);
                text(ctx,'End Turn',x,227,56,'white',true);
            }
            return '現在の明るさ '+pct(v)+' ／ 2周期分。文字の明るさは変わりません。';
        }};
    }else if(group.startsWith('ENEMY_INTENT_')){
        const colors=related('ENEMY_INTENT_COLORS'),sizes=related('ENEMY_INTENT_TEXT');
        const hp=slider('ダメージ',0,100,5),ep=slider('快感値',0,100,6);
        const ownHp=slider('敵自身のダメージ',0,100,3),ownEp=slider('敵自身の快感値',0,100,10);
        const bold=choices(['通常値','補正あり']);
        canvas.height=455;
        scene={draw(){
            background();ctx.save();ctx.translate(mid,100);
            const parts=[];
            const add=(value,key,color='#f8fafc',modified=false)=>parts.push([String(value),sizes[key],color,modified]);
            add('攻撃 ','fontSize');
            function totals(h,e,self){
                if(h)add(h,self?'selfHpFontSize':'numberFontSize',colors.hpDamage,!self&&bold());
                if(h&&e)add(' / ','separatorFontSize');
                if(e)add('+'+e,self?'selfEpFontSize':'epFontSize',colors.epDamage,!self&&bold());
            }
            totals(hp(),ep(),false);
            if(ownHp()||ownEp()){
                add(parts.length>1?' (':'(','bracketFontSize');add('self ','selfLabelFontSize');
                totals(ownHp(),ownEp(),true);add(')','bracketFontSize');
            }
            const widths=parts.map(([v,s,,b])=>{ctx.font=(b?'bold ':'')+s+'px sans-serif';return ctx.measureText(v).width;});
            const width=widths.reduce((a,b)=>a+b,0);
            const height=Math.max(38,...parts.map(p=>p[1]+12));
            const zoom=Math.min(2,(canvas.width-10)/(width+48),180/height);
            ctx.scale(zoom,zoom);
            box(ctx,-width/2-24,-height/2,width+48,height,'#182130');
            let x=-width/2;
            parts.forEach(([v,s,color,b],i)=>{text(ctx,v,x+widths[i]/2,0,s,color,b);x+=widths[i];});
            ctx.restore();foe(mid,307);
            return '表示倍率 '+zoom.toFixed(2)+'倍。値を0にするとその項目を省略します。敵タブで各行動を確認できます。';
        }};
    }else if(group==='TUTORIAL_TIP_PRESENTATION'){
        const fast=choices(['通常','早送り例 ×3']);
        const fade=()=>c.fadeInDuration/(fast()?3:1);
        scene={duration:()=>Math.max(fade(),c.inputLockDuration)+300,draw(t){
            background();box(ctx,90,310,1100,90,'#536885');ctx.fillStyle='rgba(0,0,0,'+(.7*ratio(t,fade()))+')';ctx.fillRect(0,0,W,H);
            box(ctx,380,265,520,136,'#fcefd5');text(ctx,'チュートリアル',mid,335,33,'#282433',true);
            const ready=t>=c.inputLockDuration;text(ctx,ready?'次へ進めます':'入力待ち',mid,515,30,ready?'#9fffd0':'#ddd');
            return '暗転完了 '+Math.round(fade())+'ms ／ 入力解禁 '+c.inputLockDuration+'ms。早送りでも入力待ちは一定です。';
        }};
    }else if(group.endsWith('HUD_LAYOUT')){
        const status=related('PLAYER_STATUS_HUD_LAYOUT'),relic=related('RELIC_HUD_LAYOUT'),g=related('ICON_HUD_LAYOUT');
        const ns=slider('状態異常の数',1,48,13),nr=slider('レリックの数',1,80,25);
        scene={draw(){
            background();
            const columns=Math.max(1,Math.floor(g.statusColumns));
            const grid=relicGrid(relic,g.gap),s=settingsBounds,left=s.x-s.width/2;
            box(ctx,left,s.y-s.height/2,s.width,s.height,'#41536b');
            text(ctx,'設定',s.x,s.y,16);
            ctx.fillStyle='#9fe0ce33';ctx.fillRect(left-relic.iconSize,0,relic.iconSize,s.y+s.height/2);
            for(let i=0;i<nr();i++){
                const offset=grid.offset(i),x=relic.x+offset.x,y=relic.y+offset.y,size=Math.max(1,relic.iconSize);
                box(ctx,x-size/2,y-size/2,size,size,'#9b7747',4);text(ctx,i+1,x,y,size*.55);
            }
            for(const [item,n,cols,color] of [[status,ns(),columns,'#ad6386'],[{x:810,y:310,iconSize:g.enemyStatusSize},Math.min(ns(),12),columns,'#536d9e']]){
                const size=Math.max(1,item.iconSize);
                for(let i=0;i<n;i++){
                    const x=item.x+(i%cols)*(size+g.gap),y=item.y+Math.floor(i/cols)*(size+g.statusRowGap);
                    box(ctx,x-size/2,y-size/2,size,size,color,4);text(ctx,i+1,x,y,size*.55);
                }
            }
            const spare=left-relic.x-grid.offset(Math.min(nr(),grid.columns)-1).x-relic.iconSize/2;
            return 'レリックは1行 '+grid.columns+' 個まで ／ 設定ボタンとの間隔 '+spare+'px。緑は空ける幅、ピンクと青は味方と敵の状態です。'+(spare<relic.iconSize?' 開始位置を左へ移してください。':'');
        }};
    }else if(group==='CARD_HOVER'){
        const level=choices(['小','中','大'],1),count=slider('手札枚数',1,15,8);
        let from=0,to=1;
        canvas.onwheel=e=>{e.preventDefault();const next=clamp((level()+(e.deltaY<0?1:-1))/2)*2;controls.children[next].click();};
        scene={duration:()=>c.resizeDuration,draw(t){
            background();bindPresentation(group,c);
            if(to!==level()){from=to;to=level();}
            const poses=handPreviewRects(layout,count()),index=Math.floor(count()/2),pose=poses[index];
            const at=i=>cardHoverPose(pose.x,count(),i,layout.hand.height);
            const a=at(from),b=at(to),p=ratio(t,c.resizeDuration),q=p-1;
            const k=b.scale>a.scale?1+q*q*((c.overshoot+1)*q+c.overshoot):1-q*q;
            foe(805,170);ctx.globalAlpha=clamp(c.nonTargetAlpha);foe(1080,170);ctx.globalAlpha=1;
            poses.forEach(({x,y,angle},i)=>{if(i!==index)card(x,y,1,angle);});
            card(mix(a.x,b.x,k),mix(a.y,b.y,k),mix(a.scale,b.scale,k));
            return 'ホイールで段階を変更。右の敵は対象外。拡大後の下端Y '+Math.round(b.y+b.scale*116)+' ／ 左寄せ '+(pose.x-b.x).toFixed(1)+'px';
        }};
    }else if(group==='CARD_INSPECTION'){
        const mode=choices(['手札の長押し','一覧の詳細']);
        scene={duration:()=>mode()?0:c.openMs+500,draw(t){
            background();
            if(mode()){for(let i=0;i<12;i++)card(105+(i%6)*138,150+Math.floor(i/6)*220,.74);card(c.detailX,c.detailY,c.detailScale);return '一覧の右側に拡大版を表示';}
            card(mid,555);
            const p=holdProgress(t,c);
            if(p>=1){ctx.fillStyle='rgba(8,13,22,'+clamp(c.shadeAlpha)+')';ctx.fillRect(0,0,W,H);card(mid,H/2,c.holdScale);}
            else if(p>0){
                const ring=(x,y,width,color,alpha)=>{
                    ctx.globalAlpha=clamp(alpha);ctx.beginPath();ctx.arc(x,y,Math.max(0,c.progressRadius),-Math.PI/2,Math.PI*(2*p-.5));
                    ctx.strokeStyle=hex(color);ctx.lineWidth=width;ctx.stroke();
                };
                const s=c.progressShadow;ctx.save();ctx.filter='blur('+s.blur+'px)';
                ring(mid+s.offsetX,480+s.offsetY,c.progressWidth+s.spread*2,s.color,s.alpha);ctx.restore();
                ring(mid,480,c.progressWidth,c.progressColor,c.progressAlpha);
            }
            return c.progressStartMs>=c.openMs?'進捗開始を拡大までの時間より短くしてください。':p===1?'拡大中':p?'円の進捗 '+pct(p):'短押しで使用できる時間';
        }};
    }else if(group==='RIBBON_HUD'){
        const [draw,motion]=await Promise.all([import('/shared/ribbonDrawing.js'),import('/shared/ribbonMotion')]);
        if(!o.alive())return;
        scene=gauges({ctx,c,draw,motion,layout,choices,slider,background,o});
    }else{
        scene=portraitScene({ctx,c,group,choices,slider,body,placement,background});
    }
    if(!o.alive())return;
    view.append(el('small','動作見本 · 試作用のボタンやスライダーは保存されません。配置・文字・素材は一部簡略表示です。'));
    replay=clock(o,canvas,scene);
}

function gauges({ctx:screen,c,draw,motion,layout,choices,slider,background,o}){
    const index=k=>({blockDuration:6,blockBreakDuration:6,firstEjection:2,betweenEjections:2,tremor:7,tremorPeriod:7,resetDuration:7,flashDip:7,rise:7,enemyPulses:2,enemyEjection:2,enemyReleaseDuration:2,epResidue:3,playerDrain:4,epRim:5})[k]??0;
    const mode=choices(['待機','快感値の上昇','敵の放出','液跡の変化','溢れる雫','黒枠の雫','ブロック破壊','上限到達・点滅'],index(o.entry));
    o.showGauge=key=>{if(mode()!==index(key))mode.select(index(key));};
    let stamp,pattern,outlets,rim;
    const freshEffects=()=>{
        let seed=312;
        const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
        pattern=document.createElement('canvas').getContext('2d');
        outlets=motion.createPlayerOverflow(random);
        rim=motion.stainRim(undefined,outlets,w,floor()/100,0,true,random);
    };
    const hp=slider('HP（%）',0,100,68),ep=slider('快感値（%）',0,100,63),floor=slider('下限（%）',0,100,16);
    const bpm=slider('待機時のBPM',30,210,72),intensity=slider('指標',0,100,68),block=slider('ブロック（最大HP 100）',0,200,120);
    const {width:w,height:h}=layout.hp;
    const surface=document.createElement('canvas'),ctx=surface.getContext('2d');
    const factor=Math.min(3,900/w);
    return {duration:()=>[120000/bpm(),1000,c.enemyReleaseDuration*(1-(c.enemyPulses[0]?.start||0)),2*c.epResidue.fadeMs+600,c.playerDrain.minDuration,c.epRim.appearMs+850+c.epRim.fallMs,c.blockDuration+c.blockBreakDuration,2000+c.epFlex.resetDuration][mode()],draw(ms){
        background();
        const res=Math.max(1,c.resolution);
        if(res>6||c.fps<1)return '試写範囲は内部解像度6倍以下、更新頻度1以上です。';
        const t=ms>=this.duration()?ms:Math.floor(ms*c.fps/1000)*1000/c.fps;
        const width=Math.ceil((w+100)*res),height=Math.ceil(260*res);
        if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height;}
        ctx.setTransform(res,0,0,res,45*res,0);
        ctx.clearRect(-45,0,w+100,260);
        ctx.scale(1/factor,1/factor);
        const description=paint(t);
        screen.drawImage(surface,145-45*factor,0,width*factor/res,height*factor/res);
        return description+'　'+res+'倍 / '+c.fps+' fps';
    }};
    function paint(t){
        if(c.enemyEjection.streamCount>1000||c.enemyEjection.dropletCount>1000)return 'プレビューでは本数と雫の数をそれぞれ1000以下にしてください。';
        bindPresentation('RIBBON_HUD',c);
        if(mode()>=3&&mode()<=5){
            const r=c.epResidue,drain=c.playerDrain,edge=c.epRim;
            if(!(r.dropSpacing>=1&&r.fadeMs>0&&edge.appearMs>0&&edge.fallMs>0&&edge.travel[1]>0&&drain.minDuration>0&&drain.outletCount>=1&&drain.outletCount<=100&&drain.radius[0]>0&&drain.radius[1]>0))return '時間・雫の大きさと間隔は正の値、本数は1～100にしてください。';
            const key=JSON.stringify([r.dropSpacing,r.flareChance,edge,drain,floor()]);
            if(stamp!==key){freshEffects();stamp=key;}
        }
        const release=mode()===2?motion.enemyRelease(t):null;
        const idle=mode()===0?motion.idleCompression({bpm:bpm(),intensity:intensity(),elapsed:t})*(t<60000/bpm()?1:1-c.epFlex.idleVariation):0;
        const pulling=t-c.epRim.appearMs-350;
        const peak=mode()===7;
        const bend=peak?(t<480?motion.riseBend(t/480):t<1200?motion.riseBend((t-480)/720,{duration:720,extra:600,pass:200}):
            t<2000?motion.flashBend(1-.65*Math.sin(Math.PI*((t-1200)%160)/160),2):(1-ratio(t-2000,c.epFlex.resetDuration))**2):mode()===5?(pulling<0?-clamp(1+pulling/350):1-clamp(pulling/500)):mode()===4?0.7:release?motion.ejectionBend(t):mode()===1?motion.damageBend(t/1000,9):-idle;
        const lower=release?0:floor()/100;
        const base=release?release.value:mix(Math.max(ep()/100,lower),1,mode()===1?t/1000:0);
        const value=base+(idle&&base>lower?Math.min((1-base)*.5,c.epFlex.idleSpread*clamp(idle/c.epFlex.idleMax)/w):0);
        const breaking=mode()===6;
        const amount=block()*(breaking?1-Math.sin(ratio(t,c.blockDuration)*Math.PI/2):1);
        const fracture=breaking?clamp((t-c.blockDuration)/Math.max(1,c.blockBreakDuration)):0;
        for(const [n,v] of [[0,hp()/100],[1,.22]]){
            ctx.save();ctx.translate(0,119+n*167);ctx.scale(factor,factor);
            draw.ribbon(ctx,w,h,v,v<1/3?c.lowHpColors:c.hpColors,t/1000);
            const colors=n?c.retainedBlockColors:c.blockColors;
            if(block()){
                for(let i=0;i<Math.ceil(amount/100);i++){
                    const width=w*clamp(amount/100-i);
                    ctx.fillStyle=draw.gradient(ctx,0,0,width,c.blockRowHeight,colors);
                    ctx.fillRect(0,c.blockTopOffset+i*(c.blockRowHeight+c.blockRowGap),width,c.blockRowHeight);
                }
                ctx.globalAlpha=1-fracture;
                if(fracture>0)for(const side of [-1,1]){
                    ctx.save();ctx.translate(c.shieldOffsetX+side*fracture*10,h/2+fracture*5);ctx.rotate(side*fracture*.3);
                    ctx.beginPath();ctx.rect(side<0?-20:0,-20,20,40);ctx.clip();draw.shield(ctx,0,0,colors);ctx.restore();
                } else draw.shield(ctx,c.shieldOffsetX,h/2,colors);
                text(ctx,Math.round(amount),c.shieldOffsetX,h/2,12,n?c.retainedBlockTextColor:c.blockTextColor,true);
            }
            ctx.restore();text(ctx,n?'低HP・維持ブロック':'HP・通常ブロック',150,119+n*167-13-c.nameGap*factor,26);
        }
        text(ctx,release?'敵の快感値':'快感値・下限',130,433,26);
        ctx.translate(0,491);ctx.scale(factor,factor);
        let trace;
        if(mode()===3||mode()===5){
            const r=c.epResidue,age=clamp((t-300)/(2*r.fadeMs))*2;
            const alpha=age<1?mix(r.fresh,r.faded,age):mix(r.faded,r.faint,age-1);
            trace={wet:0,bands:[{end:1,age:2,from:alpha,to:alpha}],fade:1,rim:mode()===5?rim:undefined};
        }
        draw.ribbon(ctx,w,h,peak?(t<1200?mix(base,1,Math.min(t/550,.93)+.07*clamp((t-1130)/70)):t<2000?1:lower):mode()===4?1:value,c.epColors,t/1000,true,!!release,1,bend,trace,pattern);
        if(release)draw.enemyEjection(ctx,0,0,w,h,release.pulses,true);
        else{draw.reserve(ctx,w,h,lower,bend);draw.reserveMarker(ctx,w,h,lower,bend);}
        if(mode()===3)return '直後 → 2段階目 → 最も薄い状態。ターンの待ち時間を省略して再生します。';
        if(mode()===4){
            draw.playerDrain(ctx,0,0,w,h,t/c.playerDrain.minDuration,lower,true,outlets,bend);
            return '最低時間で再生します。快感値下限よりも右側に雫が出ます。';
        }
        if(mode()===5){
            const state=pulling<0?rim:{...rim,release:{duration:500,outward:1,pan:1}};
            draw.paintRimDrops(ctx,w,h,bend,state,pulling<0?t:pulling,Math.max(0,-bend));
            return '黒枠への出現 → 収縮 → 中央へ移動・落下。移動時間は見本用の500msです。';
        }
        if(peak)return '上昇 → 抵抗 → 5回点滅 → 下限へ。上昇・点滅の時間は見本です。';
        if(breaking)return '残量 '+Math.round(amount)+' ／ 盾の破壊 '+pct(fracture);
        return '快感値 '+pct(base)+' ／ 待機は最大振幅と最大減衰を交互に比較。';
    }
}
function portraitScene({ctx,c,group,choices,slider,body,placement,background}){
    const block=group==='BLOCK_PRESENTATION';
    const mode=choices(block?['獲得','完全防御','破壊']:['被ダメージ','絶頂']);
    const cycle=block?null:slider('絶頂の周期例（ms）',40,500,160);
    const count=block?null:slider('絶頂の点滅回数',1,10,5);
    const period=()=>Math.max(1,mode()?cycle():c.damageCycleDuration);
    const layer=document.createElement('canvas');layer.width=860;layer.height=720;
    const fg=layer.getContext('2d');
    const photo=document.createElement('canvas');photo.width=860;photo.height=720;
    const image=photo.getContext('2d');
    if(body)image.drawImage(body,430-placement.width/2,placement.y,placement.width,placement.height);
    else box(image,285,60,290,600,'#c892a9',105);
    const duration=()=>block?[c.gainDuration,Math.max(c.guardDuration,c.guardShieldDuration),c.breakLeadDuration+c.fragmentDuration][mode()]
        :period()*(mode()?count():c.damageFlashCount);
    return {duration,draw(t){
        background();
        fg.clearRect(0,0,860,720);fg.save();
        if(!block){
            fg.drawImage(photo,0,0);
            if(t<duration()&&t%period()<tintMs(c,period())){
                fg.globalCompositeOperation='multiply';fg.fillStyle=hex(mode()?c.orgasmColor:c.damageColor);
                fg.fillRect(0,0,860,720);fg.globalCompositeOperation='destination-in';fg.drawImage(photo,0,0);
            }
        }else{
            const p=ratio(t,mode()===0?c.gainDuration:c.guardDuration);
            const envelope=mode()===2?0:Math.min(1,p/.1,(1-p)/.2);
            fg.filter='grayscale('+clamp((mode()?c.guardSilver:c.gainSilver)*envelope)+')';
            fg.drawImage(photo,0,0);fg.filter='none';
            if(envelope>0){
                const slant=c.reflectionSlant,pass=(p*(mode()?1:2))%1;
                const x=860*mix(-.35,1.35+slant,pass),width=Math.max(1,860*c.reflectionWidth);
                fg.globalCompositeOperation='source-atop';fg.globalAlpha=clamp(c.reflectionStrength*envelope);
                fg.transform(1,0,slant*860/720,1,x-slant*860,0);
                const shine=fg.createLinearGradient(-width*2.4,0,width*2.4,0);
                for(const [s,a] of [[0,0],[.17,.45],[.22,0],[.5,1],[1,0]])shine.addColorStop(s,'rgba(255,255,255,'+a+')');
                fg.fillStyle=shine;fg.fillRect(-width*2.4,0,width*4.8,720);
            }
        }
        fg.restore();ctx.drawImage(layer,210,0);
        if(!block)return '1周期 '+period()+'ms ／ 着色 '+Math.round(tintMs(c,period()))+'ms。絶頂の周期と回数は試作用です。';
        if(mode()===0){
            const p=ratio(t,c.gainDuration);
            ctx.globalAlpha=Math.sin(p*Math.PI);
            const n=Math.max(0,Math.min(16,Math.floor(c.riseCount)));
            for(let i=0;i<n;i++)box(ctx,640+(i-(n-1)/2)*38,451+32*(i%2)-c.riseDistance*p,4,65,hex(c.highlight));
        }else shield(ctx,c,mode()===2,t);
        return ['反射2回と上昇光','立ち絵の反射と盾を同時に開始','亀裂から '+c.breakLeadDuration+'ms 後にダメージへ移行'][mode()]+'。金属化と破片は近似、火花と描画順は対象外。';
    }};
}
function shield(ctx,c,broken,t){
    const size=c.shieldSize;
    const points=[[0,-.88],[.9,-.68],[.8,.16],[.54,.55],[0,.96],[-.54,.55],[-.8,.16],[-.9,-.68]];
    const crack=[[.1,-.84],[-.14,-.32],[.12,-.08],[-.1,.23],[.02,.96]];
    function polygon(parts,closed=true){
        ctx.beginPath();parts.forEach(([x,y])=>ctx.lineTo(x*size,y*size));
        if(closed){
            ctx.closePath();ctx.fillStyle=hex(c.shieldFill);ctx.save();ctx.globalAlpha*=clamp(c.shieldFillAlpha);ctx.fill();ctx.restore();
        }
        ctx.strokeStyle=hex(closed?c.shieldEdge:c.highlight);ctx.lineWidth=c.edgeWidth;if(c.edgeWidth>0)ctx.stroke();
    }
    ctx.translate(640,360);
    if(broken&&t>=c.breakLeadDuration){
        const p=1-(1-ratio(t-c.breakLeadDuration,c.fragmentDuration))**3;
        for(let i=0;i<4;i++){
            const side=i%2?1:-1;
            ctx.save();ctx.translate(side*size*.65*p,(i<2?-.35:.55)*size*p);ctx.rotate(side*24*Math.PI/180*p);ctx.globalAlpha=1-p;
            const start=[6,0,4,2][i];
            polygon([points[start],points[start+1],points[(start+2)%8],crack[2]]);ctx.restore();
        }
    }else{
        const p=1-(1-ratio(t,c.guardShieldDuration))**3;
        const scale=broken?1+.06*ratio(t,c.breakLeadDuration):.82+.3*p;
        ctx.scale(scale,scale);ctx.globalAlpha=broken?1:1-p;
        polygon(points);polygon(broken?crack:[[-.38,-.45],[0,-.58],[.38,-.45]],false);
    }
}
