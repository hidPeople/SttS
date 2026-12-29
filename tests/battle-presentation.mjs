import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createServer } from 'vite';
const server = await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const { TURN_START_DRAW_COUNT } = await server.ssrLoadModule('/src/data/player.ts');
const { BATTLE_ENTRANCE } = await server.ssrLoadModule('/src/data/battlePresentation.ts');
const { battleBackgroundFile, entranceSchedule, entranceProgress } = await server.ssrLoadModule('/src/models/battlePresentation.ts');
const { playBattleEntrance } = await server.ssrLoadModule('/src/ui/battleEntrance.ts');
const { RUN_STATE, resetRunState, startEventBattle } = await server.ssrLoadModule('/src/models/RunState.ts');
const { preloadBattleBackgrounds, addBattleBackground } = await server.ssrLoadModule('/src/ui/battleBackground.ts');
const { fitBackground } = await server.ssrLoadModule('/src/ui/backgroundFrame.ts');
const { createHandBackground, preloadHandBackground } = await server.ssrLoadModule('/src/ui/handBackground.ts');
const { HAND_BACKGROUND } = await server.ssrLoadModule('/src/data/ui.ts');
const { default: framing } = await server.ssrLoadModule('/src/data/backgroundFrames.json');
await server.close();

test('hand smoke joins edge to edge, stays bottom anchored and changes turns without restarting', () => {
 const tiles=[], textures=new Map(), gradients=[];let paints=0;
 const scene={
   load:{image:key=>textures.set(key,{getSourceImage:()=>({width:1825,height:299})})},
   textures:{exists:key=>textures.has(key), get:key=>textures.get(key),
     createCanvas(key,width,height){
       const ctx={canvas:{width,height},save(){},translate(){},scale(){},clearRect(){},drawImage(){},fillRect(){},restore(){},
         createLinearGradient(...coords){gradients.push(coords);return {addColorStop(){}};}};
       const texture={getContext:()=>ctx,refresh(){paints++;}};textures.set(key,texture);return texture;
     }},
   add:{image(x,y,key){
     const tile={x,y,key,setOrigin(x,y){this.origin=[x,y];return this;},setFlipX(v){this.flip=v;return this;},
       setDisplaySize(w,h){this.width=w;this.height=h;return this;},setDepth(d){this.depth=d;return this;},
       setAlpha(alpha){this.alpha=alpha;return this;},
       setPipeline(name,data,copy){assert.equal(copy,false);this.data=data;return this;}};
     tiles.push(tile);return tile;
   }},
 };
 preloadHandBackground(scene);
 const smoke=createHandBackground(scene);
 const positions=()=>tiles.map(t=>t.x);
 assert.deepEqual(tiles.map(t=>t.flip),[true,true,false,false]);
 for(const t of tiles){
   assert.equal(t.height,Math.max(t.flip?HAND_BACKGROUND.backHeight:HAND_BACKGROUND.frontHeight,HAND_BACKGROUND.solidHeight));
   assert.equal(t.y,720);assert.deepEqual(t.origin,[0,1]);assert.equal(t.depth,12);
   assert.equal(textures.get(t.key).getContext().fillStyle,t.flip?HAND_BACKGROUND.backPlayerColor:HAND_BACKGROUND.frontPlayerColor);
   assert.equal(t.alpha,t.flip?HAND_BACKGROUND.backAlpha:HAND_BACKGROUND.frontAlpha);
 }
 const original=positions();
 smoke.update(1000);
 for(const [index,speed] of [[1,HAND_BACKGROUND.backSpeed],[3,HAND_BACKGROUND.frontSpeed]]){
   assert.ok(Math.abs(tiles[index].x-((original[index]+speed)%1280+1280)%1280)<1e-8);
 }
 const moved=positions();
 smoke.setTurn('enemy');assert.deepEqual(positions(),moved);
 smoke.update(HAND_BACKGROUND.turnFadeMs);
 for(const t of tiles)assert.equal(textures.get(t.key).getContext().fillStyle,t.flip?HAND_BACKGROUND.backEnemyColor:HAND_BACKGROUND.frontEnemyColor);
 const settled=paints;
 for(const delta of [16,100,75000,250000]){
   smoke.update(delta);
   for(const i of [0,2]){
     assert.ok(tiles[i].x<=0 && tiles[i+1].x>=0);
     assert.ok(Math.abs(tiles[i].x+tiles[i].width-tiles[i+1].x)<1e-8);
   }
 }
 const uniqueHeights=new Set(tiles.map(tile=>tile.height));
 assert.equal(paints,settled,'no canvas repaints between turns');
 if(HAND_BACKGROUND.solidHeight)for(const height of uniqueHeights)
   assert.ok(gradients.some(coords=>Math.abs((1-coords[3]/299)*height-HAND_BACKGROUND.solidHeight)<1e-8));
 createHandBackground(scene,undefined,true);
 assert.equal(textures.size,3,'reuse the two canvas textures across battles');
 tiles.length=0;
 const gpu=createHandBackground(scene,'HandSmoke',true);
 assert.equal(tiles.length,2);
 const [back,front]=tiles.map(t=>t.data);
 assert.equal(back.sweep,front.sweep);
 assert.equal(back.sweep.enemy,true);
 assert.equal(back.sweep.progress,1);
 assert.deepEqual(tiles.map(t=>t.alpha),[HAND_BACKGROUND.backAlpha,HAND_BACKGROUND.frontAlpha]);
 for(const [side,data] of [['back',back],['front',front]]) {
   assert.equal(data.mirror,side==='back');
   for(const turn of ['Player','Enemy']){
     const color=HAND_BACKGROUND[side+turn+'Color'];
     assert.deepEqual(data[turn.toLowerCase()],color.slice(1).match(/../g).map(v=>parseInt(v,16)/255));
   }
 }
 gpu.setTurn('player');
 gpu.update(HAND_BACKGROUND.turnFadeMs/2);
 assert.equal(front.sweep.enemy,false);
 assert.equal(front.sweep.progress,HAND_BACKGROUND.turnFadeMs?0.5:1);
 gpu.setTurn('player');
 gpu.update(HAND_BACKGROUND.turnFadeMs/2);
 assert.equal(front.sweep.progress,1);
});

test('a crop is cached per position without changing the next event using the same texture', () => {
 const file='event/test-framing.png', scope='conversation:test-framing';
 framing.overrides[scope] = {[file]:{mode:'crop',position:100}};
 const frames = new Map();
 const texture = {
   firstFrame:'__BASE', get:()=>({width:1584,height:944,sourceIndex:0}), has:key=>frames.has(key),
   add(key,_src,x,y,w,h){this.firstFrame=key;frames.set(key,[x,y,w,h]);},
 };
 const makeImage = () => ({
   texture, frame:{name:texture.firstFrame}, setFrame(name){this.frame={name};return this;},
   setDisplaySize(w,h){this.size=[w,h];return this;},
 });
 try {
   const image = fitBackground(makeImage(),file,scope,1280,720);
   assert.deepEqual(frames.get(image.frame.name),[0,53,1584,891]);
   assert.equal(texture.firstFrame,'__BASE');
   assert.equal(fitBackground(makeImage(),file,'another',320,180).frame.name,'__BASE');
   fitBackground(image,file,scope,320,180);
   assert.equal(frames.size,1);
   assert.equal(fitBackground(image,file,'another',320,180).frame.name,'__BASE');
 } finally {delete framing.overrides[scope];}
});

test('background resolution uses event, stage, then fallback and new runs reset stage to 1',()=>{
 assert.equal(battleBackgroundFile(1),'Prison.png');assert.equal(battleBackgroundFile(1,'prologue'),'Prison_cell.png');
 const config={fallback:'Fallback.png',stages:{2:'Second.png'},events:{event:'Event.png'}};
 assert.equal(battleBackgroundFile(2,undefined,config),'Second.png');assert.equal(battleBackgroundFile(2,'event',config),'Event.png');assert.equal(battleBackgroundFile(3,'unknown',config),'Fallback.png');
 RUN_STATE.stage=2;resetRunState();assert.equal(RUN_STATE.stage,1);startEventBattle('prologue');assert.equal(RUN_STATE.stage,1);resetRunState();
});

test('moved background files are loaded once and chosen for the arena',()=>{
 const loaded=[],scene={textures:{exists:()=>false},load:{image:(key,url)=>loaded.push({key,url})}};
 preloadBattleBackgrounds(scene,1);assert.equal(loaded.length,1);assert.equal(loaded[0].key,'battle-background:Prison.png');
 preloadBattleBackgrounds(scene,1,'prologue');assert.equal(loaded.length,2);assert.ok(loaded.every(x=>x.url.includes('/assets/image/background/')));
 let chosen;scene.textures.exists=key=>loaded.some(x=>x.key===key);
 scene.add={image:(x,y,key)=>{chosen=key;return {setDisplaySize(){return this;},setDepth(){return this;}};}};
 addBattleBackground(scene,1,'prologue',1280,720);assert.equal(chosen,'battle-background:Prison_cell.png');
 addBattleBackground(scene,1,undefined,1280,720);assert.equal(chosen,'battle-background:Prison.png');
});

test('configured entry order and half-overlap timing cover 1, 2, 3 and larger encounters',()=>{
 assert.deepEqual(entranceSchedule(1).map(x=>x.index),[0]);assert.deepEqual(entranceSchedule(2).map(x=>x.index),[0,1]);assert.deepEqual(entranceSchedule(3).map(x=>x.index),[1,0,2]);
 assert.deepEqual(entranceSchedule(3).map(x=>x.delay),[0,150,300]);assert.deepEqual(entranceSchedule(4).map(x=>x.index),[0,1,2,3]);
 assert.equal(entranceProgress(400,800),.5);assert.equal(entranceProgress(400,800,400),0);
 assert.equal(entranceProgress(0,0),1);assert.equal(entranceProgress(1000,100),1);
 const config={...BATTLE_ENTRANCE,enemyOrder:{2:[1,0]},nextEnemyProgress:1};assert.deepEqual(entranceSchedule(2,config).map(x=>[x.index,x.delay]),[[1,0],[0,300]]);
});

function mock() {
 const graphics=[],tweens=[],events=new EventEmitter();
 const scene={events,add:{graphics:()=>{
  const g={rect:undefined,setVisible(){return this;},clear(){assert.ok(!this.destroyed);this.rect=undefined;return this;},fillStyle(){return this;},fillRect(...rect){this.rect=rect;return this;},createGeometryMask(){return {destroy(){this.destroyed=true;}};},destroy(){this.destroyed=true;}};graphics.push(g);return g;
 }},tweens:{add:config=>{const t={...config,remove(){this.removed=true;}};tweens.push(t);return t;}}};
 const player={active:true,scaleX:2,scaleY:3,alpha:.8,setScale(x,y){this.scaleX=x;this.scaleY=y;return this;},setAlpha(a){this.alpha=a;return this;}};
 const enemies=[900,700,800].map(x=>({area:{x,active:true,mask:null,getBounds:()=>({left:x-60,bottom:310,width:120}),setMask(mask){this.mask=mask;},clearMask(){this.mask=null;}},hitArea:{getBounds:()=>({bottom:280,height:160})}}));
 const advance=elapsed=>{tweens[0].targets.elapsed=elapsed;tweens[0].onUpdate();};
 return {scene,player,enemies,graphics,tweens,advance};
}

test('entry uses one scene tween, releases completed masks, and restores original transform/opacity',async()=>{
 const m=mock(),promise=playBattleEntrance(m.scene,m.player,m.enemies);
 assert.equal(m.player.alpha,0);assert.equal(m.tweens.length,1);assert.equal(m.tweens[0].duration,600);
 m.advance(150);assert.equal(m.graphics[0].rect[1],200);assert.equal(m.graphics[1].rect,undefined);
 m.advance(200);assert.equal(m.player.scaleX,-2);assert.equal(m.player.alpha,.4);assert.equal(m.player.scaleY,3);
 m.advance(300);assert.equal(m.enemies[2].area.mask,null);assert.equal(m.graphics[1].rect[1],200);
 m.advance(600);m.tweens[0].onComplete();assert.equal(await promise,true);
 assert.equal(m.player.scaleX,2);assert.equal(m.player.alpha,.8);assert.deepEqual(m.enemies.map(e=>e.area.x),[900,700,800]);
 assert.ok(m.graphics.every(g=>g.destroyed));assert.equal(m.scene.events.listenerCount('shutdown'),0);
});

test('shutdown cancellation and zero-duration entries release their resources and settle the promise',async()=>{
 const m=mock(),promise=playBattleEntrance(m.scene,m.player,m.enemies);m.advance(200);m.scene.events.emit('shutdown');
 assert.equal(await promise,false);assert.equal(m.player.scaleX,2);assert.equal(m.player.alpha,.8);assert.ok(m.tweens[0].removed);assert.ok(m.enemies.every(e=>e.area.mask===null));
 const instant=mock();assert.equal(await playBattleEntrance(instant.scene,instant.player,instant.enemies,{...BATTLE_ENTRANCE,playerDuration:0,enemyDuration:0}),true);assert.equal(instant.tweens.length,0);
});

test('enemy reveal follows bounds changed by concurrent startup effects', async () => {
 const m=mock(), pending=playBattleEntrance(m.scene,m.player,m.enemies);
 m.enemies[2].area.getBounds=()=>({left:720,bottom:360,width:180});
 m.enemies[2].hitArea.getBounds=()=>({bottom:330,height:200});
 m.advance(150);
 assert.deepEqual(m.graphics[0].rect,[719,230,182,131]);
  m.scene.events.emit('shutdown');assert.equal(await pending,false);
});

test('delayed EP ribbons start at the current player and enemy values', async () => {
  const fs=await import('node:fs'), {default:ts}=await import('typescript');
  const source=ts.createSourceFile('BattleScene.ts',fs.readFileSync(new URL('../src/scenes/BattleScene.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
  const battle=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
  const method=battle.members.find(n=>n.name?.getText(source)==='createHudBars').getText(source);
  const code=ts.transpileModule(`class HudFactory { ${method} }`,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  class Shape extends EventEmitter {
    constructor(_scene,x,y,width=0,height=0,fillColor=0,alpha=1){super();Object.assign(this,{x,y,width,height,displayWidth:width,fillColor,alpha,depth:0,scaleX:1,visible:true});}
    setOrigin(){return this;} setInteractive(){return this;} setVisible(value){this.visible=value;return this;}
    setDepth(value){this.depth=value;return this;} setScale(x){this.scaleX=x;return this;}
  }
  class RibbonHud {
    constructor(_scene,sources){this.initialEpWidth=sources.epFill.displayWidth;this.initialReserveRatio=sources.epReserveFill.scaleX;}
  }
  const Phaser={Math:{Clamp:(value,min,max)=>Math.min(max,Math.max(min,value))},GameObjects:{Rectangle:Shape}};
  const HudFactory=new Function('Phaser','RibbonHud','BAR_WIDTH','BAR_HEIGHT','EP_FILL_COLOR','EP_RESERVE_COLOR','EP_HEART_EFFECT',`${code}; return HudFactory;`)(Phaser,RibbonHud,190,16,0xf28ac6,0x6f0f3b,{travelDuration:620});
  const scene=new HudFactory();
  scene.player={ep:25,effectiveMaxEp:100};scene.playerEpReserveValue=10;
  scene.playerEffectiveMaxEp=()=>scene.player.effectiveMaxEp;
  scene.tooltipHover={bind(){}};scene.showBarTooltip=()=>{};scene.barTextStyle=()=>({});scene.isModalOpen=()=>false;
  scene.add={rectangle:(x,y,width,height,color,alpha)=>new Shape(scene,x,y,width,height,color,alpha),text:(x,y)=>new Shape(scene,x,y)};
  const player=scene.createHudBars(28,52,'player');
  assert.equal(player.ribbon.initialEpWidth,47.5);assert.equal(player.ribbon.initialReserveRatio,.1);
  const enemy=scene.createHudBars(500,100,'enemy',{ep:30,maxEp:120});
  assert.equal(enemy.ribbon.initialEpWidth,47.5);assert.equal(enemy.ribbon.initialReserveRatio,0);
});

test('initial hooks and draw finish without waiting for entrance, and cancelled entrance leaves the reticle hidden', async () => {
 const fs=await import('node:fs'), {default:ts}=await import('typescript');
 const source=ts.createSourceFile('BattleScene.ts',fs.readFileSync(new URL('../src/scenes/BattleScene.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
 const battle=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
 const method=['startInitialTurn','startPlayerTurnRecovery','presentDefeatedEnemies','finishPlayerTurnStart','canContinueAfterPlayerEffects'].map(name=>battle.members.find(n=>n.name?.getText(source)===name).getText(source)).join('\n');
 const code=ts.transpileModule(`class Coordinator { ${method} }`,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 for(const completed of [true,false]) {
  let finishEntrance;
  const calls=[],entrance=new Promise(resolve=>{finishEntrance=resolve;});
  const Coordinator=new Function('playSe','playBattleEntrance','RUN_STATE','EVENT_BATTLES','FLAVOR_EVENTS','blocksTurnStartEpRecovery','turnStartDrawAllowed','TURN_START_DRAW_COUNT',`${code}; return Coordinator;`)(cue=>assert.equal(cue,'turnStart'),()=>{calls.push('entrance');return entrance;},{},{},{Battle:{PlayerTurnStart:'turnStart'}},()=>false,()=>true,TURN_START_DRAW_COUNT);
  const scene=new Coordinator(),reticle={active:true,setVisible(value){this.visible=value;}};
  scene.enemies=[];scene.sys={isActive:()=>true};scene.setHandInputLocked=()=>{};scene.reticle=reticle;scene.player={statuses:new Map(),startTurn(){calls.push('energy');}};
  for(const name of ['updateHud','setTurnOverlayColor','setEndTurnEnabled','notifyAutomaticStatusChanges','runBattleStartHooks','addBattleLogSpacing','addGlobalFlavorEvent','resetRecentOrgasmsIfNoAftershocksAtTurnStart','startTurnCounters','showEnergyRecoveryBlocked','syncPlayerEpReserveAfterTurnRecovery','runTurnStartHooks','clearPlayerBlockAfterTurnStartHooks','addBindingIntentWarnings','drawCards','runPlayerActionStartHooks','addPlayerActionReadySpacing','rememberTurnStart'])scene[name]=()=>{calls.push(name);};
  scene.openingConversation = completed ? 'inheritanceStart' : undefined;
  scene.runBattleConversation=async id=>{ calls.push(id ?? 'noOpening'); return true; };
  scene.runBeforeDrawEvents=async()=>true;
  let startupDone=false;
  const startup=scene.startInitialTurn().then(()=>{startupDone=true;});
  await new Promise(resolve=>setImmediate(resolve));
  try {
   assert.equal(startupDone,true);assert.equal(scene.isAnimating,false);
   assert.equal(reticle.visible,false);
   assert.ok(calls.indexOf('entrance')<calls.indexOf('notifyAutomaticStatusChanges'));
   const opening = calls.indexOf(completed ? 'inheritanceStart' : 'noOpening');
   assert.ok(calls.indexOf('runBattleStartHooks') < opening && opening < calls.indexOf('drawCards'));
   assert.ok(calls.indexOf('rememberTurnStart') > calls.indexOf('runPlayerActionStartHooks'));
  } finally { finishEntrance(completed);await startup;await entrance; }
  assert.equal(reticle.visible,completed);
 }
});

test('player action start waits for the complete damage chain, then defeats or enables input at the final HP', async () => {
 const fs=await import('node:fs'), {default:ts}=await import('typescript');
 const source=ts.createSourceFile('BattleScene.ts',fs.readFileSync('src/scenes/BattleScene.ts','utf8'),99,true);
 const battle=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
 const methods=['presentDefeatedEnemies','finishPlayerTurnStart','canContinueAfterPlayerEffects'].map(name=>battle.members.find(n=>n.name?.getText(source)===name).getText(source));
 const js=ts.transpileModule('class Harness {'+methods.join('\n')+'}',{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
 const Harness=new Function('playSe','turnStartDrawAllowed','TURN_START_DRAW_COUNT',js+'; return Harness;')(cue=>assert.equal(cue,'turnStart'),()=>true,TURN_START_DRAW_COUNT);
 for(const phase of ['turnStart','draw','actionStart','recovered']) {
   const scene=new Harness(), events=[];
   scene.player={hp:phase==='turnStart'?0:1,get isDefeated(){return this.hp<=0;}};
   scene.enemies=[];scene.sys={isActive:()=>true};
   scene.clearPlayerBlockAfterTurnStartHooks=scene.addBindingIntentWarnings=scene.setHandInputLocked=scene.updateHud=scene.addPlayerActionReadySpacing=()=>{};
   scene.runBeforeDrawEvents=async()=>true;
   scene.drawCards=async()=>{events.push('draw');if(phase==='draw')scene.player.hp=0;};
   scene.runPlayerActionStartHooks=async()=>{scene.player.hp=0;await Promise.resolve();if(phase==='recovered')scene.player.hp=5;events.push('resolved');};
   scene.defeatPlayer=()=>events.push('defeat');
   scene.setEndTurnEnabled=()=>events.push('ready');
   scene.rememberTurnStart=()=>events.push('checkpoint');
   await scene.finishPlayerTurnStart();
   assert.deepEqual(events,phase==='turnStart'?['defeat']:phase==='draw'?['draw','defeat']:['draw','resolved',...(phase==='recovered'?['ready','checkpoint']:['defeat'])]);
 }
});
