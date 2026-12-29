import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

// Test scene controllers with stubs; no rendering or browser interaction.
function harness(name, names, dependencies = {}) {
  const source = ts.createSourceFile(`${name}.ts`, fs.readFileSync(`src/scenes/${name}.ts`, 'utf8'), ts.ScriptTarget.Latest, true);
  const cls = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === name);
  const methods = names.map(name => cls.members.find(n => n.name?.getText(source) === name).getText(source)).join('\n');
  const code = ts.transpileModule(`class Harness { ${methods} }`, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
  const Class = new Function('playSe', ...Object.keys(dependencies), `${code};return Harness;`)(() => {}, ...Object.values(dependencies));
  const instance = new Class();
  const setup = cls.members.find(n => n.name?.getText(source) === 'create').body.statements
    .find(n => n.getText(source).startsWith('KeyboardNavigation.for(this).configure'));
  let options;
  const back = cls.members.find(n => n.name?.getText(source) === 'create').body.statements.find(n => n.getText(source).startsWith('const back ='));
  new Function('playSe', 'emitPrimaryClick', 'KeyboardNavigation', (back?.getText(source) ?? '') + '\n' + setup.getText(source)).call(instance, () => {}, button=>button.activate(), { for: () => ({ configure: value => { options = value; } }) });
  return { instance, options };
}
// Rebuilding a slot on unlock must not depend on a fresh pointerover.
{
  const { instance } = harness('SaveLoadScene', ['addSlotLock','canChoose'], {
    logical:value=>value, CRAYON_COLORS: { hover: 123 }, onButtonClick() {},
  });
  const pointer = { x: 46, y: 113 };
  let move;
  let visible, color;
  const icon = new Proxy({}, { get: (_, key) => value => {
    if (key === 'setVisible') visible = value;
    return icon;
  } });
  const bg = {displayWidth:230, displayHeight:242, on(){}, setHoverColor(v){color=v;}};
  Object.assign(instance, { mode:'save', input:{activePointer:pointer,once:(_,fn)=>{move=fn;}},
    add:{ zone:(x,y,width,height)=>({x,y,width,height,setInteractive(){return this;},on(){}}),graphics:()=>icon } });
  instance.addSlotLock({x:140,y:218,once(){},add(){}}, bg, {slot:1,locked:false});
  assert.equal(visible, true);
  assert.equal(color, 123);
  pointer.x = 510;
  move();
  assert.equal(visible, false);
  assert.equal(color, undefined);
}
// Only the transition from a defeat save selection starts the inheritance conversation.
{
  let destination;
  const { instance } = harness('SaveLoadScene', ['startDestination'], {
    startScreen: (_, key, data) => { destination = { key, data }; },
  });
  instance.mode = 'body';
  instance.startDestination('battle');
  assert.deepEqual(destination, { key: 'BattleScene', data: { openingConversation: 'inheritanceStart' } });
  instance.mode = 'load';
  instance.startDestination('battle', { turn: 2 });
  assert.equal(destination.data.openingConversation, undefined);
  assert.equal(destination.data.resumeState.turn, 2);
}
// Save, ordinary load and New Game share the grid, with different eligibility rules.
{
  const { instance } = harness('SaveLoadScene', ['canChoose', 'choose', 'loadSlot']);
  const defeat = { scene:'defeat' };
  instance.mode = 'save';
  assert.equal(instance.canChoose(0, {scene:'battle'}),false);
  assert.equal(instance.canChoose(1),true);
  assert.equal(instance.canChoose(2,{scene:'battle',locked:true}), false);
  instance.defeatList = false;
  instance.mode = 'load';
  assert.equal(instance.canChoose(2,{scene:'battle',locked:true}), true);
  instance.choose(3, defeat);
  instance.loadSlot(defeat);
  instance.mode = 'body';
  instance.defeatList = true;
  instance.choose(1,{scene:'novel'});
  let opened;
  instance.confirmCompatibility = (_slot, action) => action();
  instance.showInheritance = slot => { opened = slot; };
  instance.choose(3, defeat);
  assert.equal(opened, defeat);
}
for (const defeat of [false,true]) {
  const actions = [];
  const {instance, options} = harness('SaveLoadScene',['canChoose','choose','close','runStorageAction'], {
    RUN_SAVES:{ capture:()=>({scene:defeat?'defeat':'battle', preview:{}}), save:async index=>actions.push(index), invalidateRetry(){} },
    resetRunState(){}, navigate:(_scene, change)=>change(),
  });
  Object.assign(instance,{mode:'save',defeatSave:defeat,defeatList:defeat,exitAfterSave:true,
    ui:(_en,ja)=>ja,renderPage(){},goToTitle:()=>actions.push('title'),
    backButton:{activate:()=>instance.close(),regenerate:()=>actions.push('redraw')},
    backLabel:{setText:t=>actions.push(t)},scene:{isPaused:()=>true,stop(){},resume:()=>actions.push('resume')}});
  options.escape();
  instance.choose(1);
  await new Promise(resolve=>setImmediate(resolve));
  instance.choose(2);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(actions,['resume',1,'redraw','タイトルに戻る',2]);
  options.escape();
  assert.equal(actions.at(-1),'title');
}
const textureSet = new Set(['battle-portrait']);
const textures = { exists: key => textureSet.has(key), remove: key => textureSet.delete(key) };
let currentSave = { preview: { image: 'old-image' } };
const { instance: saves, options: saveNav } = harness('SaveLoadScene', ['close', 'runStorageAction', 'previewTextureKey', 'clearPreviewTextures', 'confirmCompatibility'], {
  navigate: (_scene, change) => change(),
  deferButtonAction: action => () => { calls.push('button'); action(); },
  reportStorageError: () => calls.push('error'),
  slotCover: slot => slot?.cover, RUN_SAVES: { get: () => currentSave },
});
Object.assign(saves, { textures, previewRevision: 0, previewKeys: new Map(), ownedPreviewKeys: new Set(), busy: false,
  ui: (_en, ja) => ja, scene: { stop: () => calls.push('stop'), isPaused: () => true, resume: () => calls.push('resume') } });
const calls = [];
saves.backButton = {activate:()=>saves.close()};
saves.dialog = { destroy: () => calls.push('dialog') };
assert.equal(saveNav.scope(), saves.dialog); saveNav.escape(); assert.deepEqual(calls, ['dialog']);
saveNav.escape(); assert.deepEqual(calls, ['dialog', 'stop', 'resume']);
saves.busy = true; saveNav.escape(); assert.equal(calls.length, 3); assert.equal(saveNav.filter(), false); saves.busy = false;
saves.goToTitle=()=>calls.push('title');
saves.dialog={destroy:()=>calls.push('dismiss')};
saves.runStorageAction(async()=>{throw Error('storage failure')},'save',true);
await Promise.resolve();
assert.deepEqual(calls.slice(-2),['dismiss','error']);
assert.equal(saves.busy,false);
saves.dialog={destroy:()=>calls.push('dismiss')};
saves.runStorageAction(async()=>{},'save',true);
assert.equal(calls.at(-1),'error');
await Promise.resolve();
assert.deepEqual(calls.slice(-2),['button','title']);
assert.ok(saves.dialog,'keep confirmation behind the button until the transition');
const first = saves.previewTextureKey(0); textureSet.add(first);
assert.equal(saves.previewTextureKey(0), first);
currentSave = { preview: { image: 'new-image' } };
const second = saves.previewTextureKey(0); assert.notEqual(second, first); assert.equal(textureSet.has(first), false);
textureSet.add(second); saves.clearPreviewTextures(); assert.deepEqual([...textureSet], ['battle-portrait']);
let accepted = false, confirm;
saves.confirm = (message, action) => { confirm = { message, action }; };
saves.confirmCompatibility({ compatibility: { restartedBattle: true } }, () => { accepted = true; });
assert.equal(accepted, false); assert.match(confirm.message, /古いバージョン/); assert.match(confirm.message, /開始時/);
confirm.action(); assert.equal(accepted, true);

const { instance: title, options: titleNav } = harness('TitleScene',
  ['closeChoice','setUiVisible','toggleUi','createVisibilityToggle'], {
    SCREEN_WIDTH:1280, SCREEN_HEIGHT:720, isNavigationInProgress:()=>false,
    KeyboardNavigation:{for:()=>({clearSelection(){}})},
    onPrimaryClick:(zone,fn)=>zone.on('pointerup',fn),
  });
const layer = () => ({visible:true,setVisible(value){this.visible=value;return this;},setAlpha(){return this;},fillStyle(){},fillRect(){}});
const corner = {setInteractive(){return this;},on(key,fn){this[key]=fn;}};
title.titleUi = layer();
title.add = {graphics:layer,zone:()=>corner};
title.opening = true;
titleNav.space();
assert.equal(title.titleUi.visible,true);
title.createVisibilityToggle();
title.opening = false;
titleNav.space();
assert.equal(title.titleUi.visible,false);
assert.equal(title.visibilityIcon.visible,false);
corner.pointerover();
assert.equal(title.visibilityIcon.visible,true);
corner.pointerup({downTime:1}); // A press that began elsewhere is not a toggle.
assert.equal(title.titleUi.visible,false);
corner.pointerout();
assert.equal(title.visibilityIcon.visible,false);
const clickCorner = () => { const p={button:0,downTime:2};corner.pointerover();corner.pointerdown(p);corner.pointerup(p); };
clickCorner();
assert.equal(title.titleUi.visible,true);
clickCorner();
assert.equal(title.titleUi.visible,false);
let settingsOpened = 0;
title.settingsBg = {activate(){assert.equal(title.titleUi.visible,true);settingsOpened++;}};
titleNav.escape();
assert.equal(title.titleUi.visible,true);
assert.equal(settingsOpened,0);
titleNav.escape();
assert.equal(settingsOpened,1);
title.newGameChoice = { destroy: () => calls.push('choice') }; assert.equal(titleNav.scope(), title.newGameChoice);
titleNav.space(); assert.equal(title.titleUi.visible,true);
titleNav.escape(); assert.equal(title.newGameChoice, undefined);
assert.equal(settingsOpened,1);

const physical = { textureKey: 'battle-portrait', source: 'image.png', displayHeight: 700 };
let finishLoad;
const { instance: extra, options: extraNav } = harness('ExtraScene',
  ['scopedGalleryAsset', 'galleryPortraitAsset', 'loadGallerySprites', 'closeEnlargedPortrait', 'closeDialog', 'goBack', 'isPortraitUnlocked'], {
    emitPrimaryClick: button => button.activate(),
    characterPortraitAssets: { portrait: physical }, USER_SETTINGS: { value: { gallery: { seenPortraitIds: ['alias'] } } },
    ensureSprites: () => new Promise(resolve => { finishLoad = resolve; }),
    portraitGalleryId: id => { calls.push('resolve-alias'); return id === 'alias' ? 'portrait' : id; },
  });
Object.assign(extra, { gallerySession: 1, galleryAssets: new Map(), ownedTextures: new Set(), textures, scene: { start: name => calls.push(name) } });
const full = extra.galleryPortraitAsset('portrait', true), fallback = extra.galleryPortraitAsset('portrait');
assert.notEqual(full.textureKey, physical.textureKey); assert.notEqual(full.textureKey, fallback.textureKey);
textureSet.add(full.textureKey); extra.ownedTextures.add(full.textureKey);
extra.portraitOverlay = { destroy: () => calls.push('enlarged') }; extra.enlargedPortraitId = 'portrait';
extra.dialog = { destroy: () => calls.push('extra-dialog') }; assert.equal(extraNav.scope(), extra.dialog);
extraNav.escape(); assert.equal(extraNav.scope(), extra.portraitOverlay); assert.equal(textureSet.has(full.textureKey), true);
extraNav.escape(); assert.equal(textureSet.has(full.textureKey), false); assert.equal(textureSet.has('battle-portrait'), true);
assert.equal(extraNav.scope(), undefined);
extra.backButton={activate:()=>calls.push('extra-back')};
extraNav.escape(); assert.equal(calls.at(-1),'extra-back');
const before = calls.length;
for (let i = 0; i < 100; i++) assert.equal(extra.isPortraitUnlocked('portrait'), true);
assert.equal(calls.length - before, 1, 'resolve unlock aliases only once, not every animation frame');
extra.sys = { isActive: () => true, isPaused: () => false };
const oldAsset = extra.galleryPortraitAsset('portrait', true);
const pending = extra.loadGallerySprites([oldAsset]);
extra.gallerySession++; extra.ownedTextures = new Set();
const newAsset = extra.galleryPortraitAsset('portrait', true);
textureSet.add(oldAsset.textureKey); textureSet.add(newAsset.textureKey); finishLoad(true);
assert.equal(await pending, false);
assert.equal(textureSet.has(oldAsset.textureKey), false);
assert.equal(textureSet.has(newAsset.textureKey), true, 'stale loads cannot delete a newer gallery session');

const errorSource = ts.createSourceFile('StorageErrorScene.ts', fs.readFileSync('src/scenes/StorageErrorScene.ts', 'utf8'), ts.ScriptTarget.Latest, true);
const installer = errorSource.statements.find(n => ts.isFunctionDeclaration(n) && n.name?.text === 'installStorageNotifications');
const installerCode = ts.transpileModule(installer.getText(errorSource).replace('export ', ''), { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
let pendingError = false, safe = false, check, reads = 0, launched = 0;
const host = { sys: { isActive: () => true }, canShowStorageFailure: () => safe,
  scene: { key: 'BattleScene', launch: () => launched++, pause() {} } };
const install = new Function('hasStorageFailures', 'takeStorageFailure', `${installerCode};return installStorageNotifications;`)(
  () => pendingError, () => { pendingError = false; return { operation: 'auto', error: {} }; });
install({ scene: { getScenes: () => { reads++; return [host]; } }, events: { on: (_event, callback) => { check = callback; }, once() {} } });
check(); assert.equal(reads, 0, 'no per-frame scene traversal without a storage failure');
pendingError = true; check(); assert.equal(launched, 0); assert.equal(pendingError, true);
safe = true; check(); assert.equal(launched, 1); assert.equal(pendingError, false);
console.log('Save UI controllers: modal scoping/back, compatibility confirmation, preview revisions, gallery texture ownership/cache passed.');

const offsets = [-4, 4, -3, 3, -2, 2, -1, 1, 0];
const { instance: rows } = harness('ExtraScene', ['portraitAssetsForCurrentView', 'wrapPortraitIndex', 'renderPortraitRow'], {
  Phaser: { Math: { Clamp: (value, min, max) => Math.max(min, Math.min(max, value)) } },
  PORTRAIT_ROW_OFFSETS: offsets, PORTRAIT_CENTER_X: 700, PORTRAIT_CAROUSEL_RADIUS: 430, PORTRAIT_CAROUSEL_ANGLE_STEP: Math.PI / 10,
  onPrimaryClick() {},
});
rows.portraitGroups = ['before', 'current', 'after'].map(prefix => ({ ids: Array.from({ length: 20 }, (_, i) => `${prefix}-${i}`), index: 5 }));
rows.portraitGroupIndex = 1; rows.portraitListAsset = id => ({ textureKey: id });
const keys = rows.portraitAssetsForCurrentView().map(asset => asset.textureKey);
for (const prefix of ['before', 'current', 'after']) for (let i = 1; i <= 9; i++) assert.ok(keys.includes(`${prefix}-${i}`));
assert.equal(keys.length, 27, 'only visible thumbnail slots are preloaded');
const sprites = [];
rows.add = { container: () => ({ add() {} }), sprite: (_x, _y, key) => {
  const sprite = { key, height: 700, setName() { return this; }, setData() { return this; }, setScale(value) { this.scale = value; return this; }, setAlpha() { return this; }, setInteractive() { return this; } };
  sprites.push(sprite); return sprite;
} };
rows.isPortraitUnlocked = () => true; rows.portraitRows = new Map(); rows.portraitCarousel = { add() {} };
rows.renderPortraitRow(rows.portraitGroups[2], 2, 778, false);
assert.equal(sprites.length, 9); assert.equal(sprites.at(-1).key, 'after-5');
assert.ok(sprites.every(sprite => sprite.scale <= sprites.at(-1).scale));
assert.ok(sprites.every(sprite => keys.includes(sprite.key)), 'every adjacent portrait has a matching preloaded asset');
console.log('Adjacent portrait rows: side slots and thumbnail loading match.');
