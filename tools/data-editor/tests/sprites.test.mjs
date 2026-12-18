import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { analyze, programFor, diagnostics } from '../schema.mjs';
import { spriteValues } from '../public/sprite-values.js';
import { updateSpriteSource } from '../public/sprite-edit.js';
import { validateSpriteModels } from '../sprite-validation.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const file = 'src/data/sprites.ts', base = fs.readFileSync(path.join(root, file), 'utf8');
const p = programFor(root);
const portraitFile = 'src/data/characterPortraits.ts', portraitBase = fs.readFileSync(path.join(root, portraitFile), 'utf8');
const portraitModel = analyze(p, root, portraitFile);
const model = analyze(p, root, file), enemies = analyze(p, root, 'src/data/enemySprites.ts');

test('shared sheets expose all fields, stable preview edits and effect references', () => {
    assert.deepEqual(validateSpriteModels([enemies, model]), []);
    assert.deepEqual(model.issues, []);
    const n = model.declarations.find(d => d.name === 'EFFECT_SPRITES').node.entries.find(e => e.key === 'slash').node;
    const before = spriteValues(n, model);
    assert.equal(before.frameRate, 24); assert.equal(before.displayWidth, 270);
    assert.equal(before.opaqueBounds, undefined);
    const source = updateSpriteSource(n, before, { ...before, frameRate: 12, displayWidth: 300 });
    assert.equal(source, n.source.replace('frameRate: 24', 'frameRate: 12').replace('displayWidth: 270', 'displayWidth: 300'));
    assert.deepEqual(diagnostics(programFor(root, { [file]: base.slice(0, n.start) + source + base.slice(n.end) }), root), []);
});

test('portrait preview and edits retain the character image directory', () => {
    const alias = portraitModel.declarations.find(d=>d.name==='CHARACTER_PORTRAITS').node.entries.find(e=>e.key==='Succubus_Death_1').node;
    const reference = portraitModel.declarations.find(d=>d.name==='CHARACTER_PORTRAITS').node.entries.find(e=>e.key===alias.value).node;
    const aliasValues = spriteValues(alias,portraitModel), referenceValues = spriteValues(reference,portraitModel);
    assert.equal(aliasValues.source,referenceValues.source); assert.equal(aliasValues.displayHeight,referenceValues.displayHeight);
    assert.equal(aliasValues.offsetY,referenceValues.offsetY);
    const n = portraitModel.declarations.find(d => d.name === 'CHARACTER_PORTRAITS').node.entries[0].node;
    const values = spriteValues(n, portraitModel);
    assert.equal(values.source, 'character/Succubus_normal_idle_1.png');
    assert.ok(!n.source.includes('source:'));
    assert.equal(values.frameCount, undefined);
    assert.equal(values.frameWidth, undefined);
    assert.ok(values.displayHeight > 0);
    const positioned = updateSpriteSource(n, values, { ...values, displayHeight: 400, offsetX: -20, offsetY: 12 });
    assert.equal(positioned, n.source.replace(`displayHeight: ${values.displayHeight}`, 'displayHeight: 400').replace(`offsetX: ${values.offsetX}`, 'offsetX: -20').replace(`offsetY: ${values.offsetY}`, 'offsetY: 12'));
});

test('portrait preflight validates height while accepting signed per-image offsets', () => {
    const n = portraitModel.declarations.find(d => d.name === 'CHARACTER_PORTRAITS').node.entries[0].node;
    const source = updateSpriteSource(n, spriteValues(n, portraitModel), { ...spriteValues(n, portraitModel), displayHeight: 400, offsetX: -30, offsetY: 15 });
    const edited = portraitBase.slice(0, n.start) + source + portraitBase.slice(n.end);
    assert.deepEqual(validateSpriteModels([analyze(programFor(root, { [portraitFile]: edited }), root, portraitFile)]), []);
    const invalid = edited.replace('displayHeight: 400', 'displayHeight: 0');
    const issues = validateSpriteModels([analyze(programFor(root, { [portraitFile]: invalid }), root, portraitFile)]);
    assert.ok(issues.some(i => i.message.includes('CHARACTER_PORTRAITS.Succubus_normal_idle_1.displayHeight')));
});

test('preflight rejects global key collisions, invalid frame settings and unusable effects', () => {
    const source = base.replace("textureKey: 'slash-effect'", "textureKey: 'grunt-idle'")
        .replace('frameCount: 16', 'frameCount: 0').replaceAll('repeat: 0', 'repeat: -1')
        .replace("spriteIds: ['strike']", 'spriteIds: []')
        .replace("spriteIds: ['slice']", "spriteIds: ['missing']")
        .replace('amountPerSprite: 2', 'amountPerSprite: 0');
    const bad = analyze(programFor(root, { [file]: source }), root, file);
    const issues = validateSpriteModels([enemies, bad]);
    for (const message of ['重複', 'frameCount', '.repeat', '1件以上', '未登録', 'amountPerSprite']) assert.ok(issues.some(i => i.message.includes(message)), message);
});

// Test the actual runtime with a small Phaser surface; never used by the editor.
function runtime() {
    const cache = new Map();
    function load(relative) {
        const filename = path.resolve(root, relative);
        if (cache.has(filename)) return cache.get(filename);
        const assets = Object.fromEntries(fs.readdirSync(path.join(root,'assets/image/character')).filter(f=>f.endsWith('.png')).map(f=>['../../assets/image/character/'+f,pathToFileURL(path.join(root,'assets/image/character',f)).href]));
        const source = fs.readFileSync(filename, 'utf8').replace(/import\.meta\.glob\([^;]+?\)(?= as Record)/g, JSON.stringify(assets)).replaceAll('import.meta.url', JSON.stringify(pathToFileURL(filename).href));
        const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
        const module = { exports: {} }; cache.set(filename, module.exports);
        new Function('require', 'module', 'exports', js)(name => load(path.resolve(path.dirname(filename), name.endsWith('.mjs') ? name : name + '.ts')), module, module.exports);
        return module.exports;
    }
    return { api: load('src/ui/sprites.ts'), data: load('src/data/sprites.ts'), enemyData: load('src/data/enemySprites.ts'), portraits: load('src/ui/playerPortrait.ts'), characterData: load('src/models/portraitAssets.ts'), playerData: load('src/data/player.ts') };
}
function sceneMock() {
    const loaded = [], images = [], animations = [], sprites = [], tweens = [];
    const scene = {
        textures: { exists: () => false },
        load: { spritesheet: (...args) => loaded.push(args), image: (...args) => images.push(args) },
        anims: { exists: key => animations.some(a => a.key === key), create: a => animations.push(a), generateFrameNumbers: (key, range) => ({ key, range }) },
        add: { sprite: (x, y, key) => {
            const sprite = { x, y, key, scaleX: 1, scaleY: 1,
                setDisplaySize(w, h) { this.scaleX = w / 200; this.scaleY = h / 200; return this; },
                setDepth(d) { this.depth = d; return this; }, setAlpha(a) { this.alpha = a; return this; },
                play(a) { this.animation = a; return this; }, once(event, callback) { this.complete = callback; return this; },
                destroy() { this.destroyed = true; }
            }; sprites.push(sprite); return sprite;
        } },
        tweens: { add: t => tweens.push(t) }
    };
    return { scene, loaded, images, animations, sprites, tweens };
}
test('one loader registers enemy, effect and future UI sheets with their configured playback', () => {
    const { api, data, enemyData, characterData } = runtime(), m = sceneMock();
    data.UI_SPRITES.testUi = { ...data.EFFECT_SPRITES.slash, textureKey: 'test-ui', animationKey: 'test-ui-play', repeat: -1, frameWidth: 100, frameHeight: 80, frameCount: 8, frameRate: 12 };
    const sheets = [...Object.values(enemyData.ENEMY_SPRITES), ...Object.values(characterData.characterPortraitAssets), ...Object.values(data.EFFECT_SPRITES), ...Object.values(data.UI_SPRITES)];
    api.preloadSprites(m.scene, sheets);
    m.scene.textures.exists = () => true;
    api.createSpriteAnimations(m.scene, sheets); api.createSpriteAnimations(m.scene, sheets);
    assert.ok(characterData.characterPortraitAssets.Succubus_normal_idle_1.source.endsWith('/assets/image/character/Succubus_normal_idle_1.png'));
    assert.deepEqual([...m.loaded, ...m.images].map(a => a[0]).sort(), [...new Set(sheets.map(s => s.textureKey))].sort());
    assert.deepEqual(m.animations.map(a => a.key).sort(), [...new Set(sheets.filter(s => s.animationKey).map(s => s.animationKey))].sort());
    assert.deepEqual(m.loaded.find(a => a[0] === 'test-ui')[2], { frameWidth: 100, frameHeight: 80, endFrame: 7 });
    assert.equal(m.animations.find(a => a.key === 'grunt-idle-play').repeat, -1);
    assert.equal(m.animations.find(a => a.key === 'strike-effect-play').frameRate, 24);
    assert.equal(m.animations.find(a => a.key === 'love-effect-1-play').frameRate, 20);
    assert.equal(m.animations.find(a => a.key === 'test-ui-play').repeat, -1);
    assert.deepEqual(m.images.find(a => a[0] === 'character:Succubus_normal_idle_1'), ['character:Succubus_normal_idle_1', characterData.characterPortraitAssets.Succubus_normal_idle_1.source]);
    assert.equal(m.animations.find(a => a.key === 'aphrodisiac-slime-idle-play').repeat, -1);
    assert.equal(m.animations.find(a => a.key === 'aphrodisiac-mucus-effect-play').frameRate, 24);
});
test('portrait switches recalculate aspect ratio and placement without accumulating offsets', () => {
    const { portraits, characterData } = runtime();
    characterData.characterPortraitAssets.tall = { textureKey: 'tall', source: '', displayHeight: 400, offsetX: -10, offsetY: 15 };
    characterData.characterPortraitAssets.wide = { textureKey: 'wide', source: '', displayHeight: 200 };
    const dimensions = { tall: [100, 200], wide: [900, 300] };
    const sprite = {
        scene: { sys: {} },
        setTexture(key) { const [realWidth, realHeight] = dimensions[key]; this.frame = { realWidth, realHeight }; return this; },
        setOrigin(x, y) { this.origin = [x, y]; return this; },
        setDisplaySize(w, h) { this.size = [w, h]; return this; },
        setPosition(x, y) { this.position = [x, y]; return this; },
    };
    portraits.applyPlayerPortrait(sprite, 'tall', 145, 41);
    assert.deepEqual(sprite.size, [200, 400]);
    assert.deepEqual(sprite.origin, [0.5, 0]);
    assert.deepEqual(sprite.position, [135, 56]);
    portraits.applyPlayerPortrait(sprite, 'wide', 145, 41);
    assert.deepEqual(sprite.size, [600, 200]);
    assert.deepEqual(sprite.position, [145, 41]);
    portraits.applyPlayerPortrait(sprite, 'wide', 145, 41);
    assert.deepEqual(sprite.position, [145, 41]);
    assert.throws(() => portraits.applyPlayerPortrait(sprite, 'missing'), /Unknown character portrait/);
});
test('impact fade and heart amount/scatter/motion retain the original behavior', () => {
    const { api, data } = runtime(), m = sceneMock();
    api.playSpriteEffect(m.scene, data.DAMAGE_SPRITE_EFFECTS.strike, 100, 200, 8);
    assert.equal(m.sprites.length, 1);
    const s = m.sprites[0]; assert.equal(s.scaleX, 1.35); assert.equal(s.alpha, 0.96); assert.equal(s.depth, 1450);
    s.complete();
    assert.ok(Math.abs(m.tweens[0].scaleX - 1.48) < 1e-12); assert.equal(m.tweens[0].duration, 120);
    m.tweens[0].onComplete(); assert.ok(s.destroyed);
    const hearts = sceneMock();
    api.playSpriteEffect(hearts.scene, data.DAMAGE_SPRITE_EFFECTS.love, 100, 200, 99);
    assert.equal(hearts.sprites.length, 5);
    hearts.sprites.forEach(s => { assert.ok(s.x >= 56 && s.x <= 144); assert.ok(s.y >= 162 && s.y <= 238); });
    assert.ok(hearts.tweens.every(t => t.duration === 660));
    for (const amount of [0, 1, 2, 3]) {
        const single = sceneMock(); api.playSpriteEffect(single.scene, data.DAMAGE_SPRITE_EFFECTS.love, 0, 0, amount);
        assert.equal(single.sprites.length, amount === 3 ? 2 : 1);
    }
});

 test('status application uses exact counts while preserving Love movement and random sheets',()=>{
   const {api,data}=runtime();
   for(const count of [0,1,2,3,4,7]){
     const m=sceneMock();api.playSpriteEffect(m.scene,data.DAMAGE_SPRITE_EFFECTS.love,100,200,1,count);
     assert.equal(m.sprites.length,count);
     assert.ok(m.tweens.every(t=>t.duration===data.DAMAGE_SPRITE_EFFECTS.love.motion.duration));
   }
 });

 test('BlackLove uses one per damage, caps at three, and never repeats a sheet in one burst',()=>{
   const {api,data}=runtime();const original=Math.random;Math.random=()=>0;
   try {
     for(const amount of [1,2,3,15]){
       const m=sceneMock();api.playSpriteEffect(m.scene,data.DAMAGE_SPRITE_EFFECTS.blackLove,100,200,amount);
       assert.equal(m.sprites.length,Math.min(amount,3));
       assert.equal(new Set(m.sprites.map(s=>s.key)).size,m.sprites.length);
       assert.ok(m.sprites.every(s=>/^black-love-effect-[123]$/.test(s.key)));
     }
   } finally {Math.random=original;}
   assert.equal(data.DAMAGE_SPRITE_EFFECTS.blackLove.spriteIds.length,3);
 });

 test('editor exposes BlackLove, optional unique selection, and fan motion limits',()=>{
   const props=Object.values(model.schemas).flatMap(s=>s.properties??[]);
   assert.equal(props.find(p=>p.name==='uniqueSprites').optional,true);
   const statusModel=analyze(p,root,'src/data/statuses.ts');
   assert.ok(Object.values(statusModel.schemas).some(s=>s.values?.includes('blackLove')));
   const file='src/data/epPresentation.ts',source=fs.readFileSync(file,'utf8');
   const valid=analyze(p,root,file);assert.deepEqual(validateSpriteModels([valid]),[]);
   const bad=source.replace('fanAngle: 140','fanAngle: 200').replace('burstEndVariation: 0.06','burstEndVariation: 0.8');
   const issues=validateSpriteModels([analyze(programFor(root,{[file]:bad}),root,file)]);
   assert.ok(issues.some(i=>i.message.includes('fanAngle')));assert.ok(issues.some(i=>i.message.includes('burstEndVariation')));
 });
