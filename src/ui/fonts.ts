/** Bundled font is loaded before Phaser measures or rasterizes any UI text. */
export const GAME_FONT = '"KeiJi", Arial, "Yu Gothic", sans-serif';

/** Calibrated at the game's 1280×720 design size for the bundled KeiJi font. */
export function uiTextResolution(displayPx: number, bold: boolean): number {
  return displayPx <= (bold ? 12 : 16) ? 1 : 2;
}

export async function loadGameFont(): Promise<void> {
  const source = new URL('../../font/Kei_Ji-P.ttf', import.meta.url).href;
  const face = new FontFace('KeiJi', `url("${source}")`);
  await face.load();
  document.fonts.add(face);
  document.documentElement.style.setProperty('--game-font', GAME_FONT);
}
