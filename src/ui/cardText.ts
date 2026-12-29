import Phaser from 'phaser';
import { cardLineMetrics, fitCardTextLayout } from '../models/cardTextLayout';
import { CARD_BODY_Y, CARD_BODY_HEIGHT, CARD_BODY_PANEL_HEIGHT, CARD_WIDTH, CARD_FONT, CARD_INK } from './cardPresentation';
import { wrapTextSegments } from './textLayout';
import type { CardTextSegment } from '../models/cardDescription';
import { cardTextResolution } from '../models/cardTextResolution';

export function renderCardText(scene: Phaser.Scene, container: Phaser.GameObjects.Container, resolvedLines: CardTextSegment[][], statusColor = '#e74b86'): void {
  const content = JSON.stringify([resolvedLines, statusColor]);
  if (container.getData('cardTextContent') === content) return;
  container.setData('cardTextContent', content);
  container.removeAll(true);

  container.setScale(1);
  container.setY(CARD_BODY_Y);
  const maxWidth = CARD_WIDTH - 30;
  const maxHeight = CARD_BODY_HEIGHT;
  // Reflow at the final font size, rather than shrinking an already wrapped
  // block (which left unused horizontal space on long descriptions).
  const fitted = fitCardTextLayout(maxHeight, fontSize => {
    const wrapped = wrapCardEffectLines(scene, resolvedLines, maxWidth, fontSize);
    return { ...wrapped, ...cardLineMetrics(wrapped.lines.length, fontSize, wrapped.glyphHeight, maxHeight) };
  });
  const { fontSize, lines: visualLines, lineHeight } = fitted;
  let contentTop = Infinity;
  let contentBottom = -Infinity;

  visualLines.forEach((line, lineIndex) => {
    const lineContainer = scene.add.container(0, lineIndex * lineHeight);
    const textObjects = line.map((segment) => {
      const text = scene.add.text(0, 0, segment.text, {
        fontFamily: CARD_FONT,
        resolution: cardTextResolution(1),
        fontSize: `${fontSize}px`,
        color: segment.color ?? (segment.term ? statusColor : CARD_INK),
        fontStyle: segment.bold ? 'bold' : 'normal',
      });
      text.setOrigin(0, 0.5);
      if (segment.term) text.setData('cardTerm', segment.term);
      return text;
    });
    const totalWidth = textObjects.reduce((sum, text) => sum + text.width, 0);
    // Measure locally so hand animations and preview magnification cannot change layout.
    const lineTop = Math.min(-fontSize / 2, ...textObjects.map((text) => -text.height / 2));
    // Bold digits and adjacent regular glyphs can have different font metrics.
    const underlineY = Math.max(fontSize / 2, ...textObjects.map(text => text.height / 2));
    const lineBottom = underlineY + (textObjects.some(text => text.getData('cardTerm')) ? 0.5 : 0);
    contentTop = Math.min(contentTop, lineContainer.y + lineTop);
    contentBottom = Math.max(contentBottom, lineContainer.y + lineBottom);
    let x = -totalWidth / 2;
    textObjects.forEach((text) => {
      text.setX(x);
      x += text.width;
    });
    lineContainer.add(textObjects);
    textObjects.forEach((text) => {
      if (!text.getData('cardTerm')) return;
      const underline = scene.add.rectangle(text.x, underlineY, text.width, 1, Phaser.Display.Color.HexStringToColor(String(text.style.color)).color);
      underline.setOrigin(0, 0.5);
      lineContainer.add(underline);
    });
    if (totalWidth > maxWidth) {
      lineContainer.setScale(maxWidth / totalWidth, 1);
    }
    container.add(lineContainer);
  });
  if (visualLines.length === 0) return;
  const contentHeight = contentBottom - contentTop;
  const scale = Math.min(1, maxHeight / contentHeight);
  const remainingSpace = CARD_BODY_PANEL_HEIGHT - contentHeight * scale;
  // Usually half a line above the text; tight descriptions leave more room below.
  const topPadding = Math.min(lineHeight * scale / 2, remainingSpace / 3);
  container.setScale(scale);
  container.setY(CARD_BODY_Y - CARD_BODY_PANEL_HEIGHT / 2 + topPadding - contentTop * scale);
}

// Card faces use single-line, unpadded text without letter spacing or stroke.
// Cache Phaser's exact font and height once per size. Measuring a candidate
// with Text.setText would rasterize and upload it for every wrapping step.
const cardFonts = new Map<number, { normal: string; bold: string; height: number }>();
let measureContext: CanvasRenderingContext2D | undefined;

function wrapCardEffectLines(scene: Phaser.Scene, lines: CardTextSegment[][], maxWidth: number, fontSize = 15): { lines: CardTextSegment[][]; glyphHeight: number } {
  const ctx = measureContext ??= document.createElement('canvas').getContext('2d')!;
  let fonts = cardFonts.get(fontSize);
  if (!fonts) {
    const ruler = scene.make.text({ text: '国Ag', style: { fontFamily: CARD_FONT, fontStyle: 'normal', fontSize } }, false);
    try {
      ruler.style.syncFont(ctx.canvas, ctx);
      const normal = ctx.font;
      const height = ruler.height;
      ruler.setFontStyle('bold');
      ruler.style.syncFont(ctx.canvas, ctx);
      fonts = { normal, bold: ctx.font, height: Math.max(fontSize, height, ruler.height) };
      cardFonts.set(fontSize, fonts);
    } finally {
      ruler.destroy();
    }
  }
  const { normal, bold, height: glyphHeight } = fonts;
  const widths = new Map<string, number>();
  const measure = (segment: CardTextSegment) => {
    const key = (segment.bold ? 'b' : 'n') + segment.text;
    const cached = widths.get(key);
    if (cached !== undefined) return cached;
    const font = segment.bold ? bold : normal;
    if (ctx.font !== font) ctx.font = font;
    // Same rounding as Phaser.GameObjects.GetTextSize.
    const width = Math.ceil(ctx.measureText(segment.text).width);
    widths.set(key, width);
    return width;
  };
  const wrapped = lines.flatMap(line => {
    if (line.length && line.every(segment => segment.noWrap)) return [line];
    const rows = wrapTextSegments([line], maxWidth, measure);
    // Avoid shrinking the whole card for a single trailing glyph. The line's
    // existing width fit can absorb a small overrun without changing its height.
    if (rows.length === 2 && rows[1].length === 1 && rows[1][0].text.length === 1
      && !line.some(s => /[\r\n]/.test(s.text))
      && line.reduce((width, s) => width + measure(s), 0) <= maxWidth * 1.05) return [line];
    return rows;
  });
  return { lines: wrapped, glyphHeight };
}
