import {bindNormalFace} from './walker/face.mjs';
import {idleSurfaces} from './trap-surface.mjs';
import {unit,idleFrames,idleMs,resting} from './walker/sequence.mjs';
import {clips,cutPaper,transforms} from './walker/rig.mjs';

export function player(){
  const parts=[1,2,3,4,5,7,8,9].map(id=>{
    const i=id-1;
    return `<g id="part${id}" clip-path="url(#walker-cell)"><use href="#walker-sheet" x="${-(i%3)*320}" y="${-Math.floor(i/3)*320}"/></g>`;
  }).join('');
  return `<defs>
    <image id="walker-sheet" width="960" height="960" href="../../assets/sprite/map/steps.webp?parts=1"/>
    <clipPath id="walker-cell"><rect width="320" height="320"/></clipPath>
    ${parts}${clips}
    <filter id="walker-border" filterUnits="userSpaceOnUse" x="-110" y="-180" width="210" height="205">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.55" result="outline"/>
      <feFlood flood-color="#ffedcf"/><feComposite in2="outline" operator="in"/>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter></defs>
    <ellipse rx="31" ry="6" fill="#1a0e2c" opacity=".52"/>
    <g class="walker" filter="url(#walker-border)">
      <g transform="scale(${unit}) translate(-875 -1460)">${cutPaper(resting(0))}</g>
    </g>`;
}

const pins=new WeakMap();
const moving=new WeakSet();
export function followRoad(actor,state,arrived){
  // The camera may continue panning after touchdown. Hand control back to
  // idle immediately, without painting the last walking pose on every frame.
  if(arrived&&!moving.delete(actor))return;
  if(!arrived)moving.add(actor);
  walkPlayer(actor,state);
}

export function walkPlayer(actor,state,waiting=false){
  let rig=pins.get(actor);
  if(!rig){
    const joints=Array.from(actor.querySelectorAll('[data-joint]'),el=>[el.dataset.joint,el]);
    rig={joints,face:bindNormalFace(actor)};
    pins.set(actor,rig);
  }
  const t=transforms(state);
  for(const [key,el] of rig.joints)el.setAttribute('transform',t[key]);
  rig.face(performance.now(),waiting);
}

export function idlePlayer(root,paused){
  let i=0;
  const timer=setInterval(()=>{
    if(paused()||document.hidden)return;
    idleSurfaces(root,performance.now());
    if(root.poseActive)return;
    if(root.waitingTrap){root.waitingTrap.idle();return;}
    const actor=root.querySelector('.actor');
    if(moving.has(actor)){i=0;return;}
    if(actor)walkPlayer(actor,resting(i/idleFrames),true);
    i=(i+1)%idleFrames;
  },idleMs);
  return ()=>clearInterval(timer);
}
