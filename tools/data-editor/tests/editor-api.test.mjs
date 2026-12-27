import {portraitDraftSource,snapshotPlacement} from '../public/portrait-anchors.js';
import {portraitValues} from '../public/sprite-values.js';
import {applyEditorDrafts,previewDraft} from '../public/editor-session.js';
import {shapeDraft} from '../public/reaction-shape-editor.js';
import {literal} from '../public/sprite-values.js';
import {enemyTables} from '../public/enemy-tables.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createHash } from 'node:crypto';

// Isolated source/tool copies: no requests write the developer's real drafts or game.
test('portrait numeric saves, explicit validation and no-build apply work through the API', async t => {
    const repo = process.cwd();
    // Vite ignores node_modules, so fixture writes never reload a developer's open game.
    const cache = path.join(repo, 'node_modules', '.cache');
    await fs.mkdir(cache, { recursive: true });
    const prefix = path.join(cache, 'stts-editor-api-');
    const root = await fs.mkdtemp(prefix);
    const tool = path.join(root, 'tools/data-editor');
    let child;
    t.after(async () => {
        if (child && child.exitCode === null) { const closed = once(child, 'exit'); child.stdin.write('exit\n'); await closed; }
        assert.ok(path.resolve(root).startsWith(prefix));
        await fs.rm(root, { recursive: true, force: true });
    });
    await fs.cp(path.join(repo, 'src'), path.join(root, 'src'), { recursive: true });
    await fs.copyFile(path.join(repo, 'tsconfig.json'), path.join(root, 'tsconfig.json'));
    await fs.mkdir(path.join(root,'assets/font'),{recursive:true});
    await fs.writeFile(path.join(root,'assets/font/Kei_Ji-P.ttf'),'test font');
    await fs.mkdir(path.join(root,'assets/ui'),{recursive:true});
    for(const name of ['crayon-strokes.json','end-turn-brush.json','crayon-coverage.webp','menu-paper.webp'])
        await fs.copyFile(path.join(repo,'assets/ui',name),path.join(root,'assets/ui',name));
    await fs.mkdir(tool, { recursive: true });
    // The editor imports the study builder without regenerating the standalone HTML.
    await fs.cp(path.join(repo,'tools/reaction-lab'),path.join(root,'tools/reaction-lab'),{recursive:true});
    await fs.mkdir(path.join(root,'docs'),{recursive:true});
    const promptFile=path.join(root,'docs/illustration-prompts.md');
    await fs.writeFile(promptFile,'## 通常カード\n\n## プロローグ専用カード\n\n## 通常イベントスチル\n\n## プロローグイベントスチル\n');
    await fs.mkdir(path.join(root,'scripts'),{recursive:true});
    await fs.copyFile(path.join(repo,'scripts/voice-index.mjs'),path.join(root,'scripts/voice-index.mjs'));
    await fs.copyFile(path.join(repo, 'tools/gallery-thumbnail.mjs'), path.join(root, 'tools/gallery-thumbnail.mjs'));
    for (const entry of await fs.readdir(path.join(repo, 'tools/data-editor'), { withFileTypes: true })) {
        if (entry.name === 'public' || entry.isFile()) await fs.cp(path.join(repo, 'tools/data-editor', entry.name), path.join(tool, entry.name), { recursive: true });
    }
    for (const dir of ['assets/image/character', 'assets/image/background']) await fs.mkdir(path.join(root, dir), { recursive: true });
    // Hold the isolated fixture's atomic write long enough to exercise a GET
    // changing the server's active model during the numeric fast path.
    const transactionFile = path.join(tool, 'transaction.mjs');
    await fs.writeFile(transactionFile, (await fs.readFile(transactionFile, 'utf8')).replace('export async function atomicWrite(file, text) {',
        "export async function atomicWrite(file, text) { process.stdout.write('TEST_WRITE_WAIT\\n'); await new Promise(resolve => setTimeout(resolve, 250));"));
    child = spawn(process.execPath, [path.join(tool, 'launch.mjs')], { cwd: root, env: { ...process.env, STTS_EDITOR_PORT: '0', STTS_EDITOR_STATE_DIR: path.join(root, 'state') }, windowsHide: true });
    let output = '';
    child.stdout.on('data', data => output += data);
    child.stderr.on('data', data => output += data);
    const deadline = Date.now() + 30000;
    while (!output.match(/http:\/\/127\.0\.0\.1:\d+/)) {
        if (child.exitCode !== null || Date.now() > deadline) throw Error(output || 'server did not start');
        await new Promise(resolve => setTimeout(resolve, 25));
    }
    let url = output.match(/http:\/\/127\.0\.0\.1:\d+/)[0];
    const duplicate = spawn(process.execPath, [path.join(tool, 'server.mjs')], {
        cwd: root, env: { ...process.env, STTS_EDITOR_PORT: new URL(url).port, STTS_EDITOR_STATE_DIR: path.join(root, 'state') }, windowsHide: true,
    });
    let warning = '';
    duplicate.stderr.on('data', data => warning += data);
    assert.equal((await once(duplicate, 'close'))[0], 2);
    assert.match(warning, /元のコンソールで rs/);
    const home = await fetch(url);
    assert.match(home.headers.get('content-security-policy'), /media-src 'self' blob:/);
    const html = await home.text();
    // A missing imported module prevents app.js from reaching its loading/error UI.
    const visited = new Set();
    async function checkModule(moduleUrl) {
        if (visited.has(moduleUrl)) return;
        visited.add(moduleUrl);
        const response = await fetch(moduleUrl);
        assert.equal(response.status, 200, moduleUrl);
        assert.match(response.headers.get('content-type'), /javascript/, moduleUrl);
        const code = await response.text();
        for (const match of code.matchAll(/(?:from\s*|import\s*)['"](\.\.?\/[^'"]+\.js)['"]/g)) {
            await checkModule(new URL(match[1], moduleUrl).href);
        }
    }
    for(const file of ['crayon-coverage.webp','menu-paper.webp'])
        assert.equal((await fetch(url+'/asset?name='+file)).headers.get('content-type'),'image/webp');
    for(const name of ['shared/crayonMaterial.js','assets/ui/crayon-strokes.json','assets/ui/end-turn-brush.json','assets/ui/crayon-coverage.webp','assets/ui/menu-paper.webp','models/renderResolution'])
        await checkModule(url+'/'+name);
    await checkModule(url + '/app.js');
    await checkModule(url + '/shared/reactionDecor');
    await checkModule(url + '/shared/reactionJoin.mjs');
    await checkModule(url + '/src/models/idleDraw.mjs');
    for (const file of ['reaction-editor.js','reaction-shape-editor.js','models/reactionShape','models/enemyLayout','reaction-simulation.js','reaction-labels.js','shared/reactionArt.js','models/reactionLayout','shared/fonts','shared/cardHover.js','data/ui'])
        await checkModule(url+'/'+file);
    assert.equal(await (await fetch(url+'/reaction-font.ttf')).text(),'test font');
    await checkModule(url + '/shared/portraitTouch.js');
    await checkModule(url + '/rule-editor.js');
    await checkModule(url + '/visual-settings.js');
    for(const resource of ['related.js','editor-navigation.js','inspection-values.js','inspection-stage.js','inspection.js','shared/baseVoiceFormula.js','shared/cardTextResolution.js','shared/renderResolution','shared/cardArtworkVariants.js','presentation-studio.js','presentation-stage.js','effect-preview.js','encounter-preview.js','shared/epHeartMotion.js','shared/encounter.js','presentation-extras.js','presentation-canvas.js','shared/portraitIdle.js','src/models/relicLayout.mjs','src/models/presentationMath.mjs','shared/cardTactics.js','shared/cardHover.js','shared/battlePresentation.js','shared/ribbonDrawing.js','shared/ribbonMotion','data/ui','data/battlePresentation'])
        await checkModule(url+'/'+resource);
    await checkModule(url + '/shared/conversationTransition.js');
    await checkModule(url + '/shared/conversationVoice.js');
    await checkModule(url + '/conversation-audio.js');
    for(const name of ['media-picker','draft-badge','prompt-editor'])await checkModule(url+'/'+name+'.js');

    await checkModule(url + '/data/conversationTransitions');
    assert.ok(visited.has(url + '/conversation-preview.js'));
    assert.equal((await fetch(url + '/conversation-editor.css')).status,200);
    await checkModule(url + '/shared/peakTiming.js');
    await checkModule(url + '/shared/epPresentation.js');
    assert.ok(visited.has(url + '/portrait-anchors.js'));
    let token = html.match(/name="editor-token" content="([^"]+)"/)[1];
    const api = async (endpoint, data) => {
        const response = await fetch(`${url}/api/${endpoint}`, { method: data === undefined ? 'GET' : 'POST', headers: { 'X-Editor-Token': token, 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
        const result = await response.json();
        assert.equal(response.ok, true, result.error);
        return result;
    };
    const file = 'src/data/characterPortraits.ts';
    const beforeAddition=await api('file?file='+encodeURIComponent(file));
    const candidate=await api('add-preview',{source:"effect('hpDamage', 'player', 2, {damageEffectPart:'M'})"});
    assert.equal(candidate.args[3].entries[0].node.value,'M');
    const afterAddition=await api('file?file='+encodeURIComponent(file));
    assert.equal(afterAddition.sourceHash,beforeAddition.sourceHash);
    assert.equal(afterAddition.base,beforeAddition.base);
    assert.deepEqual(await api('tabs'),{favorites:[],order:[]});
    const prefs={favorites:['voice','cards'],order:['cards','future','voice']};
    await api('tabs',prefs);assert.deepEqual(await api('tabs'),prefs);
    const prompts=await api('illustration-prompts');
    const status=await api('prompt-status');
    assert.equal(status.missing,prompts.rows.filter(r=>r.missing).length);
    const first=prompts.rows.find(r=>r.file==='card/strike_normal.png');
    assert.ok(first.missing);
    assert.deepEqual(status.links.find(r=>r.file===first.file),{key:first.key,id:'strike',file:first.file});
    const updated=await api('illustration-prompts',{revision:prompts.revision,changes:{[first.key]:'例文'}});
    assert.equal(updated.rows.find(r=>r.file===first.file).text,'例文');
    assert.equal((await api('prompt-status')).missing,status.missing-1);
    assert.ok((await fs.readFile(promptFile,'utf8')).includes('例文'));
    const voiceName = '試聴.wav';
    const voiceBytes = Buffer.from('isolated voice fixture');
    const sha256 = createHash('sha256').update(voiceBytes).digest('hex');
    await fs.mkdir(path.join(root, 'assets/voice'), {recursive:true});
    await fs.writeFile(path.join(root, 'assets/voice', voiceName),voiceBytes);
    await fs.writeFile(path.join(root, 'src/data/voiceSilence.json'), JSON.stringify({
        settings:{leadInMs:40}, tracks:{[voiceName]:{sha256,durationMs:1000,ranges:[{startMs:200,endMs:500,playFromMs:460}]}}
    }));
    assert.deepEqual((await api('voice-review')).files,[voiceName]);
    const voiceQuery = new URLSearchParams({name:voiceName,sha256});
    const graph=await api('related-pages');
    assert.ok(graph.pages.some(([,d,key])=>d==='EFFECT_SPRITES'&&key==='mucus'));
    const voiceInfo = await api('voice-review?' + voiceQuery);
    const audio = await fetch(url + '/api/voice-audio?' + voiceQuery,{headers:{'X-Editor-Token':token}});
    assert.equal(audio.status,200); assert.deepEqual(Buffer.from(await audio.arrayBuffer()),voiceBytes);
    await api('voice-review',{...voiceInfo,name:voiceName,enabled:[],peaks:[{start:460,end:1000}]});
    const library=await api('conversation-voices');
    assert.equal(library[voiceName].sha256,sha256);
    assert.deepEqual(library[voiceName].peaks,[{start:460,end:1000}]);
    const savedVoice = await api('voice-review?' + voiceQuery);
    assert.deepEqual(savedVoice.enabled,[]); assert.deepEqual(savedVoice.peaks,[{start:460,end:1000}]);
    const base = await fs.readFile(path.join(root, file), 'utf8');
    const id = 'Succubus_normal_idle_1';
    const png = await (await import('sharp')).default({ create: { width: 6, height: 9, channels: 4, background: 'white' } }).png().toBuffer();
    const initialCatalog=await api('catalog');
    const tip=await api('definition-preview',{group:'STATUS_DESCRIPTIONS',entry:'Starvation',initial:true});
    assert.match(tip.variants[0].ja,/飢餓/);
    const enemies=await api('file?file=src/data/enemies.ts');
    const rxPreview=await api('reaction-preview',{initial:true,scenario:{card:'strike',target:'grunt'}});
    assert.ok(rxPreview.catalog.cards.length);
    assert.equal(rxPreview.options[0].entry,'damage');
    const forecast=await api('enemy-preview',{initial:true,data:enemyTables(enemies,'grunt').snapshot(),scenario:{enemy:{Charm:1}}});
    assert.equal(forecast.active,'e');
    assert.ok(forecast.forecast.length);
    assert.deepEqual(initialCatalog.assets, []);
    assert.equal(initialCatalog.refs.cards.find(c=>c.key==='strike').english,'Strike');
    await fs.mkdir(path.join(root,'assets/se'));
    await fs.mkdir(path.join(root,'assets/image/overlay'));
    await fs.writeFile(path.join(root,'assets/se/test.mp3'),voiceBytes);
    await fs.writeFile(path.join(root,'assets/image/overlay/title_smog1.png'),png);
    assert.deepEqual((await api('catalog')).seFiles,['test.mp3']);
    const seResponse=await fetch(url+'/se-asset?name=test.mp3');
    assert.equal(seResponse.headers.get('content-type'),'audio/mpeg');
    assert.deepEqual(Buffer.from(await seResponse.arrayBuffer()),voiceBytes);
    assert.equal((await fetch(url+'/se-asset?name=../test.mp3')).ok,false);
    assert.equal((await fetch(url+'/asset?name=overlay/title_smog1.png')).status,200);
    assert.equal((await fetch(url+'/catalog-image?name=overlay/title_smog1.png')).status,200);
    assert.equal((await fetch(url+'/catalog-image?name=../sprite/test.png')).ok,false);
    await fs.mkdir(path.join(root, 'assets/sprite'));
    await fs.writeFile(path.join(root, 'assets/sprite/test.png'), png);
    await fs.writeFile(path.join(root, 'assets/image/character', id + '.png'), png);
    assert.deepEqual((await api('catalog')).assets, ['test.png', 'character/' + id + '.png']);
    assert.deepEqual(Buffer.from(await (await fetch(url + '/asset?name=test.png')).arrayBuffer()), png);
    const branches = await api('portrait-branches?category=normal&factor=Starvation');
    assert.deepEqual(branches.current.missing, ['Starvation']);
    assert.equal(branches.filenames[0], 'Succubus_normal_Starvation_1.png');
    const importParams = new URLSearchParams({ category: 'normal', factor: 'Starvation', name: branches.filenames[0] });
    const imported = await fetch(url + '/api/portrait-import?' + importParams, {
        method: 'POST', headers: { 'X-Editor-Token': token, 'Content-Type': 'image/png' }, body: png,
    });
    assert.deepEqual(await imported.json(), { name: branches.filenames[0] });
    const thumb = await fetch(url + '/portrait-thumbnail?name=' + branches.filenames[0]);
    assert.equal(thumb.headers.get('content-type'), 'image/webp');
    const before = Buffer.from(await thumb.arrayBuffer());
    const changes = await fetch(url + '/portrait-changes', {signal: AbortSignal.timeout(5000)});
    const reader = changes.body.getReader();
    try {
        const updated = await (await import('sharp')).default({create:{width:30,height:18,channels:4,background:'red'}}).png().toBuffer();
        await fs.writeFile(path.join(root, 'assets/image/character', branches.filenames[0]), updated);
        let events = '';
        while (!events.includes(branches.filenames[0])) {
            const part = await reader.read();
            assert.equal(part.done, false);
            events += Buffer.from(part.value).toString();
        }
        const refreshed = await fetch(url + '/portrait-thumbnail?name=' + branches.filenames[0]);
        const after = Buffer.from(await refreshed.arrayBuffer());
        assert.notDeepEqual(after, before);
        const metadata = await (await import('sharp')).default(after).metadata();
        assert.deepEqual([metadata.format, metadata.width, metadata.height], ['webp', 10, 6]);
    } finally { await reader.cancel(); }
    let model = await api('file?file=' + file);
    const importedId = branches.filenames[0].slice(0, -4);
    const rows = model.declarations.find(d => d.name === 'CHARACTER_PORTRAITS').node.entries;
    assert.equal(rows[rows.findIndex(row => row.key === 'Succubus_normal_hover_1') + 1].key, importedId);
    assert.equal((await api('portrait-edit', { id: importedId })).added, false);
    assert.equal((await api('portrait-edit', { id })).sourceHash, model.sourceHash);
    const placement = m => m.declarations.find(d => d.name === 'CHARACTER_PORTRAITS').node.entries.find(e => e.key === id).node;
    const initialHeight = placement(model).entries.find(e => e.key === 'displayHeight').node.value;
    assert.equal((await fetch(url + '/editor-session.js')).status, 200);
    await api('portrait-preview');
    for (const height of [812.5, 456]) {
        model = await api('file?file=' + file);
        const node = placement(model).entries.find(e => e.key === 'displayHeight').node;
        const source = model.source.slice(0, node.start) + height + model.source.slice(node.end);
        const start = performance.now();
        const waiting = new Promise(resolve => {
            const listen = chunk => {if (chunk.toString().includes('TEST_WRITE_WAIT')) {child.stdout.off('data', listen);resolve();}};
            child.stdout.on('data', listen);
        });
        const saving = api('analyze', { file, source, previousHash: model.sourceHash, ensureAt: placement(model).start });
        await waiting;
        const other = await api('file?file=src/data/player.ts');
        assert.equal(other.file, 'src/data/player.ts');
        const restartAt = output.length;
        if (height === 456) child.stdin.write('rs\n');
        model = await saving;
        assert.equal(model.file, file);
        t.diagnostic(`portrait numeric draft save: ${Math.round(performance.now() - start)} ms`);
        assert.equal(model.source, source);
        assert.equal(placement(model).entries.find(e => e.key === 'displayHeight').node.value, height);
        assert.equal(model.refs, undefined);
        assert.equal(model.diagnostics.length, 0);
        if (height === 456) {
            const deadline = Date.now() + 30000;
            while (!output.slice(restartAt).match(/http:\/\/127\.0\.0\.1:\d+/)) {
                if (child.exitCode !== null || Date.now() > deadline) throw Error(output || 'server did not restart');
                await new Promise(resolve => setTimeout(resolve, 25));
            }
            url = output.slice(restartAt).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
            const html = await (await fetch(url)).text(), previousToken = token;
            token = html.match(/name="editor-token" content="([^"]+)"/)[1];
            assert.notEqual(token, previousToken);
            assert.equal((await api('file?file=' + file)).source, source, 'restart waits for the save and restores its draft');
        }
        await api('portrait-preview');
    }
    assert.equal(await fs.readFile(path.join(root, file), 'utf8'), base);
    assert.equal((await api('portrait-placement?id=' + id)).displayHeight, initialHeight);
    const invalid = await fetch(`${url}/api/analyze`, { method: 'POST', headers: { 'X-Editor-Token': token }, body: JSON.stringify({ file, source: 'const broken = {', previousHash: model.sourceHash }) });
    assert.equal(invalid.status, 400);
    assert.equal((await api('file?file=' + file)).source, model.source);
    // Restore one pre-existing placement, then one newly added placement.
    const { updateCardArtworkSource, restoreCardArtworkSource } = await import('../public/card-artwork-edit.js');
    const artworkFile = 'src/data/cardAppearance.ts';
    const preview = () => api('card-artwork-preview?entry=feverPiston');
    const original = await preview();
    let appearance = await api('file?file=' + artworkFile);
    const originalSource = appearance.source;
    async function changePlacement(edit) {
        const card = appearance.declarations.find(d => d.name === 'CARD_ARTWORK').node.entries.find(e => e.key === 'feverPiston').node;
        const source = appearance.source.slice(0, card.start) + edit(card) + appearance.source.slice(card.end);
        appearance = await api('analyze', { file: artworkFile, source, previousHash: appearance.sourceHash, ensureAt: card.start });
    }
    await changePlacement(card => updateCardArtworkSource(card, new Map([
        ['normal', { ...original.artworkSettings.normal, edgeMode: 'diffuse', offsetX: 123 }],
        ['example', { rotation: 12 }],
    ])));
    assert.ok((await api('draft-pages')).some(p=>p.file===artworkFile&&p.declaration==='CARD_ARTWORK'&&p.entry==='feverPiston'));
    const changed = await preview();
    const pages = await api('search-index');
    const artIndex = pages.find(p=>p.file===artworkFile).declarations.find(d=>d.name==='CARD_ARTWORK');
    assert.match(artIndex.node.entries.find(e=>e.key==='feverPiston').node.source,/edgeMode: 'diffuse'/);
    assert.deepEqual(changed.originalSlots, original.originalSlots);
    assert.equal(changed.artworkSettings.normal.edgeMode, 'diffuse');
    await changePlacement(card => restoreCardArtworkSource(card, 'normal', changed.originalSlots));
    const restored = await preview();
    assert.deepEqual(restored.artworkSettings.normal, original.artworkSettings.normal);
    assert.equal(restored.artworkSettings.example.rotation, 12);
    await changePlacement(card => restoreCardArtworkSource(card, 'example', restored.originalSlots));
    assert.ok(appearance.source === originalSource, 'discarding both placements should leave no file-wide changes');
    assert.equal(JSON.parse(await fs.readFile(path.join(root, 'state/drafts.json'), 'utf8'))[artworkFile], undefined);

    const {editSound}=await import('../public/sound-library.js');
    const soundFile='src/data/soundEffects.ts';
    const sounds=await api('file?file='+soundFile);
    const edited=await api('analyze',{file:soundFile,source:editSound(sounds,'sampleAdded',['test'],.45),previousHash:sounds.sourceHash});
    assert.ok(edited.refs.soundEffects.some(s=>s.key==='sampleAdded'));
    assert.deepEqual(edited.diagnostics??[],[]);
    // Apply directly from the shape preview, without "下書きへ反映".
    const rxFile='src/data/reactions.ts';
    const rx=await api('file?file='+rxFile);
    const group=(data,name)=>data.declarations.find(d=>d.name===name).node;
    const ui=group(rx,'REACTION_UI'), shapes=group(rx,'REACTION_SHAPES');
    const overrides={
        'milk/thought':{width:8,height:-4,dots:[{x:30,y:10,radius:6.4},{x:60,y:8,radius:10}]},
        'wing/speech':{height:3,length:46},
    };
    const values={...literal(ui),touchGap:-13,enemyLimit:!literal(ui).enemyLimit};
    const studio={pendingDraft:()=>shapeDraft(rx.source,shapes,overrides,ui,values)};
    const cast=group(model,'CHARACTER_PORTRAITS').entries.filter(e=>e.node.kind==='object'&&e.key!==id).slice(0,2);
    assert.equal(cast.length,2);
    const adjusted=new Map(cast.map(({key,node},i)=>[key,{
        ...snapshotPlacement(portraitValues(key,model)),originalSource:node.source,
        offsetX:i===0?-31:22,epPoints:{M:{x:.12,y:.31}},
    }]));
    const stale=new Map(adjusted);stale.set(cast[0].key,{originalSource:'old'});
    assert.throws(()=>portraitDraftSource(model,stale),/変更/);
    const batch=previewDraft('立ち絵',()=>adjusted.size,()=>adjusted,async changes=>{
        const source=portraitDraftSource(model,changes);
        model=await api('analyze',{file,source,previousHash:model.sourceHash});
        assert.equal(portraitValues(cast[0].key,model).offsetX,-31);
        assert.equal(portraitValues(cast[1].key,model).offsetX,22);
        assert.deepEqual(portraitValues(cast[1].key,model).epPoints,{M:{x:.12,y:.31}});
    });
    const result=await applyEditorDrafts(studio,async(edit,value)=>{
        const source=rx.source.slice(0,edit.start)+value+rx.source.slice(edit.end);
        const draft=await api('analyze',{file:rxFile,source,previousHash:rx.sourceHash,ensureAt:edit.start});
        const shapeGroup=group(draft,'REACTION_SHAPES');
        const milk=shapeGroup.entries.find(e=>e.key==='milk').node;
        assert.ok(draft.marks.includes(milk.start));
        for(const {key,node} of milk.entries)assert.equal(draft.marks.includes(node.start),key==='thought');
        assert.ok(draft.marks.includes(group(draft,'REACTION_UI').entries.find(e=>e.key==='touchGap').node.start));
    },api,false,[batch]);
    const reopened=await api('file?file='+rxFile);
    assert.deepEqual(reopened.marks,[]);
    const saved=literal(group(reopened,'REACTION_SHAPES'));
    assert.deepEqual(saved.milk.thought,overrides['milk/thought']);
    assert.deepEqual(saved.wing.speech,overrides['wing/speech']);
    assert.deepEqual(saved.cloud,literal(shapes).cloud);
    assert.deepEqual(literal(group(reopened,'REACTION_UI')),values);
    assert.equal(await fs.readFile(path.join(root,rxFile),'utf8'),reopened.source);
    assert.equal(await fs.readFile(path.join(result.backup,rxFile),'utf8'),rx.source);
    assert.deepEqual(await api('draft-pages'),[]);
    assert.equal(result.ok, true); // Fixture has no build script: this proves no build was attempted.
    assert.equal(await fs.readFile(path.join(root, file), 'utf8'), model.source);
    assert.equal(await fs.readFile(path.join(result.backup, file), 'utf8'), base);
    assert.equal((await api('portrait-placement?id=' + id)).displayHeight, 456);
    assert.deepEqual(JSON.parse(await fs.readFile(path.join(root, 'state/drafts.json'), 'utf8')), {});
});
