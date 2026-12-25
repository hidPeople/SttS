import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {here, dataset, dedicated,stateNames, read} from './data.mjs';
import {reactionStyles,cryNames} from '../data-editor/public/reaction-labels.js';

const {outputFiles:[compiled]}=await build({
  absWorkingDir:fileURLToPath(here),stdin:{resolveDir:fileURLToPath(here),contents:"export * from './tools/reaction-lab/rules.mjs';export * from './tools/reaction-lab/study.mjs';export * from './tools/reaction-lab/simulation.mjs';export * from './src/models/quoteReaction.ts';export * from './tools/reaction-lab/timing.mjs'"},define:{'import.meta.url':JSON.stringify(import.meta.url),__PLAYER_STATES__:JSON.stringify(stateNames())},bundle:true,format:'esm',write:false
});
const {sample,timeline,cueList,variants,quoteRules,resolveQuoteReaction,withPlanD,contourReport,ruleMatches,lotteryIndices,selectOutcome,restrictionValue,contradictoryFields,registeredFeatures,ruleExamples,ruleTotals,candidates,drawPool,player,gamePatch,importPatch,preset,valid,features,fields,classify,assignLevel,loadPlans,matches,placementLevel,sequence,breakdown,paletteOrder,ruleName,upgradeNames}=await import('data:text/javascript;base64,'+Buffer.from(compiled.contents).toString('base64'));
const rows=dataset();
const cry={...cryNames,normal:'通常'};
test('empty rule names follow live conditions while custom names take precedence',()=>{
  const r={name:'',when:[['scenario','!=','HP 0']]};
  assert.equal(ruleName(r),'状態：HP 0(以外)');
  r.when[0]=['scenario','=','Breathless'];
  assert.equal(ruleName(r),'状態：息も絶え絶え(一致)');
  r.name='手入力';
  r.when.push(['level','>=',3]);
  assert.equal(ruleName(r),'手入力');
  r.name='　';
  assert.equal(ruleName(r),'状態：息も絶え絶え(一致) ＋ 共通強さ：3(以上)');
  r.when=[['state','=','息も絶え絶え']];
  assert.equal(ruleName(r),'台詞の条件：息も絶え絶え(一致)');
  r.when=[];
  assert.equal(ruleName(r),'常に一致');
});
test('upgrade only original A once, preserve outputs, order, other plans and later user names',()=>{
  const a=preset(),b=preset(1),c=preset(2);
  assert.ok(a.style.filter(r=>r.when.length===1&&r.when[0][0]==='scenario').every(r=>r.name===''));
  a.style[0].name='旧名';
  a.contour.unshift({name:'旧名',out:'lean',enabled:true,when:[['scenario','!=','HP 0']]});
  const saved={plans:[a,b,c,structuredClone(a)],index:0,other:1,scene:['Breathless']};
  const next=upgradeNames(saved);
  assert.equal(next.plans[0].style[0].name,'');
  assert.equal(next.plans[0].contour[0].name,'');
  assert.deepEqual(next.plans[0].contour.slice(1),a.contour.slice(1));
  assert.deepEqual(next.plans.slice(1),saved.plans.slice(1));
  assert.equal(a.style[0].name,'旧名');
  assert.equal(breakdown([],next.plans[0],'a')[0].name,'1. 状態：HP 0(以外)');
  for(const r of rows){
    const f=features(r,saved.scene);
    assert.deepEqual(classify(a,f),classify(next.plans[0],f));
  }
  next.plans[0].style[0].name='手入力';
  const reloaded=loadPlans(JSON.parse(JSON.stringify(next)),reactionStyles,cry);
  assert.equal(upgradeNames(reloaded).plans[0].style[0].name,'手入力');
});
const score=plan=>rows.filter(r=>classify(plan,features(r)).cry===r.review).length;
test('review matches all individual definitions and their event conditions',()=>{
  const rows=dataset().filter(r=>r.review);
  assert.deepEqual(['被快感','初回絶頂','連続絶頂'].map(e=>rows.filter(r=>r.event===e).length),[173,20,90]);
  assert.deepEqual(['normal','sharp','twitch','double','loose','waist','lean'].map(c=>rows.filter(r=>r.review===c).length),[27,40,31,14,63,53,55]);
  assert.equal(rows.filter(r=>features(r).mode==='思考').length,153);
  assert.equal(rows.filter(r=>r.limited).length,26);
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
      assert.equal(f.flash,r.flash??(r.event==='初回絶頂'?5:null));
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
  assert.equal(rows.filter(r=>r.revised).length,14);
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
          if(p.armed&&!peak&&rank>=5){assert.deepEqual(choice,[]);continue}
          assert.ok(choice.length&&choice.every(r=>list.some(x=>x.id===r.id)));
          if(peak&&rank<4)assert.ok(choice.every(r=>!['侵入','挿入'].includes(r.state)));
        }
        if(source==='カード')assert.ok(list.every(r=>r.origin!=='カード除外'));
        if(p.armed)assert.ok(list.every(r=>r.event==='被快感'));
      }
    }
  }
});

test('rule badges and the all-lines drill-down agree independently of any active simulation',()=>{
  const all=rows.map(r=>registeredFeatures(r));
  for(const p of [preset(),preset(1),preset(2)]){
    const results=all.map(f=>(f.registrations??[f]).map(entry=>classify(p,entry)));
    for(const tab of ['style','contour']){
      const totals=ruleTotals(p,tab,all);
      assert.deepEqual(totals,p[tab].map((_,i)=>results.filter(group=>group.some(x=>x[tab]===i)).length));
      for(const f of all){
        for(const [index,example] of ruleExamples(p,tab,f)){
          assert.equal(classify(p,example)[tab],index);
        }
      }
      if(tab==='contour'){
        const compare=(r,f)=>({r,f,a:classify(p,f)});
        const groups=breakdown(all.map((f,i)=>compare(rows[i],f)),p,'a',compare);
        assert.deepEqual(groups.slice(0,p.contour.length).map(g=>g.items.length),totals);
        for(const g of groups){
          assert.equal(new Set(g.items.map(e=>e.r.id)).size,g.items.length);
          if(g.rule)assert.ok(g.items.every(e=>e.a.contour===g.index));
        }
      }
      for(const scene of [[],['HP 0'],['満身創痍','Breathless','Gagged']]){
        for(const r of candidates(rows,player(scene),{rank:7,source:'カード'}))classify(p,features(r,scene,7));
        assert.deepEqual(ruleTotals(p,tab,all),totals);
      }
    }
  }
});
test('shared rows count once per winner, obey priority and do not create fictional combinations',()=>{
  const p=preset(),all=rows.map(r=>registeredFeatures(r));
  const shared=rows.find(r=>r.acting?.includes('aroused')&&r.acting.includes('breathless')&&!r.fixed);
  const f=registeredFeatures({...shared,acting:['aroused','breathless']});
  const rule=(...values)=>({name:'',enabled:true,out:'pulse',when:values.map(v=>['scenario','=',v])});
  p.style=[rule('Breathless','Aroused'),rule('Aroused'),rule('Breathless'),rule()];
  assert.deepEqual(ruleTotals(p,'style',[f]),[0,1,1,0]);
  const examples=ruleExamples(p,'style',f);
  assert.deepEqual(examples.get(1).conditions,['興奮状態',...f.conditions.slice(2)]);
  assert.deepEqual(examples.get(2).conditions,['息も絶え絶え',...f.conditions.slice(2)]);
  p.style[1].out='honey';
  assert.equal(classify(p,examples.get(1)).bubble,'honey');
  assert.equal(classify(p,examples.get(2)).bubble,'pulse');
  assert.deepEqual(ruleTotals({...p,style:[rule(),...p.style]},'style',[f]),[1,0,0,0,0]);
  assert.deepEqual(ruleTotals({...p,style:[rule('Aroused'),rule('Aroused'),rule('Breathless')]},'style',[f]),[1,0,1]);
  assert.deepEqual(ruleTotals({...p,style:[rule('Aroused'),rule('Breathless')].map((r,i)=>({...r,when:[['state','=',i?'息も絶え絶え':'興奮状態']]}))},'style',[f]),[1,1]);
  p.style[1].enabled=false;
  assert.deepEqual(ruleTotals(p,'style',[f]),[0,0,1,1]);
  p.style.reverse();
  assert.deepEqual(ruleTotals(p,'style',all),[rows.filter(r=>!r.fixed).length,0,0,0]);
  p.ep=p.ep.filter(id=>id!=='pulse');
  assert.deepEqual(ruleTotals(p,'style',all),[rows.filter(r=>!r.fixed&&r.event!=='被快感').length,0,0,0]);
});

test('OR within each choice, AND between rows, including the two peak events',()=>{
  const plan=preset(),test={name:'',enabled:true,out:'pulse',when:[
    ['scenario','=', ['連続アクメ拷問','イキ地獄']],['event','=', ['初回絶頂','連続絶頂']]
  ]};
  plan.style=[test];
  plan.contour=[{...test,out:'double'}];
  const events=['初回絶頂','連続絶頂','被快感'];
  assert.equal(ruleName(test),'状態：連続アクメ拷問 または イキ地獄(一致) ＋ 発生場面：初回絶頂 または 連続絶頂(一致)');
  for(const event of events)for(const state of ['連続アクメ拷問','イキ地獄','満身創痍']){
    const line=rows.find(r=>r.event===event&&!r.fixed);
    const f=features(line,player([state]).states);
    const result=classify(plan,f);
    const expected=state!=='満身創痍'&&event!=='被快感'?0:-1;
    assert.equal(result.style,expected);
    assert.equal(result.contour,expected);
    assert.equal(matches(f,['event','!=',events.slice(0,2)]),event==='被快感');
  }
  const f=features(rows[0],['Breathless','満身創痍']);
  for(const [key,values] of Object.entries({mode:['思考','台詞'],gag:['あり','なし'],limited:['あり','なし'],
    scenario:['満身創痍','Aroused'],state:['挿入','侵入'],level:[2,4]})){
    const x={...f,state:'侵入',level:4};
    assert.ok(matches(x,[key,'=',values]));
    assert.ok(!matches(x,[key,'!=',values]));
  }
  assert.ok(!matches({...f,flash:null},['flash','!=',[0,1]]));
  assert.ok(!matches(f,['scenario','!=',['Aroused','Breathless']]));
  assert.ok(matches(f,['scenario','!=',['Aroused','失神']]));
  plan.style[0].when=events.slice(0,2).map(e=>['event','=',e]);
  assert.equal(classify(plan,f).style,-1);
  assert.deepEqual(contradictoryFields(plan.style[0]),['event']);
  assert.deepEqual(contradictoryFields({when:[['event','=',events.slice(0,2)],['event','!=','被快感']]}),[]);
  assert.deepEqual(contradictoryFields({when:[['scenario','=','Breathless'],['scenario','=','満身創痍']]}),[]);
  assert.deepEqual(contradictoryFields({when:[['mode','!=',['台詞','思考']]]}),['mode']);
});
test('multiple choices survive both export formats and preserve per-registration priority',()=>{
  const p=preset(),inventory=dedicated();
  p.style.unshift({name:'',enabled:true,out:'pulse',when:[['event','=', ['初回絶頂','連続絶頂']],['state','!=',['一般時','快楽渇望']]]});
  p.contour.unshift({name:'',enabled:true,out:'lean',when:[['flash','=',[0,1,3]],['mode','=', ['思考','台詞']]]});
  const round=x=>JSON.parse(JSON.stringify(x));
  const save={plans:[p,preset(1)],scene:[],index:0,other:1};
  assert.deepEqual(loadPlans(round(save),reactionStyles,cry),save);
  const patch=round(gamePatch(p,inventory));
  assert.equal(patch.version,2);
  assert.equal(gamePatch(preset(),inventory).version,1);
  const restored=loadPlans(importPatch(patch,save,inventory),reactionStyles,cry);
  const plan=restored.plans[restored.index];
  assert.deepEqual(gamePatch(plan,inventory),patch);
  const all=rows.map(r=>registeredFeatures(r));
  for(const tab of ['style','contour']){
    assert.deepEqual(ruleTotals(p,tab,all),ruleTotals(plan,tab,all));
  }
  for(const f of all)for(const reg of f.registrations??[f])assert.deepEqual(classify(plan,reg),classify(p,reg));
  for(const invalid of [['event','=',[]],['event','=', ['初回絶頂','初回絶頂']],['scenario','=', ['Aroused','unknown']],
    ['level','>=',[1,2]],['flash','=',[2,6]],['contains','=', ['a','b']]]){
    const modified=round(save);
    modified.plans[0].style[0].when=[invalid];
    assert.equal(loadPlans(modified,reactionStyles,cry),null);
  }
});

test('adjacent identical predicates draw once per distinct adopted frame, keeping priority and counts',()=>{
  const p=preset(),row=rows.find(r=>r.event==='被快感'&&!r.fixed),f=features(row);
  const when=[['event','=', ['初回絶頂','被快感']],['mode','=',f.mode]];
  const copy=[['mode','=',f.mode],['event','=', ['被快感','初回絶頂']]];
  const rule=(out,conditions=when,enabled=true)=>({name:out,enabled,out,when:conditions});
  p.style=[rule('heart'),rule('pulse',copy),rule('heart'),rule('honey',when,false),
    rule('milk'),rule('cloud',[['event','=','連続絶頂']]),rule('gasp')];
  p.ep=p.ep.filter(id=>id!=='milk');
  assert.deepEqual([...lotteryIndices(p)],[0,1]);
  assert.deepEqual([...lotteryIndices({...p,peak:['heart','milk']})],[0,1,4]);
  assert.deepEqual(classify(p,f,0).pool,['heart','pulse']);
  assert.deepEqual([0,.499,.5,.999].map(draw=>classify(p,f,draw).style),[0,0,1,1]);
  assert.deepEqual(ruleTotals(p,'style',[registeredFeatures(row)]),[1,1,0,0,0,0,0]);
  p.contour=[rule('loose'),rule('sharp')];
  assert.equal(classify(p,f,.9).cry,'loose');
  p.ep.push('milk');
  assert.deepEqual(classify(p,f,.75).pool,['heart','pulse','milk']);
  assert.equal(classify(p,f,.75).style,4);
  p.style.unshift(rule('gasp',[]));
  assert.deepEqual(classify(p,f,.75).pool,['gasp']);
});
test('status families, infestation, and legacy negative restriction meanings',()=>{
  for(const name of ['ムラムラ','火照り','快楽焦燥']){
    const p=player([name]);
    assert.equal(p.role,'aroused');
    assert.ok(p.states.includes('Desire'));
    const q=player([name,'連続絶頂']);
    assert.equal(q.role,'breathless');
    assert.ok(!q.states.includes('Aroused'));
    for(const v of [name,'連続絶頂']){
      const rule={name:'',enabled:true,out:'pulse',when:[['scenario','=',v]]};
      assert.ok(ruleTotals({...preset(),style:[rule]},'style',rows.map(r=>registeredFeatures(r)))[0]>0);
    }
  }
  assert.ok(player(['Infestation']).states.includes('Invasion'));
  const inserted=player([],'挿入');
  assert.ok(inserted.states.includes('Invasion')&&!inserted.states.includes('Infestation'));
  assert.equal(restrictionValue(['limited','!=','なし']),'あり');
  assert.equal(restrictionValue(['limited','!=','あり']),'なし');
  assert.equal(restrictionValue(['limited','!=',['あり','なし']]),'none');
});
test('actual hold, non-peak, release and consecutive peaks remain distinct from line metadata',()=>{
  const p=preset(),rules=['イキ我慢発動','我慢解放絶頂','非絶頂','絶頂'];
  p.style=rules.map((v,i)=>({name:'',out:['heart','honey','pulse','gasp'][i],enabled:true,when:[['outcome','=',v]]}));
  const simulate=(scene,value)=>{
    const opts=selectOutcome(scene,value),person=player(opts.scene);
    const pool=candidates(rows,person,{rank:2,outcome:opts.outcome});
    assert.ok(pool.length);
    return pool.map(r=>({r,f:features(r,person.states)}));
  };
  const hold=simulate([],'hold');
  assert.ok(hold.every(({r,f})=>!r.limited&&f.event==='被快感'&&classify(p,f).style===0&&matches(f,['outcome','=','非絶頂'])));
  const below=simulate(['イキ我慢'],'below');
  assert.ok(below.some(({r})=>r.limited));
  assert.ok(below.every(({f})=>classify(p,f).style===2));
  assert.ok(simulate(['素数','我慢値あり'],'peak').every(({f})=>classify(p,f).style===3));
  const released=simulate(['イキ我慢'],'heldPeak');
  assert.ok(released.every(({f})=>matches(f,['outcome','=','絶頂'])&&classify(p,f).style===(f.event==='連続絶頂'?3:1)));
  assert.deepEqual(contradictoryFields({when:[['outcome','=','絶頂'],['outcome','=','非絶頂']]}),['outcome']);
  assert.deepEqual(contradictoryFields({when:[['outcome','=','絶頂'],['outcome','=','我慢解放絶頂']]}),[]);
  const steps=scene=>sequence(rows,[p,p],2,scene,false,'',()=>.3);
  assert.deepEqual(steps(['イキ我慢','我慢値あり']).map(s=>s.cards[1].bubble),['heart']);
  const chain=steps(['我慢値あり']);
  assert.deepEqual(chain.slice(0,3).map(s=>s.cards[1].bubble),['honey','honey','gasp']);
  assert.ok(chain[5].f.scenario.includes('連続絶頂')&&!chain[10].f.scenario.includes('連続絶頂'));
  assert.ok(!steps(['連続絶頂','快楽渇望']).some(s=>s.r.state==='渇望解除'));
  assert.ok(ruleTotals(p,'style',rows.map(r=>registeredFeatures(r))).every(n=>n>0));
});
test('pending hold covers shared and restricted lines, but never ordinary hits or stored EP alone',()=>{
  const test=['outcome','=','イキ我慢未発動'];
  const p=preset();
  p.style=['イキ我慢未発動','イキ我慢発動','非絶頂'].map((v,i)=>({
    name:'',out:['heart','honey','pulse'][i],enabled:true,when:[['outcome','=',v]]
  }));
  const defs=rows.filter(r=>['我慢','素数'].includes(r.state));
  const waiting=defs.filter(r=>!r.holdTrigger),fired=defs.filter(r=>!r.limited);
  assert.deepEqual(ruleTotals(p,'style',defs.map(r=>registeredFeatures(r))),[waiting.length,fired.length,0]);
  const pending=new Set(),triggered=new Set();
  for(const extra of [[],['Gagged'],['素数'],['飢餓'],['極限疲労','Gagged']]){
    for(const [value,index] of [['holdBelow',0],['hold',1],['plainBelow',2]]){
      const opts=selectOutcome([...extra,'我慢値あり'],value),person=player(opts.scene);
      const pool=candidates(rows,person,opts);
      assert.ok(pool.length);
      for(const r of pool){
        const f=features(r,person.states);
        assert.equal(matches(f,test),index===0);
        assert.equal(matches(f,['outcome','!=',test[2]]),index!==0);
        assert.equal(matches(f,['outcome','=',[test[2],'イキ我慢発動']]),index!==2);
        assert.equal(classify(p,f).style,index);
        const def=rows.find(x=>x.id===r.id);
        assert.ok(ruleExamples(p,'style',registeredFeatures(def)).has(index));
        if(defs.includes(def))(index===0?pending:triggered).add(def);
      }
    }
  }
  assert.deepEqual(pending,new Set(waiting));
  assert.deepEqual(triggered,new Set(fired));
  assert.deepEqual(contradictoryFields({when:[test,['outcome','=','イキ我慢発動']]}),['outcome']);
});
test('version 3 round-trip preserves adjacent frame lottery and combined state/outcome selections',()=>{
  const p=preset(),inventory=dedicated();
  p.style=['heart','honey'].map(out=>({name:'',enabled:true,out,when:[
    ['outcome','=', ['イキ我慢発動','イキ我慢未発動','我慢解放絶頂']],['scenario','=', ['連続絶頂','快楽焦燥','火照り','ムラムラ','イキ我慢','我慢値あり']]
  ]}));
  const patch=JSON.parse(JSON.stringify(gamePatch(p,inventory)));
  assert.equal(patch.version,3);
  const imported=importPatch(patch,{plans:[preset()],index:0,scene:['連続絶頂','我慢値あり']},inventory);
  const saved=loadPlans(imported,reactionStyles,cry);
  assert.deepEqual(gamePatch(saved.plans[saved.index],inventory),patch);
  const f=features({...rows.find(r=>r.event==='被快感'&&!r.fixed),outcome:'イキ我慢発動'},['イキ我慢']);
  assert.deepEqual(classify(saved.plans[saved.index],f).pool,['heart','honey']);
});

test('reviewed hold pools respect the trigger, mouth conditions and prime-only additions',()=>{
  const defs=rows.filter(r=>['我慢','素数'].includes(r.state));
  const p=preset(),all=defs.map(r=>registeredFeatures(r));
  p.style=['発動限定','あり','共通'].map((v,i)=>({name:'',enabled:true,out:['honey','pulse','heart'][i],when:[['limited','=',v]]}));
  assert.deepEqual(ruleTotals(p,'style',all),[71,36,2]);
  assert.equal(all.filter(f=>matches(f,['limited','=','なし'])).length,73);
  const state={plans:[p,preset(1)],scene:[],index:0,other:1};
  assert.deepEqual(loadPlans(JSON.parse(JSON.stringify(state)),reactionStyles,cry),state);
  for(const gagged of [false,true]){
    const person=player(gagged?['素数','Gagged']:['素数']);
    for(const rank of [1,2,3,4,5,6,7]){
      for(const peak of [true,false])for(const prime of [true,false]){
        const pool=drawPool(rows,person,{event:'被快感',rank,peak,random:()=>prime ? .299999 : .3});
        const counts=prime?(peak?[2,2,2,2,2,2,3]:[2,2,1,1]):(peak?[3,3,3,4,6,7,7]:[4,4,4,4]);
        assert.equal(pool.length,counts[rank-1]??0);
        assert.ok(pool.every(r=>r.state===(prime?'素数':'我慢')&&r.band===rank&&
          (r.sharedMouth||r.gag===gagged)&&(r.holdTrigger===undefined||r.holdTrigger===peak)));
        if(peak&&!prime&&rank>=6)assert.equal(pool.filter(r=>r.sharedMouth).length,4);
      }
    }
  }
});

test('D copies edited A once without sharing editable settings or replacing saved plans',()=>{
  const a=preset();
  a.name='編集中';
  a.ep.reverse();a.peak.pop();a.bounds.ep[0]='>=';
  a.levels.peak[0]=['milk','heart'];
  a.style[0].when=[['event','=', ['初回絶頂','連続絶頂']]];
  a.special={[dedicated()[0].fixed.key]:{cry:'lean',bubble:'heart'}};
  const state={plans:[a,preset(1),preset(2)],scene:['Gagged'],index:0,other:1,paletteOrder:['milk']};
  const old=structuredClone(state);
  const migrated=withPlanD(state),d=migrated.plans[migrated.index];
  assert.equal(migrated.index,3);
  assert.equal(migrated.other,0);
  assert.equal(d.kind,3);
  assert.deepEqual({...d,name:a.name,kind:0,contour:a.contour},a);
  assert.deepEqual(d.contour,preset(3).contour);
  const patch=gamePatch(d,dedicated());
  const restore=importPatch(patch,migrated,dedicated());
  assert.deepEqual(gamePatch(loadPlans(restore,reactionStyles,cry).plans.at(-1),dedicated()),patch);
  d.style[0].when[0][2].pop();d.peak.pop();d.ep.reverse();d.levels.peak[0].pop();
  d.bounds.ep[0]='<=';Object.values(d.special)[0].cry='normal';d.contour[0].name='変更済み';
  assert.deepEqual(state,old);
  const reloaded=loadPlans(JSON.parse(JSON.stringify(migrated)),reactionStyles,cry);
  assert.deepEqual(withPlanD(reloaded),migrated);
  reloaded.plans.pop();reloaded.index=0;reloaded.other=1;
  assert.equal(withPlanD(reloaded).plans.length,3);
});
test('D uses structural cues, separates thought from speech and scales hold releases with rank',()=>{
  const d=preset(3);
  assert.ok(d.contour.every(rule=>rule.when.every(([field])=>field!=='contains')));
  const hold=(band,holdTrigger)=>classify(d,features({state:'我慢',event:'被快感',text:'（……はぁ……。）',band,holdTrigger,limited:!holdTrigger})).cry;
  assert.equal(hold(1,true),'normal');
  assert.equal(hold(2,false),'waist');
  assert.equal(hold(2,true),'loose');
  assert.equal(hold(6,true),'waist');
  assert.equal(hold(7,true),'lean');
  for(const r of rows.filter(r=>!r.fixed)){
    const f=registeredFeatures(r);
    const a=classify(d,f);
    assert.ok(a.contour>=0);
    if(f.mode==='思考')assert.ok(['normal','loose','waist','lean'].includes(a.cry));
  }
});
test('contour report follows the actual priority chain, counting each line once per destination',()=>{
  const plan=preset();
  plan.contour=[
    {enabled:true,out:'sharp',when:[['state','=','興奮状態']]},
    {enabled:false,out:'double',when:[]},
    {enabled:true,out:'waist',when:[['level','>=',2]]},
    {enabled:true,out:'loose',when:[]}
  ];
  const a={level:2,state:'一般',conditions:['興奮状態']},b={...a,conditions:['息も絶え絶え']};
  const defs=[{registrations:[a,a,b,b]},a,{...b,level:1},{...a,fixed:{}}];
  const report=contourReport(plan,defs);
  assert.deepEqual(report.map(x=>x.used),[2,0,1,1]);
  assert.deepEqual(report.map(x=>x.matched),[2,3,2,3]);
  assert.deepEqual(report[2].blocked,new Map([[0,2]]));
  assert.deepEqual(report[0].next,new Map([['waist',2]]));
  assert.deepEqual(report[1].next,new Map());
  assert.deepEqual(report[2].next,new Map([['loose',1]]));
  assert.deepEqual(report[3].next,new Map([['normal',1]]));
});
test('A–D contour counts and deletion previews agree with actual classifications',()=>{
  const defs=rows.map(r=>registeredFeatures(r));
  for(const p of [preset(),preset(1),preset(2),preset(3)]){
    const report=contourReport(p,defs);
    assert.deepEqual(report.map(x=>x.used),ruleTotals(p,'contour',defs));
    for(const [i,rule] of p.contour.entries()){
      assert.equal(report[i].matched,defs.filter(f=>!f.fixed&&ruleMatches(f,rule)).length);
      const without={...p,contour:p.contour.filter((_,j)=>j!==i)};
      const changes=new Map();
      for(const f of defs){
        const outputs=new Set();
        for(const entry of f.registrations??[f]){
          if(classify(p,entry).contour===i)outputs.add(classify(without,entry).cry);
        }
        for(const shape of outputs)changes.set(shape,(changes.get(shape)??0)+1);
      }
      assert.deepEqual(report[i].next,changes);
    }
  }
});

test('editing one predicate immediately after creating a plan only affects that row',()=>{
  for(const p of [preset(),preset(1),preset(2),preset(3)]){
    const conditions=[...p.contour,...p.style].flatMap(r=>r.when);
    assert.equal(new Set(conditions).size,conditions.length);
  }
});

test('shipped JSON loads as a lab plan and preserves every frame and contour decision',()=>{
  const inventory=dedicated(),patch=JSON.parse(read('src/data/reactionRules.json'));
  const state=loadPlans(importPatch(patch,{plans:[preset()],scene:[],index:0},inventory),reactionStyles,cry);
  const imported=state.plans[state.index];
  assert.deepEqual(gamePatch(imported,inventory),patch);
  for(const r of rows)for(const scenario of [[],['Breathless','連続アクメ拷問'],['イキ我慢'],['快楽渇望']]){
    const f=features(r,scenario,6);
    for(const roll of [0,.99]){
      const result=classify(quoteRules,f,roll);
      assert.deepEqual(result,classify(imported,f,roll));
      assert.ok(reactionStyles[result.bubble]);
    }
  }
});
test('battle quote hook uses original hit, natural flash count, actual outcome and player states',()=>{
  const line={text:'',kind:'quote'},group=[{valueKey:'epHoldArmed'}],hit={rank:6,stored:false};
  const ctx={player:{hasStatus:id=>id==='MultipleOrgasmsTorture'},flavorValues:{flashCount:5}};
  const peak=(flashCount,roll)=>resolveQuoteReaction(line,[],'「！」',{...ctx,flavorValues:{flashCount}},{Breathless:1},
    flashCount===5?'battle.playerOrgasmFirstQuote':'battle.playerOrgasmRepeatQuote',hit,roll);
  assert.equal(peak(5,0).level,6);
  assert.equal(peak(5,0).bubble,'overload');
  assert.equal(peak(1,.99).level,7);
  assert.equal(peak(1,0).bubble,'rupture');
  assert.equal(peak(1,.99).bubble,'overload');
  for(const fired of [false,true]){
    const r=resolveQuoteReaction(line,group,'（……）',{player:{hasStatus:()=>false},flavorValues:{epHoldArmed:true,epHoldTriggered:fired}},
      {},'battle.playerEpDamageQuote',{rank:2,stored:false},0);
    assert.equal(r.bubble,fired?'gasp':'cloud');
    assert.equal(r.cry,fired?'loose':'waist');
  }
});

test('playback sample keeps the same lines and original flash strengths across presets and skips',()=>{
  const sampleCase={rank:5,states:[],count:11,mode:'peak',source:'敵行動',seed:32};
  const steps=sample(rows,sampleCase);
  assert.deepEqual(steps,sample(rows,sampleCase));
  assert.equal(steps.length,12);
  assert.deepEqual(steps.map(x=>x.f.level),[5,5,5,5,6,7,7,7,7,7,7,7]);
  const cut={start:100,end:3500,climax:{start:1700,end:3200}};
  const normal=timeline(steps,cut,620),quick=timeline(steps,cut,620,true);
  assert.equal(normal.peakAt,1600);
  assert.ok(quick.total<normal.total);
  assert.deepEqual(quick.events.map(x=>x.card),normal.events.map(x=>x.card));
  const events=normal.events.map(x=>({...x,card:{...x.card,bubble:'pulse'}}));
  const [single,overlap,joined]=variants.map(setting=>cueList(events,{...setting,hold:3000}));
  assert.equal(single[0].end,single[1].start);
  assert.ok(overlap[0].end>overlap[1].start);
  assert.equal(joined[0].joinAt,normal.peakAt);
  assert.equal(joined[0].link.r.text,steps[1].r.text);
  assert.equal(joined.length,6);
  const separate=cueList([{...events[0],card:{bubble:'cloud'}},events[1]],variants[2]);
  assert.equal(separate.length,2);
});
test('preview settings cover selectable scenes without empty or unsupported output',()=>{
  for(const state of ['','Aroused','快楽渇望','Breathless','連続絶頂','イキ地獄','連続アクメ拷問','飢餓','極限疲労'])
  for(const mode of ['peak','below','hold','holdBelow','stored'])
  for(const gag of [true,false])
  for(const source of ['敵行動','カード','挿入','侵入','その他'])
  for(const rank of [1,3,4,5,7]){
    if(mode.toLowerCase().includes('below')&&rank>4)continue;
    const steps=sample(rows,{rank,mode,source,states:[state,...(gag?['Gagged']:[])],count:3,seed:32});
    assert.equal(steps.length,mode==='peak'||mode==='stored'?4:1,JSON.stringify({state,mode,gag,source,rank}));
    assert.ok(steps.every(step=>reactionStyles[step.card.bubble]&&cry[step.card.cry]));
  }
});
