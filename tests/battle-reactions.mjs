import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import fs from 'node:fs';
import {IdleDraw} from '../src/models/idleDraw.mjs';
import {reactionCells,write} from '../src/ui/reactionComic.mjs';
import ts from 'typescript';
import {shapeHandles,projectedAxis,shapeSource,shapePreview} from '../tools/data-editor/public/reaction-shape-editor.js';

const server = await createServer({ resolve: { preserveSymlinks: true }, optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const m = {};
try {
  for (const file of ['models/Combatants','models/types','models/reactions','models/reactionLayout','models/reactionShape','models/portraitTouch','models/enemyLayout','models/conditions',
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
test('head touch uses the player states independently and keeps the ordinary touch otherwise',()=>{
  const ctx=setup();
  assert.equal(m.headTouchBubble(ctx),'cloud');
  ctx.player.addStatus('MultipleOrgasms',1);
  assert.equal(m.headTouchBubble(ctx),'heart');
  ctx.player.statuses.clear();
  ctx.player.ep=ctx.player.effectiveMaxEp;
  assert.equal(m.headTouchBubble(ctx),'heart');
});

test('self-only reactions resolve peak before repeated name, including temporary cards, and respect gagging',()=>{
  const ctx=setup('rubOneOut');
  const previousCardName=m.CARD_DEFINITIONS.rubOne.name;
  const repeated=()=>options(ctx,{previousCardName});
  assert.match(repeated()[0].text,/まだやる/);
  assert.equal(options(ctx,{previousCardName:m.CARD_DEFINITIONS.strike.name})[0].bubble,'cloud');
  const peak=()=>options(ctx,{previousCardName,willPeak:()=>true});
  assert.deepEqual(peak().map(r=>[r.bubble,r.cry]),[['milk','sharp'],['milk','loose']]);
  ctx.selectedEnemy.statuses.set('InsertM',1);
  assert.equal(repeated()[0].bubble,'cloud');
  assert.deepEqual(peak().map(r=>[r.speech,r.cry]),[[false,'loose']]);
  ctx.player.addStatus('Horny',1);
  assert.deepEqual(peak().map(r=>[r.bubble,r.cry]),[['heart','waist']]);
  ctx.selectedEnemy.statuses.clear();
  assert.deepEqual(peak().map(r=>[r.bubble,r.cry]),[['heart','sharp'],['heart','waist']]);
  assert.equal(repeated()[0].bubble,'milk');
});

test('damage, enemy EP, hold and utility select crisis before Breathless and filter speech',()=>{
  for(const id of ['strike','handjob','countPrimes','adapt']){
    for(const enemy of ['ForcedOrgasmMachine','slime','grunt']){
      const ctx=setup(id,enemy);
      for(const status of ['MultipleOrgasmsTorture','OrgasmsHell','MultipleOrgasms']){
        ctx.player.statuses.clear();
        ctx.player.addStatus(status,1);
        const severe=status!=='MultipleOrgasms';
        const pool=options(ctx,{heldAmount:1});
        assert.ok(pool.length>=2);
        assert.ok(pool.every(r=>r.bubble==='honey' && r.cry===(r.speech?(severe?'double':'twitch'):(severe?'lean':'waist'))),id+enemy+status);
        ctx.selectedEnemy.statuses.set('InsertM',1);
        assert.deepEqual(options(ctx,{heldAmount:1}),pool.filter(r=>!r.speech));
        ctx.selectedEnemy.statuses.clear();
      }
    }
  }
});

test('enemy-only EP leaves the fallback intact when the target has none of the three traits',()=>{
  const ctx=setup('handjob');
  ctx.selectedEnemy={definition:{traits:[]},statuses:new Map(),hasStatus:()=>false};
  const original=options(ctx);
  for(const status of ['MultipleOrgasms','OrgasmsHell','MultipleOrgasmsTorture']){
    ctx.player.addStatus(status,1);
    assert.deepEqual(options(ctx),original);
  }
});

test('Fever Drive uses Aroused for availability, rejection and hover flags',()=>{
  const ctx=setup('feverPiston');
  const playable=()=>m.evaluateConditions(ctx.card.conditions,ctx);
  ctx.player.addStatus('Aftershocks',2);
  assert.equal(playable(),false);
  assert.ok(m.reactionFlags(ctx,{event:'card',blocked:'condition'}) instanceof Set);
  assert.equal(options(ctx,{blocked:'condition'})[0].text,'あたしそんなこと しないよ！');
  ctx.player.ep=ctx.player.effectiveMaxEp*0.8;
  assert.equal(playable(),true);
  assert.ok(m.reactionFlags(ctx,{event:'card'}).has('Aroused'));
});

test('quoted thoughts from touch logs and speech with an aside', () => {
  assert.deepEqual(m.reactionLine('cloud','「（……ん…？）」'), {bubble:'cloud',speech:false,text:'……ん…？'});
  assert.equal(m.reactionLine('milk','「むぐぅ…(できないよぉ)」').speech, true);
  assert.equal(m.reactionLine('cloud','"(Hmm?)"').speech, false);
});
test('portrait crisis pool precedes Breathless, and repeated craving is self-only',()=>{
  const ctx=setup('rubOneOut');
  ctx.player.ep=ctx.player.effectiveMaxEp;
  ctx.player.addStatus('MultipleOrgasmsTorture');
  const portrait=()=>options(ctx,{event:'portrait'});
  assert.deepEqual(portrait().map(r=>r.cry),['lean','lean','lean','lean','double','double']);
  ctx.selectedEnemy.addStatus('InsertM');
  assert.deepEqual(portrait().map(r=>r.speech),[false,false]);
  ctx.player.statuses.clear();
  ctx.player.addStatus('DesperateToCum');
  const repeated=()=>options(ctx,{previousCardName:m.CARD_DEFINITIONS.rubOne.name});
  assert.deepEqual(repeated().map(r=>r.cry),['waist','waist']);
  ctx.selectedEnemy.statuses.clear();
  assert.deepEqual(repeated().map(r=>r.cry),['sharp','sharp']);
  ctx.card={...ctx.card,epDamage:2};
  assert.ok(repeated().every(r=>!r.text.includes('もう一回')));
});

test('fainting overrides all triggers, idle filters speech and portrait pools both Breathless frames', () => {
  const ctx = setup('strike');
  ctx.selectedEnemy.statuses.set('InsertM',1);
  assert.ok(options(ctx,{event:'idle'}).every(x=>!x.speech));
  assert.ok(options(ctx,{event:'portrait'}).some(x=>x.speech));
  ctx.player.statuses.set('Aftershocks',10);
  assert.deepEqual(options(ctx,{event:'portrait'}).map(x=>x.bubble),['dizzy','honey']);
  ctx.player.statuses.set('Fainted',1);
  assert.deepEqual(options(ctx,{event:'idle'}),[]);
  for (const event of ['portrait','card']) assert.equal(options(ctx,{event})[0].text,'…………。');
  ctx.player.statuses.delete('Fainted');
  ctx.player.hp=0;
  assert.deepEqual(options(ctx,{event:'idle'}),[]);
  for (const event of ['portrait','card']) assert.deepEqual(options(ctx,{event}),[{bubble:'dizzy',speech:false,text:'…………。'}]);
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
  assert.equal(options(ctx,{heldAmount:1})[0].bubble,'honey');
  ctx.card=m.CARD_DEFINITIONS.cowgirlRiding;
  assert.equal(options(ctx,{willPeak:()=>true})[0].bubble,'heart');
  ctx.player.statuses.set('MultipleOrgasmsTorture',1);
  assert.equal(options(ctx)[0].bubble,'pulse');
  ctx.selectedEnemy.statuses.set('InsertM',1);
  assert.ok(options(ctx).every(x=>!x.speech));
  const mute=setup('cowgirlRiding');
  mute.selectedEnemy.statuses.set('InsertM',1);
  assert.deepEqual(options(mute).map(r=>r.bubble),['wing','pant']);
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
  for (const style of styles) assert.ok(m.REACTION_SHAPES[style],style);
});

// Test drawing commands and lifecycle without a browser, pixel reads or screenshots.
function standalone(file, dependencies) {
  if(file==='battleReactions')dependencies={...dependencies,IdleDraw};
  if(file==='reactionArt'){
    const src=['reactionComic','reactionJoin'].map(id=>fs.readFileSync('src/ui/'+id+'.mjs','utf8')).join('\n').replace(/export function/g,'function');
    const comic=new Function('Path2D','DOMMatrix',src+';return {prepareComic,comicOutline,hasUpperLobe,reactionCells,write,prepareJoin}')(dependencies.Path2D,
      class {
        a=1;b=0;c=0;d=1;e=0;f=0;
        translate(x,y){this.e=x;this.f=y;return this}
        rotate(){return this} scale(){return this} inverse(){return this} transformPoint(pt){return pt}
      });
    dependencies={aimFreeReaction:m.aimFreeReaction,...dependencies,...standalone('reactionDecor',dependencies),...comic};
  }
  const src=fs.readFileSync('src/ui/'+file+'.ts','utf8').replace(/^import [^;]+;/gm,'');
  const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  return new Function('exports',...Object.keys(dependencies),js+';return exports')({},...Object.values(dependencies));
}
function fakeCanvas() {
  const command=(...args)=>{ for(const x of args) if(typeof x==='number')assert.ok(Number.isFinite(x)); };
  const ctx = new Proxy({ canvas:{}, measureText:()=>({width:20}),isPointInPath:(_p,x,y)=>(x/95)**2+(y/45)**2<1,
    createLinearGradient:()=>({addColorStop:command}),createRadialGradient:()=>({addColorStop:command})
  },{get:(o,k)=>o[k]??command});
  return ctx;
}
const painter=standalone('reactionArt',{document:{createElement:()=>({getContext:fakeCanvas})},
  Path2D:class {constructor(){return fakeCanvas()}},GAME_FONT:'sans-serif',reactionLayout:m.reactionLayout,reactionGeometry:m.reactionGeometry,placeReaction:m.placeReaction,reactionStretch:m.reactionStretch});

test('free bubbles aim only their tail or dots on either side and can drop them without reflow',()=>{
  for(const [id,forms] of Object.entries(m.REACTION_SHAPES))for(const vertical of [true,false]){
    for(const speech of [true,false])for(const link of [undefined,'次の行']){
      const shape=speech?forms.speech:forms.thought;
      const make=aim=>painter.reactionPainter(fakeCanvas(),[{},{}],id,speech,'テスト',20,35,317,
        painter.reactionLayers(),shape,undefined,m.REACTION_UI,7,{vertical,aim,link});
      const baseline=make().geometry;
      for(const right of [true,false]){
        const aim={right,x:right?380:-380,y:-180};
        const art=make(aim),g=art.geometry;
        assert.equal(g.tailSecond,!!link&&vertical!==right);
        if(speech){
          assert.equal(g.tail,id!=='memo');
          if(g.tail)assert.ok(g.tip<0);
        }else{
          assert.ok(g.dots.length);
          for(const d of g.dots)assert.equal(d.x>g.x,right);
        }
        const hidden=make({...aim,hidden:true});
        assert.equal(hidden.geometry.tail,false);
        assert.equal(hidden.geometry.dots.length,0);
        for(const a of [art,hidden]){
          assert.deepEqual(a.geometry.rows,baseline.rows);
          for(const key of ['x','y','scale','w','h'])assert.equal(a.geometry[key],baseline[key]);
          a.draw(a.duration);
        }
        if(link){
          const first=make({...aim,firstOnly:true});
          assert.equal(first.geometry.tailSecond,false);
          first.draw(200);
        }
      }
    }
  }
});

test('all skins keep the same columns, fit the HUD and render linked cries without a tail',()=>{
  const ui=m.REACTION_UI, view={...ui,right:580,bottom:395,boundary:292};
  for(const [id,forms] of Object.entries(m.REACTION_SHAPES)){
    const make=(format,shape=forms.cry)=>painter.reactionPainter(fakeCanvas(),[],id,true,'あいうえお！ あいうえお！ あいうえお！',20,190,317,painter.reactionLayers(),shape,view,ui,7,format);
    const rows=make({},forms.speech).geometry.rows;
    for(const cry of ['sharp','twitch','double','loose','lean','waist']){
      for(const vertical of [false,true]){
        const a=make({cry,vertical,link:'ああっ！'}),g=a.geometry;
        assert.deepEqual(g.rows,rows);
        assert.equal(g.dots.length,0);
        assert.equal(g.tail,false);
        assert.ok(a.placement.y+(g.y-(g.h+Math.abs(g.joinY)/2)*g.scale)*a.placement.scale>=87);
        for(const ms of [200,660,a.duration])a.draw(ms);
      }
    }
  }
});

test('extra dakuten stay attached at line breaks and use no vertical advance or half an em horizontally',()=>{
  const sample='ぉ゛お゛壊゛が';
  assert.equal(reactionCells(sample,true),4);
  assert.equal(reactionCells(sample,false),5.5);
  const fit=max=>m.reactionLayout(sample,20,max,()=>20);
  assert.equal(fit(110).width,110);
  assert.deepEqual(fit(110).rows,[sample]);
  for(let width=32;width<110;width++){
    const {rows}=fit(width);
    assert.equal(rows.join(''),sample);
    assert.ok(rows.every(s=>!s.startsWith('゛')));
  }
  for(const heavy of [false,true]){
    const c=fakeCanvas(),chars=[],marks=[],ys=[];
    c.translate=(x,y)=>{if(x===0&&Math.abs(y)>3)ys.push(y)};
    c.fillText=ch=>chars.push(ch);
    c.moveTo=c.lineTo=(x,y)=>marks.push([x,y,c.lineWidth/2]);
    write(c,[sample],20,'red',true,'sans-serif',heavy);
    assert.deepEqual(chars,['ぉ','お','壊','が']);
    assert.equal(ys.length,4);
    assert.ok(ys.every((y,i)=>Math.abs(y-(i-1.5)*20.7)<.001));
    assert.equal(marks.length,12);
    assert.ok(marks.every(([x,y,r])=>x-r>0&&x+r<=10&&y-r>=-10&&y+r<0));
  }
});

test('classic and comic horizontal text center half-width marks without remeasuring on each frame',()=>{
  for(const classic of [false,true]){
    const c=fakeCanvas(),runs=[],lines=['お゛お゛っ'];
    let measured=0;
    c.measureText=()=>{measured++;return {width:20}};
    c.fillText=(ch,x)=>runs.push([ch,x]);
    for(let i=0;i<2;i++)write(c,lines,20,'red',false,'sans-serif',false,classic);
    const expected=[['お',-30],['お',0],['っ',30]];
    assert.deepEqual(runs,[...expected,...expected]);
    assert.equal(measured,3);
  }
});

test('both widths of inline parentheses open and close vertically without rotating horizontal text',()=>{
  const c=fakeCanvas(), arcs=[], chars=[];
  c.bezierCurveTo=(_x,y)=>arcs.push(Math.sign(y));
  c.fillText=ch=>chars.push(ch);
  write(c,['あ（い）(う)'],20,'red',true,'sans-serif');
  assert.deepEqual(arcs,[-1,1,-1,1]);
  assert.equal(chars.join(''),'あいう');
  write(c,['あ（い）(う)'],20,'red',false,'sans-serif');
  assert.equal(chars.at(-1),'あ（い）(う)');
});

test('classic links share the exterior and never clip ornaments against adjoining rims, preserve both texts and attach the tail at the left lobe',()=>{
  const ui=m.REACTION_UI, view={...ui,speechFollow:0,right:580,bottom:395,boundary:292};
  for(const id of ['cloud','wing','milk','heart','honey','memo','pant','dizzy','pulse']){
    for(const vertical of [false,true])for(const speech of [false,true]){
      const c=fakeCanvas(), masks=[], layers=[], drawn=[];
      c.clip=(path,rule)=>{if(rule==='evenodd')masks.push(path)};
      c.drawImage=img=>drawn.push(img);
      const cache=painter.reactionLayers();
      const shape=m.REACTION_SHAPES[id][speech?'speech':'thought'];
      const a=painter.reactionPainter(c,[],id,speech,'前半',20,190,317,
        i=>{const layer=cache(i);layers[i]=layer.canvas;return layer},shape,view,ui,7,{vertical,link:'後半'});
      a.draw(580);
      assert.ok(drawn.includes(layers[1]));
      assert.equal(layers[3],undefined);
      drawn.length=0;
      a.draw(a.duration);
      assert.equal(masks.length,0,id);
      for(const index of [1,4])assert.ok(drawn.includes(layers[index]),id);
      for(const index of [0,2,3,5])assert.equal(layers[index],undefined,id);
      const g=a.geometry,p=a.placement;
      if(g.tail){
        const handle=shapeHandles(g).find(d=>d.label==='先端');
        assert.ok(Math.abs(handle.x*p.scale+p.x-p.tip.x)<.001,id);
        assert.ok(Math.abs(handle.y*p.scale+p.y-p.tip.y)<.001,id);
        assert.ok(handle.x-g.strokeWidth*g.scale>=p.clip-.001,id);
      }
      a.draw(a.duration,85);
    }
  }
});

test('lean cries have one non-crossing rim and tuck only the right horn under an upper lobe',()=>{
  const source=fs.readFileSync('src/ui/reactionComic.mjs','utf8').replace(/export function/g,'function');
  const {comicOutline,hasUpperLobe}=new Function('Path2D',source+';return {comicOutline,hasUpperLobe}')(class {
    points=[];
    moveTo(){} bezierCurveTo(){} closePath(){}
    quadraticCurveTo(x,y){this.points.push([x,y]);}
  });
  for(const vertical of [true,false]){
    const [w,h]=vertical?[56,165]:[170,44];
    const cases=new Set();
    for(let seed=0;seed<90;seed++){
      const path=comicOutline(4,w,h,seed,vertical);
      const pts=path.points;
      assert.ok(pts.length>100);
      const crest=pts.filter(([x,y])=>x<0&&y>1.159*h).map(([x])=>x);
      if(crest.length)assert.ok(Math.max(...crest)-Math.min(...crest)<5,'flat bottom edge at seed '+seed);
      const bottom=pts.some(([x,y])=>x<0&&y>0&&Math.hypot(x/w,y/h)>1.29);
      cases.add([hasUpperLobe(path),bottom].join());
      pts.forEach(([x,y],j)=>{
        const [a,b]=pts[(j+1)%pts.length];
        assert.ok(x*b>y*a && Math.abs(x)<=w*1.16 && Math.abs(y)<=h*1.16);
      });
      if(!seed)assert.deepEqual(comicOutline(4,w,h,seed,vertical).points,pts);
    }
    for(const mode of ['true,true','true,false','false,true'])assert.ok(cases.has(mode));
    assert.equal(comicOutline(4,w,h,42,vertical,false).points.length,0);
  }
  let location;
  const roots=[];
  const getContext=()=>{
    const ctx=fakeCanvas();
    ctx.translate=(...xy)=>{location=xy};
    return ctx;
  };
  const art=standalone('reactionArt',{document:{createElement:()=>({getContext})},
    Path2D:class {constructor(d){if(d?.startsWith('M-18 1Q14'))roots.push(location);return fakeCanvas()}},
    GAME_FONT:'sans-serif',reactionLayout:m.reactionLayout,reactionGeometry:m.reactionGeometry,placeReaction:m.placeReaction,reactionStretch:m.reactionStretch});
  for(const seed of [42,43,44]){
    roots.length=0;
    const a=art.reactionPainter(fakeCanvas(),[],'wing',true,'前半',20,190,317,art.reactionLayers(),{},undefined,{},seed,{vertical:true,cry:'lean'});
    a.draw(a.duration);
    const g=a.geometry;
    assert.deepEqual(roots[0],[g.a*.61,-g.b*.63]);
    assert.equal(roots[1][1],roots[0][1]);
    assert.equal(roots[1][0]<roots[0][0],seed!==43);
  }
});

test('rim echoes move on cached arcs underneath the joined body, then settle',()=>{
  for(const vertical of [true,false])for(const [id,ink] of [['bleed','#fffdefad'],['gasp','#712e50aa']]){
    const ctx=fakeCanvas();
    let strokes=[],offset;
    ctx.translate=(...xy)=>{offset=xy};
    ctx.stroke=path=>strokes.push({path,offset,color:ctx.strokeStyle});
    const art=painter.reactionPainter(ctx,[],id,true,'前半',20,190,317,painter.reactionLayers(),{edge:'#123456'},undefined,{},42,{vertical,cry:'lean',link:'後半'});
    const marks=ms=>{
      strokes=[];
      art.draw(ms);
      const echoes=strokes.filter(s=>s.color===ink);
      assert.ok(echoes.length>10);
      assert.ok(strokes.indexOf(echoes.at(-1))<strokes.findIndex(s=>s.color==='#123456'));
      return echoes;
    };
    const a=marks(1000),b=marks(1050);
    assert.equal(a.length,b.length);
    assert.ok(a.every((s,j)=>s.path===b[j].path));
    assert.notDeepEqual(a[0].offset,b[0].offset);
    assert.deepEqual(marks(art.duration).map(s=>s.offset),marks(art.duration+100).map(s=>s.offset));
  }
});

test('linked wings keep only the outer horns and one wing, pulse keeps two traces',()=>{
  const marks=[];
  const art=standalone('reactionArt',{document:{createElement:()=>({getContext:fakeCanvas})},
    Path2D:class {constructor(d){if(typeof d==='string')marks.push(d);return fakeCanvas()}},
    GAME_FONT:'sans-serif',reactionLayout:m.reactionLayout,reactionGeometry:m.reactionGeometry,placeReaction:m.placeReaction,reactionStretch:m.reactionStretch});
  for(const vertical of [false,true]){
    marks.length=0;
    for(const id of ['wing','pulse']){
      const a=art.reactionPainter(fakeCanvas(),[],id,true,'前半',20,190,317,art.reactionLayers(),{},undefined,{},7,{vertical,link:'後半'});
      a.draw(a.duration);
    }
    const count=prefix=>marks.filter(p=>p.startsWith(prefix)).length;
    assert.equal(count('M-18 1Q14'),2);
    assert.equal(count('M-6 0Q20'),1);
    assert.equal(count('M-54 0H-25'),4); // two strokes per ECG
  }
});

test('the shape editor uses the game painter for both the guide and portrait, including edits',()=>{
  const art={...painter,images:[]}, ui=m.REACTION_UI;
  const view={...ui,right:580,bottom:440,boundary:285,mouth:{x:150,y:150}};
  for(const [style,settings] of Object.entries(m.REACTION_SHAPES))for(const mode of ['speech','thought']){
    const shape={...settings[mode],width:5};
    for(const frame of [undefined,view]){
      const a=shapePreview(art,fakeCanvas(),art.reactionLayers(),style,mode,'短文',ui,shape,580,frame);
      assert.equal(a.geometry.width,5);
      assert.equal(a.geometry.speech,mode==='speech');
      assert.equal(!!a.placement,!!frame);
      for(const t of [1,300,650,980,a.duration])a.draw(t);
    }
  }
});

test('ornaments vary between appearances, stay stable on redraw and point inward horizontally',()=>{
  const decor=standalone('reactionDecor',{document:{createElement:()=>({getContext:fakeCanvas})},
    Path2D:class {
      moveTo(x,y){this.tip=[x,y]}
      bezierCurveTo(){} quadraticCurveTo(){} closePath(){}
    }});
  const points=seed=>decor.charms({},95,45,seed,18);
  assert.notDeepEqual(points(1),points(2));
  for(let seed=0;seed<64;seed++){
    const items=points(seed);
    assert.deepEqual(items,points(seed));
    assert.ok(items.length>=2 && items.length<=3);
    for(const d of items){
      const [x,y]=d.p.tip;
      const tip=x*Math.cos(d.angle)-y*Math.sin(d.angle);
      assert.ok(d.x*d.mirror*tip<=0);
    }
  }
});

test('comic placement probes defer outline sampling and a dense burst generates paper grain once',()=>{
  let probes=0,grainStrokes=0;
  const document={createElement:()=>({getContext(){
    const c=fakeCanvas(),inside=c.isPointInPath;
    c.isPointInPath=(...args)=>{probes++;return inside(...args)};
    c.fillRect=()=>{grainStrokes++};
    return c;
  }})};
  const art=standalone('reactionArt',{document,Path2D:class {constructor(){return fakeCanvas()}},
    GAME_FONT:'sans-serif',reactionLayout:m.reactionLayout,reactionGeometry:m.reactionGeometry});
  const cues=Array.from({length:12},(_,i)=>art.reactionPainter(fakeCanvas(),[],'overload',true,
    'a'.repeat(i+1),20,35,317,art.reactionLayers(),{transparency:15},undefined,{},i,{vertical:true}));
  assert.equal(probes,0);
  for(const cue of cues)cue.draw(300);
  assert.ok(probes>0);
  assert.ok(grainStrokes>0 && grainStrokes<20000);
  const count=grainStrokes;
  for(const cue of cues)cue.draw(340);
  assert.equal(grainStrokes,count);
});
test('drawing a translucent frame keeps text independent, including fatigue designs',()=>{
  for(const style of Object.keys(m.REACTION_SHAPES))for(const speech of [false,true]){
    for(const [transparency,textTransparency,expected] of [[80,0,[.2,1]],[100,25,[.75]],[60,100,[.4]]]){
      const c=fakeCanvas(), layers=[];
      const stack=[];c.globalAlpha=1;
      c.save=()=>stack.push(c.globalAlpha);
      c.restore=()=>{c.globalAlpha=stack.pop()??1};
      // The nine procedural skins paint glyphs directly, classic skins use cached text.
      c.fillText=()=>{if(!layers.includes(c.globalAlpha)&&c.globalAlpha===(100-textTransparency)/100)layers.push(c.globalAlpha)};
      c.drawImage=()=>layers.push(c.globalAlpha);
      const art=painter.reactionPainter(c,[],style,speech,'例',20,160,380,painter.reactionLayers(),{transparency,textTransparency});
      art.draw(art.duration);
      assert.deepEqual(layers.filter(x=>x>Number.EPSILON),expected,style);
    }
  }
});
test('bubble transparency inherits independently and accepts explicit zero for any style',()=>{
  const common={thoughtTransparency:20,speechTransparency:65};
  for(const forms of Object.values(m.REACTION_SHAPES))for(const speech of [true,false]){
    const shape=forms[speech?'speech':'thought'];
    assert.equal(m.reactionAlpha(speech,shape,common),speech ? .35 : .8);
    assert.equal(m.reactionAlpha(speech,{...shape,transparency:0},common),1);
    assert.equal(m.reactionAlpha(speech,{...shape,transparency:100},common),0);
    assert.equal(m.reactionAlpha(speech,{...shape,transparency:52},common),.48);
    assert.equal(m.reactionAlpha(speech,shape,common,true),1);
    const settings={...common,speechTextTransparency:70,thoughtTextTransparency:40};
    assert.equal(m.reactionAlpha(speech,shape,settings,true),speech ? .3 :.6);
    assert.equal(m.reactionAlpha(speech,{...shape,textTransparency:0},settings,true),1);
  }
  assert.equal(m.reactionAlpha(false),1);
  assert.equal(m.reactionAlpha(true,{transparency:125}),0);
});

test('heart tail joins the lower lobe tangentially without crossing its top edge',()=>{
  const curves=[];
  const art=standalone('reactionArt',{document:{createElement:()=>({getContext:fakeCanvas})},
    Path2D:class {constructor(){const p=fakeCanvas();p.bezierCurveTo=(...args)=>curves.push(args);return p;}},
    GAME_FONT:'sans-serif',reactionLayout:m.reactionLayout,reactionGeometry:m.reactionGeometry,
    placeReaction:m.placeReaction,reactionStretch:m.reactionStretch});
  const layers=art.reactionLayers();
  function atX(x0,y0,[x1,y1,x2,y2,x3,y3],x){
    const cubic=(a,b,c,d,t,u=1-t)=>a*u**3+3*b*t*u**2+3*c*t**2*u+d*t**3;
    let lo=0,hi=1;
    for(let k=0;k<28;k++){
      const t=(lo+hi)/2;
      if((cubic(x0,x1,x2,x3,t)<x)===(x0<x3))lo=t;else hi=t;
    }
    return cubic(y0,y1,y2,y3,(lo+hi)/2);
  }
  for(const tip of [-39,-12,0,9,39])for(const length of [12,32,60])for(const curve of [-8,0,8]){
    for(const mouth of [undefined,{x:200,y:30},{x:240,y:490}]){
      const view={left:258,right:580,bottom:400,touchGap:0,boundary:290,speechFollow:100,mouth};
      const a=art.reactionPainter(fakeCanvas(),[{},{}],'heart',true,'例',20,190,317,layers,
        {...m.REACTION_SHAPES.heart.speech,tip,length,curve},view);
      curves.length=0;a.draw(a.duration);
      const {w,upper,lower}=a.geometry;
      const [,top,bottom,lobe]=curves;
      const dx=-w-bottom[2],dy=lower-bottom[3];
      assert.ok(dx>0&&dy>0);
      assert.ok(Math.abs(dx*(lobe[1]-lower)-dy*(lobe[0]+w))<1e-6);
      for(let k=1;k<40;k++){
        const x=-w-a.geometry.length*k/40;
        assert.ok(atX(-w,upper,top,x)<atX(top[4],top[5],bottom,x));
      }
    }
  }
});

test('shape controls keep original line breaks, live hit areas and finite geometry in all styles',()=>{
  const layers=painter.reactionLayers();
  assert.equal(Object.keys(m.REACTION_SHAPES).length,18);
  for(const [id,forms] of Object.entries(m.REACTION_SHAPES))for(const speech of [true,false]){
    for(const text of ['……？','ああああああ ううううううううう','長い文章の例です。 半角スペースで改行を 調整している例です。']){
      const make=shape=>painter.reactionPainter(fakeCanvas(),[{},{}],id,speech,text,20,190,317,layers,shape);
      const baseline=make().geometry;
      const edits=[forms[speech?'speech':'thought'],{width:200,height:-100,textX:-3,textY:4,curve:55,upper:33,lower:-5},
        {outline:'cloud',lobes:8},
        {outline:'heart',length:100,tip:-80,dots:[{x:51,y:-19,radius:6}]},
        {outline:'round',cornerX:0,cornerY:100,length:45,tip:100,dots:[]}];
      for(const shape of edits){
        const art=make(shape),g=art.geometry;
        assert.deepEqual(g.rows,baseline.rows);
        assert.ok(g.upper<g.lower&&g.length+g.w<235);
        const handles=shapeHandles(g);
        assert.ok(handles.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
        assert.equal(handles.some(p=>p.label==='先端'),g.tail);
        assert.equal(projectedAxis(g,'width',g.width),handles[0].x);
        assert.equal(projectedAxis(g,'height',g.height),handles[1].y);
        for(const [key,[min,max]] of Object.entries(g.ranges))assert.ok(min<=g[key]&&g[key]<=max,key);
        if(!speech)for(const d of shape.dots??[])assert.ok(art.contains(d.x,g.y+d.y));
        art.draw(100);art.draw(art.duration);art.draw(art.duration,80);
      }
    }
  }
});

test('thought ornaments do not push the first two bodies away from the middle dot',()=>{
  const layers=painter.reactionLayers();
  const dots=[{x:45,y:15,radius:6.4},{x:66,y:5,radius:10.5}];
  for(const id of Object.keys(m.REACTION_SHAPES))for(const speech of [false,true]){
    const ctx=fakeCanvas();
    let bodyX;
    ctx.translate=x=>{bodyX=x;};
    const align=!speech&&(id==='cloud'||id==='wing');
    const make=shape=>painter.reactionPainter(ctx,[{},{}],id,speech,'短文',20,190,317,layers,shape);
    const art=make({dots}), g=art.geometry;
    const expected=90+(align?g.w-5:g.half)*g.scale;
    assert.equal(g.x,expected,id);
    assert.deepEqual(g.dots.map(d=>d.x),[45,66]);
    if(!align)continue;
    art.draw(art.duration);
    assert.equal(bodyX,g.x);
    assert.equal(shapeHandles(g).find(p=>p.label==='丸 2 の中心').x,66);
    const closest=make({dots:[dots[0],{...dots[1],x:100}]}).geometry;
    assert.equal(closest.x,g.x);
    assert.ok(closest.dots[1].x+closest.dots[1].radius>=closest.x-closest.w);
    const bare=make({dots:[]}).geometry;
    assert.equal(bare.x,90+bare.half*bare.scale);
  }
});

test('touch guard uses the outermost configured circle, not the head silhouette',()=>{
  const placement={epPoints:{M:{x:.4,y:.3},B:{x:1,y:0},B1:{x:.2,y:.3},B2:{x:.8,y:.4}},sigilPoint:{x:.85,y:.65}};
  const world=p=>({x:p.x*300,y:p.y*500});
  const circles=m.touchCircles(placement,world);
  assert.deepEqual(circles.map(c=>c.bOrigin??c.target),['sigil','M','B1','B2']);
  const edge=m.touchRight(circles,{B:34,sigil:17,M:17});
  assert.equal(edge,274);
  const fit=m.reactionPlacement(258,580,edge);
  assert.ok(fit.x>edge&&fit.x+fit.width*fit.scale<=580);
  assert.equal(m.reactionPlacement(258,580,0).scale,1);
  // Succubus_prologue_Aftershocksgte3_1. The head image extends to x≈356.
  const points=m.touchCircles({epPoints:{M:{x:.7378,y:.2494},B1:{x:.6899,y:.4194},B2:{x:.5485,y:.4218}}},
    p=>({x:148.2+(p.x-.5)*1064*670/1714,y:p.y*670}));
  const boundary=m.touchRight(points,{M:17,B:34});
  assert.ok(Math.abs(boundary-264.105)<.001);
  assert.equal(m.resolvePortraitTouch({x:355,y:0},points,{M:17,B:34},true).target,'head');
  for(const speech of [true,false])for(const gap of [-24,0,9]){
    const view={...m.REACTION_UI,right:580,bottom:370,left:300,boundary,touchGap:gap};
    const {placement:p,geometry:g}=painter.reactionPainter(fakeCanvas(),[{},{}],'milk',speech,'短文',20,190,317,painter.reactionLayers(),{},view);
    const mark=speech?p.tip.x-g.strokeWidth*p.scale:p.x+(g.dots[0].x-g.dots[0].radius-g.dotStroke/2)*p.scale;
    assert.ok(Math.abs(mark-boundary-gap)<.001);
    assert.ok(p.x+p.clip*p.scale<=mark+.001);
  }
});

test('common lengths, individual overrides and right edge work independently',()=>{
  const view={...m.REACTION_UI,right:580,bottom:370,boundary:330,touchGap:0,thoughtFollow:0,speechFollow:0};
  const make=(speech,settings={},shape={},line='あいうえお かきくけこ さしすせそ たちつてと なにぬねの')=>
    painter.reactionPainter(fakeCanvas(),[{},{}],'milk',speech,line,20,190,317,painter.reactionLayers(),shape,{...view,...settings});
  const lengths={thoughtLength:120,bodyToMiddle:20,middleToSmall:25,speechLength:44};
  assert.deepEqual(make(false,lengths).geometry.dots.map(d=>d.x),[36,66]);
  assert.equal(make(true,lengths).geometry.length,make(true,{speechLength:34}).geometry.length+10);
  assert.equal(make(true,lengths,{length:29}).geometry.length,29);
  assert.equal(make(false,lengths,{dots:[{x:50,y:2,radius:4}]}).geometry.dots[0].x,50);
  const slot=m.enemySlot(3,0), scale=m.enemyDisplayScale(230,m.enemyBottomLift(3));
  const enemyLeft=m.enemyRestLeft(slot.x,{x:-.005*230*scale,width:114/200*230*scale});
  assert.ok(Math.abs(enemyLeft-629.68)<1e-6);
  for(const speech of [true,false]){
    const normal={enemyLeft,enemyLimit:false},extended={enemyLeft,enemyLimit:true};
    const before=make(speech,normal),after=make(speech,extended);
    assert.ok(after.placement.scale>before.placement.scale);
    assert.deepEqual(before.geometry.rows,after.geometry.rows);
    assert.equal(before.placement.edge,after.placement.edge);
    assert.equal(make(speech,{enemyLimit:true}).placement.limit,580);
    const short=v=>make(speech,{...v,boundary:210},{},'例').placement;
    for(const k of ['x','y','edge','scale','font'])assert.equal(short(normal)[k],short(extended)[k]);
  }
});

test('gap is measured at the first visible mark and does not shrink a short line unnecessarily',()=>{
  const view={...m.REACTION_UI,right:580,bottom:370,boundary:285,touchGap:6};
  for(const speech of [false,true]){
    const art=painter.reactionPainter(fakeCanvas(),[{},{}],'milk',speech,'短文',20,190,317,painter.reactionLayers(),{},view);
    const {placement:p,geometry:g}=art;
    assert.equal(p.edge,291);
    assert.equal(p.scale,1);
    assert.equal(p.font,20);
    assert.ok(p.x<285);
    const edge=speech?p.tip.x-3:p.x+g.dots[0].x-g.dots[0].radius-g.dotStroke/2;
    assert.ok(Math.abs(edge-p.edge)<.001);
    art.draw(art.duration);
  }
});

test('M tracking follows the displayed ray after scaling and respects separate defaults and overrides',()=>{
  const layers=painter.reactionLayers();
  const view={...m.REACTION_UI,right:580,bottom:370,boundary:300,touchGap:8,mouth:{x:140,y:130},speechFollow:100,thoughtFollow:100};
  for(const [id,forms] of Object.entries(m.REACTION_SHAPES))for(const speech of [false,true]){
    const shape={...forms[speech?'speech':'thought']};delete shape.follow;
    // User overrides are legitimate. Check common defaults with the override removed.
    const make=(input,v=view)=>painter.reactionPainter(fakeCanvas(),[{},{}],id,speech,'あいうえお かきくけこ さしすせそ たちつてと なにぬねの',20,190,317,layers,input,v);
    const base=make({...shape,follow:0}), mid=make({...shape,follow:50}), full=make(shape);
    const {geometry:g,placement:p}=full;
    assert.deepEqual(g.rows,base.geometry.rows);
    assert.equal(base.placement.follow,0);
    assert.equal(make(shape,{...view,mouth:undefined}).placement.follow,0);
    assert.equal(make(shape,{...view,speechFollow:0}).placement.follow,speech?0:100);
    if(speech&&!g.tail){assert.equal(p.follow,0);continue;}
    const check=point=>{
      const dx=view.mouth.x-p.root.x,dy=view.mouth.y-p.root.y;
      const error=Math.abs(dx*(point.y-p.root.y)-dy*(point.x-p.root.x))/Math.hypot(dx,dy);
      assert.ok(point.x<p.root.x&&error<0.02,id+' '+error);
    };
    if(speech){
      check(p.tip);
      assert.ok(g.tip<mid.geometry.tip&&mid.geometry.tip<base.geometry.tip);
      full.draw(full.duration);
      assert.ok(full.contains((p.tip.x-p.x)/p.scale,(p.tip.y-p.y)/p.scale));
    }else{
      g.dots.forEach((d,i)=>{
        check({x:p.x+d.x*p.scale,y:p.y+(g.y+d.y)*p.scale});
        assert.ok(d.y<mid.geometry.dots[i].y&&mid.geometry.dots[i].y<base.geometry.dots[i].y);
      });
    }
    full.draw(full.duration);
  }
});

test('saving a variant leaves the other source and comments untouched',()=>{
  const source='{ cloud: { thought: {}, /* keep */ speech: {} } }';
  const entry=(key,start)=>({key,node:{start:10+start,end:12+start}});
  const root={source,start:10,entries:[{key:'cloud',node:{entries:[entry('thought',source.indexOf('{}')),entry('speech',source.lastIndexOf('{}'))]}}]};
  assert.equal(shapeSource(root,{'cloud/thought':{width:-4}}),source.replace('{}','{ width: -4 }'));
  assert.equal(shapeSource(root,{'cloud/thought':{follow:0}}),source.replace('{}','{ follow: 0 }'));
});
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
test('paint past the card guide without shifting the body or its idle click area',()=>{
  for(const renderScale of [1,1.5])for(const vertical of [true,false]){
    const ui={...m.REACTION_UI,verticalJa:vertical};
    const {BattleReactions}=standalone('battleReactions',{...painter,ui,REACTION_SHAPES:m.REACTION_SHAPES,renderScale,
      cardHoverPose:()=>({y:512,scale:1.5}),ignorePortraitHoverOcclusion:x=>x,onPrimaryClick:()=>{}});
    const ctx=fakeCanvas(),image={setOrigin(x,y){this.origin=[x,y];return this},setScale(){return this},
      setDepth(){return this},setVisible(){return this},setInteractive(_,hit){this.hit=hit}};
    let size,shift,clear;
    ctx.translate=(x,y)=>{shift??=[x,y]};
    ctx.clearRect=(...args)=>{clear=args};
    const scene={textures:{get:()=>({getSourceImage:()=>({})}),createCanvas:(_,w,h)=>{
      size=[w,h];return {context:ctx,refresh(){}};
    }},add:{image:()=>image},events:{once(){}}};
    const line={bubble:'milk',speech:true,text:'あいうえお かきくけこ'};
    const r=new BattleReactions(scene,200,580,()=>line,()=>({options:[line]}));
    const tick=ms=>r.update(ms,true,undefined,undefined,false,true,0);
    tick(ui.idleMs);tick(600);
    const g=r.art.geometry;
    const [w,h]=size.map(x=>x/renderScale);
    assert.deepEqual(clear,[0,0,w,h]);
    assert.ok(Math.abs(shift[0]-image.origin[0]*w)<1e-9);
    assert.ok(Math.abs(shift[1]+g.stageHeight-image.origin[1]*h)<1e-9);
    assert.ok(h-shift[1]-g.stageHeight>=90);
    const hit=(x,y)=>image.hit(null,(x+shift[0])*renderScale,(y+shift[1])*renderScale);
    assert.ok(hit(g.x,g.y));
    assert.ok(!hit(g.x,g.stageHeight+50));
  }
});

test('transparent skins composite the whole margin in short, vertical and linked layouts',()=>{
  const ctx=fakeCanvas(),layers=painter.reactionLayers();
  let blit;
  ctx.drawImage=(_, ...args)=>{blit=args};
  for(const format of [{vertical:true,cry:'lean'},{},{vertical:true,link:'後半'}]){
    blit=undefined;
    const a=painter.reactionPainter(ctx,[],'splash',true,'前半',20,190,317,layers,{transparency:35},undefined,{},42,format);
    a.draw(700);
    const [x,y,w,h]=blit;
    assert.ok(x<0&&y<0&&x+w>412&&y+h>=a.geometry.stageHeight+90);
  }
});

test('hover waits, idle changes by timer or click, touch stays once, then card overrides',()=>{
  const ui={...m.REACTION_UI,speechTransparency:35,thoughtTransparency:100,thoughtTextTransparency:100};
  const {BattleReactions}=standalone('battleReactions',{...painter,reactionAlpha:m.reactionAlpha,ui,REACTION_SHAPES:m.REACTION_SHAPES,reactionPlacement:m.reactionPlacement,renderScale:1.5,
    defeatFadeMs:m.defeatFadeMs,defeatReactionAlpha:m.defeatReactionAlpha,peakHandoffMs:m.peakHandoffMs,
    cardHoverPose:()=>({y:512,scale:1.5}),ignorePortraitHoverOcclusion:x=>x,onPrimaryClick:(x,f)=>x.click=f});
  let draws=0;
  const image={setOrigin(){return this},setScale(){return this},setDepth(){return this},
    setVisible(v){this.visible=v;return this},setInteractive(){}};
  const scene={textures:{get:()=>({getSourceImage:()=>({})}),createCanvas:()=>({context:fakeCanvas(),refresh(){draws++}})},
    add:{image:()=>image},events:{once(){}}};
  const picks=[],line={text:'例',bubble:'cloud',speech:true};
  const pool={options:[line,{...line,text:'別'}],rest:false};
  const r=new BattleReactions(scene,200,580,t=>{picks.push(t);return line},()=>pool);
  const next=r.idleDraw.next.bind(r.idleDraw);
  r.idleDraw.next=options=>{picks.push('idle');return next(options)};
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
  assert.equal(image.alpha,1);assert.equal(r.art.geometry.bodyAlpha,.65);assert.equal(r.art.geometry.textAlpha,1);
  r.touch({...line,speech:false});tick(500);
  assert.equal(image.alpha,0);assert.equal(image.visible,false);assert.equal(draws,2);
  r.touch(line);tick(500);
  assert.equal(image.alpha,1);assert.equal(r.art.geometry.bodyAlpha,.65);assert.equal(r.art.geometry.textAlpha,1);assert.equal(image.visible,true);
  r.touch({...line,text:'次'});tick(500);
  assert.equal(r.line.text,'次');
  assert.equal(r.line.link,undefined);
  assert.equal(r.art.geometry.second,undefined);
  r.touch({...line,text:'最後'});tick(500);
  assert.equal(r.line.text,'最後');
  assert.equal(r.line.link,undefined);
  r.touch({...line,link:'続き'});tick(800);
  assert.deepEqual(r.art.geometry.second,['続き']);
  r.touch({...line,bubble:'wing'});assert.equal(r.line.link,undefined);
  const during=ms=>r.update(ms,false,card,undefined,true,false,up);
  tick(500);r.fadeOrdinary();during(80);
  assert.equal(r.peakReadTimeLeft,0);
  assert.equal(image.alpha,.5);assert.equal(image.visible,true);
  during(80);assert.equal(image.visible,false);
  r.touch(line);tick(500);
  r.peak({...line,text:'直前'});r.fadeOrdinary();
  r.peak({...line,text:'無言',bubble:'dizzy'});r.touch(line);
  assert.equal(r.peakReadTimeLeft,160+640*2);
  during(80);assert.equal(image.alpha,.5);during(80);
  during(450);assert.equal(r.line.text,'直前');assert.equal(image.alpha,1);
  during(190);assert.equal(r.line.text,'無言');
  assert.equal(r.peakReadTimeLeft,640);
  during(ui.touchMs);during(500);assert.equal(image.visible,false);
  assert.equal(r.peakReadTimeLeft,0);
  pool.rest=true;
  tick(1,undefined,false,false);tick(15000);assert.equal(r.trigger,'idle');
  tick(5000);const first=r.line.text;
  image.click({upTime:++up});assert.notEqual(r.line.text,first);
  tick(14999);assert.equal(r.trigger,'idle');
  tick(1);assert.equal(r.trigger,undefined);
  tick(14999);assert.equal(r.trigger,undefined);
  tick(1);assert.equal(r.trigger,'idle');
  pool.options=[r.line];
  const n=picks.length;
  image.click({upTime:++up});tick(15000);tick(15000);
  assert.equal(picks.length,n);
  assert.equal(r.trigger,undefined);
});

test('idle draws exhaust the pool and avoid recent text after changing conditions',()=>{
  const draw=new IdleDraw(), lines=['a','b','c','d'].map(text=>({text}));
  const cycle=()=>lines.map(()=>draw.next(lines,()=>0).text);
  const a=cycle(),b=cycle();
  assert.equal(new Set(a).size,4);
  assert.equal(new Set(b).size,4);
  assert.notEqual(a.at(-1),b[0]);
  const changed=lines.filter(line=>line.text!==b[0]);
  assert.ok(!b.slice(-2).includes(draw.next(changed,()=>0).text));
});

test('stored EP overrides generic self-only pools on both rub cards and Edging',()=>{
 for(const id of ['rubOne','rubOneOut','edging']){
  const ctx=setup(id);
  assert.equal(options(ctx,{heldAmount:1}).length,3);
  ctx.player.addStatus('EdgingAddiction1');
  const pool=options(ctx,{heldAmount:1});
  assert.equal(pool.length,2);
  assert.ok(pool.every(r=>r.bubble==='heart'&&!r.speech));
  ctx.player.addStatus('MultipleOrgasmsTorture');
  assert.equal(options(ctx,{heldAmount:1}).length,3);
 }
});

test('portrait hover joins existing V/A contact pools but never the generic pool',()=>{
  const c=setup(), other=setup().selectedEnemy;
  c.enemies.push(other);
  const optionsNow=()=>options(c,{event:'portrait'});
  assert.ok(optionsNow().every(r=>r.bubble==='cloud'));
  other.addStatus('IntrudedA');
  assert.equal(optionsNow().length,5);
  assert.ok(optionsNow().every(r=>r.bubble==='pant'));
  c.selectedEnemy.addStatus('InsertV');
  assert.equal(optionsNow().length,10);
  assert.ok(optionsNow().every(r=>['milk','pant'].includes(r.bubble)));
  c.selectedEnemy.addStatus('InsertM');
  assert.equal(optionsNow().length,2);
});
