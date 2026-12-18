export const settingsBounds: Readonly<{ x: number; y: number; width: number; height: number }>;
export function relicGrid(layout: { x: number; iconSize: number }, gap: number): {
    columns: number;
    offset(index: number): { x: number; y: number };
};
