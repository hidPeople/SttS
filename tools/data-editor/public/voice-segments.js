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

// Every checked start contributes one cycle. As in cueRuns, the final cue can
// reach the first checked point of the next lap. Preview controls don't affect it.
export function baseTempoMs({baseTempo, durationMs, enabled, stopOnly}) {
    if (baseTempo === false) return null;
    if (baseTempo) return baseTempo.end - baseTempo.start;
    const starts = new Set(enabled);
    if (!starts.size) return null;
    const points = [...new Set([...starts, ...stopOnly])].sort((a,b) => a-b);
    let total = 0;
    for (const [i, start] of points.entries()) {
        if (starts.has(start)) total += (points[i+1] ?? durationMs + points[0]) - start;
    }
    return total / starts.size;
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

// With looping enabled, the next checked cue can belong to a later lap.
export function cueRuns(duration, enabled, start, minimumMs = 0, stopOnly = [], loop = true) {
    if (duration <= 0 || !enabled.has(start)) return [];
    const earliest = start + Math.max(1, minimumMs);
    let stopAt = loop ? Infinity : duration;
    for (const ms of [...enabled, ...stopOnly]) {
        const lap = Math.max(0, Math.ceil((earliest - ms) / duration));
        stopAt = Math.min(stopAt, ms + lap * duration);
    }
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
