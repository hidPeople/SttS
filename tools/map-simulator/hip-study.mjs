// The reference keeps the pre-contour cut. C uses the live rig's path.
export const hipOptions=[
  ['base','変更前','歩行用の直線で切り抜き、手前の脚全体を腰の前に描きます。'],
  ['A','原画の丸み','切り抜きを外し、元の画像に残っている太ももの上端と輪郭を使います。'],
  ['B','丸い付け根','脚と一緒に回る半円で、太ももの幅を保ったまま根元を延ばします。'],
  ['C','腰に沿う曲線','腰と脚の角度に合わせて、腰側を長く、座面側を浅くつなぎます。'],
  ['D','曲線＋靴を奥へ','C の輪郭を使い、折り畳んだすねと靴を腰の後ろに通します。']
];

export function capPath(mode,frame){
  if(mode==='B')return 'M119 38 C119 -19 193 -19 193 38';
  return mode==='C'||mode==='D'?frame.hipPath:null;
}

export function bindHipStudy(actor){
  const joint=name=>actor.querySelector('[data-joint="'+name+'"]');
  const thigh=joint('nearThigh'),seam=thigh.firstElementChild;
  const hip=thigh.parentNode,body=actor.querySelector('[data-folded-body]');
  const shin=joint('nearShin'),boot=joint('nearBoot'),knee=joint('nearKnee');
  const clip=seam.getAttribute('clip-path');
  const make=tag=>actor.ownerDocument.createElementNS(actor.namespaceURI,tag);
  const back=make('g');
  back.setAttribute('transform',hip.getAttribute('transform'));
  body.before(back);
  let previous;
  return (frame,option)=>{
    const mode=frame.legInFront?option:'base';
    if(mode!==previous){
      if(mode==='A')seam.removeAttribute('clip-path');
      else seam.setAttribute('clip-path',clip);
      if(mode==='D')back.append(shin,boot);
      else if(previous==='D')knee.before(shin,boot);
      previous=mode;
    }
    return capPath(mode,frame);
  };
}

// Reuse the original art and map definitions. Only the second puppet needs
// its own transforms, expression, and independent mask for the reaching arm.
export function secondStage(source,target){
  const actor=source.querySelector('.actor').cloneNode(true);
  actor.querySelector('defs').remove();
  target.replaceChildren();
  for(const layer of ['scenery','pathways','frame']){
    if(layer==='frame')target.append(actor);
    const key='study-'+layer;
    source.querySelector('.'+layer).id=key;
    target.insertAdjacentHTML('beforeend','<use href="#'+key+'"/>');
  }
}
