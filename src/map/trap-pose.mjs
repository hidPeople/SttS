import {faceSpace,nearEye,farEye,lips} from './walker/face.mjs';
import {curve,along} from './road-curve.mjs';
import {routeSteps,gaitAt,footPose,resting,unit} from './walker/sequence.mjs';
import {pose,transforms,legAngles,hipContour} from './walker/rig.mjs';

export const expression=`<g transform="${faceSpace}">
  <defs><radialGradient id="rouge"><stop stop-color="#fa3659" stop-opacity=".93"/><stop offset="1" stop-color="#ff6786" stop-opacity="0"/></radialGradient></defs>
  <path fill="#ffcfb4" d="${nearEye}"/>
  <g id="both"><path fill="#ffcfb4" d="${farEye}"/>
    <path d="M241 211Q256 203 270 216M237 197L261 189" stroke="#461831" fill="none" stroke-width="5" stroke-linecap="round"/></g>
  <path id="lid" d="M161 216Q182 200 207 212" stroke="#391731" fill="none" stroke-linecap="round" stroke-width="6"/>
  <path d="M178 192L205 198M163 213L155 209" stroke="#60203b" fill="none" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="184" cy="230" rx="26" ry="14" fill="url(#rouge)"/><ellipse cx="256" cy="228" rx="16" ry="10" fill="url(#rouge)"/>
  <path d="M175 233l4-7m5 8 4-7m5 6 4-6" stroke="#cd3d62" stroke-width="1.8"/>
  <path d="M163 192q-15 18-3 18t3-18" fill="#d1f8ff" stroke="#643953" stroke-width="2"/>
  <g id="grimace"><path fill="#ffcfb4" d="${lips}"/>
    <path d="M216 251Q219 241 225 246Q231 241 238 251" fill="none" stroke="#552039" stroke-linecap="round" stroke-width="3.8"/></g>
  <g id="breath"><path fill="#ffcfb4" d="${lips}"/>
    <path d="M218 249Q224 241 234 246Q234 256 227 256Q221 256 218 249" fill="#ae4359" stroke="#5a2339" stroke-width="2.6"/>
    <path d="M223 252Q227 249 232 251" stroke="#ffa193" stroke-width="2.4" fill="none"/></g>
</g>`;
export const scale=1.25;
export const departure=kind=>kind==='vine'?5630:4080;
export const arrival=kind=>departure(kind)+1760;
export const duration=kind=>arrival(kind)+1720;
const arcs=[300,640].map(x=>curve('side',{x,y:430},{x:x+340,y:430}));
const steps=arcs.map(a=>routeSteps(a,a,scale));
const spreadFeet=[{x:209,y:-12},{x:-209,y:-12}];
const raisedHeight=pose({...resting(0),feet:spreadFeet}).height;
const fallStart=3550,impactTime=3795;
const {sin,cos,atan2,hypot,PI}=Math,rad=PI/180;
const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const move=(x,y,a=0)=>`translate(${x} ${y}) rotate(${a})`;

// Absolute shoulder and forearm directions, measured from vertical.
// Pin the lower piece to the actual elbow of sprite 5. Only the forearm
// can move in front of the torso. Its palm-side ink stays on the back copy.
function arm(j,m,side,weight,upper,lower,reach=1,brace=0){
  const far=side==='far',start=2+(far?32:-31)*m.swing;
  const a=lerp(start,upper,weight);
  const b=lerp(start+(far?-14+10*m.swing:-19-15*m.swing),lower,weight);
  offsetArm(j,side,lerp(a,far?-20:-11,brace),lerp(b,far?-52:-8,brace),
    lerp(lerp(1,reach,weight),far?.76:.91,brace));
}
function offsetArm(j,side,a,b,reach){
  const far=side==='far';
  j[side+'Arm']=move(far?59:-73,far?-246:-248,a);
  j[side+'Hand']=move(13,191,b-a)+` scale(1.57 ${1.57*reach}) translate(-152 -177)`;
}

// Keep the established spread pose and its wrist targets up to release.
function spreadArm(j,m,side,x,y,w,brace){
  const far=side==='far',dx=x-(far?59:-73),dy=y+(far?246:248);
  const r=Math.min(355,Math.max(26,hypot(dx,dy)));
  const a=-atan2(dx,dy)+(far?-1:1)*Math.acos((r*r+191**2-166**2)/(2*r*191));
  const b=-atan2(dx+191*sin(a),dy-191*cos(a));
  arm(j,m,side,w,a/rad,(a+atan2(sin(b-a),cos(b-a)))/rad,1,brace);
}

// Bend the legs under the pelvis, with the feet turned out and knees
// close together. The shin swings away from the viewer, behind the thigh.
function kneel(j,m,state,fold,height,lean){
  let hipPath;
  for(const [i,side] of ['far','near'].entries()){
    const sign=i?-1:1;
    const initial=legAngles(m.height,state.feet[i]);
    const kneeX=lerp(initial.x,i?38:35,fold);
    const kneeY=lerp(initial.y,i?58:47,fold);
    if(i&&fold>.2)hipPath=hipContour(kneeX,kneeY,lean);
    const ankleX=lerp(initial.dx,sign*120,fold);
    const ankleY=lerp(initial.dy,i?-2:40,fold);
    const segment=(x,y,dx,dy,axis,length,anchor)=>
      move(x,y,(-atan2(dx,dy)+axis)/rad)+` scale(1.5 ${hypot(dx,dy)/length}) translate(${anchor})`;
    j[side+'Thigh']=segment(0,0,kneeX,kneeY,-atan2(11,113),hypot(11,113),'-156 -32');
    j[side+'Knee']=move(kneeX,kneeY);
    j[side+'Shin']=segment(kneeX,kneeY,ankleX-kneeX,ankleY-kneeY,atan2(6,95),hypot(6,95),'-145 -145');
    j[side+'Boot']=move(ankleX,ankleY,-sign*fold*(i?92:73))+' scale(1.5) translate(-139 -240)';
  }
  j.root=move(875,1460-height);
  return hipPath;
}

export function trapPose(kind,t,style='hug',sample){
  const fog=kind==='mist',pool=kind==='pool',vine=kind==='vine';
  const exit=departure(kind),i=t<3160?0:1;
  const progress=clamp((t-(i?exit:350))/1760);
  const gait=sample?.state&&sample.x!==undefined?null:gaitAt(steps[i],progress);
  const state=sample?.state??(progress>0&&progress<1?footPose(gait,arcs[i],scale):resting(t/2400));
  const x=sample?.x??along(arcs[i],gait.p).x;
  const enter=ease((t-1760)/410);
  const depth=pool?ease(sample?.immersion??(175-Math.abs(x-640))/109):0;
  const release=vine?ease((t-3530)/135):0;
  const bind=vine?enter*(1-release):0;
  const fall=vine?clamp((t-fallStart)/(impactTime-fallStart)):0;
  const rise=vine?ease((t-4720)/770):0;
  const fold=ease((fall-.18)/.82)*(1-rise);
  const spread=vine?enter*(1-ease(fall)):0;
  if(spread)state.feet.forEach((foot,i)=>{foot.x=lerp(foot.x,spreadFeet[i].x,spread);foot.y+=spread*spreadFeet[i].y;});
  const m=pose(state),j=transforms(state);
  const px=scale*unit;
  const reaction=(pool?ease((t-1260)/460):enter)*(1-ease((t-arrival(kind)-340)/600));
  let hipPath;
  let y=430+depth*(m.height*px+1.4*sin(t*.012)),front=false;
  let tilt=(fog?-9:8)+(vine?3:1.4)*sin(t*.027);
  if(fog){
    const up=ease((t-1580)/430),down=ease((t-2770)/765);
    const cough=start=>ease((t-start)/110)*(1-ease((t-start-110)/200));
    const pulse=cough(2050)+.78*cough(2390);
    const lean=up*(1-down)*(7+14*pulse)*(sample?.cough??1);
    j.torso=j.back=move(0,m.bob+18*pulse,m.lean+lean);
    arm(j,m,'near',up,lerp(-67+5*pulse,5,down),lerp(-181+3*pulse,-122,down));
    arm(j,m,'far',up,lerp(-20,-29,down),lerp(64,74,down));
    front=up>.55;
    tilt=up*(6+3*pulse+down*6)+1.4*sin(t*.009);
  }else if(pool){
    const w=ease((t-1220)/550)*(1-ease((t-4640)/875));
    if(style==='hug'){
      arm(j,m,'near',w,7+3*sin(t*.01),-113+3*cos(t*.01));
      arm(j,m,'far',w,-24,83+4*sin(t*.01));
      front=w>.58;
    }else{
      const sweep=sin((t-1800)*.006);
      arm(j,m,'near',w,31-21*sweep,-55-32*sweep);
      arm(j,m,'far',w,-40-21*sweep,-24+39*sweep);
    }
  }else{
    const brace=ease((t-3660)/165)*(1-ease((t-4780)/480));
    if(spread||brace){
      spreadArm(j,m,'near',-355,-425,spread,brace);
      spreadArm(j,m,'far',337,-425,spread,brace);
    }
    const impact=Math.max(0,t-impactTime);
    const rebound=impact?Math.exp(-impact/135)*sin(impact*.027):0;
    const height=lerp(m.height,110,fold)+16*rebound;
    // Move the pelvis ballistically, independently of the shortening legs.
    const peak=63+2*sin(Math.min(fallStart,t)*.044);
    if(!fall)y-=peak*enter;
    else if(fall<1)y+=height*px-lerp(peak+raisedHeight*px,110*px,fall**2);
    if(fold)j.tail='rotate('+(35*fold)+') '+j.tail;
    const lean=fold*(10+8*Math.exp(-impact/160))+12*sin(PI*rise);
    if(fold){
      hipPath=kneel(j,m,state,fold,height,m.lean+lean);
      j.torso=j.back=move(0,m.bob,m.lean+lean);
    }
    tilt+=fold*(6+8*Math.exp(-impact/180));
  }
  if(vine&&bind&&sample?.shake){
    const r=sample.shake*bind;
    y-=r*3;
    j.torso=j.back=move(7*r,m.bob,m.lean+3*r);
    tilt+=4*r;
  }
  const turn=tilt*reaction;
  j.head+=' rotate('+turn+')';
  j.rightHair='rotate('+turn+' 0 -319) '+j.rightHair;
  const legs=pool?state.feet.map((foot,index)=>{
    const hip=index?-59:62;
    const leg=legAngles(m.height,foot);
    return [[hip,21],[hip+leg.x,21+leg.y],[hip+leg.dx,21+leg.dy]]
      .map(([u,v])=>[u*px,(v-m.height)*px]);
  }):[];
  return {x,y,j,front,depth,fold,hipPath,bind,reaction,legs,height:m.height*px+430-y,
    grimace:pool||(vine&&t>=impactTime),breath:fog&&t>=2770,raised:fog&&t>=1740&&t<3270};
}
