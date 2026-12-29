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
