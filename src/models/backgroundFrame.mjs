// Share the source rectangle with the editor, Phaser frames and canvas thumbnails.
export function frameSetting(settings, file, scope = '') {
    return settings.overrides[scope]?.[file] ?? settings.images[file] ?? { mode: 'stretch' };
}

export function sourceRect(width, height, setting) {
    if (setting?.mode !== 'crop') return { x: 0, y: 0, width, height };
    const fraction = Math.max(0, Math.min(100, setting.position ?? 50)) / 100;
    if (width * 9 > height * 16) {
        const w = height * 16 / 9;
        return { x: (width - w) * fraction, y: 0, width: w, height };
    }
    const h = width * 9 / 16;
    return { x: 0, y: (height - h) * fraction, width, height: h };
}

export function drawBackground(ctx, image, setting, x, y, width, height) {
    const r = sourceRect(image.naturalWidth, image.naturalHeight, setting);
    ctx.drawImage(image, r.x, r.y, r.width, r.height, x, y, width, height);
}
