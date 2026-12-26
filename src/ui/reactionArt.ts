import { prepareJoin } from './reactionJoin.mjs';
import { prepareComic, comicOutline, hasUpperLobe, reactionCells, write } from './reactionComic.mjs';
import type { ReactionFormat } from '../models/reactionShape';
import type { ReactionBubble } from '../models/types';
import { reactionLayout } from '../models/reactionLayout';
import { aimFreeReaction, reactionGeometry, reactionStretch, placeReaction, type ReactionView, type ReactionAppearance, type ReactionShape, type BubbleGeometry } from '../models/reactionShape';
import { GAME_FONT } from './fonts';
import {
    type Ctx, TAU, clamp, smooth, ease, surface, paint, pen, spot, heart, random,
    pendant, edgeDistance, milkStream, bead, pool, gaugeWaves, splash,
    matte, onRim, onSurface, charms, drawHearts, liquids, liquidSkin, memoFibres, dryTear, brokenHeart,
} from './reactionDecor';

function textShape(c: Ctx, rows: string[], fs: number, ink: string,g:BubbleGeometry) {
    write(c,rows,fs,ink,g.vertical,GAME_FONT,false,true);
}

const styles: Record<ReactionBubble, number> = {
    // The fatigue comparison sheet skips slot 7 (the unused drooping paper design).
    cloud: 0, wing: 1, milk: 2, heart: 3, honey: 4, memo: 5, pant: 6, dizzy: 8, pulse: 9,
    splash: 10, avalanche: 11, breach: 12, overload: 13, rupture: 14, bleed: 15, nectar: 16, burst: 17, gasp: 18,
};

const classicPalette:Record<number,{fill:string;edge:string;width:number}>={
    0:{fill:'#fff9eb',edge:'#432638',width:3.4},
    1:{fill:'#48263f',edge:'#23192b',width:7},
    2:liquids.milk,3:liquids.heart,4:liquids.honey,
    5:{fill:'#eed6b3',edge:'#775655',width:1.75},
    6:{fill:'#e2e9e3',edge:'#3f4b64',width:3.2},
    8:{fill:'#3e334b',edge:'#1c1328',width:6},
    9:{fill:'#421f2c',edge:'#1f101d',width:9},
};
function paintBody(c:Ctx,p:Path2D,g:BubbleGeometry){
    const {fill,edge,width}=classicPalette[g.style];
    paint(c,p,g.input.fill??fill,g.input.edge??edge,width);
}

// Reuse a set of layers per visible lobe, allocating the second only for explicit links.
export function reactionLayers(density=2) {
    const contexts: Ctx[] = [];
    const w=470*density,h=460*density;
    return (slot: number) => {
        const ctx = contexts[slot] ??= surface(w,h);
        ctx.restore();
        ctx.save();
        ctx.clearRect(0, 0, w, h);
        ctx.scale(density,density);
        ctx.translate(235, 230);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        return ctx;
    };
}

// The logical stage positions the body. Give moving accents their own paint
// margin, including the downward travel of droplets and the splash particles.
export function reactionSurface(width:number, stage=420) {
    const left=24, top=64, right=96, bottom=112;
    // Even dimensions keep the 1.5x texture on whole pixels as well.
    return {left, top, anchorY:top+stage, width:left+2*Math.ceil(width/2)+right, height:top+stage+bottom};
}

// Only a partially transparent body needs a staging canvas. Composite the
// decorations together and draw the text once, with its own entrance/exit alpha.
const skinBuffers = new WeakMap<object,Map<number,Ctx>>();
// Prepare the static layers only once, on the first frame that actually needs the body.
export function reactionPainter(c: Ctx, images: CanvasImageSource[], bubble: ReactionBubble, speech: boolean,
    text: string, size: number, lead: number, width: number, layer: ReturnType<typeof reactionLayers>, settings: ReactionShape = {}, view?:ReactionView, lengths:ReactionAppearance = view??{}, seed = 42,format:ReactionFormat={},scratchKey:object=layer) {
    const i = styles[bubble];
    c.font = 'bold ' + size + 'px ' + GAME_FONT;
    const padding = i === 3 ? 130 : 116;
    const layout=(value:string)=>reactionLayout(value,size,Math.min(208,Math.max(100,width-padding)),ch=>c.measureText(ch).width);
    const first=layout(text), second=format.link?layout(format.link):undefined;
    const rows=first.rows, count=Math.max(rows.length,second?.rows.length??0);
    // Break once using exactly the horizontal metrics, then size the columns.
    const cells=Math.max(...[...rows,...second?.rows??[]].map(s=>reactionCells(s,true)));
    const font=Math.min(first.font,second?.font??size,format.vertical?244/(1.035*Math.max(1,cells)):size);
    const lineWidth=format.vertical?cells*font*1.035:Math.max(first.width,second?.width??0);
    const g = reactionGeometry(i,speech,count,font,lineWidth,settings,lengths,format);
    g.seed=seed;g.second=second?.rows;
    const stage=g.stageHeight;
    const h = g.vertical?lineWidth/2:count * font * .66;
    // The first two thought styles reserve extra width for ornaments. Anchor
    // the body by its outline instead. The rounded lobes sit about 5px farther
    // inside than the puff outlines at the height of the middle dot.
    const alignDots = !g.cry && !speech && (i === 0 || i === 1) && g.dots.length > 0;
    const bodyAnchor = alignDots ? g.w - (g.outline === 'cloud' ? 5 : 0) : g.half;
    const project = (dw:number,dh:number,pair=false) => {
        const wide=pair||g.vertical||!!second||!!g.cry||g.comic;
        const halfWidth=bodyAnchor+dw-g.width+Math.abs(pair?g.pairX:g.joinX)*(1+(dw-g.width)/g.w)/2;
        const halfHeight=(g.h+dh-g.height)*(1+(pair?g.pairY:g.joinY)/(2*g.h));
        const scale = wide?Math.min(1,Math.max(1,width-24)/(2*halfWidth+30), ((pair?g.pairHeight:stage)-68)/(halfHeight*2.36))
          :Math.min(1, width / (lineWidth + padding + Math.max(0,dw)*2));
        const y = wide?stage-(halfHeight+(g.cry||g.comic?g.h*.18+21:Math.max(24,g.swell+10)))*scale:stage - (h + Math.max(0,dh) + (i === 3 ? 91 : i === 1 || i === 8 ? 70 : 63)) * scale;
        return {scale,y,x:90+halfWidth*scale};
    };
    const {scale,x,y}=project(g.width,g.height);
    let half = 0;
    const geometry=Object.assign(g,{rows,font,scale,x,y,project});
    const placement=view?placeReaction(geometry,view):undefined;
    if(format.aim)aimFreeReaction(geometry,format.aim,lengths);
    else if(second&&!speech)for(const d of g.dots)d.y+=(g.vertical?1:-1)*g.joinY*scale/2;
    const buffer=reactionSurface(width+95);
    // Keep the same paint margins at every opacity. Reuse the full-height
    // buffer when switching between short, vertical and joined layouts.
    function compose(draw:(ctx:Ctx,body:boolean,text:number)=>void){
        if(g.bodyAlpha===1)draw(c,true,g.textAlpha);
        else {
            if(g.bodyAlpha>0){
                const {left,top,width:w,height:h}=buffer;
                // Concurrent quotes on one plane draw sequentially and can share this scratch surface.
                // Automatic quotes are shown at 60% scale. Keep oversampling for
                // foreground ink and separate slots so mixed bursts never resize a canvas.
                const density=g.light?1:g.automatic?1.5:2;
                let buffers=skinBuffers.get(scratchKey);
                if(!buffers)skinBuffers.set(scratchKey,buffers=new Map());
                let ctx=buffers.get(density);
                if(!ctx || ctx.canvas.width!==Math.ceil(density*w) || ctx.canvas.height!==Math.ceil(density*h)){
                    ctx=surface(Math.ceil(density*w),Math.ceil(density*h));
                    ctx.scale(density,density);
                    ctx.translate(left,top);
                    buffers.set(density,ctx);
                }
                ctx.clearRect(-left,-top,w,h);
                draw(ctx,true,0);
                c.save();c.globalAlpha=g.bodyAlpha;
                c.drawImage(ctx.canvas,-left,-top,w,h);c.restore();
            }
            if(g.textAlpha)draw(c,false,g.textAlpha);
        }
    }
    const contains = (px: number, py: number) => {
        if (!g.bodyAlpha&&!g.textAlpha) return false;
        if (placement && px<placement.clip) return false;
        if (!speech && g.dots.some(d => ((px-d.x)/(d.radius+3))**2+((py-y-d.y)/(d.radius*d.aspect+3))**2<=1)) return true;
        if(placement?.tip&&half){
            const {tip,root,x:ox,y:oy,scale:k}=placement;
            const dx=px*k+ox,dy=py*k+oy;
            if(dx>=tip.x-2&&dx<=root.x+2&&dy>=Math.min(tip.y,root.y+(g.upper-g.lower)*scale*k/2)-2&&
                dy<=Math.max(tip.y,root.y+(g.lower-g.upper)*scale*k/2)+2)return true;
        }
        if(!placement && g.tail && half){
            const side=g.tailRight?1:-1,offset=g.tailSecond ? .5 : -.5;
            const root=x+(offset*g.joinX+side*g.w)*scale,cy=y+offset*g.joinY*scale;
            if((px-root)*side>=0&&(px-root)*side<=g.length*scale&&py>=cy+Math.min(g.upper,g.tip)*scale&&py<=cy+Math.max(g.lower,g.tip)*scale)return true;
        }
        if(half && (g.vertical||second||g.comic||g.cry))return Math.abs(px-x)<=(g.w+Math.abs(g.joinX)/2+7)*scale&&Math.abs(py-y)<=(g.h+Math.abs(g.joinY)/2+8)*scale;
        return half > 0 && Math.abs(px - x) <= (half + 5) * scale && Math.abs(py - y) <= (h + 30 + g.height) * scale;
    };
    if(g.comic){
        // Placement probes only use the dimensions. Sample the outline once
        // the final direction is known, unless the fixed UI needs the font.
        let prepared:ReturnType<typeof prepareComic>|undefined;
        const prepare=()=>prepared??=prepareComic(i-10,geometry,rows,second?.rows,seed,{surface,paint,pen,spot,spiral,GAME_FONT});
        if(placement)placement.font=prepare().font*scale*placement.scale;
        return {geometry,placement,contains,wait:g.dots.length&&!speech?0:lead,exitMs:speech||g.cry?145:235,
          duration:lead+(second?g.joinDelay:0)+Math.max(1510,g.duration),draw(ms:number,exit=0){
            const comic=prepare();
            half=ms>lead?g.half:0;
            compose((ctx,skin,text)=>{
                if(skin&&!speech)for(const [k,d] of g.dots.entries()){
                    const rise=ease((ms-lead*d.delay/100)/Math.max(1,lead*.78))*dotRemaining(exit,k,ms>lead);
                    if(rise>0){
                        ctx.save();ctx.translate(d.x,y+d.y);
                        paint(ctx,oval(d.radius*rise,d.radius*d.aspect*rise),comic.paper,comic.outer,2);ctx.restore();
                    }
                }
                if(ms<=lead||exit>=145)return;
                ctx.save();ctx.globalAlpha=closeBody(ctx,y,exit);
                ctx.translate(x,y);ctx.scale(scale,scale);
                comic.draw(ctx,ms-lead,skin,text);ctx.restore();
            });
          }};
    }
    if(second){
        const delay=g.joinDelay;
        const outlines:Path2D[]=[];
        const pieces=[rows,second.rows].map((lines,k)=>{
            const attached=k===(g.tailSecond?1:0);
            const part={...geometry,second:undefined,seed:seed+k*182,tail:g.tail&&attached,dots:k?[]:g.dots.map(d=>({...d,y:d.y+g.joinY*scale/2}))};
            outlines.push(classicPath(part,i));
            const cache=(slot:number)=>layer(k*3+slot);
            let ordinary:ReturnType<typeof body>|undefined, tired:ReturnType<typeof weary>|undefined;
            return (ctx:Ctx,ms:number,exit:number,skin:boolean,text:number,panels:Panel[],progress:number)=>{
                const start=lead+k*delay;
                const offset=k?progress-.5:-.5;
                const px=x+offset*g.joinX*scale,py=y+offset*g.joinY*scale;
                if(i>=6){
                    if(ms>start)tired??=weary(i-6,lines,font,part,speech,cache,outlines[k]);
                    tiredFrame(ctx,tired,i-6,ms,speech,start,px,py,scale,exit,part,skin,text,placement?.clip,panels);
                }else{
                    if(ms>start)ordinary??=body(i,lines,font,part,images,cache,part.seed,outlines[k]);
                    frame(ctx,ordinary,i,ms,speech,start,px,py,scale,g.duration,exit,part,skin,text,placement?.clip,panels);
                }
            };
        });
        const join=prepareJoin(geometry,outlines,images,delay,{
            surface, matte, paint, pen, spot, random, smooth, clamp, ease, TAU, onSurface,
            onRim, drawHearts, charms, pendant, edgeDistance, brokenHeart, milkStream, bead, pool, gaugeWaves, splash,
            dryTear, memoFibres, classicPalette, paper, spiral, horns, wingAnchors
        });
        return {geometry,placement,contains,wait:speech||g.cry?lead:0,exitMs:speech||g.cry?145:235,
            duration:lead+delay+(i>=2&&i<=4?Math.max(1930,g.duration+390):g.duration),
            draw(ms:number,exit=0){
                half=ms>lead?g.half:0;
                const progress=ease((ms-lead-delay)/Math.min(200,g.duration));
                compose((ctx,skin,text)=>{
                    const panels:Panel[]=[];
                    for(const draw of pieces)draw(ctx,ms,exit,skin,text,panels,progress);
                    if(!panels.length)return;
                    ctx.save();
                    const opacity=closeBody(ctx,y,exit);
                    if(skin)join(ctx,panels,scale,ms-lead,progress,opacity);
                    if(text)for(const piece of panels)piece.draw(false,text,opacity);
                    ctx.restore();
                });
            }};
    }
    if (i >= 6) {
        let layers: ReturnType<typeof weary> | undefined;
        return { geometry, placement, contains, wait: speech||g.cry ? lead : 0, exitMs: speech||g.cry ? 145 : 235, duration: lead + g.duration, draw(ms: number, exit = 0) {
            if (ms > lead) layers ??= weary(i - 6, rows, font, geometry, speech, layer);
            half = layers?.half ?? 0;
            compose((ctx,skin,text)=>tiredFrame(ctx, layers, i - 6, ms, speech, lead, x, y, scale, exit,g,skin,text,placement?.clip));
        }};
    }
    const duration = g.duration;
    let layers: ReturnType<typeof body> | undefined;
    return { geometry, placement, contains, wait: speech||g.cry ? lead : 0, exitMs: speech||g.cry ? 145 : 235, duration: lead + (i >= 2 && i <= 4 ? Math.max(1930, duration + 390) : duration), draw(ms: number, exit = 0) {
        if (ms > lead) layers ??= body(i, rows, font, geometry, images, layer, seed);
        half = layers?.half ?? 0;
        compose((ctx,skin,text)=>frame(ctx, layers, i, ms, speech, lead, x, y, scale, duration, exit,g,skin,text,placement?.clip));
    }};
}

function oval(a: number, b: number, cloud = 0, seed = 17, swell = 12) {
    const rand = random(seed), p = new Path2D(), n = cloud || 100;
    const knots: [
        number,
        number
    ][] = [];
    for (let j = 0; j < n; j++) {
        const t = TAU * (j + (rand() - .5) * .29) / n;
        const k = 1 + .017 * Math.sin(t * 3 + .5) + .012 * Math.cos(t * 5) + (rand() - .5) * (cloud ? .045 : .013);
        knots.push([a * Math.cos(t) * k, b * Math.sin(t) * k]);
    }
    p.moveTo(...knots[0]);
    for (let j = 0; j < n; j++) {
        const a1 = knots[j], a2 = knots[(j + 1) % n];
        const dx = a2[0] - a1[0], dy = a2[1] - a1[1], k = (.49 + rand() * .35) * swell / 12;
        if (cloud)
            p.quadraticCurveTo((a1[0] + a2[0]) / 2 + dy * k, (a1[1] + a2[1]) / 2 - dx * k, ...a2);
        else
            p.lineTo(...a2);
    }
    p.closePath();
    return p;
}
function paper(images: CanvasImageSource[], c: Ctx, p: Path2D, a: number, b: number, strength: number) {
    c.save();
    c.clip(p);
    c.globalAlpha = strength;
    if (images[0])
        c.drawImage(images[0], 22, 119, 575, 310, -a, -b, 2 * a, 2 * b);
    const rand = random(88);
    for (let j = 0; j < a * b * .12; j++) {
        c.fillStyle = j % 2 ? '#fff7e7a0' : '#25132470';
        c.fillRect(rand() * 2 * a - a, rand() * 2 * b - b, rand() * 2 + .4, rand() * .65 + .3);
    }
    c.restore();
}
// The round body meets both sides vertically. The heart's lower lobe
// leaves the join diagonally, so extend its tangent back into the tail.
function shapedTail(p:Path2D,g:BubbleGeometry,reverse:boolean){
    const {w,length,upper,lower,tip,curve}=g;
    const x=-w-length*.53,mid=(upper+lower)*.5;
    const y=(mid+tip)*.5+curve;
    const a=upper+(mid-upper)*.48,b=lower-(lower-mid)*.48;
    if(reverse){
        p.bezierCurveTo(-w,b,x,y+3,-w-length,tip);
        p.bezierCurveTo(x,y-3,-w,a,-w,upper);
    }else{
        const dx=w*.24,dy=Math.max(1,g.h*.69-lower);
        const gap=lower-upper;
        // Shorten the handle for steep downward tips so it stays inside the tail.
        const reach=Math.min(9,length*.28,(lower-b)*dx/dy,
            length*gap/(gap+4*Math.max(0,tip-mid+2*curve)));
        p.bezierCurveTo(-w,a,x,y-3,-w-length,tip);
        p.bezierCurveTo(x,y+3,-w-reach,lower-reach*dy/dx,-w,lower);
        p.bezierCurveTo(-w+dx,lower+dy,-w*.32,g.h*.5,0,g.h);
    }
}
function outline(g:BubbleGeometry,i:number) {
    // Reflect only the frame path. Lettering, light, drops and ornaments
    // continue to be drawn in their original coordinate system.
    if(g.tailRight&&g.tail){
        const path=new Path2D();
        path.addPath(outline({...g,tailRight:false},i),{a:-1,d:1});
        return path;
    }
    if(g.cry)return comicOutline(g.cryIndex,g.w,g.h,g.seed,g.vertical);
    const {w,h,length,tip:lift,upper,lower,curve,tail}=g;
    if(g.outline==='cloud')return oval(w,h,g.lobes,i===1?142:17,g.swell);
    if(g.outline==='puff'&&g.vertical)return oval(w,h,g.lobes,142,g.swell*.72);
    if(g.outline==='puff')return puff(w,h,g.swell);
    if(g.outline==='heart'){
        const p=new Path2D();
        p.moveTo(0,-h+19);
        p.bezierCurveTo(-w*.32,-h-17,-w,-h-4,-w,upper);
        if(tail)shapedTail(p,g,false);
        else {
            p.lineTo(-w+5,lower);
            p.bezierCurveTo(-w*.76,h*.69,-w*.32,h*.5,0,h);
        }
        p.bezierCurveTo(w*.32,h*.5,w,h*.74,w,-7);
        p.bezierCurveTo(w,-h-4,w*.32,-h-17,0,-h+19);
        p.closePath();return p;
    }
    const rx=w*g.cornerX/100,ry=h*g.cornerY/100;
    const p = new Path2D();
    const x = w - rx, y = h - ry, k = .552285;
    if(!tail){p.roundRect(-w,-h,2*w,2*h,{x:rx,y:ry});return p;}
    p.moveTo(-w, upper);
    const ty = Math.min(-y, upper), by = Math.max(y, lower);
    if (ty < upper)
        p.lineTo(-w, ty);
    p.bezierCurveTo(-w, ty - k * (h + ty), -x - k * rx, -h, -x, -h);
    if (x > 0)
        p.lineTo(x, -h);
    p.bezierCurveTo(x + k * rx, -h, w, -y - k * ry, w, -y);
    if (y > 0)
        p.lineTo(w, y);
    p.bezierCurveTo(w, y + k * ry, x + k * rx, h, x, h);
    if (x > 0)
        p.lineTo(-x, h);
    p.bezierCurveTo(-x - k * rx, h, -w, by + k * (h - by), -w, by);
    if (by > lower)
        p.lineTo(-w, lower);
    if(!g.originalTail)shapedTail(p,g,true);
    else {
        p.bezierCurveTo(-w - 1, lower - 4, -w - length * .49, lower + 2, -w - length, lift);
        p.bezierCurveTo(-w - length * .56, lift - 2, -w, upper + 8, -w, upper);
    }
    p.closePath();
    return p;
}
function upperLeft(w: number, h: number, swell: number) {
    return [[-w * .66, -h + 5], [-w * .56, -h - swell], [-w * .32, -h - swell], [-w * .21, -h + 2]];
}
function puff(w: number, h: number, swell: number) {
    const p = new Path2D();
    const [join, ...lobe] = upperLeft(w, h, swell);
    p.moveTo(-w, -h * .32);
    p.bezierCurveTo(-w * .99, -h * .72, -w * .84, -h - 3, join[0], join[1]);
    p.bezierCurveTo(lobe[0][0], lobe[0][1], lobe[1][0], lobe[1][1], lobe[2][0], lobe[2][1]);
    p.bezierCurveTo(-w * .12, -h - swell * 1.3, w * .18, -h - swell * 1.32, w * .31, -h + 2);
    p.bezierCurveTo(w * .43, -h - swell * .91, w * .72, -h - swell * .68, w * .78, -h * .78);
    p.bezierCurveTo(w * .98, -h * .85, w * 1.08, -h * .32, w, -h * .08);
    p.bezierCurveTo(w * 1.1, h * .2, w * .98, h * .62, w * .85, h * .61);
    p.bezierCurveTo(w * .84, h + 4, w * .58, h + swell * .65, w * .45, h - 3);
    p.bezierCurveTo(w * .34, h + swell, w * .11, h + swell, w * .025, h - 1);
    p.bezierCurveTo(-w * .1, h + swell * 1.1, -w * .34, h + swell * .7, -w * .46, h - 3);
    p.bezierCurveTo(-w * .64, h + swell * .71, -w * .86, h + 1, -w * .88, h * .57);
    p.bezierCurveTo(-w * 1.08, h * .59, -w * 1.12, -h * .17, -w, -h * .32);
    p.closePath();
    return p;
}
function wingAnchors(p:Path2D,g:BubbleGeometry) {
    if(g.cry!=='lean')return;
    return {inset:hasUpperLobe(p)?Math.min(10,g.w*.13):0,wing:onRim(p,g.w,g.h,-.08)};
}
function horns(c:Ctx,a:number,b:number,side:'left'|'right'|'both'|'wing'|'single'='single',anchors?:ReturnType<typeof wingAnchors>) {
    for (const sign of side==='wing'?[]:side==='single'||side==='both'?[-1,1]:[side==='left'?-1:1]) {
        c.save();
        c.scale(sign, 1);
        // Keep the horns behind the frame. Only tuck the right one in when the lobe covers it.
        c.translate(a*.61-(sign>0&&anchors?anchors.inset:0), -b*.63);
        paint(c, new Path2D('M-18 1Q14 -2 22 -35Q32 0 7 19Z'), '#48223f', '#f68db7', 2.7);
        pen(c, 'M9 -5Q17 -10 20 -19', '#ac567e', 2.7);
        c.restore();
    }
    if(side!=='left'&&side!=='both'){
        c.save();
        if(anchors)c.translate(anchors.wing[0]-3,anchors.wing[1]);
        else c.translate(a - 3, -4);
        c.rotate(-.16);
        paint(c, new Path2D('M-6 0Q20 -23 42 -20Q28 -8 31 2Q14 -2 16 13Q6 8 -4 21Z'), '#642c55', '#ff92bd', 2.3);
        pen(c, 'M-2 2Q10 -7 29 -14Q15 -9 15 4', '#cf6e9e', 1.4);
        c.restore();
    }
}
function classicPath(g:BubbleGeometry,i:number,rng=random(92)){
    if(i!==5||g.outline!=='paper'||g.cry)return outline(g,i>=6?i-6:i);
    const p=new Path2D(),a=g.a,h=g.b-3;
    p.moveTo(-a, -h);
    for (let x = -a; x < a; x += 7)
        p.lineTo(x, -h + rng() * 2);
    for (let y = -h; y < h - 15; y += 5)
        p.lineTo(a - rng() * 4, y);
    p.lineTo(a - 19, h);
    for (let x = a - 19; x > -a; x -= 6)
        p.lineTo(x, h - rng() * 3);
    for (let y = h; y > -h; y -= 6)
        p.lineTo(-a + rng() * 4, y);
    p.closePath();
    return p;
}

// The skin is immutable. Bake its shadow at the final quote scale once, before
// the body is rotated or used a second time for the dizzy afterimage.
let shadowMask:Ctx|undefined;
function cacheShadow(c:Ctx,g:BubbleGeometry & {scale:number},color:string,blur:number) {
    if (!g.automatic || g.light) return;
    const m=shadowMask??=surface(470,460);
    m.clearRect(0,0,470,460);
    m.drawImage(c.canvas,0,0,470,460);
    m.globalCompositeOperation='source-in';
    m.fillStyle=color;
    m.fillRect(0,0,470,460);
    m.globalCompositeOperation='source-over';
    c.save();
    c.setTransform(1,0,0,1,0,0);
    c.globalCompositeOperation='destination-over';
    const ratio=c.canvas.width/470/(g.scale*1.5);
    c.filter='blur('+blur*ratio*.5+'px)';
    c.drawImage(m.canvas,0,4*ratio,c.canvas.width,c.canvas.height);
    c.restore();
}
function body(i: number, rows: string[], fs: number, g: BubbleGeometry & {scale:number}, images: CanvasImageSource[], layer: ReturnType<typeof reactionLayers>, seed: number, linked?:Path2D) {
    const c = layer(linked?1:0);
    const {a,b}=g;
    let ink = '#3c293d', half = a, angle = 0, textY = 0, margin = 16;
    let pour: ReturnType<typeof liquidSkin> | undefined;
    const paperShape=i===5&&g.outline==='paper'&&!g.cry;
    const rng = random(92);
    const h = b - 3;
    const p = linked ?? classicPath(g,i,rng);
    c.save();
    if(linked){
        // Linked panels only cache text. Their shared skin is drawn by prepareJoin.
        ink=['#3c293d','#fff1f4','#65213f','#631738','#fff4f1','#452e3f'][i];
        half=i===0?a+10:i===1?a+14:i===5?a:g.half;
        textY=i===3?-4:i===4?-6:0;
        if(i===5)angle=-.048;
    } else if (i === 0) {
        half = a + 10;
        c.translate(2, 4);
        paint(c, p, '#bb718a', '#392337', 3);
        c.translate(-2, -4);
        paintBody(c,p,g);
        paper(images, c, p, a + 22, b + 28, .23);
        c.save();
        c.scale(.955, .918);
        paint(c, p, null, '#d8a1a2', 1.35);
        c.restore();
        const [x,y]=g.cry==='lean'?onRim(p,g.w,g.h,.85):[a*.59+6,b*.76];
        for (let k = 0; k < 3; k++)
            pen(c, 'M' + (x - 6 + k * 6) + ' ' + y + 'l-4 8', '#dd8a9a', 2.3);
    }
    else if (i === 1) {
        half = a + 14;
        ink = '#fff1f4';
        margin = 38;
        horns(c,a,b,'single',wingAnchors(p,g));
        paintBody(c,p,g);
        paint(c, p, null, '#d88ba4', 3);
        matte(c,p);
        drawHearts(c,charms(p,g.w,g.h,seed,13,false),'#e27a98','#331a34');
    }
    else if (i >= 2 && i <= 4) {
        half = g.half;
        margin = i === 4 ? 22 : 16;
        ink = i === 2 ? '#65213f' : i === 3 ? '#631738' : '#fff4f1';
        textY = i === 3 ? -4 : i === 4 ? -6 : 0;
        pour = liquidSkin(c,p,g,i === 2 ? 'milk' : i === 3 ? 'heart' : 'honey',seed);
    }
    else {
        angle = -.048;
        half = a;
        c.rotate(angle);
        paintBody(c,p,g);
        memoFibres(c,p,a,h);
        if (paperShape) {
            c.save();
            c.translate(a - 19, h - 16);
            paint(c, new Path2D('M0 16Q5 9 0 0L18 0Z'), '#d2ae91', '#9c7164', 1.2);
            c.restore();
        }
        c.save();
        c.clip(p);
        for (let j = 0; j < rows.length; j++) {
            if(g.vertical){
                const x=((rows.length-1)/2-j)*fs*1.27-fs*.58;
                pen(c,'M'+x+' '+(-h+12)+'v'+(2*h-24),'#b5948b90',1);continue;
            }
            const y = (j - (rows.length - 1) / 2) * fs * 1.32 + fs * .59;
            pen(c, 'M' + (-a + 14) + ' ' + y + 'l' + (2 * a - 28) + ' 0', '#b5948b90', 1);
        }
        c.restore();
        c.save();
        if(g.cry==='lean')c.translate(...onRim(p,g.w,g.h,-2.01));
        else c.translate(-a * .45, -h + 2);
        c.rotate(-.17);
        c.fillStyle = 'rgba(187,75,111,.16)';
        for (let j = 0; j < 70; j++)
            c.fillRect(-29+rng()*4,-8+rng()*15,50+rng()*8,1+rng()*2);
        c.restore();
        ink = '#452e3f';
    }
    c.restore();
    const text = linked?c:layer(1);
    text.translate(g.textX, textY+g.textY);
    text.rotate(angle);
    textShape(text, rows, fs, g.input.ink??ink,g);
    if(!linked)cacheShadow(c,g,'rgba(21,11,31,.45)',6);
    return { skin: c.canvas, text: text.canvas, half, pour, margin, p, angle };
}
const fills = ['#fff8e9', '#48213e', '#fff3e4', '#ffaccd', '#351c30', '#ffebca'];
const edges = ['#432638', '#ff9ac1', '#461c36', '#4c1a32', '#ffa0bf', '#845961'];
function dot(c: Ctx, i: number, x: number, y: number, r: number, alpha: number, stroke: number) {
    if (alpha <= 0 || r < .05)
        return;
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    paint(c, oval(r, r, 0, 43), fills[i], edges[i], stroke);
    if (i === 0)
        spot(c, -r * .26, -r * .38, r * .22, '#edb5b4');
    if (i > 0 && r > 8)
        heart(c, 0, 0, r * .62, i === 3 ? '#b21158' : '#ff79ab');
    if (i >= 2)
        spot(c, -r * .4, -r * .5, r * .15, '#fff4f8');
    c.restore();
}
function motion(i: number, t: number) {
    const q = 1 - t, s = Math.sin(t * Math.PI);
    if (i === 0)
        return [1 + .11 * Math.sin(2.45 * Math.PI * t) * q, 1 + .18 * Math.sin(2.7 * Math.PI * t) * q, 0, 4 * q];
    if (i === 1)
        return [1 + .24 * s * q, 1 + .27 * Math.sin(3.1 * Math.PI * t) * q, -.105 * Math.sin(TAU * t) * q, 9 * q * Math.cos(t * TAU)];
    if (i === 2)
        return [1 + .08 * q * Math.sin(t * TAU), 1 - .25 * q * Math.cos(1.4 * t * TAU), .04 * q, -15 * q * q];
    if (i === 3) {
        const thump = .108 * Math.exp(-(((t - .32) / .105) ** 2)) + .065 * Math.exp(-(((t - .67) / .085) ** 2));
        return [1 + thump, 1 + thump * 1.2, 0, 5 * q];
    }
    if (i === 4)
        return [1, 1 + .17 * Math.sin(t * TAU) * q, 0, 0];
    return [1, 1, -.16 * Math.cos(2.4 * Math.PI * t) * q, -18 * q * q];
}
const bodyFills = ['#edf2ef', '#efdcb6', '#39304e', '#351924'];
const tiredEdges = ['#4e5d73', '#64403b', '#d2baf6', '#ff8876'];
function spiral(c: Ctx, x: number, y: number, r: number, sign: number) {
    const p = new Path2D();
    for (let j = 0; j <= 70; j++) {
        const t = j / 70, a = t * TAU * 1.75 + .25, rad = r * (.09 + .91 * t);
        const u = x + sign * Math.cos(a) * rad, v = y + Math.sin(a) * rad * .78;
        if (!j)
            p.moveTo(u, v);
        else
            p.lineTo(u, v);
    }
    paint(c, p, null, '#241b3c', 5);
    paint(c, p, null, '#f0dbff', 2);
}
function weary(i: number, rows: string[], fs: number, g: BubbleGeometry & {scale:number}, speech: boolean, layer: ReturnType<typeof reactionLayers>, linked?:Path2D) {
    const text = layer(1), c = linked?text:layer(0), accent = linked?text:layer(2);
    const {w,h}=g;
    const rand = random(337 + i), p = linked ?? outline(g,i);
    let ink, tilt = 0;
    let crack: ReturnType<typeof brokenHeart> | undefined;
    if(linked)ink=i===0?'#36405b':i===2?'#fff6fe':'#ffefe3';
    else if (i === 0) {
        ink = '#36405b';
        c.save();
        c.translate(1, 4);
        paint(c, p, '#87a6ba', '#30364a', 3.5);
        c.restore();
        paintBody(c,p,g);
        matte(c,p);
        c.save();
        c.scale(.953, .9);
        c.setLineDash([12, 4, 23, 3, 4, 3]);
        paint(c, p, null, '#7e98ad', 1.25);
        c.restore();
        const [x,y]=g.cry==='lean'?onRim(p,w,h,-.77):[w * (speech ? .77 : .86),-h * (speech ? .72 : .82)];
        dryTear(accent, x, y, 1.15, .26);
        dryTear(accent, x + 18, y + 10, .62, .57);
        accent.save();
        accent.translate(w + 3, 9);
        pen(accent, 'M0 2 Q13 10 22 3 M4 11 Q11 16 17 14', '#35425c', 5);
        pen(accent, 'M0 2 Q13 10 22 3 M4 11 Q11 16 17 14', '#d4f4fb', 2.1);
        accent.restore();
    }
    else if (i === 2) {
        ink = '#fff6fe';
        for (const [x, y, col] of [[-7, 4, '#8ae2eb80'], [8, -4, '#f490d6a3']] as const) {
            c.save();
            c.translate(x, y);
            paint(c, p, null, col, 2);
            c.restore();
        }
        paintBody(c,p,g);
        paint(c, p, null, '#d5bfee', 2.2);
        matte(c,p);
        for (let j = 0; j < 45; j++) {
            const x = rand() * w * 1.45 - w * .72, y = (h - 7 - rand() * 9) * (j % 2 ? 1 : -1);
            spot(c, x, y, rand() * 1.5, '#e6dbff60');
        }
        spiral(accent, ...onRim(p,w,h,-.82), 19, 1);
        spiral(accent, ...onRim(p,w,h,2.3), 12, -1);
    }
    else {
        ink = '#ffefe3';
        paintBody(c,p,g);
        c.save();
        c.clip(p);
        for (let j = 0; j < 88; j++) {
            const x = (rand() - .5) * 2.4 * w, y = h + 14 - rand() * 22;
            pen(c, 'M' + x + ' ' + y + 'l6 -' + (rand() * 12 + 2), '#fd4f4540', rand() * 3 + 1);
        }
        c.restore();
        matte(c,p);
        paint(c, p, null, '#d26f68', 2.6);
        c.save();
        if(g.cry==='lean')c.translate(...onRim(p,w,h,-2.09));
        else c.translate(-w * .57, -h);
        pen(c, 'M0 -4l9 14 -2 4 12 10 -6 -11 1 -5 -9 -13Z M8 10l-6 4 -6 -1', '#170e1b', 2.3);
        c.restore();
        accent.save();
        accent.translate(0, g.vertical?h*.81:h + (speech ? 0 : 5));
        if(g.vertical)accent.scale(Math.min(1,w/64),.92);
        const pulse = 'M-54 0H-25L-20 -4L-15 3L-9 -14L-3 10L4 -3L10 0H36M43 0H49';
        pen(accent, pulse, '#250f1a', 6);
        pen(accent, pulse, '#ff665e', 2.5);
        accent.restore();
        crack = brokenHeart(p,w,h);
    }
    text.translate(g.textX,g.textY);
    textShape(text, rows, fs, g.input.ink??ink,g);
    if(!linked)cacheShadow(c,g,'#190c22a3',5);
    return { skin: c.canvas, text: text.canvas, accent: accent.canvas, half: w, margin: 36, tilt, h, crack, p, angle:0 };
}
// Freeze the entrance pose on release. Only the closing transform moves, even mid-bounce.
function closeBody(c: Ctx, y: number, exit: number) {
    if (!exit) return 1;
    const progress = smooth(exit / 145);
    const shrink = 1 - .62 * progress;
    c.translate(90, y);
    c.scale(shrink, shrink);
    c.translate(-90, -y);
    return 1 - progress;
}

function dotRemaining(exit: number, index: number, hasBody: boolean) {
    return 1 - smooth((exit - (hasBody ? 100 : 0) - (index ? 0 : 45)) / 90);
}

// Keep a bouncing tip intact when it overshoots to the left.
function guardTip(g:BubbleGeometry,boundary:number,x:number,sx:number,sy:number,angle:number) {
    if (!boundary || !g.tail) return x;
    const a=g.style===5?-.048:0;
    const tx=-(g.w+g.length)*Math.cos(a)-g.tip*Math.sin(a);
    const ty=-(g.w+g.length)*Math.sin(a)+g.tip*Math.cos(a);
    const edge=tx*sx*Math.cos(angle)-ty*sy*Math.sin(angle);
    return Math.max(x,boundary-edge+g.strokeWidth*sx);
}

// Keep each skin's own entrance, beat and liquid animation. For a pair, collect
// both poses before painting so masks and decorations use exactly the same transform.
type DrawPanel = (skin:boolean,textAlpha:number,opacity:number)=>void;
type Panel = {path:Path2D; x:number; y:number; draw:DrawPanel; art:{p:Path2D}; m:DOMMatrix2DInit};
function panel(c:Ctx, linked:Panel[]|undefined, art:{p:Path2D;angle:number},
    x:number,y:number,angle:number,sx:number,sy:number,anchor:number,exit:number,
    skin:boolean,textAlpha:number,draw:DrawPanel) {
    function render(body:boolean,text:number,opacity:number) {
        c.save();
        c.translate(x,y);
        c.rotate(angle);
        c.scale(sx,sy);
        draw(body,text,opacity);
        c.restore();
    }
    if(!linked || !skin){
        c.save();
        render(skin,textAlpha,closeBody(c,anchor,exit));
        c.restore();
        return;
    }
    // The torn note's paper is tilted inside its cached layer.
    const cos=Math.cos(angle),sin=Math.sin(angle),u=Math.cos(art.angle),v=Math.sin(art.angle);
    const path=new Path2D();
    path.addPath(art.p,{a:cos*sx*u-sin*sy*v,b:sin*sx*u+cos*sy*v,
        c:-cos*sx*v-sin*sy*u,d:cos*sy*u-sin*sx*v,e:x,f:y});
    linked.push({path,x,y,draw:render,art,m:{a:cos*sx,b:sin*sx,c:-sin*sy,d:cos*sy,e:x,f:y}});
}

function frame(c: Ctx, art: ReturnType<typeof body> | undefined, i: number, ms: number, speech: boolean, enter: number, x: number, y: number, scale: number, dur: number, exit: number, g: BubbleGeometry, skin:boolean, textAlpha:number, boundary=0, linked?:Panel[]) {
    const gap = Math.max(1, enter / Math.max(1,g.dots.length)), t = clamp((ms - enter) / dur);
    c.save();
    c.shadowColor = g.light?'transparent':'rgba(21,11,31,.45)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 4;
    if (skin && !speech)
        for (const [k,d] of g.dots.entries()) {
            const u = clamp((ms - enter*d.delay/100) / (gap * 1.7)), v = ease(u);
            const remaining = dotRemaining(exit, k, !!art);
            const xx = d.x, yy = y + d.y;
            c.save();c.translate(0,yy);c.scale(1,d.aspect);c.translate(0,-yy);
            const r = d.radius * (v + .25 * Math.sin(u * TAU) * u);
            dot(c, i, Math.max(boundary+r+g.dotStroke/2,xx + (g.tailRight?9:-9) * (1 - v)), yy + (i >= 2 ? 14 : 6) * (1 - v), r * remaining, smooth(u * 2) * remaining, g.dotStroke);
            c.restore();
        }
    if (t > 0 && art && exit < 145) {
        const [sx, sy, angle, dy] = motion(i, t);
        const growth = .43 + .57 * ease(t * 1.82);
        const horizontal = i === 4 ? ease(t * 1.6) : growth;
        const stretch = linked ? sx * horizontal : Math.min(sx * horizontal, reactionStretch(art.half,art.margin,x,scale));
        const lean = (1 - Math.min(stretch, 1)) * (speech ? art.half + 26 : art.half * (i === 4 ? 1 : .62)) * scale;
        const px=guardTip(g,boundary,x+(g.tailRight?lean:-lean),scale*stretch,scale*sy*growth,angle);
        panel(c,linked,art,px,y+dy,angle,scale*stretch,scale*sy*growth,y,exit,skin,textAlpha,
          (skin,textAlpha,opacity)=>{
            c.globalAlpha = opacity * smooth(t * 4.7);
            if(g.automatic)c.shadowColor='transparent';
            if(skin)c.drawImage(art.skin, -235, -230, 470, 460);
            c.shadowColor = 'transparent';
            if(skin)art.pour?.(c, ms - enter);
            c.globalAlpha *= textAlpha * smooth((t - (i === 4 ? .24 : .12)) * 2.65);
            if(textAlpha)c.drawImage(art.text, -235, -230, 470, 460);
          });
    }
    c.restore();
}
function tiredFrame(c: Ctx, art: ReturnType<typeof weary> | undefined, i: number, ms: number, speech: boolean, enter: number, x: number, y: number, scale: number, exit: number, g: BubbleGeometry, skin:boolean, textAlpha:number, boundary=0, linked?:Panel[]) {
    const gap = Math.max(1, enter / Math.max(1,g.dots.length));
    const t = clamp((ms - enter) / g.duration), q = 1 - t;
    const bell = (at: number, spread: number) => Math.exp(-(((t - at) / spread) ** 2)) * smooth(q * 6);
    const gasp = bell(.21, .096) + .67 * bell(.64, .107);
    const beat = bell(.19, .033) + .55 * bell(.32, .032) + .69 * bell(.79, .044) + .26 * bell(.89, .028);
    const dizzy = Math.sin(t * TAU * 1.66) * Math.sin(t * Math.PI);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = g.light?'transparent':'#190c22a3';
    c.shadowBlur = 5;
    c.shadowOffsetY = 4;
    if (skin && !speech)
        for (const [j,d] of g.dots.entries()) {
            const a = clamp((ms - enter*d.delay/100) / (gap * 1.8)), rise = ease(a);
            if (!a)
                continue;
            c.save();
            const remaining = dotRemaining(exit, j, !!art);
            c.globalAlpha = remaining * smooth(a * 1.7);
            c.translate(Math.max(boundary+d.radius*rise+g.dotStroke/2,d.x + (g.tailRight?7:-7) * (1 - rise) + (i === 2 ? dizzy * 5 : 0)), y + d.y + 10 * (1 - rise) + (i === 1 ? 8 * j : 0));
            c.scale(remaining, remaining*d.aspect);
            const r = d.radius * rise;
            if (i === 1)
                c.rotate(.27);
            paint(c, oval(r, r * (i === 1 ? .75 : 1), 0, 17), bodyFills[i], tiredEdges[i], g.dotStroke);
            if (i === 0)
                spot(c, -r * .32, -r * .41, r * .24, '#ffffff');
            if (i === 2 && j === 1 && a > .94)
                spiral(c, 0, 0, 5, -1);
            if (i === 3 && j === 1)
                heart(c, 0, 0, 5 * rise, '#fc8373');
            c.restore();
        }
    if (t > 0 && art && exit < 145) {
        let tilt = art.tilt, dx = 0, dy = 0, sx = 1, sy = 1;
        const inTime = [.29, .26, .38, .2][i], appear = ease(t / inTime);
        if (i === 0) {
            sx += .036 * gasp;
            sy += .105 * gasp;
            dy = 11 * (1 - appear) - 6 * gasp;
        }
        else if (i === 1) {
            const sag = smooth((t - .18) / .49);
            dy = -18 * (1 - sag) + 3 * bell(.67, .1);
            tilt += -.119 * (1 - sag) + .024 * bell(.68, .1);
            sy = 1 + .14 * (1 - sag) - .06 * bell(.64, .14);
        }
        else if (i === 2) {
            dx = 11 * dizzy;
            dy = 6 * Math.cos(t * TAU * 1.66) * Math.sin(t * Math.PI);
            tilt = .081 * dizzy;
        }
        else {
            dx = Math.sin(t * 113) * 3.3 * beat;
            dy = 3 * q - 5 * beat;
            sx += .036 * beat;
            sy += .091 * beat;
        }
        const grow = .61 + .39 * appear;
        const cx=x+dx+(g.tailRight?1:-1)*(1-grow)*(art.half+20)*scale;
        const px=guardTip(g,boundary,cx,scale*sx*grow,scale*sy*(.5+.5*appear),tilt);
        panel(c,linked,art,px,y+dy,tilt,scale*sx*grow,scale*sy*(.5+.5*appear),y,exit,skin,textAlpha,
          (skin,textAlpha,opacity)=>{
            const alpha = opacity * smooth(t / inTime * 1.58);
            const draw = (img: HTMLCanvasElement, ox = 0, oy = 0) => c.drawImage(img, -235 + ox, -230 + oy, 470, 460);
            if(g.automatic)c.shadowColor='transparent';
            if (skin && i === 2) {
                c.globalAlpha = .29 * alpha * Math.abs(dizzy);
                draw(art.skin, -18 * dizzy, 7 * dizzy);
            }
            c.globalAlpha = alpha;
            if(skin)draw(art.skin);
            c.shadowColor = 'transparent';
            if (i === 3 && !g.light) {
                c.shadowColor = '#ff443b';
                c.shadowBlur = 18 * beat;
                c.shadowOffsetY = 0;
            }
            c.globalAlpha = alpha * smooth((t - .07) / .16);
            if(skin)draw(art.accent, i === 2 ? -5 * dizzy : 0, i === 0 ? -5 * gasp : i === 1 ? 4 * bell(.71, .13) : 0);
            if(skin)art.crack?.(c,beat,t);
            c.shadowColor = 'transparent';
            if (textAlpha && i === 2) {
                c.globalAlpha = textAlpha * alpha * .32 * Math.abs(dizzy);
                draw(art.text, -9 * dizzy, 3 * dizzy);
            }
            c.globalAlpha = textAlpha * alpha * smooth((t - .08) / .21);
            if(textAlpha)draw(art.text, 0, i === 1 ? 2 : 0);
          });
    }
    c.restore();
}
