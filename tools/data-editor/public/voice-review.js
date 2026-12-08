import { selectedRuns } from './voice-segments.js';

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
export function createVoiceReview(panel, api, token) {
    panel.innerHTML = `
    <div class="voice-heading"><label>音源 <select data-id="files"></select></label>
      <button data-id="save" class="primary">この音源の設定を保存</button><span data-id="status" role="status"></span></div>
    <fieldset data-id="work" disabled>
      <div class="voice-monitor"><div class="voice-wave" data-id="plot"><canvas data-id="wave" aria-label="音声波形。クリックで再生位置を指定"></canvas><i data-id="cursor" hidden></i></div>
      <div class="voice-scale"><span data-id="extent"></span><label>波形の拡大 <select data-id="zoom"><option>1</option><option>4</option><option>16</option><option>64</option></select> 倍</label>
        <input type="range" data-id="pan" min="0" value="0" aria-label="波形の表示位置"></div>
      <div class="voice-controls"><button data-id="play">▶ 選択区間を再生</button><button data-id="loop">↻ 指定位置から連続再生</button>
        <button data-id="stop">■ 停止</button><label>開始位置（秒） <input data-id="time" type="number" min="0" step="0.001" value="0"></label>
        <output data-id="clock"></output></div></div>
      <div class="voice-columns"><section><h2>試聴区間</h2>
      <p>水色の枠は試聴選択、上端の印は有効な開始地点、下端のピンクは絶頂区間です。波形はクリックで位置指定、Ctrl＋クリックで追加、Shift＋クリックで範囲選択。</p>
      <div class="voice-controls"><button data-id="all">開始地点を全てON</button><button data-id="none">全てOFF</button><span data-id="counts"></span></div>
      <div class="voice-table"><table><thead><tr><th>試聴</th><th>区間</th><th>ランダム開始</th><th>再生</th></tr></thead><tbody data-id="rows"></tbody></table></div>
      </section><section><h2>絶頂区間</h2>
      <label>開始 <select data-id="from"></select><button data-id="useFrom">現在区間の始点</button></label>
      <label>終了 <select data-id="to"></select><button data-id="useTo">現在区間の終点</button></label>
      <button data-id="add">区間を追加</button><ul data-id="peaks"></ul></section></div>
    </fieldset>`;
    const el = Object.fromEntries([...panel.querySelectorAll('[data-id]')].map(n => [n.dataset.id, n]));
    const drafts = new Map();
    let name = '', data, buffer, envelope, ctx, controller, generation = 0, rowControls = [];
    let selected = new Set(), anchor = 0, position = 0, viewStart = 0, displayMs = 0;
    let sources = [], playback = 0, frame = 0;
    const message = text => { el.status.textContent = text; };
    const marked = () => {
        el.save.disabled = !data?.dirty || data.saving;
        for (const option of el.files.options) option.text = option.value + (drafts.get(option.value)?.dirty ? ' ●' : '');
    };
    function changed() {
        data.dirty = true;
        data.edit++;
        marked();
        message('未保存の変更があります。');
    }
    window.addEventListener('beforeunload', event => {
        if ([...drafts.values()].some(d => d.dirty)) { event.preventDefault(); event.returnValue = ''; }
    });
    function cursor(ms) {
        displayMs = ms;
        el.clock.value = fmt(ms);
        const ratio = data && (ms - viewStart) / (data.durationMs / Number(el.zoom.value));
        el.cursor.hidden = !data || ratio < 0 || ratio > 1;
        if (!el.cursor.hidden) el.cursor.style.left = (ratio * 100) + '%';
    }
    function stop() {
        playback++;
        cancelAnimationFrame(frame);
        for (const source of sources) { source.onended = null; source.stop(); source.disconnect(); }
        sources = [];
        el.stop.disabled = true;
    }
    function draw() {
        if (!data || !envelope || panel.hidden) return;
        const canvas = el.wave, w = Math.max(1, canvas.clientWidth), h = canvas.clientHeight;
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        const g = canvas.getContext('2d');
        g.scale(dpr, dpr);
        const length = data.durationMs / Number(el.zoom.value);
        const x = ms => (ms - viewStart) * w / length;
        g.fillStyle = '#14303b'; g.fillRect(0, 0, w, h);
        for (const s of data.segments) {
            if (s.end < viewStart || s.start > viewStart + length) continue;
            if (selected.has(s.start)) {
                g.fillStyle = '#346675'; g.fillRect(x(s.start), 0, x(s.end) - x(s.start), h);
                g.strokeStyle = '#98efe8'; g.strokeRect(x(s.start), 1, x(s.end) - x(s.start), h - 2);
            }
            if (data.enabled.has(s.start)) { g.fillStyle = '#7adcc6'; g.fillRect(x(s.start), 0, 1, 8); }
        }
        g.fillStyle = '#e6a8cc';
        for (const p of data.peaks) g.fillRect(x(p.start), h - 6, x(p.end) - x(p.start), 5);
        g.fillStyle = '#bedde4';
        for (let i = 0; i < w; i++) {
            const a = (viewStart + i * length / w) * envelope.length / data.durationMs;
            const b = (viewStart + (i + 1) * length / w) * envelope.length / data.durationMs;
            let amp = 0;
            for (let k = Math.floor(a); k < Math.min(envelope.length, Math.ceil(b)); k++) amp = Math.max(amp, envelope[k]);
            const height = Math.max(1, Math.sqrt(amp) * (h - 18));
            g.fillRect(i, (h - height) / 2, 1, height);
        }
        el.extent.textContent = fmt(viewStart) + ' – ' + fmt(viewStart + length);
        cursor(displayMs);
    }
    new ResizeObserver(draw).observe(el.plot);
    function place(ms) {
        position = Math.max(0, Math.min(data.durationMs - 1, Math.round(ms)));
        el.time.value = String(position / 1000);
        const length = data.durationMs / Number(el.zoom.value);
        if (position < viewStart || position >= viewStart + length) {
            viewStart = Math.max(0, Math.min(data.durationMs - length, position - length / 2));
            el.pan.value = String(viewStart);
        }
        cursor(position);
    }
    function sync() {
        data.segments.forEach((s, i) => {
            const row = rowControls[i];
            row.select.checked = selected.has(s.start);
            row.tr.classList.toggle('selected', row.select.checked);
            row.enable.checked = data.enabled.has(s.start);
        });
        el.counts.textContent = `試聴 ${selected.size}区間 ／ 有効 ${data.enabled.size}地点`;
        el.play.disabled = !selected.size;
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
    async function play(loop, runs) {
        stop();
        const version = playback;
        try {
            if (!buffer || (!loop && !runs.length)) return;
            await ctx.resume();
            if (version !== playback) return;
            const startTime = ctx.currentTime + 0.025, plan = [];
            let when = startTime;
            for (const r of loop ? [{start: position, end: data.durationMs}] : runs) {
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                const offset = Math.min(r.start / 1000, buffer.duration - 1 / buffer.sampleRate);
                const end = r.end === data.durationMs ? buffer.duration : Math.min(r.end / 1000, buffer.duration);
                source.loop = loop;
                if (loop) source.start(when, offset); else source.start(when, offset, end - offset);
                sources.push(source); plan.push({when, offset});
                when += end - offset;
            }
            el.stop.disabled = false;
            if (!loop) sources.at(-1).onended = () => { stop(); cursor(runs.at(-1).end); };
            function tick() {
                if (version !== playback) return;
                const now = ctx.currentTime;
                const section = plan.findLast(p => p.when <= now) ?? plan[0];
                const t = section.offset + Math.max(0, now - section.when);
                cursor((loop ? t % buffer.duration : Math.min(t, buffer.duration)) * 1000);
                frame = requestAnimationFrame(tick);
            }
            tick();
        } catch (error) { if (version === playback) { stop(); message('再生できませんでした。' + error.message); } }
    }
    function button(text, handler) {
        const node = document.createElement('button'); node.textContent = text; node.onclick = handler; return node;
    }
    function renderPeaks() {
        el.peaks.replaceChildren();
        for (const p of data.peaks) {
            const li = document.createElement('li');
            li.append(fmt(p.start) + ' – ' + fmt(p.end) + ' ',
                button('▶', () => play(false, [p])), button('削除', () => {
                    data.peaks = data.peaks.filter(item => item !== p); changed(); renderPeaks(); draw();
                }));
            el.peaks.append(li);
        }
    }
    function renderRows() {
        el.rows.replaceChildren(); el.from.replaceChildren(); el.to.replaceChildren();
        rowControls = data.segments.map((s, index) => {
            const tr = document.createElement('tr');
            function cell(control) { const td = tr.insertCell(); td.append(control); }
            const selectBox = document.createElement('input'), enable = document.createElement('input');
            selectBox.type = enable.type = 'checkbox';
            const label = fmt(s.start) + ' – ' + fmt(s.end);
            selectBox.setAttribute('aria-label', label + ' を試聴選択');
            enable.setAttribute('aria-label', fmt(s.start) + ' をランダム開始地点にする');
            selectBox.onchange = () => select(index, true, false);
            enable.disabled = !s.silence;
            enable.onchange = () => {
                if (enable.checked) data.enabled.add(s.start); else data.enabled.delete(s.start);
                changed(); sync();
            };
            cell(selectBox); cell(button(label, e => select(index, e.ctrlKey || e.metaKey, e.shiftKey)));
            cell(s.silence ? enable : 'ファイル先頭');
            const preview = button('▶', () => { select(index, false, false); play(false, [s]); });
            preview.setAttribute('aria-label', label + ' を再生'); cell(preview);
            el.rows.append(tr);
            el.from.add(new Option(fmt(s.start), s.start));
            el.to.add(new Option(fmt(s.end), s.end));
            return {tr, select: selectBox, enable};
        });
        renderPeaks(); sync();
    }
    function release() {
        generation++; controller?.abort(); stop();
        if (ctx) ctx.close().catch(() => {});
        ctx = buffer = envelope = data = null;
        el.rows.replaceChildren(); rowControls = [];
        el.from.replaceChildren(); el.to.replaceChildren(); el.peaks.replaceChildren();
        el.clock.value = ''; el.extent.textContent = ''; el.counts.textContent = '';
        el.wave.width = el.wave.width; el.cursor.hidden = true;
        el.work.disabled = true; el.save.disabled = true;
    }
    async function load(nameToLoad) {
        release();
        const version = generation;
        name = nameToLoad;
        if (!name) { message('無音位置マップに音源がありません。'); return; }
        controller = new AbortController();
        message('波形を読み込み中…');
        try {
            const raw = await api('voice-review?name=' + encodeURIComponent(name));
            if (version !== generation) return;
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
            data = pending?.dirty ? pending : {...raw, enabled:new Set(raw.enabled), edit:0, dirty:false};
            drafts.set(name, data);
            buffer = decoded; envelope = makeEnvelope(buffer);
            selected = new Set([0]); anchor = 0; viewStart = 0;
            el.zoom.value = '1'; el.pan.max = '0'; el.pan.value = '0'; el.pan.disabled = true;
            el.time.max = String((data.durationMs - 1) / 1000);
            el.work.disabled = false;
            place(0); renderRows(); marked();
            message(data.stale ? '音源または無音地点が変わりました。初期候補を表示しています。' : (data.dirty ? '未保存の変更があります。' : ''));
        } catch (error) { if (version === generation) { release(); message(error.message); } }
    }
    el.files.onchange = () => load(el.files.value);
    el.play.onclick = () => play(false, selectedRuns(data.segments, selected));
    el.loop.onclick = () => play(true);
    el.stop.onclick = () => { stop(); cursor(position); };
    el.time.onchange = () => {
        const ms = el.time.valueAsNumber * 1000;
        if (Number.isFinite(ms)) { stop(); place(ms); draw(); }
    };
    el.wave.onclick = e => {
        if (!buffer) return;
        const rect = el.wave.getBoundingClientRect();
        const ms = viewStart + (e.clientX - rect.left) / rect.width * data.durationMs / Number(el.zoom.value);
        const index = data.segments.findLastIndex(s => s.start <= ms);
        select(Math.max(0, index), e.ctrlKey || e.metaKey, e.shiftKey, ms);
    };
    el.zoom.onchange = () => {
        const length = data.durationMs / Number(el.zoom.value);
        viewStart = Math.max(0, Math.min(data.durationMs - length, position - length / 2));
        el.pan.max = String(Math.ceil(data.durationMs - length)); el.pan.value = String(viewStart);
        el.pan.disabled = Number(el.zoom.value) === 1; draw();
    };
    el.pan.oninput = () => { viewStart = el.pan.valueAsNumber; draw(); };
    el.all.onclick = () => { data.enabled = new Set(data.segments.filter(s => s.silence).map(s => s.start)); changed(); sync(); };
    el.none.onclick = () => { data.enabled.clear(); changed(); sync(); };
    const currentSegment = () => data.segments.findLast(s => s.start <= (sources.length ? displayMs : position));
    el.useFrom.onclick = () => { el.from.value = String(currentSegment().start); };
    el.useTo.onclick = () => { el.to.value = String(currentSegment().end); };
    el.add.onclick = () => {
        const start = Number(el.from.value), end = Number(el.to.value);
        if (start >= end) { message('終了は開始より後の地点を選んでください。'); return; }
        if (data.peaks.some(p => start < p.end && end > p.start)) { message('既存の絶頂区間と重なっています。'); return; }
        data.peaks.push({start,end}); data.peaks.sort((a,b) => a.start - b.start);
        changed(); renderPeaks(); draw();
    };
    el.save.onclick = async () => {
        const draft = data, edit = draft.edit;
        draft.saving = true; marked();
        try {
            const result = await api('voice-review', {name, mapRevision:draft.mapRevision, revision:draft.revision,
                enabled:[...draft.enabled], peaks:draft.peaks});
            draft.revision = result.revision;
            draft.dirty = draft.edit !== edit;
            draft.stale = false;
            if (draft === data) message(draft.dirty ? '未保存の変更があります。' : '保存しました。');
        } catch (error) { message(error.message); }
        finally { draft.saving = false; marked(); }
    };
    return {
        async open() {
            if (data || (controller && !controller.signal.aborted)) return;
            const version = ++generation;
            const {files} = await api('voice-review');
            if (version !== generation) return;
            el.files.replaceChildren(...files.map(f => new Option(f, f)));
            if (files.includes(name)) el.files.value = name;
            await load(el.files.value);
        },
        close: release,
    };
}
