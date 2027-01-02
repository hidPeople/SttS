import {transforms,legAngles,pose,hipContour} from './walker/rig.mjs';
import {idleMs,idleFrames,resting,unit,routeSteps,gaitAt,footPose} from './walker/sequence.mjs';
import {trapPose,scale} from './trap-pose.mjs';
import {curve,along} from './road-curve.mjs';

const {PI,sin,cos,hypot,atan2,acos}=Math;
const rad=PI/180;
const k=unit*scale;
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,w)=>a+(b-a)*w;
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const band=(t,a,b)=>smooth((t-a)/(b-a));
const windowAt=(t,a,b,c,d)=>band(t,a,b)*(1-band(t,c,d));
const move=(x,y,a=0)=>'translate('+x+' '+y+') rotate('+a+')';
const rotate=([x,y],a)=>[x*cos(a*rad)-y*sin(a*rad),x*sin(a*rad)+y*cos(a*rad)];
const blend=(a,b,w)=>a.map((v,i)=>mix(v,b[i],w));
const idlePeriod=idleMs*idleFrames;
export const duration=id=>id==='idle'?idlePeriod*4:id==='vine'?10700:id==='weak'?4700:7600;
export const canPeak=id=>['kneel','squat','sit','vine'].includes(id);
export const peakAt=id=>id==='vine'?2510:3690;
export function pulse(t){
  const arch=windowAt(t,-180,165,1030,1770);
  const wave=windowAt(t,10,105,1350,1640)*(sin(t*.066)+.37*sin(t*.099));
  const kick=windowAt(t,0,75,168,345)+.65*windowAt(t,456,541,605,810)+.42*windowAt(t,901,961,986,1240);
  return {arch,shake:wave*(.22+kick*.8),kick};
}

// The angles use the sprite's downwards axis. Solve the two arms in the
// torso's coordinates. The elbow pole follows the task, not just the side.
function reach(j,side,target,w,pole,projection=1){
  const near=side==='near',sx=near?-73:59,sy=near?-248:-246;
  const dx=(target[0]-sx)/projection,dy=(target[1]-sy)/projection;
  const upper=hypot(13,191),lower=166,l=Math.min(upper+lower-.5,Math.max(65,hypot(dx,dy)));
  const dir=-atan2(dx,dy);
  const a=dir+pole*acos((l*l+upper*upper-lower*lower)/(2*l*upper));
  const b=dir-pole*acos((l*l+lower*lower-upper*upper)/(2*l*lower));
  const angle=mix(2,(a+atan2(13,191))/rad,w);
  const fore=mix(near?-19:-14,(b-a-atan2(13,191))/rad,w);
  j[side+'Arm']=move(sx,sy,angle)+(projection===1?'':' scale('+projection+')');
  j[side+'Hand']=move(13,191,fore)+' scale('+(projection===1?'1.57':(1.57/projection)+' 1.57')+') translate(-152 -177)';
}
function upperBody(j,lean,neck,near,far,w,id){
  j.back=j.torso=move(0,0,lean);
  j.head=move(0,-319,neck);
  j.rightHair=j.rightHair.replace(/^translate\([^)]+\) rotate\([^)]+\)/,j.head);
  if(id==='sit'||id==='squat'){
    // Lift over the thigh before reaching down between the knees. On
    // standing up, withdraw the hand along the same clear path.
    const lower=band(w,.52,1);
    reach(j,'near',blend([36,-103],near,lower),band(w,0,.44),1);
  }else reach(j,'near',near,w,1);
  if(id==='guard'){
    // Clear the outer silhouette with the elbow before crossing the chest.
    // The forearm briefly points towards the camera as it turns inwards.
    const out=band(w,0,.42),hug=band(w,.45,1);
    const upper=2-42*out+17*hug;
    const fore=-12-6*out+139*hug;
    j.farArm=move(59,-246,upper);
    j.farHand=move(13,191,fore-upper)+' scale(1.57 '+1.57*(1-.22*sin(PI*hug))+') translate(-152 -177)';
  }else{
    const parallel=id==='pant'||id==='sleep'||id==='sit';
    // Match the bend of the braced arms despite the far shoulder projecting
    // lower when leaning forward. Both palms retain their own knee target.
    const depth=id==='pant'?mix(1,hypot(far[0]-59,far[1]+246)/hypot(near[0]+73,near[1]+248),w):1;
    reach(j,'far',far,w,parallel?1:-1,depth);
    return depth;
  }
  return 1;
}
// A folded leg foreshortens along its axis only. The same endpoints drive
// both the ink and the optional diagnostic bones and runoff.
function leg(j,i,knee,ankle,boot){
  const s=i?'near':'far';
  const seg=([x,y],[u,v],ax,ay,pin)=>{
    const a=(-atan2(u-x,v-y)+atan2(ax,ay))/rad;
    return move(x,y,a)+' scale(1.5 '+hypot(u-x,v-y)/hypot(ax,ay)+') translate('+pin+')';
  };
  j[s+'Knee']=move(...knee);
  j[s+'Thigh']=seg([0,0],knee,-11,113,'-156 -32');
  j[s+'Shin']=seg(knee,ankle,6,95,'-145 -145');
  if(boot!==undefined)j[s+'Boot']=move(...ankle,boot)+' scale(1.5) translate(-139 -240)';
}
// Keep the step reaction low and let both palms follow the moving knees.
export const pantPokeDuration={step:1220,balance:1800};
function bracedStep(t){
  const recoil=windowAt(t,0,125,150,420);
  const catchStep=windowAt(t,80,335,540,1000);
  const settle=windowAt(t,915,1020,1040,1215);
  const stepLift=(a,b)=>t>a&&t<b?sin(PI*(t-a)/(b-a))**2:0;
  return {
    x:-15*recoil-45*catchStep,
    h:-22*recoil-24*settle-13*catchStep,
    lean:-10*recoil+6*settle+5*catchStep,
    neck:-9*recoil+7*settle,
    travel:-90*catchStep,
    lift:32*stepLift(80,335)+24*stepLift(540,1000),
    face:recoil>.32?'clench':settle>.22?'strain':undefined,
  };
}

function stationary(id,t,peak,clock=t,gesture){
  const state=resting(clock/3100),j=transforms(state);
  const {arch,shake,kick}=peak;
  const sleep=id==='sleep',seated=id==='sit'||sleep;
  // Land on the knees first, settle on the heels, then fold at the hips.
  const w=seated?windowAt(t,180,1000,6570,7400):windowAt(t,180,1190,6070,7400);
  const lower=seated?windowAt(t,1000,1660,5880,6570):0;
  const curl=sleep?windowAt(t,1660,2800,5060,5800):0;
  const work=windowAt(t,1250,1740,5240,5870)*(1-.87*arch);
  const phase=clock*.0073+.8*sin(clock*.002);
  const sway=work*(sin(phase)+.22*sin(phase*2-.4));
  const air=sin(clock*.0036),fine=work*sin(clock*.017),catchBreath=windowAt(t,4780,5380,6060,6550);
  let h=420,x=0,lean=0,neck=0,near=[35,27],far=[-30,-142],front=true;
  switch(id){
    case 'kneel':
      h=218+6*sway+10*arch;x=-34+23*sway+10*arch;
      lean=9-6*sway;neck=10+4*sway;near=[30+7*fine,26+11*fine];
      far=[-2+2*sway,-195+3*sway];
      break;
    case 'squat':
      h=166+8*sway+17*arch;x=-78+6*sway;
      lean=22+4*sway;neck=13;near=[49+8*fine,13+13*fine];far=[146,-73];
      break;
    case 'sleep':
    case 'sit':
      h=mix(218,110+(sleep?0:3*sway),lower);
      x=20-Math.sqrt(152**2+54**2-(h-66)**2);
      lean=mix(9,sleep?mix(17,69,curl):24+5*sway,lower);
      neck=mix(10,sleep?mix(9,15,curl):11,lower);
      near=[47+8*fine,10+12*fine];
      front=false;
      break;
    case 'guard':
      h=394+3*air;lean=9+1.2*sin(t*.047);neck=7+9*sin(t*.002);
      near=[100,-188];front=false;break;
    case 'pant':
      h=342+7*air;x=-45;lean=32+5*air;neck=11-28*catchBreath;
      if(gesture){
        h+=gesture.h;x+=gesture.x;lean+=gesture.lean;neck+=gesture.neck;
      }
      break;
    case 'search':{
      const pick=windowAt(t,1690,2780,3170,4300);
      h=212;x=-49;lean=14+17*pick;neck=18;
      near=[92,-135];far=blend([125,-214],rotate([217,172],-lean),pick);break;
    }
  }
  lean=(lean+air*1.4-arch*27-kick*7+shake*3.5+catchBreath*6)*w;
  neck=(neck+air*2-arch*27-5*kick+shake*4)*w;
  const height=mix(420,h,w)+kick*7+shake*4;
  x=x*w+shake*3;
  j.root=move(875+x,1460-height);
  j.tail='rotate('+(w*15+curl*20)+') '+j.tail;
  j.wing='rotate('+(lean*.75)+') '+j.wing;
  const legs=[];
  for(const i of [0,1]){
    const sign=i?-1:1,hip=i?-59:62;
    const planted=legAngles(420,state.feet[i]);
    let knee=[planted.x,planted.y],ankle=[0,planted.dy],boot=0;
    const folded=seated||id==='kneel'||(id==='search'&&i);
    if(folded){
      // Both shins point back. Keep their contacts fixed while the hip rocks.
      const dx=20-x+sign*12,dy=h-66+(seated?kick*7+shake*4:0);
      knee=blend(knee,[dx,dy],w);
      ankle=blend(ankle,[dx-133,dy-6],w);
      boot=81*w;
    }else{
      const foot={x:-x+sign*w*(id==='squat'?54:12),y:0};
      if(i&&gesture){
        foot.x+=gesture.travel;
        foot.y-=gesture.lift;
        boot=-gesture.lift*.14;
      }
      const a=legAngles(height,foot);
      knee=[a.x,a.y];ankle=[a.dx,a.dy];
    }
    if(id==='pant'||sleep){
      const grip=sleep?curl:1;
      const palm=rotate([hip+knee[0]+(sleep?15:0),21+knee[1]-35],-lean);
      if(i)near=blend([75,-11],palm,grip);
      else far=blend([123,48],palm,grip);
    }
    leg(j,i,knee,ankle,boot);
    legs.push([[0,0],knee,ankle].map(([u,v])=>[(u+hip+x)*k,(v+21-height)*k]));
  }
  if(id==='sit')far=rotate([183,height-24],-lean);
  const armDepth=upperBody(j,lean,neck,near,far,w,id);
  const action=canPeak(id);
  const blink=id==='search'?Math.max(...[1100,2540,3460,4910,6240].map(at=>
    windowAt(t,at-62,at-10,at+21,at+110))):0;
  const closed=id==='search'?windowAt(t,430,780,3100,3380)+windowAt(t,3910,4140,5990,6330):0;
  return {j,armDepth,lean,legInFront:seated?lower>.16:id==='squat'&&w>.36,
    behindThigh:(id==='sit'||id==='squat')&&w>=.48,front:id==='pant'||(front&&w>.38),wrap:id==='guard'?band(w,.26,.45):0,blink,closed,x:640,y:430,height:height*k,legs,
    folded:id==='sit'||sleep||id==='kneel'||id==='search',curl,w,
    face:gesture?.face??(sleep&&curl>.54?'sleep':w<.45?'normal':action?'warm':id==='search'?'normal':'tired')};
}

const path=curve('side',{x:448,y:430},{x:832,y:430});
const plan=routeSteps(path,path,scale);
function tiredWalk(t){
  // The time warp affects gait and position together. The planted foot
  // therefore stays on its contact even when the next step hesitates.
  const u=clamp(t/4250);
  const progress=u-.039*sin(4*PI*u)-.011*sin(8*PI*u);
  const gait=gaitAt(plan,progress);
  const state=footPose(gait,path,scale);
  return {...weakGait(state,t,u,1),x:along(path,gait.p).x};
}

// Use the route's own ground contacts, never a second walking clock.
export function weakGait(input,t,u,strength){
  const state={...input,feet:input.feet.map(foot=>({...foot,y:foot.y+foot.lift*.46*strength}))};
  const j=transforms(state);
  const rise=band(t,0,350)*strength;
  const sag=(1-cos(4*PI*u))*.5,lean=rise*(13+9*sag+3*sin(t*.006));
  const height=mix(420,349-24*sag-10*cos(state.phase*PI*2),rise);
  j.root=move(875,1460-height);
  for(const [i,foot] of state.feet.entries()){
    const a=legAngles(height,foot);
    leg(j,i,[a.x,a.y],[a.dx,a.dy],foot.lift*.11);
  }
  upperBody(j,lean,(9+6*sag)*rise,[-52,81],[-40,-127],rise);
  return {j,front:rise>.35,x:640,y:430,height:height*k,w:1,curl:0,face:'tired',folded:false};
}
export const pokeDuration={step:1780,balance:2120};

function idlePose(t,poke,offset){
  const state=resting(Math.floor((t+offset)/idleMs)%idleFrames/idleFrames);
  const j=transforms(state);
  const frame={j,x:640,y:430,height:420*k,w:0,curl:0,face:'normal',front:false};
  if(!poke||t<=0||t>=pokeDuration[poke])return frame;

  // A short shoulder impulse leads the weight transfer. The far foot stays
  // on its original contact; the near foot either steps back or swings up.
  const balance=poke==='balance',m=pose(state);
  const recoil=windowAt(t,0,128,145,455);
  const catchStep=windowAt(t,90,370,550,1030);
  const returnStep=windowAt(t,220,410,495,790);
  const smile=windowAt(t,815,1070,1380,1730);
  const spread=windowAt(t,68,315,1210,1650);
  const raised=windowAt(t,130,460,1230,1590);
  const flutter=windowAt(t,235,400,1120,1410);
  const phase=(t-340)*.021;
  const wobble=flutter*sin(phase*.56);
  const catchFoot=windowAt(t,1390,1590,1630,1940);
  const settle=windowAt(t,1530,1650,1680,1910);
  const shift=balance?26*raised-19*recoil+8*wobble:-69*catchStep-12*recoil;
  const step=windowAt(t,95,316,710,995);
  const liftArc=(start,end)=>sin(PI*clamp((t-start)/(end-start)))**2;
  const lift=balance?raised*(149+12*wobble):50*liftArc(95,316)+32*liftArc(710,995);
  const travel=balance?raised*(235+11*wobble):-126*step;
  const height=420-(balance?26*raised+10*recoil+36*settle:36*catchStep+19*returnStep+9*smile);
  const lean=m.lean+(balance?-14*recoil-20*spread+5*wobble+9*catchFoot:
    -16*recoil-5*catchStep+14*returnStep+5*smile);
  const nod=-m.lean*.52+8*recoil+(balance?8*raised-4*wobble:7*smile-6*returnStep);
  j.root=move(875+shift,1460-height);
  j.torso=j.back=move(0,m.bob,lean);
  j.head=move(0,-319,nod);
  j.rightHair=j.rightHair.replace(/^translate\([^)]+\) rotate\([^)]+\)/,j.head);
  j.tail='rotate('+(10*recoil-9*catchStep+5*wobble)+') '+j.tail;
  j.wing='rotate('+(lean*.65+flutter*8*sin(phase-.4))+') '+j.wing;
  const legs=[];
  for(const i of [0,1]){
    const hip=i?-59:62;
    const a=legAngles(height,{x:(i?travel:0)-shift,y:i?-lift:0});
    const knee=[a.x,a.y],ankle=[a.dx,a.dy];
    leg(j,i,knee,ankle,i?lift*(balance?-.13:.22):0);
    legs.push([[0,0],knee,ankle].map(([x,y])=>[(x+hip+shift)*k,(y+21-height)*k]));
  }
  function arm(side,upper,fore){
    const near=side==='near';
    j[side+'Arm']=move(near?-73:59,near?-248:-246,2+upper);
    j[side+'Hand']=move(13,191,(near?-19:-14)+fore)+' scale(1.57) translate(-152 -177)';
  }
  if(balance){
    arm('near',87*spread+25*flutter*sin(phase),10*spread+12*flutter*sin(phase-.73));
    arm('far',-79*spread-23*flutter*sin(phase+.82),-10*spread-9*flutter*sin(phase+.15));
    if(t>=105&&t<1670)frame.face='startled';
  }else{
    arm('near',33*catchStep+10*recoil-8*smile,-19*returnStep-20*smile);
    arm('far',-35*catchStep-14*recoil,-13*returnStep);
    if(t>=875&&t<1590)frame.face='smile';
  }
  return {...frame,legs,lean,height:height*k,legInFront:balance&&raised>.28,shadowX:shift*unit};
}

export function pantReaction(kind,elapsed,clock){
  const peak=pulse(-1000);
  if(kind==='step')return {...stationary('pant',3000,peak,clock,bracedStep(elapsed)),peak};

  // Blend into the normal recoil itself, then leave the tilt, foot lift and
  // flutter untouched. As the foot lands, recover onto the knees, not to idle.
  const end=pantPokeDuration.balance;
  const braced={...stationary('pant',3000,peak,clock),peak};
  if(elapsed<=0||elapsed>=end)return braced;
  const balance=sample('idle',elapsed,false,'balance');
  balance.armDepth=1;
  if(elapsed>=128&&elapsed<=1410)return balance;

  // Match the far arm's projected scale to the braced rig at both joins.
  balance.j.farArm+=' scale(1)';
  balance.j.farHand=balance.j.farHand.replace('scale(1.57)','scale(1.57 1.57)');
  const progress=elapsed<128?elapsed/128:(end-elapsed)/(end-1410);
  const f=shiftPose(braced,balance,progress);
  f.armDepth=mix(braced.armDepth,1,smooth(progress));
  f.shadowX=balance.shadowX*smooth(progress);
  f.face=balance.face==='startled'?'startled':'tired';
  return f;
}

export function sample(id,t,enabled=true,poke=null,offset=0,clock=t){
  const p=t-peakAt(id);
  const peak=pulse(enabled&&canPeak(id)?p:-1000);
  let frame;
  if(id==='idle')frame=idlePose(t,poke,offset);
  else if(id==='weak')frame=tiredWalk(t);
  else if(id==='vine'){
    const local=t<2150?t: t<4210?2150+(t-2150)*1380/2060:t-680;
    frame=trapPose('vine',local,'hug',{shake:peak.shake+peak.kick});
    const turn=-23*peak.arch+peak.shake*4;
    frame.j.head+=' rotate('+turn+')';
    frame.j.rightHair='rotate('+turn+' 0 -319) '+frame.j.rightHair;
    frame.j.torso+=' rotate('+(-10*peak.arch+peak.shake*2)+')';
    frame.j.back=frame.j.torso;
    frame.face=frame.grimace?'landing':local<1950?'normal':local<3620?'strain':'tired';
    frame.w=frame.reaction;
    if(t>=6310){
      const walk=tiredWalk(t-6310);
      frame={...frame,...walk,x:640+walk.x-448,bind:0,fold:0,raised:false,depth:0};
    }
  }else frame=stationary(id,t,peak,clock);
  if(frame.legInFront){
    const [hip,knee]=frame.legs[1];
    frame.hipPath=hipContour(knee[0]-hip[0],knee[1]-hip[1],frame.lean);
  }
  frame.peak=peak;
  if(peak.arch>.18)frame.face=peak.kick>.34?'clench':'open';
  return frame;
}

// All three low poses share the same pins. Move the joints, then solve the
// two segments again so the boot never separates from the shin mid-blend.
export function shiftPose(from,to,progress){
  const w=smooth(progress),f={...to,j:{...to.j}};
  const number=/-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
  for(const key of Object.keys(f.j)){
    const a=from.j[key],b=to.j[key];
    if(a===b||a.replace(number,'')!==b.replace(number,''))continue;
    const values=a.match(number).map(Number);
    let i=0;
    f.j[key]=b.replace(number,n=>String(mix(values[i++],+n,w)));
  }
  for(const key of ['lean','height','w','curl'])f[key]=mix(from[key],to[key],w);
  for(const key of ['face','front','legInFront','behindThigh'])if(w<.5)f[key]=from[key];
  f.legs=to.legs.map((legPoints,i)=>{
    const points=legPoints.map((v,n)=>blend(from.legs[i][n],v,w));
    const [hip,knee,ankle]=points;
    // Interpolate both projected bone lengths, not the knee itself. The far
    // shin rotates through almost a right angle between a squat and a sit.
    const length=(pose,n)=>{
      const a=pose.legs[i][n],b=pose.legs[i][n+1];
      return hypot(a[0]-b[0],a[1]-b[1]);
    };
    const thigh=mix(length(from,0),length(to,0),w);
    const shin=mix(length(from,1),length(to,1),w);
    const dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],d=hypot(dx,dy);
    const angle=atan2(dy,dx)-acos(Math.max(-1,Math.min(1,(thigh**2+d**2-shin**2)/(2*thigh*Math.max(d,1e-6)))));
    knee[0]=hip[0]+thigh*cos(angle);
    knee[1]=hip[1]+thigh*sin(angle);
    const relative=p=>p.map((v,n)=>(v-hip[n])/k);
    // Boot translation and rotation already follow the interpolated ankle.
    leg(f.j,i,relative(knee),relative(ankle));
    if(i&&f.legInFront)f.hipPath=hipContour(knee[0]-hip[0],knee[1]-hip[1],f.lean);
    return points;
  });
  return f;
}
