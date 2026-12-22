import type { BubbleGeometry } from '../models/reactionShape';

type JoinPanel = { path: Path2D; x: number; y: number; m: DOMMatrix2DInit; art: { p: Path2D } };
export function prepareJoin(
    geometry: BubbleGeometry & { x:number; y:number; rows:string[]; font:number },
    outlines: Path2D[], images: CanvasImageSource[], delay: number, helpers: object
): (ctx: CanvasRenderingContext2D, panels: JoinPanel[], scale:number, elapsed:number, progress:number, opacity:number) => void;
