import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const voiceDir = fileURLToPath(new URL('../../assets/voice/', import.meta.url));
const output = new URL('../../src/data/voiceSilence.json', import.meta.url);
const settings = {
  thresholdDbFS: -45,
  minimumSilenceMs: 80,
  preferredSilenceMs: 180,
  preferredCandidateCount: 3,
  leadInMs: 40,
  minimumFollowingSoundMs: 120,
  minimumRemainingMs: 250,
};

function audioFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return audioFiles(file);
    return entry.isFile() && /\.(mp3|wav|ogg|opus|m4a|flac|aac|webm)$/i.test(entry.name) ? [file] : [];
  });
}

function analyze(file) {
  const filter = `asetpts=N/SR/TB,silencedetect=noise=${settings.thresholdDbFS}dB:d=${settings.minimumSilenceMs / 1000}`;
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-nostats', '-xerror', '-i', file,
    '-map', '0:a:0', '-af', filter, '-progress', 'pipe:1', '-f', 'null', '-'],
  { encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error(`FFmpeg failed for ${file}\n${run.stderr}`);
  const elapsed = [...run.stdout.matchAll(/^out_time_us=(\d+)/gm)].at(-1);
  const durationMs = Math.round(Number(elapsed?.[1]) / 1000);
  if (!(durationMs > 0)) throw new Error(`Missing decoded duration: ${file}`);

  // The filter measures the decoded timeline across all channels, without downmixing.
  const ranges = [];
  let startMs;
  for (const m of run.stderr.matchAll(/\bsilence_(start|end): ([\d.eE+-]+)/g)) {
    const timeMs = Math.round(Number(m[2]) * 1000);
    if (m[1] === 'start' && startMs === undefined) {
      startMs = timeMs;
    } else if (m[1] === 'end' && startMs !== undefined && timeMs > startMs && timeMs <= durationMs + 1) {
      ranges.push({ startMs, endMs: Math.min(timeMs, durationMs) });
      startMs = undefined;
    } else {
      throw new Error(`Invalid silence boundaries: ${file}, ${m[0]}`);
    }
  }
  if (startMs !== undefined) throw new Error(`Missing silence end: ${file}`);

  const usable = ranges.filter(({ endMs }, i) =>
    durationMs - endMs >= settings.minimumRemainingMs &&
    (ranges[i + 1]?.startMs ?? durationMs) - endMs >= settings.minimumFollowingSoundMs);
  const preferred = usable.filter(range => range.endMs - range.startMs >= settings.preferredSilenceMs);
  const candidates = preferred.length >= settings.preferredCandidateCount ? preferred : usable;
  for (const range of candidates) range.playFromMs = range.endMs - settings.leadInMs;
  return { durationMs, sha256: createHash('sha256').update(readFileSync(file)).digest('hex'), ranges };
}

const files = audioFiles(voiceDir).sort();
if (!files.length) throw new Error('No audio files under assets/voice/');
const tracks = {};
for (const file of files) {
  const id = path.relative(voiceDir, file).split(path.sep).join('/');
  tracks[id] = analyze(file);
}
// Keep each measured interval on one line for inspection and version-control diffs.
const json = JSON.stringify({ settings, tracks }, null, 2).replace(
  /\{\n\s+"startMs": (\d+),\n\s+"endMs": (\d+)(?:,\n\s+"playFromMs": (\d+))?\n\s+\}/g,
  (_, start, end, cue) => `{ "startMs": ${start}, "endMs": ${end}${cue ? `, "playFromMs": ${cue}` : ''} }`) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8').replaceAll('\r\n', '\n') !== json) throw new Error('Voice silence map is out of date.');
} else {
  writeFileSync(output, json);
}
const ranges = Object.values(tracks).flatMap(track => track.ranges);
console.log(`${files.length} tracks, ${ranges.length} silent intervals, ${ranges.filter(r => r.playFromMs !== undefined).length} playback candidates.`);
