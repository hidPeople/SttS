import { drawBackground, frameSetting, sourceRect } from '../../../src/models/backgroundFrame.mjs';

export function createBackgroundFrames(root, api, changed=()=>{}) {
    root.innerHTML = `
      <div class="frame-list"><input type="search" placeholder="画像名・イベントIDで検索" aria-label="背景を検索"><div class="frame-items"></div></div>
      <div class="frame-work">
        <div class="frame-row">
          <div class="frame-name"><small></small><h2></h2></div>
          <button data-id="reload">再取得</button><button data-id="reset">変更を取り消す</button>
          <button data-id="save" class="primary">この設定を保存</button>
        </div>
        <div class="frame-row frame-modes">
          <button data-mode="inherit">共通設定を使う</button><button data-mode="stretch">変形合わせ</button>
          <button data-mode="crop">切り取り</button><span data-id="size"></span>
          <label><input type="checkbox" data-id="raw"> 原画で切り取り範囲を見る</label>
        </div>
        <div class="frame-stage"><canvas width="1280" height="720"></canvas></div>
        <div class="frame-row frame-range">
          <span data-id="start"></span><input type="range" min="0" max="100" step="1" aria-label="上端または左端から切り取る割合">
          <span data-id="end"></span><button data-id="center">中央に戻す</button>
        </div>
        <div data-id="info"></div>
        <div data-id="message" role="status"></div>
      </div>`;
    const get = selector => root.querySelector(selector);
    const ui = id => get('[data-id="' + id + '"]');
    const items = get('.frame-items'), search = get('[type=search]'), slider = get('[type=range]');
    const canvas = get('canvas'), ctx = canvas.getContext('2d');
    const modes = [...root.querySelectorAll('[data-mode]')];
    const drafts = new Map();
    let catalog, selected, image, entries = [], saving = false;
    function saved(item) {
        const {scope, file} = item;
        return scope ? catalog.settings.overrides[scope]?.[file] ?? null : frameSetting(catalog.settings, file);
    }
    const current = item => drafts.has(item.key) ? drafts.get(item.key) : saved(item);
    function updateRows() {
        const query = search.value.toLowerCase().trim();
        for (const e of entries) {
            const own = current(e);
            e.button.hidden = !(e.label + ' ' + e.file).toLowerCase().includes(query);
            e.button.classList.toggle('chosen', e === selected);
            e.badge.textContent = (drafts.has(e.key) ? '未保存 · ' : '') +
                (!own ? '共通' : own.mode === 'crop' ? '切取 ' + own.position + '%' : '変形');
        }
        for (const section of items.children) section.hidden = !section.querySelector('button:not([hidden])');
    }
    function render() {
        updateRows();
        const own = current(selected);
        const value = own ?? frameSetting(catalog.settings, selected.file);
        for (const b of modes) {
            b.hidden = b.dataset.mode === 'inherit' && !selected.scope;
            b.setAttribute('aria-pressed', String(b.dataset.mode === (own?.mode ?? 'inherit')));
        }
        ui('save').disabled = ui('reset').disabled = !drafts.has(selected.key);
        const w = image.naturalWidth, h = image.naturalHeight;
        const crop = value.mode === 'crop', vertical = w * 9 < h * 16;
        const movable = crop && w * 9 !== h * 16;
        get('.frame-range').hidden = !movable;
        slider.disabled = ui('center').disabled = !own;
        ui('size').textContent = w ? w + ' × ' + h + ' → 16:9' : '読み込み中…';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ui('info').textContent = '';
        if (!w || !h) return;
        const r = sourceRect(w, h, value);
        slider.value = value.position ?? 50;
        const start = vertical ? '上' : '左', end = vertical ? '下' : '右';
        ui('start').textContent = start + ' ' + slider.value + '%';
        ui('end').textContent = end + ' ' + (100 - slider.value) + '%';
        const excess = vertical ? h - r.height : w - r.width;
        const cut = vertical ? r.y : r.x;
        const details = movable ? '切り取り量（原画換算）　' + start + ' ' + cut.toFixed(1) + 'px　' + end + ' ' + (excess-cut).toFixed(1) + 'px' :
            crop ? '原画は16:9のため、切り取りはありません。' : '変形合わせ · 原画全体を画面いっぱいに表示します。';
        ui('info').textContent = (!own ? '保存済みの共通設定を使用中　' : '') + details;
        if (!ui('raw').checked) {
            drawBackground(ctx, image, value, 0, 0, canvas.width, canvas.height);
            return;
        }
        const scale = Math.min(canvas.width/w, canvas.height/h);
        ctx.save();
        ctx.translate((canvas.width-w*scale)/2, (canvas.height-h*scale)/2);
        ctx.scale(scale, scale);
        ctx.globalAlpha = .28;
        ctx.drawImage(image, 0, 0);
        ctx.globalAlpha = 1;
        ctx.drawImage(image, r.x,r.y,r.width,r.height, r.x,r.y,r.width,r.height);
        ctx.strokeStyle = '#75ddc2';
        ctx.lineWidth = 3/scale;
        ctx.strokeRect(r.x,r.y,r.width,r.height);
        ctx.restore();
    }
    function select(item) {
        selected = item;
        get('.frame-name small').textContent = item.label;
        get('.frame-name h2').textContent = item.file;
        ui('message').textContent = item.scope ? 'この使用先の同一画像にだけ適用します。' : '個別設定のないすべての使用先に適用します。';
        const next = image = new Image();
        next.onload = () => { if (image === next) render(); };
        next.onerror = () => { if (image === next) ui('size').textContent = '画像を読み込めません。'; };
        next.src = '/asset?name=' + encodeURIComponent(item.file);
        render();
    }
    function change(setting) {
        if (JSON.stringify(setting) === JSON.stringify(saved(selected))) drafts.delete(selected.key);
        else drafts.set(selected.key, setting);
        ui('message').textContent = drafts.size ? '未保存の設定が ' + drafts.size + ' 件あります。保存は選択中の1件のみです。' : '保存値と一致しています。';
        render();
    }
    for (const b of modes) b.onclick = () => {
        const mode = b.dataset.mode;
        const value = current(selected) ?? frameSetting(catalog.settings, selected.file);
        change(mode === 'inherit' ? null : mode === 'stretch' ? {mode} :
            {mode, position:value.position ?? saved(selected)?.position ?? 50});
    };
    ui('reset').onclick = () => change(saved(selected));
    ui('center').onclick = () => change({mode:'crop',position:50});
    slider.oninput = () => change({mode:'crop',position:Number(slider.value)});
    ui('raw').onchange = render;
    search.oninput = updateRows;
    ui('save').onclick = async () => {
        if (saving) return;
        const {file,scope,key} = selected;
        saving = root.inert = true;
        try {
            const result = await api('background-frames', {file,scope,setting:current(selected),revision:catalog.revision});
            Object.assign(catalog, result);
            drafts.delete(key);
            render();
            ui('message').textContent = '保存しました。' + (drafts.size ? ' 未保存 ' + drafts.size + ' 件' : '');
        } catch (error) { ui('message').textContent = error.message; }
        finally { saving = root.inert = false; }
    };
    async function open(reload = false) {
        if (saving || (!reload && drafts.size)) return;
        if (drafts.size && !confirm('未保存の背景設定をすべて破棄して再取得しますか？')) return;
        const result = await api('background-frames');
        catalog = result;
        drafts.clear();
        const scroll = items.scrollTop;
        items.replaceChildren();
        entries = [];
        for (const group of catalog.groups) {
            const section = document.createElement('section');
            const heading = document.createElement('h3');
            heading.textContent = group.label;
            section.append(heading);
            for (const file of group.files) {
                const button = document.createElement('button'), badge = document.createElement('small');
                const thumb = document.createElement('img');
                thumb.alt = ''; thumb.loading = 'lazy';
                thumb.src = '/asset?thumbnail=1&name=' + encodeURIComponent(file);
                thumb.onerror = () => { thumb.onerror = null; thumb.src = '/asset?name=' + encodeURIComponent(file); };
                const label = document.createElement('span');
                label.textContent = file.split('/').at(-1);
                button.append(thumb,label,badge);
                const item = {file,scope:group.scope,label:group.label,key:JSON.stringify([group.scope,file]),button,badge};
                button.onclick = () => {select(item);changed();};
                entries.push(item);
                section.append(button);
            }
            items.append(section);
        }
        if (!entries.length) {ui('message').textContent = '背景画像がありません。';return;}
        select(entries.find(e => e.key === selected?.key) ?? entries[0]);
        items.scrollTop = scroll;
    }
    ui('reload').onclick = () => open(true).catch(error => { ui('message').textContent = error.message; });
    window.addEventListener('beforeunload', event => {
        if (drafts.size) { event.preventDefault(); event.returnValue = ''; }
    });
    return {open,image:()=>selected?.file,uses:()=>entries.filter(e=>e.scope&&e.file===selected?.file).map(e=>e.scope),location:()=>selected?.key,restore(key){
        const target=entries.find(e=>e.key===key);
        if(!target)return;
        if(target.button.hidden)search.value='';
        if(target!==selected)select(target);else updateRows();
        target.button.scrollIntoView({block:'nearest'});
    }};
}
