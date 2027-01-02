import Phaser from 'phaser';
import {layout,mountLandscape,transition} from '../../src/map/stage.mjs';
import {idlePlayer} from '../../src/map/walker.mjs';
import {mapMotion,calmPose,pokePose} from '../../src/map/rest-motion.mjs';
import cues from 'virtual:voice-index';
import {selectVoicePool} from '../../src/models/voiceSelection';
import {trapStop} from '../../src/map/trap-motion.mjs';
import {mapHud} from '../../src/map/hud';
import {MapEffects} from '../../src/map/effects';
import {animateMapRise,showMapChanges} from '../../src/map/feedback';
import {createInitialRunState} from '../../src/models/RunState';
import {localizeGameText} from '../../src/models/gameText';
import {CARD_DEFINITIONS} from '../../src/data/cards';
import {MAP_DISPLAY} from '../../src/data/map';
import {createPilePreview} from '../../src/ui/pileBrowser';
import {showRemovedCards} from '../../src/ui/cardMotion';
import {GAME_FONT,loadGameFont} from '../../src/ui/fonts';
import {CrayonPatch,CRAYON_COLORS} from '../../src/ui/crayon';
import {preloadCrayonMaterial} from '../../src/ui/crayonMaterial';

const notify=(type,message='')=>parent.postMessage({type,message},location.origin);
const samples={card:{card:'crescentSlash'},relic:{relic:'extremeYoga'},heal:{heal:8},full:{heal:8},status:{status:'Aphrodisiac',stacks:3}};
async function auditionHead(scene,effects,svg){
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  const choice=pick(selectVoicePool('touch',{...effects.voiceFacts(),'touch:head':1},
    (file,rule)=>rule.intervals==='headTouch'&&cues[file]?.headTouch.length));
  if(!choice)throw Error('頭タッチの区間がありません。');
  const file=choice.file,{headTouch,sha256}=cues[file],cut=pick(headTouch);
  const audio=new AudioContext();
  scene.events.once('shutdown',()=>audio.close());
  const response=await fetch('/api/voice-audio?'+new URLSearchParams({name:file,sha256}));
  if(!response.ok)throw Error('頭タッチの音声を読み込めません。');
  const buffer=await audio.decodeAudioData(await response.arrayBuffer());
  if(svg.cancelled)return;
  const source=audio.createBufferSource(),gain=audio.createGain();
  source.buffer=buffer;gain.gain.value=.35;
  source.connect(gain).connect(audio.destination);
  if(audio.state==='suspended')await audio.resume();
  return ()=>source.start(0,cut.start/1000,(cut.end-cut.start)/1000);
}

class Preview extends Phaser.Scene {
  preload(){preloadCrayonMaterial(this);}
  create(request){
    if(request?.type!=='play')notify('ready');
    this.depart=null;
    window.onmessage=({source,origin,data})=>{
      if(source!==parent||origin!==location.origin)return;
      if(data?.type==='depart')this.depart?.();
      if(data?.type==='play')this.scene.restart(data);
    };
    if(request?.type==='play')this.play(request).catch(e=>notify('failed',e.message));
  }
  async play({kind,display,count,trap,tile,zoom,startEp,theme,voice,tired,cellBedX}){
    const t={...MAP_DISPLAY};
    for(const key of Object.keys(t))if(Number.isFinite(display[key]))t[key]=Math.min(5000,Math.max(0,display[key]));
    const run=createInitialRunState();
    run.relicIds=run.relicIds.filter(id=>id!==samples.relic.relic);
    if(kind==='heal'||kind==='sleep')run.playerHp=Math.ceil(run.playerHp*.4);
    if(kind==='sleep'){run.playerEp=8;run.playerEpReserveValue=4;}
    const rest=['sleep','calm','purge','pant','poke','step','balance'].includes(kind);
    let shake,trigger,motion;
    const effects=new MapEffects(run,async(a,b,max,parts,peak,index)=>{
      if(index)hud.refresh();
      await animateMapRise(this,hud,a,b,max,peak,index,()=>0,t,shake,(ratio,atPeak)=>{
        if(atPeak)trigger?.();
        motion?.rise(ratio,atPeak);
      });
      await motion?.settle();
    });
    if(trap||rest){
      run.map={cycle:0};
      if(kind!=='sleep')effects.player.ep=Math.round(effects.player.effectiveMaxEp*startEp/100);
    }
    const hud=mapHud(this,effects);
    const deckButton=(root,n)=>{
      root.setPosition(106,670);
      const text=this.add.text(0,0,'デッキ  '+n,{fontFamily:GAME_FONT,fontSize:17,color:'#ffefdc',stroke:'#201126',strokeThickness:4}).setOrigin(.5);
      root.add([new CrayonPatch(this,0,0,164,38,CRAYON_COLORS.button,1,{surface:'button'}),text]);
      return text;
    };
    const max=effects.player.effectiveMaxEp;
    if(trap||rest){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.mapImages={walker:'/map-steps.webp',atlas:'/map-cave.png'};
      svg.setAttribute('viewBox','0 0 1280 720');
      svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-1';
      this.game.canvas.before(svg);
      this.events.once('shutdown',()=>{svg.cancelled=true;svg.remove();});
      const start={id:'a',type:'start',i:0,total:1,layer:0,feeds:[],cues:[]};
      if(rest){
        const wait=ms=>new Promise(resolve=>this.time.delayedCall(ms,resolve));
        start.type='rest';
        if(theme==='cave')start.cellBedX=cellBedX;
        const board=layout(theme,{landmarks:!!start.cellBedX,tiles:[start],paths:[],byId:{a:start},origin:'a',now:1,options:[]});
        mountLandscape(svg,board);
        const {x,y}=board.pos.a;
        if(zoom)svg.setAttribute('viewBox',[x-194,y-177,388,218.25].join(' '));
        motion=mapMotion(svg,t);
        const stop=idlePlayer(svg,()=>svg.cancelled);
        this.events.once('shutdown',()=>{stop();motion.destroy();});
        if(kind==='pant')return motion.enter('pant');
        if(['step','balance','poke'].includes(kind)){
          if(tired){
            await effects.apply({status:'Aftershocks'});
            hud.refresh();
            await motion.enter('pant',true);
          }
          const sound=voice?await auditionHead(this,effects,svg):null;
          if(svg.cancelled)return;
          sound?.();
          return motion.poke(kind==='poke'?pokePose(t):kind);
        }
        if(kind==='sleep'){
          const original=effects.beforeChange();
          await motion.enter('sleep');
          if(svg.cancelled)return;
          effects.sleep();
          await showMapChanges(this,hud,effects,effects.changesSince(original,{heal:1}),deckButton,true,t);
        }else if(kind==='purge'){
          await motion.enter('squat');
          await wait(450);
          await effects.pleasure(effects.purgeCost,['V']);
          await motion.enter('sit');
        }else{
          for(let i=0;i<3;i++){
            await motion.enter(calmPose(i));
            if(svg.cancelled)return;
            await effects.apply({status:'TurnedOn'});
            await effects.calm();
            hud.refresh();
            await wait(400);
          }
        }
        hud.refresh();
        await wait(1100);
        return motion.exit();
      }
      const goal={...start,id:'b',type:tile?'trap':'rest',layer:1,route:['b'],hazard:tile?trap.animation:undefined};
      const before=layout(theme,{tiles:[start,goal],paths:[{from:'a',to:'b',layer:0,road:!tile,hazard:tile?undefined:trap.animation}],
        byId:{a:start,b:goal},origin:'a',now:0,phase:'move',options:[goal]});
      const end={...goal,layer:0,hazard:undefined};
      const exit={...start,id:'c',type:'rest',layer:1,route:['c']};
      const after=layout(theme,{tiles:[end,exit],paths:[{from:'b',to:'c',layer:0}],
        byId:{b:end,c:exit},origin:'b',now:1,options:[exit]});
      mountLandscape(svg,before);
      svg.displayed=before.view;
      const stop=trapStop(trap,async(pulse,peak)=>{
        shake=pulse;trigger=peak;
        const original=effects.beforeChange();
        await effects.apply(trap.effect);
        await showMapChanges(this,hud,effects,effects.changesSince(original,trap.effect),deckButton,false,t);
      },tile,t.weakWalkPercent);
      if(zoom)svg.followActor=point=>svg.setAttribute('viewBox',`${point.x-264} ${point.y-250} 528 297`);
      const speed=Math.max(.1,t.walkSpeed);
      svg.trapStops=[stop];
      if(!zoom){
        const stopPreview=idlePlayer(svg,()=>svg.cancelled);
        this.events.once('shutdown',stopPreview);
        await new Promise(resolve=>this.time.delayedCall(600,resolve));
        stopPreview();
        if(svg.cancelled)return;
      }
      await new Promise(resolve=>transition(svg,before,after,'b',speed,t.defocus,resolve));
      await stop.finish();
      if(svg.cancelled||!svg.waitingTrap)return;
      svg.displayed=after.view;
      svg.trapStops=null;
      const stopIdle=idlePlayer(svg,()=>!svg.waitingTrap);
      this.events.once('shutdown',stopIdle);
      this.depart=()=>{
        this.depart=null;
        stopIdle();
        const last={...exit,layer:0};
        const final=layout(theme,{tiles:[last],paths:[],byId:{c:last},origin:'c',now:2,options:[]});
        transition(svg,after,final,'c',speed,t.defocus,()=>{});
      };
      notify('waiting');
      return;
    }
    if(kind==='fade'){
      this.cameras.main.fadeOut(t.fadeMs);
      this.time.delayedCall(t.fadeMs+220,()=>this.cameras.main.fadeIn(180));
      return;
    }
    if(kind==='peak')return animateMapRise(this,hud,0,max,max,true,0,()=>0,t);
    if(kind==='remove'){
      const shade=this.add.rectangle(640,360,1280,720,0x080d16,.88).setDepth(1000);
      const copies=Array.from({length:Math.min(24,Math.max(1,count))},(_,i)=>
        createPilePreview(this,CARD_DEFINITIONS[run.deckIds[i%run.deckIds.length]],640,360,1,s=>localizeGameText(s)));
      showRemovedCards(this,copies,()=>shade.destroy(),t);
      return;
    }
    const before=effects.beforeChange(),e=samples[kind]??{};
    await effects.apply(e);
    await showMapChanges(this,hud,effects,effects.changesSince(before,e),deckButton,false,t);
  }
}
await loadGameFont();
new Phaser.Game({type:Phaser.CANVAS,width:1280,height:720,transparent:true,scene:Preview,
  banner:false,audio:{noAudio:true},input:{keyboard:false,mouse:false,touch:false}});
