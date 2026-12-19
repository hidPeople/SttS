import { buildVoiceIndex } from '../../scripts/voice-index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { atomicWrite } from './transaction.mjs';
import { voiceSegments } from '../../src/models/voiceSegments.mjs';

const reviewFile = 'src/data/voiceReview.json';
const digest = value => createHash('sha256').update(value).digest('hex');
const readMap = async root => JSON.parse(await fs.readFile(path.join(root, 'src/data/voiceSilence.json'), 'utf8'));
async function readReviews(root) {
    try { return JSON.parse(await fs.readFile(path.join(root, reviewFile), 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return {}; throw error; }
}
function getTrack(map, name) {
    if (typeof name !== 'string' || !Object.hasOwn(map.tracks, name)) throw Error('音源が無音位置マップにありません。');
    return map.tracks[name];
}
const revision = review => digest(JSON.stringify(review ?? null));

export async function conversationVoiceCatalog(root) {
    const [map,reviews]=await Promise.all([readMap(root),readReviews(root)]);
    const index=buildVoiceIndex(map,reviews);
    for(const [file,track] of Object.entries(index)){
        track.sha256=map.tracks[file].sha256;
        track.duration=map.tracks[file].durationMs;
    }
    return index;
}

export async function loadVoiceReview(root, name) {
    const map = await readMap(root);
    if (name === null) return { files: Object.keys(map.tracks) };
    const track = getTrack(map, name);
    const saved = (await readReviews(root))[name];
    const segments = voiceSegments(track, map.settings.leadInMs);
    const mapRevision = revision([track.sha256, segments]);
    const stale = Boolean(saved && saved.mapRevision !== mapRevision);
    return { durationMs: track.durationMs, sha256: track.sha256, segments, mapRevision, revision: revision(saved), stale, supportsClimax: true,
        enabled: saved && !stale ? saved.enabled : segments.filter(p => p.recommended).map(p => p.start),
        stopOnly: saved && !stale ? saved.stopOnly ?? [] : [],
        baseTempo: saved && !stale ? saved.baseTempo ?? null : null,
        peaks: saved && !stale ? saved.peaks : [],
        peakEnds: saved && !stale ? saved.peakEnds ?? [] : [],
        titleSigil: saved && !stale ? saved.titleSigil ?? [] : [],
        headTouch: saved && !stale ? saved.headTouch ?? [] : [],
        aftershockBreath: saved && !stale ? saved.aftershockBreath ?? [] : [],
        hpDamage: saved && !stale ? saved.hpDamage ?? [] : [],
        gaggedRelease: saved && !stale ? saved.gaggedRelease ?? [] : [],
        manual: saved && !stale ? saved.manual ?? [] : [],
        removed: saved && !stale ? saved.removed ?? [] : [] };
}

function validateIntervals(intervals, boundaries, label, validateExtra) {
    if (!Array.isArray(intervals)) throw Error(label + 'の形式が不正です。');
    const sorted = intervals.map(range => {
        if (!range || !boundaries.has(range.start) || !boundaries.has(range.end) || range.start >= range.end)
            throw Error(label + 'の開始と終了を確認してください。');
        const result = {start: range.start, end: range.end};
        if (validateExtra) validateExtra(range, result);
        return result;
    }).sort((a, b) => a.start - b.start || a.end - b.end);
    if (sorted.some((range, i) => i > 0 && range.start === sorted[i - 1].start && range.end === sorted[i - 1].end))
        throw Error(label + 'に同じ開始・終了時刻の区間が複数あります。');
    return sorted;
}

export async function saveVoiceReview(root, data) {
    // The server's mutation lock covers this entire read/validate/write operation.
    const current = await loadVoiceReview(root, data.name);
    if (!current.segments || current.mapRevision !== data.mapRevision || current.revision !== data.revision)
        throw Error('素材か設定が更新されました。ページを再読み込みして確認してください。');
    const starts = new Set(current.segments.map(p => p.start));
    const manual = data.manual ?? current.manual, removed = data.removed ?? current.removed;
    if (!Array.isArray(manual) || !manual.every(ms => Number.isInteger(ms) && ms > 0 && ms < current.durationMs && !starts.has(ms))
        || new Set(manual).size !== manual.length) throw Error('手動区切りの時刻が不正です。');
    for (const ms of manual) starts.add(ms);
    if (!Array.isArray(removed) || !removed.every(p => p && p.start > 0 && starts.has(p.start) && typeof p.enabled === 'boolean'))
        throw Error('削除した区切りが不正です。');
    const deleted = new Set(removed.map(p => p.start));
    if (deleted.size !== removed.length || !Array.isArray(data.enabled) || !data.enabled.every(ms => starts.has(ms) && !deleted.has(ms)))
        throw Error('無効な無音地点です。');
    const stopOnly = data.stopOnly === undefined ? current.stopOnly : data.stopOnly;
    if (!Array.isArray(stopOnly) || !stopOnly.every(ms => starts.has(ms) && !deleted.has(ms) && !data.enabled.includes(ms)))
        throw Error('終了点はランダム開始・削除済みの地点と重複できません。');
    const boundaries = new Set([0, ...starts, current.durationMs]);
    const peaks = validateIntervals(data.peaks, boundaries, '絶頂区間', (range, peak) => {
        if (range.climax === undefined) return;
        const [climax] = validateIntervals([range.climax], boundaries, '本絶頂区間');
        if (climax.start < peak.start || climax.end > peak.end)
            throw Error('本絶頂区間は対象の絶頂区間内に設定してください。');
        if (deleted.has(climax.start) || deleted.has(climax.end))
            throw Error('本絶頂区間に削除済みの区切りは指定できません。');
        peak.climax = climax;
    });
    const peakEnds = validateIntervals(data.peakEnds === undefined ? current.peakEnds : data.peakEnds, boundaries, '絶頂終了区間');
    const saved = { mapRevision: current.mapRevision, enabled: [...new Set(data.enabled)].sort((a, b) => a - b), peaks };
    const tempo = data.baseTempo === undefined ? current.baseTempo : data.baseTempo;
    if (tempo === false) saved.baseTempo = false;
    else if (tempo !== null) {
        if (deleted.has(tempo.start) || deleted.has(tempo.end))
            throw Error('ベーステンポに削除済みの区切りは指定できません。');
        [saved.baseTempo] = validateIntervals([tempo], boundaries, 'ベーステンポ');
    }
    if (stopOnly.length) saved.stopOnly = [...new Set(stopOnly)].sort((a,b) => a-b);
    const headTouch = validateIntervals(data.headTouch === undefined ? current.headTouch : data.headTouch, boundaries, '頭タッチ区間');
    if (headTouch.length) saved.headTouch = headTouch;
    const titleSigil = validateIntervals(data.titleSigil === undefined ? current.titleSigil : data.titleSigil, boundaries, 'タイトル淫紋タッチ区間');
    if (titleSigil.length) saved.titleSigil = titleSigil;
    const breath = validateIntervals(data.aftershockBreath === undefined ? current.aftershockBreath : data.aftershockBreath, boundaries, '余韻消費区間');
    if (breath.length) saved.aftershockBreath = breath;
    const hpDamage = validateIntervals(data.hpDamage === undefined ? current.hpDamage : data.hpDamage, boundaries, 'ダメージ区間');
    if (hpDamage.length) saved.hpDamage = hpDamage;
    const gaggedRelease = validateIntervals(data.gaggedRelease === undefined ? current.gaggedRelease : data.gaggedRelease, boundaries, 'Gagged解除区間');
    if (gaggedRelease.length) saved.gaggedRelease = gaggedRelease;
    if (peakEnds.length) saved.peakEnds = peakEnds;
    if (manual.length) saved.manual = [...manual].sort((a,b) => a-b);
    if (removed.length) saved.removed = removed.map(({start,enabled,stopOnly}) =>
        ({start,enabled,...(stopOnly === true && !enabled ? {stopOnly:true} : {})})).sort((a,b) => a.start-b.start);
    const reviews = await readReviews(root);
    reviews[data.name] = saved;
    await atomicWrite(path.join(root, reviewFile), JSON.stringify(reviews, null, 2) + '\n');
    return { revision: revision(saved) };
}

export async function voiceBytes(root, name, expectedHash) {
    const track = getTrack(await readMap(root), name);
    const dir = await fs.realpath(path.join(root, 'assets/voice'));
    const file = await fs.realpath(path.resolve(dir, name));
    if (!file.startsWith(dir + path.sep)) throw Error('音源の参照先が不正です。');
    const bytes = await fs.readFile(file);
    if (expectedHash !== track.sha256 || digest(bytes) !== track.sha256)
        throw Error('音源と無音位置マップが一致しません。マップを再生成し、タブを開き直してください。');
    return bytes;
}
