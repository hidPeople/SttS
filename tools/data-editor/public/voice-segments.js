// All offsets are decoded milliseconds from the start of the file.
export function voiceSegments(track, leadInMs) {
    const points = new Map([[0, { start: 0, silence: false, recommended: false }]]);
    for (const range of track.ranges) {
        const start = range.playFromMs ?? Math.max(range.startMs, range.endMs - leadInMs);
        if (start < track.durationMs) points.set(start, { start, silence: true, recommended: range.playFromMs !== undefined });
    }
    const segments = [...points.values()].sort((a, b) => a.start - b.start);
    return segments.map((point, i) => ({ ...point, end: segments[i + 1]?.start ?? track.durationMs }));
}

export function selectedIntervals(segments, selected) {
    const runs = [];
    for (const segment of segments) {
        if (!selected.has(segment.start)) continue;
        const last = runs.at(-1);
        if (last?.end === segment.start) last.end = segment.end;
        else runs.push({ start: segment.start, end: segment.end });
    }
    return runs;
}

// Keep deleted boundaries available to the editor while active intervals cover the entire file.
export function reviewIntervals(original, manual, removed, duration) {
    const rows = [...original, ...manual.map(start => ({start, manual:true, silence:true, recommended:false}))]
        .sort((a,b) => a.start - b.start);
    const deleted = new Set(removed.map(point => point.start));
    let next = duration;
    for (let i = rows.length - 1; i >= 0; i--) {
        const point = rows[i];
        const isDeleted = deleted.has(point.start);
        rows[i] = {...point, end:isDeleted ? rows[i + 1]?.start ?? duration : next, deleted:isDeleted};
        if (!isDeleted) next = point.start;
    }
    return rows;
}

// Keep the run spanning the file boundary together (e.g. 8,9,0,1,4).
export function selectedRuns(segments, selected) {
    const runs = selectedIntervals(segments, selected);
    if (segments.length > 1 && runs[0]?.start === 0 && runs.at(-1).end === segments.at(-1).end) {
        if (runs.length === 1) {
            const tail = segments.at(-1);
            runs[0].end = tail.start;
            runs.unshift({start:tail.start, end:tail.end});
        } else {
            runs.unshift(runs.pop());
        }
    }
    return runs;
}

// The head can always audition. Only enabled cues stop playback, including on later laps.
export function cueRuns(duration, enabled, start, minimumMs = 0) {
    if (duration <= 0 || (start !== 0 && !enabled.has(start))) return [];
    const earliest = start + Math.max(1, minimumMs);
    let stopAt = Infinity;
    for (const ms of enabled) {
        const lap = Math.max(0, Math.ceil((earliest - ms) / duration));
        stopAt = Math.min(stopAt, ms + lap * duration);
    }
    // With no enabled cues, the end of the file is the only stopping point.
    if (!enabled.size) stopAt = Math.ceil(earliest / duration) * duration;
    const runs = [];
    for (let at = start; at < stopAt;) {
        const offset = at % duration;
        const length = Math.min(duration - offset, stopAt - at);
        runs.push({start:offset, end:offset + length});
        at += length;
    }
    return runs;
}

export function segmentAt(segments, ms) {
    let low = 0, high = segments.length;
    while (low + 1 < high) {
        const mid = Math.floor((low + high) / 2);
        if (segments[mid].start <= ms) low = mid;
        else high = mid;
    }
    return low;
}
