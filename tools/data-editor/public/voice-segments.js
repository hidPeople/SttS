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

// Keep the run spanning the file boundary together (e.g. 8,9,0,1,4).
export function selectedRuns(segments, selected) {
    const runs = [];
    for (const segment of segments) {
        if (!selected.has(segment.start)) continue;
        const last = runs.at(-1);
        if (last?.end === segment.start) last.end = segment.end;
        else runs.push({ start: segment.start, end: segment.end });
    }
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
