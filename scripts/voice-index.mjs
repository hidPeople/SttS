import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { voiceSegments } from '../src/models/voiceSegments.mjs';

export function buildVoiceIndex(map, reviews) {
  const index = {};
  for (const [name, track] of Object.entries(map.tracks)) {
    const points = voiceSegments(track, map.settings.leadInMs);
    const revision = createHash('sha256').update(JSON.stringify([track.sha256, points])).digest('hex');
    const saved = reviews[name]?.mapRevision === revision ? reviews[name] : undefined;
    if (reviews[name] && !saved) console.warn(name + ' の無音マップが更新されたため、自動候補を使用します。');
    const enabled = saved?.enabled ?? points.filter(p => p.recommended).map(p => p.start);
    const stopOnly = saved?.stopOnly ?? [];
    const stops = [...new Set([...enabled, ...stopOnly])].sort((a,b) => a-b);
    const peaks = saved?.peaks ?? [], ends = saved?.peakEnds ?? [];
    const reserved = new Set([...stopOnly, ...[...peaks, ...ends].map(p => p.start)]);
    index[name] = { duration:track.durationMs, starts: enabled.filter(ms => !reserved.has(ms)), stops, peaks, ends,
      titleSigil: saved?.titleSigil ?? [], headTouch: saved?.headTouch ?? [], aftershockBreath: saved?.aftershockBreath ?? [], hpDamage: saved?.hpDamage ?? [],
      gaggedRelease: saved?.gaggedRelease ?? [] };
  }
  return index;
}

export function voiceIndexPlugin(attachMotion) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const files = ['src/data/voiceSilence.json', 'src/data/voiceReview.json'].map(f => path.join(root, f));
  const id = '\0virtual:voice-index';
  let building = false;
  return { name: 'reviewed-voice-index',
    configResolved(config) { building = config.command === 'build'; },
    resolveId(source) { if (source === 'virtual:voice-index') return id; },
    load(source) {
      if (source !== id) return;
      for (const file of files) this.addWatchFile(file);
      const [map, reviews] = files.map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
      const index = buildVoiceIndex(map, reviews);
      for (const [name, track] of Object.entries(index)) {
        if (!track.peaks.length) continue;
        const file = path.join(root, 'assets/voice', name);
        if (!fs.existsSync(file)) continue;
        this.addWatchFile(file);
        try {
          attachMotion(file, map.tracks[name].sha256, track.peaks);
        } catch (error) {
          if (building) throw error;
          this.warn(name + ' の立ち絵用波形を作成できないためランダムな動きを使います。' + error.message);
        }
      }
      return 'export default ' + JSON.stringify(index);
    },
    handleHotUpdate(ctx) {
      if (!files.includes(path.resolve(ctx.file))) return;
      const mod = ctx.server.moduleGraph.getModuleById(id);
      if (mod) return [...ctx.modules, mod];
    },
  };
}
