import type { ReactionBubble } from '../models/types';
import { reactionLayout } from '../models/reactionLayout';
import { reactionGeometry, reactionStretch, placeReaction, type ReactionView, type ReactionAppearance, type ReactionShape, type BubbleGeometry } from '../models/reactionShape';
import { GAME_FONT } from './fonts';

type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const TAU = Math.PI * 2;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => 1 - (1 - clamp(t)) ** 3;
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

function textShape(c: Ctx, rows: string[], fs: number, ink: string) {
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold ' + fs + 'px ' + GAME_FONT;
    rows.forEach((line, j) => c.fillText(line, 0, (j - (rows.length - 1) / 2) * fs * 1.32, 208));
}

const styles: Record<ReactionBubble, number> = {
    // The fatigue comparison sheet skips slot 7 (the unused drooping paper design).
    cloud: 0, wing: 1, milk: 2, heart: 3, honey: 4, memo: 5, pant: 6, dizzy: 8, pulse: 9,
};

// Reuse up to three offscreen layers per battle. Only one reaction is visible at once.
export function reactionLayers() {
    const contexts: Ctx[] = [];
    return (slot: number) => {
        const ctx = contexts[slot] ??= surface(940, 540);
        ctx.restore();
        ctx.save();
        ctx.clearRect(0, 0, 940, 540);
        ctx.scale(2, 2);
        ctx.translate(235, 135);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        return ctx;
    };
}

// Only a partially transparent body needs a staging canvas. Composite the
// decorations together and draw the text once, with its own entrance/exit alpha.
const skinBuffers = new WeakMap<ReturnType<typeof reactionLayers>,Ctx>();
// Prepare the static layers only once, on the first frame that actually needs the body.
export function reactionPainter(c: Ctx, images: CanvasImageSource[], bubble: ReactionBubble, speech: boolean,
    text: string, size: number, lead: number, width: number, layer: ReturnType<typeof reactionLayers>, settings: ReactionShape = {}, view?:ReactionView, lengths:ReactionAppearance = view??{}) {
    const i = styles[bubble];
    c.font = 'bold ' + size + 'px ' + GAME_FONT;
    const padding = i === 3 ? 130 : 116;
    const { rows, font, width: lineWidth } = reactionLayout(text, size, Math.min(208, Math.max(100, width - padding)), ch => c.measureText(ch).width);
    const g = reactionGeometry(i,speech,rows.length,font,lineWidth,settings,lengths);
    const h = rows.length * font * .66;
    // The first two thought styles reserve extra width for ornaments. Anchor
    // the body by its outline instead. The rounded lobes sit about 5px farther
    // inside than the puff outlines at the height of the middle dot.
    const alignDots = !speech && (i === 0 || i === 1) && g.dots.length > 0;
    const bodyAnchor = alignDots ? g.w - (g.outline === 'cloud' ? 5 : 0) : g.half;
    const project = (dw:number,dh:number) => {
        const scale = Math.min(1, width / (lineWidth + padding + Math.max(0,dw)*2));
        const y = 240 - (h + Math.max(0,dh) + (i === 3 ? 91 : i === 1 || i === 8 ? 70 : 63)) * scale;
        return {scale,y,x:90+(bodyAnchor+dw-g.width)*scale};
    };
    const {scale,x,y}=project(g.width,g.height);
    let half = 0;
    const geometry=Object.assign(g,{rows,font,scale,x,y,project});
    const placement=view?placeReaction(geometry,view):undefined;
    // Only the entrance overshoot / shadows can cross the resting guard.
    function guard(){
        if(!placement?.clip)return;
        c.save();c.beginPath();c.rect(placement.clip,0,width+95,240);c.clip();
    }
    function compose(draw:(ctx:Ctx,body:boolean,text:number)=>void){
        guard();
        if(g.bodyAlpha===1)draw(c,true,g.textAlpha);
        else {
            if(g.bodyAlpha>0){
                const w=Math.ceil(width+95);
                let ctx=skinBuffers.get(layer);
                if(!ctx || ctx.canvas.width!==2*w){
                    ctx=surface(2*w,480);
                    ctx.scale(2,2);
                    skinBuffers.set(layer,ctx);
                }
                ctx.clearRect(0,0,w,240);
                draw(ctx,true,0);
                c.save();c.globalAlpha=g.bodyAlpha;
                c.drawImage(ctx.canvas,0,0,w,240);c.restore();
            }
            if(g.textAlpha)draw(c,false,g.textAlpha);
        }
        if(placement?.clip)c.restore();
    }
    const contains = (px: number, py: number) => {
        if (!g.bodyAlpha&&!g.textAlpha) return false;
        if (placement && px<placement.clip) return false;
        if (!speech && g.dots.some(d => ((px-d.x)/(d.radius+3))**2+((py-y-d.y)/(d.radius*d.aspect+3))**2<=1)) return true;
        if(placement?.tip&&half){
            const {tip,root,x:ox,y:oy,scale:k}=placement;
            const dx=px*k+ox,dy=py*k+oy;
            if(dx>=tip.x-2&&dx<=root.x+2&&dy>=Math.min(tip.y,y*k+oy+g.upper*scale*k)-2&&
                dy<=Math.max(tip.y,y*k+oy+g.lower*scale*k)+2)return true;
        }
        if(!placement && g.tail && half && px>=geometry.x-(g.w+g.length)*scale && px<=geometry.x-g.w*scale &&
            py>=y+Math.min(g.upper,g.tip)*scale && py<=y+Math.max(g.lower,g.tip)*scale)return true;
        return half > 0 && Math.abs(px - x) <= (half + 5) * scale && Math.abs(py - y) <= (h + 30 + g.height) * scale;
    };
    if (i >= 6) {
        let layers: ReturnType<typeof weary> | undefined;
        return { geometry, placement, contains, wait: speech ? lead : 0, exitMs: speech ? 145 : 235, duration: lead + g.duration, draw(ms: number, exit = 0) {
            if (ms > lead) layers ??= weary(i - 6, rows, font, g, speech, images, layer);
            half = layers?.half ?? 0;
            compose((ctx,skin,text)=>tiredFrame(ctx, layers, i - 6, ms, speech, lead, 90 + (layers?.half ?? 0) * scale, y, scale, exit,g,skin,text,placement?.clip));
        }};
    }
    const duration = g.duration;
    let layers: ReturnType<typeof body> | undefined;
    return { geometry, placement, contains, wait: speech ? lead : 0, exitMs: speech ? 145 : 235, duration: lead + duration + (i >= 2 && i <= 4 ? 390 : 0), draw(ms: number, exit = 0) {
        if (ms > lead) layers ??= body(i, rows, font, g, speech, images, layer);
        half = layers?.half ?? 0;
        compose((ctx,skin,text)=>frame(ctx, layers, i, ms, speech, lead, x, y, scale, duration, exit,g,skin,text,placement?.clip));
    }};
}

function surface(w: number, h: number) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d')!;
}
function random(n: number) {
    return () => ((n = Math.imul(1664525, n) + 1013904223 >>> 0) / 4294967296);
}
function paint(c: Ctx, p: Path2D, fill: Paint | null, ink?: Paint | null, lw = 2) {
    if (fill) {
        c.fillStyle = fill;
        c.fill(p);
    }
    if (ink) {
        c.strokeStyle = ink;
        c.lineWidth = lw;
        c.stroke(p);
    }
}
function pen(c: Ctx, path: string, ink: Paint | null, width = 2) { paint(c, new Path2D(path), null, ink, width); }
function spot(c: Ctx, x: number, y: number, r: number, color: Paint) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = color;
    c.fill();
}
function star(c: Ctx, x: number, y: number, r: number, color: Paint) {
    c.save();
    c.translate(x, y);
    c.scale(r / 10, r / 10);
    paint(c, new Path2D('M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z'), color);
    c.restore();
}
function heart(c: Ctx, x: number, y: number, r: number, color: Paint) {
    c.save();
    c.translate(x, y);
    c.rotate(.23);
    c.scale(r / 10, r / 10);
    paint(c, new Path2D('M0 9C-17 -1 -8 -14 0 -6C8 -15 18 -3 0 9Z'), color);
    c.restore();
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
    if (images[1])
        c.drawImage(images[1], 22, 119, 575, 310, -a, -b, 2 * a, 2 * b);
    const rand = random(88);
    for (let j = 0; j < a * b * .12; j++) {
        c.fillStyle = j % 2 ? '#fff7e7a0' : '#25132470';
        c.fillRect(rand() * 2 * a - a, rand() * 2 * b - b, rand() * 2 + .4, rand() * .65 + .3);
    }
    c.restore();
}
function wax(images: CanvasImageSource[], c: Ctx, a: number, b: number, ink: string, seed: number) {
    const g = surface(Math.ceil(a * 4), Math.ceil(b * 4)), rng = random(seed);
    g.scale(2, 2);
    const n = Math.max(3, Math.ceil(b / 7)), h = 2 * b / (1 + (n - 1) * .45);
    for (let j = 0; j < n; j++) {
        const y = (2 * b - h) * j / (n - 1), l = rng() * 13, r = rng() * 14;
        if (images[0]) {
            const count = Math.ceil(2 * a / (h * 3.2)), w = (2 * a - l - r) / (1 + .76 * (count - 1));
            for (let col = 0; col < count; col++)
                g.drawImage(images[0], 672, 28 * (3 + Math.floor(rng() * 3)), 96, 28, l + col * w * .76, y, w, h);
        }
        else {
            g.fillStyle = ink;
            g.fillRect(l, y, 2 * a - l - r, h);
        }
    }
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = ink;
    g.fillRect(0, 0, a * 2, b * 2);
    if (images[1]) {
        g.globalCompositeOperation = 'source-atop';
        g.globalAlpha = .33;
        g.drawImage(images[1], 40, 84, 550, 240, 0, 0, a * 2, b * 2);
    }
    c.drawImage(g.canvas, -a, -b, a * 2, b * 2);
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
    const {w,h,length,tip:lift,upper,lower,curve,tail}=g;
    if(g.outline==='cloud')return oval(w,h,g.lobes,i===1?142:17,g.swell);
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
function highlight(c: Ctx, w: number, h: number, swell: number) {
    const [a, b, d, e] = upperLeft(w, h, swell);
    const p = new Path2D();
    for (let j = 0; j <= 28; j++) {
        const t = .12 + .68 * j / 28, u = 1 - t;
        const point = (k: number) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k];
        const tangent = (k: number) => u * u * (b[k] - a[k]) + 2 * t * u * (d[k] - b[k]) + t * t * (e[k] - d[k]);
        const dx = tangent(0), dy = tangent(1), offset = 6 / Math.hypot(dx, dy);
        const x = point(0) - offset * dy, y = point(1) + offset * dx;
        if (j === 0)
            p.moveTo(x, y);
        else
            p.lineTo(x, y);
    }
    paint(c, p, null, '#ff9cbd95', 2);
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
function body(i: number, rows: string[], fs: number, g: BubbleGeometry, speech: boolean, images: CanvasImageSource[], layer: ReturnType<typeof reactionLayers>) {
    const c = layer(0);
    const {a,b}=g;
    let ink = '#3c293d', half = a, angle = 0, textY = 0, margin = 16, top = b + 31, bottom = b + 31;
    const drops: number[][] = [];
    c.save();
    if (i === 0) {
        half = a + 10;
        const p = outline(g,i);
        c.translate(2, 4);
        paint(c, p, '#bb718a', '#392337', 3);
        c.translate(-2, -4);
        paint(c, p, g.input.fill??'#fff9eb', g.input.edge??'#432638', 3.4);
        paper(images, c, p, a + 22, b + 28, .23);
        c.save();
        c.scale(.955, .918);
        paint(c, p, null, '#d8a1a2', 1.35);
        c.restore();
        for (let k = 0; k < 3; k++)
            pen(c, 'M' + (a * .59 + k * 6) + ' ' + (b * .76) + 'l-4 8', '#dd8a9a', 2.3);
    }
    else if (i === 1) {
        half = a + 14;
        ink = '#fff1f4';
        margin = 38;
        const p = outline(g,i);
        for (const sign of [-1, 1]) {
            c.save();
            c.scale(sign, 1);
            c.translate(a * .61, -b * .63);
            paint(c, new Path2D('M-18 1Q14 -2 22 -35Q32 0 7 19Z'), '#48223f', '#f68db7', 2.7);
            pen(c, 'M9 -5Q17 -10 20 -19', '#ac567e', 2.7);
            c.restore();
        }
        c.save();
        c.translate(a - 3, -4);
        c.rotate(-.16);
        paint(c, new Path2D('M-6 0Q20 -23 42 -20Q28 -8 31 2Q14 -2 16 13Q6 8 -4 21Z'), '#642c55', '#ff92bd', 2.3);
        pen(c, 'M-2 2Q10 -7 29 -14Q15 -9 15 4', '#cf6e9e', 1.4);
        c.restore();
        paint(c, p, g.input.fill??'#42213f', g.input.edge??'#23192b', 7);
        paint(c, p, null, '#ff9ac3', 3);
        paper(images, c, p, a + 24, b + 28, .28);
        heart(c, a * .36, b + 4, 11, '#ff7fb3');
        star(c, a * .36 + 13, b - 4, 4, '#ffd3e4');
    }
    else if (i === 2) {
        half = a + 5;
        ink = '#65213f';
        const p = outline(g,i);
        paint(c, p, g.input.fill??'#fff4e7', g.input.edge??'#461c36', 6);
        c.save();
        c.clip(p);
        c.translate(0, -b);
        const syrup = new Path2D('M-215 -28H215V11 Q114 7 84 12 T39 11 Q26 7 21 13 C15 20 10 19 10 12 Q8 8 -13 10 Q-34 11 -39 17 C-43 25 -52 23 -51 15 Q-52 5 -70 10 T-215 8Z');
        paint(c, syrup, blend(c, 0, 22, '#ff8ab7', '#fa377c'), '#b73468', 1.5);
        pen(c, 'M-74 5 Q-49 2 -37 5M-28 5L-20 5M21 5Q43 3 53 5', '#ffe6f1', 2.4);
        c.translate(0, 2 * b);
        paint(c, new Path2D('M-215 -12Q-132 -21 -96 -12T-26 -8Q22 -14 58 -8T215 -15V25H-215Z'), '#ff87b3');
        c.restore();
        paper(images, c, p, half, b, .08);
        paint(c, p, null, g.input.edge??'#461c36', 2.7);
        const jewelX = half - b * .38;
        gem(c, jewelX, -b + 5, 19);
        star(c, jewelX + 18, -b - 9, 7, '#ffecf0');
        if (speech)
            drops.push([-a * .4, b - 1, 23, 8, 75], [-a * .4 + 19, b - 1, 10, 5, 0], [a * .48, b - 2, 15, 6, 138]);
        else
            drops.push([-half * .24, b + 8, 23, 8, 75], [half * .22, b + 9, 11, 5, 0], [half * .65, b + 2, 15, 6, 138]);
        bottom = b + 39;
    }
    else if (i === 3) {
        half = a + 24;
        ink = '#631738';
        textY = -4;
        const h = b + (speech ? 22 : 6), w = half;
        bottom = h + 37;
        top = h + 12;
        const p = outline(g,i);
        paint(c, p, g.input.fill??blend(c, -h, h, '#ff4d99', '#ffccde', '#ffa8c9', '#f92778'), g.input.edge??'#3d142e', 7);
        paint(c, p, null, '#ff76a5', 2.4);
        c.save();
        c.scale(.946, .91);
        paint(c, p, null, '#ffedf6a6', 1.7);
        c.restore();
        c.save();
        c.translate(-w * .55, -h + 11);
        c.rotate(-.21);
        pen(c, 'M-25 7Q-11 -1 7 1M16 2L20 3', '#fff4f9', 4.5);
        c.restore();
        star(c, w * .81, -h * .73, 11, '#fff7f6');
        star(c, w * .81 + 12, -h * .73 - 10, 4, '#fff5ee');
        heart(c, -w * .87, h * .55, 10, '#ff7caa');
        if (speech)
            drops.push([0, h - 6, 31, 9, 30], [w * .61, h * .56, 13, 5, 158]);
        else {
            gem(c, 0, -h - 7, 18);
            drops.push([-w * .21, h + 8, 25, 9, 30], [w * .21, h + 10, 13, 5, 158]);
            top = h + 32;
            bottom = h + 43;
        }
    }
    else if (i === 4) {
        ink = '#fff4fa';
        half = a + 8;
        margin = 22;
        const swell = g.swell;
        const p = outline(g,i);
        paint(c, p, g.input.fill??blend(c, -b, b, '#190f22', '#50243b', '#231423'), g.input.edge??'#130e19', 9);
        c.save();
        c.clip(p);
        c.save();
        if (speech) {
            c.beginPath();
            c.rect(-half + 8, -b, 2 * half, b * 2);
            c.clip();
        }
        for (let j = speech ? 0 : -3; j <= (speech ? 24 : 27); j++) {
            const x = -half + j * half / 12;
            c.fillStyle = '#ff89b80d';
            c.fillRect(x, -135, 4 + ((j + 9) * 7) % 9, 270);
        }
        c.restore();
        c.translate(0, b);
        const wave = new Path2D('M-215 -15Q-152 -24 -107 -14T-13 -11Q19 -9 49 -15T137 -13T215 -19V26H-215Z');
        paint(c, wave, blend(c, -16, 1, '#ff9fc7', '#ff3989', '#e41763'), '#ffbbd4', 2);
        c.clip(wave);
        for (let j = -200; j < 205; j += 10)
            pen(c, 'M' + j + ' 0l13 -22', '#90144473', 4);
        c.restore();
        paint(c, p, null, '#ffa0bf', 1.6);
        c.save();
        c.clip(p);
        if (speech) {
            c.translate(-half, -b);
            pen(c, 'M8 21 Q11 7 24 7H48 M56 7H62', '#ff9cbd95', 2);
        }
        else
            highlight(c, half, b, swell);
        c.restore();
        gem(c, half - 6, 0, 22);
        star(c, half + 7, -16, 6, '#fff3fc');
        if (speech)
            drops.push([-.7 * a, b + 1, 14, 7, 141], [-a * .12, b + 1, 25, 8, 0], [-a * .12 + 18, b + 1, 12, 5, 22], [.6 * a, b + 1, 18, 6, 85]);
        else
            drops.push([-.65 * half, b + 2, 14, 7, 141], [-half * .23, b + 8, 25, 8, 0], [half * .23, b + 9, 12, 5, 22], [.64 * half, b + 3, 18, 6, 85]);
        bottom = b + 40;
    }
    else {
        const rng = random(92);
        angle = -.048;
        half = a;
        c.rotate(angle);
        const p = g.outline==='paper'?new Path2D():outline(g,i), h = b - 3;
        if(g.outline==='paper'){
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
        }
        paint(c, p, g.input.fill??'#ffeed0', g.input.edge??'#775655', 1.5);
        paper(images, c, p, a, b, .4);
        c.save();
        c.translate(a - 19, h - 16);
        paint(c, new Path2D('M0 16Q5 9 0 0L18 0Z'), '#d2ae91', '#9c7164', 1.2);
        c.restore();
        c.save();
        c.translate(-a * .53, -h + 1);
        c.rotate(-.17);
        c.globalAlpha = .9;
        wax(images, c, 30, 9, '#c36a83', 200);
        c.restore();
        for (let j = 0; j < rows.length; j++) {
            const y = (j - (rows.length - 1) / 2) * fs * 1.32 + fs * .59;
            pen(c, 'M' + (-a + 15) + ' ' + y + 'l' + (2 * a - 30) + ' 0', '#b5948b9c', 1);
        }
        ink = '#452e3f';
    }
    c.restore();
    const text = layer(1);
    text.translate(g.textX, textY+g.textY);
    text.rotate(angle);
    textShape(text, rows, fs, g.input.ink??ink);
    return { skin: c.canvas, text: text.canvas, half, drops, margin, top, bottom };
}
function blend(c: Ctx, y1: number, y2: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    colors.forEach((color, k) => g.addColorStop(k / (colors.length - 1), color));
    return g;
}
function gem(c: Ctx, x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    c.scale(r / 10, r / 10);
    heart(c, 0, 0, 12.3, '#41152c');
    heart(c, 0, 0, 10.8, '#ffb4d0');
    heart(c, 0, 0, 9, blend(c, -8, 8, '#ff89be', '#ff347e', '#a70554'));
    pen(c, 'M-5 -3Q-4 -6 -2 -5', '#fff2f7', 1.35);
    spot(c, 3, 2, 1, '#ff9aba');
    c.restore();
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
function bead(c: Ctx, [x, y, len, r, lag]: number[], time: number) {
    const t = clamp((time - lag) / 365);
    if (!t)
        return;
    const stretch = ease(t) + .27 * Math.sin(t * TAU * 1.6) * Math.sin(t * Math.PI);
    c.save();
    c.translate(x, y);
    c.scale(r / 8 * (1 - .08 * Math.sin(t * TAU)), len / 24 * stretch);
    const p = new Path2D('M-12 -3Q-3 -2 -5 9C-5 12 -8 14 -7 18C-6 26 6 26 7 18C8 13 4 12 4 7Q3 -2 12 -3');
    paint(c, p, blend(c, -3, 24, '#fc8bb5', '#ff4b98', '#e41666', '#ff86b6'), '#46162f', 1.95);
    pen(c, 'M-3 14Q-5 19 -2 20', '#ffd6e5', 2);
    spot(c, 2, 21, 1, '#fff1ef');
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
function drop(c: Ctx, x: number, y: number, size: number, turn: number) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(size, size);
    paint(c, new Path2D('M0 -16C-2 -9 -10 -1 -8 5C-6 14 7 13 8 5C9 -2 2 -10 0 -16Z'), blend(c, -15, 11, '#def8ff', '#84d3ec', '#5694ca'), '#37435c', 2.2);
    pen(c, 'M-3 0Q-6 5 -2 7', '#fafffd', 2.4);
    c.restore();
}
function sagging(w: number, h: number) {
    const p = new Path2D();
    p.moveTo(-w, -8);
    p.bezierCurveTo(-w * 1.07, -h - 19, -w * .56, -h - 4, -w * .28, -h + 1);
    p.bezierCurveTo(w * .12, -h + 13, w * .46, -h - 13, w * .74, -h + 5);
    p.bezierCurveTo(w * 1.08, -h + 17, w * 1.01, h * .41, w * .91, h * .85);
    p.bezierCurveTo(w * .8, h + 31, w * .56, h + 9, w * .38, h + 4);
    p.bezierCurveTo(w * .09, h - 5, -w * .35, h + 13, -w * .73, h - 3);
    p.bezierCurveTo(-w * .94, h - 10, -w * .97, 18, -w, 12);
    p.quadraticCurveTo(-w - 8, 6, -w - 32, 9);
    p.quadraticCurveTo(-w - 4, -5, -w, -8);
    p.closePath();
    return p;
}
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
function weary(i: number, rows: string[], fs: number, g: BubbleGeometry, speech: boolean, images: CanvasImageSource[], layer: ReturnType<typeof reactionLayers>) {
    const c = layer(0), text = layer(1), accent = layer(2);
    const {w,h}=g;
    const rand = random(337 + i);
    let ink, tilt = 0;
    if (i === 0) {
        ink = '#36405b';
        const p = outline(g,i);
        c.save();
        c.translate(1, 4);
        paint(c, p, '#87a6ba', '#30364a', 3.5);
        c.restore();
        paint(c, p, g.input.fill??blend(c, -h, h, '#fffdf0', '#f6f6eb', '#d9e9eb'), g.input.edge??'#3f4b64', 3.2);
        paper(images, c, p, w + 35, h + 18, .17);
        c.save();
        c.scale(.953, .9);
        c.setLineDash([12, 4, 23, 3, 4, 3]);
        paint(c, p, null, '#7e98ad', 1.25);
        c.restore();
        const x = w * (speech ? .77 : .86), y = -h * (speech ? .72 : .82);
        drop(accent, x, y, 1.15, .26);
        drop(accent, x + 18, y + 10, .62, .57);
        accent.save();
        accent.translate(w + 3, 9);
        pen(accent, 'M0 2 Q13 10 22 3 M4 11 Q11 16 17 14', '#35425c', 5);
        pen(accent, 'M0 2 Q13 10 22 3 M4 11 Q11 16 17 14', '#d4f4fb', 2.1);
        accent.restore();
    }
    else if (i === 1) {
        ink = '#56403e';
        tilt = .064;
        const p = speech ? sagging(w, h) : puff(w, h, 9);
        c.save();
        c.translate(1, 5);
        paint(c, p, '#ae7261', '#3a2631', 3);
        c.restore();
        paint(c, p, blend(c, -h - 7, h, '#ae9b91', '#ffedc6', '#f9e3b9', '#ebbe8c'), '#563436', 3);
        paper(images, c, p, w + 35, h + 20, .29);
        c.save();
        c.clip(p);
        for (let j = 0; j < 43; j++) {
            const x = -w + rand() * w * 2;
            c.strokeStyle = '#64445538';
            c.lineWidth = .6 + rand() * 1.6;
            c.beginPath();
            c.moveTo(x, -h - 13);
            c.lineTo(x - 2, -h + rand() * 15);
            c.stroke();
        }
        c.restore();
        accent.save();
        accent.translate(-.63 * w, -h - 9);
        for (const [x, len] of [[-8, 19], [0, 29], [7, 17], [14, 10]]) {
            const path = 'M' + x + ' 0q-3 5 -2 ' + len;
            pen(accent, path, '#ffe7be', 5);
            pen(accent, path, '#665776', 3);
        }
        accent.restore();
        accent.save();
        accent.translate(w * .8, h * .59);
        const wing = new Path2D('M-5 -6Q24 -16 33 18Q24 13 21 25Q11 20 10 34Q-2 24 -5 -6Z');
        paint(accent, wing, '#62415b', '#402637', 6);
        paint(accent, wing, null, '#f0b3ab', 2);
        pen(accent, 'M-2 -4Q16 2 18 16 M-1 -3Q5 9 7 19', '#bd7f90', 1.6);
        accent.restore();
    }
    else if (i === 2) {
        ink = '#fff6fe';
        const p = outline(g,i);
        for (const [x, y, col] of [[-7, 4, '#8ae2eb80'], [8, -4, '#f490d6a3']] as const) {
            c.save();
            c.translate(x, y);
            paint(c, p, null, col, 2);
            c.restore();
        }
        paint(c, p, g.input.fill??blend(c, -h, h, '#5e537f', '#332745', '#262638'), g.input.edge??'#1c1328', 6);
        paint(c, p, null, '#d5bfee', 2.2);
        paper(images, c, p, w + 35, h + 20, .12);
        for (let j = 0; j < 45; j++) {
            const x = rand() * w * 1.45 - w * .72, y = (h - 7 - rand() * 9) * (j % 2 ? 1 : -1);
            spot(c, x, y, rand() * 1.5, '#e6dbff60');
        }
        spiral(accent, w * .69, -h + 3, 19, 1);
        star(accent, w * .69 - 27, -h - 8, 6, '#ffdf96');
        star(accent, w * .69 + 24, -h + 2, 4, '#fff3ae');
        spiral(accent, -w * .72, h - 1, 12, -1);
        star(accent, -w * .72 + 18, h + 8, 4, '#ffeab1');
    }
    else {
        ink = '#ffefe3';
        const p = outline(g,i);
        paint(c, p, g.input.fill??blend(c, -h, h, '#693039', '#321c2a', '#21121e'), g.input.edge??'#1f101d', 9);
        c.save();
        c.clip(p);
        for (let j = 0; j < 88; j++) {
            const x = (rand() - .5) * 2.4 * w, y = h + 14 - rand() * 22;
            pen(c, 'M' + x + ' ' + y + 'l6 -' + (rand() * 12 + 2), '#fd4f4540', rand() * 3 + 1);
        }
        c.restore();
        paint(c, p, null, '#ff8876', 2.6);
        c.save();
        c.translate(-w * .57, -h);
        pen(c, 'M0 -4l9 14 -2 4 12 10 -6 -11 1 -5 -9 -13Z M8 10l-6 4 -6 -1', '#170e1b', 2.3);
        c.restore();
        accent.save();
        accent.translate(0, h + (speech ? 0 : 5));
        const pulse = 'M-54 0H-25L-20 -4L-15 3L-9 -14L-3 10L4 -3L10 0H36M43 0H49';
        pen(accent, pulse, '#250f1a', 6);
        pen(accent, pulse, '#ff665e', 2.5);
        accent.restore();
        accent.save();
        accent.translate(w - 5, -h + 10);
        accent.rotate(-.17);
        const icon = new Path2D('M-1 -7C-12 -22 -29 -3 -3 15L-8 4L-2 0L-6 -5Z M2 -7C15 -22 29 -3 1 16L-3 6L3 1L-1 -5Z');
        paint(accent, icon, '#fa564e', '#1c101a', 6);
        paint(accent, icon, null, '#ffbc98', 1.6);
        pen(accent, 'M-13 -4Q-13 -7 -10 -7', '#ffdfbd', 2.3);
        accent.restore();
    }
    text.translate(g.textX,g.textY);
    textShape(text, rows, fs, g.input.ink??ink);
    return { skin: c.canvas, text: text.canvas, accent: accent.canvas, half: w, margin: 36, tilt, h };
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

// Keep a bouncing tip intact when it overshoots to the left. The safety clip
// then only needs to absorb shadow pixels and decorative ghost images.
function guardTip(g:BubbleGeometry,boundary:number,x:number,sx:number,sy:number,angle:number) {
    if (!boundary || !g.tail) return x;
    const a=g.style===5?-.048:0;
    const tx=-(g.w+g.length)*Math.cos(a)-g.tip*Math.sin(a);
    const ty=-(g.w+g.length)*Math.sin(a)+g.tip*Math.cos(a);
    const edge=tx*sx*Math.cos(angle)-ty*sy*Math.sin(angle);
    return Math.max(x,boundary-edge+g.strokeWidth*sx);
}

function frame(c: Ctx, art: ReturnType<typeof body> | undefined, i: number, ms: number, speech: boolean, enter: number, x: number, y: number, scale: number, dur: number, exit: number, g: BubbleGeometry, skin:boolean, textAlpha:number, boundary=0) {
    const gap = Math.max(1, enter / Math.max(1,g.dots.length)), t = clamp((ms - enter) / dur);
    c.save();
    c.shadowColor = 'rgba(21,11,31,.45)';
    c.shadowBlur = 6;
    c.shadowOffsetY = 4;
    if (skin && !speech)
        for (const [k,d] of g.dots.entries()) {
            const u = clamp((ms - enter*d.delay/100) / (gap * 1.7)), v = ease(u);
            const remaining = dotRemaining(exit, k, !!art);
            const xx = d.x, yy = y + d.y;
            c.save();c.translate(0,yy);c.scale(1,d.aspect);c.translate(0,-yy);
            const r = d.radius * (v + .25 * Math.sin(u * TAU) * u);
            dot(c, i, Math.max(boundary+r+g.dotStroke/2,xx - 9 * (1 - v)), yy + (i >= 2 ? 14 : 6) * (1 - v), r * remaining, smooth(u * 2) * remaining, g.dotStroke);
            c.restore();
        }
    if (t > 0 && art && exit < 145) {
        const [sx, sy, angle, dy] = motion(i, t);
        const growth = .43 + .57 * ease(t * 1.82);
        const horizontal = i === 4 ? ease(t * 1.6) : growth;
        const stretch = Math.min(sx * horizontal, reactionStretch(art.half,art.margin,x,scale));
        const lean = (1 - Math.min(stretch, 1)) * (speech ? art.half + 26 : art.half * (i === 4 ? 1 : .62)) * scale;
        c.save();
        const opacity = closeBody(c, y, exit);
        c.translate(guardTip(g,boundary,x-lean,scale*stretch,scale*sy*growth,angle), y + dy);
        c.rotate(angle);
        c.scale(scale * stretch, scale * sy * growth);
        c.globalAlpha = opacity * smooth(t * 4.7);
        if(skin)c.drawImage(art.skin, -235, -135, 470, 270);
        c.shadowColor = 'transparent';
        if(skin)for (const drop of art.drops)
            bead(c, drop, ms - enter - dur * .41);
        c.globalAlpha *= textAlpha * smooth((t - (i === 4 ? .24 : .12)) * 2.65);
        if(textAlpha)c.drawImage(art.text, -235, -135, 470, 270);
        c.restore();
    }
    c.restore();
}
function tiredFrame(c: Ctx, art: ReturnType<typeof weary> | undefined, i: number, ms: number, speech: boolean, enter: number, x: number, y: number, scale: number, exit: number, g: BubbleGeometry, skin:boolean, textAlpha:number, boundary=0) {
    const gap = Math.max(1, enter / Math.max(1,g.dots.length));
    const t = clamp((ms - enter) / g.duration), q = 1 - t;
    const bell = (at: number, spread: number) => Math.exp(-(((t - at) / spread) ** 2)) * smooth(q * 6);
    const gasp = bell(.21, .096) + .67 * bell(.64, .107);
    const beat = bell(.19, .033) + .55 * bell(.32, .032) + .69 * bell(.79, .044) + .26 * bell(.89, .028);
    const dizzy = Math.sin(t * TAU * 1.66) * Math.sin(t * Math.PI);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = '#190c22a3';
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
            c.translate(Math.max(boundary+d.radius*rise+g.dotStroke/2,d.x - 7 * (1 - rise) + (i === 2 ? dizzy * 5 : 0)), y + d.y + 10 * (1 - rise) + (i === 1 ? 8 * j : 0));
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
        c.save();
        const opacity = closeBody(c, y, exit);
        const cx=x+dx-(1-grow)*(art.half+20)*scale;
        c.translate(guardTip(g,boundary,cx,scale*sx*grow,scale*sy*(.5+.5*appear),tilt), y + dy);
        c.rotate(tilt);
        c.scale(scale * sx * grow, scale * sy * (.5 + .5 * appear));
        const alpha = opacity * smooth(t / inTime * 1.58);
        const draw = (img: HTMLCanvasElement, ox = 0, oy = 0) => c.drawImage(img, -235 + ox, -135 + oy, 470, 270);
        if (skin && i === 2) {
            c.globalAlpha = .29 * alpha * Math.abs(dizzy);
            draw(art.skin, -18 * dizzy, 7 * dizzy);
        }
        c.globalAlpha = alpha;
        if(skin)draw(art.skin);
        c.shadowColor = 'transparent';
        if (i === 3) {
            c.shadowColor = '#ff443b';
            c.shadowBlur = 18 * beat;
            c.shadowOffsetY = 0;
        }
        c.globalAlpha = alpha * smooth((t - .07) / .16);
        if(skin)draw(art.accent, i === 2 ? -5 * dizzy : 0, i === 0 ? -5 * gasp : i === 1 ? 4 * bell(.71, .13) : 0);
        c.shadowColor = 'transparent';
        if (textAlpha && i === 2) {
            c.globalAlpha = textAlpha * alpha * .32 * Math.abs(dizzy);
            draw(art.text, -9 * dizzy, 3 * dizzy);
        }
        c.globalAlpha = textAlpha * alpha * smooth((t - .08) / .21);
        if(textAlpha)draw(art.text, 0, i === 1 ? 2 : 0);
        c.restore();
    }
    c.restore();
}
