import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync, spawn } from 'node:child_process';

// Every piece is independently seekable. Keep a short lead-in for the encoder at joins.
const pieceMs = 4000, leadMs = 60, rate = 48000, channels = 2;
const bytesPerMs = rate * channels * 2 / 1000;
const waveWidth = 252;
const opusArgs = ['-map','0:a:0','-ar',String(rate),'-ac',String(channels),'-c:a','libopus','-b:a','128k','-f','ogg','pipe:1'];
// The editor and Vite share one cache even when launched in different directories.
export const projectRoot = fileURLToPath(new URL('../', import.meta.url));
export const voiceCache = path.join(projectRoot, 'node_modules/.cache/stts-voice');
const mapFile = path.join(projectRoot, 'src/data/voiceSilence.json');
const sourceDir = path.join(projectRoot, 'assets/voice');

export function ffmpeg(args, input, maxBuffer) {
  const run = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', ...args], {input, maxBuffer, windowsHide:true});
  if (run.error) throw run.error;
  if (run.status !== 0) throw Error('Voice media preparation failed: ' + run.stderr.toString());
  return run.stdout;
}
export function writeOnce(file, data) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  const tmp = file + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(tmp, data);
  try { fs.renameSync(tmp, file); }
  catch (error) { if (!fs.existsSync(file)) throw error; }
  finally { fs.rmSync(tmp, {force:true}); }
}
function envelope(pcm) {
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
  const peaks = Array(waveWidth).fill(0);
  for (let x = 0; x < waveWidth; x++) {
    const from = Math.floor(x * samples.length / waveWidth), to = Math.floor((x+1) * samples.length / waveWidth);
    for (let i = from; i < to; i += Math.max(1, Math.floor((to-from)/512))) peaks[x] = Math.max(peaks[x], Math.abs(samples[i]));
  }
  const max = Math.max(1,...peaks);
  return Buffer.from(peaks.map(p => Math.round(p * 255 / max)));
}
function bounds(track, part) {
  const index = Number(path.parse(part).name);
  return [Math.max(0,index * pieceMs - leadMs), Math.min(track.duration,(index+1) * pieceMs + leadMs)];
}
function prepare(track, part, pcm) {
  const file = path.join(voiceCache, track.key, part);
  if (fs.existsSync(file)) return file;
  if (part === 'wave.bin') {
    writeOnce(file, envelope(pcm));
  } else {
    const [from,to] = bounds(track,part);
    const input = pcm.subarray(from * bytesPerMs, to * bytesPerMs);
    writeOnce(file, ffmpeg(['-f','s16le','-ar',String(rate),'-ac',String(channels),'-i','pipe:0',...opusArgs], input, 4 * 1024 * 1024));
  }
  return file;
}

// A fresh dev checkout prepares only the requested piece. Keep Vite responsive while FFmpeg runs.
async function prepareDev(track, part, signal) {
  const file = path.join(voiceCache,track.key,part);
  if (fs.existsSync(file)) return file;
  const wave = part === 'wave.bin';
  const [from,to] = wave ? [0,track.duration] : bounds(track,part);
  const args = wave
    ? ['-map','0:a:0','-ac','1','-ar','4000','-f','s16le','pipe:1']
    : ['-af',`aresample=${rate},atrim=start_sample=${from*rate/1000}:end_sample=${to*rate/1000},asetpts=PTS-STARTPTS`,...opusArgs];
  const data = await new Promise((resolve,reject) => {
    const child = spawn('ffmpeg',['-v','error','-nostdin','-i',track.source,...args],
      {windowsHide:true,signal,stdio:['ignore','pipe','pipe']});
    const chunks = [];
    let error = '';
    child.stdout.on('data', chunk => chunks.push(chunk));
    child.stderr.on('data', chunk => { error += chunk; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(Buffer.concat(chunks)) : reject(Error(error || 'Voice media preparation interrupted')));
  });
  signal.throwIfAborted();
  writeOnce(file,wave ? envelope(data) : data);
  return file;
}
function decodeTrack(track) {
  return ffmpeg(['-i',track.source,'-map','0:a:0','-ar',String(rate),'-ac',String(channels),
    '-f','s16le','pipe:1'], undefined, Math.ceil((track.duration + 10000) * bytesPerMs));
}

export function voiceMediaPlugin() {
  const id = '\0virtual:voice-media';
  let building = false;
  const byKey = new Map();
  return {
    name: 'voice-media',
    configResolved(config) { building = config.command === 'build'; },
    resolveId(source) { if (source === 'virtual:voice-media') return id; },
    load(source) {
      if (source !== id) return;
      this.addWatchFile(mapFile);
      const tracks = {};
      byKey.clear();
      for (const [name, info] of Object.entries(JSON.parse(fs.readFileSync(mapFile)).tracks)) {
        const source = path.join(sourceDir, name);
        if (!fs.existsSync(source)) continue;
        this.addWatchFile(source);
        const stat = fs.statSync(source);
        const key = createHash('sha256').update(JSON.stringify(['opus-v1', pieceMs, leadMs, name, info.sha256,
          info.durationMs, stat.size, stat.mtimeMs])).digest('hex').slice(0,24);
        const track = {source, key, duration:info.durationMs};
        byKey.set(key, track);
        tracks[name] = {directory:(building ? './assets/voice/' : '/__stts_voice/') + key + '/', duration:track.duration};
        if (building) {
          let pcm;
          const parts = ['wave.bin', ...Array.from({length:Math.ceil(track.duration / pieceMs)}, (_,i) => i+'.ogg')];
          for (const part of parts) {
            if (!fs.existsSync(path.join(voiceCache,key,part))) pcm ??= decodeTrack(track);
            const fileName = 'assets/voice/' + key + '/' + part;
            this.emitFile({type:'asset', fileName, source:fs.readFileSync(prepare(track,part,pcm))});
          }
        }
      }
      return 'export const pieceMs=' + pieceMs + ', leadMs=' + leadMs + '; export default ' + JSON.stringify(tracks);
    },
    configureServer(server) {
      server.middlewares.use('/__stts_voice', async (req,res,next) => {
        const match = /^\/([a-f0-9]{24})\/(wave\.bin|(0|[1-9]\d*)\.ogg)$/.exec((req.url ?? '').split('?')[0]);
        const track = match && byKey.get(match[1]);
        if (!track || Number(match[3]) >= Math.ceil(track.duration/pieceMs)) return next();
        const cancel = new AbortController();
        res.once('close', () => cancel.abort());
        try {
          const file = await prepareDev(track,match[2],cancel.signal);
          res.setHeader('Content-Type', match[3] === undefined ? 'application/octet-stream' : 'audio/ogg');
          res.setHeader('Cache-Control','public, max-age=31536000, immutable');
          res.end(fs.readFileSync(file));
        } catch (error) { if (!cancel.signal.aborted) next(error); }
      });
    },
  };
}
