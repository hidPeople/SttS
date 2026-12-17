import {spriteValues,literal} from './sprite-values.js';
import {child} from './conversation-fields.js';
import {soundClips,playClips} from './sound-library.js';

const sheet=(model,group,key)=>spriteValues(child(model.declarations.find(d=>d.name===group)?.node,key),model);
const images=new Map();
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

export function enemyStage(host,readModel){
    host.innerHTML='<canvas width="610" height="238"></canvas><div class="cv-line"><button class="primary">▶ 演出を再生</button><button>失敗時</button><button>停止</button><label><input type="checkbox" checked> 効果音</label></div><small></small>';
    const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d'),note=host.querySelector('small'),sound=host.querySelector('input');
    const [play,fail,stop]=host.querySelectorAll('button');
    let revision=0,request,ticket,info,rest,models;
    const playing=[],delays=[];
    function cancel(){
        revision++;cancelAnimationFrame(ticket);
        delays.splice(0).forEach(clearTimeout);playing.splice(0).forEach(fn=>fn());
        rest?.();
    }
    function display(actor,img,ms=0,dx=0){
        ctx.clearRect(0,0,610,238);ctx.textAlign='center';ctx.font='17px sans-serif';ctx.fillStyle='#a9c7e4';
        ctx.fillText('プレイヤー',118,222);ctx.fillText('行動する敵',460,222);
        ctx.fillStyle='#243d54';ctx.beginPath();ctx.arc(118,68,26,0,Math.PI*2);ctx.roundRect(67,101,102,84,30);ctx.fill();
        if(img)drawFrame(ctx,actor,img,460+dx,102,ms,Math.min(1.6,198/actor.displayHeight));
        else ctx.fillText(info.fallback,460,105);
    }
    async function run(start,failed=false){
        cancel();const token=revision;
        models??=Promise.all(['enemySprites','sprites','soundEffects'].map(readModel));
        const [actors,sprites,se]=await models;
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
            cue(a.sound,at);
            const count=fx.count?Math.min(fx.count.max,Math.max(1,Math.ceil(a.amount/fx.count.amountPerSprite))):1;
            let length=0;
            for(let i=0;i<count;i++){
                const s=sheet(sprites,'EFFECT_SPRITES',fx.spriteIds[i%fx.spriteIds.length]);
                if(!s.source)continue;
                const ms=1000*s.frameCount/s.frameRate;
                const end=Math.max(ms,fx.motion?.duration??0)+(fx.finish?.duration??0);
                length=Math.max(length,end);
                tracks.push({s,at,ms,end,fx,x:(a.target==='player'?118:460)+(Math.random()-.5)*2*(fx.scatter?.x??0),
                    y:100+(Math.random()-.5)*2*(fx.scatter?.y??0)});
            }
            at+=length;
        }
        note.textContent=(img?'':'敵画像なし · ')+(tracks.length?'攻撃素材 '+[...new Set(info.attacks.map(a=>a.type))].join(' / '):'攻撃素材なし')+(layers.length?'　♪ '+layers.map(l=>l.sound).join(' + '):'');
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
            tracks.forEach(({at,s,end,ms,x,y,fx},i)=>{
                const age=time-at;
                if(age<0||age>=end)return;
                const fade=fx.finish?Math.min(1,(end-age)/fx.finish.duration):1;
                const p=fx.motion?Math.sin(Math.min(1,age/fx.motion.duration)*Math.PI/2):0;
                drawFrame(ctx,s,imgs[i],x,y-p*s.displayHeight*(fx.motion?.distanceRatio??0),Math.min(ms-.01,age),
                    1+(1-fade)*((fx.finish?.scaleMultiplier??1)-1),fade*fx.alpha);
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
