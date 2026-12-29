import {heartBurst,heartPosition} from '/shared/epHeartMotion.js';
import {portraitAnchorPositions} from './portrait-anchors.js';
import {portraitValues} from './sprite-values.js';
import {child} from './conversation-fields.js';
import {button,picture,box,text,mix} from './presentation-canvas.js';
import {clamp,ratio,hex} from './presentation-values.js';

function source(node){
    return node?.source.match(/image\/(ui\/[^'"]+\.png)/)?.[1];
}
export async function effectStage(env){
    const {o,body,placement,portraits,ctx,layout,choices,slider,background,controls,restart}=env;
    if(o.group==='ICON_APPEARANCE')return icons(env);
    const c=o.config;
    if(!body)throw Error('立ち絵素材を読み込めません。');
    const pose=portraitValues('Succubus_normal_idle_1',portraits);
    const points=portraitAnchorPositions(pose,{},placement);
    function actor(){
        background();
        ctx.drawImage(body,placement.x,placement.y,placement.width,placement.height);
    }
    if(o.group==='PORTRAIT_SIGIL_EFFECT'){
        const path=source(child(o.root,'source')),img=path&&await picture(path);
        if(!img||!points.sigil)throw Error('淫紋の画像または位置がありません。');
        const zoom=choices(['戦闘画面','拡大']);
        return {duration:()=>c.duration,draw(t){
            const p=ratio(t,c.duration),w=placement.width*c.widthRatio*mix(1,c.expansion,p),h=w*img.naturalHeight/img.naturalWidth;
            const {x,y}=points.sigil;
            if(zoom()){ctx.translate(640,360);ctx.scale(2.5,2.5);ctx.translate(-x,-y);}
            actor();ctx.globalAlpha=clamp(c.alpha*Math.min(1,p/.15)*(1-p));
            ctx.drawImage(img,x-w/2,y-h/2,w,h);
            return '通常発動時の幅 '+w.toFixed(1)+'px ／ 不透明度 '+Math.round(ctx.globalAlpha*100)+'%';
        }};
    }
    const images=(await Promise.all(child(o.root,'imageSources').items.map(source).filter(Boolean).map(picture))).filter(Boolean);
    if(!images.length)throw Error('ハート素材がありません。');
    const origin=choices(['M','B','V','M ＋ V','敵']);
    const amount=slider('快感値',1,100,12);
    let seed=12,last='',particles=[],end;
    controls.append(button('散らばりを変更',()=>{seed++;restart();}));
    const bar=layout.hp;
    function launch(){
        let state=seed;
        const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/2**32);
        const enemy=origin()===4,multi=origin()===3;
        end=enemy?{x:910,y:458}:{x:bar.x+bar.width/2,y:bar.y+layout.epOffset};
        const from=[[points.M],[points.B1,points.B2],[points.V],[points.M,points.V],[{x:910,y:298}]][origin()];
        const n=Math.max(0,Math.floor(Math.min(multi?c.multiPartMaxCount:c.singlePartMaxCount,Math.ceil(amount()/(multi?2:1)))));
        particles=from.flatMap((start,j)=>{
            const count=origin()===1?Math.floor((n+1-j)/2):n;
            return Array.from({length:count},(_,i)=>({start,burst:heartBurst(start,i,count,c.burstRadius,c.fanAngle,random),
                img:images[Math.floor(random()*images.length)],until:Math.min(.8,Math.max(.01,c.burstEnd+(random()*2-1)*c.burstEndVariation)),
                curve:c.curveHeight*(.65+random()*.7),bend:random()*2-1}));
        });
    }
    return {duration:()=>c.travelDuration,draw(t){
        const next=JSON.stringify([origin(),amount(),seed,c]);
        if(next!==last){launch();last=next;}
        actor();
        if(origin()===4)env.foe(910,280);
        const p=ratio(t,c.travelDuration);
        box(ctx,end.x-100,end.y-10,200,20,'#101827');box(ctx,end.x-97,end.y-7,97,14,'#e86caa');
        for(const b of particles){
            const at=heartPosition(b.start,b.burst,end,p,1,b.until,b.curve,b.bend);
            const h=c.size*b.img.naturalHeight/b.img.naturalWidth;
            if(p<1)ctx.drawImage(b.img,at.x-c.size/2,at.y-h/2,c.size,h);
        }
        return particles.length+' 個 ／ 放射終了の基準 '+Math.round(c.travelDuration*c.burstEnd)+'ms ／ 到着 '+c.travelDuration+'ms。ゲージは位置の目安です。';
    }};
}

async function icons({o,ctx,choices,slider,background,related}){
    const c=o.config,a=c.relicActivation,g=c.relicGlow;
    const [relic,status]=await Promise.all([picture('icon/Relic/contractSigil.png'),picture('icon/Status/Aftershocks.png')]);
    const mode=choices(['画像','代替表示'],Number(['Status','Relic','borderWidth','textColor','fallbackTextLength','compactCountThreshold'].includes(o.entry)));
    const count=slider('カウンター',1,120,12);
    const size=related('RELIC_HUD_LAYOUT').iconSize,sz=related('PLAYER_STATUS_HUD_LAYOUT').iconSize;
    const grow=()=>a.scale>1?a.growDuration:0;
    const total=()=>grow()+a.glowRiseDuration+a.glowHoldDuration+a.glowFadeDuration+a.shrinkDuration;
    function drawIcon(kind,x,y,w,scale,pulse,turn=false,reward=false){
        const isRelic=kind==='Relic',img=isRelic?relic:status,style=c[kind];
        ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
        if(!mode()&&img){
            if(isRelic){
                const strength=mix(g.idleStrength,g.activeStrength,pulse);
                ctx.shadowBlur=g.spread*scale*3;ctx.shadowColor=hex(g.color);
                ctx.globalAlpha=clamp(strength);ctx.drawImage(img,-w/2,-w/2,w,w);
                ctx.globalAlpha=1;ctx.shadowBlur=0;
            }
            ctx.drawImage(img,-w/2,-w/2,w,w);
        }else{
            box(ctx,-w/2,-w/2,w,w,hex(style.fallbackColor),0);
            ctx.globalAlpha=clamp(style.borderAlpha);ctx.lineWidth=c.borderWidth;ctx.strokeStyle=hex(style.borderColor);
            if(c.borderWidth>0)ctx.strokeRect(-w/2,-w/2,w,w);
            ctx.globalAlpha=1;
            text(ctx,(isRelic?'契約の淫紋':'絶頂余韻').slice(0,c.fallbackTextLength),0,0,reward?c.relicRewardFontSize:!isRelic&&count()>c.compactCountThreshold?style.compactFontSize:style.fontSize,c.textColor,true);
        }
        if(!reward&&isRelic){
            const r=c.relicCounter;
            box(ctx,r.offsetX-r.fontSize,r.offsetY-r.fontSize*.6,2*r.fontSize,r.fontSize*1.2,r.backgroundColor,3);
            text(ctx,String(count()),r.offsetX,r.offsetY,r.fontSize,r.textColor,true);
        }else if(!isRelic&&(turn||count()>1)){
            const s=c.statusCounter,label=(turn?s.turnPrefix:s.stackPrefix)+Math.min(c.maxDisplayedStacks,count());
            ctx.textAlign='right';ctx.textBaseline='middle';ctx.font='bold '+s.fontSize+'px sans-serif';
            ctx.strokeStyle=c.imageCountStrokeColor;ctx.lineWidth=c.imageCountStrokeWidth;
            if(c.imageCountStrokeWidth)ctx.strokeText(label,w/2+s.offsetX,-w/2+s.offsetY);
            ctx.fillStyle=c.textColor;ctx.fillText(label,w/2+s.offsetX,-w/2+s.offsetY);
        }
        ctx.restore();
    }
    return {duration:()=>total()+450,draw(t){
        background();
        const fade=t-grow()-a.glowRiseDuration-a.glowHoldDuration,shrink=fade-a.glowFadeDuration;
        const scale=mix(1,a.scale,Math.sin(ratio(t,grow())*Math.PI/2)*(shrink<0?1:Math.cos(ratio(shrink,a.shrinkDuration)*Math.PI/2)));
        const pulse=t<grow()?0:fade<0?Math.sin(ratio(t-grow(),a.glowRiseDuration)*Math.PI/2):(1+Math.cos(ratio(fade,a.glowFadeDuration)*Math.PI))/2;
        const layout=related('RELIC_HUD_LAYOUT'),step=size+related('ICON_HUD_LAYOUT').gap;
        for(let i=0;i<5;i++)drawIcon('Relic',layout.x+step*i,layout.y,size,i===2?scale:1,i===2?pulse:0);
        for(const [i,label] of ['発動中のレリック','報酬','スタック','残りターン'].entries()){
            const x=200+i*290;
            text(ctx,label,x,208,26);
            ctx.save();ctx.translate(x,380);ctx.scale(4,4);
            drawIcon(i<2?'Relic':'Status',0,0,i===0?size:i===1?c.relicRewardSize:sz,i===0?scale:1,i===0?pulse:0,i===3,i===1);
            ctx.restore();
        }
        return '上段は通常サイズ、下段は4倍。発動 '+total()+'ms ／ 倍率 '+scale.toFixed(2)+' ／ 光 '+Math.round(pulse*100)+'%。光は近似表示で、方向数は本体のみ反映します。';
    }};
}

// Match EndTurnPaint's quantized stroke progression using the game's own brush and paper.
export async function crayonStage({o,ctx,choices,background,controls,restart}){
    const [{drawCrayon,crayonArtwork,paintCanvas},{default:layout},coverage,paper]=await Promise.all([
        import('/shared/crayonMaterial.js'),import('/assets/ui/end-turn-brush.json'),
        picture('crayon-coverage.webp'),picture('menu-paper.webp')
    ]);
    if(!coverage||!paper)throw Error('筆跡または紙の画像を読み込めません。');
    const source={'shared-crayon-coverage':coverage,'shared-menu-paper':paper};
    const textures={get:key=>({getSourceImage:()=>source[key]})};
    const mode=choices(['ターン開始','ターン終了','開始（ホバー中）']);
    const {width,height,colors}=layout,last=layout.frames-1;
    const patch=paintCanvas(width,height),paint=patch.getContext('2d');
    let old,fresh;
    function reroll(){
        old=crayonArtwork(width,height,'button');
        fresh=crayonArtwork(width,height,'button',old.paperOrigin);
    }
    reroll();controls.append(button('筆跡を変える',()=>{reroll();restart();}));
    const duration=()=>Math.max(0,o.config.redrawDuration*1000);
    return {duration:()=>duration()+500,draw(t){
        const frame=t<200?0:Math.round(last*ratio(t-200,duration())),p=frame/last;
        const from=mode()===1?colors.enabled:colors.disabled;
        const to=mode()===1?colors.disabled:mode()===2?colors.hover:colors.enabled;
        paint.clearRect(0,0,width,height);
        if(p<1){
            drawCrayon({textures},paint,old,from);
            paint.save();paint.globalCompositeOperation='destination-out';
            drawCrayon({textures},paint,old,from,p);paint.restore();
        }
        drawCrayon({textures},paint,fresh,to,p);
        background();
        for(const [x,y,scale] of [[1110,622,1],[640,318,4]]){
            ctx.drawImage(patch,x-width*scale/2,y-height*scale/2,width*scale,height*scale);
            text(ctx,'End Turn',x,y,18*scale,'white',true);
        }
        return '右下が通常サイズ、中央は4倍。描き替え '+Math.round(duration())+'ms（前200ms・後300msは確認用の静止）。';
    }};
}
