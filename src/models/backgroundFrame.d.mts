export type Framing = { mode: 'stretch' } | { mode: 'crop'; position: number };
type Settings = { images: Record<string, Framing>; overrides: Record<string, Record<string, Framing>> };
export function frameSetting(settings: Settings, file: string, scope?: string): Framing;
export function sourceRect(width: number, height: number, setting?: Framing): { x: number; y: number; width: number; height: number };
export function drawBackground(ctx: CanvasRenderingContext2D, image: HTMLImageElement, setting: Framing | undefined,
  x: number, y: number, width: number, height: number): void;
