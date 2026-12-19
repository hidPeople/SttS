import {factorNames} from './priority-editor.js';

const comparisonSigns={gte:'≥',gt:'>',lte:'≤',lt:'<'};
export function factorLabel(t,refs,english=false) {
    const {group,base,operator,value}=t;
    const ref=refs?.[group==='states'?'playerStates':group]?.find(r=>r.key===base||r.id===base);
    const name=english ? ref?.english||base : factorNames[base]??ref?.label??base;
    return operator ? name+' '+comparisonSigns[operator]+value+(group==='percentComparisons'?'%':'') : name;
}

export const groupNames = { states:'状態', statuses:'状態異常', connections:'接続', relics:'レリック', events:'演出・行動', cards:'最後に使ったカード', percentComparisons:'割合条件', interactions:'マウス操作' };
const folderPageSize = 60;
function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
}
function button(text, action) {
    const node = element('button', text);
    node.onclick = action;
    return node;
}
function option(value, name = value) {
    const node = element('option', name); node.value = value; return node;
}

export function branchDivider(host,left) {
    const bar=element('div',undefined,'branch-divider');
    bar.tabIndex=0;
    bar.title='ドラッグで幅を変更 ／ ダブルクリックで初期幅に戻す';
    bar.setAttribute('role','separator');
    bar.setAttribute('aria-label','立ち絵の派生と選択中の組み合わせの幅');
    bar.setAttribute('aria-orientation','vertical');
    const pref='stts.portraitBranches.width';
    function resize(percent){
        const ratio=Math.min(75,Math.max(20,percent));
        host.style.setProperty('--branch-width',ratio+'%');
        bar.setAttribute('aria-valuenow',String(Math.round(ratio)));
    }
    bar.setAttribute('aria-valuemin','20');
    bar.setAttribute('aria-valuemax','75');
    function save(){
        try{localStorage.setItem(pref,parseFloat(host.style.getPropertyValue('--branch-width')));}catch{}
    }
    function reset(){resize(36);save();}
    let initial=36;
    try{initial=Number(localStorage.getItem(pref))||36;}catch{}
    resize(initial);
    let drag;
    bar.onpointerdown=e=>{
        if(e.button!==0||drag)return;
        const rect=left.getBoundingClientRect();
        drag={id:e.pointerId,offset:e.clientX-rect.right};
        bar.setPointerCapture(e.pointerId);
    };
    bar.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        const rect=host.getBoundingClientRect();
        const width=Math.max(300,Math.min(rect.width-370,e.clientX-drag.offset-rect.left));
        resize(width/rect.width*100);
    };
    bar.onlostpointercapture=e=>{
        if(drag?.id===e.pointerId){drag=undefined;save();}
    };
    bar.ondblclick=reset;
    bar.onkeydown=e=>{
        if(e.key==='Enter')reset();
        else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
            const width=left.getBoundingClientRect().width+(e.key==='ArrowRight'?24:-24);
            resize(100*width/host.getBoundingClientRect().width);save();
        }else return;
        e.preventDefault();
    };
    return bar;
}

export function createPortraitBranches(host, {api, token, onImport, editPlacement, refs, changed=()=>{}}) {
    let data, category = 'normal', selected = [], extra = [], revision = 0, importing = false, loading = false;
    let files = [], chosen, filePage = 0, previewUrl;
    const tiles = new Map(), versions = new Map();
    let stream, poll, readingFolder, sourceDirectory, folderSelected = false, scanning = false;
    const status = element('p', '', 'hint');
    status.setAttribute('role','status');
    const filters = element('section'), current = element('section'), destinations = element('section');
    current.classList.add('branch-current');
    const source = element('section'), gallery = element('div'), toolbar = element('div', undefined, 'branch-tools');
    const comparison = element('div', undefined, 'branch-comparison');
    const folderPreview = element('div', undefined, 'branch-folder-preview');
    folderPreview.hidden = true;
    const previewTitle = element('strong', 'フォルダから表示中');
    previewTitle.tabIndex = -1;
    const previewFigure = element('figure'), previewImage = element('img'), previewName = element('figcaption');
    previewFigure.append(previewImage, previewName);
    const back = button('素材一覧に戻る', () => {
        const page = Math.floor(files.indexOf(chosen) / folderPageSize);
        if (page !== filePage) { filePage = page; renderFiles(); }
        gallery.querySelector('[aria-pressed=true]')?.focus();
    });
    const previewCopy = button('追加して配置を編集', upload);
    const previewActions = element('div', undefined, 'branch-tools');
    previewActions.append(back, previewCopy);
    folderPreview.append(previewTitle, previewFigure, previewActions);
    const folder = element('input'); folder.type = 'file'; folder.webkitdirectory = true; folder.multiple = true;
    const fileLabel = element('label','素材フォルダ '); fileLabel.append(folder);
    const reloadFolder = button('最新の状態に更新', async () => {
        if (sourceDirectory) await scanDirectory(sourceDirectory, true);
        else { folder.value = ''; folder.click(); }
    });
    reloadFolder.disabled = true;
    if (window.showDirectoryPicker) {
        fileLabel.replaceChildren(button('素材フォルダを選択', async () => {
            try {
                const directory = await window.showDirectoryPicker({mode:'read'});
                await scanDirectory(directory, false);
            } catch (error) {
                if (error.name !== 'AbortError') {
                    fileLabel.replaceChildren('素材フォルダ ', folder);
                    importNote.textContent = 'フォルダの継続読み取りを開始できませんでした。ファイル選択欄から開く場合は、素材編集後にフォルダを選び直してください。';
                }
            }
        }));
    }
    const hover = element('input'); hover.type = 'checkbox';
    const hoverLabel = element('label'); hoverLabel.append(hover, ' ホバー用として追加');
    const filename = element('code'), copy = button('追加して配置を編集', upload);
    const importNote = element('p', '', 'hint');
    importNote.setAttribute('role','status');
    toolbar.append(hoverLabel,filename,copy);
    const folderActions = element('div', undefined, 'branch-tools');
    folderActions.append(fileLabel, reloadFolder);
    source.append(element('h2','フォルダから立ち絵を追加'),folderActions,gallery,toolbar,importNote);
    const unregistered = element('section'), unregisteredList = element('div');
    let selectedMaterial;
    const materialDetails = element('div'), materialName = element('strong'), originalCombination = element('p');
    const keepName = button('登録して配置を編集', () => editPlacement(selectedMaterial.name.slice(0, -4)));
    const renameHover = element('input'); renameHover.type = 'checkbox';
    const renameLabel = element('label'); renameLabel.append(renameHover, ' ホバー用として追加');
    const renameTarget = element('code'), renameAction = button('追加して配置を編集', renameMaterial);
    const renameTools = element('div', undefined, 'branch-tools');
    renameTools.append(renameLabel, renameTarget, renameAction);
    const materialNote = element('p', '', 'hint');
    materialDetails.append(materialName, originalCombination, keepName, element('h3','選択中の組み合わせで改名'), renameTools, materialNote);
    renameHover.onchange = updateImport;
    const showUnregistered = button('未登録素材表示', showUnregisteredFiles);
    unregisteredList.hidden = true;
    unregisteredList.setAttribute('aria-live', 'polite');
    showUnregistered.setAttribute('aria-expanded', 'false');
    unregistered.append(element('h2', '未登録素材の登録'), showUnregistered, unregisteredList);
    const choicesPane=element('div',undefined,'branch-options'),resultsPane=element('div',undefined,'branch-results');
    let english=false;
    const language=button('英語に変更',()=>{
        english=!english;
        language.textContent=english?'日本語に変更':'英語に変更';
        for(const [node,translate] of captions)node.textContent=translate();
    });
    const captions=new Map();
    function caption(node,translate){
        captions.set(node,translate);
        node.textContent=translate();
        return node;
    }
    language.className='small';
    choicesPane.append(element('h1','立ち絵の派生'),status,filters,language);
    resultsPane.append(current,destinations,unregistered,source);
    host.append(choicesPane,branchDivider(host,choicesPane),resultsPane);
    let listRequest = 0;
    function closeUnregisteredFiles() {
        listRequest++;
        selectedMaterial = undefined;
        unregisteredList.hidden = true;
        unregisteredList.replaceChildren();
        showUnregistered.textContent = '未登録素材表示';
        showUnregistered.setAttribute('aria-expanded', 'false');
    }
    async function showUnregisteredFiles() {
        if (!unregisteredList.hidden) return closeUnregisteredFiles();
        const request = ++listRequest;
        unregisteredList.hidden = false;
        unregisteredList.textContent = '未登録素材を確認しています…';
        showUnregistered.textContent = '一覧を閉じる';
        showUnregistered.setAttribute('aria-expanded', 'true');
        try {
            const materials = await api('unregistered-portraits');
            if (request !== listRequest) return;
            const grid = element('div', undefined, 'branch-files');
            materialDetails.hidden = true;
            unregisteredList.replaceChildren(element('p', materials.length ? '未登録素材：' + materials.length + '件' : '未登録素材はありません。', 'hint'), grid, materialDetails);
            for (const material of materials) {
                const { name, combination } = material;
                const tile = button('', () => {
                    selectedMaterial = material;
                    for (const item of grid.children) item.setAttribute('aria-pressed', String(item === tile));
                    materialDetails.hidden = false;
                    materialName.textContent = name;
                    originalCombination.textContent = combination
                        ? '元の名前で登録：' + [combination.player, combination.category || '区分共通',
                            ...combination.tags.map(tag => tag === 'hover' ? 'ホバー' : tag === 'idle' ? '待機' : label(data?.choices.find(c => c.tag === tag) ?? {tag,base:tag})),
                            '差分 ' + combination.number].join(' ／ ')
                        : /\.png$/i.test(name) ? 'ファイル名から組み合わせを判定できません。選択中の組み合わせで登録できます。' : '立ち絵の登録にはPNGを使用してください。';
                    materialNote.textContent = '';
                    updateImport();
                });
                tile.setAttribute('aria-pressed', 'false');
                if (/\.png$/i.test(name)) tile.append(portraitThumbnailImage(name, ''));
                tile.append(element('span', name));
                grid.append(tile);
            }
        } catch (error) {
            if (request === listRequest) unregisteredList.textContent = error.message;
        }
    }
    async function renameMaterial() {
        if (renameAction.disabled || !selectedMaterial) return;
        const fromName = selectedMaterial.name, request = revision;
        importing = true;
        updateImport();
        materialNote.textContent = '登録しています…';
        try {
            const result = await api('portrait-rename', {fromName, category, factors:selected, options:extra,
                hover:renameHover.checked, name:renameTarget.textContent});
            onImport(result.name, fromName);
            closeUnregisteredFiles();
            if (!host.hidden && request === revision) await editPlacement(result.name.slice(0, -4));
            if (!host.hidden) await refresh();
        } catch (error) {
            materialNote.textContent = error.message;
        } finally {
            importing = false;
            updateImport();
        }
    }
    function params() {
        const q = new URLSearchParams({category});
        for (const tag of selected) q.append('factor',tag);
        for (const tag of extra) q.append('option',tag);
        return q;
    }
    function label(t) { return factorLabel(t,refs(),english); }
    function tagLabel(tag) {
        const t=data.choices.find(c=>c.tag===tag);
        return t?label(t):tag;
    }
    function toggle(t) {
        if (selected.includes(t.tag)) selected = selected.filter(tag => tag !== t.tag);
        else {
            selected = selected.filter(tag => {
                const prior = data.choices.find(c => c.tag === tag);
                return prior?.base !== t.base && !(prior?.group === 'cards' && t.group === 'cards');
            });
            selected.push(t.tag);
        }
        refresh();
    }
    async function refresh(message = '') {
        updateVisibility();
        const request = ++revision;
        loading = true;
        updateImport();
        try {
            const result = await api('portrait-branches?' + params());
            if (request !== revision) return;
            data = result; selected = result.selected;
            if(!host.hidden)changed();
            const scroll=choicesPane.scrollTop;
            render();
            choicesPane.scrollTop=scroll;
            status.textContent = message;
        } catch (error) {
            if (request !== revision) return;
            status.textContent = error.message;
            if (data) {
                category = data.category;
                selected = [...data.selected];
                extra = extra.filter(t=>data.choices.some(c=>c.tag===t));
                render();
            }
        } finally {
            if (request === revision) { loading = false; updateImport(); }
        }
    }
    function images(title, pool) {
        const section = element('div');
        section.append(element('strong',title));
        const row = element('div',undefined,'branch-images');
        for (const p of pool) {
            const figure = element('figure');
            const img = portraitThumbnailImage(p.image, p.id);
            const caption = element('figcaption',p.id);
            if (p.image !== p.id + '.png') caption.append(element('small','参照元 ' + p.image));
            const edit = button('', () => editPlacement(p.id));
            edit.className = 'branch-edit-image';
            edit.title = p.id + ' の配置を編集';
            edit.setAttribute('aria-label', edit.title);
            edit.append(img);
            figure.append(edit,caption); row.append(figure);
        }
        section.append(row); return section;
    }
    function showResult(box, result, branch = false) {
        const pair = element('div',undefined,'branch-pair');
        if (result.normal.length) pair.append(images('通常', result.normal));
        else if (!branch) pair.append(element('p','通常の立ち絵はありません。'));
        if (result.hover.length) pair.append(images('ホバー', result.hover));
        box.append(pair);
    }
    function resetButton() {
        const reset = button('選択をすべて解除', () => { selected = []; refresh(); });
        reset.disabled = !selected.length;
        return reset;
    }
    function render() {
        captions.clear();
        filters.replaceChildren();
        const top=element('div',undefined,'artwork-slots branch-categories');
        top.dataset.wheelStrip='';
        top.setAttribute('role','group');top.setAttribute('aria-label','戦闘区分');
        top.append(element('strong','戦闘区分'));
        for(const id of data.categories){
            const item=button('',()=>{if(category!==id){category=id;refresh();}});
            caption(item,()=>english?id:({normal:'通常',prologue:'プロローグ'}[id]??refs()?.battles?.find(b=>b.key===id)?.label??id));
            item.title=id;item.setAttribute('aria-pressed',String(id===category));top.append(item);
        }
        const lookup = element('select');
        lookup.append(option('', '立ち絵を選択…'));
        for (const p of data.portraits) lookup.append(option(p.id));
        lookup.onchange = () => {
            const portrait = data.portraits.find(p => p.id === lookup.value);
            if (portrait) { selected = [...portrait.factors]; refresh(); }
        };
        const lookupLabel = element('label','立ち絵から選択 ');
        lookupLabel.append(lookup);
        const controls = element('div',undefined,'branch-tools branch-filter-bar');
        controls.append(top,lookupLabel);
        filters.append(controls);
        const active=top.querySelector('[aria-pressed=true]');
        if(active)top.scrollLeft=active.offsetLeft-(top.clientWidth-active.offsetWidth)/2;
        filters.append(element('p','要因を発動順に選択してください。最後に使ったカードや、同じ要因の閾値は選び直せます。', 'hint'));
        for (const {type:group, factors} of data.priority) {
            const choices = data.choices.filter(c => c.group === group && factors.includes(c.base));
            if (!choices.length) continue;
            const line = element('div',undefined,'branch-tools branch-factors');
            line.append(element('strong',groupNames[group]));
            for (const t of choices) {
                const b = caption(button('',()=>toggle(t)),()=>label(t)); b.title=t.tag; b.setAttribute('aria-pressed', String(selected.includes(t.tag)));
                line.append(b);
            }
            filters.append(line);
        }
        const addComparison = element('form',undefined,'branch-threshold');
        const base = element('select'), operator = element('select'), amount = element('input');
        for (const [group,ids] of Object.entries(data.comparisonBases)) for (const id of ids) base.append(caption(option(group+'/'+id),()=>label({group,base:id})));
        for (const [op,sign] of Object.entries(comparisonSigns)) operator.append(option(op,sign));
        base.setAttribute('aria-label','比較する要因'); operator.setAttribute('aria-label','比較演算子');
        amount.type='number'; amount.min='0'; amount.step='any'; amount.value='1'; amount.required=true; amount.setAttribute('aria-label','閾値');
        addComparison.append(element('strong','新しい閾値'),base,operator,amount,element('button','条件を追加'));
        addComparison.onsubmit = event => {
            event.preventDefault();
            const [group,id] = base.value.split('/');
            const tag = id + operator.value + Number(amount.value) + (group === 'percentComparisons' ? 'per' : '');
            if (!extra.includes(tag)) extra.push(tag);
            if (!selected.includes(tag)) selected.push(tag);
            refresh();
        };
        filters.append(addComparison,resetButton());
        const summary = element('div',undefined,'branch-tools');
        summary.append(caption(element('span'),()=>selected.map(tagLabel).join(' → ') || '通常待機'),resetButton());
        current.replaceChildren(element('h2','選択中の組み合わせ'),summary);
        const result = data.current;
        if (result.appliedFactors.length) {
            const applied = element('div', undefined, 'branch-tools branch-factors');
            applied.append(element('strong', '採用要因'));
            for (const {tag, inputs} of result.appliedFactors) {
                const choice = data.choices.find(t => t.tag === tag);
                const chip = button('', () => {
                    selected = selected.filter(t => !inputs.includes(t));
                    refresh();
                });
                caption(chip,()=>choice ? label(choice) : tag);
                chip.disabled = inputs.length === 0;
                chip.setAttribute('aria-pressed', 'true');
                chip.title = chip.disabled ? '自動で適用される要因です' : inputs.join('・') + ' を解除';
                applied.append(chip);
            }
            current.append(applied);
        }
        if (result.missing.length) current.append(caption(element('p',undefined,'branch-missing'),()=> '不足している要因：'+result.missing.map(tagLabel).join('・')),
            button('この条件で画像を追加…',()=>{source.scrollIntoView({block:'start'});folder.focus({preventScroll:true});}));
        comparison.replaceChildren();
        showResult(comparison,result);
        comparison.append(folderPreview);
        current.append(comparison);
        destinations.replaceChildren(element('h2','派生先'));
        if (!data.branches.length) destinations.append(element('p','要因を1つ加えて画像が変わる派生先はありません。'));
        for (const branch of data.branches) {
            const box = element('article');
            const action = selected.every(tag => branch.selected.includes(tag)) ? '＋ ' : '変更：';
            box.append(caption(button('',()=>{selected=branch.selected;refresh();current.scrollIntoView({block:'start'});}),()=>action+tagLabel(branch.tag)));
            showResult(box,branch,true);destinations.append(box);
        }
        updateImport();
    }
    function updateImport() {
        keepName.disabled = importing || !selectedMaterial?.combination;
        renameAction.disabled = importing || loading || !data || !selectedMaterial || !/\.png$/i.test(selectedMaterial.name);
        const index = Number(renameHover.checked);
        renameTarget.textContent = data?.matchingFiles[index].includes(selectedMaterial?.name)
            ? selectedMaterial.name : data?.filenames[index] ?? '';
        const dest = data?.filenames[Number(hover.checked)];
        filename.textContent = dest ? (chosen ? chosen.name + ' → ' : '') + dest : '';
        copy.disabled = previewCopy.disabled = !data || !chosen?.file || importing || loading || scanning;
    }
    function updatePreview() {
        previewImage.removeAttribute('src');
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = chosen?.file ? URL.createObjectURL(chosen.file) : undefined;
        folderPreview.hidden = !chosen;
        if (chosen) {
            previewImage.alt = chosen.name;
            previewName.textContent = chosen.path;
        }
        if (previewUrl) {
            previewImage.src = previewUrl;
        }
        updateImport();
    }
    function selectFile(file) {
        chosen = file;
        updatePreview();
        if (file) {
            previewTitle.focus({preventScroll:true});
            comparison.scrollIntoView({block:'nearest'});
        }
    }
    function thumbnailUrl(name) {
        return '/portrait-thumbnail?name=' + encodeURIComponent(name) + '&v=' + (versions.get(name) ?? 0);
    }
    function portraitThumbnailImage(name, alt) {
        const img = element('img'); img.loading = 'lazy'; img.alt = alt;
        img.dataset.portrait = name;
        img.onerror = () => {
            if (img.getAttribute('src').startsWith('/portrait-thumbnail?'))
                img.src = '/asset?name=' + encodeURIComponent('character/' + name) + '&v=' + (versions.get(name) ?? 0);
        };
        img.src = thumbnailUrl(name);
        return img;
    }
    function reloadPortraits(names) {
        const stamp = Date.now();
        for (const img of host.querySelectorAll('img[data-portrait]')) {
            const name = img.dataset.portrait;
            if (names && !names.has('*') && !names.has(name)) continue;
            versions.set(name, stamp);
            img.src = thumbnailUrl(name);
        }
    }
    function updateVisibility() {
        if (host.hidden && !unregisteredList.hidden) closeUnregisteredFiles();
        if (host.hidden || document.hidden) {
            stream?.close();
            stream = undefined;
            clearInterval(poll);
            poll = undefined;
            return;
        }
        if (!stream) {
            stream = new EventSource('/portrait-changes');
            stream.onopen = () => { versions.clear(); reloadPortraits(); };
            stream.onmessage = e => reloadPortraits(new Set(JSON.parse(e.data)));
        }
        if (!sourceDirectory || !files.length) {
            clearInterval(poll);
            poll = undefined;
        } else if (!poll) {
            poll = setInterval(refreshFolderFiles, 2000);
            refreshFolderFiles();
        }
    }
    async function latestFile(entry) {
        return entry.dir ? (await entry.dir.getFileHandle(entry.name)).getFile() : entry.file;
    }
    function updateTile(entry) {
        const tile = tiles.get(entry);
        if (!tile) return;
        if (tile.url) URL.revokeObjectURL(tile.url);
        tile.url = entry.file && URL.createObjectURL(entry.file);
        if (tile.url) tile.img.src = tile.url;
        else tile.img.removeAttribute('src');
    }
    async function refreshFolderFiles() {
        const list = files;
        if (readingFolder === list || host.hidden || document.hidden) return;
        readingFolder = list;
        try {
            const entries = new Set(tiles.keys());
            if (chosen) entries.add(chosen);
            await Promise.all([...entries].filter(entry => entry.dir).map(async entry => {
                let file;
                try { file = await latestFile(entry); }
                catch (error) {
                    if (files !== list) return;
                    if (error.name !== 'NotFoundError') { importNote.textContent = error.message; return; }
                }
                if (files !== list) return;
                if (entry.file?.lastModified === file?.lastModified && entry.file?.size === file?.size) return;
                entry.file = file;
                updateTile(entry);
                if (chosen === entry) updatePreview();
            }));
        } finally {
            if (readingFolder === list) readingFolder = undefined;
        }
    }
    function renderFiles() {
        for (const tile of tiles.values()) if (tile.url) URL.revokeObjectURL(tile.url);
        tiles.clear();
        gallery.replaceChildren();
        if (!files.length) {
            gallery.append(element('p','PNG画像のあるフォルダを選択してください。','hint'));
            return;
        }
        const pages = Math.ceil(files.length/folderPageSize);
        const nav = element('div',undefined,'branch-tools');
        const prev = button('前へ', () => { filePage--; renderFiles(); });
        const next = button('次へ', () => { filePage++; renderFiles(); });
        prev.disabled = filePage === 0;
        next.disabled = filePage + 1 >= pages;
        nav.append(prev,element('span',`${filePage+1} / ${pages}（${files.length}枚）`),next);
        const list = element('div',undefined,'branch-files');
        for (const file of files.slice(filePage * folderPageSize, (filePage + 1) * folderPageSize)) {
            const tile = button('', () => {
                const next = chosen === file ? undefined : file;
                for (const item of list.children) item.setAttribute('aria-pressed', String(item === tile && !!next));
                selectFile(next);
            });
            const img = element('img');
            img.loading = 'lazy';
            img.alt = '';
            tiles.set(file, {img});
            updateTile(file);
            tile.setAttribute('aria-pressed', String(chosen === file));
            tile.append(img,element('span', file.path));
            list.append(tile);
        }
        gallery.append(nav,list);
        refreshFolderFiles();
    }
    async function scanDirectory(directory, preserve) {
        if (scanning) return;
        scanning = true;
        const picker = fileLabel.querySelector('button, input');
        picker.disabled = reloadFolder.disabled = true;
        updateImport();
        try {
            const entries = [];
            async function collect(dir, prefix) {
                for await (const handle of dir.values()) {
                    const path = prefix + '/' + handle.name;
                    if (handle.kind === 'directory') await collect(handle, path);
                    else if (/\.png$/i.test(handle.name)) entries.push({name:handle.name, path, dir});
                }
            }
            await collect(directory, directory.name);
            sourceDirectory = directory;
            setFolder(entries, preserve);
            importNote.textContent = '';
        } catch (error) {
            if (!preserve) fileLabel.replaceChildren('素材フォルダ ', folder);
            importNote.textContent = '素材フォルダを読み込めませんでした。' + error.message;
        } finally {
            scanning = false;
            picker.disabled = false;
            reloadFolder.disabled = !folderSelected;
            updateImport();
        }
    }
    function setFolder(entries, preserve) {
        files = entries.sort((a,b) => a.path.localeCompare(b.path));
        const previousPath = preserve ? chosen?.path : undefined;
        chosen = files.find(file => file.path === previousPath);
        filePage = preserve ? Math.min(filePage, Math.max(0, Math.ceil(files.length / folderPageSize) - 1)) : 0;
        folderSelected = true;
        reloadFolder.disabled = false;
        updatePreview();
        renderFiles();
        updateVisibility();
    }
    folder.onchange = () => {
        if (!folder.files.length) return;
        const entries = Array.from(folder.files).filter(f => /\.png$/i.test(f.name))
            .map(file => ({file, name:file.name, path:file.webkitRelativePath || file.name}));
        const sameFolder = !sourceDirectory && files[0]?.path.split('/')[0] === folder.files[0].webkitRelativePath.split('/')[0];
        sourceDirectory = undefined;
        setFolder(entries, sameFolder);
    };
    hover.onchange=updateImport;
    async function upload() {
        if (!chosen?.file || !data || importing || loading || scanning) return;
        importing = true;
        updateImport();
        importNote.textContent = '画像を追加しています…';
        const q = params();
        const request = revision;
        q.set('hover', hover.checked ? '1' : '0');
        q.set('name', data.filenames[Number(hover.checked)]);
        try {
            const r = await fetch('/api/portrait-import?' + q, {
                method: 'POST', headers: {'X-Editor-Token': token, 'Content-Type':'image/png'}, body: await latestFile(chosen),
            });
            const answer = await r.json();
            if (!r.ok) throw Error(answer.error);
            onImport(answer.name);
            importNote.textContent = '追加しました：'+answer.name;
            if (!host.hidden && request === revision) await editPlacement(answer.name.slice(0, -4));
            if (!host.hidden) await refresh(importNote.textContent);
        } catch (error) {
            importNote.textContent = error.message;
        } finally {
            importing = false;
            updateImport();
        }
    }
    renderFiles();
    document.addEventListener('visibilitychange', updateVisibility);
    return { refresh, updateVisibility,
        imageIds:()=>[...data?.current?.normal??[],...data?.current?.hover??[]].map(p=>p.id),
        location:()=>({category,selected:[...selected],extra:[...extra]}),
        restore(state){
            category=state.category;selected=[...state.selected];extra=[...state.extra];
        }
    };
}
