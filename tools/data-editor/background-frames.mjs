import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { atomicWrite } from './transaction.mjs';
import { portraitDataValues } from './portrait-preview-config.mjs';

const relative = 'src/data/backgroundFrames.json';
const revision = text => createHash('sha256').update(text).digest('hex');
export async function frameCatalog(root, drafts = {}) {
    const read = async file => portraitDataValues(drafts[file]?.source ?? await fs.readFile(path.join(root, file), 'utf8'));
    const { CONVERSATIONS, CONVERSATION_EVENTS } = await read('src/data/conversations.ts');
    const { BATTLE_BACKGROUNDS } = await read('src/data/battlePresentation.ts');
    const files = [];
    for (const folder of ['background', 'event']) {
        for (const e of await fs.readdir(path.join(root, 'assets/image', folder), {withFileTypes:true})) {
            if (e.isFile() && /\.(png|jpe?g|webp)$/i.test(e.name)) files.push(folder + '/' + e.name);
        }
    }
    files.sort((a,b) => a.localeCompare(b,'ja',{numeric:true}));
    const groups = [{scope:'', label:'画像ごとの共通設定', files}];
    function add(scope, label, images) {
        const used = [...new Set(images.filter(f => files.includes(f)))];
        if (used.length) groups.push({scope, label, files:used});
    }
    for (const [id, f] of Object.entries(BATTLE_BACKGROUNDS?.stages ?? {}))
        add('stage:' + id, 'ステージ ' + id, ['background/' + f]);
    for (const [id, f] of Object.entries(BATTLE_BACKGROUNDS?.events ?? {}))
        add('battle:' + id, 'イベント戦闘 · ' + id, ['background/' + f]);
    for (const [id, pages] of Object.entries(CONVERSATIONS ?? {})) {
        if (Array.isArray(pages)) add('conversation:' + id, '会話 · ' + id,
            [...pages.map(p => p?.background), CONVERSATION_EVENTS?.[id]?.thumbnail]);
    }
    const text = await fs.readFile(path.join(root, relative), 'utf8');
    return {groups, settings:JSON.parse(text), revision:revision(text)};
}

export async function saveFrame(root, drafts, data) {
    const current = await frameCatalog(root, drafts);
    if (current.revision !== data.revision) throw Error('別の編集で設定が更新されました。再取得してください。');
    const {file, scope, setting} = data;
    if (!current.groups.some(g => g.scope === scope && g.files.includes(file))) throw Error('画像または使用先が見つかりません。');
    if (setting !== null && setting?.mode !== 'stretch' && !(setting?.mode === 'crop' &&
        Number.isInteger(setting.position) && setting.position >= 0 && setting.position <= 100))
        throw Error('切り取り位置は0～100の整数で指定してください。');
    const {images, overrides} = current.settings;
    const entries = scope ? (overrides[scope] ??= {}) : images;
    if (!setting || (!scope && setting.mode === 'stretch')) delete entries[file];
    else entries[file] = setting.mode === 'crop' ? {mode:'crop',position:setting.position} : {mode:'stretch'};
    if (scope && !Object.keys(entries).length) delete overrides[scope];
    const text = JSON.stringify(current.settings, null, 2) + '\n';
    await atomicWrite(path.join(root, relative), text);
    return {revision:revision(text), settings:current.settings};
}
