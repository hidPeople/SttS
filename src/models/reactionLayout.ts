import type { ReactionBubble, ReactionCry } from './types';

export type Reaction = { text: string; speech: boolean; bubble: ReactionBubble; cry?: ReactionCry; link?: string };

// Shared by the fixed-position battle slot and the seekable playback study.
import placement from '../data/reactionPlacement.json';
export const defeatFadeMs = placement.placement.defeatFadeMs;
export const defeatReactionAlpha = (elapsedMs:number, fadeMs=defeatFadeMs) => Math.max(0, Math.min(1, 1 - elapsedMs / fadeMs));
export const peakHandoffMs = (leadMs:number, handoffMs=placement.placement.handoffMs) => Math.max(0,leadMs) + handoffMs;

export function reactionLine(bubble: ReactionBubble, line: string): Reaction {
  // The log may also put quotation marks around a thought.
  const value = line.trim().replace(/^(?:「([\s\S]*)」|"([\s\S]*)")$/, '$1$2').trim();
  const thought = /^(?:（[\s\S]*）|\([\s\S]*\))$/.test(value);
  return { bubble, speech: !thought, text: thought ? value.slice(1, -1).trim() : value };
}

// Penalize awkward breaks, especially inside a word or a run of punctuation.
function penalty(a: string, b: string) {
  if (/^[、。！？!?…♡」）)っゃゅょー.,]/u.test(b) || /[「（(]/u.test(a)) return 500;
  if (/[！？!?]/u.test(a)) return 0;
  if (/[。、.,…♡\s]/u.test(a)) return 3;
  if (/[a-z]/i.test(a) && /[a-z]/i.test(b)) return 700;
  return 27;
}

export function reactionLayout(value: string, size: number, maxWidth: number, measure: (s: string) => number) {
  // Keep a spacing dakuten with its base even at a column break. Both writing
  // directions share the breaks selected with the horizontal half-em advance.
  const chars = value.trim().replace(/\s+/gu, ' ').match(/[^\s゛]゛|./gu) ?? [];
  const widths = [0];
  for (const ch of chars) {
    const width = ch.endsWith('゛') ? (ch === '゛' ? 0 : measure(ch.slice(0, -1))) + size / 2 : measure(ch);
    widths.push(widths[widths.length - 1] + width);
  }
  const n = chars.length, total = widths[n];
  const count = total <= maxWidth ? 1 : total <= maxWidth * 2.15 ? 2 : 3;
  let best = Infinity, rows = [value], widest = total;
  const consider = (ends: number[]) => {
    let start = 0, width = 0, cost = 0;
    for (const end of ends) {
      const span = widths[end] - widths[start];
      width = Math.max(width, span);
      cost += 44 * ((span - total / count) / maxWidth) ** 2;
      if (end < n) cost += penalty(chars[end - 1], chars[end]);
      start = end;
    }
    cost += 250 * Math.max(0, width / maxWidth - 1) + 5000 * Math.max(0, width / maxWidth - 1.49);
    if (cost >= best) return;
    best = cost;
    widest = width;
    rows = ends.map((end, i) => chars.slice(ends[i - 1] ?? 0, end).join('').trim());
  };
  if (count === 2) for (let i = 1; i < n; i++) consider([i,n]);
  if (count === 3) for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) consider([i,j,n]);
  const font = size * Math.max(2 / 3, Math.min(1, maxWidth / Math.max(1, widest)));
  return { rows, font, width: Math.min(maxWidth, widest * font / size) };
}
