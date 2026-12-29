export function smokeHeight(height: number, solidHeight: number): number;
export function paintSmoke(ctx: CanvasRenderingContext2D, image: CanvasImageSource, color: string, height: number, solidHeight: number): void;
export function smokeOffset(x: number, speed: number, deltaMs: number, width: number): number;
export const SMOKE_EDGE: number;
export interface SmokeSweep {
    enemy: boolean;
    progress: number;
    advance(target: boolean, deltaMs: number, duration: number): SmokeSweep;
}
export function smokeSweep(initialEnemy?: boolean): SmokeSweep;
export function tintSmoke(ctx: CanvasRenderingContext2D, player: string, enemy: string, sweep: SmokeSweep, offset: number, mirror: boolean): void;
