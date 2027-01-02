import {serveMapMotion} from './map-motion.mjs';
import {validateMap} from './map-validation.mjs';
import {illustrationPrompts} from './illustration-prompts.mjs';
import {draftPages,changedStarts} from './draft-pages.mjs';
import {relatedIndex} from './related-pages.mjs';
import {reactionPreview} from './reaction-preview.mjs';
import {enemyPreview} from './enemy-preview.mjs';
import { frameCatalog, saveFrame } from './background-frames.mjs';
import { bgmFiles, validateBgm, validateIntentLoops } from './bgm-validation.mjs';
import { conversationVoiceCatalog, loadVoiceReview, saveVoiceReview, voiceBytes } from './voice-review.mjs';
import { cardTextPreview, definitionPreview } from './card-text-preview.mjs';
import { cardArtworkPreviewConfig } from './card-artwork-preview.mjs';
import { validateCardArtworkReferences } from './card-artwork-reference.mjs';
import ts from 'typescript';
import { portraitPreviewConfig, implementationPortraitPlacement, addPortraitPlacement } from './portrait-preview-config.mjs';
import { referenceFieldRule, referenceKey } from './public/reference-fields.js';
import { statusReferenceOptions, validateStatusIconReferences, validateRelicIconReferences } from './status-icon-references.mjs';
import http from 'node:http';
import fs from 'node:fs/promises';
import { readdirSync, watch } from 'node:fs';
import { validatePortraitModels } from './portrait-validation.mjs';
import { validateTutorialTips } from './tutorial-tips-validation.mjs';
import { validateBattlePresentation } from './battle-presentation-validation.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { additionTree, analyze, contracts, contractChanges, dataFiles, diagnostics, hash, programFor, mergeProperties } from './schema.mjs';
import { ensureRequirements, inspectModel } from './semantics.mjs';
import { editLiteral, numericEdits, referenceSignature } from './literal-edit.mjs';
import { updateLiteralModel } from './public/field-policy.js';
import { validateSpriteModels } from './sprite-validation.mjs';
import { validateEventModels } from './event-validation.mjs';
import { reactionFiles, atomicWrite, safeFile, Transactions } from './transaction.mjs';
import {kind,checkReaction,studioPage,serveStudio} from './reaction-studio.mjs';
function marks(file){
    const draft=drafts[file];
    return draft && !file.endsWith('characterPortraits.ts')
        ? changedStarts(file,draft.base,draft.source) : [];
}
const toolRoot = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(toolRoot, '../..');
const stateFile = path.join(process.env.STTS_EDITOR_STATE_DIR ?? path.join(toolRoot, '.state'), 'drafts.json');
const tabFile=path.join(path.dirname(stateFile),'tabs.json');
function tabSettings(input){
    function list(values=[]){
        if(!Array.isArray(values)||values.some(v=>typeof v!=='string'||!v.trim()))throw Error('タブIDは文字列の配列にしてください。');
        return [...new Set(values)];
    }
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('tabs.json の形式が不正です。');
    return {favorites:list(input.favorites),order:list(input.order)};
}
async function readTabs(){
    try{return tabSettings(JSON.parse(await fs.readFile(tabFile,'utf8')));}
    catch(error){
        if(error.code!=='ENOENT')return {...tabSettings({}),warning:'tabs.json を読み込めません。既定順を表示します。設定ファイルを修正して再読み込みしてください。'};
        const defaults=tabSettings({});
        await atomicWrite(tabFile,JSON.stringify(defaults,null,2)+'\n');
        return defaults;
    }
}
let tabWrites=Promise.resolve();
const token = crypto.randomBytes(24).toString('hex');
const transactions = new Transactions(root, toolRoot);
const recovery = await transactions.recover();
let drafts = {};
try {
    drafts = JSON.parse(await fs.readFile(stateFile, 'utf8'));
}
catch (e) {
    if (e.code !== 'ENOENT')
        throw e;
}
for (const [file, d] of Object.entries(drafts)) {
    const current = await fs.readFile(await safeFile(root, file), 'utf8');
    if (d.source === current)
        delete drafts[file];
}
let baseContract = {};
try {
    baseContract = JSON.parse(await fs.readFile(path.join(toolRoot, 'schema-baseline.json'), 'utf8'));
}
catch { }
let currentProgram, programDirty = false, activeModel, portraitConfigCache;
const sources = () => Object.fromEntries(Object.entries(drafts).map(([file, d]) => [file, d.source]));
const placementFile = 'src/data/characterPortraits.ts';
async function registerPlacement(id, parents = []) {
    const draft = drafts[placementFile];
    const previous = draft?.source ?? await fs.readFile(path.join(root, placementFile), 'utf8');
    const placement = addPortraitPlacement(previous, id, parents);
    if (!/^[\w.-]+$/.test(placement.id) || !(await fs.stat(path.join(root, 'assets/image/character', placement.id + '.png'))).isFile())
        throw Error('配置を編集する画像が見つかりません。');
    const added = previous !== placement.source;
    if (added) {
        const next = { ...drafts, [placementFile]: { base: draft?.base ?? previous, source: placement.source } };
        await atomicWrite(stateFile, JSON.stringify(next));
        drafts = next;
        programDirty = true;
        if (activeModel?.file === placementFile) activeModel = undefined;
    }
    return { id: placement.id, added, sourceHash: hash(placement.source) };
}
const refresh = previous => { programDirty = false; activeModel = undefined; return currentProgram = programFor(root, sources(), previous); };
const ensureProgram = () => {
    if (!programDirty) return;
    // Deferred scalar changes already updated this model. A dependent preview
    // may need fresh compiler values without discarding the editable model.
    const retained = activeModel;
    refresh(currentProgram);
    activeModel = retained;
};
function patchActiveModel(file, edits, sourceHash, targetModel = activeModel) {
    if (targetModel?.file !== file) return;
    for (const edit of edits) {
        const value = ts.createSourceFile('v.ts', `const v = ${edit.replacement}`, ts.ScriptTarget.Latest, true).statements[0].declarationList.declarations[0].initializer;
        updateLiteralModel(targetModel, { start: edit.start, end: edit.end }, edit.replacement,
            ts.isStringLiteralLike(value) ? value.text :
            value.kind === ts.SyntaxKind.TrueKeyword ? true : value.kind === ts.SyntaxKind.FalseKeyword ? false : Number(edit.replacement), sourceHash);
    }
    targetModel.diagnostics = [];
    targetModel.issues = inspectModel(targetModel);
}
function canPatchNumbers(file, edits) {
    if (!edits || file === 'src/models/types.ts' || activeModel?.file !== file) return false;
    const literals = new Set();
    function visit(n) {
        if (n.kind === 'number' && n.ensureOwner === undefined && activeModel.schemas[n.schema]?.kind === 'number') literals.add(`${n.start}:${n.end}`);
        for (const child of [...(n.args ?? []), ...(n.items ?? []), ...(n.entries ?? []).map(e => e.node), ...(n.inner ? [n.inner] : [])]) visit(child);
    }
    activeModel.declarations.forEach(d => visit(d.node));
    return edits.every(edit => literals.has(`${edit.start}:${edit.end}`));
}
refresh();
async function spriteImageFiles(directory) {
    try {
        return (await fs.readdir(path.join(root, directory))).filter(file => /\.(png|webp|jpg|jpeg)$/i.test(file));
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
}
async function seFiles() {
    const files = await fs.readdir(path.join(root,'assets/se'),{withFileTypes:true}).catch(error=>{
        if(error.code === 'ENOENT') return [];
        throw error;
    });
    return files.filter(f=>f.isFile() && f.name.endsWith('.mp3')).map(f=>f.name).sort();
}
async function catalog() {
    const diskProgram = programFor(root);
    const [sprites, portraits] = await Promise.all([spriteImageFiles('assets/sprite'), spriteImageFiles('assets/image/character')]);
    return { seFiles: await seFiles(), bgmFiles: bgmFiles(root), imageFiles: await imageNames(), files: await Promise.all([...dataFiles(root),...reactionFiles].map(async (file) => ({ file, dirty: !!drafts[file], conflict: drafts[file] ? hash(await fs.readFile(await safeFile(root, file), 'utf8')) !== hash(drafts[file].base) : false }))), changes: contractChanges(baseContract, contracts(diskProgram, root)), recovery,
        assets: [...sprites, ...portraits.map(file => 'character/' + file)], refs: referenceOptions(currentProgram) };
}
async function imageNames(relative = '') {
    const files = await fs.readdir(path.join(root, 'assets/image', relative), { withFileTypes: true });
    return (await Promise.all(files.map(entry => entry.isDirectory() ? imageNames(relative + entry.name + '/') : entry.isFile() && /\.(png|webp|jpe?g)$/i.test(entry.name) ? [relative + entry.name] : []))).flat();
}
function referenceOptions(program) {
    const result = {};
    for (const [file, name, group = file] of [['map','MAP_STAGES','mapStages'],['map','MAP_SIDES','mapSides'],['map','MAP_EVENTS','mapEvents'],['map','MAP_TRAPS','mapTraps'],['soundEffects', 'SE_FILES'], ['intentPools', 'INTENT_POOL_NAMES'], ['cards', 'CARD_DEFINITIONS'], ['relics', 'RELIC_DEFINITIONS'], ['statuses', 'STATUS_DESCRIPTIONS'], ['enemies', 'ENEMY_DEFINITIONS'], ['enemySprites', 'ENEMY_SPRITES'], ['sprites', 'EFFECT_SPRITES', 'effectSprites'], ['sprites', 'UI_SPRITES', 'uiSprites'], ['characterPortraits', 'CHARACTER_PORTRAITS', 'characterSprites'], ['conversations', 'CONVERSATIONS'], ['conversations', 'CONVERSATION_EVENTS', 'conversationEvents'], ['eventBattles', 'EVENT_BATTLES'], ['playerStates', 'PLAYER_STATE_CONDITIONS']]) {
        const declarations = analyze(program, root, `src/data/${file}.ts`).declarations;
        const rawDeclaration = declarations.find(d => d.name === name)?.node;
        const decl = rawDeclaration?.kind === 'wrap' ? rawDeclaration.inner : rawDeclaration;
        result[group] = decl?.entries?.filter(e => e.key).map(e => {
            const obj = name==='ENEMY_DEFINITIONS'&&e.node.kind==='expression'?declarations.find(d=>d.name===e.node.source)?.node??e.node:e.node.kind === 'call' ? e.node.args[0] : e.node;
            const localizedName = name === 'INTENT_POOL_NAMES' ? e.node : obj?.entries?.find(p => p.key === 'name')?.node;
            return { key: e.key, ...(name==='STATUS_DESCRIPTIONS'?{exclusiveGroup:obj?.entries?.find(p=>p.key==='exclusiveGroup')?.node.value}:{}), id: obj?.entries?.find(p => p.key === 'id')?.node.value ?? (name === 'CARD_DEFINITIONS' || name === 'RELIC_DEFINITIONS' ? e.key : undefined), english: localizedName?.args?.[0]?.value ?? localizedName?.entries?.find(p=>p.key==='en')?.node.value, label: localizedName?.args?.[1]?.value ?? localizedName?.entries?.find(p => p.key === 'ja')?.node.value ?? localizedName?.value ?? e.key,
                assetFile: name === 'CHARACTER_PORTRAITS' ? e.key + '.png' : e.node.source.match(/assets\/sprite\/([^'"`]+)/)?.[1] ?? obj?.entries?.find(p => p.key === 'source')?.node.source.match(/image\/character\/([^'"`]+)/)?.[1],
                definition: { file: `src/data/${file}.ts`, declaration: name, entry: e.key, name: e.key } };
        }) ?? [];
    }
    const voices = analyze(program, root, 'src/data/voices.ts').declarations.find(d => d.name === 'VOICE_TRACKS');
    result.voices = (voices?.node.entries ?? []).map(({key}) => ({
        key, label: key, definition: {file:'src/data/voices.ts', declaration:'VOICE_TRACKS', entry:key, name:key},
    }));
    const availableBgm = new Set(bgmFiles(root).map(file => file.replace(/\.[^.]+$/, '')));
    const trackEntries = analyze(program, root, 'src/data/bgm.ts').declarations.find(d => d.name === 'BGM_TRACKS')?.node.entries ?? [];
    result.bgm = trackEntries.filter(e => availableBgm.delete(e.key)).map(({key}) => ({
        key, label: key, definition: {file: 'src/data/bgm.ts', declaration: 'BGM_TRACKS', entry: key, name: key},
    }));
    result.bgm.push(...[...availableBgm].map(key => ({key, label: key})));
    result.statuses = statusReferenceOptions(program, root, result.statuses);
    result.battles = [{ key: 'normal', label: '通常戦闘' }, ...result.eventBattles];
    result.cardArtwork = analyze(program, root, 'src/data/cardAppearance.ts').declarations.find(d => d.name === 'CARD_ARTWORK')?.node.entries?.map(e => ({ key: e.key, label: e.key, shared:e.node.kind==='string'?e.node.value:undefined, definition: { file: 'src/data/cardAppearance.ts', declaration: 'CARD_ARTWORK', entry: e.key, name: e.key } })) ?? [];
    for (const file of readdirSync(path.join(root, 'assets/image/character')).filter(f => /^.+_.+_[1-9]\d*\.png$/.test(f))) {
        const key = file.slice(0, -4);
        if (!result.characterSprites.some(r => r.key === key)) result.characterSprites.push({ key, label: key, assetFile: file });
    }
    return result;
}
function preflight() {
    const refs = referenceOptions(currentProgram);
    const issues = [...diagnostics(currentProgram, root), ...validateSpriteModels([
        analyze(currentProgram, root, 'src/data/enemySprites.ts'),
        analyze(currentProgram, root, 'src/data/sprites.ts'),
        analyze(currentProgram, root, 'src/data/characterPortraits.ts'),
    ])];
    const statusModel = analyze(currentProgram, root, 'src/data/statuses.ts');
    issues.push(...validateMap(analyze(currentProgram, root, 'src/data/map.ts'),refs,analyze(currentProgram,root,'src/data/enemies.ts')));
    issues.push(...validateEventModels(root, analyze(currentProgram, root, 'src/data/conversations.ts'), analyze(currentProgram, root, 'src/data/eventBattles.ts'), analyze(currentProgram, root, 'src/data/characterPortraits.ts'), statusModel));
    issues.push(...validateBgm(root, analyze(currentProgram, root, 'src/data/bgm.ts'), analyze(currentProgram, root, 'src/data/conversations.ts'), analyze(currentProgram, root, 'src/data/eventBattles.ts')));
    issues.push(...validateTutorialTips(analyze(currentProgram, root, 'src/data/tutorialTips.ts')));
    issues.push(...validateCardArtworkReferences(analyze(currentProgram, root, 'src/data/cardAppearance.ts')));
    issues.push(...validateStatusIconReferences(statusModel));
    issues.push(...validateRelicIconReferences(analyze(currentProgram, root, 'src/data/relics.ts')));
    issues.push(...validatePortraitModels(root, analyze(currentProgram, root, 'src/data/characterPortraits.ts'), analyze(currentProgram, root, 'src/data/portraitFactors.ts')));
    issues.push(...validateBattlePresentation(root, analyze(currentProgram, root, 'src/data/battlePresentation.ts'), analyze(currentProgram, root, 'src/data/eventBattles.ts')));
    for (const file of dataFiles(root).filter(f => f.startsWith('src/data/'))) {
        const model = analyze(currentProgram, root, file);
        issues.push(...model.issues);
        if (file === 'src/data/soundEffects.ts') issues.push(...validateIntentLoops(model));
        function visit(n, key, location, declarationName) {
            const reference = referenceFieldRule(key, declarationName);
            const death = declarationName === 'PORTRAIT_FACTORS' && key === 'states' && n.value === 'Death';
            if (n.kind === 'string' && n.value.trim() && reference && !death) {
                const [group, property] = reference;
                if (!refs[group].some(r => (r[property] ?? r.key) === n.value)) issues.push({ file, line: model.source.slice(0, n.start).split('\n').length, code: 'CONFIG', message: `${location}: 参照先「${n.value}」が ${group} に登録されていません。` });
            }
            for (const e of n.entries ?? []) visit(e.node, referenceKey(e.key, n, declarationName), `${location}.${e.key}`, declarationName);
            (n.args ?? []).forEach((arg, i) => visit(arg, n.parameters[i]?.name, `${location}.${n.parameters[i]?.name ?? i}`, declarationName));
            (n.items ?? []).forEach((arg, i) => visit(arg, key, `${location}[${i + 1}]`, declarationName));
            if (n.inner) visit(n.inner, key, location, declarationName);
        }
        for (const d of model.declarations.filter(d => !d.template && !d.typeDefinition)) visit(d.node, d.name, d.name, d.name);
    }
    return issues;
}
async function body(req) {
    // A network chunk may end in the middle of a UTF-8 character.
    req.setEncoding('utf8');
    let text = '';
    for await (const chunk of req) {
        text += chunk;
        if (text.length > 8000000)
            throw Error('入力サイズが大きすぎます。');
    }
    return JSON.parse(text || '{}');
}
function json(res, value, status = 200) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(value)); }
const relations=relatedIndex(root,dataFiles(root));
let modifying = false, shuttingDown = false;
const portraitStreams = new Set();
const server = http.createServer(async (req, res) => {
    try {
        if (shuttingDown) return json(res, {error:'ツールを再起動しています。完了後に画面を再読み込みしてください。'}, 503);
        const url = new URL(req.url, `http://${req.headers.host}`);
        const expectedHost = `127.0.0.1:${server.address().port}`;
        if (req.headers.host !== expectedHost || req.headers.origin && req.headers.origin !== `http://${expectedHost}`)
            return json(res, { error: 'ローカルのツール画面から操作してください。' }, 403);
        if (url.pathname.startsWith('/api/')) {
            if (req.headers['x-editor-token'] !== token)
                return json(res, { error: 'セッションが変わりました。画面を再読み込みしてください。' }, 403);
            // Numeric/text saves don't invalidate unrelated preview configuration.
            // Compiler work is deferred until a schema-dependent request needs it.
            if (['/api/catalog', '/api/card-text-preview', '/api/card-artwork-preview'].includes(url.pathname)) ensureProgram();
            if(req.method==='GET'&&url.pathname==='/api/tabs')return json(res,await readTabs());
            if(req.method==='GET'&&url.pathname==='/api/prompt-status'){
                ensureProgram();
                const {rows}=await illustrationPrompts(root,currentProgram);
                return json(res,{missing:rows.filter(r=>r.missing).length,links:rows.filter(r=>r.file).map(({key,id,file})=>({key,id,file}))});
            }
            if(req.method==='GET' && url.pathname==='/api/illustration-prompts'){
                ensureProgram();return json(res,await illustrationPrompts(root,currentProgram));
            }
            if (req.method === 'GET' && url.pathname === '/api/draft-pages') return json(res, draftPages(drafts));
            if(req.method==='GET' && url.pathname==='/api/reaction-page')
                return json(res,await studioPage(url.searchParams.get('file'),sources()));
            if (req.method === 'GET' && url.pathname === '/api/related-pages')
                return json(res, relations(currentProgram,drafts));
            if (req.method === 'GET' && url.pathname === '/api/search-index') {
                ensureProgram();
                return json(res, dataFiles(root).map(file => analyze(currentProgram, root, file, true)));
            }
            if (req.method === 'GET' && url.pathname === '/api/catalog')
                return json(res, await catalog());
            if (req.method === 'GET' && url.pathname === '/api/background-frames')
                return json(res, await frameCatalog(root, drafts));
            if (req.method === 'GET' && url.pathname === '/api/conversation-voices')
                return json(res,await conversationVoiceCatalog(root));
            if (req.method === 'GET' && url.pathname === '/api/voice-review')
                return json(res, await loadVoiceReview(root, url.searchParams.get('name')));
            if (req.method === 'GET' && url.pathname === '/api/voice-audio') {
                const bytes = await voiceBytes(root, url.searchParams.get('name'), url.searchParams.get('sha256'));
                res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' });
                res.end(bytes); return;
            }
            if (req.method === 'GET' && url.pathname === '/api/unregistered-portraits') {
                const { readBranchCatalog, describeUnregistered } = await import('./portrait-branches.mjs');
                const catalog = await readBranchCatalog(root, drafts[placementFile]?.source);
                return json(res, describeUnregistered(catalog.unregisteredFiles(), catalog));
            }
            if (req.method === 'GET' && url.pathname === '/api/portrait-branches') {
                const { readBranchCatalog, branchPreview } = await import('./portrait-branches.mjs');
                const data = await readBranchCatalog(root, drafts[placementFile]?.source);
                return json(res, branchPreview(data, url.searchParams.get('category') ?? 'normal',
                    url.searchParams.getAll('factor'), url.searchParams.getAll('option')));
            }
            if (req.method === 'GET' && url.pathname === '/api/card-text-preview')
                return json(res, cardTextPreview(currentProgram, root, url.searchParams.get('entry')));
            if (req.method === 'GET' && url.pathname === '/api/card-artwork-preview')
                return json(res, cardArtworkPreviewConfig(currentProgram, root, url.searchParams.get('entry'), drafts['src/data/cardAppearance.ts']?.base, activeModel));
            if (req.method === 'GET' && url.pathname === '/api/portrait-preview') {
                const dependencies = ['src/data/ui.ts', 'src/data/player.ts', 'src/data/battlePresentation.ts'];
                const key = dependencies.map(file => drafts[file]?.source ?? '').join('\0');
                if (!portraitConfigCache || portraitConfigCache.key !== key) {
                    ensureProgram();
                    portraitConfigCache = { key, config: portraitPreviewConfig(currentProgram, root) };
                }
                return json(res, {...portraitConfigCache.config, framing: JSON.parse(await fs.readFile(path.join(root, 'src/data/backgroundFrames.json'), 'utf8'))});
            }
            if (req.method === 'GET' && url.pathname === '/api/portrait-placement')
                return json(res, implementationPortraitPlacement(await fs.readFile(path.join(root, 'src/data/characterPortraits.ts'), 'utf8'), url.searchParams.get('id')));
            if (req.method === 'GET' && url.pathname === '/api/file') {
                const file = url.searchParams.get('file');
                const target=await safeFile(root, file);
                if(kind(file)){
                    const source=drafts[file]?.source??await fs.readFile(target,'utf8');
                    return json(res,{file,source,sourceHash:hash(source),base:drafts[file]?.base,studio:kind(file),marks:[],declarations:[],issues:[],diagnostics:[]});
                }
                if (activeModel?.file !== file) { ensureProgram(); activeModel = analyze(currentProgram, root, file); }
                return json(res, { ...activeModel, marks:marks(file), base: drafts[file]?.base });
            }
            if (req.method !== 'POST')
                return json(res, { error: '未対応の操作です。' }, 404);
            if(url.pathname==='/api/tabs'){
                const settings=tabSettings(await body(req));
                const write=tabWrites.then(()=>atomicWrite(tabFile,JSON.stringify(settings,null,2)+'\n'));
                tabWrites=write.catch(()=>{});
                await write;
                return json(res,settings);
            }
            if (url.pathname === '/api/add-preview') {
                const { source } = await body(req);
                return json(res, additionTree(source));
            }
            if (url.pathname === '/api/reaction-preview') {
                const input=await body(req);
                ensureProgram();
                return json(res,reactionPreview(currentProgram,root,input));
            }
            if (url.pathname === '/api/enemy-preview') {
                const input=await body(req);
                if(input.initial)ensureProgram();
                return json(res,enemyPreview(currentProgram,root,input));
            }
            if (url.pathname === '/api/definition-preview') {
                const input=await body(req);
                if(input.initial)ensureProgram();
                return json(res, definitionPreview(currentProgram,root,input));
            }
            if (modifying || transactions.busy)
                return json(res, { error: '処理中です。完了後に再操作してください。' }, 409);
            modifying = true;
            try {
                if(url.pathname==='/api/illustration-prompts'){
                    const input=await body(req);ensureProgram();return json(res,await illustrationPrompts(root,currentProgram,input));
                }
                if (url.pathname === '/api/background-frames') return json(res, await saveFrame(root, drafts, await body(req)));
                if (url.pathname === '/api/voice-review') return json(res, await saveVoiceReview(root, await body(req)));
                if (url.pathname === '/api/portrait-import') {
                    const { importBranch } = await import('./portrait-branches.mjs');
                    if (req.headers['content-type'] !== 'image/png') throw Error('PNG画像を選択してください。');
                    const chunks = [];
                    let size = 0;
                    for await (const chunk of req) {
                        size += chunk.length;
                        if (size > 64 * 1024 * 1024) throw Error('登録できる画像は64 MBまでです。');
                        chunks.push(chunk);
                    }
                    return json(res, await importBranch(root, url.searchParams.get('category'), url.searchParams.getAll('factor'),
                        url.searchParams.get('hover') === '1', url.searchParams.get('name'), Buffer.concat(chunks), url.searchParams.getAll('option'),
                        { placementDraft: drafts[placementFile]?.source, registerPlacement }));
                }
                const input = await body(req);
                if(url.pathname==='/api/reaction-draft'){
                    const file=input.file,target=await safeFile(root,file);
                    const current=drafts[file]?.source??await fs.readFile(target,'utf8');
                    if(hash(current)!==input.previousHash)throw Error('別画面で更新されました。最新の情報を取得してください。');
                    const value=await checkReaction(file,input.value,sources());
                    const base=drafts[file]?.base??current;
                    const source=JSON.stringify(value)===JSON.stringify(JSON.parse(base))?base:JSON.stringify(value,null,2)+'\n';
                    const next={...drafts,[file]:{base,source}};
                    if(source===base)delete next[file];
                    await atomicWrite(stateFile,JSON.stringify(next));drafts=next;programDirty=true;
                    return json(res,{source,base,sourceHash:hash(source),dirty:!!drafts[file]});
                }
                if(kind(input.file)&&['/api/analyze','/api/literal'].includes(url.pathname))throw Error('吹き出し専用タブで操作してください。');
                if (url.pathname === '/api/portrait-rename') {
                    if (typeof input.fromName !== 'string') throw Error('未登録素材を選択してください。');
                    const { importBranch } = await import('./portrait-branches.mjs');
                    return json(res, await importBranch(root, input.category, input.factors, input.hover === true, input.name, undefined,
                        input.options, { placementDraft: drafts[placementFile]?.source, registerPlacement, fromName: input.fromName }));
                }
                if (url.pathname === '/api/portrait-edit') {
                    if (typeof input.id !== 'string' || !/^[\w.-]+$/.test(input.id)) throw Error('立ち絵名が不正です。');
                    return json(res, await registerPlacement(input.id));
                }
                if (url.pathname === '/api/literal') {
                    const file = input.file, target = await safeFile(root, file);
                    const previous = drafts[file]?.source ?? await fs.readFile(target, 'utf8');
                    if (!input.previousHash || input.previousHash !== hash(previous)) throw Error('別の画面または更新操作で下書きが変わりました。入力をコピーしてから最新の情報を取得してください。');
                    const source = editLiteral(previous, input), base = drafts[file]?.base ?? previous;
                    const nextDrafts = { ...drafts, [file]: { base, source } };
                    if (source === base) delete nextDrafts[file];
                    await atomicWrite(stateFile, JSON.stringify(nextDrafts));
                    drafts = nextDrafts;
                    programDirty = true;
                    patchActiveModel(file, [input], hash(source));
                    const refsChanged = referenceSignature(previous) !== referenceSignature(source);
                    let refs;
                    if (refsChanged) { ensureProgram(); refs = referenceOptions(currentProgram); }
                    return json(res, { sourceHash: hash(source), marks:marks(file), dirty: source !== base, refs });
                }
                if (url.pathname === '/api/snippet')
                    return json(res, { source: mergeProperties(input.original, input.fragment) });
                if (url.pathname === '/api/analyze') {
                    const file = input.file, target = await safeFile(root, file);
                    if (typeof input.source !== 'string')
                        throw Error('TypeScriptソースを入力してください。');
                    const syntax = ts.createSourceFile(file, input.source, ts.ScriptTarget.Latest, true);
                    if (syntax.parseDiagnostics.length) throw Error(syntax.parseDiagnostics.map(d => `${file}:${syntax.getLineAndCharacterOfPosition(d.start ?? 0).line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, '\n')}`).join('\n'));
                    const analyzedSource = drafts[file]?.source ?? await fs.readFile(target, 'utf8');
                    if (input.previousHash && input.previousHash !== hash(analyzedSource))
                        throw Error('別の画面または更新操作で下書きが変わりました。入力をコピーしてから最新の情報を取得してください。');
                    const base = drafts[file]?.base ?? analyzedSource;
                    const edits = numericEdits(analyzedSource, input.source);
                    if (canPatchNumbers(file, edits)) {
                        const targetModel = activeModel;
                        const nextDrafts = { ...drafts, [file]: { base, source: input.source } };
                        if (base === input.source) delete nextDrafts[file];
                        await atomicWrite(stateFile, JSON.stringify(nextDrafts));
                        drafts = nextDrafts;
                        patchActiveModel(file, edits, hash(input.source), targetModel);
                        activeModel = targetModel;
                        programDirty = true;
                        return json(res, { ...targetModel, marks:marks(file), base });
                    }
                    let proposed, candidate;
                    if (Number.isInteger(input.ensureAt)) {
                        proposed = programFor(root, { ...sources(), [file]: input.source }, currentProgram);
                        candidate = analyze(proposed, root, file);
                        input.source = ensureRequirements(candidate, input.ensureAt);
                    }
                    // Preserve all surrounding source, including the project's compact multiline literals.
                    input.source = input.source.replace(/\r?\n/g, analyzedSource.includes('\r\n') ? '\r\n' : '\n');
                    drafts[file] = { base, source: input.source };
                    if (base === input.source)
                        delete drafts[file];
                    await atomicWrite(stateFile, JSON.stringify(drafts));
                    if (candidate && candidate.source === input.source) {
                        currentProgram = proposed;
                        programDirty = false;
                        activeModel = candidate;
                    } else {
                        refresh(currentProgram);
                        activeModel = analyze(currentProgram, root, file);
                    }
                    const refsChanged = file === 'src/models/types.ts' || referenceSignature(analyzedSource) !== referenceSignature(input.source);
                    return json(res, { ...activeModel, marks:marks(file), base, ...(refsChanged ? { refs: referenceOptions(currentProgram) } : {}) });
                }
                if (url.pathname === '/api/refresh') {
                    portraitConfigCache = undefined;
                    refresh();
                    return json(res, await catalog());
                }
                if (url.pathname === '/api/discard') {
                    portraitConfigCache = undefined;
                    await safeFile(root, input.file);
                    delete drafts[input.file];
                    await atomicWrite(stateFile, JSON.stringify(drafts));
                    refresh();
                    return json(res, await catalog());
                }
                if(['/api/validate','/api/apply'].includes(url.pathname)){
                    const dependent=['reactions','cards','flavorCatalog'].some(id=>drafts['src/data/'+id+'.ts']);
                    for(const file of reactionFiles){
                        if(!drafts[file]&&!(dependent&&kind(file)==='rules'))continue;
                        const saved=JSON.parse(drafts[file]?.source??await fs.readFile(path.join(root,file),'utf8'));
                        if(!drafts[file]&&!saved.overrides?.length)continue;
                        const checked=await checkReaction(file,saved,sources());
                        if(JSON.stringify(checked.overrides)!==JSON.stringify(saved.overrides))throw Error('専用台詞が変更されています。吹き出しルールで参照先を再確認してください。');
                    }
                }
                if (url.pathname === '/api/validate') {
                    refresh();
                    return json(res, { diagnostics: preflight() });
                }
                if (url.pathname === '/api/apply') {
                    const build = input.build !== false;
                    if (build) refresh();
                    const errors = build ? preflight() : [];
                    if (errors.length) return json(res, { ok: false, validationFailed: true, log: errors.map(d => `${d.file}:${d.line} ${d.code}\n${d.message}`).join('\n\n'), diagnostics: errors });
                    const result = await transactions.apply(drafts, { build });
                    if (result.ok) {
                        drafts = {};
                        await atomicWrite(stateFile, '{}');
                    }
                    if (build) refresh();
                    else programDirty = true;
                    return json(res, result);
                }
                if (url.pathname === '/api/build') return json(res, await transactions.buildOnly());
                return json(res, { error: '未対応の操作です。' }, 404);
            }
            finally {
                modifying = false;
            }
        }
        if (req.method !== 'GET')
            return json(res, { error: '未対応の操作です。' }, 405);
        if(await serveMapMotion(root,url,res))return;
        if(await serveStudio(root,url,res))return;
        if(url.pathname==='/data/reactionPlacement.json'){
            res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});
            res.end('export default '+await fs.readFile(path.join(root,'src/data/reactionPlacement.json'),'utf8'));return;
        }
        // Browser equivalents of the JSON and asset imports used by the shared crayon renderer.
        if (['/assets/ui/crayon-strokes.json','/assets/ui/end-turn-brush.json'].includes(url.pathname)) {
            const data = JSON.parse(await fs.readFile(path.join(root,url.pathname),'utf8'));
            res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});
            res.end('export default '+JSON.stringify(data));return;
        }
        if (['/assets/ui/crayon-coverage.webp','/assets/ui/menu-paper.webp','/models/renderResolution'].includes(url.pathname)) {
            res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});
            res.end(url.pathname==='/models/renderResolution'?'export const renderScale=1':'export default '+JSON.stringify('/asset?name='+path.basename(url.pathname)));return;
        }
        if (url.pathname === '/reaction-font.ttf') {
            res.writeHead(200, { 'Content-Type': 'font/ttf' });
            res.end(await fs.readFile(path.join(root, 'assets/font/Kei_Ji-P.ttf')));
            return;
        }
        if(url.pathname==='/map-cave.png'){
            res.writeHead(200,{'Content-Type':'image/png'});
            res.end(await fs.readFile(path.join(root,'assets/image/map/studies/cave.png')));return;
        }
        if(url.pathname==='/map-steps.webp'){
            res.writeHead(200,{'Content-Type':'image/webp'});
            res.end(await fs.readFile(path.join(root,'assets/sprite/map/steps.webp')));return;
        }
        const sharedModules = {
            '/models/encounter.ts':'src/models/encounter.ts',
            ...Object.fromEntries(['graph','forecast','projection','stage','cell-art','road-curve','trap-surface','scroll-route','prison-art','stone','paper-art','encounter-cues','encounter-art','walker','walker/rig','walker/sequence','walker/face'].map(id=>['/shared/'+id+'.mjs','src/map/'+id+'.mjs'])),
            '/shared/reactionArt.js':'src/ui/reactionArt.ts',
            '/shared/reactionComic.mjs':'src/ui/reactionComic.mjs',
            '/shared/reactionJoin.mjs':'src/ui/reactionJoin.mjs',
            '/shared/reactionDecor':'src/ui/reactionDecor.ts',
            '/shared/fonts':'src/ui/fonts.ts',
            '/models/enemyLayout':'src/models/enemyLayout.ts',
            '/models/reactionShape':'src/models/reactionShape.ts',
            '/models/reactionLayout':'src/models/reactionLayout.ts',
            '/shared/crayonMaterial.js':'src/ui/crayonMaterial.ts',
            '/shared/battlePresentation.js': 'src/models/battlePresentation.ts',
            '/shared/encounter.js': 'src/models/encounter.ts',
            '/shared/epHeartMotion.js': 'src/models/epHeartMotion.ts',
            '/shared/portraitIdle.js': 'src/models/portraitIdle.ts',
            '/shared/baseVoiceFormula.js': 'src/models/baseVoiceFormula.ts',
            '/shared/cardTactics.js': 'src/models/cardTactics.ts',
            '/shared/cardTextResolution.js': 'src/models/cardTextResolution.ts',
            '/shared/cardHover.js': 'src/models/cardHover.ts',
            '/shared/ribbonDrawing.js': 'src/ui/ribbonDrawing.ts',
            '/shared/ribbonMotion': 'src/ui/ribbonMotion.ts',
            '/shared/conversationVoice.js':'src/models/conversationVoice.ts',
            '/shared/conversationTransition.js': 'src/models/conversationTransition.ts',
            '/shared/portraitTouch.js': 'src/models/portraitTouch.ts',
            '/data/conversationTransitions': 'src/data/conversationTransitions.ts',
            '/shared/cardArtworkCanvas.js': 'src/ui/cardArtworkCanvas.ts',
            '/shared/cardArtworkGeometry.js': 'src/models/cardArtworkGeometry.ts',
            '/shared/cardArtworkVariants.js': 'src/models/cardArtworkVariants.ts',
            '/shared/peakTiming.js': 'src/models/peakTiming.ts',
            '/shared/epPresentation.js': 'src/data/epPresentation.ts',
        };
        if (Object.hasOwn(sharedModules, url.pathname)) {
            const source = await fs.readFile(path.join(root, sharedModules[url.pathname]), 'utf8');
            const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
            res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(code);
            return;
        }
        if (url.pathname === '/bgm-asset' || url.pathname === '/se-asset') {
            const se = url.pathname === '/se-asset';
            const name = url.searchParams.get('name');
            if (!name || !(se ? await seFiles() : bgmFiles(root)).includes(name)) throw Error('音声ファイル名が不正です。');
            const base = await fs.realpath(path.join(root, se ? 'assets/se' : 'assets/bgm'));
            const target = await fs.realpath(path.join(base, name));
            if (!target.startsWith(base + path.sep)) throw Error('音声の参照先が不正です。');
            const mime = {'.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'}[path.extname(name).toLowerCase()];
            res.writeHead(200, {'Content-Type': mime, 'Cache-Control':'no-cache'});
            res.end(await fs.readFile(target)); return;
        }
        if (req.method === 'GET' && url.pathname === '/portrait-changes') {
            const names = new Set();
            let timer;
            const watcher = watch(path.join(root, 'assets/image/character'), (_event, name) => {
                if (name && !name.endsWith('.png')) return;
                names.add(name || '*');
                clearTimeout(timer);
                timer = setTimeout(() => {
                    res.write('data: ' + JSON.stringify([...names]) + '\n\n');
                    names.clear();
                }, 180);
            });
            res.on('close', () => { watcher.close(); clearTimeout(timer); portraitStreams.delete(res); });
            watcher.on('error', () => res.end());
            portraitStreams.add(res);
            res.writeHead(200, { 'Content-Type':'text/event-stream', 'Cache-Control':'no-store' });
            res.write(': ready\n\n');
            return;
        }
        if (url.pathname === '/portrait-thumbnail') {
            const { portraitThumbnail } = await import('./portrait-images.mjs');
            const bytes = await portraitThumbnail(root, url.searchParams.get('name'));
            res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control':'no-cache' });
            res.end(bytes); return;
        }
        if (url.pathname === '/catalog-image') {
            const asset=url.searchParams.get('name');
            if(!asset||!/\.(png|webp|jpe?g)$/i.test(asset)||asset.split('/').some(p=>!p||p==='.'||p==='..'||/[\\:]/.test(p)))
                throw Error('画像ファイル名が不正です。');
            const base=await fs.realpath(path.join(root,'assets/image'));
            const file=await fs.realpath(path.join(base,asset));
            if(!file.startsWith(base+path.sep)||!/\.(png|webp|jpe?g)$/i.test(file))throw Error('画像の参照先が不正です。');
            const ext=path.extname(file).slice(1).toLowerCase();
            res.writeHead(200,{'Content-Type':'image/'+(ext==='jpg'?'jpeg':ext),'Cache-Control':'no-cache'});
            res.end(await fs.readFile(file));
            return;
        }
        if (url.pathname === '/asset') {
            const asset = url.searchParams.get('name');
            if (!asset || !/^ui\/(?:Sigil|heart\d+)\.png$/.test(asset) && !/^icon\/(?:Relic|Status)\/[\w-]+\.png$/.test(asset) && asset!=='overlay/HandBackground.png' && !/^overlay\/(?:slime_(?:blue|pink)(?:_tare)?|milk)_\d+\.png$/.test(asset) && !/^overlay\/title_smog[0-9]+\.png$/.test(asset) && !/^(?:(?:character|background|event|card)\/)?[^/\\:]+\.(png|webp|jpg|jpeg)$/i.test(asset))
                throw Error('画像ファイル名が不正です。');
            const folder = path.dirname(asset);
            const thumbnail = url.searchParams.has('thumbnail') && ['event','background'].includes(folder);
            const dir = ['crayon-coverage.webp','menu-paper.webp'].includes(asset) ? 'assets/ui' : folder === '.' ? 'assets/sprite' : thumbnail ? 'assets/image/gallery-thumbnails' : 'assets/image';
            const assetRoot = await fs.realpath(path.join(root, dir, folder));
            const file = await fs.realpath(path.join(assetRoot, thumbnail ? path.parse(asset).name + '.webp' : path.basename(asset)));
            if (!file.startsWith(`${assetRoot}${path.sep}`))
                throw Error('画像の参照先が不正です。');
            res.writeHead(200, { 'Content-Type': file.endsWith('.png') ? 'image/png' : file.endsWith('.webp') ? 'image/webp' : 'image/jpeg', 'Cache-Control': 'no-cache' });
            res.end(await fs.readFile(file));
            return;
        }
        const allowed = { '/source-format.js': ['source-format.js', 'text/javascript'], '/diagnostic-navigation.js': ['diagnostic-navigation.js', 'text/javascript'], '/portrait-preview.js': ['portrait-preview.js', 'text/javascript'], '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/reference-fields.js': ['reference-fields.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'], '/help.js': ['help.js', 'text/javascript'], '/field-policy.js': ['field-policy.js', 'text/javascript'], '/sprite-checker.js': ['sprite-checker.js', 'text/javascript'], '/sprite-edit.js': ['sprite-edit.js', 'text/javascript'], '/sprite-values.js': ['sprite-values.js', 'text/javascript'] };
        for(const name of ['map-fields','map-preview'])allowed['/'+name+'.js']=[name+'.js','text/javascript'];
        allowed['/visual-range.js'] = ['visual-range.js','text/javascript'];
        allowed['/enemy-tables.js'] = ['enemy-tables.js','text/javascript'];
        allowed['/enemy-editor.js'] = ['enemy-editor.js','text/javascript'];
        allowed['/enemy-stage.js'] = ['enemy-stage.js','text/javascript'];
        allowed['/add-picker.js'] = ['add-picker.js','text/javascript'];
        allowed['/rule-editor.js'] = ['rule-editor.js', 'text/javascript'];
        allowed['/visual-settings.js'] = ['visual-settings.js', 'text/javascript'];
        allowed['/editor-outline.js'] = ['editor-outline.js', 'text/javascript'];
        allowed['/sound-library.js'] = ['sound-library.js', 'text/javascript'];
        allowed['/priority-editor.js'] = ['priority-editor.js', 'text/javascript'];
        allowed['/conversation-editor.js'] = ['conversation-editor.js', 'text/javascript'];
        allowed['/conversation-preview.js'] = ['conversation-preview.js', 'text/javascript'];
        allowed['/conversation-fields.js'] = ['conversation-fields.js', 'text/javascript'];
        allowed['/data-overview.js'] = ['data-overview.js', 'text/javascript'];
        for (const name of ['presentation-studio','presentation-stage','encounter-preview','effect-preview','presentation-canvas','presentation-extras','presentation-values','presentation-bindings'])
            allowed['/'+name+'.js'] = [name+'.js','text/javascript'];
        // Imports of the shared drawing modules use local preview data, never executable draft source.
        for (const name of ['/data/battlePresentation','/data/ui','/shared/renderResolution'])
            allowed[name] = ['presentation-bindings.js','text/javascript'];
        allowed['/conversation-editor.css'] = ['conversation-editor.css', 'text/css'];
        allowed['/bgm-preview.js'] = ['bgm-preview.js', 'text/javascript'];
        allowed['/background-frames.js'] = ['background-frames.js', 'text/javascript'];
        allowed['/src/models/presentationMath.mjs'] = ['../../../src/models/presentationMath.mjs','text/javascript'];
        allowed['/src/models/idleDraw.mjs'] = ['../../../src/models/idleDraw.mjs','text/javascript'];
        allowed['/src/models/relicLayout.mjs'] = ['../../../src/models/relicLayout.mjs','text/javascript'];
        allowed['/src/models/handBackground.mjs'] = ['../../../src/models/handBackground.mjs', 'text/javascript'];
        allowed['/src/models/backgroundFrame.mjs'] = ['../../../src/models/backgroundFrame.mjs', 'text/javascript'];
        for(const name of ['draft-badge','media-picker','prompt-editor','timeline','tab-layout'])allowed['/'+name+'.js']=[name+'.js','text/javascript'];
        allowed['/conversation-audio.js'] = ['conversation-audio.js','text/javascript'];
        allowed['/voice-review.js'] = ['voice-review.js', 'text/javascript'];
        allowed['/voice-segments.js'] = ['voice-segments.js', 'text/javascript'];
        for (const name of ['reaction-editor.js','reaction-list.js','reaction-labels.js','reaction-simulation.js','reaction-shape-editor.js']) allowed['/'+name]=[name,'text/javascript'];
        allowed['/text-studio.js'] = ['text-studio.js', 'text/javascript'];
        allowed['/inspection.js'] = ['inspection.js','text/javascript'];
        allowed['/inspection-stage.js'] = ['inspection-stage.js','text/javascript'];
        allowed['/inspection-values.js'] = ['inspection-values.js','text/javascript'];
        allowed['/related.js'] = ['related.js', 'text/javascript'];
        allowed['/editor-navigation.js'] = ['editor-navigation.js', 'text/javascript'];
        allowed['/page-search.js'] = ['page-search.js', 'text/javascript'];
        allowed['/step-button.js'] = ['step-button.js', 'text/javascript'];
        allowed['/card-artwork-editor.js'] = ['card-artwork-editor.js', 'text/javascript'];
        allowed['/card-artwork-edit.js'] = ['card-artwork-edit.js', 'text/javascript'];
        allowed['/selection-glow-preview.js'] = ['selection-glow-preview.js', 'text/javascript'];
        allowed['/portrait-anchors.js'] = ['portrait-anchors.js', 'text/javascript'];
        allowed['/portrait-branches.js'] = ['portrait-branches.js', 'text/javascript'];
        allowed['/reaction-studio.js'] = ['reaction-studio.js', 'text/javascript'];
        allowed['/editor-session.js'] = ['editor-session.js', 'text/javascript'];
        if (!allowed[url.pathname])
            return json(res, { error: 'Not found' }, 404);
        const [file, mime] = allowed[url.pathname];
        let content = await fs.readFile(path.join(toolRoot, 'public', file), 'utf8');
        if (file === 'index.html')
            content = content.replace('__TOKEN__', token);
        res.writeHead(200, { 'Content-Type': `${mime}; charset=utf-8`, 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'" });
        res.end(content);
    }
    catch (error) {
        json(res, { error: error.message }, 400);
    }
});
const port = Number(process.env.STTS_EDITOR_PORT ?? 5190);
server.listen(port, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${server.address().port}`;
    console.log(`SttS データ編集ツール: ${url}\n終了: Ctrl+C / 下書きとバックアップは tools/data-editor 内に保存されます。`);
    if (process.argv.includes('--open') && process.platform === 'win32')
        spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true });
});
server.on('error', error => {
    if (error.code === 'EADDRINUSE') {
        console.error(`ポート ${port} は使用中です。このウィンドウではツールを起動できませんでした。\nすでにデータ工房を開いている場合は、元のコンソールで rs + Enter を押してください。\n別のアプリが使用中の場合は、ポートが空いてから起動してください。`);
        process.exitCode = 2;
    } else {
        console.error(`起動できません: ${error.message}`);
        process.exitCode = 1;
    }
    if (process.connected) process.disconnect();
});
function shutdown() {
    if (shuttingDown) return;
    shuttingDown = true;
    for (const res of portraitStreams) res.end();
    // Stop accepting requests, but let saves/apply/build and their responses finish.
    server.close(() => { if (process.connected) process.disconnect(); });
    server.closeIdleConnections();
}
if (process.send) {
    process.on('message', message => {if (message?.type === 'editor-shutdown') shutdown();});
    process.on('disconnect', shutdown);
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
