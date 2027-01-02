import test from 'node:test';
import assert from 'node:assert/strict';
import {clips,duration,sample,peakAt,canPeak,pokeDuration} from '../tools/map-simulator/rest-poses.mjs';
import {resting,unit} from '../src/map/walker/sequence.mjs';
import {hipContour,transforms} from '../src/map/walker/rig.mjs';
import {scale,trapPose} from '../src/map/trap-pose.mjs';
import {normalFaceAt,bindNormalFace} from '../src/map/walker/face.mjs';
import {hipOptions,capPath} from '../tools/map-simulator/hip-study.mjs';

import {calmPose,pokePose} from '../src/map/rest-motion.mjs';
import {weakGait,shiftPose,pantReaction,pantPokeDuration} from '../src/map/rest-poses.mjs';

test('aftershock gestures share the normal balancing motion and return directly to the braced pose',()=>{
  for(const [kind,end] of Object.entries(pantPokeDuration)){
    const faces=new Set(),clock=2370;
    let minHeight=Infinity,maxHeight=0;
    for(let t=0;t<=end;t+=10){
      const f=pantReaction(kind,t,clock+t);
      minHeight=Math.min(minHeight,f.height);
      maxHeight=Math.max(maxHeight,f.height);
      faces.add(f.face);
      assert.ok(f.armDepth>.4&&f.armDepth<1.4);
      if(kind==='step')assert.ok(f.lean>12);
      if(kind==='balance'&&t>=130&&t<=1410){
        const normal=sample('idle',t,false,'balance');
        assert.deepEqual(f.j,normal.j);
        assert.equal(f.hipPath,normal.hipPath);
        assert.equal(f.face,normal.face);
      }
      assert.doesNotMatch(Object.values(f.j).join(' '),/NaN|undefined|Infinity/);
      assert.ok(Math.abs(f.legs[0][2][1]+93*unit*scale)<1e-6);
      if(t===0||t===end)assert.deepEqual(f.j,sample('pant',3000,false,null,0,clock+t).j);
    }
    assert.ok(maxHeight-minHeight>10*unit*scale);
    if(kind==='step')assert.ok(maxHeight<=350*unit*scale);
    else assert.ok(maxHeight<420*unit*scale);
    assert.ok(!faces.has('normal')&&!faces.has('smile'));
    assert.equal(faces.has('startled'),kind==='balance');
  }
});

test('rest stays low between repetitions, even when changing the supporting leg',()=>{
  const poses=[0,1,2,3,4].map(calmPose);
  assert.deepEqual(poses,['kneel','sit','squat','sit','squat']);
  for(let i=1;i<poses.length;i++){
    const a=sample(poses[i-1],3000),b=sample(poses[i],2000);
    for(let step=0;step<=40;step++){
      const f=shiftPose(a,b,step/40);
      assert.ok(f.height<235*unit*scale);
      assert.doesNotMatch(Object.values(f.j).join(' '),/undefined|Infinity|NaN/);
      for(const [hip,knee,ankle] of f.legs){
        assert.ok(ankle[1]<0&&knee[1]<0&&hip[1]<0);
        assert.ok(Math.hypot(knee[0]-ankle[0],knee[1]-ankle[1])>110*unit*scale);
      }
    }
  }
});
test('poke odds include both endpoints and the weak gait leaves route contacts intact',()=>{
  for(const [pct,value,want] of [[0,0,'balance'],[50,.499,'step'],[50,.5,'balance'],[100,.999,'step']])
    assert.equal(pokePose({pokeStepPercent:pct},()=>value),want);
  const state=resting(.3);
  state.feet[0]={x:10,y:4,lift:0};
  state.feet[1]={x:0,y:-40,lift:40};
  const before=structuredClone(state);
  const walk=weakGait(state,1000,.25,1);
  assert.deepEqual(state,before);
  const [,x,y]=/translate\(([^ ]+) ([^)]+)\)/.exec(walk.j.farBoot);
  assert.equal(+x,10);
  assert.ok(Math.abs(+y-(walk.height/(unit*scale)-21-93+4))<.001);
});

const angle=transform=>Number(/rotate\(([^)]+)\)/.exec(transform)[1]);

test('the live contour follows every foreground thigh and clears on standing',()=>{
  for(const [id,poke,at] of [['sleep',null,3000],['sit',null,2100],['squat',null,1800],
    ['vine',null,5100],['idle','balance',655]]){
    const f=sample(id,at,true,poke);
    assert.match(f.hipPath,/^M119 38 C/);
    assert.doesNotMatch(f.hipPath,/NaN|Infinity|undefined/);
    if(id==='vine'){
      assert.equal(f.hipPath,trapPose('vine',at-680).hipPath);
    }else{
      const [hip,knee]=f.legs[1];
      assert.equal(f.hipPath,hipContour(knee[0]-hip[0],knee[1]-hip[1],f.lean));
    }
    for(const t of [0,duration(id)])assert.equal(sample(id,t,true,poke).hipPath,undefined);
  }
  for(const kind of ['pool','mist','vine']){
    for(let t=0;t<7200;t+=17){
      const f=trapPose(kind,t);
      assert.equal(!!f.hipPath,kind==='vine'&&f.fold>.2);
    }
  }
  assert.equal(sample('idle',415,true,'step').hipPath,undefined);
});

test('hip study: the fixed and waist-following contours meet the same cut without a seam',()=>{
  assert.deepEqual(hipOptions.map(([key])=>key),['base','A','B','C','D']);
  const fixed=capPath('B',sample('sit',2100));
  const tops=[];
  for(const peak of [false,true]){
    for(let t=0;t<=duration('sit');t+=17){
      const f=sample('sit',t,peak);
      if(!f.legInFront)continue;
      const curve=capPath('C',f);
      assert.equal(capPath('D',f),curve);
      assert.equal(capPath('B',f),fixed);
      assert.match(curve,/^M119 38 C119 18 .* 193 10 193 38$/);
      assert.doesNotMatch(curve,/NaN|Infinity|undefined|Z/);
      const coordinates=curve.replace(/[MC]/g,'').split(' ').map(Number);
      const xs=coordinates.filter((_,i)=>i%2===0);
      assert.ok(xs.every((x,i)=>i===0||x>=xs[i-1]));
      assert.ok(coordinates[7]<32);
      tops.push(coordinates[7]);
    }
  }
  assert.ok(Math.max(...tops)-Math.min(...tops)>10);
});

test('rest study: pokes keep the support boot fixed and return to the ongoing idle cycle',()=>{
  for(const [kind,end] of Object.entries(pokeDuration)){
    const at=t=>sample('idle',t,true,kind,1730);
    for(const t of [0,end,end+250])assert.deepEqual(at(t),sample('idle',t,true,null,1730));
    const [support,moving]=at(1).legs.map(leg=>leg[2]);
    for(let t=1;t<end;t+=5){
      const f=at(t);
      assert.doesNotMatch(Object.values(f.j).join(' '),/NaN|Infinity|undefined/);
      for(const axis of [0,1])assert.ok(Math.abs(f.legs[0][2][axis]-support[axis])<1e-6);
      assert.ok(f.legs[1][2][1]<=support[1]+1e-6);
      for(const [hip,knee,ankle] of f.legs){
        assert.ok((knee[0]-hip[0])*(ankle[1]-knee[1])>(knee[1]-hip[1])*(ankle[0]-knee[0]));
      }
    }
    if(kind==='step'){
      assert.ok(at(420).legs[1][2][0]<moving[0]-12);
      assert.equal(at(1120).face,'smile');
    }else{
      assert.ok(at(660).legs[1][2][1]<moving[1]-16);
      assert.ok(at(660).legs[1][2][0]>moving[0]+20);
      assert.equal(at(660).face,'startled');
      assert.notEqual(at(660).j.nearArm,at(760).j.nearArm);
    }
  }
});

test('rest study: the leg covers the costume on the way down and uncovers it on the way up',()=>{
  for(const id of ['sleep','sit','squat']){
    for(const t of [0,7500,3400,1900,4500,0])
      assert.equal(sample(id,t).legInFront,t>=1900&&t<=4500);
  }
  const j=sample('kneel',2500).j;
  const a=angle(j.farArm)*Math.PI/180,b=a+angle(j.farHand)*Math.PI/180;
  const palmY=-246+13*Math.sin(a)+191*Math.cos(a)+166*Math.cos(b);
  assert.ok(palmY<-185&&palmY>-205);
});

test('rest study: normal face blinks in motion, closes lips only at rest and yields to reactions',()=>{
  const opacity=[];
  const children=[0,1].map(i=>({setAttribute(name,value){
    assert.equal(name,'opacity');
    opacity[i]=value;
  }}));
  const paint=bindNormalFace({querySelector:()=>({children})});
  for(let t=0;t<duration('idle');t+=80){
    const waiting=normalFaceAt(t,true);
    assert.deepEqual(normalFaceAt(t,false),{blink:waiting.blink,closed:0});
  }
  paint(3000,true);
  assert.deepEqual(opacity,[0,1]);
  paint(1120);
  assert.deepEqual(opacity,[1,0]);
  paint(1120,true,false);
  assert.deepEqual(opacity,[0,0]);
  paint(3000,true);
  assert.deepEqual(opacity,[0,1]);
});

test('rest study: reach behind the near leg only for the squat and seated gesture',()=>{
  for(const id of ['sit','squat']){
    for(const t of [0,7600,3000,3800,650,1900,7520]){
      const f=sample(id,t);
      assert.equal(f.behindThigh,f.w>=.48);
    }
    assert.equal(sample(id,3000).behindThigh,true);
  }
  for(const id of ['pant','sleep','search','kneel'])assert.equal(sample(id,3000).behindThigh,false);
});

test('rest study: landing hands the expression to the live vine pose until walking',()=>{
  for(const peak of [false,true]){
    assert.equal(sample('vine',4474,peak).face,'tired');
    for(const t of [4475,5100,5390,6309]){
      const f=sample('vine',t,peak);
      assert.equal(f.grimace,true);
      assert.equal(f.face,'landing');
    }
    assert.equal(sample('vine',6310,peak).face,'tired');
  }
});

test('rest study: the seated poses lower from kneeling and curl without reversing either knee',()=>{
  const landing=sample('kneel',1190);
  for(const id of ['sleep','sit']){
    assert.deepEqual(sample(id,1000).legs,landing.legs);
    assert.ok(sample(id,1660).height<landing.height);
    for(let t=0;t<=duration(id);t+=10){
      const f=sample(id,t);
      for(const [i,[hip,knee,ankle]] of f.legs.entries()){
        const cross=(knee[0]-hip[0])*(ankle[1]-knee[1])-(knee[1]-hip[1])*(ankle[0]-knee[0]);
        assert.ok(cross>0&&ankle[0]<knee[0],id+' knee '+i+' at '+t);
        if(t<1000||t>6570)continue;
        for(const axis of [0,1]){
          assert.ok(Math.abs(knee[axis]-landing.legs[i][1][axis])<1e-6);
          assert.ok(Math.abs(ankle[axis]-landing.legs[i][2][axis])<1e-6);
        }
      }
    }
  }
  assert.ok(angle(sample('sleep',3000).j.torso)>65);
  assert.equal(sample('sleep',3000).face,'sleep');
});

test('rest study: forearm wraps around from outside and braced elbows bend together',()=>{
  let last=0;
  for(let t=0;t<=7600;t+=10){
    const g=sample('guard',t);
    assert.equal(g.front,false);
    assert.ok(Math.abs(g.wrap-last)<.13);
    if(g.wrap>0&&g.wrap<1)assert.ok(angle(g.j.farArm)<-20);
    last=g.wrap;
    const f=sample('pant',t);
    assert.ok(angle(f.j.nearHand)<0&&angle(f.j.farHand)<0);
    if(f.w===1){
      assert.ok(Math.abs(angle(f.j.nearHand)-angle(f.j.farHand))<1e-6);
      assert.ok(Math.abs(angle(f.j.nearArm)-angle(f.j.farArm))<8);
    }
  }
  assert.equal(sample('guard',1400).wrap,1);
  assert.equal(last,0);
});

test('rest study: looking down and inspecting the find include independent blinks and lip movement',()=>{
  for(const at of [1100,2540,3460,4910,6240]){
    assert.equal(sample('search',at).blink,1);
    assert.equal(sample('search',at+150).blink,0);
  }
  assert.deepEqual([0,1400,3500,5000,7100].map(t=>sample('search',t).closed),[0,1,0,1,0]);
});

test('rest study: all ten motions are seekable with finite, connected joints',()=>{
  assert.equal(clips.length,10);
  const keys=Object.keys(transforms(resting(0))).sort();
  for(const [id] of clips){
    for(let t=0;t<=duration(id);t+=17){
      const f=sample(id,t);
      assert.deepEqual(Object.keys(f.j).sort(),keys);
      assert.ok(Number.isFinite(f.x+f.y+f.height));
      assert.doesNotMatch(Object.values(f.j).join(' '),/NaN|Infinity|undefined/);
      for(const leg of f.legs??[]){
        for(let i=1;i<=2;i++){
          const length=Math.hypot(...leg[i].map((x,n)=>x-leg[i-1][n]))/(unit*scale);
          assert.ok(length>=55&&length<=180,id+' at '+t+' ms, length '+length);
        }
      }
    }
    assert.deepEqual(sample(id,2300),sample(id,2300));
  }
});

test('rest study: reaction layer, airborne phase and return to walking',()=>{
  for(const [id] of clips.filter(([id])=>canPeak(id))){
    const t=peakAt(id)+105;
    const normal=sample(id,t,false),hit=sample(id,t,true);
    assert.equal(normal.peak.arch,0);
    assert.ok(hit.peak.arch>.8);
    assert.notEqual(normal.j.head,hit.j.head);
    assert.notEqual(normal.j.torso,hit.j.torso);
    if(id==='vine')assert.ok(hit.y<380&&hit.bind===1);
  }
  assert.equal(sample('vine',5100).fold,1);
  assert.equal(sample('vine',6400).fold,0);
  for(const [id,start] of [['vine',6310],['weak',0]]){
    let previous=sample(id,start).x;
    for(let t=start+10;t<=duration(id);t+=10){
      const {x}=sample(id,t);
      assert.ok(x>=previous-1e-6);
      previous=x;
    }
  }
});
