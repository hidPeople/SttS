import { editableTracks } from './timeline.js';
import { playClips, soundClips, conversationSounds } from './sound-library.js';
import { faintFrame, rewindFrame, rewindCue, pageTiming, pageFrame, paintPulse, smogFade, smogScale, smogLayout, backgroundTransitionSettings, conversationMotion, jaggedWipe, wakeWipe, backgroundTransitionFrame, backgroundRevealRadius } from '/shared/conversationTransition.js';
import { frameSetting, sourceRect } from '../../../src/models/backgroundFrame.mjs';
import { portraitGameRect } from './portrait-preview.js';
import { portraitValues } from './sprite-values.js';
import { transitionFor, transitions } from './conversation-fields.js';

const W=1280, H=720;
const cache = new Map();
function image(file) {
    if (!file) return;
    if (!cache.has(file)) {
        const img = new Image();
        img.src = '/asset?name='+encodeURIComponent(file);
        const pending = img.decode().then(()=>img).catch(()=>{cache.delete(file);return null;});
        cache.set(file,pending);
        if (cache.size > 8) cache.delete(cache.keys().next().value);
    }
    return cache.get(file);
}

export function createPreview(host, state, style, eventId, context, before, page, dimMs, autoplay=false) {
    host.innerHTML = `<div class="cv-line"><strong>演出プレビュー</strong><span data-mode></span>
      <label><input type="checkbox" data-se> 効果音</label><label><input type="checkbox" data-voice> ボイス</label><label><input type="checkbox" data-text> 本文</label></div>
      <canvas width="1280" height="720" aria-label="会話の背景切り替え"></canvas>
      <div class="cv-line cv-play"><button data-play class="primary">▶ 最初から</button><button data-pause>一時停止</button>
      <label><input type="checkbox" data-loop> 繰り返す</label>
      <select data-speed aria-label="再生速度"><option value="1">等速</option><option value="0.5">½ 速</option><option value="0.25">¼ 速</option></select></div>
      <div class="cv-line"><input type="range" min="0" step="1" data-time aria-label="再生位置"><output></output></div>
      <small>横棒をドラッグして開始位置を変更。前後の端に吸着します。Alt で吸着解除。</small>
      <div class="cv-tracks"></div><div class="cv-note" role="status">画像を読み込み中…</div>`;
    const get = sel=>host.querySelector(sel), canvas=get('canvas'), ctx=canvas.getContext('2d');
    const scrub=get('[data-time]'), pause=get('[data-pause]'), play=get('[data-play]'), loop=get('[data-loop]'), speed=get('[data-speed]'), show=get('[data-text]');
    loop.checked=state.loop; speed.value=state.speed; show.checked=state.text;
    const note=get('.cv-note');
    let dead=false, ticket=0, running=false, position=0, total=0, options, prev, next, portrait, rect;
    let layout=smogLayout;
    const seed=Math.floor(Math.random()*0x7fffffff);
    let flash={}, fx, shiftX=0, transitionBlur=0, hands=[], loadingHands=false, tinted, tintKey;
    const motionTarget=page.pageMotion?.target??(page.portrait?'portrait':'background');
    const tintTarget=page.pageFlash?.target??(page.portrait?'portrait':'background');
    function clockAssets(){
        if(loadingHands)return;
        loadingHands=true;
        Promise.all(['minute','hour'].map(kind=>image('ui/Clock_'+kind+'.png'))).then(imgs=>{
            hands=imgs;if(!dead&&options?.type==='rewind')paint(position);
        });
    }
    function clock(frame){
        hands.forEach((hand,i)=>{
            if(!hand||frame.opacity<=0)return;
            const height=H*.6,w=height*hand.naturalWidth/hand.naturalHeight;
            ctx.save();ctx.translate(W/2,H/2);ctx.rotate(frame.angle/(i?12:1));ctx.globalAlpha=frame.opacity;
            ctx.drawImage(hand,-w/2,-height*.8,w,height);ctx.restore();
        });
    }
    function actorImage(){
        if(tintTarget==='background'||fx.color==null)return portrait;
        if(tintKey===fx.color)return tinted;
        tintKey=fx.color;
        tinted=document.createElement('canvas');
        tinted.width=Math.ceil(rect.width);tinted.height=Math.ceil(rect.height);
        const c=tinted.getContext('2d');
        c.drawImage(portrait,0,0,tinted.width,tinted.height);
        c.globalCompositeOperation='multiply';c.fillStyle='#'+fx.color.toString(16).padStart(6,'0');
        c.fillRect(0,0,tinted.width,tinted.height);
        c.globalCompositeOperation='destination-in';c.drawImage(portrait,0,0,tinted.width,tinted.height);
        return tinted;
    }
    let lastLimit=page.seDurationMs;
    let fog=[], smokeImages=[], clips=[], silence, battle;
    const audio=get('[data-se]');
    let voices,continuing=autoplay;
    const voice=get('[data-voice]');
    voice.checked=state.voice??true;
    function syncVoice(){
        if(voice.checked)voices?.sync(position,Number(speed.value),msg=>{note.textContent=msg;});
    }
    voice.onchange=()=>{state.voice=voice.checked;if(!voice.checked)context.voices?.stop();else if(running)syncVoice();};
    audio.checked=state.se??true;
    const entering=page.smog&&!before?.smog, leaving=!page.smog&&before?.smog;
    const clipTime=c=>Math.min(c.ms??0,page.seDurationMs??Infinity);
    let synced={files:[],hearts:[],clock:[]}, rewind, lastBeat=-1, lastSchedule;
    const beating=new Map();
    let stopClock;
    function stopAudio(){
        silence?.();silence=undefined;
        stopClock?.();stopClock=undefined;
        for(const {stop} of beating.values())stop();
        beating.clear();lastBeat=-1;
    }
    function syncBeat(){
        const pulse=fx?.pulse;
        if(!pulse || !audio.checked || !synced.hearts.length || pulse.index===lastBeat)return;
        lastBeat=pulse.index;
        const clip=synced.hearts.find(c=>c.file===pulse.file);
        if(!clip?.buffer)return;
        for(const [i,source] of beating)if(source.end<=position)beating.delete(i);
        const stop=playClips([clip],pulse.offset*pulse.rate,Number(speed.value)*pulse.rate);
        beating.set(lastBeat,{stop,end:position-pulse.offset+clip.ms/pulse.rate});
    }
    function sound() {
        stopAudio();
        if(audio.checked && rewind && synced.clock.length)
            stopClock=playClips(synced.clock,(position-rewind.delay)*rewind.rate,Number(speed.value)*rewind.rate);
        syncBeat();
        if(clips.length && audio.checked)silence=playClips(clips,position,Number(speed.value),page.seDurationMs);
    }
    audio.onchange=()=>{state.se=audio.checked;if(running)sound();};
    const dimFrom=before?.backgroundDim ?? 0;
    const hasDim=()=>!!before && dimFrom !== (page.backgroundDim??0);
    function layer(ctx, info, y, width=W) {
        if (!info) return;
        const {img,r}=info;
        const room=img.naturalHeight-r.height;
        const pageY=motionTarget==='portrait'?0:fx.y/fx.scale;
        const sy=Math.min(room,Math.max(0,r.y-(y+pageY)*r.height/H));
        const blur=fx.blur+transitionBlur;
        const dx=shiftX+(motionTarget==='portrait'?0:fx.x/fx.scale),dy=room>0?0:pageY;
        ctx.save();
        if(blur>.02)ctx.filter='blur('+blur+'px)';
        ctx.drawImage(img,r.x,sy,r.width,r.height,dx,dy,width,H);
        if(fx.color!=null&&tintTarget!=='portrait'){
            ctx.filter='none';ctx.globalCompositeOperation='multiply';
            ctx.fillStyle='#'+fx.color.toString(16).padStart(6,'0');ctx.fillRect(dx,dy,width,H);
        }
        ctx.restore();
    }
    function shade(alpha,color='#000') {
        ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,alpha));ctx.fillStyle=color;ctx.fillRect(0,0,W,H);ctx.restore();
    }
    // Line breaking is independent of playback time; avoid measuring the same text on every tick.
    let cachedText, lines=[];
    function drawText(text) {
        ctx.font='26px "Yu Gothic UI", sans-serif';
        if(cachedText!==text){
            cachedText=text;lines=[];
            let line='';
            for(const c of text){
                if(c==='\n'||ctx.measureText(line+c).width>1070) {
                    lines.push(line);line='';
                    if(lines.length===4)break;
                }
                if(c!=='\n')line+=c;
            }
            if(lines.length<4)lines.push(line);
        }
        lines.forEach((line,row)=>ctx.fillText(line,101,559+row*37));
    }
    function paint(ms) {
        if (!options || dead) return;
        position=Math.max(0,Math.min(ms,total));
        scrub.value=position;
        get('output').textContent=Math.round(position)+' / '+Math.round(total)+' ms';
        const {type,duration,shakeDurationMs,shakeStartMs,originX,originY,feather}=options;
        const {p,x,y,edge,foldAlpha}=conversationMotion(options,position,page.backgroundTransition?.shakePattern,W,style);
        ctx.fillStyle='#0b111b';ctx.fillRect(0,0,W,H);
        fx=pageFrame(page,position,flash,seed,synced.files);
        shiftX=x;transitionBlur=0;
        ctx.save();
        if(fx.scale!==1||fx.jitter){
            ctx.translate((1-fx.scale)*W/2+fx.jitter,(1-fx.scale)*H/2-fx.jitter);
            ctx.scale(fx.scale,fx.scale);
        }
        if (p===1) layer(ctx,next,y);
        else if(type==='cut')layer(ctx,prev,y);
        else if(type==='faint'){
            const f=faintFrame(p);transitionBlur=f.blur;
            layer(ctx,f.swapped?next:prev,y);shade(f.dark);
        }else if(type==='rewind'){
            const f=rewindFrame(p);
            layer(ctx,next,y);
            if(f.sweep<1){
                ctx.save();ctx.beginPath();ctx.moveTo(W/2,H/2);
                ctx.arc(W/2,H/2,W,-Math.PI/2,1.5*Math.PI+f.angle);
                ctx.closePath();ctx.clip();
                transitionBlur=4.5*f.dim;layer(ctx,prev,y);shade(.26*f.dim);
                ctx.restore();
            }
            clock(f);
        }
        else if (type==='crossfade') {
            layer(ctx,next,y);ctx.globalAlpha=1-p;layer(ctx,prev,y);ctx.globalAlpha=1;
        } else if (type==='radial') {
            layer(ctx,prev,y);
            if (p>0) {
                const x=W*originX, cy=H*originY, radius=backgroundRevealRadius(W,H,originX,originY,feather)*p;
                if(!radial){radial=document.createElement('canvas');radial.width=W;radial.height=H;}
                const mask=radial.getContext('2d');
                mask.clearRect(0,0,W,H);layer(mask,next,y);
                const g=mask.createRadialGradient(x,cy,0,x,cy,radius);
                g.addColorStop(1-feather,'black');g.addColorStop(1,'transparent');
                mask.globalCompositeOperation='destination-in';mask.fillStyle=g;mask.fillRect(0,0,W,H);
                mask.globalCompositeOperation='source-over';ctx.drawImage(radial,0,0);
            }
        } else if(type==='jaggedPan'){
            layer(ctx,next,y);
            ctx.save();ctx.beginPath();
            for(const point of jaggedWipe(p,W,H,style))ctx.lineTo(point.x,point.y);
            ctx.closePath();ctx.clip();layer(ctx,prev,y);ctx.restore();
        } else if(type==='wake'){
            const frame=wakeWipe(p,H,style);
            layer(ctx,frame.swapped?next:prev,y);
            if(!frame.swapped)shade(frame.alpha);
            else {
                ctx.fillStyle='#000';
                if(frame.edge>0)ctx.fillRect(0,0,W,frame.edge);
                if(frame.width>0){
                    const g=ctx.createLinearGradient(0,frame.edge,0,frame.edge+frame.width);
                    g.addColorStop(0,'black');g.addColorStop(1,'transparent');
                    ctx.fillStyle=g;ctx.fillRect(0,frame.edge,W,frame.width);
                }
            }
        } else if (type==='pageTurn') {
            layer(ctx,next,y);layer(ctx,prev,y,edge);
            ctx.globalAlpha=foldAlpha;
            ctx.fillStyle='#000';ctx.fillRect(Math.max(0,edge-style.pageFoldWidth),0,Math.min(edge,style.pageFoldWidth),H);ctx.globalAlpha=1;
        } else {
            const f=backgroundTransitionFrame(type,p,style);
            layer(ctx,f.swapped?next:prev,y);
            if(type==='blink') {
                const h=H*f.alpha/2; ctx.fillStyle='#000';ctx.fillRect(0,0,W,h);ctx.fillRect(0,H-h,W,h);
            } else shade(f.alpha,type==='flash'?'white':'black');
        }
        ctx.restore();
        const t=hasDim() && dimMs ? Math.min(1,Math.max(0,position-(page.backgroundDimDelayMs??0))/dimMs):1;
        shade(dimFrom*(1-t)+(page.backgroundDim??0)*t);
        if (portrait && rect){
            const dx=motionTarget==='background'?0:fx.x,dy=motionTarget==='background'?0:fx.y;
            ctx.drawImage(actorImage(),(rect.x-W/2)*fx.scale+W/2+fx.jitter+dx,
                (rect.y-H/2)*fx.scale+H/2-fx.jitter+dy,rect.width*fx.scale,rect.height*fx.scale);
        }
        if(fx.power && page.heartbeat?.vignette!=='none'){
            ctx.save();ctx.globalAlpha=.8*fx.power;paintPulse(ctx,W,H,page.heartbeat.vignette??'dark');ctx.restore();
        }
        fog.forEach((layer,i)=>drawSmokeLayer(ctx,smokeImages[i],layer,position,entering,leaving));
        if (show.checked && position>=(options.textDelayMs??(options.showText?0:options.totalDuration))) {
            ctx.fillStyle='rgba(27,36,51,.92)';ctx.fillRect(60,514,1160,178);
            ctx.fillStyle=({quote:'#ffe2ec',user:'#dcecff'})[page.speaker]??'#f2eee7';
            drawText(page.text[state.lang]);
        }
    }
    let radial;
    function stop(carry=false) {
        if(carry && running && voices && voice.checked)voices.carry(position);
        else if(!carry)context.voices?.stop();
        stopAudio();cancelAnimationFrame(ticket);running=false;pause.textContent='続きから';
    }
    let started=false;
    function start(from=0) {
        context.voices?.silence();
        stop(continuing);continuing=false; if(!total || dead) return;
        if(!from&&started&&voices?.reroll?.())update();
        started=true;
        paint(from); sound();syncVoice();running=true;pause.textContent='一時停止';
        let last=performance.now(), hold=0;
        function tick(now) {
            if(dead || !running) return;
            const dt=Math.max(0,now-last);last=now;
            if (position<total) {paint(position+dt*Number(speed.value));syncBeat();syncVoice();}
            else if(!loop.checked) return stop();
            else if((hold+=dt)>=400) {hold=0;context.voices?.stop();if(voices?.reroll?.())update();paint(0);sound();syncVoice();}
            ticket=requestAnimationFrame(tick);
        }
        ticket=requestAnimationFrame(tick);
    }
    function update(replay=false) {
        if(!ready || dead) return;
        const oldTotal=total, end=position===oldTotal, wasRunning=running;
        options=backgroundTransitionSettings(transitionFor(before,page,battle),style);
        const room=info=>info && info.r.height<info.img.naturalHeight-.001;
        const horizontal=page.backgroundTransition?.shakePattern==='horizontal';
        const transitionEnd=room(next)||horizontal?options.totalDuration:(options.delayMs??0)+options.duration;
        if(options.type==='rewind')clockAssets();
        rewind=prev && next && rewindCue(page.backgroundTransition,options);
        const clockTime=c=>Math.round(((c.delayMs??0)+Math.min(c.ms??0,c.durationMs??Infinity))/rewind.rate);
        const clockEnd=rewind ? rewind.delay+Math.max(0,...synced.clock.map(clockTime)) : 0;
        voice.disabled=!voices;
        audio.disabled=!(clips.length || synced.hearts.length || rewind && synced.clock.length);
        const schedule=[rewind?.delay,rewind?.rate,page.heartbeat?.cycleMs,page.heartbeat?.count,page.heartbeat?.delayMs].join('/');
        const timing=pageTiming(page,flash);
        const extras=[];
        if(page.heartbeat)extras.push(['鼓動',page.heartbeat.delayMs??0,timing.pulse||timing.beatMs*3,!timing.pulse,'heartbeat']);
        if(page.pageFlash)extras.push(['点滅',page.pageFlash.delayMs??0,timing.flash,false,'pageFlash']);
        if(page.pageMotion)extras.push(['動き',page.pageMotion.delayMs??0,timing.motion||3200,!timing.motion,'pageMotion']);
        options.totalDuration=transitionEnd;
        if(smokeImages.length)fog=layout(entering?page.smogSettings:{...context.previousSmoke,
            ...(leaving?Object.fromEntries(Object.entries(page.smogSettings??{}).filter(([k])=>k.startsWith('exit'))):{})});
        const smokeTimes=fog.map(l=>entering?[l.delay,Math.max(l.fadeMs,l.shrinkMs+l.expandMs)]:leaving?[l.exitDelay,l.exitFadeMs]:[0,0]);
        const cues=voices?.cues??[];
        const voiceEnd=Math.max(0,...cues.map((c,i)=>Math.min(c.at+c.duration,cues[i+1]?.at??Infinity)));
        total=Math.max(voices?.base?Math.max(5000,voiceEnd+1200):voiceEnd,transitionEnd,options.textDelayMs!=null?options.textDelayMs+350:0,clockEnd,...extras.map(([,at,ms])=>at+ms),hasDim()?(page.backgroundDimDelayMs??0)+dimMs:0,...smokeTimes.map(([a,b])=>a+b),...clips.map(c=>(c.delayMs??0)+clipTime(c)));
        get('[data-mode]').textContent=transitions[options.type];
        scrub.max=total;
        play.disabled=pause.disabled=scrub.disabled=!total;
        const tracks=get('.cv-tracks');tracks.replaceChildren();
        const rows=[],points=[];
        function track(label,start,duration,key,derived=false) {
            if(!total||duration<=0&&!key?.startsWith('voiceClips.'))return;
            const row=document.createElement('div'), bar=document.createElement('i');
            if(duration<=0)label+='（同時開始で上書き）';
            row.textContent=label+'　'+Math.round(start)+' – '+Math.round(start+duration)+' ms';
            bar.style.left=100*start/total+'%';bar.style.width=100*duration/total+'%';
            row.append(bar);tracks.append(row);
            rows.push({row,bar,label,start:Math.round(start),end:Math.round(start+duration),key,derived});
        }
        track(transitions[options.type],options.delayMs??0,options.duration,'backgroundTransition');
        if(options.textDelayMs!=null)track('本文表示',options.textDelayMs,total-options.textDelayMs,'backgroundTransition.textDelayMs');
        if(options.type==='flash'){
            style.flashFrames.forEach((f,i)=>{
                if(f.alpha===0&&style.flashFrames[i+1]?.alpha>0)
                    points.push({key:'backgroundTransition',at:Math.round((options.delayMs??0)+f.at*options.duration),label:'白フラッシュ 開始'});
            });
        }
        if(page.pageFlash){
            for(let i=1;i<Math.min(512,timing.flash/timing.cycle);i++)
                points.push({key:'pageFlash',at:(page.pageFlash.delayMs??0)+i*timing.cycle,label:'点滅 '+(i+1)+' 回目'});
        }
        extras.forEach(([label,at,ms,continuous,key])=>track(label+(continuous?'（ページ中継続）':''),at,continuous?total-at:ms,key));
        if(horizontal||room(next)) track(horizontal?'左右振動':'上下振動',options.shakeStartMs,options.shakeDurationMs,'backgroundTransition.shakeStartMs');
        if(voices?.base){
            let from=0;
            for(const c of cues){
                track('ベース',from,c.at-from,null,true);
                from=c.at+c.duration;
            }
            track('ベース',from,total-from,null,true);
        }
        cues.forEach((c,i)=>track(c.index<0?'声 継続':'声 '+(c.index+1),Math.max(0,c.at),
            Math.min(c.at+c.duration,cues[i+1]?.at??Infinity)-Math.max(0,c.at),c.index>=0?'voiceClips.'+c.index:null));
        if(hasDim())track('暗さ',page.backgroundDimDelayMs??0,dimMs,'backgroundDimDelayMs');
        smokeTimes.forEach(([a,b],i)=>track('煙 '+(fog.length-i)+(entering?' 出現':' 消去'),a,b,entering?'smogSettings.delayMs':'smogSettings.exitDelayMs'));
        clips.forEach((c,i)=>track('♪ '+c.id,c.delayMs??0,clipTime(c),'se.'+i));
        if(rewind)synced.clock.forEach(c=>track('♪ '+c.id,rewind.delay,clockTime(c),'backgroundTransition'));
        if(synced.hearts.length)track('♪ 心音',page.heartbeat.delayMs??0,timing.pulse||total-(page.heartbeat.delayMs??0),'heartbeat');
        editableTracks(tracks,rows,total,points,()=>{if(running)stop();},context.moveTime);
        const messages=[...clips,...synced.hearts,...synced.clock].map(c=>c.error).filter(Boolean);
        if(voices?.warning)messages.push(voices.warning);
        if(voices?.invalid)messages.push('音源または区間が見つかりません。再選択してください。');
        if(smokeImages.some(x=>!x))messages.push('煙の画像が読み込めません。');
        if(battle)messages.push('戦闘背景 '+battle.file+'（本編では敵・立ち絵を含む戦闘画面全体に適用）');
        if(before?.background && page.background)messages.push(before.background.split('/').at(-1)+' → '+page.background.split('/').at(-1));
        if(!battle && (!before?.background || !page.background)) messages.push('前後の背景が揃うページで切り替えを再生できます。');
        if(options.shakeDurationMs && !horizontal && !room(next))messages.push('切り替え先に上下の余白がありません。背景・スチルの切り取り設定を確認してください。');
        if(before?.background&&!prev || page.background&&!next || page.portrait&&!portrait) messages.push('読み込めない画像があります。');
        note.textContent=messages.join(' ')+'　本文・立ち絵は目安です。BGMは対象外です。';
        if(!total)stop();

        if(total && (replay || !oldTotal && loop.checked) && !wasRunning) start();
        else paint(end?total:position);
        if(total && wasRunning && (lastLimit!==page.seDurationMs||schedule!==lastSchedule))sound();
        lastLimit=page.seDurationMs;lastSchedule=schedule;
    }
    let ready=false;
    play.disabled=pause.disabled=scrub.disabled=true;
    play.onclick=()=>start();
    pause.onclick=()=>running?stop():start(position>=total?0:position);
    scrub.oninput=()=>{stop();paint(+scrub.value);};
    loop.onchange=()=>{state.loop=loop.checked;if(loop.checked&&!running)start();};
    speed.onchange=()=>{state.speed=speed.value;if(running)sound();};
    show.onchange=()=>{state.text=show.checked;paint(position);};
    async function load() {
        const id=page.portrait?.replace(/\.png$/i,'');
        if(page.pageFlash && context.flash)flash=await context.flash();
        if(context.smoke){
            const {defaults,layers}=await context.smoke;
            layout=o=>smogLayout(o,W,defaults,layers);
        }
        if(!page.background || !before?.background)battle=await context.battle?.();
        if(dead)return;
        const old=before?.background || battle?.file, current=page.background || battle?.file;
        const withClock=old && current && page.backgroundTransition?.type==='rewind' && page.backgroundTransition.rewindSound!==false;
        const modelSE=context.sounds && (page.se?.length || page.heartbeat || withClock) ? await context.sounds() : undefined;
        const [config,oldImg,newImg,actor,model,images,tracks,effects,voicePlan]=await Promise.all([context.config,image(old),image(current),
            image(id && 'character/'+id+'.png'),id && context.portraits(),
            page.smog||before?.smog?Promise.all(layout().map(l=>image(l.file))):[],
            page.se?.length?soundClips(page.se.map(s=>s.sound??s),modelSE).then(list=>list.map((c,i)=>({...c,perClip:true,delayMs:page.se[i].delayMs??0}))):[],
            modelSE && (page.heartbeat || withClock)?conversationSounds(modelSE,page.heartbeat,withClock):undefined,
            context.voices?.timeline(page,voice.checked)]);
        if(dead)return;
        voices=voicePlan;
        if(!voices||!voice.checked)context.voices?.stop();
        smokeImages=images;clips=tracks;if(effects)synced=effects;
        function info(img,file) {
            if(img)return {img,r:sourceRect(img.naturalWidth,img.naturalHeight,frameSetting(config.framing,file,battle?.file===file?'battle:'+battle.key:'conversation:'+eventId))};
        }
        prev=info(oldImg,old);next=info(newImg,current);
        portrait=actor;
        if(actor) rect=portraitGameRect(actor,portraitValues(id,model),{...config,player:{...config.player,x:145}});
        ready=true;update(autoplay||state.loop);context.afterLoad?.();
    }
    load().catch(error=>{if(!dead){context.voices?.stop();note.textContent=error.message;}});
    return {update,pause:()=>{if(running)stop();},seek(ms){stop();paint(ms);},replay:()=>start(),redraw:()=>paint(position),dispose(next=false){dead=true;stop(next&&running);}};
}

export function drawSmokeLayer(ctx,img,layer,position,entering,leaving) {
    if(!img)return;
    const {x,y,seconds,delay,fadeMs,shrinkMs,expandMs,startScale,minScale,exitDelay,exitFadeMs}=layer;
    const progress=(t,d)=>t<0?0:d?Math.min(1,t/d):1;
    const time=position-delay;
    const alpha=entering?smogFade(progress(time,fadeMs)):leaving?1-progress(position-exitDelay,exitFadeMs):1;
    if(!alpha)return;
    const factor=entering?startScale+(minScale-startScale)*smogScale(progress(time,shrinkMs))
        +(1-minScale)*smogScale(progress(time-shrinkMs,expandMs)):1;
    const scale=layer.scale*factor;
    ctx.save();ctx.translate(x,y);ctx.rotate(position/(seconds*1000)*Math.PI*2);ctx.globalAlpha=alpha;
    ctx.drawImage(img,-img.naturalWidth*scale/2,-img.naturalHeight*scale/2,img.naturalWidth*scale,img.naturalHeight*scale);
    ctx.restore();
}
