import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import EventEmitter from 'eventemitter3';
import { createServer } from 'vite';
const server = await createServer({ resolve: { preserveSymlinks: true }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { CONVERSATIONS, CONVERSATION_WINDOW, NOVEL_PRESENTATION, NOVEL_CONTROLS } = await server.ssrLoadModule('/src/data/conversations.ts');
const { EVENT_BATTLES } = await server.ssrLoadModule('/src/data/eventBattles.ts');
const { UserSettingsStore } = await server.ssrLoadModule('/src/models/userSettings.ts');
const { evaluateConditions } = await server.ssrLoadModule('/src/models/conditions.ts');
const { RUN_STATE, startEventBattle, resetRunState } = await server.ssrLoadModule('/src/models/RunState.ts');
const {startScreen}=await server.ssrLoadModule('/src/ui/navigation.ts');
const {pointerActionHandled,markPointerActionHandled,onPrimaryClick}=await server.ssrLoadModule('/src/ui/pointerActions.ts');
const { NovelPlayback, novelAutoDuration } = await server.ssrLoadModule('/src/models/novelPlayback.ts');
const { backgroundTransitionSettings } = await server.ssrLoadModule('/src/models/conversationTransition.ts');
const { fitBackground } = await server.ssrLoadModule('/src/ui/backgroundFrame.ts');
const { createSmog } = await server.ssrLoadModule('/src/ui/smog.ts');
const { CONVERSATION_THEMES } = await server.ssrLoadModule('/src/data/conversationAppearance.ts');
const { isControlKeyHeld } = await server.ssrLoadModule('/src/ui/gameSpeed.ts');
const { selectConversationPages } = await server.ssrLoadModule('/src/models/conversationPages.ts');
await server.close();
function classCode(file, name, members) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const cls = source.statements.find(n => ts.isClassDeclaration(n) && n.name.text === name);
  const text = members ? `class ${name} { ${cls.members.filter(n => members.includes(n.name?.getText(source))).map(n => n.getText(source)).join('\n')} }` : cls.getText(source).replace('export class', 'class');
  return ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
}
class Node extends EventEmitter {
  frames = new Map([['__BASE', { name: '__BASE', width: 1600, height: 1000, sourceIndex: 0 }]]);
  texture = {
    has: key => this.frames.has(key),
    get: key => this.frames.get(key),
    add: (name, sourceIndex, cutX, cutY, width, height) =>
      this.frames.set(name, { name, sourceIndex, cutX, cutY, width, height })
  };
  setFrame(key) { this.frame = this.texture.get(key); return this; }
  active = true; visible = true; children = []; height = 26; style = { fontSize: '26px' };
  setDepth() { return this; } setInteractive() { return this; } setScale(scale) { this.scale = scale; return this; }
  setStrokeStyle() { return this; } setOrigin(x,y) { this.origin = [x,y]; return this; } setColor() { return this; }
  setDisplaySize() { return this; } setFontSize() { return this; }
  setVisible(value) { this.visible = value; return this; }
  setAlpha(value) { this.alpha = value; return this; }
  setText(value) { this.text = value; return this; }
  add(nodes) { this.children.push(...(Array.isArray(nodes) ? nodes : [nodes])); return this; }
  addAt(node, i) { this.children.splice(i, 0, node); return this; }
  get length() { return this.children.length; }
  destroy(recursive) { this.active = false; this.emit('destroy'); if (recursive) this.children.forEach(n => n.destroy(true)); }
}
function setup(presentation = NOVEL_PRESENTATION, battle = false, id = 'sample', context, initialPage = 0) {
  const sounds = [];
  const deps = { createSmog, playSe: key => sounds.push(key), SCREEN_WIDTH:1280, SCREEN_HEIGHT:720, SCREEN_CENTER_X:640, SCREEN_CENTER_Y:360,
    SE_FILES:{sigil:['sigil-smooth-180']},TURN_REWIND_SE:'clock',prepareSe(){},
    playSyncedSe:(key,cue,signal)=>sounds.push({key,cue,signal}),
    playPageEffects:(_scene,_root,_old,_next,_portrait,page,files,beat)=>{
      if(page.heartbeat?.sound!==false)beat({file:files[0],rate:1,offset:0});
      return ()=>{};
    },
    backgroundTransitionSettings,
    captureConversationBattle:scene=>{
      const capture={images:[],released:0};
      (scene.captures??=[]).push(capture);
      return {image(){const image=new Node();capture.images.push(image);return image},release(){capture.released++}};
    },
    transitionConversationBackground: (scene,root,previous,next,config,complete,onRewind) => {
      if(config.type==='rewind'&&config.rewindSound!==false)onRewind({rate:1,offset:0});
      const record={config,finish(){this.complete();},skipMotion(){this.skipped=true;},complete:()=>{previous.destroy();complete();},cancel(){this.cancelled=true;}};
      (scene.backgroundTransitions ??= []).push(record);return record;
    },
    NovelPlayback, selectConversationPages, setSceneFastForward: (scene, active) => { scene.fastForward = active; },
    ConversationSurface: class { constructor(_scene,battle,host) { this.root=new Node();this.design='graphite';this.battle=battle;this.host=host; } setOpeningProgress(value){this.openingProgress=value;} setPage(...args){this.page=args;} setPlayback(mode,progress){this.mode=mode;this.progress=progress;} update(){} },
    GAME_FONT:'font', CONVERSATIONS: { ...CONVERSATIONS, sample: Array(4).fill({ speaker:'narration', text:{ en:'Test', ja:'テスト' }, background:'sample.png' }) },
    BGM: { state:{}, play(){} }, conversationBgm:()=>undefined,
    CONVERSATION_WINDOW, CrayonPatch:Node, CRAYON_COLORS:{},
    KeyboardNavigation:{for:()=>({register(){}})}, setPunctuationAwareWordWrap(){},
    localize:t=>t.ja, PLAYER_DEFINITION:{name:{ja:'Player'}}, battleLogColor:()=>'', l:(en,ja)=>({en,ja}),
    fitBackground, conversationBackgroundTextureKey:f=>f, CHARACTER_IMAGE_EXTENSION:'.png', characterPortraitAssets:{},
    ConversationControls: class { constructor(_scene,host){this.host=host;} destroy(){this.destroyed=true;} },
    ConversationLog: class { constructor(_scene,entries,_title,onClose,design){this.entries=entries;this.root=new Node();this.onClose=onClose;this.design=design;} scroll(delta){this.delta=delta;} destroy(){this.root.destroy(true);} } };
  const Controller = new Function(...Object.keys(deps), classCode('src/ui/conversation.ts','ConversationWindow')+';return ConversationWindow;')(...Object.values(deps));
  const tweens = [], scene = {events:new EventEmitter(),textures:{exists:()=>true},add:{container:()=>new Node(),rectangle:()=>new Node(),text:()=>new Node(),image:(x,y,key)=>Object.assign(new Node(),{x,y,key})},tweens:{add:config=>{const tween={...config,stop(){this.stopped=true;}};tweens.push(tween);return tween;}}};
  scene.tweens.chain=scene.tweens.add;
  scene.game={loop:{now:0},scene:{getScenes:()=>[scene]}};
 const c = new Controller(scene,id,()=>false,battle ? new Node() : undefined,presentation,initialPage,context);
  return {c,scene,tweens,sounds,complete:()=>tweens.at(-1).onComplete()};
}

test('map narration opens a text-only page and cancels its automatic close when dismissed', async () => {
  const h = setup(null);
  h.c.cancel();
  const {scene,sounds,tweens} = h;
  let timeout, removed = false;
  scene.time = {delayedCall(ms, fn) {
    assert.equal(ms, 800);
    timeout = fn;
    return {remove() { removed = true; }};
  }};
  const start = tweens.length;
  const result = h.c.constructor.narration(scene, {ja:'ひと休み',en:'Rest'}, 800);
  assert.equal(tweens.length, start + 1);
  assert.equal(timeout, undefined);
  h.complete();
  timeout();
  h.complete();
  assert.equal(await result, true);
  assert.equal(removed, true);
  assert.deepEqual(sounds, []);
  assert.equal(scene.backgroundTransitions, undefined);
});

test('defeat retry uses the linked opening, never an unrelated save or the post-defeat run', () => {
  const calls = [];
  const saves = {};
  let auto;
  const Scene = new Function('RUN_SAVES','RUN_STATE','retryableBattleAutoSave','restoreRunState','retryWithRewind',
    classCode('src/scenes/DefeatEventScene.ts','DefeatEventScene',['canRetryAutoSave','retryBattle']) + ';return DefeatEventScene;')(
    saves, {playerHp:0}, () => auto, run=>calls.push(run), (_scene,data)=>calls.push(['BattleScene',data]));
  const scene = new Scene();
  scene.normalDefeat = true;
  assert.equal(scene.canRetryAutoSave(),false);
  scene.retryBattle();
  assert.deepEqual(calls,[]);
  saves.battleOrigin = {run:{playerHp:23, encounterEnemyIds:['grunt']},seed:123};
  assert.equal(scene.canRetryAutoSave(),true);
  scene.retryBattle();
  assert.deepEqual(calls,[saves.battleOrigin.run,['BattleScene',{initialRngState:123}]]);
  scene.normalDefeat = false;
  assert.equal(scene.canRetryAutoSave(),false);
  scene.normalDefeat = true;
  auto = { run:{playerHp:31}, sceneState:{turn:1}, bgm:'track' };
  scene.retryBattle();
  assert.deepEqual(calls.slice(-2),[auto.run,['BattleScene',{resumeState:auto.sceneState,bgm:auto.bgm}]]);
});

test('ordinary defeat keeps the artwork, releases novel input and applies the penalty only once', async () => {
  const h = setup(null, false, 'defeatSlime');
  h.c.keepBackdrop = true;
  h.complete();
  h.c.next();
  h.complete();
  assert.equal(await h.c.finished, true);
  assert.equal(h.c.controls.destroyed, true);
  assert.equal(h.c.root.active, true);
  assert.equal(h.c.window.active, false);
  const changes = [];
  let unblock;
  class Labels {
    constructor(_, anchor, options) {
      assert.deepEqual(anchor(), {x:640,y:360});
      assert.equal(options.size,1.5);
      unblock = options.onIdle;
    }
    add(_, id) { changes.push(id); return true; }
  }
  const deps = {
    USER_SETTINGS:new UserSettingsStore(), RUN_STATE, snapshotRunState:() => structuredClone(RUN_STATE),
    SCREEN_CENTER_X:640, SCREEN_CENTER_Y:360, StatusLabels:Labels, ConversationWindow:h.c.constructor,
    BGM:{state:{}},PLAYER_DEFINITION:{maxHp:30,maxEp:10},CONVERSATION_EVENTS:{defeatSlime:{defeatFlavor:{ja:'結果',en:'Result'},defeatStatuses:[{effect:'TurnedOn',stacks:1}]}},
    applyDefeatStatuses: statuses => statuses.map(s=>s.effect),
  };
  const Scene = new Function(...Object.keys(deps),
    classCode('src/scenes/DefeatEventScene.ts', 'DefeatEventScene', ['finishConversation','showDefeatEffects','captureRunSave']) + ';return DefeatEventScene;')(...Object.values(deps));
  const scene = Object.assign(new Scene(),h.scene,{conversationId:'defeatSlime',normalDefeat:true,completion:'title',
    sys:{isActive:()=>true}, settingsButtonBg:{parentContainer:new Node()},modalOverlay:{visible:false},
    showDefeatChoices(){this.choices=new Node();changes.push('choices');}});
  scene.finishConversation();
  scene.finishConversation();
  assert.deepEqual(changes, []);
  assert.equal(scene.conversation.surface.page[0], '結果');
  h.complete();
  assert.deepEqual(changes,['TurnedOn']);
  scene.conversation.next();
  assert.equal(scene.conversation.transitioning,false);
  unblock();
  scene.conversation.controls.skipping=true;
  scene.conversation.controls.host.skip();
  scene.conversation.setPlaybackMode('skip');
  assert.equal(scene.conversation.transitioning,false);
  assert.equal(scene.conversation.playback.mode,'off');
  scene.conversation.next();
  h.complete();
  await scene.conversation.finished;
  assert.deepEqual(changes,['TurnedOn','choices']);
  const normal = scene.captureRunSave();
  assert.equal(normal.scene,'novel');
  assert.equal(normal.sceneState.defeatChoices,true);
  const captured = scene.captureRunSave(true);
  assert.equal(captured.scene,'defeat');
  assert.equal(captured.preview.kind,'defeat');
  assert.deepEqual(captured.sceneState,{conversationId:'defeatSlime'});
});

test('restoring the choice uses the final eligible still without replaying its timeline', () => {
  const h = setup();
  const files=[];
  const add=h.scene.add.image;
  h.scene.add.image=(x,y,key)=>{files.push(key);return add(x,y,key);};
  const before = h.sounds.length;
  h.c.constructor.restoreBackdrop(h.scene,'defeatGrunt');
  assert.deepEqual(files,['event/defeatGrunt6.png']);
  assert.equal(h.sounds.length,before);
});

test('conditional pages use the visible count, log and final-page boundary', async () => {
  const h = setup(undefined, false, 'prologueDefeat1', { battleTurn: 2 });
  h.complete(); h.complete();
  assert.equal(h.c.pages.length, 6);
  assert.equal(h.c.surface.page[3], 0);
  assert.equal(h.c.surface.page[4], 6);
  assert.equal(h.c.snapshot().page, CONVERSATIONS.prologueDefeat1[1]);
  for (let i = 0; i < 5; i++) {
    h.c.next();
    if (h.c.transitioning) h.scene.backgroundTransitions.at(-1).complete();
  }
  assert.equal(h.c.snapshot().pageIndex, 5);
  assert.equal(h.c.snapshot().page, CONVERSATIONS.prologueDefeat1[7]);
  h.c.openLog();
  assert.deepEqual(h.sounds, ['log']);
  h.c.openLog();
  assert.deepEqual(h.sounds, ['log'], 'redrawing an open log must be silent');
  assert.equal(h.c.log.entries.length, 6);
  assert.ok(h.c.log.entries.every(e => !e.text.includes('声は')));
  h.c.closeLog();
  h.c.next(); h.complete();
  assert.equal(await h.c.finished, true);
});

test('conditional pages preserve full late-turn and gallery playback and resume indices', () => {
  for (const context of [undefined, { battleTurn: 3 }, { battleTurn: 5 }]) {
    const h = setup(undefined, false, 'prologueDefeat1', context);
    assert.equal(h.c.pages.length, 8);
    assert.equal(h.c.snapshot().page, CONVERSATIONS.prologueDefeat1[0]);
    h.c.cancel();
  }
  const h = setup(undefined, false, 'prologueDefeat1', { battleTurn: 1 }, 4);
  assert.equal(h.c.snapshot().page, CONVERSATIONS.prologueDefeat1[5]);
  assert.equal(h.c.surface.page[3], 4);
  assert.equal(h.c.surface.page[4], 6);
  h.c.cancel();
});

test('conditional pages safely complete when all pages are excluded', async () => {
  CONVERSATIONS.__conditionalEmpty = [{ ...CONVERSATIONS.prologueDefeat1[0], showWhen: { maxBattleTurn: 1 } }];
  try {
    const h = setup(undefined, false, '__conditionalEmpty', { battleTurn: 2 });
    assert.equal(h.c.snapshot().pageIndex, 0);
    assert.equal(h.c.snapshot().page, undefined);
    h.complete(); h.complete(); h.complete();
    assert.equal(await h.c.finished, true);
  } finally { delete CONVERSATIONS.__conditionalEmpty; }
});
test('novel fades before opening, blocks early/repeated clicks and resolves only after the final fade', async()=>{
  const h=setup();
  assert.equal(h.c.window.visible,false); assert.equal(h.tweens[0].duration,1000);
  h.c.next(); assert.equal(h.c.index,0);
  h.complete(); assert.equal(h.c.window.visible,true); assert.equal(h.tweens[1].duration,CONVERSATION_WINDOW.openDuration);
  h.c.next(); assert.equal(h.c.index,0);
  h.complete(); h.c.next(); h.c.next(); h.c.next(); assert.equal(h.c.index,3);
  assert.equal(h.tweens.length,2);
  h.c.next(); assert.equal(h.tweens.at(-1).duration,2000); assert.equal(h.c.root.active,true);
  h.c.next(); assert.equal(h.tweens.length,3);
  const shade=h.c.shade; h.complete(); assert.equal(await h.c.finished,true); assert.equal(shade.active,false);
});
test('shutdown cancels during either fade and ordinary conversations keep existing open/close behavior',async()=>{
  for(const closing of [false,true]) {
    const h=setup(); if(closing){h.complete();h.complete();for(let i=0;i<4;i++)h.c.next();}
    const shade=h.c.shade;h.scene.events.emit('shutdown');assert.equal(await h.c.finished,false);assert.equal(shade.active,false);assert.equal(h.tweens.at(-1).stopped,true);
  }
  const h=setup(null);assert.equal(h.tweens[0].duration,CONVERSATION_WINDOW.openDuration);
  h.complete();for(let i=0;i<4;i++)h.c.next();assert.equal(h.tweens.at(-1).duration,CONVERSATION_WINDOW.closeDuration);
  h.complete();assert.equal(await h.c.finished,true);
});
test('prologue pages use specified backgrounds and defeat routing reads current Starvation state',()=>{
  const pre=CONVERSATIONS[EVENT_BATTLES.prologue.introConversationId];assert.ok(pre.length > 7);
  assert.deepEqual(pre.map(p=>p.background),[...Array(7).fill('event/prologue_pre1.png'),...Array(pre.length-7).fill('event/prologue_pre2.png')]);
  for (const [id, backgrounds] of [
    ['prologueDefeat1', ['event/prologue_badend1_1.png', 'event/prologue_badend1_2.png']],
    ['prologueDefeat2', ['event/prologue_badend2_1.png', 'event/prologue_badend2_2.png']],
  ]) {
    const pages = CONVERSATIONS[id];
    assert.deepEqual([...new Set(pages.map(page => page.background))], backgrounds);
    assert.ok(pages.every(page => !page.portrait && page.text.en && page.text.ja));
  }
  assert.ok(pre.every(p=>!p.portrait&&p.text.en&&p.text.ja));
  const Battle = new Function('RUN_STATE','EVENT_BATTLES','evaluateConditions',classCode('src/scenes/BattleScene.ts','BattleScene',['defeatPlayer'])+';return BattleScene;')({eventBattleId:'prologue'},EVENT_BATTLES,evaluateConditions);
  for(const stacks of [1,0]) {
    let destination;const player={statuses:new Map([['Starvation',stacks]])};const b=new Battle();
    Object.assign(b,{player,persistRunVitals(){},statusRuntime:{turn:2},playerArea:{y:0},refreshPlayerPortrait(){},setEndTurnEnabled(){},showResult(){},tweens:{add:c=>c.onComplete()},time:{delayedCall:(_ms,fn)=>fn()},scene:{start:(...args)=>destination=args},battleEventContext:()=>({player,actor:player,enemies:[]})});
    b.defeatPlayer();assert.deepEqual(destination,['DefeatEventScene',{eventBattleId:'prologue',conversationId:stacks?'prologueDefeat1':'prologueDefeat2',conversationContext:{battleTurn:2},completion:'title'}]);
  }
});

test('novel completion starts a fresh prologue without replaying the introduction',()=>{
  const Scene = new Function('startScreen','startEventBattle',classCode('src/scenes/DefeatEventScene.ts','DefeatEventScene',['startBattle'])+';return DefeatEventScene;')(startScreen,startEventBattle);
  startEventBattle('prologue'); RUN_STATE.playerHp=0;RUN_STATE.deckIds=[];RUN_STATE.playerStatuses=[];RUN_STATE.battleIndex=9;
  let target;const scene=new Scene();Object.assign(scene,{eventBattleId:'prologue',scene:{start:id=>target=id}});
  scene.startBattle();assert.equal(target,'BattleScene');assert.equal(RUN_STATE.eventBattleId,'prologue');
  assert.equal(RUN_STATE.playerHp,EVENT_BATTLES.prologue.initialHp);assert.equal(RUN_STATE.playerEp,EVENT_BATTLES.prologue.initialEp);
  assert.deepEqual(RUN_STATE.deckIds,EVENT_BATTLES.prologue.deckIds);assert.deepEqual(RUN_STATE.playerStatuses,EVENT_BATTLES.prologue.statuses);assert.equal(RUN_STATE.battleIndex,0);
  resetRunState();
});

test('background dim changes over 500 ms and refresh does not restart the transition',()=>{
 const h=setup(null,false,'prologueBeforeBattle');h.complete();
 assert.equal(h.c.dimTarget,0.6);
 const n=h.tweens.length;h.c.next();assert.equal(h.tweens.length,n);
 h.c.next();assert.equal(h.c.dimTarget,0);assert.equal(h.tweens.at(-1).duration,500);
 const last=h.tweens.at(-1);h.c.refresh();assert.equal(h.tweens.at(-1),last);
});
test('battle and novel windows sound once per hide, restore and log exit',()=>{
 for(const battle of [false,true]){
   const h=setup(null,battle); h.complete();
   h.c.surface.host.hide();h.c.action('advance');
   h.c.action('log');h.c.log.onClose();
   h.c.action('log');h.c.action('hide');
   assert.deepEqual(h.sounds,['hideText','showText','log','back','log','back']);
   h.scene.events.emit('shutdown');
 }
});

test('hidden window restores without advancing, log contains only reached pages, and hide closes log alone',()=>{
 const h=setup(null);h.complete();h.c.action('hide');assert.equal(h.c.window.visible,false);
 assert.deepEqual(h.sounds,['hideText']);
 h.c.controls.host.skip();assert.equal(h.c.index,0);
 h.c.action('advance');assert.equal(h.c.window.visible,true);assert.equal(h.c.index,0);
 h.c.action('advance');assert.equal(h.c.index,1);
 h.c.action('hide');h.c.action('log');assert.equal(h.c.window.visible,true);assert.equal(h.c.hidden,false);
 assert.equal(h.c.log.entries.length,2);assert.equal(h.c.logActive,true);
 h.c.action('advance');h.c.controls.host.skip();assert.equal(h.c.index,1);
 const log=h.c.log;h.c.action('hide');assert.equal(log.root.active,false);assert.equal(h.c.logActive,false);assert.equal(h.c.window.visible,true);
 assert.deepEqual(h.sounds.slice(-2),['log','back']);
 h.c.action('hide');h.c.action('hide');assert.equal(h.c.window.visible,true);assert.equal(h.c.index,1);
 assert.deepEqual(h.sounds.slice(-2),['hideText','showText']);
 h.scene.events.emit('shutdown');assert.equal(h.c.controls.destroyed,true);
});

test('novel bindings isolate keys, pointer actions, scrolling and held skip, and dispose listeners',()=>{
 class Events { handlers=new Map();addEventListener(k,f){const a=this.handlers.get(k)??[];a.push(f);this.handlers.set(k,a);}removeEventListener(k,f){this.handlers.set(k,(this.handlers.get(k)??[]).filter(x=>x!==f));}send(k,e={}){for(const f of this.handlers.get(k)??[])f(e);} }
 const win=new Events(),doc=new Events(),canvas=new Events(),calls=[];
 const Controller=new Function('NOVEL_CONTROLS','actions','window','document','HTMLElement','pointerActionHandled','isControlKeyHeld',classCode('src/ui/conversationControls.ts','ConversationControls')+';return ConversationControls;')(NOVEL_CONTROLS,['advance','log','hide'],win,doc,class {},pointerActionHandled,isControlKeyHeld);
 let interactions=0;let enabled=true,log=false;const owned={},scene={input:new EventEmitter(),events:new EventEmitter(),game:{canvas,loop:{now:0},scene:{getScenes:()=>[scene]}}};
 const controls=new Controller(scene,{interaction:()=>interactions++,enabled:()=>enabled,owns:o=>o===owned,action:a=>calls.push(a),skip:()=>calls.push('skip'),scrollLog:dy=>{if(log)calls.push(dy);return log;}});
 const key=(code,extra={})=>{let stopped=false;win.send('keydown',{code,preventDefault(){},stopImmediatePropagation(){stopped=true;},...extra});return stopped;};
 for(const code of ['KeyZ','Enter','NumpadEnter'])assert.equal(key(code),true);
 key('KeyL');key('Space');key('KeyX');assert.deepEqual(calls,['advance','advance','advance','log','hide','hide']);
 key('KeyZ',{repeat:true});assert.equal(calls.length,6);
 for(const button of [0,4,3,2])scene.input.emit('pointerup',{button},[owned]);
 assert.deepEqual(calls.slice(-4),['advance','advance','log','hide']);
 scene.input.emit('wheel',{},[owned],0,100);scene.input.emit('wheel',{},[owned],0,-100);assert.deepEqual(calls.slice(-2),['advance','log']);
 log=true;scene.input.emit('wheel',{},[owned],0,-50);assert.equal(calls.at(-1),-50);
 const n=calls.length;scene.input.emit('pointerup',{button:0},[{}]);assert.equal(calls.length,n);
 assert.equal(key('ControlLeft',{key:'Control'}),false);scene.events.emit('update');assert.equal(calls.at(-1),'skip');scene.events.emit('update');assert.equal(calls.length,n+1);
 scene.game.loop.now=60;scene.events.emit('update');assert.equal(calls.length,n+2);
 win.send('keyup',{code:'ControlLeft'});scene.game.loop.now=120;scene.events.emit('update');assert.equal(calls.length,n+2);
 enabled=false;assert.equal(key('KeyZ'),false);scene.input.emit('pointerup',{button:0},[owned]);assert.equal(calls.length,n+2);
 enabled=true;let prevented=false;canvas.send('mousedown',{button:3,preventDefault(){prevented=true;}});assert.equal(prevented,true);
 const before=interactions;key('KeyQ');canvas.send('pointerdown');assert.equal(interactions,before+2);
 controls.destroy();assert.equal(scene.input.listenerCount('pointerup'),0);assert.equal(scene.input.listenerCount('wheel'),0);assert.equal(scene.events.listenerCount('update'),0);
 assert.ok([...win.handlers.values(),...doc.handlers.values(),...canvas.handlers.values()].every(a=>!a.length));
});


test('button playback advances pages, pauses with hidden windows and stops on interaction or disposal',()=>{
 const h=setup();h.complete();h.complete();
 h.c.surface.host.mode('auto');h.scene.events.emit('update');
 const duration=novelAutoDuration(h.c.surface.page[0]);
 h.scene.game.loop.now=duration-1;h.scene.events.emit('update');assert.equal(h.c.index,0);
 h.scene.game.loop.now=duration;h.scene.events.emit('update');assert.equal(h.c.index,1);
 h.c.controls.host.interaction();assert.equal(h.c.playback.mode,'off');
 h.scene.game.loop.now+=100000;h.scene.events.emit('update');assert.equal(h.c.index,1);
 h.c.surface.host.mode('skip');assert.equal(h.scene.fastForward,true);
 h.scene.events.emit('update');h.scene.game.loop.now+=NOVEL_CONTROLS.skip.intervalMs;h.scene.events.emit('update');assert.equal(h.c.index,2);
 h.c.controls.host.interaction();assert.equal(h.scene.fastForward,false);
 h.c.surface.host.mode('auto');h.c.action('hide');h.scene.events.emit('update');h.scene.game.loop.now+=100000;h.scene.events.emit('update');assert.equal(h.c.index,2);
 h.scene.events.emit('shutdown');assert.equal(h.scene.fastForward,false);assert.equal(h.scene.events.listenerCount('update'),0);
});

test('Ctrl already held before conversation creation continues across blocking and new windows',()=>{
 const win=new EventTarget(),doc=new EventTarget(),canvas=new EventTarget();
 let held=true,enabled=true,skipped=0;
 const scene={input:new EventEmitter(),events:new EventEmitter(),game:{canvas,loop:{now:0},scene:{getScenes:()=>[scene]}}};
 const Controls=new Function('NOVEL_CONTROLS','actions','window','document','HTMLElement','pointerActionHandled','isControlKeyHeld',classCode('src/ui/conversationControls.ts','ConversationControls')+';return ConversationControls;')(NOVEL_CONTROLS,['advance','log','hide'],win,doc,class {},pointerActionHandled,()=>held);
 const host={enabled:()=>enabled,owns:()=>true,action(){},skip(){skipped++;},scrollLog:()=>false};
 const first=new Controls(scene,host);
 scene.events.emit('update');assert.equal(skipped,1);
 enabled=false;scene.game.loop.now+=1000;scene.events.emit('update');assert.equal(skipped,1);
 enabled=true;scene.events.emit('update');assert.equal(skipped,2);
 first.destroy();const next=new Controls(scene,host);scene.events.emit('update');assert.equal(skipped,3);
 held=false;scene.game.loop.now+=1000;scene.events.emit('update');assert.equal(skipped,3);
 next.destroy();assert.equal(scene.events.listenerCount('update'),0);
});

test('battle conversations support auto and skip after opening, and advance normally',()=>{
 for(const mode of ['auto','skip']) {
  const h=setup(null,true);h.c.setPlaybackMode(mode);assert.equal(h.c.playback.mode,'off');
  h.complete();assert.equal(h.c.surface.battle,true);
  h.c.setPlaybackMode(mode);assert.equal(h.c.playback.mode,mode);
  h.scene.events.emit('update');h.scene.game.loop.now+=mode==='skip'?NOVEL_CONTROLS.skip.intervalMs:novelAutoDuration(h.c.surface.page[0]);
  h.scene.events.emit('update');assert.equal(h.c.index,1);
  h.scene.events.emit('shutdown');assert.equal(h.scene.fastForward,false);
 }
});


test('standalone and battle message histories follow the selected dialogue design',()=>{
 for(const battle of [false,true]){
  const h=setup(null,battle);h.complete();
  for(const design of ['graphite','paper','night']){
   h.c.surface.design=design;h.c.action('log');
   assert.equal(h.c.log.design,design);
   assert.deepEqual(h.c.log.entries.map(e=>e.speaker),h.c.pages.slice(0,h.c.index+1).map(p=>p.speaker));
   h.c.log.onClose();assert.equal(h.c.logActive,false);assert.equal(h.c.index,0);
  }
  h.scene.events.emit('shutdown');
 }
});

test('history backdrop and close button consume only primary clicks; panel clicks do not dismiss',()=>{
 class LogNode extends Node {
  setY(y){this.y=y;return this;} setMask(){return this;} clearMask(){}
  fillStyle(){return this;} fillRect(){return this;} lineStyle(){return this;} lineBetween(){return this;}
  createGeometryMask(){return {destroy(){}};}
 }
 const scene={add:{container:()=>new LogNode(),rectangle:()=>new LogNode(),text:()=>new LogNode(),graphics:()=>new LogNode()}};
 const deps={GAME_FONT:'font',SCREEN_CENTER_X:640,SCREEN_CENTER_Y:360,SCREEN_WIDTH:1280,SCREEN_HEIGHT:720,
  CONVERSATION_THEMES,paintConversationPanel(){},CrayonPatch:LogNode,playSe(){},onPrimaryClick,markPointerActionHandled,setPunctuationAwareWordWrap(){}};
 const Log=new Function(...Object.keys(deps),classCode('src/ui/conversationLog.ts','ConversationLog')+';return ConversationLog;')(...Object.values(deps));
 let closed=0;
 const log=new Log(scene,[],'Log',()=>closed++,'paper');
 const [shield,panel,,,,close]=log.root.children;
 for(const target of [shield,close.children[2]]){
  for(const button of [1,2,3,4])target.emit('pointerup',{button,event:{}},0,0,{stopPropagation(){throw Error('non-primary was consumed');}});
  const pointer={button:0,event:{}};let stopped=false;
  target.emit('pointerup',pointer,0,0,{stopPropagation(){stopped=true;}});
  assert.equal(stopped,true);assert.equal(pointerActionHandled(pointer),true);
 }
 assert.equal(closed,2);
 panel.emit('pointerup',{button:0,event:{}},0,0,{stopPropagation(){}});assert.equal(closed,2);
 log.destroy();assert.equal(log.root.active,false);
});


test('auto and button skip consume the stopping mouse gesture, then allow the next click',()=>{
 class Events {
  handlers=new Map();
  addEventListener(k,f){const a=this.handlers.get(k)??[];a.push(f);this.handlers.set(k,a);}
  removeEventListener(k,f){this.handlers.set(k,(this.handlers.get(k)??[]).filter(x=>x!==f));}
  send(type,extra={}){
   const event={type,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra};
   for(const f of this.handlers.get(type)??[]){f(event);if(event.stopped)break;}
   return event;
  }
 }
 for(const mode of ['auto','skip'])for(const button of [0,2,4]){
  const h=setup(null);h.complete();
  const win=new Events(),doc=new Events(),canvas=new Events();
  h.scene.game.canvas=canvas;h.scene.input=new EventEmitter();
  const Controls=new Function('NOVEL_CONTROLS','actions','window','document','HTMLElement','pointerActionHandled','isControlKeyHeld',classCode('src/ui/conversationControls.ts','ConversationControls')+';return ConversationControls;')(NOVEL_CONTROLS,['advance','log','hide'],win,doc,class {},pointerActionHandled,isControlKeyHeld);
  const controls=new Controls(h.scene,h.c.controls.host);
  h.c.setPlaybackMode(mode);
  canvas.send('pointerdown',{button});
  assert.equal(h.c.playback.mode,'off');assert.equal(h.scene.fastForward,false);
  // No Phaser object handler can restart playback or activate another button.
  assert.equal(canvas.send('mousedown',{button}).stopped,true);
  assert.equal(win.send('mouseup',{button}).stopped,true);
  assert.equal(h.c.index,0);assert.equal(h.c.hidden,false);
  canvas.send('pointerdown',{button:0});
  assert.ok(!canvas.send('mousedown',{button:0}).stopped);
  assert.ok(!win.send('mouseup',{button:0}).stopped);
  h.scene.input.emit('pointerup',{button:0},[h.c.root]);assert.equal(h.c.index,1);
  h.c.pages[2]={...h.c.pages[2],background:'next.png',backgroundTransition:{type:'radial',showText:false}};
  h.c.next();
  assert.equal(h.c.transitioning,true);
  assert.equal(canvas.send('pointerdown',{button:0}).prevented,true);
  assert.equal(canvas.send('mousedown',{button:0}).stopped,true);
  assert.equal(win.send('mouseup',{button:0}).stopped,true);
  assert.equal(h.c.transitioning,false);
  assert.equal(h.c.index,2);
  // A lost release on focus loss must not swallow a later click.
  h.c.setPlaybackMode(mode);canvas.send('pointerdown',{button:0});win.send('blur');
  assert.ok(!win.send('mouseup',{button:0}).stopped);
  controls.destroy();h.scene.events.emit('shutdown');
  assert.ok([...win.handlers.values(),...doc.handlers.values(),...canvas.handlers.values()].every(a=>!a.length));
 }
});


test('prologue endings return to title and announce each newly seen route once', () => {
  assert.equal(EVENT_BATTLES.prologue.victoryConversationId, 'prologueAfterBattle');
  assert.equal(EVENT_BATTLES.prologue.victory, 'title');
  const store = new UserSettingsStore();
  const Scene = new Function('USER_SETTINGS', 'resetRunState', 'startScreen', classCode('src/scenes/DefeatEventScene.ts', 'DefeatEventScene', ['finishConversation', 'returnToTitle']) + ';return DefeatEventScene;')(store, resetRunState, startScreen);
  const scene = new Scene();
  const destinations = [];
  scene.scene = { start: (...args) => destinations.push(args) };
  scene.completion = 'title';
  for (const id of ['prologueAfterBattle', ...EVENT_BATTLES.prologue.defeatConversations.map(rule => rule.conversationId)]) {
    assert.ok(CONVERSATIONS[id].length);
    scene.conversationId = id;
    startEventBattle('prologue');
    scene.finishConversation();
    assert.equal(RUN_STATE.eventBattleId, undefined);
    assert.deepEqual(destinations.pop(), ['TitleScene', { newEndingId: id }]);
    scene.finishConversation();
    assert.deepEqual(destinations.pop(), ['TitleScene', { newEndingId: undefined }]);
  }
  scene.completion = 'extra';
  scene.returnToEventList = () => destinations.push('event list');
  scene.finishConversation();
  assert.deepEqual(destinations, ['event list']);
});

test('newGame destination still starts normal battle one with default run values',()=>{
  const Scene = new Function('resetRunState','startScreen','startEventBattle',classCode('src/scenes/DefeatEventScene.ts','DefeatEventScene',['startBattle'])+';return DefeatEventScene;')(resetRunState,startScreen,startEventBattle);
  resetRunState();
  const defaultHp=RUN_STATE.playerHp, defaultDeck=[...RUN_STATE.deckIds];
  startEventBattle('prologue');
  RUN_STATE.playerHp=1;
  const scene=new Scene();let target;
  scene.nextAction='newGame';scene.scene={start:value=>{target=value;}};
  scene.startBattle();
  assert.equal(target,'BattleScene');
  assert.equal(RUN_STATE.eventBattleId,undefined);
  assert.equal(RUN_STATE.battleIndex,0);
  assert.equal(RUN_STATE.playerHp,defaultHp);
  assert.deepEqual(RUN_STATE.deckIds,defaultDeck);
});


test('background transition locks page advance, hides text, and is not restarted by refresh',()=>{
  const h=setup();h.complete();h.complete();
  const first=h.c.pages[0];
  h.c.pages=[first,{...first,background:'next.png',backgroundTransition:{type:'radial',showText:false}},{...first}];
  h.c.next();assert.equal(h.c.index,1);assert.equal(h.c.transitioning,true);assert.equal(h.c.window.visible,false);
  h.c.next();assert.equal(h.c.index,1);
  h.c.refresh();assert.equal(h.scene.backgroundTransitions.length,1);assert.equal(h.c.window.visible,false);
  h.scene.backgroundTransitions[0].complete();assert.equal(h.c.transitioning,false);assert.equal(h.c.window.visible,true);
  h.c.next();assert.equal(h.c.index,2);
  assert.equal(h.scene.backgroundTransitions[1].config.type,'crossfade');
  assert.equal(h.c.window.visible,true);h.c.cancel();
});
test('battle transitions capture the arena once, restore it and time text independently',()=>{
  const h=setup(undefined,true);h.complete();h.complete();
  const page={...h.c.pages[0],background:''};
  const timed=ms=>({...page,backgroundTransition:{type:'faint',duration:1000,textDelayMs:ms}});
  h.c.pages=[h.c.pages[0],page,timed(250),timed(1300),timed(100),page];
  h.c.next();assert.equal(h.scene.captures,undefined);
  h.c.next();h.c.refresh();
  assert.equal(h.scene.captures.length,1);
  const frame=h.scene.captures[0];
  assert.equal(frame.images.length,2);
  assert.equal(h.scene.backgroundTransitions[0].config.type,'faint');
  h.c.updatePlayback(0,249);assert.equal(h.c.window.visible,false);
  h.c.updatePlayback(0,1);assert.equal(h.c.window.visible,true);assert.equal(h.c.transitioning,true);
  h.scene.backgroundTransitions[0].complete();
  assert.equal(h.c.transitioning,false);assert.equal(h.c.matte.visible,false);
  assert.equal(frame.released,1);assert.ok(frame.images.every(img=>!img.active));
  h.c.next();h.c.updatePlayback(0,1000);h.scene.backgroundTransitions[1].complete();
  assert.equal(h.c.window.visible,false);assert.equal(h.c.transitioning,true);
  h.c.updatePlayback(0,300);assert.equal(h.c.window.visible,true);assert.equal(h.c.transitioning,false);
  h.c.next();h.c.cancel();assert.equal(h.scene.captures[2].released,1);
});
test('skip reveals delayed text without waiting for the scheduled time',()=>{
  const h=setup();h.complete();h.complete();
  const first=h.c.pages[0];
  h.c.pages=[first,{...first,backgroundTransition:{type:'cut',textDelayMs:4000}},first];
  h.c.next();assert.equal(h.c.window.visible,false);
  h.c.controls.skipping=true;h.c.updatePlayback(0,10);
  assert.equal(h.c.window.visible,true);assert.equal(h.c.transitioning,false);
  h.c.cancel();
});
test('same-background pages play configured transitions once per page and preserve cancellation',()=>{
  const h=setup();h.complete();h.complete();const first=h.c.pages[0];
  h.c.pages=[first,{...first},{...first,backgroundTransition:{type:'flash',showText:false}},{...first,backgroundTransition:{type:'flash',showText:true}}];
  h.c.next();assert.equal(h.scene.backgroundTransitions,undefined);assert.equal(h.c.transitioning,false);
  h.c.next();assert.equal(h.c.window.visible,false);assert.equal(h.c.transitioning,true);
  h.c.refresh();h.c.next();assert.equal(h.scene.backgroundTransitions.length,1);assert.equal(h.c.index,2);
  h.scene.backgroundTransitions[0].complete();h.c.refresh();assert.equal(h.scene.backgroundTransitions.length,1);
  assert.equal(h.c.window.visible,true);assert.equal(h.c.transitioning,false);
  h.c.next();assert.equal(h.scene.backgroundTransitions.length,2);assert.equal(h.c.window.visible,true);
  h.c.cancel();assert.equal(h.scene.backgroundTransitions[1].cancelled,true);
});

test('the title can fade in its smog on startup and show it immediately later',()=>{
  for(const boot of [true,false]){
    const {scene,tweens}=setup();
    const start=tweens.length;
    createSmog(scene,undefined,boot);
    const chains=tweens.slice(start).filter(t=>t.tweens);
    const fades=tweens.slice(start).filter(t=>t.alpha===1);
    assert.deepEqual(fades.map(t=>t.delay),boot?[400,200,0]:[]);
    assert.ok(fades.every(t=>t.targets.alpha===0 && t.duration===300));
    assert.equal(chains.length,boot?3:0);
    const scale=1280/1920;
    const layers=tweens.slice(start).filter(t=>t.repeat===-1);
    assert.equal(layers.length,3);
    for(const [i,{targets:img}] of layers.entries()){
      const [initial,minimum]=[[.95,.90],[.98,.95],[.99,.98]][i];
      assert.equal(img.scale,boot?scale*initial:scale);
      if(!boot)continue;
      assert.deepEqual(img.origin,[.5,.5]);
      assert.equal(chains[i].targets,img);
      const [shrink,expand]=chains[i].tweens;
      assert.equal(shrink.delay,fades[i].delay);
      assert.deepEqual([shrink.duration,expand.duration],[300,480]);
      assert.deepEqual([shrink.scale,expand.scale],[scale*minimum,scale]);
      for(const step of [shrink,expand])assert.ok(!('x' in step || 'y' in step));
    }
  }
});

test('turn 3 smog mirrors title centres, stays across narration and fades out in reverse on the exclamation',()=>{
  const id='prologueTurn3', at=CONVERSATIONS[id].findIndex(p=>p.se?.some(cue=>cue.sound==='tvNoise'));
  const h=setup(undefined,false,id,{},at-1);
  h.complete();h.complete();
  const spin=t=>t.targets.key?.startsWith('title-smog') && t.repeat===-1;
  assert.equal(h.tweens.filter(spin).length,0);
  h.c.next();
  assert.equal(h.c.dimTarget,.6);
  const spins=h.tweens.filter(spin);
  const images=spins.map(t=>t.targets);
  assert.deepEqual(images.map(i=>i.key),['title-smog3','title-smog2','title-smog1']);
  assert.deepEqual(h.c.root.children.slice(-4),[...images,h.c.window]);
  const boot=setup();
  createSmog(boot.scene,undefined,true);
  const title=boot.tweens.filter(spin);
  const motion=(tweens,img)=>tweens.find(t=>t.targets===img && t.tweens);
  const scale=1280/1920;
  for(const [i,[x,y]] of [[52,-152],[39,-117],[8,-92]].entries()){
    const t=title[i], img=t.targets;
    assert.equal(img.key,images[i].key);
    assert.equal(images[i].scale,img.scale);
    assert.deepEqual(images[i].origin,img.origin);
    const [intro, settle]=motion(boot.tweens,img).tweens;
    assert.deepEqual(motion(h.tweens,images[i]).tweens,[{...intro,delay:intro.delay+800},settle]);
    assert.equal(img.x,640+x*scale);assert.equal(img.y,360+y*scale);
    assert.ok(Math.abs(images[i].x-(1280-img.x-(2-i)*10))<1e-6);
    assert.equal(images[i].y,img.y);
    assert.deepEqual([t.rotation,t.repeat,t.ease,t.duration],[2*Math.PI,-1,'Linear',spins[i].duration]);
  }
  assert.ok(title[0].duration>title[1].duration && title[1].duration>title[2].duration);
  const fades=alpha=>h.tweens.filter(t=>images.includes(t.targets)&&t.alpha===alpha);
  assert.deepEqual(fades(1).map(t=>t.delay),[1200,1000,800]);
  images.forEach(i=>i.setAlpha(1));
  h.c.refresh();assert.ok(h.c.controls.host.skipTransition());h.c.next();h.c.next();
  assert.equal(h.tweens.filter(spin).length,3);assert.equal(fades(0).length,0);
  h.c.next();
  assert.equal(h.c.pages[h.c.index].text.ja,'「！？」');
  assert.equal(h.c.dimTarget,0);
  assert.deepEqual(fades(0).map(t=>t.delay),[0,100,200]);
  assert.ok(images.every(img=>motion(h.tweens,img).stopped));
  fades(0).forEach(t=>t.onComplete());
  assert.ok(spins.every(t=>t.stopped&&!t.targets.active));
  h.c.cancel();
});

test('advancing past turn 3 smog before it appears cancels pending layers',()=>{
  const id='prologueTurn3', at=CONVERSATIONS[id].findIndex(p=>p.smog);
  const h=setup(undefined,false,id,{},at);
  h.complete();h.complete();
  assert.ok(h.c.controls.host.skipTransition());
  assert.equal(h.c.index,at);
  assert.equal(h.c.transitioning,false);
  assert.equal(h.c.window.visible,true);
  assert.equal(h.c.controls.host.skipTransition(),false);
  h.c.next();h.c.next();h.c.next();
  const effects=h.tweens.filter(t=>t.targets.key?.startsWith('title-smog'));
  assert.equal(effects.length,9);
  assert.ok(effects.every(t=>t.stopped&&!t.targets.active));
  h.c.cancel();
});

test('page sound plays once on entry, including auto, but not during button or held skip',()=>{
 for(const [id,keys,cap] of [['prologueBeforeBattle',['footsteps','walk'],3000],['prologueBeforeBattle',['cellStep'],undefined],['prologueTurn3',['tvNoise'],undefined]]){
   const index=CONVERSATIONS[id].findIndex(page=>page.se?.some(cue=>(cue.sound??cue)===keys[0]));
   assert.ok(index>0);
   const expected=[keys.map(sound=>({sound,durationMs:cap}))];
   const direct=setup(undefined,false,id,{},index);
   direct.complete();direct.complete();direct.c.refresh();
   if(keys[0]==='tvNoise'){
     direct.c.updatePlayback(0,799);assert.deepEqual(direct.sounds,[]);
     direct.c.updatePlayback(0,1);
   }
   assert.deepEqual(direct.sounds,expected);
   direct.c.next();
   if(keys[0]==='footsteps'){
     assert.deepEqual(direct.sounds,[...expected,[{sound:'cellStep',durationMs:undefined}]]);
   }else assert.deepEqual(direct.sounds,expected);
   for(const mode of ['off','auto','skip','ctrl']){
     const h=setup(undefined,false,id,{},index-1);
     h.complete();h.complete();
     const beforeAdvance=h.sounds.length; // The preceding page may have its own cue.
     if(mode==='ctrl'){h.c.controls.skipping=true;h.c.controls.host.skip();}
     else {h.c.setPlaybackMode(mode);h.c.next();}
     assert.equal(h.c.index,index);
     if(keys[0]==='tvNoise') h.c.updatePlayback(0,800);
     assert.deepEqual(h.sounds.slice(beforeAdvance),['skip','ctrl'].includes(mode)?[]:expected);
   }
 }
});

test('page dim delay is independent of the transition and does not restart on refresh',()=>{
  const h=setup();
  h.complete();h.complete();
  h.c.pages=h.c.pages.map((p,i)=>i===1?{...p,backgroundDim:.6,backgroundDimDelayMs:246}:p);
  h.c.next();h.c.refresh();
  const tweens=h.tweens.filter(t=>t.targets===h.c.backgroundShade);
  assert.equal(tweens.length,1);
  assert.equal(tweens[0].delay,246);
  assert.equal(tweens[0].alpha,.6);
});

test('page sound offsets share the page clock and unplayed sounds are cancelled on advance or skip',()=>{
  for(const mode of ['finish','next','skip']){
    const h=setup();
    h.complete();h.complete();
    h.c.pages=h.c.pages.map((p,i)=>i===1?{...p,se:['walk',{sound:'cellStep',delayMs:420},{sound:'tvNoise',delayMs:120}],seDurationMs:250}:p);
    h.c.next();
    const ids=()=>h.sounds.flat().map(c=>c.sound);
    h.c.updatePlayback(119,119);
    assert.deepEqual(ids(),['walk']);
    h.c.updatePlayback(120,1);
    assert.deepEqual(ids(),['walk','tvNoise']);
    if(mode==='next')h.c.next();
    if(mode==='skip'){h.c.setPlaybackMode('skip');h.c.setPlaybackMode('off');}
    h.c.updatePlayback(420,300);
    assert.deepEqual(ids(),mode==='finish'?['walk','tvNoise','cellStep']:['walk','tvNoise']);
    assert.ok(h.sounds.flat().every(c=>c.durationMs===250));
  }
});

test('linked sounds respect button/Ctrl skip, do not replay on refresh and abort before closing fades',()=>{
  for(const mode of ['off','auto','skip','ctrl']){
    const h=setup();
    h.complete();h.complete();
    h.c.pages=h.c.pages.map((p,index)=>index===1?{...p,background:'next.png',heartbeat:{},backgroundTransition:{type:'rewind'}}:
      index===3?{...p,heartbeat:{}}:p);
    if(mode==='ctrl')h.c.controls.skipping=true;
    else h.c.setPlaybackMode(mode);
    h.c.next();h.c.refresh();
    const silent=mode==='ctrl'||mode==='skip';
    assert.deepEqual(h.sounds.map(s=>s.key),silent?[]:['clock','sigil']);
    h.scene.backgroundTransitions.at(-1).complete();
    h.c.controls.skipping=false;h.c.setPlaybackMode('off');
    h.c.next();
    h.scene.backgroundTransitions.at(-1).complete();
    assert.ok(h.sounds.every(s=>s.signal.aborted));
    h.c.next();assert.equal(h.sounds.at(-1).signal.aborted,false);
    h.c.next();assert.equal(h.sounds.at(-1).signal.aborted,true);
  }
});

test('skip suppresses page overlays and shake, retaining only real background exchanges',()=>{
  for(const ctrl of [false,true]){
    const h=setup(null);
    h.complete();
    const visible=[];
    h.c.onWindowVisibility=value=>visible.push(value);
    h.c.action('hide');h.c.action('hide');
    assert.deepEqual(visible,[false,true]);
    const effects={smog:true,heartbeat:{},pageMotion:{},pageFlash:{},backgroundDim:0.8,
      backgroundTransition:{type:'flash',shakeDurationMs:800,delayMs:900}};
    h.c.pages[1]={...h.c.pages[1],...effects};
    h.c.pages[2]={...h.c.pages[1],background:'next.png'};
    if(ctrl)h.c.controls.skipping=true;
    else h.c.setPlaybackMode('skip');
    h.c.next();
    assert.equal(h.c.index,1);
    assert.equal(h.scene.backgroundTransitions,undefined);
    assert.equal(h.c.hideSmog,undefined);
    assert.equal(h.c.stopPageEffects,undefined);
    assert.equal(h.c.backgroundShade.alpha,0);
    h.c.next();
    const transition=h.scene.backgroundTransitions[0];
    assert.equal(transition.config.type,'flash');
    assert.equal(transition.config.shakeDurationMs,0);
    assert.equal(transition.config.delayMs,0);
    transition.complete();
    assert.equal(h.c.transitioning,false);
  }
});
