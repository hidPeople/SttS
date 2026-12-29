/** Fixed for a game session. Keep authored coordinates independent of the canvas backing size. */
export type RenderResolution = 'hd' | 'fhd';
export let renderScale: 1 | 1.5 = 1;

export function initializeRenderResolution(setting: RenderResolution): void {
  renderScale = setting === 'fhd' ? 1.5 : 1;
}

/** Phaser pointer positions are already corrected for CSS scaling and letterboxing.
 * Local hit positions and drag coordinates are already in world space. */
export function logical(pixel: number): number { return pixel / renderScale; }
export function snapPixel(position: number): number { return logical(Math.round(position * renderScale)); }
