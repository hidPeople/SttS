import {restArt} from './rest-art.mjs';
import {sample,shiftPose,peakAt,pokeDuration,pantPokeDuration,pantReaction} from './rest-poses.mjs';
import {scale} from './trap-pose.mjs';
import {unit,routeSteps,gaitAt,footPose} from './walker/sequence.mjs';
import {curve,along} from './road-curve.mjs';
import {transforms} from './walker/rig.mjs';

// The head pivot is the neck. Measure the centre at full curl, using the
// map's actor scale rather than the larger pose-study canvas.
export function bedRoute(x,start=0){
  const f=sample('sleep',3600,false);
  const a=f.lean*Math.PI/180;
  const neck=Number(f.j.head.match(/rotate\(([^)]+)/)[1])*Math.PI/180;
  const root=Number(f.j.root.match(/translate\(([^ ]+)/)[1])-875;
  const head=(root+319*Math.sin(a)+178*Math.sin(a+neck))*1.13*unit;
  const arc=curve('cave',{x:start,y:0},{x:x-head,y:0});
  const steps=routeSteps(arc,arc,1.13);
  return u=>{
    const gait=gaitAt(steps,u);
    return {x:along(arc,gait.p).x,j:transforms(footPose(gait,arc,1.13))};
  };
}

export const calmPose=count=>count===0?'kneel':count%2?'sit':'squat';
export const pokePose=(display,random=Math.random)=>random()*100<display.pokeStepPercent?'step':'balance';

// Preserve the actor node (survey camera) and original joint nodes (walking rig).
// The local effects layer uses the same paper coordinates as the stand-alone study.
function bind(root,actor,id,original){
  actor.replaceChildren(...original.map(node=>node.cloneNode(true)));
  const extra=document.createElementNS(root.namespaceURI,'g');
  extra.setAttribute('transform','scale('+(1/scale)+') translate(-640 -430)');
  actor.append(extra);
  return restArt(extra,actor,id,{local:true,drops:()=>root.peakActive});
}

export function mapMotion(root,display,fast=()=>false){
  let actor,original,render,id,frame,clock=0,task,raf,last,disposed=false;
  let held=0,peak,stage=0,bed,carrier;
  function approach(u){
    const step=bed(u);
    carrier.setAttribute('transform','translate('+step.x/1.13+' 0)');
    draw(0,{...pose(0),j:step.j});
  }
  function clear(){
    cancelAnimationFrame(raf);
    if(actor)actor.replaceChildren(...original);
    root.poseActive=root.peakActive=false;
    actor=original=render=id=frame=bed=carrier=undefined;
    // Interrupted cosmetic gestures must not change the next scene or run.
    task?.resolve(false);
    task=peak=undefined;
  }
  function draw(t,f){
    frame=f;
    render(t,f);
  }
  function pose(t,active=false){
    const f=sample(id,t,active,null,0,clock);
    f.clock=clock;
    if(['kneel','sit','squat'].includes(id)&&f.w>.45&&f.peak.arch<=.18){
      // The contraction follows the actual EP fill. The hold has its own
      // breathing cycle even if a long voice delays that fill.
      const effort=stage>=display.restStrainPercent/100;
      const beat=clock%1910;
      f.face=active?'tired':effort?(beat<380?'clench':beat<1280?'strain':'open')
        :stage>.35?(beat<960?'warm':'flush'):'flush';
    }
    return f;
  }
  function tick(now){
    if(disposed||root.cancelled||!actor||!root.contains(actor)){clear();return;}
    const dt=Math.min(100,Math.max(0,now-last))*(fast()?2:1);
    last=now;
    clock+=dt;
    if(task){
      const job=task;
      job.elapsed+=dt;
      const u=job.ms>0?Math.min(1,job.elapsed/job.ms):1;
      job.paint(u);
      if(u===1){task=null;job.resolve(true);}
    }else if(now-held>=50){
      held=now;
      draw(3000,pose(3000));
    }
    if(actor)raf=requestAnimationFrame(tick);
  }
  function use(next){
    if(disposed||root.cancelled||root.waitingTrap)return false;
    const current=root.querySelector('.actor');
    if(!current)return false;
    if(current!==actor){
      clear();
      actor=current;original=Array.from(actor.childNodes);
      root.poseActive=true;
      last=performance.now();clock=0;
      raf=requestAnimationFrame(tick);
    }
    if(next!==id){
      id=next;
      render=bind(root,actor,id,original);
    }
    return true;
  }
  function run(ms,paint){
    task?.resolve(false);
    paint(ms?0:1);
    if(!ms){task=null;return Promise.resolve(true);}
    return new Promise(resolve=>{task={ms,elapsed:0,paint,resolve};});
  }
  async function enter(next,instant=false){
    if(id==='idle')clear();
    const bedX=next==='sleep'&&Number(root.querySelector('.footing [data-bed]')?.dataset.bed);
    if(bedX&&id==='pant')await exit();
    const previous=frame;
    if(!use(next))return;
    stage=0;
    if(bedX&&!bed){
      bed=bedRoute(bedX);
      carrier=document.createElementNS(root.namespaceURI,'g');
      carrier.append(...Array.from(actor.childNodes));
      actor.append(carrier);
      if(instant)approach(1);
      else if(!await run(Math.min(480,display.restEnterMs),approach))return;
    }
    if(instant){draw(3000,pose(3000));return;}
    if(previous){
      const end=next==='sleep'?2850:2000;
      await run(display.restShiftMs,u=>draw(end,shiftPose(previous,pose(end),u)));
    }else{
      const end=next==='sleep'?2850:next==='pant'?1220:1800;
      await run(display.restEnterMs*(next==='sleep'?1.55:next==='pant'?.45:1),u=>{
        const t=end*u;
        draw(t,pose(t));
      });
    }
  }
  function rise(progress,atPeak){
    stage=progress;
    if(!id||!['kneel','sit','squat'].includes(id)||!atPeak)return;
    root.peakActive=true;
    peak=run(display.restPeakMs,u=>{
      const t=peakAt(id)+u*1780;
      draw(t,pose(t,true));
    }).then(done=>{if(done){stage=0;root.peakActive=false;}});
  }
  async function exit(){
    if(!actor||id==='idle'){clear();return;}
    const start=id==='sleep'?5060:id==='sit'?5880:6070;
    if(await run(display.restExitMs*(id==='pant'?.4:1),u=>{
      const t=start+(7400-start)*u;
      draw(t,pose(t));
    })){
      if(bed&&!await run(Math.min(480,display.restExitMs),u=>approach(1-u)))return;
      clear();
    }
  }
  function poke(kind=pokePose(display)){
    if((id&&id!=='pant')||root.waitingTrap||disposed||task)return;
    const speed=Math.max(.1,display.pokeSpeed);
    if(id==='pant'){
      const duration=pantPokeDuration[kind];
      return run(duration/speed,u=>{
        const t=u*duration;
        draw(t,pantReaction(kind,t,clock));
      });
    }
    if(!use('idle'))return;
    const duration=pokeDuration[kind];
    return run(duration/speed,u=>{
      const t=u*duration;
      draw(t,sample('idle',t,false,kind));
    }).then(done=>{if(done)clear();});
  }
  return {enter,exit,poke,rise,settle:()=>peak,clear,
    get current(){return id;},
    destroy(){disposed=true;clear();}
  };
}
