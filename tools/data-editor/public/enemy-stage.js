import {spriteCount,spriteTravel} from '../../../src/models/presentationMath.mjs';
import {portraitGameRect} from './portrait-preview.js';
import {portraitAnchorPositions} from './portrait-anchors.js';
import {spriteValues,literal,portraitValues} from './sprite-values.js';
import {child} from './conversation-fields.js';
import {soundClips,playClips} from './sound-library.js';

const sheet=(model,group,key)=>spriteValues(child(model.declarations.find(d=>d.name===group)?.node,key),model);
const images=new Map();
const viewScale=202/720;
function image(file){
    if(!file)return;
    if(!images.has(file)){
        const img=new Image();
        img.src='/asset?name='+encodeURIComponent(file);
        images.set(file,img.decode().then(()=>img).catch(()=>{images.delete(file);return null;}));
        if(images.size>20)images.delete(images.keys().next().value);
    }
    return images.get(file);
}
export function drawFrame(ctx,s,img,x,y,time,scale,alpha=1){
    if(!img||!s.frameWidth)return;
    const cols=Math.max(1,Math.floor(img.naturalWidth/s.frameWidth));
    const frame=Math.floor(time*(s.frameRate||10)/1000)%s.frameCount;
    const w=s.displayWidth*scale,h=s.displayHeight*scale;
    ctx.globalAlpha=alpha;
    ctx.drawImage(img,frame%cols*s.frameWidth,Math.floor(frame/cols)*s.frameHeight,s.frameWidth,s.frameHeight,x-w/2,y-h/2,w,h);
    ctx.globalAlpha=1;
}

export function stagePlacement(points,part,scales,player) {
    if(!player)return {x:460,y:100,scale:1};
    const point=part&&points[part];
    return point?{...point,scale:scales[part]??1}:{x:118,y:100,scale:1};
}
async function stagePortrait(readModel,api){
    const [poses,layout,ep]=await Promise.all([readModel('characterPortraits'),api('portrait-preview'),readModel('epPresentation')]);
    const pose=portraitValues('Succubus_normal_idle_1',poses);
    const img=await image(pose.source);
    const scale=viewScale;
    const rect=img?portraitGameRect(img,pose,layout):null;
    const {x,y}=layout.player;
    const fit=r=>({x:118+(r.x-x)*scale,y:r.y*scale,width:r.width*scale,height:r.height*scale});
    const defaults=literal(poses.declarations.find(d=>d.name==='DEFAULT_PORTRAIT_EP_POINTS')?.node);
    const points=portraitAnchorPositions(img?pose:{},defaults,rect&&fit(rect),fit({x:0,y,width:x*2,height:layout.height-y}));
    const a=points.B1,b=points.B2;
    if(a&&b)points.B=pose.epPoints?.B1&&!pose.epPoints.B2?a:pose.epPoints?.B2&&!pose.epPoints.B1?b:{x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const scales=literal(ep.declarations.find(d=>d.name==='PORTRAIT_OVERLAY_STYLE')?.node)?.partScale??{};
    return {img,rect:rect&&fit(rect),points,scales};
}
export function enemyStage(host,readModel,api){
    host.innerHTML='<canvas width="1830" height="714"></canvas><div class="cv-line"><button class="primary">▶ 演出を再生</button><button>失敗時</button><button>停止</button><label><input type="checkbox" checked> 効果音</label></div><small></small>';
    const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),note=host.querySelector('small'),sound=host.querySelector('input');
    // Draw near the native sprite resolution even when the preview is enlarged.
    ctx.scale(canvas.width/610,canvas.height/238);
    const [play,fail,stop]=host.querySelectorAll('button');
    let revision=0,request,ticket,info,rest,models,portrait;
    const playing=[],delays=[];
    function cancel(){
        revision++;cancelAnimationFrame(ticket);
        delays.splice(0).forEach(clearTimeout);playing.splice(0).forEach(fn=>fn());
        rest?.();
    }
    function display(actor,img,ms=0,dx=0){
        ctx.clearRect(0,0,610,238);ctx.textAlign='center';ctx.font='17px sans-serif';ctx.fillStyle='#a9c7e4';
        ctx.fillText('プレイヤー',118,222);ctx.fillText('行動する敵',460,222);
        if(portrait?.img){
            const r=portrait.rect;
            ctx.save();ctx.beginPath();ctx.rect(0,0,300,204);ctx.clip();
            ctx.drawImage(portrait.img,r.x,r.y,r.width,r.height);ctx.restore();
        }else{
            ctx.fillStyle='#243d54';ctx.beginPath();ctx.arc(118,68,26,0,Math.PI*2);ctx.roundRect(67,101,102,84,30);ctx.fill();
        }
        if(ms===0)for(const part of new Set(info.attacks.map(a=>a.part).filter(Boolean))){
            const p=portrait.points[part];if(!p)continue;
            ctx.beginPath();ctx.arc(p.x,p.y,9,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.stroke();
            ctx.fillStyle='#ffbdd5';ctx.fillText(part,p.x+22,p.y+6);
        }
        if(img)drawFrame(ctx,actor,img,460+dx,102,ms,viewScale);
        else ctx.fillText(info.fallback,460,105);
    }
    async function run(start,failed=false){
        cancel();const token=revision;
        models??=Promise.all([...['enemySprites','sprites','soundEffects'].map(readModel),stagePortrait(readModel,api).catch(()=>({points:{},scales:{}}))]);
        const [actors,sprites,se,pose]=await models;portrait=pose;
        if(token!==revision)return;
        let actor=sheet(actors,'ENEMY_SPRITES',info.sprite);
        if(!actor.source)actor=sheet(actors,'ENEMY_SPRITES',info.fallback);
        const img=await image(actor.source);
        if(token!==revision)return;
        rest=()=>display(actor,img);rest();
        const defs=literal(sprites.declarations.find(d=>d.name==='DAMAGE_SPRITE_EFFECTS').node);
        const tracks=[],layers=[];
        function cue(take,at){
            if(!take)return;
            if(take.choices)take=take.choices[Math.floor(Math.random()*take.choices.length)];
            for(let layer of [take].flat()){
                if(typeof layer==='string')layer={sound:layer};
                layers.push({...layer,at:at+(layer.delayMs??0)});
            }
        }
        cue(failed?info.failure:info.sound,0);
        let at=0;
        for(const a of failed?[]:info.attacks){
            const fx=defs[a.type];if(!fx?.spriteIds?.length)continue;
            const {x,y,scale}=stagePlacement(portrait.points,a.part,portrait.scales,a.target==='player');
            cue(a.sound,at);
            const count=spriteCount(fx,a.amount);
            const ids=fx.uniqueSprites?[...new Set(fx.spriteIds)]:fx.spriteIds;
            let length=0;
            for(let i=0;i<count;i++){
                const pick=Math.floor(Math.random()*ids.length);
                const s=sheet(sprites,'EFFECT_SPRITES',fx.uniqueSprites?ids.splice(pick,1)[0]:ids[pick]);
                if(!s.source)continue;
                const ms=1000*s.frameCount*(1+Math.max(0,s.repeat??0))/s.frameRate;
                const end=ms+(fx.finish?.duration??0);
                length=Math.max(length,end);
                const size=scale*viewScale;
                const travel=fx.motion?spriteTravel(fx.motion,s.displayWidth,Math.random()*2*Math.PI,size):{x:0,y:0};
                tracks.push({s,at,ms,end,fx,scale:size,travel,x:x+(Math.random()-.5)*2*(fx.scatter?.x??0)*size,
                    y:y+(Math.random()-.5)*2*(fx.scatter?.y??0)*size});
            }
            at+=length;
        }
        note.textContent=(img?'':'敵画像なし · ')+(tracks.length?'攻撃素材 '+[...new Set(info.attacks.map(a=>a.type))].join(' / '):'攻撃素材なし')+(layers.length?'　♪ '+layers.map(l=>l.sound).join(' + '):'');
        for(const part of new Set(info.attacks.map(a=>a.part).filter(Boolean))){
            note.textContent+='　ダメージ演出 '+part+(portrait.points[part]?' · '+Math.round((portrait.scales[part]??1)*100)+'%':'（位置を取得できません）');
        }
        if(!start)return;
        const [imgs,clips]=await Promise.all([Promise.all(tracks.map(t=>image(t.s.source))),
            sound.checked?soundClips(layers.map(l=>l.sound),se):[]]);
        if(token!==revision)return;
        for(const [i,clip] of clips.entries()){
            if(clip.error){note.textContent+=' '+clip.error;continue;}
            const l=layers[i];
            delays.push(setTimeout(()=>{if(revision===token&&sound.checked)playing.push(playClips([clip],0,1,l.durationMs,l.gain??1));},l.at));
        }
        const t0=performance.now();
        function tick(t){
            if(token!==revision)return;
            const time=Math.max(0,t-t0);
            display(actor,img,time,0);
            tracks.forEach(({at,s,end,ms,x,y,fx,scale,travel},i)=>{
                const age=time-at;
                if(age<0||age>=end)return;
                const fade=fx.finish?Math.min(1,(end-age)/fx.finish.duration):1;
                const p=fx.motion?Math.sin(Math.min(1,age/fx.motion.duration)*Math.PI/2):0;
                drawFrame(ctx,s,imgs[i],x+p*travel.x,y+p*travel.y,Math.min(ms-.01,age),
                    scale*(1+(1-fade)*((fx.finish?.scaleMultiplier??1)-1)),(fade+(1-fade)*(fx.finish?.alpha??0))*fx.alpha);
            });
            if(time<Math.max(1350,at))ticket=requestAnimationFrame(tick);else rest();
        }
        ticket=requestAnimationFrame(tick);
    }
    function launch(start,failed){run(start,failed).catch(e=>note.textContent=e.message);}
    play.onclick=()=>launch(true);fail.onclick=()=>launch(true,true);stop.onclick=cancel;
    sound.onchange=()=>{if(!sound.checked)cancel();};
    play.disabled=true;fail.hidden=true;
    return {update(next){
        const key=JSON.stringify([next.sprite,next.selected,next.attacks,next.sound,next.failure]);
        info=next;fail.hidden=next.success==null;play.disabled=false;
        if(request!==key){request=key;launch(false);}
    },dispose(){cancel();rest=null;}};
}
