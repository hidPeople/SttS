import { renderScale } from '../models/renderResolution';
/** Bundled font is loaded before Phaser measures or rasterizes any UI text. */
export const GAME_FONT = '"KeiJi", Arial, "Yu Gothic", sans-serif';

/** Floating battle text uses the bundled face for both Japanese and Latin glyphs. */
export const BATTLE_EFFECT_FONT = `"Nikumaru", "Bahnschrift", "Noto Sans JP", ${GAME_FONT}`;

/** Calibrated at the game's 1280×720 design size for the bundled KeiJi font. */
export function uiTextResolution(displayPx: number, bold: boolean): number {
  // At FHD the small type is rasterized 1:1 and larger glyphs at 2x device pixels.
  return (displayPx <= (bold ? 12 : 16) ? 1 : 2) * renderScale;
}

export async function loadGameFont(): Promise<void> {
  const fonts = [
    new FontFace('KeiJi', `url("${new URL('../../assets/font/Kei_Ji-P.ttf', import.meta.url).href}")`),
    new FontFace('Nikumaru', `url("${new URL('../../assets/font/07にくまるフォント.otf', import.meta.url).href}")`),
  ];
  await Promise.all(fonts.map(async face => {
    try {
      document.fonts.add(await face.load());
    } catch (error) {
      console.warn(`${face.family} の読み込みに失敗しました。代替フォントを使用します。`, error);
    }
  }));
  document.documentElement.style.setProperty('--game-font', GAME_FONT);
}
