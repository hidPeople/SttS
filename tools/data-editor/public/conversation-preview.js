import { backgroundTransitionSettings, backgroundShakeY, backgroundTransitionFrame, backgroundRevealRadius } from '/shared/conversationTransition.js';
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
        if (cache.size > 4) cache.delete(cache.keys().next().value);
    }
    return cache.get(file);
}

export function createPreview(host, state, style, eventId, context, before, page, dimMs) {
    host.innerHTML = `<div class="cv-line"><strong>演出プレビュー</strong><span data-mode></span>
      <label><input type="checkbox" data-text> 本文</label></div>
      <canvas width="1280" height="720" aria-label="会話の背景切り替え"></canvas>
      <div class="cv-line cv-play"><button data-play class="primary">▶ 最初から</button><button data-pause>一時停止</button>
      <label><input type="checkbox" data-loop> 繰り返す</label>
      <select data-speed aria-label="再生速度"><option value="1">等速</option><option value="0.5">½ 速</option><option value="0.25">¼ 速</option></select></div>
      <div class="cv-line"><input type="range" min="0" step="1" data-time aria-label="再生位置"><output></output></div>
      <div class="cv-tracks"></div><div class="cv-note" role="status">画像を読み込み中…</div>`;
    const get = sel=>host.querySelector(sel), canvas=get('canvas'), ctx=canvas.getContext('2d');
    const scrub=get('[data-time]'), pause=get('[data-pause]'), play=get('[data-play]'), loop=get('[data-loop]'), speed=get('[data-speed]'), show=get('[data-text]');
    loop.checked=state.loop; speed.value=state.speed; show.checked=state.text;
    const note=get('.cv-note');
    let dead=false, ticket=0, running=false, position=0, total=0, options, prev, next, portrait, rect;
    const dimFrom=before?.backgroundDim ?? 0;
    const hasDim=()=>!!before && dimFrom !== (page.backgroundDim??0);
    function layer(ctx, info, y, width=W) {
        if (!info) return;
        const {img,r}=info;
        const sy=Math.min(img.naturalHeight-r.height,Math.max(0,r.y-y*r.height/H));
        ctx.drawImage(img,r.x,sy,r.width,r.height,0,0,width,H);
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
        const p=duration?Math.min(1,position/duration):1;
        const y=shakeDurationMs?backgroundShakeY((position-shakeStartMs)/shakeDurationMs,style):0;
        ctx.fillStyle='#0b111b';ctx.fillRect(0,0,W,H);
        if (p===1) layer(ctx,next,y);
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
        } else if (type==='pageTurn') {
            const edge=W*Math.cos(p*Math.PI/2);
            layer(ctx,next,y);layer(ctx,prev,y,edge);
            ctx.globalAlpha=Math.sin(p*Math.PI)*style.pageFoldAlpha;
            ctx.fillStyle='#000';ctx.fillRect(Math.max(0,edge-style.pageFoldWidth),0,Math.min(edge,style.pageFoldWidth),H);ctx.globalAlpha=1;
        } else {
            const f=backgroundTransitionFrame(type,p,style);
            layer(ctx,f.swapped?next:prev,y);
            if(type==='blink') {
                const h=H*f.alpha/2; ctx.fillStyle='#000';ctx.fillRect(0,0,W,h);ctx.fillRect(0,H-h,W,h);
            } else shade(f.alpha,type==='flash'?'white':'black');
        }
        const t=hasDim() && dimMs ? Math.min(1,position/dimMs):1;
        shade(dimFrom*(1-t)+(page.backgroundDim??0)*t);
        if (portrait && rect) ctx.drawImage(portrait,rect.x,rect.y,rect.width,rect.height);
        if (show.checked && (options.showText || position>=options.totalDuration)) {
            ctx.fillStyle='rgba(27,36,51,.92)';ctx.fillRect(60,514,1160,178);
            ctx.fillStyle=({quote:'#ffe2ec',user:'#dcecff'})[page.speaker]??'#f2eee7';
            drawText(page.text[state.lang]);
        }
    }
    let radial;
    function stop() {
        cancelAnimationFrame(ticket);running=false;pause.textContent='続きから';
    }
    function start(from=0) {
        stop(); if(!total || dead) return;
        paint(from); running=true;pause.textContent='一時停止';
        let last=performance.now(), hold=0;
        function tick(now) {
            if(dead || !running) return;
            const dt=Math.max(0,now-last);last=now;
            if (position<total) paint(position+dt*Number(speed.value));
            else if(!loop.checked) return stop();
            else if((hold+=dt)>=400) {hold=0;paint(0);}
            ticket=requestAnimationFrame(tick);
        }
        ticket=requestAnimationFrame(tick);
    }
    function update(replay=false) {
        if(!ready || dead) return;
        const oldTotal=total, end=position===oldTotal, wasRunning=running;
        options=backgroundTransitionSettings(transitionFor(before,page),style);
        const room=info=>info && info.r.height<info.img.naturalHeight-.001;
        const transitionEnd=room(next)?options.totalDuration:options.duration;
        options.totalDuration=transitionEnd;
        total=Math.max(transitionEnd,hasDim()?dimMs:0);
        get('[data-mode]').textContent=transitions[options.type];
        scrub.max=total;
        play.disabled=pause.disabled=scrub.disabled=!total;
        const tracks=get('.cv-tracks');tracks.replaceChildren();
        function track(label,start,duration) {
            if(!duration || !total)return;
            const row=document.createElement('div'), bar=document.createElement('i');
            row.textContent=label+'　'+start+' – '+(start+duration)+' ms';
            bar.style.left=100*start/total+'%';bar.style.width=100*duration/total+'%';
            row.append(bar);tracks.append(row);
        }
        track(transitions[options.type],0,options.duration);
        if(room(next)) track('上下振動',options.shakeStartMs,options.shakeDurationMs);
        if(hasDim())track('暗さ',0,dimMs);
        const messages=[];
        if(before?.background && page.background)messages.push(before.background.split('/').at(-1)+' → '+page.background.split('/').at(-1));
        if(!before?.background || !page.background) messages.push('前後の背景が揃うページで切り替えを再生できます。');
        if(options.shakeDurationMs && !room(next))messages.push('切り替え先に上下の余白がありません。背景・スチルの切り取り設定を確認してください。');
        if(before?.background&&!prev || page.background&&!next || page.portrait&&!portrait) messages.push('読み込めない画像があります。');
        note.textContent=messages.join(' ')+'　本文・立ち絵は目安です。煙と音声は再生しません。';
        if(!total)stop();
        if(total && (replay || !oldTotal && loop.checked) && !wasRunning) start();
        else paint(end?total:position);
    }
    let ready=false;
    play.disabled=pause.disabled=scrub.disabled=true;
    play.onclick=()=>start();
    pause.onclick=()=>running?stop():start(position>=total?0:position);
    scrub.oninput=()=>{stop();paint(+scrub.value);};
    loop.onchange=()=>{state.loop=loop.checked;if(loop.checked&&!running)start();};
    speed.onchange=()=>state.speed=speed.value;
    show.onchange=()=>{state.text=show.checked;paint(position);};
    async function load() {
        const id=page.portrait?.replace(/\.png$/i,'');
        const [config,oldImg,newImg,actor,model]=await Promise.all([context.config,image(before?.background),image(page.background),
            image(id && 'character/'+id+'.png'),id && context.portraits()]);
        if(dead)return;
        function info(img,file) {
            if(img)return {img,r:sourceRect(img.naturalWidth,img.naturalHeight,frameSetting(config.framing,file,'conversation:'+eventId))};
        }
        prev=info(oldImg,before?.background);next=info(newImg,page.background);
        portrait=actor;
        if(actor) rect=portraitGameRect(actor,portraitValues(id,model),{...config,player:{...config.player,x:145}});
        ready=true;update(state.loop);
    }
    load().catch(error=>{if(!dead)note.textContent=error.message;});
    return {update,redraw:()=>paint(position),dispose(){dead=true;stop();}};
}
