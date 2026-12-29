import {spriteCount,spriteTravel,portraitStamp} from '../../../src/models/presentationMath.mjs';
import {el,text,box,button,picture} from './presentation-canvas.js';
import {clock} from './presentation-stage.js';
import {spriteValues,portraitValues} from './sprite-values.js';
import {definition,entries} from './inspection-values.js';
import {clamp,ratio,hex} from './presentation-values.js';
import {child} from './conversation-fields.js';
import {drawSmokeLayer} from './conversation-preview.js';
import {smogLayout} from '/shared/conversationTransition.js';
import {cardTextResolution} from '/shared/cardTextResolution.js';
import {drawCardFrame,drawCardArtwork} from '/shared/cardArtworkCanvas.js';
import {cardArtworkPlacement} from '/shared/cardArtworkGeometry.js';
import {drawFrame} from './enemy-stage.js';
import {portraitAnchorPositions} from './portrait-anchors.js';
import {portraitGameRect,handPreviewRects} from './portrait-preview.js';
import {drawBackground,frameSetting} from '../../../src/models/backgroundFrame.mjs';

function choices(o,items,initial=0){
    const bar=el('div','','cv-line');o.controls.append(bar);
    let value=initial;
    const buttons=items.map((name,i)=>button(name,()=>{value=i;mark();o.restart();}));
    function mark(){buttons.forEach((b,i)=>b.classList.toggle('primary',i===value));}
    bar.append(...buttons);mark();return ()=>value;
}
export async function inspectionStage(o){
    const canvas=el('canvas','','studio-canvas');
    const layout=await o.api('portrait-preview');
    if(!o.alive())return;
    canvas.width=layout.width;canvas.height=layout.height;
    const ctx=canvas.getContext('2d'),controls=el('div');
    o.view.append(controls,canvas);
    const bg='background/'+layout.backgrounds.fallback;
    const bgImage=await picture(bg);
    if(!o.alive())return;
    const base=el('canvas');base.width=canvas.width;base.height=canvas.height;
    if(bgImage)drawBackground(base.getContext('2d'),bgImage,frameSetting(layout.framing,bg),0,0,canvas.width,canvas.height);
    const background=()=>ctx.drawImage(base,0,0);
    let restart;
    Object.assign(o,{layout,ctx,controls,background,restart:()=>restart?.()});
    const group=o.group;
    const create=group.startsWith('SMOG_')?smoke:group.startsWith('CARD_')?cards:
        ['NOVEL_PRESENTATION','CONVERSATION_WINDOW'].includes(group)?novel:group==='DAMAGE_SPRITE_EFFECTS'?damage:portrait;
    const scene=await create(o);
    if(o.alive())restart=clock(o,canvas,scene);
}
async function smoke(o){
    const {ctx,background,data}=o;
    const mode=choices(o,['会話の出現','消去','タイトルの出現','回転を10秒見る']);
    const layers=()=>data('SMOG_LAYERS');
    const images=await Promise.all(layers().map(l=>picture(l.file)));
    const layout=()=>smogLayout(mode()===2?{anchorX:640,anchorY:360,mirrorX:false}:{},1280,data('SMOG_DEFAULTS'),layers());
    return {duration:()=>mode()===3?10000:Math.max(0,...layout().map(l=>mode()===1?l.exitDelay+l.exitFadeMs:l.delay+Math.max(l.fadeMs,l.shrinkMs+l.expandMs)))+250,
        draw(t){
            background();box(ctx,0,0,1280,720,'#0009',0);
            const list=layout();
            list.forEach((l,i)=>drawSmokeLayer(ctx,images[i],l,t,mode()===0||mode()===2,mode()===1));
            return (images.some(img=>!img)?'一部の画像が未読込です。':'')+'奥から順に　'+list.map(l=>Math.round(l.x)+', '+Math.round(l.y)+' px · '+(mode()===1?l.exitDelay:l.delay)+'ms').join(' ／ ');
        }};
}
function novel(o){
    const {ctx,background,data}=o;
    const windowMode=o.group==='CONVERSATION_WINDOW';
    const mode=choices(o,windowMode?['開く → 閉じる','背景の暗転・復帰']:['明転 → 暗転']);
    const times=()=>{
        const c=data();
        return windowMode?mode()?[c.backgroundDimDuration,c.backgroundDimDuration]:[c.openDuration,c.closeDuration]:[c.fadeInDuration,c.fadeOutDuration];
    };
    return {duration:()=>times().reduce((a,b)=>a+b)+500,draw(t){
        const [a,b]=times(),opening=t<a,waiting=t<a+500;
        const p=opening?ratio(t,a):waiting?1:1-ratio(t-a-500,b);
        background();
        if(windowMode){
            if(mode())box(ctx,0,0,1280,720,'rgba(0,0,0,'+p*.7+')',0);
            ctx.translate(640,578);
            const zoom=mode()?1:Math.sin(p*Math.PI/2);
            ctx.scale(zoom,zoom);
            box(ctx,-546,-105,1092,210,'#182032e6',15);
            text(ctx,'サキュバス',-407,-58,24,'#fa99c0',true);
            if(!opening||mode())text(ctx,'――冷たい廊下に、足音が響く。',-228,5,30);
        }else box(ctx,0,0,1280,720,'rgba(0,0,0,'+(1-p)+')',0);
        return a+' ms → 見本の静止 500 ms → '+b+' ms。'+(windowMode?'ウインドウは拡縮式の簡易表示です。':'ノベルの開始・終了を連続で確認します。');
    }};
}
async function cards(o){
    const {ctx,background,data,group}=o;
    const [sample,image]=await Promise.all([o.api('card-artwork-preview?entry=strike'),picture('card/strike_normal.png')]);
    const rendering=group==='CARD_TEXT_RENDERING';
    const sizes=[.74,1,1.12,1.48];
    const index=choices(o,['山札 0.74','手札 1','ホバー 1.12','詳細 1.48'],1);
    const custom=el('input');custom.type='number';custom.min=.1;custom.max=4;custom.step=.01;custom.placeholder='任意の倍率';
    custom.setAttribute('aria-label','試写倍率');custom.oninput=o.update;
    o.controls.firstChild.addEventListener('click',()=>{custom.value='';o.update();});
    o.controls.append(custom);
    const {width:w,height:h}=sample;
    const art=el('canvas'),letters=el('canvas'),surface=el('canvas');
    let key='',artworkKey='';
    return {draw(){
        background();box(ctx,0,0,1280,720,'#08121acf',0);
        const scale=custom.value?Math.max(.1,Math.min(4,custom.valueAsNumber)):sizes[index()];
        const frame=rendering?sample.frame:data('CARD_FRAME');
        if(frame.textureResolution<1||frame.textureResolution>8)return '見本の枠解像度は1～8倍です。';
        function draw(x,y,zoom,finish,quality,label){
            const res=frame.textureResolution;
            if(!Number.isFinite(quality)||quality>12)return;
            const next=JSON.stringify([frame,finish]);
            if(next!==key){
                art.width=w*res;art.height=h*res;
                const c=art.getContext('2d');c.scale(res,res);drawCardFrame(c,w,h,frame,finish);
                if(image){
                    const frameKey=JSON.stringify(frame);
                    if(artworkKey!==frameKey){
                        const setting=sample.artworkSettings.normal??{},inset=frame.rimWidth+frame.decorationWidth/2;
                        surface.width=art.width;surface.height=art.height;
                        const g=surface.getContext('2d');g.scale(res,res);
                        drawCardArtwork(g,image,w,h,frame,setting,cardArtworkPlacement(setting,image.width,image.height,w-2*inset,h-2*inset));
                        artworkKey=frameKey;
                    }
                    c.drawImage(surface,0,0,w,h);
                }
                c.strokeStyle=hex(sample.accent);c.lineWidth=frame.decorationWidth;
                c.beginPath();c.roundRect(frame.rimWidth,frame.rimWidth,w-frame.rimWidth*2,h-frame.rimWidth*2,frame.cornerRadius);c.stroke();
                c.translate(w/2,h/2);const title=sample.title;
                box(c,title.x,title.y,title.width,title.height,hex(sample.accent),title.radius);
                box(c,-71,sample.bodyY-sample.bodyHeight/2,142,sample.bodyHeight,'#f1e8d7',5);
                key=next;
            }
            letters.width=Math.ceil(w*quality);letters.height=Math.ceil(h*quality);
            const g=letters.getContext('2d');g.scale(quality,quality);g.translate(w/2,h/2);
            text(g,sample.name,0,sample.title.y+sample.title.height/2,17,'#131b26',true);
            text(g,'対象に6ダメージ。',0,sample.bodyY,14,'#392630');
            for(const layer of [art,letters])ctx.drawImage(layer,x-w*zoom/2,y-h*zoom/2,w*zoom,h*zoom);
            text(ctx,label,x,y+h*zoom/2+28,21);
        }
        if(rendering){
            const points=data().scaleResolutions;
            const hd=cardTextResolution(scale,points,1),full=cardTextResolution(scale,points,1.5);
            if(Math.max(hd,full)>12)return '試写する文字の内部倍率は12倍以下にしてください。';
            draw(330,315,Math.min(2.2,scale*1.5),sample.finish,hd,'HD　'+hd+' 倍');
            draw(950,315,Math.min(2.2,scale*1.5),sample.finish,full,'FHD　'+full+' 倍');
            return 'カード倍率 '+scale+' 。本体と同じ近傍判定を使用。比較用に同じ大きさに拡大し、文字組みは簡略化しています。';
        }
        const finishes=Object.entries(data('CARD_RARITY_FINISH'));
        finishes.forEach(([k,f],i)=>draw(1280*(i+.5)/finishes.length,320,Math.min(scale,1200/w/finishes.length),f,2,k));
        return '同じ絵で縁を比較。画像の配置はストライクの通常版。比較枠に収まる倍率まで表示します。';
    }};
}

async function damage(o){
    const {ctx,background,selected,model,data}=o;
    const effect=()=>data()[selected];
    const sheets=await Promise.all((effect().uniqueSprites?[...new Set(effect().spriteIds)]:effect().spriteIds).map(async id=>{
        const sprite=spriteValues(child(definition(model,'EFFECT_SPRITES'),id),model);
        return {sprite,image:await picture(sprite.source),ms:sprite.frameCount*1000/sprite.frameRate*(1+Math.max(0,sprite.repeat??0))};
    }));
    const [target]=await loadEnemies(o,['grunt']);
    const amount=el('input');amount.type='range';amount.min=1;amount.max=20;amount.value=5;amount.oninput=o.update;
    const label=el('label','与える値 ','cv-line');label.append(amount);o.controls.append(label);
    const ease=(name,t)=>name==='Sine.easeOut'?Math.sin(t*Math.PI/2):name==='Sine.easeIn'?1-Math.cos(t*Math.PI/2):name==='Sine.easeInOut'?(1-Math.cos(t*Math.PI))/2:t;
    return {duration:()=>Math.max(0,...sheets.map(s=>s.ms))+(effect().finish?.duration??0),
        draw(t){
            background();if(target.img)drawFrame(ctx,target.sprite,target.img,640,350,t,1);
            const fx=effect(),count=Math.min(50,spriteCount(fx,amount.valueAsNumber));
            if(!sheets.length)return '演出素材がありません。';
            for(let i=0;i<count;i++){
                const sheet=sheets[i%sheets.length],s=sheet.sprite;
                const p=fx.motion?ease(fx.motion.ease,ratio(t,fx.motion.duration)):0;
                const f=fx.finish&&t>=sheet.ms?ease(fx.finish.ease,ratio(t-sheet.ms,fx.finish.duration)):0;
                const angle=i*2.4,travel=fx.motion?spriteTravel(fx.motion,s.displayWidth,angle):{x:0,y:0};
                const x=640+Math.cos(angle)*(fx.scatter?.x??0)+p*travel.x;
                const y=350+Math.sin(angle)*(fx.scatter?.y??0)+p*travel.y;
                drawFrame(ctx,s,sheet.image,x,y,Math.min(sheet.ms-.01,t),1+f*((fx.finish?.scaleMultiplier??1)-1),fx.alpha+f*((fx.finish?.alpha??0)-fx.alpha));
            }
            return '値 '+amount.value+' ／ '+count+'個。比較用に素材順と方向を固定。個数は最大50。Sine系以外の補間は直線で表示します。';
        }};
}
async function loadEnemies(o,ids){
    if(!ids?.length)return [];
    const [enemies,actors]=await Promise.all([o.readModel('enemies'),o.readModel('enemySprites')]);
    const deck=definition(enemies,'ENEMY_DEFINITIONS'),sprites=definition(actors,'ENEMY_SPRITES');
    const pool=new Map();
    return Promise.all(ids.map(async id=>{
        const n=child(deck,id),parent=definition(enemies,n?.kind==='expression'?n.source:n?.entries?.find(e=>!e.key)?.node.source);
        const key=(child(n,'sprite')??child(parent,'sprite'))?.value??id;
        const sprite=spriteValues(child(sprites,key),actors);
        if(!pool.has(key))pool.set(key,sprite.source?picture(sprite.source):null);
        return {sprite,img:await pool.get(key),name:o.lookup?.get(id)??id};
    }));
}
async function portrait(o){
    const {ctx,background,layout,data,group,selected,model}=o;
    const event=group==='EVENT_BATTLES',marks=group.startsWith('PORTRAIT_OVERLAY_')||group==='SLIME_OVERLAY_EXCLUSIONS';
    const [actors,body,player]=await Promise.all([
        model.file.endsWith('/characterPortraits.ts')?model:o.readModel('characterPortraits'),
        picture('character/Succubus_normal_idle_1.png'),
        model.file.endsWith('/player.ts')?model:o.readModel('player')]);
    if(!o.alive())return;
    const pose=portraitValues('Succubus_normal_idle_1',actors);
    const initial=()=>event?data()[selected]:data('PLAYER_DEFINITION',player);
    const enemies=await loadEnemies(o,initial().enemyIds);
    const style=()=>data('PORTRAIT_OVERLAY_STYLE');
    let rule,part,stamp,scatter,summary;
    if(marks){
        const rules=()=>data('PORTRAIT_OVERLAY_RULES');
        const use=group==='PORTRAIT_OVERLAY_RULES'?()=>Number(selected):choices(o,rules().map(r=>r.material));
        rule=()=>rules()[use()];
        const areas=['M','B','C','V','A'];
        const index=choices(o,areas,group==='SLIME_OVERLAY_EXCLUSIONS'?0:1);part=()=>areas[index()];
        scatter=choices(o,['中央','ずれの見本','Mの横']);
        const images=new Map(),materials=new Map();
        for(const path of o.catalog.imageFiles??[]){
            const match=/^overlay\/(.+)_(\d+)\.png$/.exec(path);
            if(!match)continue;
            const [,material,num]=match;
            if(!materials.has(material))materials.set(material,[]);
            materials.get(material).push({path,num:Number(num)});
        }
        const label=el('label','使用できる素材','cv-field'),select=el('select');
        label.append(select);select.onchange=o.restart;o.controls.append(label);
        const nodes=entries(definition(model,'PORTRAIT_OVERLAY_RULES'));
        let previousRule,previousPart;
        stamp=()=>{
            if(previousRule!==rule()||previousPart!==part()){
                previousRule=rule();previousPart=part();
                const ref=child(nodes[use()]?.node,'excludeByPart')?.source;
                const excluded=(ref==='SLIME_OVERLAY_EXCLUSIONS'?data(ref):rule().excludeByPart)?.[part()]??[];
                const files=(materials.get(rule().material)??[]).filter(m=>!excluded.includes(m.num)).sort((a,b)=>a.num-b.num);
                const old=select.value;
                select.replaceChildren(...files.map(f=>new Option(f.path.slice(8),f.path)));
                if(files.some(f=>f.path===old))select.value=old;
                summary=files.length+'候補 ／ 除外 '+(excluded.join(', ')||'なし');
            }
            const path=select.value;
            if(!path)return;
            if(!images.has(path)){
                images.set(path,null);
                picture(path).then(img=>{images.set(path,img);if(o.alive())o.update();});
            }
            return images.get(path);
        };
    }
    const showStats=event||['PLAYER_DEFINITION','TURN_START_DRAW_COUNT','TURN_START_EP_RECOVERY'].includes(group);
    const baseline=group==='DEFAULT_PORTRAIT_EP_POINTS';
    const before=group==='TURN_START_EP_RECOVERY'?choices(o,['開始前','開始後'],1):null;
    return {duration:()=>marks?style().fadeMs:event?1600:0,draw(t){
        background();
        if(!body)return '通常立ち絵が見つかりません。';
        const scale=data('PLAYER_PORTRAIT',player).battleScale;
        const values=group==='DEFAULT_CHARACTER_PLACEMENT'?data():pose;
        const rect=portraitGameRect(body,values,{...layout,player:{...layout.player,scale}});
        ctx.drawImage(body,rect.x,rect.y,rect.width,rect.height);
        if(marks||baseline){
            const screen={x:0,y:layout.player.y,width:layout.player.x*2,height:layout.height-layout.player.y};
            const points=portraitAnchorPositions(baseline?{}:values,data('DEFAULT_PORTRAIT_EP_POINTS',actors),rect,screen);
            if(baseline){
                Object.entries(points).forEach(([k,p],i)=>{
                    const x=515,y=170+i*69;
                    ctx.strokeStyle='#78eddc';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(p.x,p.y);ctx.stroke();
                    box(ctx,p.x-4,p.y-4,8,8,'#fafafa');box(ctx,x,y-20,300,40,'#121d29');
                    text(ctx,k+'　'+Math.round(p.x)+', '+Math.round(p.y),x+145,y,22);
                });
                return '画面基準の共通位置。個別の立ち絵の設定があるときはそちらを優先します。';
            }
            const art=stamp(),r=rule(),s=style(),key=part();
            if(!art)return r.material+' ／ '+summary+' ／ 未選択または未読込';
            const a=points[key]??points.B1,b=key==='B'?points.B2:a;
            const side=key==='M'&&scatter()===2;
            const mark={part:key,besideM:side,blend:.5,size:.5,dx:scatter()?1:.5,dy:side?0:.5};
            const {stampH:h,stampW:w,x,y}=portraitStamp(mark,r,s,rect.height,art,a,b);
            const p=ratio(t,s.fadeMs);
            ctx.save();ctx.globalAlpha=s.opacity;
            if(r.fade==='topDown'){ctx.beginPath();ctx.rect(x,y,w,h*p);ctx.clip();}else ctx.globalAlpha*=p;
            ctx.drawImage(art,x,y,w,h);ctx.restore();
            return summary+' ／ 高さ '+Math.round(h)+' px ／ 最大 '+s.maxMarks+'個・'+s.turns+'ターン。1枚を固定し、出現過程を簡略表示。';
        }
        if(showStats){
            const c=initial(),actor=data('PLAYER_DEFINITION',player),max=actor.maxEp;
            const ep=event?c.initialEp:Math.max(0,max-(before?.()?data('TURN_START_EP_RECOVERY',player):0));
            const hp=event?c.initialHp:actor.maxHp;
            const bar=layout.hp;
            for(const [label,y,value,total,color] of [['HP',bar.y,hp,actor.maxHp,'#56ba74'],['EP',bar.y+layout.epOffset,ep,max,'#ed7cbd']]){
                box(ctx,bar.x,y-bar.height/2,bar.width,bar.height,'#14171b');
                box(ctx,bar.x,y-bar.height/2,bar.width*clamp(value/total),bar.height,color);
                text(ctx,label+' '+value+' / '+total,bar.x+bar.width/2,y,16,'white',true);
            }
            enemies.forEach(({sprite,img,name},i)=>{
                const x=880+(i-(enemies.length-1)/2)*212,y=380+(i%2)*44;
                drawFrame(ctx,sprite,img,x,y-(sprite.displayHeight??160)/2,t,1);
                text(ctx,name,x,y+30,22);
            });
            const cards=event?c.deckIds:actor.startingDeckIds,count=event?cards.length:Math.min(cards.length,data('TURN_START_DRAW_COUNT',player));
            handPreviewRects(layout,Math.min(count,20)).forEach((r,i)=>{
                ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.angle*Math.PI/180);
                box(ctx,-r.width/2,-r.height/2,r.width,r.height,'#e3d2bc');
                text(ctx,String(o.lookup.get(cards[i])??cards[i]).slice(0,8),0,-20,17,'#15191e');ctx.restore();
            });
            return (event?'初期デッキ '+count+'枚を展開。実際のドロー前の状態・敵配置は簡略表示。':'エナジー '+actor.maxEnergy+' ／ 初期山札から '+count+' 枚。順序は定義順、EPは上限からの減少例です。');
        }
        return '表示サイズ '+Math.round(rect.width)+' × '+Math.round(rect.height)+' px ／ '+scale+'倍。標準配置では個別の位置補正を除いて表示。';
    }};
}
