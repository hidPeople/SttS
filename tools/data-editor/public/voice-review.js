import {dragTime,voiceStartTargets} from './timeline.js';
import { baseTempoMs, cueRuns, reviewIntervals, segmentAt, selectedIntervals, selectedRuns } from './voice-segments.js';

const rangeTypes = {
    peaks: {label: '絶頂区間', color: '#e6a8cc'},
    peakEnds: {label: '絶頂終了区間', color: '#edb471'},
    headTouch: {label: '頭タッチ区間', color: '#78cf93'},
    aftershockBreath: {label: '余韻消費区間', color: '#90bbff'},
    hpDamage: {label: 'ダメージ区間', color: '#f38382'},
    titleSigil: {label: 'タイトル淫紋タッチ区間', color: '#55dbd0'},
    gaggedRelease: {label: 'Gagged解除区間', color: '#c59aff'},
};
const rangeKeys = Object.keys(rangeTypes);
const climaxColor = '#ff5099';
const epMeter = '<div class="voice-ep" title="絶頂区間全体の再生時に、EP 0から快感値+10の動きを表示"><i></i><span>EP 0 / 10</span></div>';

// Sample one hit on the audio clock. The game checks the voice halfway through
// the rise and at the end of each flash, ahead of the visible ribbon by delay.
export function peakPreview(peak, timing, delay) {
    const half = timing.PEAK_RISE_DURATION / 2;
    const lead = peak.climax ? peak.climax.start - peak.start : 0;
    const tail = timing.peakRiseTail(half, lead - half, delay);
    const maxAt = delay + half + tail.duration;
    const cycle = timing.ORGASM_FLASH_CYCLE_DURATION;
    const cycles = Array(timing.ORGASM_BASE_FLASH_COUNT).fill(cycle);
    let end = maxAt + cycle * cycles.length;
    if (peak.climax) {
        for (let n = 1; ; n++) {
            const position = peak.start + end - delay;
            const next = timing.extraPeakCycle(n, cycle, {
                start: peak.climax.start - position, end: peak.climax.end - position,
            }, delay);
            if (!next) break;
            cycles.push(next);
            end += next;
        }
    }
    function sample(ms) {
        if (ms < delay || ms >= end) return { fill: 0, alpha: 1 };
        if (ms < delay + half) return { fill: Math.SQRT1_2 * timing.peakRiseHead((ms - delay) / half), alpha: 1 };
        if (ms < maxAt) return {
            fill: Math.SQRT1_2 + (1 - Math.SQRT1_2) * tail.ease((ms - delay - half) / tail.duration), alpha: 1,
        };
        let elapsed = ms - maxAt;
        for (const length of cycles) {
            if (elapsed < length) return { fill: 1, alpha: .35 + .65 * Math.abs(2 * elapsed / length - 1) };
            elapsed -= length;
        }
        return { fill: 0, alpha: 1 };
    }
    return { maxAt, end, sample };
}

const seconds = ms => (ms / 1000).toFixed(3) + '秒';
const climaxInfo = peak => peak.climax
    ? `開始まで ${seconds(peak.climax.start - peak.start)} ／ 継続 ${seconds(peak.climax.end - peak.climax.start)}`
    : '本絶頂区間 未設定';
const copyRanges = source => Object.fromEntries(rangeKeys.map(key => [key, structuredClone(source[key] ?? [])]));
const fmt = ms => {
    const t = Math.max(0, Math.round(ms));
    return Math.floor(t / 60000) + ':' + String(Math.floor(t / 1000) % 60).padStart(2, '0') + '.' + String(t % 1000).padStart(3, '0');
};
function makeEnvelope(buffer) {
    // Compute once per file. Resizing and seeking only read these extrema.
    const step = Math.ceil(buffer.sampleRate / 200);
    const peaks = new Float32Array(Math.ceil(buffer.length / step));
    for (let c = 0; c < buffer.numberOfChannels; c++) {
        const samples = buffer.getChannelData(c);
        for (let i = 0; i < peaks.length; i++) {
            let peak = peaks[i];
            const end = Math.min(samples.length, (i + 1) * step);
            for (let j = i * step; j < end; j++) peak = Math.max(peak, Math.abs(samples[j]));
            peaks[i] = peak;
        }
    }
    return peaks;
}
export function createVoiceReview(panel, api, token, onFileChange=()=>{}) {
    panel.innerHTML = `
    <aside class="voice-sidebar" aria-label="ボイス音源"><input data-id="filter" type="search" placeholder="音源を検索" aria-label="音源を検索"><div data-id="files"></div></aside>
    <div class="voice-content"><div class="voice-heading"><strong data-id="title"></strong>
      <button data-id="save" class="primary" disabled>この音源の設定を保存</button><button data-id="discard" disabled>未保存の変更を破棄</button><small data-id="pending"></small><span data-id="status" role="status"></span></div>
    <fieldset data-id="work" disabled>
      <div class="voice-monitor" data-id="monitor">
      <div class="voice-controls voice-focus" data-id="focusBar" hidden>
        <button data-id="back">音源全体に戻る</button>
        <button data-id="prevPeak">前へ</button><strong data-id="peakNumber"></strong><button data-id="nextPeak">次へ</button>
        <button data-id="playPeak">▶ 絶頂区間全体</button>${epMeter}
      </div>
      <div class="voice-wave" data-id="plot"><canvas data-id="wave" title="色帯の左端をドラッグして区間の開始を区切りに合わせます。終了位置は固定です。" aria-label="音声波形。クリックで再生位置を指定"></canvas><i data-id="cursor" hidden></i></div>
      <input class="voice-pan" type="range" data-id="pan" min="0" value="0" aria-label="拡大波形の表示位置" hidden>
      <div class="voice-scale"><span data-id="extent"></span><label>波形の拡大 <select data-id="zoom"><option>1</option><option>2</option><option>4</option><option>8</option><option>16</option><option>32</option><option>64</option></select> 倍</label></div>
      <div class="voice-controls"><button data-id="play">▶ 選択区間を再生</button><button class="voice-normal" data-id="loop">↻ 指定位置から連続再生</button><label class="voice-normal"><input data-id="repeat" type="checkbox" checked>ループ</label>
        <button data-id="stop">■ 停止</button><label>開始位置（秒） <input data-id="time" type="number" min="0" step="0.001" value="0"></label>
        <output data-id="clock"></output><button data-id="split">区切りを追加</button>
        <div class="voice-tempo voice-normal" role="group" aria-label="ベーステンポ">
          <div><strong>ベーステンポ</strong> <output data-id="tempo"></output><small data-id="tempoRange"></small></div>
          <button data-id="setTempo">選択区間を1周期に設定</button>
          <button data-id="playTempo" aria-label="ベーステンポの区間を再生" title="設定した1周期を試聴">▶</button>
          <button data-id="noTempo" title="ベース音声として使わない目印を付けます">設定なし（-）</button>
          <button data-id="resetTempo">自動に戻す</button>
        </div></div></div>
      <div class="voice-columns"><section class="voice-trials"><h2>試聴区間</h2>
      <p class="voice-normal">時刻をクリックして一区間を試聴。ドラッグで範囲選択、Ctrl＋クリックで追加・解除できます。▶ は次のランダム開始地点または終了点まで再生します。ループがOFFなら末尾で停止します。</p>
      <div class="voice-controls"><button data-id="all" class="danger voice-normal">開始地点を全てON</button><button data-id="none" class="danger voice-normal">全てOFF</button><span data-id="counts"></span></div>
      <div class="voice-table" data-id="table"><table><thead><tr><th>区間</th><th>自動候補</th><th>保存値</th><th>ランダム開始</th><th>終了点</th><th>
        <label class="voice-minimum">最小再生時間 <output data-id="minimumLabel" for="voice-minimum">無効</output>
          <input id="voice-minimum" data-id="minimum" type="range" min="0" max="10" step="any" value="0" aria-label="最小再生時間（秒）" aria-valuetext="無効"></label>
        次の区切りまで</th><th aria-label="区切りの削除と復元"></th></tr></thead><tbody data-id="rows"></tbody></table></div>
      <small class="voice-normal">波形上端の白は保存値、緑は編集中の開始地点、青は終了点です。初回の保存値には自動候補を表示します。下端の桃色は絶頂区間、濃いピンクは本絶頂区間、橙色は絶頂終了区間、緑色は頭タッチ区間、水色は余韻消費区間、赤色はダメージ区間、青緑色はタイトル淫紋タッチ区間、紫色はGagged解除区間です。</small>
      </section><section class="voice-normal voice-ranges">${rangeKeys.map(key => `<div class="voice-range-group">
        <div class="voice-range-heading"><h2>${rangeTypes[key].label} ${key === 'peaks' ? '<small data-id="pending"></small>' : ''}</h2>
          <div class="voice-range-actions"><button data-id="add-${key}">選択区間を${rangeTypes[key].label}として追加</button>
          ${key === 'peaks' ? epMeter : ''}</div>
        </div><ul data-id="${key}"></ul></div>`).join('')}</section>
      <section data-id="climaxEditor" hidden>
        <h2>本絶頂区間</h2>
        <p>時刻をクリックして試聴し、連続する範囲をドラッグで選択します。ここで追加した区切りのランダム開始はOFFです。</p>
        <output data-id="selection"></output>
        <button data-id="setClimax" class="primary">選択区間を本絶頂区間に設定</button>
        <p data-id="climaxInfo"></p>
        <button data-id="playClimax">▶ 本絶頂区間のみ</button>
        <button data-id="unsetClimax">設定を解除</button>
        <button data-id="backBelow">音源全体に戻る</button>
      </section></div>
    </fieldset></div>`;
    const el = Object.fromEntries([...panel.querySelectorAll('[data-id]')].map(n => [n.dataset.id, n]));
    const listMeter = panel.querySelector('.voice-range-actions .voice-ep');
    const focusMeter = el.focusBar.querySelector('.voice-ep');
    // Older editor servers do not serve these modules. Keep normal playback usable until restart.
    const previewReady = Promise.all([import('./shared/peakTiming.js'), import('./shared/epPresentation.js')])
        .then(([timing, {EP_HEART_EFFECT}]) => peak => peakPreview(peak, timing, EP_HEART_EFFECT.travelDuration))
        .catch(() => {
            for (const meter of [listMeter, focusMeter]) {
                meter.title = 'ツールで rs を実行してページを再読み込みしてください。';
                meter.lastElementChild.textContent = 'EP 要再起動';
            }
        });
    function paintMeter({fill, alpha}) {
        const meter = focusedPeak ? focusMeter : listMeter;
        meter.firstElementChild.style.transform = 'scaleX(' + fill + ')';
        meter.firstElementChild.style.opacity = alpha;
        const label = 'EP ' + Math.floor(fill * 10) + ' / 10';
        if (meter.lastElementChild.textContent !== label) meter.lastElementChild.textContent = label;
    }
    const drafts = new Map();
    let name = '', data, buffer, envelope, ctx, controller, generation = 0, rowControls = [];
    const deletedSavedCells = new Map();
    let selected = new Set(), anchor = 0, position = 0, viewStart = 0, displayMs = 0;
    let focusedPeak, previousView;
    const viewMin = () => focusedPeak?.start ?? 0;
    const viewMax = () => focusedPeak?.end ?? data.durationMs;
    const viewLength = () => (viewMax() - viewMin()) / Number(el.zoom.value);
    let continuousSource;
    let sources = [], playback = 0, frame = 0;
    let playingRange;
    const rangeRows = new WeakMap();
    let playingRow = -1, drag, dragFrame = 0, ignoreDragClick = false;
    const message = text => { el.status.textContent = text; };
    const marked = () => {
        el.save.disabled = !data?.dirty || data.saving;
        const pending = drafts.get(name);
        el.discard.disabled = !pending?.dirty || pending.saving;
        let count=0;
        for (const item of el.files.children) {
            item.classList.toggle('active', item.value === name);
            const dirty=Boolean(drafts.get(item.value)?.dirty);
            if(dirty)count++;
            item.classList.toggle('dirty',dirty);
        }
        const label=count?'未保存 '+count+'件':'';
        if(el.pending.textContent!==label)el.pending.textContent=label;
    };
    function hasChanges(draft) {
        return JSON.stringify(draft.baseTempo) !== JSON.stringify(draft.savedTempo)
            || draft.enabled.size !== draft.savedEnabled.size || [...draft.enabled].some(ms => !draft.savedEnabled.has(ms))
            || draft.stopOnly.size !== draft.savedStopOnly.size || [...draft.stopOnly].some(ms => !draft.savedStopOnly.has(ms))
            || rangeKeys.some(key => JSON.stringify(draft[key]) !== JSON.stringify(draft.savedRanges[key]))
            || JSON.stringify(draft.manual) !== JSON.stringify(draft.savedManual)
            || JSON.stringify(draft.removed) !== JSON.stringify(draft.savedRemoved);
    }
    function changed() {
        data.dirty = hasChanges(data);
        marked();
        message(data.dirty ? '未保存の変更があります。' : '');
    }
    window.addEventListener('beforeunload', event => {
        if ([...drafts.values()].some(d => d.dirty)) { event.preventDefault(); event.returnValue = ''; }
    });
    function cursor(ms) {
        displayMs = ms;
        el.clock.value = fmt(ms);
        const ratio = data && (ms - viewStart) / viewLength();
        el.cursor.hidden = !data || ratio < 0 || ratio > 1;
        if (!el.cursor.hidden) el.cursor.style.left = (ratio * 100) + '%';
    }
    function stop() {
        playback++;
        cancelAnimationFrame(frame);
        for (const source of sources) { source.onended = null; source.stop(); source.disconnect(); }
        sources = []; continuousSource = undefined;
        el.stop.disabled = true;
        markPlaying(-1);
        if (playingRange) {
            if (playingRange.preview) paintMeter({fill:0, alpha:1});
            rangeRows.get(playingRange.range)?.removeAttribute('aria-current');
            playingRange = null;
            panel.style.removeProperty('--voice-playing-color');
            draw();
        }
    }
    function markPlaying(index) {
        if (playingRow === index) return;
        rowControls[playingRow]?.tr.classList.remove('playing');
        playingRow = index;
        const tr = rowControls[index]?.tr;
        if (!tr) return;
        tr.classList.add('playing');
        const top = tr.offsetTop - el.table.scrollTop;
        const headerHeight = el.table.querySelector('thead').offsetHeight;
        if (top < headerHeight) el.table.scrollTop += top - headerHeight;
        else if (top + tr.offsetHeight > el.table.clientHeight) el.table.scrollTop += top + tr.offsetHeight - el.table.clientHeight;
    }
    function draw() {
        if (!data || !envelope || panel.hidden) return;
        const canvas = el.wave, w = Math.max(1, canvas.clientWidth), h = canvas.clientHeight;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        const g = canvas.getContext('2d');
        g.scale(dpr, dpr);
        const length = viewLength();
        const x = ms => (ms - viewStart) * w / length;
        g.fillStyle = '#14303b'; g.fillRect(0, 0, w, h);
        for (const s of data.segments) {
            if (s.end < viewStart || s.start > viewStart + length) continue;
            if (selected.has(s.start)) {
                g.fillStyle = '#346675'; g.fillRect(x(s.start), 0, x(s.end) - x(s.start), h);
                g.strokeStyle = '#98efe8'; g.strokeRect(x(s.start), 1, x(s.end) - x(s.start), h - 2);
            }
            if (data.stopOnly.has(s.start)) { g.fillStyle = '#84bfff'; g.fillRect(x(s.start), 5, 2, 5); }
            if (data.enabled.has(s.start)) { g.fillStyle = '#7adcc6'; g.fillRect(x(s.start), 5, 2, 5); }
        }
        g.fillStyle = '#e3e8ec';
        for (const ms of data.savedEnabled) g.fillRect(x(ms), 0, 2, 4);
        if (data.baseTempo) {
            g.fillStyle = '#c8acff';
            g.fillRect(x(data.baseTempo.start), 11, Math.max(1, x(data.baseTempo.end) - x(data.baseTempo.start)), 4);
        }
        g.fillStyle = '#bedde4';
        for (let i = 0; i < w; i++) {
            const a = (viewStart + i * length / w) * envelope.length / data.durationMs;
            const b = (viewStart + (i + 1) * length / w) * envelope.length / data.durationMs;
            let amp = 0;
            for (let k = Math.floor(a); k < Math.min(envelope.length, Math.ceil(b)); k++) amp = Math.max(amp, envelope[k]);
            const height = Math.max(1, Math.sqrt(amp) * (h - 18));
            g.fillRect(i, (h - height) / 2, 1, height);
        }
        if (playingRange) {
            const {key, range} = playingRange;
            const left = x(range.start), width = Math.max(1, x(range.end) - left);
            const color = key === 'climax' ? climaxColor : rangeTypes[key].color;
            g.fillStyle = color + '55';
            g.fillRect(left, 0, width, h);
            g.strokeStyle = color;
            g.strokeRect(left, 1, width, h - 2);
        }
        if (!focusedPeak) rangeKeys.forEach((key, i) => {
            g.fillStyle = rangeTypes[key].color;
            for (const p of data[key]) g.fillRect(x(p.start), h - 6 * (i + 1), x(p.end) - x(p.start), 5);
        });
        for (const peak of focusedPeak ? [focusedPeak] : data.peaks) {
            if (!peak.climax) continue;
            const left = x(peak.climax.start), width = x(peak.climax.end) - left;
            g.fillStyle = climaxColor;
            g.fillRect(left, h - 6, width, 5);
            if (focusedPeak) {
                g.fillStyle = climaxColor + '44';
                g.fillRect(left, 0, width, h);
            }
        }
        if(rangeDrag){
            g.fillStyle='#ffda78';g.fillRect(x(rangeDrag.at)-1,0,2,h);
        }
        el.extent.textContent = fmt(viewStart) + ' – ' + fmt(viewStart + length);
        cursor(displayMs);
    }
    new ResizeObserver(draw).observe(el.plot);
    // Zoom, wrapped controls and the focused editor all change the space above the table.
    new ResizeObserver(([entry]) => {
        el.work.style.setProperty('--voice-monitor-height', entry.borderBoxSize[0].blockSize + 'px');
    }).observe(el.monitor, {box:'border-box'});
    function place(ms) {
        position = Math.max(viewMin(), Math.min(viewMax() - 1, Math.round(ms)));
        el.time.value = String(position / 1000);
        const length = viewLength();
        if (position < viewStart || position >= viewStart + length) {
            viewStart = Math.max(viewMin(), Math.min(viewMax() - length, position - length / 2));
            el.pan.value = String(viewStart);
        }
        cursor(position);
    }
    function showTempo() {
        const range = data.baseTempo;
        el.playTempo.disabled = !range;
        el.resetTempo.disabled = range === null;
        el.noTempo.disabled = range === false;
        if (range === false) {
            el.tempo.value = '-';
            el.tempoRange.textContent = '設定なし　ベース音声に使用しない';
            return;
        }
        const ms = baseTempoMs(data);
        el.tempo.value = ms === null ? '未計測' : `${(ms / 1000).toFixed(3)} 秒 ／ ${(60000 / ms).toFixed(1)} BPM`;
        el.tempoRange.textContent = range ? `指定　${fmt(range.start)} – ${fmt(range.end)}`
            : ms === null ? '自動　開始地点を選択してください' : `自動　開始地点 ${data.enabled.size} 件から次の区切りまでの平均`;
    }
    function sync(selectionOnly = false) {
        data.segments.forEach((s, i) => {
            const row = rowControls[i];
            row.tr.classList.toggle('selected', selected.has(s.start));
            const climax = focusedPeak?.climax;
            row.tr.classList.toggle('voice-climax', !!climax && s.start >= climax.start && s.end <= climax.end);
            const pressed = String(selected.has(s.start));
            if (row.time.getAttribute('aria-pressed') !== pressed) row.time.setAttribute('aria-pressed', pressed);
            if (selectionOnly) return;
            row.enable.checked = data.enabled.has(s.start);
            row.preview.disabled = !row.enable.checked;
            const saved = data.savedEnabled.has(s.start);
            row.stopOnly.checked = data.stopOnly.has(s.start);
            row.stopCell.classList.toggle('voice-modified', row.stopOnly.checked !== data.savedStopOnly.has(s.start));
            row.saved.textContent = saved ? '開始' : data.savedStopOnly.has(s.start) ? '終了' : '—';
            row.enableCell.classList.toggle('voice-modified', row.enable.checked !== saved);
        });
        if (!selectionOnly) for (const [ms, cell] of deletedSavedCells) cell.textContent = data.savedEnabled.has(ms) ? '開始' : data.savedStopOnly.has(ms) ? '終了' : '—';
        el.counts.textContent = focusedPeak ? `選択中 ${selected.size}区間` : `試聴 ${selected.size}区間 ／ 有効 ${data.enabled.size}地点`;
        el.play.disabled = !selected.size;
        if (!selectionOnly) showTempo();
        const intervals = selectedIntervals(data.segments, selected);
        el.setTempo.disabled = intervals.length !== 1;
        if (focusedPeak) {
            const range = intervals[0];
            el.selection.textContent = intervals.length === 1
                ? `選択中　${fmt(range.start)} – ${fmt(range.end)}` : '連続した範囲を1つ選択してください。';
            el.setClimax.disabled = intervals.length !== 1;
            const saved = focusedPeak.climax;
            el.climaxInfo.textContent = saved
                ? `${fmt(saved.start)} – ${fmt(saved.end)}\n${climaxInfo(focusedPeak)}` : climaxInfo(focusedPeak);
            el.playClimax.disabled = el.unsetClimax.disabled = !saved;
            if (saved) rangeRows.set(saved, el.playClimax);
        }
        el.setTempo.title = el.setTempo.disabled ? '連続した区間を選択してください' : '選択範囲の長さをこの音源の1周期として登録します';
        for (const key of rangeKeys) el['add-' + key].disabled = !selected.size;
        draw();
    }
    function select(index, toggle, extend, ms = data.segments[index].start) {
        stop();
        const s = data.segments[index];
        if (extend) {
            if (!toggle) selected.clear();
            for (let i = Math.min(index, anchor); i <= Math.max(index, anchor); i++) selected.add(data.segments[i].start);
        } else {
            if (!toggle) selected.clear();
            if (toggle && selected.has(s.start)) selected.delete(s.start); else selected.add(s.start);
            anchor = index;
        }
        place(ms); sync();
    }
    function endDrag() {
        if (!drag) return;
        const {target, id} = drag;
        drag = null;
        cancelAnimationFrame(dragFrame); dragFrame = 0;
        if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    }
    function updateDragRow() {
        const box = el.table.getBoundingClientRect();
        const top = el.table.querySelector('thead').getBoundingClientRect().bottom + 1;
        const y = Math.max(top, Math.min(box.bottom - 3, drag.y));
        const x = Math.max(box.left + 2, Math.min(box.right - 18, drag.x));
        const tr = document.elementFromPoint(x,y)?.closest('tr[data-index]');
        if (!tr || !el.rows.contains(tr)) return;
        const index = Number(tr.dataset.index);
        if (!drag.moved && index === drag.origin) return;
        if (drag.moved && index === drag.last) return;
        if (!drag.moved) { stop(); place(data.segments[drag.origin].start); }
        drag.moved = true; drag.last = index;
        selected = new Set(drag.base);
        for (let i = Math.min(index,drag.anchor); i <= Math.max(index,drag.anchor); i++)
            selected.add(data.segments[i].start);
        anchor = drag.anchor; sync(true);
    }
    function scrollWhileDragging() {
        if (!drag) return;
        const box = el.table.getBoundingClientRect();
        const top = el.table.querySelector('thead').getBoundingClientRect().bottom;
        const step = drag.y < top + 12 ? -12 : drag.y > box.bottom - 12 ? 12 : 0;
        if (step) { el.table.scrollTop += step; updateDragRow(); }
        dragFrame = requestAnimationFrame(scrollWhileDragging);
    }
    el.rows.onpointerdown = e => {
        const target = e.target.closest('.voice-time');
        if (!target || e.button !== 0 || !e.isPrimary) return;
        endDrag();
        ignoreDragClick = false;
        const origin = Number(target.closest('tr').dataset.index);
        drag = {target, id:e.pointerId, origin, anchor:e.shiftKey ? anchor : origin,
            base:e.ctrlKey || e.metaKey ? new Set(selected) : [], x:e.clientX, y:e.clientY, startY:e.clientY, moved:false};
        target.setPointerCapture(e.pointerId);
    };
    el.rows.onpointermove = e => {
        if (e.pointerId !== drag?.id) return;
        drag.x = e.clientX; drag.y = e.clientY;
        updateDragRow();
        if (!dragFrame && (drag.moved || Math.abs(drag.y - drag.startY) > 5))
            dragFrame = requestAnimationFrame(scrollWhileDragging);
    };
    el.rows.onpointerup = e => {
        if (e.pointerId !== drag?.id) return;
        ignoreDragClick = drag.moved;
        endDrag();
    };
    el.rows.onpointercancel = el.rows.onlostpointercapture = e => {
        if (e.pointerId === drag?.id) endDrag();
    };
    async function play(continuous, runs, rangeKey) {
        stop();
        const version = playback;
        try {
            if (!buffer || (!continuous && !runs.length)) return;
            if (rangeKey) {
                const range = runs[0];
                playingRange = {key: rangeKey, range};
                rangeRows.get(range)?.setAttribute('aria-current', 'true');
                panel.style.setProperty('--voice-playing-color', rangeKey === 'climax' ? climaxColor : rangeTypes[rangeKey].color);
                place(range.start);
                draw();
            }
            await ctx.resume();
            const makePreview = rangeKey === 'peaks' ? await previewReady : undefined;
            if (version !== playback) return;
            const preview = makePreview?.(runs[0]);
            if (preview) playingRange.preview = preview;
            const startTime = ctx.currentTime + 0.025, plan = [];
            let when = startTime;
            for (const r of continuous ? [{start: position, end: data.durationMs}] : runs) {
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                const offset = Math.min(r.start / 1000, buffer.duration - 1 / buffer.sampleRate);
                const end = r.end === data.durationMs ? buffer.duration : Math.min(r.end / 1000, buffer.duration);
                source.loop = continuous && el.repeat.checked;
                if (continuous) continuousSource = source;
                if (continuous) source.start(when, offset); else source.start(when, offset, end - offset);
                sources.push(source); plan.push({when, offset});
                when += end - offset;
            }
            el.stop.disabled = false;
            let audioEnded = false;
            const finish = () => { stop(); cursor(continuous ? data.durationMs : runs.at(-1).end); };
            sources.at(-1).onended = () => {
                if (!preview || (ctx.currentTime - startTime) * 1000 >= preview.end) return finish();
                // The final flash can outlive a short clip. Freeze the audio cursor at its end.
                audioEnded = true;
                cursor(runs[0].end);
                markPlaying(-1);
            };
            function tick() {
                if (version !== playback) return;
                const now = ctx.currentTime;
                if (preview) {
                    const elapsed = (now - startTime) * 1000;
                    if (audioEnded && elapsed >= preview.end) return finish();
                    paintMeter(preview.sample(elapsed));
                    if (audioEnded) { frame = requestAnimationFrame(tick); return; }
                }
                const section = plan.findLast(p => p.when <= now) ?? plan[0];
                const t = section.offset + Math.max(0, now - section.when);
                const ms = (continuous ? t % buffer.duration : Math.min(t, buffer.duration)) * 1000;
                cursor(ms);
                markPlaying(segmentAt(data.segments, ms));
                frame = requestAnimationFrame(tick);
            }
            tick();
        } catch (error) { if (version === playback) { stop(); message('再生できませんでした。' + error.message); } }
    }
    function button(text, handler) {
        const node = document.createElement('button'); node.textContent = text; node.onclick = handler; return node;
    }
    function renderRanges(key) {
        el[key].replaceChildren();
        if (key === 'peaks') {
            const pending = data.peaks.filter(p => !p.climax).length;
            el.pending.textContent = data.peaks.length ? `未設定 ${pending} / ${data.peaks.length}` : '';
        }
        if (key === 'titleSigil') {
            const hint = document.createElement('li');
            hint.textContent = '同じ音源に3区間登録すると、開始時刻の早い順に1～3回目のタッチで再生します。';
            el[key].append(hint);
        }
        for (const [index, p] of data[key].entries()) {
            const li = document.createElement('li');
            if (key === 'titleSigil') li.append(index < 3 ? (index + 1) + '回目　' : '対象外　');
            rangeRows.set(p, li);
            if (p.climax) rangeRows.set(p.climax, li);
            const isPlaying = () => playingRange && (playingRange.range === p || playingRange.range === p.climax);
            if (isPlaying()) li.setAttribute('aria-current', 'true');
            li.append(fmt(p.start) + ' – ' + fmt(p.end) + ' ',
                button('▶', () => play(false, [p], key)), button('削除', () => {
                    if (isPlaying()) stop();
                    data[key] = data[key].filter(item => item !== p); changed(); renderRanges(key); draw();
                }));
            if (key === 'peaks') {
                const info = document.createElement('small');
                info.textContent = climaxInfo(p);
                const actions = document.createElement('div');
                actions.className = 'voice-climax-actions';
                actions.append(button(p.climax ? '本絶頂区間を編集' : '本絶頂区間を設定', () => focusPeak(p)));
                if (p.climax) {
                    const preview = button('▶', () => play(false, [p.climax], 'climax'));
                    preview.title = '本絶頂区間のみ再生';
                    preview.setAttribute('aria-label', preview.title + ' ' + fmt(p.climax.start) + ' – ' + fmt(p.climax.end));
                    actions.append(preview);
                }
                li.append(info, actions);
            }
            el[key].append(li);
        }
    }
    function setFocusMode(peak) {
        focusedPeak = peak;
        el.work.classList.toggle('editing-climax', !!peak);
        el.focusBar.hidden = el.climaxEditor.hidden = !peak;
        el.time.min = String(viewMin() / 1000);
        el.time.max = String((viewMax() - 1) / 1000);
    }
    function focusPeak(peak) {
        if (!peak) return;
        if (!data.supportsClimax) {
            message('本絶頂区間を保存するには、ツールのコマンド画面で rs を実行し、ページを再読み込みしてください。');
            el.status.scrollIntoView({block:'nearest'});
            return;
        }
        if (data.removed.some(row => row.start === peak.start || row.start === peak.end)) {
            message('この絶頂区間の端点が削除済みです。区切りを復元してください。');
            return;
        }
        stop(); endDrag();
        previousView ??= {
            selected, position, viewStart, zoom:Number(el.zoom.value),
            tableTop:el.table.scrollTop, tableLeft:el.table.scrollLeft,
            peak, rowTop:rangeRows.get(peak).getBoundingClientRect().top,
        };
        setFocusMode(peak);
        const index = data.peaks.indexOf(peak);
        el.peakNumber.textContent = `絶頂区間 ${index + 1} / ${data.peaks.length}　${fmt(peak.start)} – ${fmt(peak.end)}`;
        el.prevPeak.disabled = index === 0;
        el.nextPeak.disabled = index === data.peaks.length - 1;
        zoomTo(1, peak.start, 0);
        place(peak.climax?.start ?? peak.start);
        selected = new Set();
        renderRows();
        if (peak.climax) {
            selected = new Set(data.segments.filter(s => s.start >= peak.climax.start && s.end <= peak.climax.end).map(s => s.start));
            sync(true);
        }
        el.table.scrollTop = 0;
        el.monitor.scrollIntoView({block:'start'});
    }
    function leavePeak() {
        stop(); endDrag();
        setFocusMode(undefined);
        const prior = previousView;
        previousView = undefined;
        selected = prior.selected;
        place(prior.position);
        zoomTo(prior.zoom, prior.viewStart, 0);
        renderRows();
        // Restore against the rebuilt row even if earlier entries gained a line of timing information.
        el.work.style.setProperty('--voice-monitor-height', el.monitor.getBoundingClientRect().height + 'px');
        el.table.scrollTop = prior.tableTop;
        el.table.scrollLeft = prior.tableLeft;
        const row = rangeRows.get(prior.peak);
        panel.querySelector('.voice-content').scrollBy(0, row.getBoundingClientRect().top - prior.rowTop);
    }
    el.back.onclick = el.backBelow.onclick = leavePeak;
    el.prevPeak.onclick = () => focusPeak(data.peaks[data.peaks.indexOf(focusedPeak) - 1]);
    el.nextPeak.onclick = () => focusPeak(data.peaks[data.peaks.indexOf(focusedPeak) + 1]);
    el.playPeak.onclick = () => play(false, [focusedPeak], 'peaks');
    el.playClimax.onclick = () => play(false, [focusedPeak.climax], 'climax');
    el.setClimax.onclick = () => {
        const intervals = selectedIntervals(data.segments, selected);
        if (intervals.length !== 1) return;
        stop();
        focusedPeak.climax = intervals[0];
        changed(); sync();
    };
    el.unsetClimax.onclick = () => {
        stop();
        delete focusedPeak.climax;
        changed(); sync();
    };
    function changeBoundary(ms, action) {
        if (action === 'remove' && data.peaks.some(p => p.climax?.start === ms || p.climax?.end === ms)) {
            message('本絶頂区間の端点です。設定を変更または解除してから削除してください。');
            return;
        }
        if (action === 'remove' && (data.baseTempo?.start === ms || data.baseTempo?.end === ms)) {
            message('ベーステンポの端点です。別の区間を設定するか、自動に戻してから削除してください。');
            return;
        }
        stop(); endDrag();
        if (action === 'remove') {
            data.removed.push({start:ms, enabled:data.enabled.delete(ms), ...(data.stopOnly.delete(ms) ? {stopOnly:true} : {})});
            data.removed.sort((a,b) => a.start-b.start);
        } else if (action === 'restore') {
            const prior = data.removed.find(p => p.start === ms);
            if (prior.enabled) data.enabled.add(ms);
            if (prior.stopOnly) data.stopOnly.add(ms);
            data.removed = data.removed.filter(p => p.start !== ms);
        } else {
            data.manual.push(ms);
            data.manual.sort((a,b) => a-b);
            if (!focusedPeak) data.enabled.add(ms);
        }
        place(ms);
        renderRows(true);
        changed();
    }
    function renderRows(focusPosition = false) {
        const scroll = el.table.scrollTop;
        el.rows.replaceChildren();
        deletedSavedCells.clear();
        const rows = reviewIntervals(data.original, data.manual, data.removed, data.durationMs)
            .filter(row => row.start >= viewMin() && row.start < viewMax());
        data.segments = rows.filter(s => !s.deleted);
        const valid = new Set(data.segments.map(s => s.start));
        anchor = segmentAt(data.segments, position);
        selected = focusPosition ? new Set([data.segments[anchor].start]) : new Set([...selected].filter(ms => valid.has(ms)));
        rowControls = [];
        for (const s of rows) {
            const tr = document.createElement('tr');
            function cell(control) { const td = tr.insertCell(); td.append(control); return td; }
            const stateLabel = s.manual ? '手動追加' : s.recommended ? '●' : '—';
            const action = s.deleted ? '復元' : '削除';
            const toggle = button(s.deleted ? '↻' : '×', () => changeBoundary(s.start, s.deleted ? 'restore' : 'remove'));
            toggle.className = s.deleted ? 'voice-restore' : 'voice-remove';
            toggle.title = fmt(s.start) + ' の区切りを' + action;
            toggle.setAttribute('aria-label', toggle.title);
            if (s.deleted) {
                tr.className = 'voice-deleted';
                cell(fmt(s.start) + ' – ' + fmt(s.end) + '（削除済み）'); cell(stateLabel);
                deletedSavedCells.set(s.start, cell('')); cell('—'); cell('—'); cell('—'); cell(toggle);
                el.rows.append(tr); continue;
            }
            const index = rowControls.length;
            tr.dataset.index = String(index);
            const enable = document.createElement('input');
            enable.type = 'checkbox';
            const label = fmt(s.start) + ' – ' + fmt(s.end);
            enable.setAttribute('aria-label', fmt(s.start) + ' をランダム開始地点にする');
            enable.onchange = () => {
                if (enable.checked) { data.enabled.add(s.start); data.stopOnly.delete(s.start); }
                else data.enabled.delete(s.start);
                changed(); sync();
            };
            const time = button(label, e => {
                if (ignoreDragClick && e.detail) return;
                const toggle = e.ctrlKey || e.metaKey;
                select(index, toggle, e.shiftKey);
                if (!toggle && !e.shiftKey) play(false, [s]);
            });
            time.className = 'voice-time';
            cell(time); cell(stateLabel);
            const saved = cell('');
            const enableCell = cell(enable);
            const stopOnly = document.createElement('input');
            stopOnly.type = 'checkbox';
            stopOnly.setAttribute('aria-label', fmt(s.start) + ' を終了専用の地点にする');
            stopOnly.onchange = () => {
                if (stopOnly.checked) { data.stopOnly.add(s.start); data.enabled.delete(s.start); }
                else data.stopOnly.delete(s.start);
                changed(); sync();
            };
            const stopCell = cell(stopOnly);
            const preview = button('▶', () => {
                select(index, false, false);
                play(false, cueRuns(data.durationMs, data.enabled, s.start, minimumMs(), data.stopOnly, el.repeat.checked));
            });
            preview.setAttribute('aria-label', fmt(s.start) + ' から次の区切りまで再生'); cell(preview);
            cell(s.start === viewMin() ? '' : toggle);
            el.rows.append(tr);
            rowControls.push({tr, time, enable, enableCell, stopOnly, stopCell, preview, saved});
        }
        if (focusedPeak) rangeRows.set(focusedPeak, el.playPeak);
        else rangeKeys.forEach(renderRanges);
        sync();
        el.table.scrollTop = scroll;
        if (focusPosition) {
            const tr = rowControls[anchor].tr;
            const head = el.table.querySelector('thead').offsetHeight;
            if (tr.offsetTop < scroll + head || tr.offsetTop + tr.offsetHeight > scroll + el.table.clientHeight)
                el.table.scrollTop = tr.offsetTop - head;
        }
    }
    function release() {
        generation++; controller?.abort(); stop();
        endDrag();
        if (focusedPeak) setFocusMode(undefined);
        previousView = undefined;
        el.pending.textContent = '';
        if (ctx) ctx.close().catch(() => {});
        ctx = buffer = envelope = data = null;
        el.rows.replaceChildren(); rowControls = [];
        deletedSavedCells.clear();
        for (const key of rangeKeys) el[key].replaceChildren();
        el.clock.value = ''; el.extent.textContent = ''; el.counts.textContent = '';
        el.tempo.value = ''; el.tempoRange.textContent = '';
        el.wave.width = el.wave.width; el.cursor.hidden = true;
        el.work.disabled = true; el.save.disabled = true; el.pan.hidden = true;
    }
    async function load(nameToLoad) {
        release();
        const version = generation;
        name = nameToLoad;
        el.title.textContent = name;
        marked();
        if (!name) { message('無音位置マップに音源がありません。'); return; }
        controller = new AbortController();
        message('波形を読み込み中…');
        try {
            await drafts.get(name)?.saving;
            if (version !== generation) return;
            const raw = await api('voice-review?name=' + encodeURIComponent(name));
            if (version !== generation) return;
            if (!Array.isArray(raw.titleSigil))
                throw Error('タイトル淫紋タッチ区間に対応するため、ツールのコマンド画面で rs を実行し、ページを再読み込みしてください。');
            const response = await fetch('/api/voice-audio?' + new URLSearchParams({name, sha256:raw.sha256}), { headers: {'X-Editor-Token':token}, signal:controller.signal });
            if (!response.ok) throw Error((await response.json()).error);
            const bytes = await response.arrayBuffer();
            if (version !== generation) return;
            ctx = new AudioContext();
            const decoded = await ctx.decodeAudioData(bytes);
            if (version !== generation) return;
            const pending = drafts.get(name);
            if (pending?.dirty && (pending.mapRevision !== raw.mapRevision || pending.revision !== raw.revision))
                throw Error('この音源の保存内容が別の画面で変更されました。再読み込みして確認してください。');
            data = pending?.dirty ? pending : {...raw, original:raw.segments, enabled:new Set(raw.enabled), savedEnabled:new Set(raw.enabled),
                stopOnly:new Set(raw.stopOnly), savedStopOnly:new Set(raw.stopOnly), savedTempo:raw.baseTempo,
                savedManual:[...raw.manual], savedRemoved:structuredClone(raw.removed), savedRanges:copyRanges(raw), dirty:false};
            drafts.set(name, data);
            buffer = decoded; envelope = makeEnvelope(buffer);
            selected = new Set([0]); anchor = 0; viewStart = 0;
            el.zoom.value = '1'; el.pan.min = '0'; el.pan.max = '0'; el.pan.value = '0'; el.pan.hidden = true;
            el.time.max = String((data.durationMs - 1) / 1000);
            el.work.disabled = false;
            place(0); renderRows(); marked();
            message(data.stale ? '音源または無音地点が変わりました。初期候補を表示しています。' : (data.dirty ? '未保存の変更があります。' : ''));
        } catch (error) { if (version === generation) { release(); message(error.message); } }
    }
    el.filter.oninput = () => {
        for (const item of el.files.children) item.hidden = !item.value.toLowerCase().includes(el.filter.value.toLowerCase());
    };
    el.files.onkeydown = e => {
        if (!['ArrowDown','ArrowUp'].includes(e.key)) return;
        const items = [...el.files.children].filter(b => !b.hidden);
        const i = items.indexOf(e.target);
        if (i < 0) return;
        e.preventDefault();
        const next = items[Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
        next.focus();
        if (next.value !== name) {load(next.value);onFileChange();}
    };
    const minimumMs = () => Math.round(el.minimum.valueAsNumber * 1000);
    el.minimum.oninput = () => {
        const ms = minimumMs();
        const label = ms ? (ms / 1000) + '秒' : '無効';
        el.minimumLabel.value = label;
        el.minimum.setAttribute('aria-valuetext', label);
    };
    el.play.onclick = () => play(false, focusedPeak
        ? selectedIntervals(data.segments, selected) : selectedRuns(data.segments, selected));
    el.repeat.onchange = () => { if (continuousSource) continuousSource.loop = el.repeat.checked; };
    el.loop.onclick = () => play(true);
    el.stop.onclick = () => { stop(); cursor(position); };
    el.time.onchange = () => {
        const ms = el.time.valueAsNumber * 1000;
        if (Number.isFinite(ms)) { stop(); place(ms); draw(); }
    };
    let rangeDrag,skipSeek=false;
    function boundary(e){
        if(!buffer||!data||data.saving||!data.segments.length)return;
        const rect=el.wave.getBoundingClientRect(), y=rect.bottom-e.clientY;
        const key=focusedPeak?(y<=7?'climax':null):Math.abs(e.clientY-rect.top-13)<=4?'baseTempo':rangeKeys[Math.ceil(y/6)-1];
        if(!key)return;
        const ranges=key==='climax'?[focusedPeak.climax]:key==='baseTempo'?[data.baseTempo]:data[key];
        const x=ms=>(ms-viewStart)*rect.width/viewLength()+rect.left;
        const distance=p=>Math.abs(x(p.start)-e.clientX);
        const p=ranges.filter(p=>p&&p.start>=viewStart&&distance(p)<=7).sort((a,b)=>distance(a)-distance(b))[0];
        if(p)return {key,p,ranges};
    }
    el.wave.addEventListener('pointermove',e=>{
        if(!rangeDrag)el.wave.style.cursor=boundary(e)?'ew-resize':'crosshair';
    });
    dragTime(el.wave,el.wave,e=>{
        skipSeek=false;
        const mark=boundary(e);
        if(!mark)return;
        const {key,p,ranges}=mark,owner=data;
        const targets=voiceStartTargets(data.segments,p,ranges,viewMin());
        return {origin:p.start,scale:viewLength(),offsets:[0],targets,boundariesOnly:true,
            preview(at){
                if(!rangeDrag)stop();
                rangeDrag={at};skipSeek=true;draw();
                el.extent.textContent=(rangeTypes[key]?.label??(key==='climax'?'本絶頂区間':'ベーステンポ'))+'　'+fmt(at)+' – '+fmt(p.end);
            },
            reset(){rangeDrag=undefined;draw();},
            save(start){
                if(data!==owner||data.saving)return;
                if(key==='baseTempo')return setTempo({start,end:p.end});
                p.start=start;
                if(key!=='climax'){
                    ranges.sort((a,b)=>a.start-b.start||a.end-b.end);
                    renderRanges(key);
                }
                changed();sync();
            }};
    });
    el.wave.onclick = e => {
        if(skipSeek){skipSeek=false;return;}
        if (!buffer) return;
        const rect = el.wave.getBoundingClientRect();
        const ms = viewStart + (e.clientX - rect.left) / rect.width * viewLength();
        const index = data.segments.findLastIndex(s => s.start <= ms);
        select(Math.max(0, index), e.ctrlKey || e.metaKey, e.shiftKey, ms);
    };
    function zoomTo(value, at, fraction) {
        el.zoom.value = String(value);
        const length = viewLength();
        viewStart = Math.max(viewMin(), Math.min(viewMax() - length, at - fraction * length));
        el.pan.min = String(viewMin());
        el.pan.max = String(Math.floor(viewMax() - length)); el.pan.value = String(viewStart);
        el.pan.hidden = value === 1; draw();
    }
    el.zoom.onchange = () => {
        zoomTo(Number(el.zoom.value), position, 0.5);
    };
    el.wave.addEventListener('wheel', e => {
        if(rangeDrag){e.preventDefault();return;}
        if (!data || !e.deltaY) return;
        e.preventDefault();
        const value = Math.max(1, Math.min(64, Number(el.zoom.value) * (e.deltaY < 0 ? 2 : 0.5)));
        if (value !== Number(el.zoom.value)) {
            const rect = el.wave.getBoundingClientRect();
            const fraction = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            zoomTo(value, viewStart + fraction * viewLength(), fraction);
        }
    }, {passive:false});
    el.pan.oninput = () => { viewStart = el.pan.valueAsNumber; draw(); };
    el.all.onclick = () => {
        if (!window.confirm('この音源の開始地点を全てONにしますか？ 終了点は終了専用のままです。')) return;
        data.enabled = new Set(data.segments.map(s => s.start).filter(ms => !data.stopOnly.has(ms)));
        changed(); sync();
    };
    el.none.onclick = () => {
        if (!window.confirm('この音源の開始地点を全てOFFにしますか？')) return;
        data.enabled.clear(); changed(); sync();
    };
    el.split.onclick = () => {
        const ms = Math.round(displayMs);
        if (focusedPeak && (ms <= focusedPeak.start || ms >= focusedPeak.end)) {
            message('対象の絶頂区間の内側を選択してください。'); return;
        }
        if (ms <= 0 || ms >= data.durationMs) { message('ファイルの先頭と末尾の間を選択してください。'); return; }
        if (data.segments.some(s => s.start === ms)) { message('この位置にはすでに区切りがあります。'); return; }
        changeBoundary(ms, data.removed.some(p => p.start === ms) ? 'restore' : 'add');
    };
    function setTempo(range) {
        data.baseTempo = range;
        changed(); showTempo(); draw();
    }
    el.setTempo.onclick = () => {
        const ranges = selectedIntervals(data.segments, selected);
        if (ranges.length === 1) setTempo(ranges[0]);
    };
    el.noTempo.onclick = () => setTempo(false);
    el.resetTempo.onclick = () => setTempo(null);
    el.playTempo.onclick = () => {
        if (!data.baseTempo) return;
        place(data.baseTempo.start);
        draw();
        play(false, [data.baseTempo]);
    };
    function addRanges(key, label) {
        const additions = selectedIntervals(data.segments, selected)
            .filter(r => !data[key].some(p => r.start === p.start && r.end === p.end));
        if (!additions.length) {
            message(label + 'に同じ範囲が登録されています。'); return;
        }
        data[key].push(...additions); data[key].sort((a,b) => a.start - b.start || a.end - b.end);
        changed(); renderRanges(key); draw();
    }
    for (const key of rangeKeys) el['add-' + key].onclick = () => addRanges(key, rangeTypes[key].label);
    el.discard.onclick = () => {
        const draft = drafts.get(name);
        if (!draft?.dirty || draft.saving) return;
        if (draft !== data) { drafts.delete(name); load(name); return; }
        if (focusedPeak) leavePeak();
        draft.stopOnly = new Set(draft.savedStopOnly);
        draft.enabled = new Set(draft.savedEnabled);
        draft.baseTempo = draft.savedTempo;
        Object.assign(draft, copyRanges(draft.savedRanges));
        draft.manual = [...draft.savedManual]; draft.removed = structuredClone(draft.savedRemoved);
        stop(); endDrag(); renderRows(true); changed(); message('未保存の変更を破棄し、保存値に戻しました。');
    };
    el.save.onclick = async () => {
        const draft = data, enabled = [...draft.enabled], stopOnly = [...draft.stopOnly], ranges = copyRanges(draft);
        const manual = [...draft.manual], removed = structuredClone(draft.removed), baseTempo = draft.baseTempo;
        try {
            draft.saving = api('voice-review', {name, mapRevision:draft.mapRevision, revision:draft.revision,
                enabled, stopOnly, ...ranges, manual, removed, baseTempo});
            marked();
            const result = await draft.saving;
            draft.revision = result.revision;
            draft.savedStopOnly = new Set(stopOnly);
            draft.savedTempo = baseTempo;
            draft.savedEnabled = new Set(enabled); draft.savedRanges = ranges;
            draft.savedManual = manual; draft.savedRemoved = removed;
            draft.dirty = hasChanges(draft);
            draft.stale = false;
            if (draft === data) {sync(); message(draft.dirty ? '未保存の変更があります。' : '保存しました。');}
        } catch (error) { if (draft === data) message(error.message); }
        finally { draft.saving = false; marked(); }
    };
    return {
        location:()=>name,
        async open(requested) {
            if (data || (controller && !controller.signal.aborted)) {
                if(requested&&requested!==name)await load(requested);
                return;
            }
            const version = ++generation;
            const {files} = await api('voice-review');
            if (version !== generation) return;
            el.files.replaceChildren(...files.map(f => {
                const item = button(f, () => { if (f !== name || !data) {load(f);onFileChange();} });
                item.value = f; item.className = 'entry'; return item;
            }));
            el.filter.oninput();
            await load(files.includes(requested)?requested:files.includes(name) ? name : files[0] ?? '');
        },
        close: release,
    };
}
