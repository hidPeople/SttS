import {scale,expression} from './trap-pose.mjs';
import {bindFoldedLeg} from './walker/rig.mjs';
import {faceSpace,nearEye,farEye,lips,bindNormalFace} from './walker/face.mjs';
import {sample,canPeak,peakAt} from './rest-poses.mjs';
const set=(node,k,v)=>node.setAttribute(k,v);
const add=(el,html)=>{el.insertAdjacentHTML('beforeend',html);return el.lastElementChild;};
const show=(el,yes)=>set(el,'display',yes?'inline':'none');
const clamp=v=>Math.max(0,Math.min(1,v));
const floor=430;
export function restArt(svg,actor,id,options){
  const {prefix='',vine}=options;
  const joint=name=>actor.querySelector('[data-joint="'+name+'"]');
  const joints=Array.from(actor.querySelectorAll('[data-joint]'),el=>[el.dataset.joint,el]);
  const shadow=actor.querySelector('ellipse'),head=joint('head');
  const neutral=vine?null:bindNormalFace(actor);
  const legDepth=['sleep','sit','squat','idle','pant'].includes(id)?bindFoldedLeg(actor):null;
  // Keep the real trap expression intact when seeking between the fall,
  // the seated hold and the first step.
  const face=add(head,expression.replaceAll('id="','id="'+prefix+'study-').replaceAll('url(#rouge)','url(#'+prefix+'study-rouge)'));
  let smile,surprise;
  if(id==='idle'||id==='pant'){
    if(id==='idle'&&options.onPoke){
      const hit=add(actor,'<rect data-poke="" x="-42" y="-126" width="84" height="132" rx="22" fill="transparent"/>');
      hit.addEventListener('click',options.onPoke);
    }
    const features='<path d="'+nearEye+' '+farEye+' '+lips+'" fill="#ffcfb4"/>';
    const blush='<ellipse cx="185" cy="230" rx="21" ry="10" fill="url(#study-rouge)"/><ellipse cx="256" cy="227" rx="15" ry="8" fill="url(#study-rouge)"/>';
    const start='<g transform="'+faceSpace+'" stroke-linecap="round" stroke-linejoin="round">'+features+blush;
    if(id==='idle')smile=add(head,start+'<path d="M161 213Q181 190 206 211M241 209Q256 193 268 209" fill="none" stroke="#391731" stroke-width="5.5"/>'+
      '<path d="M214 245Q225 258 238 244" fill="none" stroke="#63253a" stroke-width="3.8"/></g>');
    surprise=add(head,start+'<path d="M161 196L205 211L163 222M268 196L241 210L267 220" fill="none" stroke="#391731" stroke-width="6"/>'+
      '<path d="M214 254Q215 235 227 236Q240 237 239 254Q225 263 214 254Z" fill="#8e3153" stroke="#542039" stroke-width="3"/>'+
      '<path d="M218 254Q224 247 235 253" fill="none" stroke="#ff99a4" stroke-width="3"/></g>');
  }
  const parts=Object.fromEntries(['both','lid','grimace','breath','rouge'].map(key=>[key,face.querySelector('#'+prefix+'study-'+key)]));
  const brow=parts.lid.nextElementSibling,eyeCover=parts.both.previousElementSibling;
  const sweat=face.querySelector('path[fill="#d1f8ff"]');
  const lip=parts.breath.querySelectorAll('path')[1],shine=parts.breath.lastElementChild;
  const teeth=add(parts.grimace,'<path d="M215 251Q222 241 238 249L237 255Q224 252 215 255Z" fill="#fff4df" stroke="#622438" stroke-width="2.7"/>');
  const near=joint('nearArm'),farHand=joint('farHand');
  let forward,between,upperWidth,wrapClip,occluder;
  if(!vine){
    near.insertAdjacentHTML('beforebegin','<g data-palm=""><g clip-path="url(#lower)"><use href="#part5"/></g></g>');
    forward=near.previousElementSibling;
    if(id==='guard'||id==='pant'){
      forward.replaceChildren(...Array.from(farHand.children,el=>el.cloneNode(true)));
      if(id==='guard'){
        // Keep the forearm behind the torso. Reveal its front copy from the
        // outside while it is clear of the body; never swap a whole limb.
        wrapClip=add(svg,'<clipPath id="wrap-reveal" clipPathUnits="userSpaceOnUse"><rect y="-500" width="720" height="840"/></clipPath>').firstElementChild;
        const wrap=document.createElementNS(svg.namespaceURI,'g');
        set(wrap,'clip-path','url(#wrap-reveal)');
        forward.before(wrap);
        wrap.append(forward);
      }else{
        // Only the lower arm crosses the far knee, still behind the near leg.
        between=document.createElementNS(svg.namespaceURI,'g');
        joint('nearThigh').parentNode.before(between);
        between.append(forward);
        // Compensate only across the limb so foreshortening keeps its thickness.
        upperWidth=document.createElementNS(svg.namespaceURI,'g');
        const upper=joint('farArm').firstElementChild;
        upper.before(upperWidth);
        upperWidth.append(upper);
      }
    }
    if(id==='sit'||id==='squat'){
      // The same moving leg covers the reaching hand, independently of the waist.
      set(joint('nearThigh').parentNode,'id',prefix+'rest-near-leg');
      const mask=add(svg,'<mask id="'+prefix+'rest-hand-depth" maskUnits="userSpaceOnUse" x="-600" y="-600" width="1200" height="1200">'+
        '<rect x="-600" y="-600" width="1200" height="1200" fill="white"/>'+
        '<use href="#'+prefix+'rest-near-leg" style="filter:brightness(0)"/></mask>');
      occluder=mask.lastElementChild;
      const sleeve=document.createElementNS(svg.namespaceURI,'g');
      set(sleeve,'mask','url(#'+prefix+'rest-hand-depth)');
      near.before(sleeve);
      sleeve.append(near);
    }
    if(['sleep','kneel','sit','search'].includes(id)){
      for(const side of ['far','near']){
        if(side==='far'&&id==='search')continue;
        joint(side+'Knee').before(joint(side+'Shin'),joint(side+'Boot'));
      }
    }
  }
  const hip=options.hip;
  const debug=options.bones&&add(svg,'<g data-bone=""><path d="M0 430H1280" stroke="#ffe19f" stroke-width=".8" stroke-dasharray="5 4"/></g>');
  // Read the actual transformed pins so left/right and depth can be inspected
  // even when an arm passes behind the torso.
  const skeleton=[];
  const farFront=forward??near.previousElementSibling;
  if(debug)for(const side of ['near','far']){
    for(const limb of ['Arm','Leg']){
      const color=side==='near'?'#ffe68b':'#84ebf3';
      const points=limb==='Arm'?[[joint(side+'Arm'),0,0],[joint(side+'Hand'),152,177],[joint(side+'Hand'),152,283]]:
        [[joint(side+'Thigh').parentNode,0,0],[joint(side+'Knee'),0,0],[joint(side+'Boot'),139,240]];
      const line=add(debug,'<polyline fill="none" stroke="'+color+'" stroke-width="1.4"/>');
      const pins=points.map(()=>add(debug,'<circle r="2.4" fill="'+color+'" stroke="#351d30" stroke-width=".75"/>'));
      skeleton.push({points,line,pins});
    }
  }
  const sleep=add(svg,'<g fill="#ffdfa9" font-family="Georgia" font-style="italic" font-weight="bold" stroke="#371d37" stroke-width=".8" paint-order="stroke"><text>z</text><text>z</text><text>Z</text></g>');
  const liquid=canPeak(id)?bindDrops(svg,id,options.drops):null;
  function expressionAt(f,time){
    const override=options.face?.()??'auto';
    const style=override!=='auto'&&f.peak.arch>.18?override:f.face;
    const sleepy=style==='sleep',hard=style==='clench'||style==='strain';
    if(surprise)show(surprise,style==='startled');
    if(smile||style==='startled'){
      if(smile)show(smile,style==='smile');
      set(face,'opacity',0);
      neutral(time+(options.offset?.()??0),true,style==='normal');
      return;
    }
    set(face,'opacity',style==='normal'?0:1);
    if(vine){
      show(vine.face,style==='landing');
      show(face,style!=='landing');
      if(style==='landing')return;
    }else neutral(time,id==='idle',style==='normal'||style==='flush',id==='search'?f:undefined);

    show(parts.grimace,hard);show(teeth,style==='clench');
    show(parts.breath,!hard);show(shine,!sleepy);
    show(sweat,!sleepy&&style!=='flush');
    show(eyeCover,style!=='flush');
    show(parts.lid,style!=='flush');show(parts.both,style!=='strain'&&style!=='flush');
    show(brow,!sleepy&&style!=='flush');
    set(parts.lid,'d',hard?'M159 202L203 211L163 220':sleepy?'M161 209Q183 225 207 208':'M161 216Q182 199 207 212');
    set(parts.both.lastElementChild,'d',sleepy?'M241 208Q255 218 269 207':hard?'M268 202L242 210L268 216M239 195L260 189':'M241 211Q256 203 270 216M237 197L261 189');
    set(lip,'d',sleepy?'M221 249Q226 253 231 249':style==='open'?'M215 249Q226 235 239 247Q236 264 223 260Q216 258 215 249':'M218 249Q224 241 234 246Q234 256 227 256Q221 256 218 249');
    set(parts.rouge.firstElementChild,'stop-opacity',sleepy?.2:style==='flush'?.52:f.peak.arch>.1?1:.73);
    set(lip,'fill',sleepy?'none':'#993254');
    show(sleep,sleepy);
    if(sleepy)Array.from(sleep.children).forEach((el,i)=>{
      const p=(time/2260+i/3)%1;
      set(el,'transform','translate('+(707+12*Math.sin(p*4))+' '+(378-42*p)+') scale('+(p*.44+.44)+')');
      set(el,'opacity',Math.sin(p*Math.PI)*f.curl);
    });
  }
  return (t,f)=>{
    if(vine){
      vine.draw(t,f,{x:f.x,y:f.y,s:scale},{x:640,y:430},1-clamp((t-6100)/1400));
    }else{
      if(!options.local)set(actor,'transform','translate('+f.x+' '+f.y+') scale('+scale+')');
      for(const [key,node] of joints)set(node,'transform',f.j[key]);
      show(farHand,!f.front);show(forward,f.front||!!wrapClip);
      legDepth?.(f.j,!!f.legInFront,hip?hip(f):f.hipPath);
      if(occluder){
        show(occluder,f.behindThigh);
        set(occluder,'transform','rotate('+(-f.lean)+')');
      }
      if(wrapClip)set(wrapClip,'x',320-520*f.wrap);
      if(between){
        set(between,'transform',f.j.back);
        set(upperWidth,'transform','scale('+(1/f.armDepth)+' 1)');
      }
      set(forward,'transform',f.j.farArm+' '+f.j.farHand);
      set(shadow,'rx',31+f.w*12+f.curl*20);set(shadow,'cx',id==='sit'||id==='sleep'?-6*f.w:(f.shadowX??0));
    }
    expressionAt(f,f.clock??t);
    liquid?.(f,t);
    if(!debug)return;
    svg.classList.toggle('bones',options.bones());
    if(options.bones()){
      const inv=svg.getScreenCTM().inverse();
      for(const {points,line,pins} of skeleton){
        const coords=points.map(([g,x,y],i)=>{
          const visible=g===farHand&&f.front?farFront:g;
          const p=new DOMPoint(x,y).matrixTransform(inv.multiply(visible.getScreenCTM()));
          set(pins[i],'cx',p.x);set(pins[i],'cy',p.y);
          return p.x+','+p.y;
        });
        set(line,'points',coords.join(' '));
      }
    }
  };
}

export function bindDrops(svg,id,enabled,liveTrap=false){
  const beads=add(svg,'<g fill="#ffedf2" stroke="#ee9bb6" stroke-width=".5" opacity=".76"/>');
  const spray=Array.from({length:9},(_,i)=>({
    at:peakAt(id)+[40,114,203,310,508,604,710,925,1020][i],
    dot:add(beads,'<ellipse rx="'+(.78+(i%3)*.17)+'" ry="'+(1.4+i%3*.5)+'"/>'),
    ring:add(beads,'<ellipse fill="none" stroke="#ffcdd9" stroke-width=".8" ry=".85"/>')
  }));
  const trails=[0,1].map(()=>add(beads,'<path fill="none" stroke="#ffdee8" stroke-width="1.45" stroke-linecap="round"/>'));
  return function liquid(f,t){
    const visible=enabled();
    show(beads,visible);
    if(!visible)return;
    for(const [i,item] of spray.entries()){
      const {dot,ring,at}=item,dt=t-at;
      if(dt<0||dt>1100){show(dot,false);show(ring,false);continue;}
      // Freeze the emission point at birth, not at the character's current hip.
      const b=item.origin??=(liveTrap||f.clock!==undefined?f:sample(id,at));
      const x=b.x+(b.legs?.[0]?.[0][0]??6)-2;
      const h=Math.max(2,b.height-6);
      const life=105+Math.sqrt(h/.00084);
      const u=clamp(dt/life);
      const vx=(id==='vine'?13:6)+i%4*5;
      const y=floor-h*(1-u*u)-9*u*(1-u);
      show(dot,u<1);show(ring,u===1);
      set(dot,'transform','translate('+(x+vx*u)+' '+y+') rotate('+(-Math.atan2(vx,2*u*h-9+18*u)*180/Math.PI)+')');
      const fade=clamp((dt-life)/275);
      set(ring,'cx',x+vx);set(ring,'cy',floor);set(ring,'rx',1+fade*5);set(ring,'opacity',1-fade);
    }
    for(const [i,path] of trails.entries()){
      const u=(t-peakAt(id)-i*270)/1420;
      const visible=f.legs?.length&&u>0&&u<1;
      show(path,!!visible);
      if(!visible)continue;
      const [hip,knee,ankle]=f.legs[i];
      const point=([x,y])=>[x+f.x+(i?2:-2),floor+y];
      set(path,'d','M'+point(hip)+' Q'+point([(hip[0]+knee[0])/2+2,(hip[1]+knee[1])/2])+' '+point(knee)+' L'+point(ankle));
      set(path,'pathLength',100);set(path,'stroke-dasharray','19 120');set(path,'stroke-dashoffset',20-u*120);
      set(path,'opacity',.87*Math.sin(Math.PI*u));
    }
  };
}
