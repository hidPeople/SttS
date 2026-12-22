// Shared by the battle renderer and the editor. All coordinates are local to the bubble.
export type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
export const TAU = Math.PI * 2;
export const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const ease = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

export function surface(w: number, h: number) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d')!;
}
export function random(n: number) {
    return () => ((n = Math.imul(1664525, n) + 1013904223 >>> 0) / 4294967296);
}
export function paint(c: Ctx, p: Path2D, fill: Paint | null, ink?: Paint | null, lw = 2) {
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
export function pen(c: Ctx, path: string, ink: Paint | null, width = 2) { paint(c, new Path2D(path), null, ink, width); }
export function spot(c: Ctx, x: number, y: number, r: number, color: Paint) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = color;
    c.fill();
}
export function heart(c: Ctx, x: number, y: number, r: number, color: Paint) {
    c.save();
    c.translate(x, y);
    c.rotate(.23);
    c.scale(r / 10, r / 10);
    paint(c, new Path2D('M0 9C-17 -1 -8 -14 0 -6C8 -15 18 -3 0 9Z'), color);
    c.restore();
}
function blend(c: Ctx, y1: number, y2: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    colors.forEach((color, k) => g.addColorStop(k / (colors.length - 1), color));
    return g;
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

// A single sheet regardless of the text length, clipped to the editable outline.
let grain: HTMLCanvasElement | undefined;
function paperGrain() {
    if (grain) return grain;
    const c = surface(940, 920), r = random(993);
    c.scale(2, 2);
    for (let j = 0; j < 10000; j++) {
        c.fillStyle = j % 2 ? '#fff4e325' : '#300d2913';
        c.fillRect(r()*470, r()*460, .45+r()*2, .26+r()*.69);
    }
    for (let j = 0; j < 610; j++) {
        c.beginPath();
        const x = r()*470, y = r()*460;
        c.moveTo(x,y);
        c.lineTo(x+2+9*r(),y-2*r());
        c.strokeStyle = '#fff5df17';
        c.lineWidth = r()*.86+.27;
        c.stroke();
    }
    return grain = c.canvas;
}

export function matte(c: Ctx, p: Path2D) {
    c.save();
    c.clip(p);
    c.drawImage(paperGrain(), -235, -230, 470, 460);
    c.restore();
}

export function memoFibres(c: Ctx, p: Path2D, w: number, h: number) {
    matte(c,p);
    const r = random(427);
    c.save();
    c.clip(p);
    for (const color of ['#9445231c', '#fff5dc61']) {
        c.beginPath();
        for (let j = 0; j < 410; j++) {
            const x = (r()*2-1)*w, y = (r()*2-1)*h;
            c.moveTo(x,y);
            c.lineTo(x+r()*4+.6,y+r()-.4);
        }
        c.strokeStyle = color;
        c.lineWidth = .7;
        c.stroke();
    }
    c.restore();
}

// Query the path at identity scale, only while preparing a new skin. No pixel reads.
let probe: Ctx | undefined;
export function onSurface(p:Path2D,x:number,y:number) {
    return (probe??=surface(1,1)).isPointInPath(p,x,y);
}
function edgeDistance(p: Path2D, x: number, dx: number, dy: number) {
    const ctx = probe ??= surface(1,1);
    let a = 0, b = 260;
    for (let j = 0; j < 12; j++) {
        const m = (a+b)*.5;
        if (ctx.isPointInPath(p,x+m*dx,m*dy)) a=m;
        else b=m;
    }
    return a;
}

export function onRim(p: Path2D, w: number, h: number, a: number): [number,number] {
    const theta = Math.atan2(h*Math.sin(a),w*Math.cos(a));
    const dx = Math.cos(theta), dy = Math.sin(theta);
    const d = edgeDistance(p,0,dx,dy);
    return [d*dx,d*dy];
}

function gleam(c: Ctx, p: Path2D, w: number, h: number) {
    const points = Array.from({length:49},(_,j)=>onRim(p,w,h,-2.64+.67*(j-3)/42));
    c.save();
    c.clip(p);
    const strip = new Path2D();
    for (const [start,end] of [[0,30],[36,42]]) {
        for (let j = start; j <= end; j++) {
            const [x,y] = points[j+3], [u,v] = points[j], [U,V] = points[j+6];
            const d = 6.5/Math.max(.01,Math.hypot(U-u,V-v));
            const X = x-(V-v)*d, Y = y+(U-u)*d;
            if (j===start) strip.moveTo(X,Y);
            else strip.lineTo(X,Y);
        }
    }
    paint(c,strip,null,'#ffe9dcbb',2.8);
    c.restore();
}

export function dryTear(c: Ctx, x: number, y: number, size: number, turn: number) {
    c.save();
    c.translate(x,y);
    c.rotate(turn);
    c.scale(size,size);
    paint(c,new Path2D('M0 -16C-2 -9 -10 -1 -8 5C-6 14 7 13 8 5C9 -2 2 -10 0 -16Z'),'#82b3c3','#37435c',2.2);
    pen(c,'M-6 7l6 -4m-3 7l7 -5','#42577477',1.5);
    c.restore();
}

export function brokenHeart(p: Path2D, w: number, h: number) {
    const [x,y] = onRim(p,w,h,-.68);
    const halves = [
        new Path2D('M-1 -7C-12 -22 -29 -3 -3 15L-8 4L-2 0L-6 -5Z'),
        new Path2D('M2 -7C15 -22 29 -3 1 16L-3 6L3 1L-1 -5Z')
    ];
    return (c: Ctx, beat: number, t: number) => {
        c.save();
        c.translate(x,y);
        c.rotate(-.17);
        halves.forEach((half,j)=>{
            const side = j ? 1 : -1;
            c.save();
            c.translate(side*beat*5,side*beat*1.5*Math.sin(94*t));
            c.rotate(side*beat*.16+beat*.08*Math.sin(87*t));
            paint(c,half,'#db544d','#1c101a',6);
            paint(c,half,null,'#ffbc98',1.6);
            c.restore();
        });
        c.restore();
    };
}

function ornament(x: number, y: number, size: number, angle: number, bend: number, open: boolean) {
    const p = new Path2D(), a = -7+4*bend;
    p.moveTo(a,20);
    p.bezierCurveTo(a+1,8,-21,-5,-13,-13-3*bend);
    p.quadraticCurveTo(-7,-19-3*bend,0,-6+bend*2);
    p.bezierCurveTo(6,-21,21+4*bend,-24,18+2*bend,-12);
    p.bezierCurveTo(15,-2,1,2,a,20);
    p.closePath();
    // Flip only horizontally when the rotated tip points away from the body.
    const mirror = x*(a*Math.cos(angle)-20*Math.sin(angle))>0 ? -1 : 1;
    return {x,y,size,angle,p,open,mirror};
}

export function charms(p: Path2D, w: number, h: number, seed: number, size: number, extra=true) {
    // Mix the consecutive appearance numbers before sampling the main heart's angle.
    const r = random(Math.imul(seed,0x9e3779b1)+84);
    function place(a: number, radius: number, angle: number, open=false) {
        const [x,y] = onRim(p,w,h,a);
        const k = 1+(r()-.42)*4/Math.max(1,Math.hypot(x,y));
        return ornament(x*k,y*k,radius,angle+.42*(r()-.5),2*r()-1,open);
    }
    const main = place(-.24-r()*.99,size*(.86+.14*r()),.23);
    const small = place(Math.PI-.3-r()*.95,size*(.46+.2*r()),-.62,r()>.45);
    const items = [main,small];
    const bias = (main.x+small.x)/w;
    if (extra && (Math.abs(bias)>.235 || r()<.24)) {
        const third = place(bias<0 ? .31+.48*r() : -Math.PI+.34+.56*r(),size*(.38+.13*r()),bias<0 ? -.25 : .28,r()<.38);
        if (items.every(d=>Math.hypot(d.x-third.x,d.y-third.y)>(d.size+third.size)*1.48)) items.push(third);
    }
    return items;
}

export function drawHearts(c: Ctx, items: ReturnType<typeof charms>, tint: string, edge: string, milk=false, scale=1) {
    for (const d of items) {
        c.save();
        c.translate(d.x,d.y);
        if (milk) {
            if (d.x<0) c.scale(-1,1);
            heart(c,0,0,d.size*1.23,edge);
            heart(c,0,0,d.size*1.095,'#f9c5cc');
            heart(c,0,0,d.size*.9,tint);
            spot(c,-d.size*.32,-d.size*.34,d.size*.115,'#fff1e4a0');
        } else {
            c.scale(d.mirror,1);
            c.rotate(d.angle);
            c.scale(d.size*scale/16,d.size*scale/16);
            paint(c,d.p,d.open ? null : tint,edge,d.open ? 5 : 4);
            if (d.open) paint(c,d.p,null,tint,2.6);
            else {
                c.clip(d.p);
                for (let j=0; j<7; j++) pen(c,'M'+(-16+j*4)+' 18l13 -17','#56142a42',1.5);
                pen(c,'M-12 -6q0 -5 4 -4','#ffe7dd85',2.5);
            }
        }
        c.restore();
    }
}

// Only the open shoulders follow the path slope. The lower part hangs straight down.
function pendant(p: Path2D, x: number, len: number, r: number, lag: number) {
    const y = edgeDistance(p,x,0,1);
    const lip = Array.from({length:17},(_,j)=>edgeDistance(p,x+(j-8)*r*.18,0,1)-y);
    return (c: Ctx, ms: number, pale: boolean, exposed?:(x:number,y:number)=>boolean) => {
        if(exposed&&!exposed(x,y))return;
        const t = clamp((ms-lag)/365);
        if (!t) return;
        const grow = ease(t)+.27*Math.sin(t*TAU*1.6)*Math.sin(t*Math.PI);
        const z = r/8*(1-.08*Math.sin(t*TAU)), h = len*grow/24;
        const rim = (j: number)=>lip[j]-3*h;
        const sides = new Path2D();
        sides.moveTo(-r*1.44,rim(0));
        sides.quadraticCurveTo(-3*z,rim(5)+h,-5*z,9*h);
        sides.bezierCurveTo(-5*z,12*h,-8*z,14*h,-7*z,18*h);
        sides.bezierCurveTo(-6*z,26*h,6*z,26*h,7*z,18*h);
        sides.bezierCurveTo(8*z,13*h,4*z,12*h,4*z,7*h);
        sides.quadraticCurveTo(3*z,rim(11)+h,r*1.44,rim(16));
        const fill = new Path2D(sides);
        for (let j=15; j>=0; j--) fill.lineTo((j-8)*r*.18,rim(j));
        fill.closePath();
        c.save();
        c.translate(x,y);
        c.globalAlpha *= smooth(t*4);
        paint(c,fill,pale ? '#e78aa2' : '#d75077');
        paint(c,sides,null,'#46162f',Math.min(2,1.95*z));
        c.clip(fill);
        c.scale(z,h);
        pen(c,'M-3 14Q-5 19 -2 20','#ffe6db94',2);
        c.restore();
    };
}

function pool(c: Ctx, fill: string, edge: string, width: number, height: (x: number)=>number) {
    const line = new Path2D();
    line.moveTo(-195,height(-195));
    for (let x=-192; x<=195; x+=3) line.lineTo(x,height(x));
    line.lineTo(195,230);
    line.lineTo(-195,230);
    line.closePath();
    paint(c,line,fill,edge,width);
    return line;
}

function milkStream(p: Path2D, w: number, h: number) {
    const scale = Math.min(1,w/110);
    const cap = Math.max(-h,...[-51,-39,10,21].map(x=>-edgeDistance(p,x*scale,0,-1)-4));
    return (c: Ctx, dt: number)=>{
        const u=smooth((dt-90)/290), a=smooth((dt-267)/568), b=smooth((dt-388)/622);
        c.save();
        c.translate(0,cap-23*(1-u));
        c.scale(scale,Math.min(1,h/44));
        const stream = new Path2D();
        stream.moveTo(-215,-156);
        stream.lineTo(215,-156);
        stream.lineTo(215,11);
        stream.quadraticCurveTo(114,7,84,12);
        stream.quadraticCurveTo(54,17,39,11);
        stream.quadraticCurveTo(26,7,21,10+3*b);
        stream.bezierCurveTo(15,10+10*b,10,10+9*b,10,10+2*b);
        stream.quadraticCurveTo(8,8,-13,10);
        stream.quadraticCurveTo(-34,11,-39,10+7*a);
        stream.bezierCurveTo(-43,10+15*a,-52,10+13*a,-51,10+5*a);
        stream.quadraticCurveTo(-52,5,-70,10);
        stream.quadraticCurveTo(-88,15,-215,8);
        stream.closePath();
        paint(c,stream,'#df6886','#ba526a',1.5);
        pen(c,'M-74 5Q-49 2 -37 5M-28 5L-20 5M21 5Q43 3 53 5','#ffe6d680',1.6);
        c.restore();
        pool(c,'#ed9da6','#e48994',1.3,x=>h-11+1.75*Math.sin(x/51+dt*.0024)+1.08*Math.cos(x/27-dt*.0017)+10*(1-u));
    };
}

function gaugeTexture(c: Ctx, p: Path2D, w: number, h: number) {
    c.save();
    c.clip(p);
    c.fillStyle = '#ffe6ed0a';
    for (let j=-20; j<=20; j++) c.fillRect(j*11-2,-230,3+((j+50)*7)%5,460);
    c.beginPath();
    for (let j=-34; j<=34; j++) for (let k=-20; k<=20; k++) {
        const x = 6.25*(j+(k&1)*.5), y = 6.25*k;
        const t = smooth((Math.sqrt(.45*(x/w)**2+.94*(y/h)**2)-.24)/.77);
        if (t<=.02) continue;
        const radius = .19+t*1.54;
        c.moveTo(x+radius,y);
        c.arc(x,y,radius,0,TAU);
    }
    c.fillStyle = '#ea849e50';
    c.fill();
    c.restore();
}

function gaugeWaves(c: Ctx, w: number, h: number, dt: number, crest: number, bubbles: number[][]) {
    const t = dt*.006;
    const level = h*.79+12*(1-ease(dt/370))-h*.065*crest;
    const wave = (x: number, phase: number)=>level+3*phase+Math.sin(x/20+phase*t)*4+2.1*Math.cos(x/8-t)+5*crest*Math.sin(x/32-t);
    pool(c,'#a32c5e','#db6894',1.5,x=>wave(x,-1));
    const front = pool(c,'#d14b78','#e594ac',2,x=>wave(x,1));
    c.save();
    c.clip(front);
    c.beginPath();
    for (let x=-210; x<=190; x+=11) {
        c.moveTo(x,h+23);
        c.lineTo(x+33,h-45);
    }
    c.strokeStyle = '#7a173d4a';
    c.lineWidth = 3.5;
    c.stroke();
    c.restore();
    for (const [u,a,s] of bubbles) {
        const q = (dt/997+a)%1;
        spot(c,w*u+2*Math.sin(q*7+a*4),level+13-q*(20+10*Math.abs(u)),s*(1-q*.85),'#e594acbe');
    }
}

function splash(c: Ctx, x: number, y: number, dt: number) {
    for (let j=0; j<4; j++) {
        const q = clamp((dt-170-29*j)/565);
        if (!q || q>=1) continue;
        const dy = j%2 ? -53 : 36, dx = (j+1)*7;
        c.save();
        c.translate(x+dx*ease(q),y+q*dy+26*q*q);
        c.rotate(-Math.PI/2+Math.atan2(dy+26*q,dx));
        const s = (.39+.13*(j%2))*Math.sin(q*Math.PI);
        c.scale(s,s*1.36);
        paint(c,new Path2D('M0 -12Q-12 8 0 10Q12 8 0 -12Z'),'#d14b78','#230e1e',2.2);
        c.restore();
    }
}

export const liquids = {
    milk:  {fill:'#fff0dc',edge:'#461c36',width:6,hearts:'#df6886',ink:'#5f203d',drops:[-.32,-.158,.46]},
    heart: {fill:'#f9b4bd',edge:'#3d142e',width:7,hearts:'#dc3d65',ink:'#661833',drops:[-.24,.13,.45]},
    honey: {fill:'#361c2e',edge:'#230e1e',width:9,hearts:'#d14b78',ink:'#230e1e',drops:[-.63,-.22,-.061,.49]},
};

export function liquidSkin(base: Ctx, p: Path2D, g: import('../models/reactionShape').BubbleGeometry,
    kind: keyof typeof liquids, seed: number) {
    const {w,h,input} = g;
    const palette = liquids[kind], edge = input.edge ?? palette.edge;
    const milk = kind==='milk', gauge = kind==='honey';
    const pointed = kind==='heart' && g.outline==='heart';
    paint(base,p,input.fill ?? palette.fill,edge,palette.width);
    if (gauge) gaugeTexture(base,p,w,h);
    if (kind==='heart') paint(base,p,null,'#d25574',2.4);
    matte(base,p);
    if (kind==='heart') gleam(base,p,w,h);
    const items = charms(p,w,h,seed,kind==='heart' ? 18 : 19);
    const stream = milk ? milkStream(p,w,h) : undefined;
    const r = random(seed+76);
    const bubbles = Array.from({length:milk ? 0 : gauge ? 27 : 17},()=>[r()*2-1,r(),r()*2+.9]);
    const big = gauge ? 1 : 0;
    const drops = pointed ? [pendant(p,w*.61,13,5,158)] :
        (g.vertical?(milk?[-.26,.31]:gauge?[-.31,.08,.48]:[-.21,.24]):palette.drops).map((u,j)=>j===big ? pendant(p,w*u,milk ? 23 : 27,8,20) : pendant(p,w*u,11+j*7%9,4.5+.5*(j%3),68+j*35));
    return (c: Ctx, dt: number, exposed?:(x:number,y:number)=>boolean)=>{
        const crest = gauge ? Math.exp(-(((dt-365)/182)**2)) : 0;
        c.save();
        c.lineJoin = c.lineCap = 'round';
        c.save();
        c.clip(p);
        if (stream) stream(c,dt);
        else if (gauge) gaugeWaves(c,w,h,dt,crest,bubbles);
        else {
            const wave = pool(c,'#d95478','#ffdfd4',2,x=>{
                const level = pointed ? h*(.737-.39*Math.abs(x/w)) : h*.765;
                return level+Math.sin(x/16+dt*.005)*3.6+Math.sin(x/33-dt*.007)*3.1+22*(1-ease(dt/460));
            });
            c.clip(wave);
            for (const [a,b,s] of bubbles) spot(c,w*a,h*(1-((b+dt*.00084)%1)*.46),s,'#ffd6ce8f');
        }
        c.restore();
        paint(c,p,null,milk ? edge : gauge ? '#e594ac' : '#c64b6e',milk ? 2.7 : gauge ? 2 : 1.7);
        const age = dt-(gauge ? 95 : g.duration*.41);
        if (pointed&&(!exposed||exposed(0,h))) bead(c,[0,h-6,31,9,30],age);
        for (const drop of drops) drop(c,age,milk,exposed);
        const seen=exposed?items.filter(d=>exposed(d.x,d.y)):items;
        drawHearts(c,seen,palette.hearts,palette.ink,milk,1+crest*.12);
        if (gauge&&seen.length) splash(c,seen[0].x,seen[0].y,dt);
        c.restore();
    };
}
