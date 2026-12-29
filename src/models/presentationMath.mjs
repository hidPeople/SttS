// Pure calculations shared by the game and the editor. No renderer or data imports.
const clamp=n=>Math.max(0,Math.min(1,n));
const ratio=(t,d)=>d>0?clamp(t/d):1;
export function promptBrightness(t,c){
    const wave=(1-Math.cos(t/Math.max(1,c.cycleDuration)*Math.PI*2))/2;
    return Math.round(255*(1-(1-clamp(c.minBrightness))*wave))/255;
}
export function holdProgress(t,c){
    if(t>=c.openMs)return 1;
    return t<c.progressStartMs?0:ratio(t,Math.max(1,c.openMs));
}
export function tintMs(c,cycle){
    return Math.min(Math.max(1,cycle)*Math.min(.9,Math.max(.05,c.tintRatio)),Math.max(0,c.maxTintDuration));
}
export function autoWait(text,c){
    const weight=Array.from(text.replace(/[\r\n]/g,'')).reduce((n,ch)=>n+
        (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff00-\uffef]/u.test(ch)?c.japaneseWeight:c.latinWeight),0);
    return Math.max(0,c.baseMs)+weight*Math.max(0,c.perCharacterMs);
}

export function repeatVolume(mix,elapsed){
    if(elapsed<(mix?.gapMs??12))return undefined;
    return elapsed<245?mix?.repeatGain??1:1;
}

export function portraitStamp(mark,rule,style,height,art,a,b){
    const scale = mark.besideM ? 1 : style.partScale[mark.part];
    const stampH = Math.max(1, height * rule.heightRatio * scale * (0.8 + 0.4 * mark.size));
    const stampW = stampH * art.naturalWidth / art.naturalHeight;
    const spread = mark.part === 'M' ? 0 : height * style.spreadRatio;
    const radius = mark.besideM ? height * (rule.unconnectedMOffsetRatio ?? 0) : 0;
    const angle = mark.dy * Math.PI / 4;
    const sideX = radius * Math.cos(angle) * (mark.dx < 0.5 ? -1 : 1);
    const sideY = -radius * Math.sin(angle);
    const anchorY = rule.anchorY ?? (mark.part === 'B' ? style.bAnchorY : style.anchorY);
    const x = a.x + (b.x - a.x) * mark.blend + (2 * mark.dx - 1) * spread + sideX - stampW / 2;
    const y = a.y + (b.y - a.y) * mark.blend + (2 * mark.dy - 1) * spread + sideY - stampH * anchorY;

    return {stampW,stampH,x,y};
}

export function flightPose(start,end,arc,t){
    return {x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t-4*arc*t*(1-t),
        angle:start.angle+(end.angle-start.angle)*t,scale:start.scale+(end.scale-start.scale)*t};
}

export function spriteCount(effect,amount,explicitCount){
    const count=explicitCount!==undefined ? Math.max(0,Math.ceil(explicitCount)) : effect.count
        ? Math.min(effect.count.max,Math.max(1,Math.ceil(Math.max(1,amount)/effect.count.amountPerSprite))) : 1;
    return effect.uniqueSprites ? Math.min(count,new Set(effect.spriteIds).size) : count;
}

export function spriteTravel(motion,width,angle,scale=1){
    const distance=width*motion.distanceRatio*scale;
    return {x:Math.cos(angle)*distance,y:Math.sin(angle)*distance*motion.verticalRatio};
}
