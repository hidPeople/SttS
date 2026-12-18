// Game coordinates. Leave one icon of clear space beside Settings, on every row.
export const settingsBounds = { x: 1220, y: 28, width: 100, height: 36 };

export function relicGrid({ x, iconSize }, gap) {
    const step = Math.max(1, iconSize + gap);
    const limit = settingsBounds.x - settingsBounds.width / 2 - iconSize;
    const columns = Math.max(1, 1 + Math.floor((limit - x - iconSize / 2) / step));
    return {
        columns,
        offset(index) {
            return { x: index % columns * step, y: Math.floor(index / columns) * step };
        },
    };
}
