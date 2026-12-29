import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { baseTempoMs, cueRuns, reviewIntervals, segmentAt, selectedIntervals, selectedRuns } from '../public/voice-segments.js';
import { buildVoiceIndex } from '../../../scripts/voice-index.mjs';
import { voiceSegments } from '../../../src/models/voiceSegments.mjs';
import { loadVoiceReview, saveVoiceReview, voiceBytes } from '../voice-review.mjs';

const track = { durationMs: 1000, ranges: [
    {startMs: 100, endMs: 200, playFromMs: 160},
    {startMs: 300, endMs: 400},
    {startMs: 620, endMs: 800, playFromMs: 760},
    {startMs: 900, endMs: 1000},
] };
test('voice review partitions the entire file, retaining short gaps and the final silence for manual review', () => {
    const parts = voiceSegments(track, 40);
    assert.deepEqual(parts.map(s => [s.start,s.end]), [[0,160],[160,360],[360,760],[760,960],[960,1000]]);
    assert.deepEqual(parts.filter(s => s.recommended).map(s => s.start), [160,760]);
    assert.equal(parts[0].silence, false);
    assert.deepEqual(selectedRuns(parts, new Set([360,0,960])), [
        {start:960,end:1000}, {start:0,end:160}, {start:360,end:760}]);
    assert.deepEqual(selectedRuns(parts,new Set([760,360])), [{start:360,end:960}]);
    assert.deepEqual(selectedRuns(parts,new Set(parts.map(s=>s.start))), [{start:960,end:1000},{start:0,end:960}]);
    assert.deepEqual(selectedRuns(parts,new Set()), []);
});

test('base tempo averages starts only, wraps to checked cues and accepts a manual cycle', () => {
    const voice = {durationMs:1000, enabled:new Set([800,100,300]), stopOnly:new Set([450,600])};
    // 100→300, 300→450, 800→100 on the next lap.
    assert.equal(baseTempoMs(voice), (200 + 150 + 300) / 3);
    assert.equal(baseTempoMs({...voice, baseTempo:false}), null);
    voice.stopOnly.add(0);
    assert.equal(baseTempoMs(voice), (200 + 150 + 200) / 3);
    assert.equal(baseTempoMs({...voice, enabled:[100], stopOnly:[]}),1000);
    voice.enabled.clear();
    assert.equal(baseTempoMs(voice),null);
    assert.equal(baseTempoMs({...voice, baseTempo:{start:100,end:800}}),700);
});

test('loop previews cross the file boundary unless zero is a checked cue', () => {
    const enabled = new Set([760,160]);
    assert.deepEqual(cueRuns(1000,enabled,360),[]);
    assert.deepEqual(cueRuns(1000,enabled,160),[{start:160,end:760}]);
    assert.deepEqual(cueRuns(1000,enabled,760),[{start:760,end:1000},{start:0,end:160}]);
    enabled.delete(160);
    assert.deepEqual(cueRuns(1000,enabled,760),[{start:760,end:1000},{start:0,end:760}]);
    assert.deepEqual(cueRuns(1000,enabled,760,0,[0]),[{start:760,end:1000}]);
    assert.deepEqual(cueRuns(1000,enabled,0,0,[0]),[]);
    enabled.add(0);
    assert.deepEqual(cueRuns(1000,enabled,760),[{start:760,end:1000}]);
});

test('enabled cues play to the first checked point at or after the minimum duration', () => {
    const enabled = new Set([0,150,400,800]);
    assert.deepEqual(cueRuns(1000,enabled,0), [{start:0,end:150}]);
    assert.deepEqual(cueRuns(1000,enabled,150,250), [{start:150,end:400}]);
    assert.deepEqual(cueRuns(1000,enabled,150,251), [{start:150,end:800}]);
    assert.deepEqual(cueRuns(1000,enabled,800,1100), [{start:800,end:1000},{start:0,end:1000}]);
    assert.deepEqual(cueRuns(1000,enabled,800,1100,[],false), [{start:800,end:1000}]);
    assert.deepEqual(cueRuns(1000,enabled,150,0,[250]), [{start:150,end:250}]);
    assert.deepEqual(cueRuns(1000,enabled,250,0,[250]), []);
    assert.deepEqual(cueRuns(1000,enabled,300,10000), []);
    assert.deepEqual(cueRuns(1000,new Set(),0), []);
    assert.deepEqual(cueRuns(1000,new Set([0,400]),400,600), [{start:400,end:1000}]);
    const laps = cueRuns(1000,new Set([0]),0,10000);
    assert.equal(laps.length,10);
    assert.ok(laps.every(({start,end}) => start === 0 && end === 1000));
});

test('peak registration groups only adjacent selected rows and playhead switches at each boundary', () => {
    const parts = voiceSegments(track,40);
    assert.deepEqual(selectedIntervals(parts,new Set([0,160,760,960])),[{start:0,end:360},{start:760,end:1000}]);
    assert.deepEqual([0,159.99,160,959.99,960,1000].map(ms=>segmentAt(parts,ms)),[0,0,1,3,4,4]);
});

test('manual and automatic boundaries can be hidden and restored without gaps in playback', () => {
    const original = voiceSegments(track,40), manual = [225,575];
    const removed = [{start:225,enabled:true},{start:360,enabled:false}];
    const rows = reviewIntervals(original,manual,removed,1000);
    assert.equal(rows.find(s => s.start === 225).manual,true);
    assert.deepEqual(rows.filter(s=>s.deleted).map(s=>s.start),[225,360]);
    const active = rows.filter(s=>!s.deleted);
    assert.deepEqual(active.map(s=>[s.start,s.end]),[[0,160],[160,575],[575,760],[760,960],[960,1000]]);
    assert.equal(active[segmentAt(active,360)].start,160);
    const restored = reviewIntervals(original,manual,[],1000);
    assert.deepEqual(restored.slice(1,4).map(s=>[s.start,s.end]),[[160,225],[225,360],[360,575]]);
    assert.equal(original[1].end,360);
});

test('per-file voice choices survive reload, reject stale edits and remain independent of regenerated analysis', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'stts-voice-'));
    t.after(() => fs.rm(root,{recursive:true,force:true}));
    const name = 'sample.mp3', bytes = Buffer.from('fixture bytes');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const dir = path.join(root, 'src/data'), mapFile = path.join(dir,'voiceSilence.json');
    const audio = path.join(root,'assets/voice',name);
    await fs.mkdir(dir,{recursive:true}); await fs.mkdir(path.dirname(audio),{recursive:true});
    await fs.writeFile(audio,bytes);
    const map = {settings:{leadInMs:40}, tracks:{[name]:{...track,sha256},'second.mp3':{...track,sha256}}};
    await fs.writeFile(mapFile,JSON.stringify(map));
    const first = await loadVoiceReview(root,name);
    assert.equal(first.baseTempo,null);
    assert.equal(baseTempoMs(first),500);
    assert.deepEqual(first.enabled,[160,760]);
    assert.deepEqual(first.aftershockBreath,[]);
    assert.deepEqual(first.hpDamage,[]);
    assert.deepEqual(first.gaggedRelease,[]);
    assert.deepEqual(first.titleSigil,[]);
    assert.deepEqual(first.stopOnly,[]);
    assert.deepEqual(await voiceBytes(root,name,sha256),bytes);
    const edit = { ...first, name, enabled:[360], stopOnly:[760], peaks:[{start:360,end:960}], aftershockBreath:[{start:360,end:760}], hpDamage:[{start:160,end:360}] };
    await saveVoiceReview(root,edit);
    await assert.rejects(saveVoiceReview(root,edit),/再読み込み/);
    const loaded = await loadVoiceReview(root,name);
    assert.deepEqual(loaded.enabled,[360]); assert.deepEqual(loaded.peaks,edit.peaks);
    assert.deepEqual(loaded.peakEnds,[]);
    assert.deepEqual(loaded.stopOnly,[760]);
    const reviews = JSON.parse(await fs.readFile(path.join(dir,'voiceReview.json'),'utf8'));
    const normal = buildVoiceIndex(map,{[name]:{...reviews[name], peaks:[]}})[name];
    assert.deepEqual(normal.starts,[360]);
    assert.deepEqual(normal.aftershockBreath,edit.aftershockBreath);
    assert.deepEqual(normal.hpDamage,edit.hpDamage);
    assert.deepEqual(normal.stops,[360,760]);
    await assert.rejects(saveVoiceReview(root,{...loaded,name,enabled:[760]}),/終了点/);
    assert.deepEqual((await loadVoiceReview(root,'second.mp3')).enabled,first.enabled);
    await assert.rejects(saveVoiceReview(root,{...loaded,name,enabled:[10]}),/無音地点/);
    await assert.rejects(saveVoiceReview(root,{...loaded,name,peaks:[{start:760,end:160}]}),/開始と終了/);
    await saveVoiceReview(root,{...loaded,name,enabled:[],stopOnly:[],peaks:[]});
    assert.deepEqual((await loadVoiceReview(root,name)).enabled,[]);
    const empty = await loadVoiceReview(root,name);
    assert.deepEqual(empty.manual,[]); assert.deepEqual(empty.removed,[]);
    for (const manual of [[0],[1000],[160],[444.5],[444,444]]) {
        await assert.rejects(saveVoiceReview(root,{...empty,name,manual}),/手動区切り/);
    }
    await assert.rejects(saveVoiceReview(root,{...empty,name,removed:[{start:0,enabled:false}]}),/削除/);
    const overlapping = [{start:160,end:760},{start:160,end:960},{start:360,end:1000},{start:444,end:760}];
    const additions = {manual:[444], peaks:overlapping, peakEnds:overlapping, headTouch:overlapping, aftershockBreath:overlapping, hpDamage:overlapping, titleSigil:overlapping, gaggedRelease:overlapping};
    await saveVoiceReview(root,{...empty,name,...additions,enabled:[444]});
    const added = await loadVoiceReview(root,name);
    assert.deepEqual(added.peakEnds, additions.peakEnds);
    assert.deepEqual(added.headTouch, additions.headTouch);
    const savedIndex = buildVoiceIndex(map, JSON.parse(await fs.readFile(path.join(dir,'voiceReview.json'),'utf8')));
    assert.deepEqual(savedIndex[name].gaggedRelease,overlapping);
    assert.deepEqual(savedIndex[name].titleSigil,overlapping);
    for (const key of ['peaks','peakEnds','headTouch','aftershockBreath','hpDamage','titleSigil','gaggedRelease']) {
        assert.deepEqual(added[key], overlapping);
        await assert.rejects(saveVoiceReview(root,{...added,name,[key]:[...overlapping,overlapping[0]]}),/同じ開始・終了時刻/);
    }
    await assert.rejects(saveVoiceReview(root,{...added,name,peakEnds:[{start:444,end:750}]}),/絶頂終了区間の開始と終了/);
    const removed = [{start:444,enabled:true},{start:760,enabled:false}];
    await assert.rejects(saveVoiceReview(root,{...added,name,removed}),/無効/);
    await saveVoiceReview(root,{...added,name,enabled:[],removed,peakEnds:undefined,aftershockBreath:undefined,hpDamage:undefined,titleSigil:undefined,gaggedRelease:undefined});
    const hidden = await loadVoiceReview(root,name);
    assert.deepEqual(hidden.removed,removed); assert.deepEqual(hidden.peaks,additions.peaks);
    assert.deepEqual(hidden.peakEnds,additions.peakEnds);
    assert.deepEqual(hidden.headTouch,additions.headTouch);
    assert.deepEqual(hidden.aftershockBreath,overlapping);
    assert.deepEqual(hidden.hpDamage,overlapping);
    assert.deepEqual(hidden.gaggedRelease,overlapping);
    assert.deepEqual(hidden.titleSigil,overlapping);
    await saveVoiceReview(root,{...hidden,name,enabled:[444],removed:[],peakEnds:[],aftershockBreath:[],hpDamage:[],titleSigil:[],gaggedRelease:[]});
    const restored = await loadVoiceReview(root,name);
    const baseTempo = {start:444,end:1000};
    await assert.rejects(saveVoiceReview(root,{...restored,name,baseTempo:{start:160,end:161}}),/ベーステンポ/);
    await assert.rejects(saveVoiceReview(root,{...restored,name,baseTempo,enabled:[],removed}),/削除済み/);
    await saveVoiceReview(root,{...restored,name,baseTempo});
    const timed = await loadVoiceReview(root,name);
    assert.deepEqual(timed.baseTempo,baseTempo);
    assert.equal(baseTempoMs(timed),556);
    assert.deepEqual(timed.enabled,restored.enabled);
    await saveVoiceReview(root,{...timed,name,baseTempo:false});
    const unused = await loadVoiceReview(root,name);
    assert.equal(unused.baseTempo,false);
    assert.equal(baseTempoMs(unused),null);
    assert.deepEqual(unused.enabled,timed.enabled);
    await saveVoiceReview(root,{...unused,name,baseTempo:null});
    const auto = await loadVoiceReview(root,name);
    assert.equal(auto.baseTempo,null);
    assert.equal(baseTempoMs(auto),1000);
    assert.deepEqual(restored.peakEnds,[]); assert.deepEqual(restored.peaks,additions.peaks);
    assert.deepEqual(restored.aftershockBreath,[]);
    assert.deepEqual(restored.hpDamage,[]);
    assert.deepEqual(restored.gaggedRelease,[]);
    assert.deepEqual(restored.titleSigil,[]);
    assert.deepEqual(restored.manual,[444]); assert.deepEqual(restored.enabled,[444]);
    const peaks = [
        {start:160, end:960, climax:{start:360, end:444}},
        {start:160, end:760, climax:{start:444, end:760}},
        {start:760, end:1000},
    ];
    await saveVoiceReview(root, {...auto, name, peaks});
    const focused = await loadVoiceReview(root, name);
    assert.deepEqual(focused.peaks, [peaks[1], peaks[0], peaks[2]]);
    assert.deepEqual(focused.enabled, auto.enabled);
    for (const climax of [{start:0,end:360}, {start:444,end:1000}, {start:200,end:360}, {start:444,end:444}]) {
        await assert.rejects(saveVoiceReview(root, {...focused, name, peaks:[{...peaks[0],climax}]}), /本絶頂区間/);
    }
    await assert.rejects(saveVoiceReview(root, {...focused,name,enabled:[],removed}), /本絶頂区間に削除済み/);
    delete focused.peaks[0].climax;
    await saveVoiceReview(root, {...focused, name});
    assert.deepEqual((await loadVoiceReview(root,name)).peaks, focused.peaks);
    assert.deepEqual(JSON.parse(await fs.readFile(mapFile,'utf8')),map);
    await fs.writeFile(audio,'replacement'); await assert.rejects(voiceBytes(root,name,sha256),/一致/);
    map.settings.leadInMs = 30; await fs.writeFile(mapFile,JSON.stringify(map));
    assert.equal((await loadVoiceReview(root,name)).stale,true);
});
