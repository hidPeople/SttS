import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {here, dataset, dedicated,stateNames, read} from './data.mjs';
import {reactionStyles,cryNames} from '../data-editor/public/reaction-labels.js';

const {outputFiles:[compiled]}=await build({
  absWorkingDir:fileURLToPath(here),stdin:{resolveDir:fileURLToPath(here),contents:"export * from './tools/reaction-lab/rules.mjs';export * from './tools/reaction-lab/study.mjs';export * from './tools/reaction-lab/simulation.mjs'"},define:{__PLAYER_STATES__:JSON.stringify(stateNames())},bundle:true,format:'esm',write:false
});
const {candidates,drawPool,player,gamePatch,importPatch,preset,valid,features,fields,classify,assignLevel,loadPlans,matches,placementLevel,sequence,breakdown,paletteOrder}=await import('data:text/javascript;base64,'+Buffer.from(compiled.contents).toString('base64'));
const rows=dataset();
const cry={...cryNames,normal:'通常'};
const score=plan=>rows.filter(r=>classify(plan,features(r)).cry===r.review).length;
test('review matches all individual definitions and their event conditions',()=>{
  const rows=dataset().filter(r=>r.review);
  assert.deepEqual(['被快感','初回絶頂','連続絶頂'].map(e=>rows.filter(r=>r.event===e).length),[173,20,90]);
  assert.deepEqual(['normal','sharp','twitch','double','loose','waist','lean'].map(c=>rows.filter(r=>r.review===c).length),[27,40,31,14,63,53,55]);
  assert.equal(rows.filter(r=>features(r).mode==='思考').length,153);
  assert.equal(rows.filter(r=>r.limited).length,14);
  assert.equal(rows.filter(r=>r.flash===0).length,24);
  assert.equal(rows.filter(r=>r.gag).length,130);
  assert.ok(rows.every(r=>features(r).level>=1&&features(r).level<=7));
});
test('review and old line numbers never enter the classifier',()=>{
  for(const k of [0,1,2]){
    const p=preset(k);
    for(const row of rows){
      const f=features(row),v=classify(p,f);
      assert.deepEqual(v,classify(p,features({...row,review:null,id:1,row:2})));
      assert.ok(reactionStyles[v.bubble]&&cry[v.cry]);
      if(f.mode==='思考')assert.ok(!['sharp','double','twitch'].includes(v.cry));
    }
    console.log(p.name,score(p),'/',rows.length);
  }
  assert.ok(score(preset())>score(preset(2))&&score(preset(2))>score(preset(1)));
});
test('rules respect order, combined tests, word alternatives and on/off',()=>{
  const p=preset(1),f=features(rows[0]);
  p.contour.unshift({enabled:true,when:[['mode','=','思考'],['contains','=','見本、'+f.contains.slice(0,3)]],out:'lean'});
  assert.equal(classify(p,f).cry,'lean');
  p.contour[0].enabled=false;
  assert.notEqual(classify(p,f).cry,'lean');
  assert.ok(!matches(f,['contains','=','']));
  assert.ok(!matches(f,['flash','<=',1]));
  assert.ok(!matches(f,['band','!=',1]));
});
test('style rules respect per-event adoption, levels, disabled and empty selections',()=>{
  const p=preset(),f=features(rows[0],'満身創痍');
  p.style.unshift({name:'満身創痍',enabled:true,out:'pulse',when:[['scenario','=','満身創痍']]});
  assert.equal(classify(p,f).bubble,'pulse');
  p.peak=p.peak.filter(k=>k!=='pulse');
  assert.notEqual(classify(p,f).bubble,'pulse');
  assert.equal(classify(p,features(rows.find(r=>r.event==='被快感'),'満身創痍')).bubble,'pulse');
  p.peak=[];assert.equal(classify(p,f).bubble,null);
  p.peak=['milk'];p.levels.peak[placementLevel(f)-1]=['milk'];assert.equal(classify(p,f).bubble,'milk');
  p.peak=[];assert.equal(classify(p,f).bubble,null);
  p.peak=['milk'];assert.equal(classify(p,f).bubble,'milk');
});
test('levels allow many-to-many assignment, safe copies, moves and independent events',()=>{
  const p=preset(1),f=features(rows[0]);
  const ep=structuredClone(p.levels.ep);
  p.levels.peak=Array.from({length:5},()=>[]);
  const idx=placementLevel(f)-1;
  assert.equal(classify(p,f).bubble,null);
  assert.ok(assignLevel(p,'peak','heart',idx));
  assert.ok(assignLevel(p,'peak','honey',idx));
  assert.ok(assignLevel(p,'peak','heart',4));
  assert.deepEqual(classify(p,f).pool,['heart','honey']);
  assert.equal(assignLevel(p,'peak','heart',4,idx),false);
  assert.deepEqual(classify(p,f).pool,['heart','honey']);
  assert.ok(assignLevel(p,'peak','honey',4,idx));
  assert.deepEqual(classify(p,f).pool,['heart']);
  assert.deepEqual(classify(p,{...f,level:7}).pool,['heart','honey']);
  assert.deepEqual(p.levels.ep,ep);
  const saved={plans:[p,preset()],index:0,other:1,scene:'追加なし'};
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(saved)),reactionStyles,cry),saved);
  p.levels.peak[4].push('heart');
  assert.equal(loadPlans(saved,reactionStyles,cry),null);
});
test('thresholds use the adjacent candidate pool, including the outermost levels',()=>{
  const p=preset(1);
  p.levels.ep=[[],['milk'],[],['heart','honey'],[],[],['pulse']];
  const pick=(level,draw=.75)=>classify(p,features({...rows[0],event:'被快感',band:level}),draw);
  const sources=()=>p.levels.ep.map((_,i)=>pick(i+1).source);
  p.bounds.ep.fill('<=');
  assert.deepEqual(sources(),[2,2,4,4,7,7,7]);
  assert.equal(pick(3,0).bubble,'heart');
  assert.equal(pick(3).bubble,'honey');
  p.bounds.ep.fill('>=');
  assert.deepEqual(sources(),[2,2,2,4,4,4,7]);
  p.bounds.ep[3]='<=';
  assert.deepEqual(sources(),[2,2,2,4,4,7,7]);
  p.ep=['pulse'];
  assert.deepEqual(sources(),Array(7).fill(7));
  p.ep=[];
  assert.deepEqual(sources(),Array(7).fill(null));
  assert.equal(pick(1).bubble,null);
  assert.deepEqual([4,3,2,1,0].map(flash=>features({...rows[0],event:'連続絶頂',flash,band:null}).level),[4,5,6,7,7]);
});
test('peak placement has five steps and keeps the old rule strength and occupied pools',()=>{
  const p=preset(1);
  delete p.bounds;
  const old=[['overload'],['rupture'],['heart'],['honey'],['nectar'],['pulse'],['burst']];
  p.levels.peak=old;
  const s=loadPlans({plans:[p,preset()],index:0,other:1,scene:'追加なし'},reactionStyles,cry);
  assert.deepEqual(s.plans[0].levels.peak,old.slice(2));
  const stages=new Set();
  for(const row of rows.filter(r=>!r.fixed&&r.event!=='被快感')){
    const f=features(row),v=classify(s.plans[0],f);
    stages.add(v.source);
    assert.deepEqual(v.pool,old[f.level-1]);
    assert.equal(v.source,placementLevel(f));
  }
  assert.deepEqual([...stages].sort(),[1,2,3,4,5]);
  s.plans[0].bounds.peak[0]='>=';
  s.plans[0].levels.peak[1]=[];
  const f=features({...rows[0],event:'連続絶頂',flash:4,band:null});
  assert.equal(classify(s.plans[0],f).source,1);
  assert.equal(f.level,4);
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(s)),reactionStyles,cry),s);
  s.plans[0].bounds.peak[0]='?';
  assert.equal(loadPlans(s,reactionStyles,cry),null);
});
test('peak rank raises both placement and contour, never regular damage quotes',()=>{
  const p=preset(1);
  p.levels.peak=[['heart'],['honey'],['nectar'],['pulse'],['burst']];
  p.contour=[{name:'強さ5以上',enabled:true,when:[['level','>=',5]],out:'double'}];
  const first=rows.find(r=>r.event==='初回絶頂');
  const sequence=[first,...[4,3,2,1,0].map(n=>rows.find(r=>r.flash===n))];
  const selected=sequence.map(r=>features(r,'追加なし',5));
  assert.deepEqual(selected.map(f=>f.level),[5,5,5,6,7,7]);
  assert.deepEqual(selected.map(f=>classify(p,f).bubble),['nectar','nectar','nectar','pulse','burst','burst']);
  assert.equal(classify(p,features(first)).cry,'normal');
  assert.equal(classify(p,selected[0]).cry,'double');
  assert.ok(matches(selected[0],['triggerBand','=',5]));
  assert.ok(!matches(selected[0],['band','=',5]));
  for(const r of rows)for(let rank=1;rank<=7;rank++){
    const f=features(r,'追加なし',rank),original=features(r);
    if(r.event==='被快感'){
      if(['挿入','侵入'].includes(r.state))assert.equal(f.level,Math.max(r.range[0],Math.min(rank,r.range[1])));
      else assert.deepEqual(f,original);
    }
    else{
      assert.equal(f.level,Math.max(original.level,rank));
      assert.equal(f.flash,r.flash);
      assert.equal(classify(p,f).source,r.fixed?null:f.level-2);
    }
  }
  const saved={plans:[p,preset()],index:0,other:1,scene:'追加なし',triggerBand:5};
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(saved)),reactionStyles,cry),saved);
  assert.equal(loadPlans({...saved,triggerBand:8},reactionStyles,cry),null);
});
test('reroll draws equally from active candidates and respects rule overrides',()=>{
  const p=preset(),f=features(rows[0],'満身創痍');
  p.style.unshift({name:'満身創痍',enabled:true,out:'pulse',when:[['scenario','=','満身創痍']]});
  p.levels.peak[placementLevel(f)-1]=['heart','milk','honey','gasp'];
  assert.equal(classify(p,f,.99).bubble,'pulse');
  p.style=[];
  const original=classify(p,f);
  const picks=[0,.32,1/3,.65,2/3,.999].map(draw=>{
    const result=classify(p,f,draw);
    assert.equal(result.cry,original.cry);
    assert.deepEqual(result,classify(structuredClone(p),f,draw));
    return result.bubble;
  });
  assert.deepEqual(picks,['heart','heart','honey','honey','gasp','gasp']);
  assert.deepEqual(classify(p,f),original);
});
test('old order migration preserves the previous pool at every level, including sparse lists',()=>{
  for(let n=0;n<=Object.keys(reactionStyles).length;n++){
    const order=Object.keys(reactionStyles).slice(0,n);
    const p={...preset(1),ep:order,peak:order};delete p.levels;delete p.bounds;
    const saved=loadPlans({plans:[p,preset()],index:0,other:1,scene:'追加なし'},reactionStyles,cry);
    for(let level=1;level<=7;level++){
      const expected=order.filter((_,i)=>(n===1?4:1+Math.round(i*6/(n-1)))===level);
      if(!expected.length&&n)expected.push(order[Math.round((n-1)*(level-1)/6)]);
      for(const event of ['被快感','連続絶頂']){
        if(event==='連続絶頂'&&level<3)continue;
        assert.deepEqual(classify(saved.plans[0],{...features(rows[0]),event,level}).pool,expected);
      }
    }
  }
});
test('settings can round-trip, duplicate styles and unknown outcomes are rejected',()=>{
  const s=JSON.parse(JSON.stringify({plans:[preset(),preset(1)],index:0,other:1,scene:'追加なし'}));
  assert.ok(valid(s,reactionStyles,cry));
  s.plans[1].ep.push(s.plans[1].ep[0]);
  assert.ok(!valid(s,reactionStyles,cry));
  s.plans[1].ep.pop();s.plans[0].contour[0].out='oops';
  assert.ok(!valid(s,reactionStyles,cry));
});
test('all ranks and both mouth states produce complete linked runs without mutating plans',()=>{
  const plans=[preset(),preset(2)],snapshot=structuredClone(plans);
  for(const gag of [true,false])for(let rank=1;rank<=7;rank++){
    const steps=sequence(rows,plans,rank,'追加なし',gag,'',()=>.42);
    assert.equal(steps[0].r.band,rank);
    assert.equal(steps[1].r.event,'初回絶頂');
    assert.deepEqual(steps.slice(2).map(s=>s.r.flash),[4,3,2,1,1,1,1,1,0,0]);
    steps.forEach(({r,f,cards,at},i)=>{
      assert.equal(r.gag,gag);
      assert.equal(f.level,Math.max(f.base??1,rank));
      if(i)assert.equal(at,steps[i-1].at+steps[i-1].duration);
      for(const [j,c] of cards.entries()){
        assert.equal(!!c.continuation,!!steps[i-1]?.cards[j].link);
        if(c.link){
          assert.equal(c.link,steps[i+1].r.text);
          assert.equal(c.bubble,steps[i+1].cards[j].bubble);
          assert.ok(!c.continuation);
        }
      }
    });
  }
  const forced=sequence(rows,plans,5,'追加なし',false,'cloud');
  assert.equal(forced.filter(s=>s.cards.every(c=>c.link)).length,6);
  assert.deepEqual(plans,snapshot);
});
test('catalog accounts for all definitions exactly once and palette order stays separate',()=>{
  const a=preset(),b=preset(2);
  const results=rows.map(r=>{const f=features(r);return {r,f,a:classify(a,f),b:classify(b,f)}});
  for(const side of ['a','b','source']){
    const groups=breakdown(results,side==='a'?a:b,side);
    const ids=groups.flatMap(g=>g.items.map(x=>x.r.id));
    assert.equal(ids.length,rows.length);assert.equal(new Set(ids).size,rows.length);
    for(const g of groups)if(g.rule)assert.ok(g.matches>=g.items.length);
  }
  const order=paletteOrder(reactionStyles,['heart','unknown','heart','milk']);
  assert.equal(order.length,18);
  assert.deepEqual(order.slice(0,2),['heart','milk']);
  const s=loadPlans({plans:[a,b],index:0,other:1,scene:'追加なし',paletteOrder:order},reactionStyles,cry);
  assert.deepEqual(s.paletteOrder,order);
  for(const o of results)assert.deepEqual(classify(s.plans[0],o.f),o.a);
  console.log('A/C contour differences',results.filter(o=>o.a.cry!==o.b.cry).length);
});
test('HTML is directly openable with compiled JS, local assets and no development server',()=>{
  const file=read('docs/outputs/reaction-rule-lab.html');
  assert.ok(rows.every(r=>file.includes(r.text)),'regenerate the lab after editing the catalog');
  const js=file.match(/<script>([\s\S]+)<\/script>/)[1];
  assert.doesNotThrow(()=>new Function(js));
  assert.ok(!file.includes('__ROWS__')&&!file.includes('localhost'));
  assert.ok(file.includes('menu-paper.webp')&&file.includes('Kei_Ji-P.ttf'));
  assert.ok(!js.includes('toDataURL('),'local paper textures must not require pixel export');
  for(const [,id] of read('tools/reaction-lab/app.mjs').matchAll(/\$\('([a-zA-Z]+)'\)/g))assert.ok(file.includes('id="'+id+'"'),id);
});
test('line conditions select the registered roles independently of the simulated state',()=>{
  const list=rows.map(r=>features(r,'快楽渇望'));
  for(const label of fields.state[1]){
    assert.ok(list.some(f=>matches(f,['state','=',label])),label);
    for(const f of list)assert.notEqual(matches(f,['state','=',label]),matches(f,['state','!=',label]));
  }
  for(const [i,r] of rows.entries()){
    const f=list[i];
    assert.equal(matches(f,['state','=','一般']),r.state==='一般');
    assert.equal(matches(f,['state','=','快楽渇望']),!!r.acting?.includes('craving'));
    assert.equal(matches(f,['state','=','イキ地獄']),!!r.acting?.includes('hell'));
    if(r.acting)assert.ok(f.conditions.length>=r.acting.length);
  }
  const a=preset(),b=preset(1);
  a.contour.unshift({name:'組合せ',enabled:true,out:'sharp',when:[['state','=','挿入'],['state','=','快楽渇望']]});
  a.style.unshift({name:'地獄',enabled:true,out:'pulse',when:[['state','=','イキ地獄']]});
  const saved=loadPlans(JSON.parse(JSON.stringify({plans:[a,b],index:0,other:1,scene:'追加なし'})),reactionStyles,cry);
  assert.deepEqual(saved.plans[0],a);
  const hits=list.filter(f=>classify(saved.plans[0],f).contour===0);
  assert.ok(hits.length&&hits.every(f=>f.state==='挿入'&&f.conditions.includes('快楽渇望')));
  const fatal=list.filter(f=>f.state==='HP0直前'&&matches(f,['state','=','快楽渇望']));
  assert.equal(fatal.length,4);
  assert.equal(fatal.filter(f=>matches(f,['state','=','イキ地獄'])).length,2);
  assert.ok(fatal.every(f=>classify(a,f).fixed&&classify(a,f).style===-1));
});
test('a shared line uses only the drawn role during playback, including fallback pools',()=>{
  const plan=preset();
  plan.contour.unshift({name:'拷問',enabled:true,out:'double',when:[['state','=','連続アクメ拷問']]},
    {name:'地獄',enabled:true,out:'twitch',when:[['state','=','イキ地獄']]});
  const play=(data,scene)=>sequence(data,[plan,plan],4,scene,false,'',()=>0)[1];
  const hell=play(rows,'イキ地獄'),torture=play(rows,'連続アクメ拷問');
  assert.equal(hell.r.id,torture.r.id);
  assert.equal(hell.cards[1].cry,'twitch');
  assert.equal(torture.cards[1].cry,'double');
  const fallback=play(rows.filter(r=>r.event!=='初回絶頂'||!r.acting?.includes('torture')),'連続アクメ拷問');
  assert.equal(fallback.f.scenario,'連続アクメ拷問');
  assert.equal(fallback.cards[1].cry,'twitch');
});

test('unreviewed rows and acting decisions survive the lab export',()=>{
  assert.ok(rows.filter(r=>!r.review).length>250);
  assert.equal(rows.filter(r=>r.revised).length,6);
  assert.equal(rows.filter(r=>r.origin==='カード除外').length,16);
  for (const gag of [true,false]) for(const rank of [1,2,3,4,5,6,7]){
    for(const source of ['敵行動','カード','挿入','侵入']){
      const steps=sequence(rows,[preset(),preset(2)],rank,'快楽渇望',gag,'',()=>0,source);
      assert.equal(steps[5].r.state,'渇望解除');
      assert.equal(steps.filter(s=>s.r.state==='渇望解除').length,1);
      assert.ok(steps[6].r.acting.includes('breathless'));
      assert.ok(steps.at(-1).r.acting.includes('hell'));
      assert.equal(steps[0].r.state,rank>3&&['挿入','侵入'].includes(source)?source:'一般');
      assert.notEqual(steps[0].r.epOutcome,'below');
      if(source==='カード')assert.ok(steps.every(s=>s.r.origin!=='カード除外'));
    }
  }
});

test('simulation keeps simultaneous states for rules while choosing one acting pool',()=>{
  const p=player(['満身創痍','Breathless','Aroused']);
  assert.equal(p.role,'breathless');
  assert.ok(!p.states.includes('Aroused'));
  const pool=candidates(rows,p,{rank:3,outcome:'peak'});
  assert.ok(pool.length>0);
  const ep=pool.filter(r=>r.event==='被快感');
  assert.ok(ep.some(r=>r.epOutcome==='peak')&&ep.every(r=>r.epOutcome!=='below'&&r.acting.includes('breathless')));
  const f=features(ep[0],p.states);
  assert.ok(matches(f,['scenario','=','満身創痍'])&&matches(f,['scenario','=','Breathless']));
  assert.ok(!matches(f,['scenario','!=','満身創痍']));
  assert.ok(!matches(f,['state','=','満身創痍']));
  const combo=preset(1);
  combo.style=[{enabled:true,name:'併発',out:'pulse',when:[['scenario','=','満身創痍'],['scenario','=','Breathless']]}];
  assert.equal(classify(combo,f).style,0);
  assert.equal(classify(combo,features(ep[0],['Breathless'])).style,-1);
  for(const state of Object.keys(stateNames()))assert.ok(fields.scenario[1].includes(state==='Battered'?'満身創痍':state));
  assert.ok(loadPlans({plans:[combo,preset()],index:0,other:1,scene:p.states},reactionStyles,cry));
});
test('no spoken pool after HP zero or during faint, fatal groups are a separate draw',()=>{
  for(const state of ['HP 0','失神']){
    for(const outcome of ['both','fatal','release','peak','below'])
      assert.equal(candidates(rows,player([state,'快楽渇望']),{outcome}).length,0);
    assert.deepEqual(sequence(rows,[preset(),preset()],4,[state],true),[]);
  }
  const fatal=(...states)=>candidates(rows,player(states),{outcome:'fatal'});
  assert.equal(fatal().length,4);
  assert.equal(fatal('Gagged').length,2);
  const ids=new Set(fatal().map(r=>r.id));
  for(const gag of [[],['Gagged']])for(const crisis of [[],['イキ地獄'],['連続アクメ拷問']]){
    const pool=fatal('快楽渇望',...gag,...crisis);
    assert.equal(pool.length,1);ids.add(pool[0].id);
    assert.equal(pool[0].gag,!!gag.length);
    assert.equal(pool[0].acting.length,1+crisis.length);
  }
  assert.equal(ids.size,8);
  assert.ok(candidates(rows,player([])).every(r=>r.state!=='HP0直前'&&r.state!=='渇望解除'));
});
test('all fixed definitions can be compared by key, patch omits simulation settings and unchanged lines',()=>{
  const all=dedicated();
  assert.equal(new Set(all.map(r=>r.fixed.key)).size,all.length);
  assert.ok(all.some(r=>r.scope==='SILENT_REACTION'));
  for(const file of ['flavorCatalog.ts','cards.ts','reactions.ts'])assert.ok(all.some(r=>r.file===file));
  const p=preset();
  for(const r of all){
    const item=classify(p,features(r));
    assert.equal(item.bubble,r.fixed.bubble);assert.equal(item.cry,r.fixed.cry);
    assert.ok(reactionStyles[item.bubble]&&cry[item.cry]);
  }
  const r=rows.find(r=>r.state==='HP0直前');
  p.special={[r.fixed.key]:{bubble:'wing',cry:'sharp'}};
  const patch=gamePatch({...p,scene:'HP 0',paletteOrder:['milk']},all);
  const restored=loadPlans(importPatch(JSON.parse(JSON.stringify(patch)),{plans:[preset(),preset(2)],index:1,scene:['Breathless']},all),reactionStyles,cry);
  assert.equal(restored.index,2);
  assert.equal(restored.other,1);
  assert.deepEqual(gamePatch(restored.plans[2],all),patch);
  assert.throws(()=>importPatch(patch,restored,[]));
  assert.equal(patch.overrides.length,1);
  assert.equal(patch.overrides[0].text,r.text);
  assert.ok(!('scene' in patch)&&!('paletteOrder' in patch));
  const saved=loadPlans(JSON.parse(JSON.stringify({plans:[p,preset()],index:0,other:1,scene:['満身創痍','Breathless']})),reactionStyles,cry);
  assert.equal(classify(saved.plans[0],features(r)).bubble,'wing');
  assert.equal(classify(saved.plans[0],features(all.find(x=>x.fixed.key===r.fixed.key))).cry,'sharp');
  assert.equal(classify(saved.plans[1],features(r)).bubble,r.fixed.bubble);
});
test('candidate groups cover both chance branches and follow the same exclusions as a single draw',()=>{
  for(const state of [[],['満身創痍','Breathless'],['快楽渇望'],['イキ地獄'],['連続アクメ拷問'],['飢餓'],['素数'],['極限疲労']]){
    for(const mouth of [[],['Gagged']])for(const source of ['侵入','カード','挿入','敵行動','その他']){
      const p=player([...state,...mouth],source);
      for(const rank of [1,2,3,4,5,6,7]){
        const list=candidates(rows,p,{rank,source});
        assert.ok(list.length>0);
        assert.equal(list.length,new Set(list.map(r=>r.id)).size);
        for(const peak of [true,false])for(const roll of [0,.9999]){
          const choice=drawPool(rows,p,{event:'被快感',rank,source,peak,random:()=>roll});
          assert.ok(choice.length&&choice.every(r=>list.some(x=>x.id===r.id)));
          if(peak&&rank<4)assert.ok(choice.every(r=>!['侵入','挿入'].includes(r.state)));
        }
        if(source==='カード')assert.ok(list.every(r=>r.origin!=='カード除外'));
        if(p.armed)assert.ok(list.every(r=>r.event==='被快感'));
      }
    }
  }
});
