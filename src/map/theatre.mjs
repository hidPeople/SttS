import {snapshot,surveyView} from './projection.mjs';
import {layout,mountLandscape,setFocus,transition} from './stage.mjs';
import {setupSurvey} from './survey.mjs';
import {trapStop,waitAtTrap} from './trap-motion.mjs';
import {mapMotion,calmPose} from './rest-motion.mjs';
import {idlePlayer} from './walker.mjs';

// SVG loaded as a save thumbnail cannot reference an external texture.
// Keep the atlas out of the startup bundle and embed it only in the copy.
async function snapshotSource(picture){
  const copy=picture.cloneNode(true);
  const atlas=copy.querySelector('#cave-sheet');
  if(atlas){
    const response=await fetch(atlas.getAttribute('href'));
    if(!response.ok)throw Error('Map texture: '+response.status);
    const blob=await response.blob();
    const data=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(blob);
    });
    atlas.setAttribute('href',data);
  }
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
}

// The same fixed logical viewport as the HUD. Phaser owns input including FHD scaling.
export function theatre(canvas,images,getRun,config,cues,display,fast){
  const scene=document.createElement('div');
  scene.className='route-stage';
  scene.innerHTML='<svg width="1280" height="720" viewBox="0 0 1280 720"></svg><div></div>';
  const [picture,spots]=scene.children;
  picture.mapImages=images;
  picture.style.setProperty('--route-blur',display.defocus+'px');
  const elements={scene,picture,spots,defocus:{value:display.defocus},surveyRange:{},surveyDepth:{},survey:{}};
  const resize=()=>{
    const box=canvas.getBoundingClientRect();
    scene.style.transform=`translate(${box.left}px,${box.top}px) scale(${box.width/1280})`;
  };
  canvas.before(scene);
  canvas.classList.add('route-hud');
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(canvas.parentElement);
  resize();
  let plan,active=null,walking=false;
  const take=()=>{
    const view=snapshot(getRun(),config,false,cues);
    return layout(view.theme??config.theme,view);
  };
  const survey=setupSurvey(()=>surveyView(getRun(),config,false,cues),()=>plan?.mode??config.theme,()=>!walking,()=>active,{get:key=>elements[key]});
  const motion=mapMotion(picture,display,fast);
  const stop=idlePlayer(picture,()=>walking||document.hidden);
  function focus(id){
    if(active===id)return;
    active=id;
    if(!survey.focus())setFocus(picture.querySelector('.world'),plan,id,display.defocus);
    for(const el of spots.children)el.classList.toggle('hot',el.dataset.id===id);
  }
  function show(preserve=false){
    survey.close();
    const last=plan?.view;
    plan=take();
    // Walking already installed the destination in depth order. Keep its actor,
    // camera and paper layers unless a decision actually changed the visible road.
    const same=last&&last.side===plan.view.side&&last.origin===plan.view.origin
      &&JSON.stringify(last.tiles)===JSON.stringify(plan.view.tiles)
      &&JSON.stringify(last.paths)===JSON.stringify(plan.view.paths);
    if(!preserve&&!same){
      motion.clear();
      mountLandscape(picture,plan);
      const tile=getRun().here();
      if(tile.trap)picture.waitingTrap=waitAtTrap(config.traps[tile.trap],picture.querySelector('.actor'),plan.pos[tile.id],undefined,display.weakWalkPercent);
    }
    picture.displayed=plan.view;
    spots.replaceChildren();
    for(const t of plan.view.tiles){
      if(t.layer!==1&&t.layer!==2)continue;
      const {x,y}=plan.pos[t.id];
      const label=document.createElement('span');
      label.dataset.id=t.id;
      label.className=t.layer===1?'route-exit':'distant';
      label.style.left=x+'px';
      label.style.top=(y+(t.layer===1?50:13))+'px';
      label.textContent=t.layer===1?[t.i+1+'  '+t.name,t.side,t.road?'⚠ '+t.road:t.trap].filter(Boolean).join('   '):t.name;
      spots.append(label);
    }
    active=undefined;
    spots.hidden=plan.view.phase!=='move';
    focus(null);
  }
  show();
  return {
    show,survey,focus,motion,calmPose,
    hitsPlayer(x,y){
      if(walking||picture.waitingTrap)return false;
      const actor=picture.querySelector('.actor');
      if(!actor||actor.style.opacity==='0')return false;
      const matrix=actor.getScreenCTM();
      if(!matrix)return false;
      const p=new DOMPoint(x,y).matrixTransform(picture.getScreenCTM()).matrixTransform(matrix.inverse());
      return Math.abs(p.x)<=42&&p.y>=-126&&p.y<=6;
    },
    target(x,y){
      if(walking||spots.hidden)return;
      return plan.view.options.find(t=>{
        const label=spots.querySelector('[data-id="'+t.id+'"]');
        const dy=y-parseFloat(label.style.top);
        return Math.abs(x-parseFloat(label.style.left))<119&&dy>=-139&&dy<=36&&label.style.opacity!=='0';
      })?.id;
    },
    async walk(id,events=[]){
      survey.close();
      walking=true;
      scene.classList.add('walking');
      spots.hidden=true;
      await motion.exit();
      if(picture.cancelled)return;
      const stops=events.map(e=>trapStop(e.trap,e.apply,e.tile,display.weakWalkPercent));
      picture.trapStops=stops;
      return new Promise(resolve=>transition(picture,plan,take(),id,()=>display.walkSpeed*(fast()?2:1),display.defocus,()=>{
        walking=false;
        picture.trapStops=null;
        scene.classList.remove('walking');
        show(true);
        resolve(Promise.all(stops.map(s=>s.finish())).then(()=>{}));
      }));
    },
    async background(){
      const image=new Image();
      image.src=await snapshotSource(picture);
      await image.decode();
      return image;
    },
    destroy(){
      motion.destroy();
      picture.cancelled=true;
      observer.disconnect();stop();scene.remove();canvas.classList.remove('route-hud');
    }
  };
}
