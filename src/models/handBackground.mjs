// An opaque base must fit inside the bottom-anchored layer.
export function smokeHeight(height, solidHeight) {
    return Math.max(height, solidHeight);
}

// Bake the white alpha mask only once per colour. The original bottom is slightly translucent.
export function paintSmoke(ctx, image, color, height, solidHeight) {
    const { width: w, height: h } = ctx.canvas;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(image, 0, 0, w, h);
    if (solidHeight > 0) {
        const solidY = (height - solidHeight) * h / height;
        const fade = ctx.createLinearGradient(0, solidY - 20 * h / height, 0, solidY);
        fade.addColorStop(0, 'rgba(255,255,255,0)');
        fade.addColorStop(1, '#ffffff');
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, w, h);
    }
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
}

export function smokeOffset(x, speed, deltaMs, width) {
    const next = (x + speed * deltaMs / 1000) % width;
    return next < 0 ? next + width : next;
}

// Both layers share one screen-space sweep. Finish an in-flight sweep before
// starting the next, even when several turns resolve within a single fade.
export function smokeSweep(initialEnemy = false) {
    let enemy = initialEnemy, progress = 1;
    const state = { enemy, progress, advance };
    function advance(target, deltaMs, duration) {
        if (duration <= 0) {
            enemy = target;
            progress = 1;
        } else {
            if (progress === 1 && target !== enemy) {
                enemy = target;
                progress = 0;
            }
            progress = Math.min(1, progress + deltaMs / duration);
        }
        state.enemy = enemy;
        state.progress = progress;
        return state;
    }
    return state;
}

// Normalized width of the soft edge. At progress 0/1 it lies fully off screen.
export const SMOKE_EDGE = 0.48;

// Canvas fallback and editor. Tint the existing alpha mask in place. Wrap the
// screen-space gradient at the moving texture seam, including for the mirrored layer.
export function tintSmoke(ctx, player, enemy, sweep, offset, mirror) {
    const {width, height} = ctx.canvas;
    const to = sweep.enemy ? enemy : player;
    const from = sweep.enemy ? player : enemy;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    if (sweep.progress === 1 || from === to) {
        ctx.fillStyle = to;
        ctx.fillRect(0, 0, width, height);
    } else {
        if (mirror) {
            ctx.translate(width, 0);
            ctx.scale(-1, 1);
        }
        const edge = ((1 + SMOKE_EDGE) * sweep.progress - offset) * width;
        const split = Math.round((1 - offset) * width);
        const a = parseInt(from.slice(1), 16), b = parseInt(to.slice(1), 16);
        for (const shift of [0, width]) {
            const end = edge + shift;
            const gradient = ctx.createLinearGradient(end, 0, end - SMOKE_EDGE * width, 0);
            for (let i = 0; i <= 8; i++) {
                const t = i / 8;
                const mix = t * t * (3 - 2 * t);
                const channel = bits => Math.round(((a >> bits) & 255) * (1 - mix) + ((b >> bits) & 255) * mix);
                gradient.addColorStop(t, 'rgb(' + channel(16) + ',' + channel(8) + ',' + channel(0) + ')');
            }
            ctx.fillStyle = gradient;
            if (shift === 0) ctx.fillRect(0, 0, split, height);
            else ctx.fillRect(split, 0, width - split, height);
        }
    }
    ctx.restore();
}
