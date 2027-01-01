import {normalFace} from './face.mjs';

/** Articulated cut-paper parts. All coordinates refer to 320px source cells. */
const rad=Math.PI/180;
const move=(x,y,a=0)=>`translate(${x} ${y}) rotate(${a})`;
const piece=(x,y,a,k,px,py,flip=false)=>
  move(x,y,a)+` scale(${flip?-k:k} ${k}) translate(${-px} ${-py})`;

function joint(id,x,y,r,upper){
  return `<clipPath id="${id}"><rect width="320" y="${upper?0:y}" height="${upper?y:320-y}"/><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>`;
}
// The original torso has a second black contour around the open leg holes.
// Follow the top edge of each hole, leaving the thigh visible up to the hem.
export const clips=joint('upper',152,177,25,true)+joint('lower',152,177,25,false)
  +joint('thigh',145,145,26,true)+joint('shin',145,145,26,false)
  +'<clipPath id="hip-seam"><rect y="32" width="320" height="288"/></clipPath>'
  +joint('calf',139,240,26,true)+joint('boot',139,240,26,false)
  +'<clipPath id="shorts"><path d="M0 0H320V276H246Q224 274 176 298L168 302L155 298Q105 273 72 278H0Z"/></clipPath>';

const length1=Math.hypot(11,113)*1.5,length2=Math.hypot(6,95)*1.5;
const sole=93,hipY=21,restHeight=420;
export function legAngles(height,foot){
  const dx=foot.x,dy=height-hipY-sole+foot.y;
  const dist=Math.hypot(dx,dy);
  const angle=-Math.atan2(dx,dy);
  const bend=Math.acos(Math.max(-1,Math.min(1,(dist*dist+length1**2-length2**2)/(2*dist*length1))));
  const thigh=angle-bend;
  const x=-length1*Math.sin(thigh),y=length1*Math.cos(thigh);
  return {x,y,dy,dx,thigh:thigh/rad,shin:-Math.atan2(dx-x,dy-y)/rad};
}

export function pose({phase,amount:w,feet}){
  const a=phase*2*Math.PI;
  const idle=w?0:a;
  const mix=(rest,stride)=>rest+(stride-rest)*w;
  // Lower the hip enough for BOTH legs to reach their ground contacts.
  const limit=foot=>hipY+sole-foot.y+Math.sqrt((length1+length2-3)**2-foot.x**2);
  const height=Math.min(restHeight-44*w*Math.cos(a)**2,...feet.map(limit));
  return {height,bob:w?0:3*Math.sin(2*idle),lean:mix(1.2*Math.sin(idle),4+1.6*Math.sin(a*2-.6)),
    swing:-w*Math.cos(a),tail:mix(8*Math.sin(idle-.6),9*Math.sin(a-.8)),
    hair:mix(4.8*Math.sin(idle*2-.4),8*Math.sin(2*a-.7)),
    flap:mix(7*Math.sin(idle*3-.8),11*Math.sin(2*a+.4))};
}

// Named transforms keep the map's SVG tree and texture references stable.
// The offline sprite preview uses the very same pins and leg solver.
export function transforms(state){
  const m=pose(state);
  const torso=move(0,m.bob,m.lean),head=move(0,-319,-m.lean*.52);
  const t={
    root:move(875,1460-m.height),
    torso,head,back:torso,
    rightHair:head+' '+piece(64,-58,2-m.hair*.65,.96,244,119,true),
    leftHair:piece(-151,-48,1+m.hair,1.33,244,119),
    tail:piece(-78,-38,2+m.tail,1.89,298,126),
    wing:piece(-40,-57,8+m.flap,1.26,298,201),
    nearArm:move(-73,-248,2-31*m.swing),
    nearHand:piece(13,191,-19-15*m.swing,1.57,152,177),
    farArm:move(59,-246,2+32*m.swing),
    farHand:piece(13,191,-14+10*m.swing,1.57,152,177),
  };
  for(const [i,side] of ['far','near'].entries()){
    const foot=state.feet[i];
    const {x,y,dx,dy,thigh,shin}=legAngles(m.height,foot);
    t[side+'Thigh']=piece(0,0,thigh-Math.atan2(11,113)/rad,1.5,156,32);
    t[side+'Knee']=move(x,y);
    t[side+'Shin']=piece(x,y,shin+Math.atan2(6,95)/rad,1.5,145,145);
    t[side+'Boot']=piece(dx,dy,foot.lift*.18,1.5,139,240);
  }
  return t;
}

export function cutPaper(state){
  const t=transforms(state);
  const group=(name,art)=>`<g data-joint="${name}" transform="${t[name]}">${art}</g>`;
  const part=(id,clip='')=>clip.split(' ').reduce((art,key)=>key?`<g clip-path="url(#${key})">${art}</g>`:art,`<use href="#part${id}" xlink:href="#part${id}"/>`);
  const fixed=(id,transform,clip)=>`<g transform="${transform}">${part(id,clip)}</g>`;
  function leg(side,id,hip){
    // The rounded pin closes the outer bend even when both cut edges rotate away.
    const knee=`<circle r="40" fill="${id===7?'#67263f':'#563a43'}" stroke="#250f1e" stroke-width="6"/>`;
    const socket='<circle r="55" fill="#ffd4c0" stroke="#250f1e" stroke-width="6"/>';
    return `<g transform="${move(hip,hipY)}">`+socket+group(side+'Knee',knee)
      +group(side+'Thigh',part(id,'thigh hip-seam'))+group(side+'Shin',part(id,'shin calf'))
      +group(side+'Boot',part(id,'boot'))+'</g>';
  }
  // Palm side of the distant fist, in the forearm's local coordinates.
  const fingers='<path d="M159 295Q156 290 157 285 M173 296Q170 290 171 284 M186 295Q184 291 184 286 M198 278Q189 275 184 267" fill="none" stroke="#9b5450" stroke-width="3.3" stroke-linecap="round" opacity=".8"/>';
  const arm=side=>group(side+'Arm',fixed(5,piece(0,0,-2,1.57,148,55),'upper')
    +group(side+'Hand',part(5,'lower')+(side==='far'?fingers:'')));
  const head=group('head',group('leftHair',part(2))+fixed(1,piece(0,0,0,1.82,178,268))+normalFace);
  return group('root',group('tail',part(9))+group('wing',part(3))
    +group('back',group('rightHair',part(2))+arm('far'))
    +leg('far',7,62)+leg('near',8,-59)
    +group('torso',fixed(4,piece(0,0,0,1.34,160,264),'shorts')+arm('near')+head));
}

// The thigh texture starts at (156,32) and the ink at its cut spans
// x=118..195. Overlap by a few texels and leave the join itself unstroked.
export function hipContour(kneeX,kneeY,leanDegrees){
  const angle=Math.atan2(kneeX,kneeY)+Math.atan2(11,113);
  const lean=leanDegrees*rad;
  const depth=Math.max(0,Math.min(1,(angle+lean-.45)/1.2));
  // Project the rear edge of the waistband into the thigh's moving axes.
  // Keep both sides monotone, even at maximum backward lean.
  const dx=59-113*Math.cos(lean),dy=-21-113*Math.sin(lean);
  const rear=156+Math.max(-8,Math.min(21,(dx*Math.cos(angle)-dy*Math.sin(angle))*.36));
  const top=Math.max(-22,Math.min(4,32+(dx*Math.sin(angle)+dy*Math.cos(angle))*.76));
  const x=156+(rear-156)*depth,y=6+(top-6)*depth;
  return 'M119 38 C119 18 126 '+y+' '+x+' '+y+' C'+(x+(193-x)*.8)+' '+y+' 193 10 193 38';
}

// The shorts are part of the torso texture. In a crouch, paint that texture
// between the legs, leaving the hip socket below it and both arms independent.
export function bindFoldedLeg(actor){
  const torso=actor.querySelector('[data-joint="torso"]');
  const thigh=actor.querySelector('[data-joint="nearThigh"]');
  const leg=thigh.parentNode;
  const cap=actor.ownerDocument.createElementNS(actor.namespaceURI,'path');
  cap.setAttribute('fill','#fdd3bf');
  cap.setAttribute('stroke','#290d16');
  cap.setAttribute('stroke-width','4.5');
  cap.setAttribute('stroke-linecap','round');
  const body=torso.firstElementChild;
  const socket=leg.firstElementChild;
  const layer=actor.ownerDocument.createElementNS(actor.namespaceURI,'g');
  layer.setAttribute('data-folded-body','');
  leg.before(layer);
  let active=false;
  return (j,folded,contour)=>{
    if(folded&&contour){
      if(!cap.parentNode)thigh.prepend(cap);
      cap.setAttribute('d',contour);
    }else if(cap.parentNode)cap.remove();
    if(folded!==active){
      active=folded;
      if(active){
        socket.setAttribute('transform',leg.getAttribute('transform'));
        layer.before(socket);
        layer.append(body);
      }else{
        socket.removeAttribute('transform');
        leg.prepend(socket);
        torso.prepend(body);
      }
    }
    if(active)layer.setAttribute('transform',j.torso);
  };
}
