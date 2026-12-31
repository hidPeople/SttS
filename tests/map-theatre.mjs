import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {pose,legAngles,cutPaper,transforms} from '../tools/map-simulator/walker/rig.mjs';
import {unit,resting,routeSteps,gaitAt,footPose} from '../tools/map-simulator/walker/sequence.mjs';
import {curve,along} from '../tools/map-simulator/road-curve.mjs';
import {player,walkPlayer} from '../tools/map-simulator/walker.mjs';
import {defaults} from '../tools/map-simulator/graph.mjs';
import {loadModule,gameData,page} from '../tools/map-simulator/build.mjs';

const {createRun}=await loadModule('simulation.mjs');
const {snapshot,modes}=await loadModule('projection.mjs');
const {layout,landscape,walkFrame,feeders,roadArt,setFocus}=await loadModule('stage.mjs');
const {unselectedOpacity,nearTileOpacity,tracks,scrollSteps,scrollFrame}=await loadModule('scroll-route.mjs');
const game=await gameData();
test('map player keeps its contact and layers the unmirrored far hand behind both legs',async()=>{
  const sprite=player();
  const url=new URL(sprite.match(/href="([^"]+)"/)[1],new URL('../docs/outputs/map-theatre.html',import.meta.url));
  const sheet=await sharp(fileURLToPath(url)).metadata();
  assert.deepEqual([sheet.width,sheet.height,sheet.hasAlpha],[960,960,true]);
  assert.match(sprite,/data-joint="farThigh"[^>]*>[^]*?href="#part7"/);
  assert.match(sprite,/data-joint="nearThigh"[^>]*>[^]*?href="#part8"/);
  const rest=resting(0);
  assert.match(transforms(rest).farHand,/scale\(1\.57 /);
  assert.match(transforms(rest).nearHand,/scale\(1\.57 /);
  const layers=[...sprite.matchAll(/data-joint="(\w+)"/g)].map(m=>m[1]);
  const order=['rightHair','farHand','farThigh','nearThigh','torso','nearHand','head'];
  assert.deepEqual(layers.filter(name=>order.includes(name)),order);
  assert.equal(transforms(resting(.2)).back,transforms(resting(.2)).torso);
  assert.notEqual(cutPaper(resting(.3)),cutPaper(rest));
  const joints=Array.from(sprite.matchAll(/data-joint="(\w+)"/g),m=>({
    dataset:{joint:m[1]},setAttribute(k,v){assert.equal(k,'transform');this.value=v}
  }));
  const actor={querySelectorAll:()=>joints};
  const arc=curve('side',{x:0,y:0},{x:418,y:-61});
  const plan=routeSteps(arc,arc,1.13);
  assert.ok(plan.steps>routeSteps(arc,arc,1.5).steps);
  for(const end of [0,1]){
    walkPlayer(actor,footPose(gaitAt(plan,end),arc,1.13));
    assert.deepEqual(Object.fromEntries(joints.map(j=>[j.dataset.joint,j.value])),transforms(rest));
  }
});
test('support foot stays over its original road point throughout camera motion',()=>{
  const run=sample(),view=snapshot(run,defaults);
  for(const move of view.options){
    run.act(move.id);
    const before=layout('side',view),after=layout('side',snapshot(run,defaults));
    const paths=tracks(before,after),plan=scrollSteps(paths,before,after);
    for(let i=0;i<=plan.steps;i++){
      for(const part of [.01,.25,.5,.75,.99]){
        const progress=(i+part)/(plan.steps+1);
        const frame=scrollFrame(paths,before,after,progress*.84,plan);
        const {actor,pos,pose:state}=frame;
        const arc=curve('side',pos[view.origin],pos[move.id]);
        const anchor=along(arc,plan.contacts[i]);
        const foot=state.feet[i%2],k=unit*actor.s;
        const lane=i===0||i===plan.steps?0:i%2?30:-31;
        assert.equal(foot.lift,0);
        assert.ok(Math.abs(actor.x+(foot.x-lane)*k-anchor.x)<1e-6);
        assert.ok(Math.abs(actor.y+foot.y*k-anchor.y)<1e-6);
        const {height}=pose(state);
        for(const f of state.feet){
          const {x,y,dx,dy}=legAngles(height,f);
          assert.ok(dy>0);
          assert.ok(Math.abs(Math.hypot(dx-x,dy-y)-Math.hypot(6,95)*1.5)<1e-6);
        }
      }
    }
    run.undo();
  }
});
function sample(){
  const run=createRun(defaults,'0059',game);
  assert.ok(run.act('1-0')&&run.act('win'));
  return run;
}
test('comparison page contains the overview, unique control IDs and one valid script',async()=>{
  const html=await page(true);
  const [body,script]=html.split('<script>');
  assert.doesNotThrow(()=>new Function(script.split('</script>')[0]));
  const ids=Array.from(body.matchAll(/ id="([^"]+)"/g),m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const id of ['scene','board','step','again','views','director','decision'])assert.ok(ids.includes(id));
  assert.doesNotMatch(html,/__GAME__|__BRUSH__|__THEATRE__/);
  assert.match(html,/data:image\/webp;base64,/);
});
test('all views share three choices, a road trap and a single instance of a merged destination',()=>{
  const run=sample(),view=snapshot(run,defaults);
  assert.deepEqual(view.options.map(t=>t.type),['battle','gate','event']);
  assert.equal(view.options[1].road,'道中の罠');
  assert.ok(view.options.every(t=>t.route.includes('3-2')));
  assert.equal(view.tiles.filter(t=>t.id==='3-2').length,1);
  for(const mode of modes){
    const svg=landscape(layout(mode,view));
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
    const ids=new Set(Array.from(svg.matchAll(/ id="([^"]+)"/g),m=>m[1]));
    for(const ref of svg.matchAll(/(?:href="#|url\(#)([\w-]+)/g))assert.ok(ids.has(ref[1]),ref[1]);
    assert.equal(svg.match(/data-place="3-2"/g).length,1);
    const stack=[];
    for(const [tag,name] of svg.matchAll(/<\/?(\w+)\b[^>]*>/g)){
      if(tag.startsWith('</'))assert.equal(stack.pop(),name);
      else if(!tag.endsWith('/>'))stack.push(name);
    }
    assert.deepEqual(stack,[]);
  }
});
test('merge approaches keep ordinary road strokes and gain opacity only near the tile',()=>{
  const run=sample();
  run.act('2-2');run.act('pass');
  const view=snapshot(run,defaults);
  const tile=view.tiles.find(t=>t.feeds.length);
  const strokes=svg=>[...svg.matchAll(/<path d="[^"]+" (stroke="[^>]+)\/>/g)].map(m=>m[1]);
  for(const mode of modes){
    const plan=layout(mode,view);
    const normal=roadArt(plan.roads.find(r=>r.layer===0),mode);
    const merge=feeders({...tile,feeds:tile.feeds.slice(0,1)},mode);
    assert.equal(strokes(merge).length,4);
    assert.deepEqual(strokes(merge),strokes(normal));
    assert.ok(merge.includes('opacity="'+nearTileOpacity+'"'));
    assert.ok(nearTileOpacity>unselectedOpacity&&nearTileOpacity<.5);
    assert.match(merge,/mask="url\(#incoming-road\)"/);
    const masks=landscape(plan).match(/<radialGradient id="approach"[^]*?<mask id="past-road"[^]*?<\/mask>/)[0];
    const fades=[...masks.matchAll(/<stop [^>]*stop-color="white" stop-opacity="([^"]+)"/g)];
    assert.equal(fades.length,3);
    assert.ok(fades.every(([,opacity])=>Math.abs(+opacity*nearTileOpacity-unselectedOpacity)<1e-6));
    assert.match(merge,/var\(--route-blur\)/);
    assert.doesNotMatch(merge,/shine|animate|focusable/);
  }
});
test('fog hides unknown types, traps, gates, danger and future rows; inspection reveals them',()=>{
  const run=sample();
  const blind={...defaults,kindSight:0,gateSight:0,roadSight:0,dangerSight:0,layoutSight:1};
  const view=snapshot(run,blind);
  assert.equal(view.tiles.length,4);
  assert.ok(view.options.every(t=>t.type==='hidden'&&!t.road&&!t.trap&&!t.side&&!t.risk));
  const open=snapshot(run,blind,true);
  assert.equal(open.options[0].risk,1);
  assert.equal(open.options[1].side,'地下闘技場');
  assert.ok(open.tiles.some(t=>t.layer===3));
});
test('the same travel can be reconstructed without replaying traps or changing the run',()=>{
  const run=sample(),before=snapshot(run,defaults);
  assert.ok(run.act('2-1'));
  const after=snapshot(run,defaults),state=structuredClone(run.s);
  assert.match(after.notice,/道中の罠・/);
  for(const mode of modes){
    const plan=layout(mode,before), start=plan.pos[before.origin],end=plan.pos[after.origin];
    for(const t of [0,.1,.4,.6,.8,1]){
      const f=walkFrame(mode,start,end,t);
      assert.ok(Object.values(f).every(Number.isFinite));
      if(t===0||t===1){
        assert.equal(f.x,start.x);
        assert.ok(Math.abs(f.y-start.y)<1e-6);
        assert.ok(Math.abs(f.tx+(t?end:start).x*f.zoom-start.x)<1e-6);
      }
    }
  }
  assert.deepEqual(run.s,state);
  assert.ok(run.act('enter'));
  assert.equal(snapshot(run,defaults).place,'地下闘技場');
  assert.ok(run.act(run.actions()[0].id));
  assert.ok(run.act('lose')&&run.act('escape'));
  const back=snapshot(run,defaults);
  assert.equal(back.origin,after.origin);
  assert.equal(back.phase,'move');
  assert.equal(back.notice,null);
  assert.equal(back.place,'監獄');
});
test('every clickable option corresponds to a reachable edge through full runs',()=>{
  for(let i=0;i<60;i++){
    const c={...defaults,mode:['attach','node','mixed'][i%3],width:1+i%6};
    const run=createRun(c,'walk-'+i,game);
    for(let n=0;run.s.phase!=='clear';n++){
      assert.ok(n<120);
      const view=snapshot(run,c),choices=run.actions().filter(a=>!a.disabled);
      if(view.phase==='move'){
        assert.deepEqual(view.options.map(t=>t.id),choices.map(a=>a.id));
        for(const mode of modes){
          const plan=layout(mode,view);
          for(const road of plan.roads)assert.ok(Number.isFinite(road.point.x+road.point.y));
          for(const t of view.options){
            const {x,y}=plan.pos[t.id];
            assert.ok(x>120&&x<1160&&y>160&&y<600);
          }
        }
      }
      assert.ok(run.act(choices[view.phase==='move'?i%choices.length:0].id));
    }
  }
});

test('animated dashes stop at the next choice unless hovering a reachable continuation',()=>{
  const plan=layout('gallows',snapshot(sample(),defaults)), choice=plan.view.options[0];
  const roads=plan.roads.map(({from,to,layer})=>({from,to,depth:String(layer),history:''}));
  roads.push({from:'past',to:plan.view.origin,depth:'-1',history:'taken'});
  const groups=roads.map(dataset=>({dataset,style:{},classList:{toggle(name,on){this[name]=on;}}}));
  const root={querySelectorAll:()=>groups};
  const flowing=()=>groups.filter(g=>g.classList.flow).map(g=>g.dataset);
  setFocus(root,plan,null,3);
  const next=roads.filter(r=>r.depth==='0');
  assert.equal(next.length,3);
  assert.deepEqual(flowing(),next);
  setFocus(root,plan,choice.id,3);
  assert.ok(flowing().some(r=>r.from===choice.id));
  assert.ok(flowing().every(r=>r.depth==='0'?r.to===choice.id:choice.route.includes(r.from)&&choice.route.includes(r.to)));
  setFocus(root,plan,null,3,1);
  assert.deepEqual(flowing(),next);
  plan.view.phase='rest';
  setFocus(root,plan,null,3);
  assert.equal(flowing().length,0);
  assert.doesNotMatch(landscape(plan),/animate attributeName="stroke-dashoffset"/);
});
test('stone study keeps its three independent material choices outside the regular theatre',async()=>{
  const html=await page(true,true);
  assert.doesNotThrow(()=>new Function(html.split('<script>')[1].split('</script>')[0]));
  for(const key of ['石畳の吊り牢','崩れ岩の洞穴','石造りの獄廊','cave.png'])assert.ok(html.includes(key));
  assert.ok(html.includes('石畳・岩棚・洞穴'));
  assert.ok(html.includes('現行　城への道'));
  assert.ok(!(await page(true)).includes('石畳の吊り牢'));
  const image='assets/image/map/studies/cave.png';
  if(existsSync(image)){
    const sheet=await sharp(image).metadata();
    assert.deepEqual([sheet.width,sheet.height],[1254,1254]);
  }
});
