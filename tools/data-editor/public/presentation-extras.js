import {inspectionLayout,tacticSounds} from '/shared/cardTactics.js';
import {repeatVolume} from '../../../src/models/presentationMath.mjs';
import {soundTable,soundClips,playClips} from './sound-library.js';
import {el,button,picture,mix,box,text} from './presentation-canvas.js';
import {createPortraitMotion} from '/shared/portraitIdle.js';
import {child,lineText} from './conversation-fields.js';
import {portraitValues} from './sprite-values.js';
import {handPreviewRects,portraitGameRect} from './portrait-preview.js';
import {clamp,ratio,hex,autoWait,recallPose} from './presentation-values.js';

export async function portraitStage({o,ctx,layout,controls,background,foe,choices,slider,related,restart}){
    const idle=o.group==='PORTRAIT_IDLE_MOTION';
    const rendering=related('PLAYER_PORTRAIT_RENDERING'),hoverConfig=related('PLAYER_PORTRAIT_HOVER');
    const portraits=await o.readModel('characterPortraits');
    const ids=new Set(o.catalog.assets.filter(f=>f.startsWith('character/')).map(f=>f.slice(10,-4)));
    const available=o.catalog.refs.characterSprites.map(item=>item.key).filter(id=>ids.has(id));
    if(!available.length)throw Error('立ち絵がありません。');
    const slots=[];
    function picker(title,initial){
        const label=el('label',title,'cv-field'),select=el('select');
        label.append(select);controls.append(label);
        for(const id of available)select.add(new Option(id,id));
        select.value=available.includes(initial)?initial:available[0];
        const slot={select};slots.push(slot);
        slot.load=async()=>{
            const id=select.value,p=portraitValues(id,portraits);
            const image=await picture(p.source);
            if(!o.alive()||select.value!==id)return;
            slot.image=image;
            if(image)slot.rect=portraitGameRect(image,p,layout,id.includes('_Fainted'));
        };
        select.onchange=async()=>{await slot.load();if(o.alive())restart();};
    }
    picker(idle?'立ち絵':'切り替え前','Succubus_normal_idle_1');
    if(!idle)picker('切り替え後','Succubus_normal_hover_1');
    await Promise.all(slots.map(s=>s.load()));
    const display=(i,alpha,x=0,y=0)=>{
        const {image,rect}=slots[i];
        if(!image||alpha<=0)return;
        ctx.save();ctx.globalAlpha=alpha;
        if(!idle&&rendering.smoothingPixels>0)
            ctx.filter='blur('+rendering.smoothingPixels+'px)';
        ctx.drawImage(image,rect.x+x*layout.player.scale,rect.y+y*layout.player.scale,rect.width,rect.height);
        ctx.restore();
    };
    const missing=()=>slots.some(s=>!s.image);
    if(!idle){
        const hover=choices(['即時切り替え','ホバー判定を含む'],Number(o.group==='PLAYER_PORTRAIT_HOVER'));
        controls.append(button('前後を交換',async()=>{
            const [a,b]=slots.map(s=>s.select);
            [a.value,b.value]=[b.value,a.value];
            await Promise.all(slots.map(s=>s.load()));restart();
        }));
        const duration=()=>Math.max(0,rendering.transitionDuration);
        const wait=()=>hover()?Math.max(0,hoverConfig.delayMs):0;
        return {duration:()=>wait()+duration()+500,draw(t){
            background();
            const elapsed=t-250-wait(),p=elapsed<0?0:ratio(elapsed,duration());
            const before=clamp(2-2*p),after=clamp(2*p);
            display(0,before);display(1,after);
            text(ctx,t<250?'切り替え前':elapsed<0?'ホバー判定中':p<1?'切り替え中':'切り替え後',890,274,32);
            for(const [i,a] of [before,after].entries()){
                const y=340+i*54;
                text(ctx,(i?'後 ':'前 ')+Math.round(a*100)+'%',716,y,23);
                box(ctx,790,y-8,300,16,'#304257');
                if(a)box(ctx,790,y-8,a*300,16,i?'#e5a2ba':'#8cc9dd');
            }
            return missing()?'立ち絵を読み込めません。':'判定 '+wait()+'ms ／ フェード '+duration()+'ms。前後に確認用の静止を各250ms挟みます。平滑化は近似表示です。';
        }};
    }
    const c=o.config,part=choices(['呼吸のみ','接続 V','接続 A','接続 M']);
    const stacks=slider('絶頂余韻（0で無効）',0,Math.max(20,c.aftershockMaxRateStacks),0);
    const held=slider('我慢値（最大EP比 %）',0,Math.max(300,c.heldMaxRatePercent),0);
    const amplify=choices(['実際の移動量','動きを5倍に強調']);
    let seed=12345,key='',at,layer,enemy,motion;
    controls.append(button('間隔を再抽選',()=>{seed=Math.floor(Math.random()*2**32);restart();}));
    const makeLayer=()=>({x:0,y:0,active:true,setPosition(x,y){this.x=x;this.y=y;}});
    // Fixed simulation steps make seeking independent of the browser's frame rate.
    return {duration:()=>Math.min(60000,Math.max(10000,c.breathPeriodMs*2,c.accentMaxIntervalMs*2+1000)),draw(t){
        const next=JSON.stringify([c,part(),stacks(),held(),seed]);
        if(key!==next||t<at){
            key=next;at=0;layer=makeLayer();enemy=makeLayer();
            let state=seed;
            motion=createPortraitMotion(c,layer,()=> 'all',p=>p===[null,'V','A','M'][part()]?enemy:undefined,stacks,()=>{},
                ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32),{ratio:()=>held()/100,shake:()=>{}});
        }
        while(at+10<=t){motion.update(at,10);at+=10;}
        background();
        const scale=amplify()?5:1;
        display(0,1,layer.x*scale,layer.y*scale);
        if(part())foe(883+enemy.x*scale,356+enemy.y*scale,280);
        text(ctx,'移動量   X '+layer.x.toFixed(2)+'   Y '+layer.y.toFixed(2)+' px',884,580,24);
        return missing()?'立ち絵を読み込めません。':'移動量は強調前の立ち絵座標です。再生位置を戻すと同じ間隔で動きます。';
    }};
}

export function conversationStage({o,ctx,controls,related,choices,background,restart}){
    const themes=related('CONVERSATION_THEMES'),appearance=related('CONVERSATION_APPEARANCE'),auto=related('NOVEL_AUTO');
    const keys=Object.keys(themes);
    const index=o.group==='CONVERSATION_APPEARANCE'?()=>keys.indexOf(appearance.design):
        choices(keys.map(k=>lineText(child(child(o.model.declarations.find(d=>d.name==='CONVERSATION_THEMES').node,k),'name')).ja?.value??k),
            Math.max(0,keys.indexOf(o.entry??appearance.design)));
    if(o.group==='CONVERSATION_THEMES')o.followSection=i=>index.select(i);
    const input=el('textarea'),label=el('label','試し書き（保存されません）','cv-field');
    input.rows=2;input.value='この先に何が待っているのだろう……？';
    input.oninput=restart;label.append(input);controls.append(label);
    const duration=()=>autoWait(input.value,auto);
    return {duration,draw(t){
        background();
        const theme=themes[keys[index()]];
        const accent=hex(theme.accent);
        ctx.globalAlpha=clamp(appearance.backgroundOpacity);
        box(ctx,90,415,1100,220,hex(theme.surface),15);
        box(ctx,112,430,140,4,accent);ctx.globalAlpha=1;
        if(appearance.showDesignSelector)keys.forEach((key,i)=>{
            if(i===index())box(ctx,1020+i*50,428,42,34,accent);
            text(ctx,String.fromCharCode(65+i),1041+i*50,445,22,i===index()?hex(theme.surface):accent,true);
        });
        const ink=(str,x,y,k)=>{
            ctx.font='26px sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
            ctx.strokeStyle=theme.outline;ctx.lineWidth=2;ctx.strokeText(str,x,y);
            ctx.fillStyle=theme.ink[k];ctx.fillText(str,x,y);
        };
        ink('サキュバス',126,465,'quote');
        ink('――冷たい廊下に、足音が響く。',126,552,'narration');
        ink('扉を開ける',126,596,'user');
        ctx.save();ctx.beginPath();ctx.rect(122,483,1030,44);ctx.clip();
        ink(input.value.replace(/[\r\n]/g,''),126,508,'quote');ctx.restore();
        const p=ratio(t,duration());
        if(p)box(ctx,112,619,1056*p,5,hex(theme.progressColor));
        text(ctx,'自動送りまで   '+Math.max(0,(duration()-t)/1000).toFixed(2)+' 秒',640,342,30);
        return '試し書きの待ち時間 '+duration()+'ms。台詞・地の文・あなたの発言の配色見本です。背景の筆跡と文字の配置は簡略表示です。';
    }};
}

export function tacticsStage({o,ctx,layout,background,choices,slider,card,controls,restart}){
    const c=o.config,r=c.returnFromDiscard;
    const initial=o.entry==='returnFromDiscard'?1:o.entry?.startsWith('transform')?2:/^(selected|queued)/.test(o.entry)?3:0;
    const mode=choices(['山札から選択','捨て札から回収','カード変換','選択と予約'],initial);
    o.followSection=i=>mode.select([0,3,1,2][i]);
    const count=slider('選択・回収する候補の枚数',3,10,5);
    const toggle=el('input'),label=el('label','効果音を再生','cv-line'),info=el('small');
    toggle.type='checkbox';label.prepend(toggle);
    let clips,table,stop,sample;
    const preview=id=>{sample?.();sample=playClips([clips[id]],0,1,Infinity,.5);};
    const take=button('▶ 手札へ',()=>preview(tacticSounds.take)),discard=button('▶ 捨て札へ',()=>preview(tacticSounds.discard));
    controls.append(label,take,discard,info);
    take.hidden=discard.hidden=true;
    o.cleanup.push(()=>{stop?.();sample?.();});
    toggle.onchange=async()=>{
        stop?.();sample?.();
        take.hidden=discard.hidden=true;
        info.textContent='';
        if(!toggle.checked)return;
        toggle.disabled=true;
        try{
            const model=await o.readModel('soundEffects');
            table=soundTable(model);
            const sounds=await soundClips([...new Set([...Object.values(tacticSounds),'use'])],model);
            if(!o.alive())return;
            clips=Object.fromEntries(sounds.map(c=>[c.id,c]));
            info.textContent=sounds.filter(c=>c.error).map(c=>c.error).join(' ');
            take.hidden=discard.hidden=false;
            restart();
        }catch(error){toggle.checked=false;info.textContent=error.message;}
        finally{toggle.disabled=false;}
    };
    function audio(offset,rate){
        if(!toggle.checked||!clips||mode()===3)return;
        const id=[tacticSounds.reveal,tacticSounds.recall,'use'][mode()];
        let last=-Infinity;
        const events=[];
        for(let i=0;i<(mode()===2?1:count());i++){
            const delayMs=[c.revealStagger*i,r.stagger*i,c.transformOutDuration][mode()];
            const gain=repeatVolume(table[id]?.mix,(delayMs-last)/rate);
            if(gain===undefined)continue;
            events.push({...clips[id],delayMs,gain:clips[id].gain*gain});
            last=delayMs;
        }
        stop=playClips(events,offset,rate,Infinity,.5);
        return stop;
    }
    return {audio,duration:()=>[c.revealDuration+c.revealStagger*(count()-1),r.duration+r.stagger*(count()-1),
        c.transformInDuration+c.transformOutDuration,0][mode()],draw(t){
        background();
        const n=count();
        if(mode()===0){
            ctx.fillStyle='rgba(0,0,0,'+clamp(c.shadeAlpha)+')';ctx.fillRect(0,0,1280,720);
            const {slotScale:slot,slotX,candidateScale:scale,candidateX,delay}=inspectionLayout(n,2,160,c);
            const x=i=>slotX(i<2,i<2?i:i-2);
            text(ctx,'手札に加えるカード',x(.5),94,24,hex(c.takeColor));
            text(ctx,'捨て札に送るカード',x((n+1)/2),94,24,hex(c.discardColor));
            for(let i=0;i<n;i++){
                ctx.save();ctx.setLineDash([7,7]);ctx.lineWidth=2;ctx.strokeStyle=hex(i<2?c.takeColor:c.discardColor);
                ctx.strokeRect(x(i)-80*slot,218-116*slot,160*slot,232*slot);ctx.restore();
                const p=t<delay(i)?0:ratio(t-delay(i),c.revealDuration);
                ctx.globalAlpha=p;card(mix(-150,candidateX(i),p),485,scale);ctx.globalAlpha=1;
            }
            return '手札に2枚、残りは捨て札の候補。枚数が増えると表示倍率も自動で下がります。';
        }
        if(mode()===1){
            for(const [i,end] of handPreviewRects(layout,n).entries()){
                const pose=recallPose(r,end,t-i*r.stagger);
                card(pose.x,pose.y,pose.scale,pose.angle);
            }
            return '捨て札から空の手札へ '+n+' 枚を回収します。';
        }
        if(mode()===2){
            const out=t<c.transformOutDuration,p=out?Math.cos(Math.PI/2*ratio(t,c.transformOutDuration)):ratio(t-c.transformOutDuration,c.transformInDuration)-1;
            const a=out?p:1+2.70158*p**3+1.70158*p**2;
            ctx.translate(640,360);ctx.scale(mix(.04,1,a),1);ctx.globalAlpha=clamp(mix(.35,1,a));
            card(0,0,1.6);
            return (out?'変換前のカードが閉じます。':'変換後のカードが開きます。')+' 変換自体は本体では無音です。ここでは切り替わりに「カード使用」を試聴できます。';
        }
        for(const [x,color,label] of [[450,c.selectedColor,'除外を選択'],[830,c.queuedColor,'使用予約 1']]){
            ctx.save();ctx.shadowColor=hex(color);ctx.shadowBlur=32;
            ctx.globalAlpha=x===450?clamp(c.selectedAlpha):1;
            box(ctx,x-103,210,206,300,hex(color));ctx.restore();card(x,360,1.22);
            text(ctx,label,x,572,30,hex(color));
        }
        return '発光色の見本です。';
    }};
}
