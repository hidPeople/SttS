import { relicGrid, settingsBounds } from '../../../src/models/relicLayout.mjs';
import { drawBackground } from '../../../src/models/backgroundFrame.mjs';
import { paintSmoke, smokeHeight, smokeOffset, smokeSweep, tintSmoke } from '../../../src/models/handBackground.mjs';

// Shared by the placement preview and the turn colour/speed controls.
export function handSmokePreview() {
    const image = new Image();
    let sweep;
    image.src = '/asset?name=overlay/HandBackground.png';
    function layer(mirror) {
        const tile = document.createElement('canvas');
        let pattern, settledColor, lastSolid, offset;
        return (ctx, width, bottom, playerColor, enemyColor, alpha, speed, requestedHeight, solidHeight, delta) => {
            const height = smokeHeight(requestedHeight, solidHeight);
            const color = sweep.enemy ? enemyColor : playerColor;
            offset = smokeOffset(offset ?? (mirror ? width / 3 : 0), speed, delta, width);
            if (!pattern || solidHeight !== lastSolid || tile.height !== height || tile.width !== width) {
                tile.width = width; tile.height = height;
                paintSmoke(tile.getContext('2d'), image, color, height, solidHeight);
                pattern = ctx.createPattern(tile, 'repeat-x');
                settledColor = color; lastSolid = solidHeight;
            }
            if (sweep.progress !== 1 || settledColor !== color) {
                tintSmoke(tile.getContext('2d'),playerColor,enemyColor,sweep,offset/width,mirror);
                pattern = ctx.createPattern(tile, 'repeat-x');
                settledColor = sweep.progress === 1 ? color : undefined;
            }
            ctx.save();
            ctx.globalAlpha *= alpha;
            ctx.fillStyle = pattern;
            ctx.translate(offset, bottom - height);
            if (mirror) ctx.scale(-1, 1);
            ctx.fillRect(mirror ? offset - width : -offset, 0, width, height);
            ctx.restore();
        };
    }
    const back = layer(true), front = layer(false);
    return (ctx, width, bottom, config, enemy = false, delta = 0, solidHeight = config.solidHeight) => {
        if (!image.naturalWidth) return;
        sweep ??= smokeSweep(enemy);
        sweep.advance(enemy, delta, config.turnFadeMs);
        back(ctx, width, bottom, config.backPlayerColor, config.backEnemyColor, config.backAlpha, config.backSpeed, config.backHeight, solidHeight, delta);
        front(ctx, width, bottom, config.frontPlayerColor, config.frontEnemyColor, config.frontAlpha, config.frontSpeed, config.frontHeight, solidHeight, delta);
    };
}
// Coordinates match the game's top-centred portrait with an outer battle scale.
export function previewGamePoint(clientX, clientY, bounds, canvas, config) {
    const zoom = Math.min(canvas.width / config.width, canvas.height / config.height);
    return {
        x: ((clientX - bounds.left) * canvas.width / bounds.width - (canvas.width - config.width * zoom) / 2) / zoom,
        y: ((clientY - bounds.top) * canvas.height / bounds.height - (canvas.height - config.height * zoom) / 2) / zoom,
    };
}
export function draggedPlacement(start, from, to, config) {
    const round = value => Math.round(value * 10) / 10;
    return { offsetX: round(start.offsetX + (to.x - from.x) / config.player.scale), offsetY: round(start.offsetY + (to.y - from.y) / config.player.scale) };
}
export function portraitGameRect(image, placement, config, fainted = false) {
    const scale=config.player.scale;
    const height=placement.displayHeight*scale;
    const width=height*image.naturalWidth/image.naturalHeight;
    const centerX=config.player.x+(placement.offsetX??0)*scale;
    return {x:centerX-width/2,y:config.player.y+(fainted?config.player.faintOffset:0)+(placement.offsetY??0)*scale,width,height};
}
export function handPreviewRects(config,count) {
    const h=config.hand,total=Math.min(Math.max(0,count-1)*h.gap,h.maxX-h.minX);
    return Array.from({length:count},(_,i)=>{
        const x=h.centerX-total/2+(count>1?i*total/(count-1):0);
        const offset=Math.max(-1,Math.min(1,(x-h.centerX)/h.bendRange));
        return {x,y:h.y+offset*offset*h.bendY,angle:offset*h.bendAngle,width:h.width,height:h.height};
    });
}
export function drawPortraitGame(ctx,image,placement,config,options={}) {
    const {width,height}=ctx.canvas;
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#101720';ctx.fillRect(0,0,width,height);
    const zoom=Math.min(width/config.width,height/config.height);
    ctx.save();ctx.translate((width-config.width*zoom)/2,(height-config.height*zoom)/2);ctx.scale(zoom,zoom);
    ctx.beginPath();ctx.rect(0,0,config.width,config.height);ctx.clip();
    ctx.fillStyle='#394149';ctx.fillRect(0,0,config.width,config.height);
    if(options.background?.complete&&options.background.naturalWidth) drawBackground(ctx,options.background,options.framing,0,0,config.width,config.height);
    const rect=portraitGameRect(image,placement,config,options.fainted);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    if(image.complete&&image.naturalWidth&&Number.isFinite(rect.width)&&rect.height>0) ctx.drawImage(image,rect.x,rect.y,rect.width,rect.height);
    const label=(text,x,y,color='#f3f6fa')=>{ctx.fillStyle=color;ctx.font='20px sans-serif';ctx.fillText(text,x,y);};
    const panel=(r,color,text)=>{ctx.fillStyle=color;ctx.fillRect(r.x,r.y,r.width,r.height);if(text)label(text,r.x+10,r.y+26);};
    if(options.hud!==false) {
        options.smoke?.(ctx,config.width,config.height,config.overlay,options.enemyTurn,options.delta ?? 0);
        for(const [offset,color,text] of [[0,'#39b769','HP'],[config.epOffset,'#f28ac6','EP']]) {
            const hp=config.hp;panel({x:hp.x,y:hp.y+offset-hp.height/2,width:hp.width,height:hp.height},color);
            label(text,hp.x+hp.width/2-12,hp.y+offset+7,'#111');
        }
        const {x,y,width,height}=settingsBounds;
        panel({x:x-width/2,y:y-height/2,width,height},'#41536b','設定');
        const gap=config.icons.gap,grid=relicGrid(config.relics,gap);
        for(const [row,name] of [[config.statuses,'状態'],[config.relics,'R']]) for(let i=0;i<3;i++) {
            const cols=Math.max(1,Math.floor(config.icons.statusColumns));
            const pos=row===config.relics?grid.offset(i):{x:i%cols*(row.iconSize+gap),y:Math.floor(i/cols)*(row.iconSize+config.icons.statusRowGap)};
            panel({x:row.x+pos.x-row.iconSize/2,y:row.y+pos.y-row.iconSize/2,width:row.iconSize,height:row.iconSize},'#725566');
            label(name,row.x+pos.x-14,row.y+pos.y+7);
        }
        panel(config.energy,'rgba(24,34,48,.95)','ENERGY');
        panel(config.log,'rgba(13,18,24,.78)','ログ');
        ctx.strokeStyle='#40526a';ctx.lineWidth=2;ctx.strokeRect(config.log.x,config.log.y,config.log.width,config.log.height);
        for(const card of handPreviewRects(config,options.handCount??5)) {
            ctx.save();ctx.translate(card.x,card.y);ctx.rotate(card.angle*Math.PI/180);
            panel({x:-card.width/2,y:-card.height/2,width:card.width,height:card.height},'#28344a','カード');
            ctx.strokeStyle='#bc995a';ctx.strokeRect(-card.width/2,-card.height/2,card.width,card.height);ctx.restore();
        }
    }
    if(options.anchor!==false){
        ctx.strokeStyle='#80ffbf';ctx.lineWidth=2;ctx.beginPath();
        const anchorY=config.player.y+(options.fainted?config.player.faintOffset:0);
        ctx.moveTo(config.player.x-10,anchorY);ctx.lineTo(config.player.x+10,anchorY);ctx.moveTo(config.player.x,anchorY-10);ctx.lineTo(config.player.x,anchorY+10);ctx.stroke();
    }
    options.drawAnchors?.(ctx, rect, {x: 0, y: config.player.y, width: config.player.x * 2, height: config.height - config.player.y});
    ctx.restore();return rect;
}
