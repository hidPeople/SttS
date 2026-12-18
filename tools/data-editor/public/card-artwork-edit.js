import { objectSource, propertyKey, sourceValue } from './source-format.js';

export const artworkNumberKeys = ['focusX', 'focusY', 'scale', 'offsetX', 'offsetY', 'rotation', 'edgeFade'];
export const artworkKeys = [...artworkNumberKeys, 'flipX', 'edgeMode'];
export function artworkStep(key) {
  return key === 'scale' ? 0.001 : key === 'rotation' ? 0.1 : 1;
}
export function stepArtworkValue(key, value, direction) {
  const units = Number((value / artworkStep(key)).toFixed(9));
  const target = direction > 0 ? Math.floor(units) + 1 : Math.ceil(units) - 1;
  const min = key === 'scale' ? 0.001 : key === 'edgeFade' ? 0 : -Infinity;
  return Math.max(min, Number((target * artworkStep(key)).toFixed(3)));
}
export function validateArtworkValues(values) {
  if (values.edgeMode !== undefined && !['shrink', 'diffuse'].includes(values.edgeMode)) throw Error('画像の端は縮小ぼかし・拡散ぼかしから選んでください。');
  for (const key of artworkNumberKeys) if (values[key] !== undefined && !Number.isFinite(values[key])) throw Error(`${key} は有限の数値を入力してください。`);
  if (values.flipX !== undefined && typeof values.flipX !== 'boolean') throw Error('flipX は真偽値を指定してください。');
  if (values.scale !== undefined && values.scale <= 0) throw Error('scale は0より大きくしてください。');
  if (values.edgeFade !== undefined && values.edgeFade < 0) throw Error('edgeFade は0以上にしてください。');
}
/** Mirror the current crop around the card center while keeping stored placement offsets. */
export function flipArtworkValues(values) {
  const next = { ...values, flipX: !values.flipX };
  if (values.rotation !== undefined) next.rotation = values.rotation === 0 ? 0 : -values.rotation;
  return next;
}

/** Pointer motion is in screen coordinates; stored offsetX uses the unmirrored axis. */
export function dragArtworkValues(values, dx, dy) {
  return {
    ...values,
    offsetX: Math.round(((values.offsetX ?? 0) + dx * (values.flipX ? -1 : 1)) * 10) / 10,
    offsetY: Math.round(((values.offsetY ?? 0) + dy) * 10) / 10,
  };
}
function rawEntry(parent, entry, source = entry.node.source) {
  const raw = parent.source.slice(entry.start - parent.start, entry.end - parent.start);
  const start = entry.node.start - entry.start;
  return { ...entry, raw: raw.slice(0, start) + source + raw.slice(start + entry.node.source.length) };
}
function placementSource(node, values) {
  validateArtworkValues(values);
  if (!node) return sourceValue(values);
  if (node.kind !== 'object') throw Error('配置の式はTS欄で編集してください。プレビュー保存にはオブジェクト形式が必要です。');
  const keys = new Set();
  const entries = node.entries.flatMap(e => {
    keys.add(e.key);
    if (!artworkKeys.includes(e.key)) return [rawEntry(node, e)];
    if (values[e.key] === undefined && !['number', 'boolean', 'string'].includes(e.node.kind)) throw Error(`${e.key} に式があります。TS欄で編集してください。`);
    return values[e.key] === undefined ? [] : [rawEntry(node, e, sourceValue(values[e.key]))];
  });
  for (const key of artworkKeys) if (!keys.has(key) && values[key] !== undefined) entries.push({ raw: ` ${key}: ${sourceValue(values[key])}` });
  return objectSource(node, entries);
}
/** Only changed battle placements are replaced. Other fields, comments and formatting survive. */
export function updateCardArtworkSource(node, changes) {
  const remaining = new Map(changes);
  const entries = node.entries.map(e => {
    if (!remaining.has(e.key)) return rawEntry(node, e);
    const source = placementSource(e.node, remaining.get(e.key));
    remaining.delete(e.key);
    return rawEntry(node, e, source);
  });
  for (const [key, values] of remaining) entries.push({ raw: ` ${propertyKey(key)}: ${placementSource(null, values)}` });
  return objectSource(node, entries);
}

/** Reset one placement, including slots newly created or removed in this draft. */
export function restoreCardArtworkSource(node, slot, originals) {
  const original = Object.hasOwn(originals, slot) ? originals[slot] : undefined;
  const existing = node.entries.find(e => e.key === slot);
  if (existing?.node.source === original) return node.source;
  if (existing && original !== undefined) {
    const start = existing.node.start - node.start;
    return node.source.slice(0, start) + original + node.source.slice(start + existing.node.source.length);
  }
  const entries = node.entries.filter(e => e !== existing).map(e => rawEntry(node, e));
  if (!existing) {
    const keys = Object.keys(originals);
    const next = entries.findIndex(e => keys.indexOf(e.key) > keys.indexOf(slot));
    entries.splice(next < 0 ? entries.length : next, 0, { raw: ` ${propertyKey(slot)}: ${original}` });
  }
  return objectSource(node, entries);
}
