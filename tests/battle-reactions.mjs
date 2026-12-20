import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import fs from 'node:fs';
import ts from 'typescript';

const server = await createServer({ resolve: { preserveSymlinks: true }, optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const m = {};
try {
  for (const file of ['models/Combatants','models/types','models/reactions','models/reactionLayout','models/conditions',
    'data/reactions','data/cards','data/enemies','data/player']) Object.assign(m, await server.ssrLoadModule('/src/' + file + '.ts'));
} finally { await server.close(); }

function setup(id, enemyId='grunt') {
  const player = new m.Player(m.PLAYER_DEFINITION);
  player.energy = 10;
  player.statuses.clear();
  const selectedEnemy = new m.Enemy(m.ENEMY_DEFINITIONS[enemyId]);
  return { player, actor:player, selectedEnemy, enemies:[selectedEnemy], card:m.CARD_DEFINITIONS[id], source:id?'card':'system' };
}
function options(ctx, opts = {}) {
  return m.reactionOptions(ctx, {event:'card', display:t=>t.ja, ...opts});
}
test('Fever Drive uses Aroused for availability, rejection and hover flags',()=>{
  const ctx=setup('feverPiston');
  const playable=()=>m.evaluateConditions(ctx.card.conditions,ctx);
  ctx.player.addStatus('Aftershocks',2);
  assert.equal(playable(),false);
  assert.ok(m.reactionFlags(ctx,{event:'card',blocked:'condition'}) instanceof Set);
  assert.equal(options(ctx,{blocked:'condition'})[0].text,'あたしそんなことしないよ！');
  ctx.player.ep=ctx.player.effectiveMaxEp*0.8;
  assert.equal(playable(),true);
  assert.ok(m.reactionFlags(ctx,{event:'card'}).has('Aroused'));
});

test('quoted thoughts from touch logs and speech with an aside', () => {
  assert.deepEqual(m.reactionLine('cloud','「（……ん…？）」'), {bubble:'cloud',speech:false,text:'……ん…？'});
  assert.equal(m.reactionLine('milk','「むぐぅ…(できないよぉ)」').speech, true);
  assert.equal(m.reactionLine('cloud','"(Hmm?)"').speech, false);
});
test('fainting overrides all triggers, idle filters speech and portrait pools both Breathless frames', () => {
  const ctx = setup('strike');
  ctx.selectedEnemy.statuses.set('InsertM',1);
  assert.ok(options(ctx,{event:'idle'}).every(x=>!x.speech));
  assert.ok(options(ctx,{event:'portrait'}).some(x=>x.speech));
  ctx.player.statuses.set('Aftershocks',10);
  assert.deepEqual(options(ctx,{event:'portrait'}).map(x=>x.bubble),['dizzy','honey']);
  ctx.player.statuses.set('Fainted',1);
  for (const event of ['idle','portrait','card']) assert.equal(options(ctx,{event})[0].text,'…………。');
});
test('blocked before card-specific hover before normal, with energy attribution', () => {
  const ctx=setup('dozeOff');
  const hover=()=>ctx.card.flavors['card.hover'].flatMap(e=>e.lines??[e]);
  assert.equal(options(ctx,{hover})[0].bubble,'pant');
  assert.equal(options(ctx,{hover,blocked:'condition'})[0].text,'……。');
  ctx.card=m.CARD_DEFINITIONS.strike;
  ctx.player.energy=0;
  assert.equal(options(ctx)[0].bubble,'dizzy');
  assert.equal(options(ctx,{paidAftershocks:true})[0].bubble,'honey');
});
test('enemy traits, typed damage, priorities, hold, explicit and fallback Gagged', () => {
  const ctx=setup('strike','ForcedOrgasmMachine');
  assert.ok(options(ctx).some(r=>r.text.includes('スイッチ')));
  ctx.card=m.CARD_DEFINITIONS.seduction;
  assert.equal(options(ctx)[0].bubble,'pant');
  ctx.card={...ctx.card,epDamage:1,hpDamage:1};
  assert.equal(options(ctx)[0].bubble,'wing');
  ctx.card=m.CARD_DEFINITIONS.countPrimes;
  assert.equal(options(ctx,{held:true})[0].bubble,'honey');
  ctx.card=m.CARD_DEFINITIONS.cowgirlRiding;
  assert.equal(options(ctx,{willPeak:()=>true})[0].bubble,'heart');
  ctx.player.statuses.set('MultipleOrgasmsTorture',1);
  assert.equal(options(ctx)[0].bubble,'pulse');
  ctx.selectedEnemy.statuses.set('InsertM',1);
  assert.ok(options(ctx).every(x=>!x.speech));
  const mute=setup('cowgirlRiding');
  mute.selectedEnemy.statuses.set('InsertM',1);
  assert.equal(options(mute)[0].text,'……。');
});
test('all routes have data, bilingual quotes respect line count and minimum size', () => {
  for (const route of m.REACTION_ROUTES) for (const table of route.tables) assert.ok(m.REACTION_TABLES[table].length);
  const styles=new Set();
  for (const row of Object.values(m.REACTION_TABLES).flat()) {
    styles.add(row.bubble);
    for (const t of [...row.quotes,...row.gagged??[]]) {
      assert.doesNotMatch(t.en,/…/u);
      const [ja,en]=[t.ja,t.en].map(s=>m.reactionLine(row.bubble,s));
      assert.equal(ja.speech,en.speech,ja.text);
      for (const line of [ja,en]) {
        assert.ok(line.text.length);
        const fit=m.reactionLayout(line.text,20,200,ch=>ch.charCodeAt(0)<128?11:20);
        assert.ok(fit.rows.length<=3 && fit.font>=20*(2/3));
      }
    }
  }
  assert.equal(styles.size,9);
});

// Test drawing commands and lifecycle without a browser, pixel reads or screenshots.
function standalone(file, dependencies) {
  const src=fs.readFileSync('src/ui/'+file+'.ts','utf8').replace(/^import .*$/gm,'');
  const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  return new Function('exports',...Object.keys(dependencies),js+';return exports')({},...Object.values(dependencies));
}
function fakeCanvas() {
  const command=(...args)=>{ for(const x of args) if(typeof x==='number')assert.ok(Number.isFinite(x)); };
  const ctx = new Proxy({ canvas:{}, measureText:()=>({width:20}),
    createLinearGradient:()=>({addColorStop:command}),createRadialGradient:()=>({addColorStop:command})
  },{get:(o,k)=>o[k]??command});
  return ctx;
}
const painter=standalone('reactionArt',{document:{createElement:()=>({getContext:fakeCanvas})},
  Path2D:class {constructor(){return fakeCanvas()}},GAME_FONT:'sans-serif',reactionLayout:m.reactionLayout});
test('all nine bubbles shrink monotonically from the current pose on release',()=>{
  const layers=painter.reactionLayers();
  for(const bubble of new Set(Object.values(m.REACTION_TABLES).flat().map(r=>r.bubble))) {
    for (const speech of [true,false]) {
      const ctx=fakeCanvas();
      let scale=1, width=0;
      const stack=[];
      ctx.save=()=>stack.push(scale);
      ctx.restore=()=>{scale=stack.pop()};
      ctx.scale=x=>{scale*=x};
      ctx.drawImage=()=>{width=Math.max(width,Math.abs(scale))};
      const a=painter.reactionPainter(ctx,[{},{}],bubble,speech,'あいうえお、かきくけこ！さしすせそ、たちつてと……。',20,190,317,layers);
      for (const ms of [1,100,190,230,320,490,a.duration]) {
        let previous=Infinity;
        for (const exit of [0,16,45,80,105,130,145,200,235]) {
          width=0;
          a.draw(ms,exit);
          assert.ok(width<=previous, bubble+' '+ms+' '+exit);
          if(exit>=145)assert.equal(width,0);
          previous=width;
        }
      }
    }
  }
});
test('hover waits, idle changes by timer or click, touch stays once, then card overrides',()=>{
  const {BattleReactions}=standalone('battleReactions',{...painter,ui:m.REACTION_UI,renderScale:1.5,
    cardHoverPose:()=>({y:512,scale:1.5}),ignorePortraitHoverOcclusion:x=>x,onPrimaryClick:(x,f)=>x.click=f});
  let draws=0;
  const image={setOrigin(){return this},setScale(){return this},setDepth(){return this},
    setVisible(v){this.visible=v;return this},setInteractive(){}};
  const scene={textures:{get:()=>({getSourceImage:()=>({})}),createCanvas:()=>({context:fakeCanvas(),refresh(){draws++}})},
    add:{image:()=>image},events:{once(){}}};
  const picks=[],line={text:'例',bubble:'cloud',speech:true};
  const r=new BattleReactions(scene,200,580,t=>{picks.push(t);return line});
  let up=0;
  const tick=(ms,c,hover=false,idle=true)=>r.update(ms,true,c,undefined,hover,idle,up);
  tick(14999); assert.equal(picks.length,0);
  tick(1);assert.deepEqual(picks,['idle']);
  tick(15000);assert.equal(picks.length,2);
  image.click({upTime:++up});tick(100);assert.equal(picks.length,3);
  tick(500);assert.equal(image.visible,true);
  ++up; tick(300);assert.equal(image.visible,false);
  tick(15000,undefined,false,false);assert.equal(picks.length,3);
  tick(20,undefined,true);
  r.touch(line);tick(3001,undefined,true);tick(300,undefined,true);
  assert.equal(picks.length,4);assert.equal(image.visible,false);
  r.touch(line);const card={};draws=0;
  tick(100,card);tick(80,card);assert.equal(draws,0);
  tick(11,card);assert.equal(draws,1);assert.equal(picks.at(-1),card);
  tick(1000,card);tick(5000,card);assert.equal(draws,2);
});
