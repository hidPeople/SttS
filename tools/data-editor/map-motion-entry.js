import Phaser from 'phaser';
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
class Preview extends Phaser.Scene {
  preload(){preloadCrayonMaterial(this);}
  create(request){
    if(request?.type!=='play')notify('ready');
    window.onmessage=({source,origin,data})=>{
      if(source!==parent||origin!==location.origin||data?.type!=='play')return;
      this.scene.restart(data);
    };
    if(request?.type==='play')this.play(request).catch(e=>notify('failed',e.message));
  }
  async play({kind,display,count}){
    const t={...MAP_DISPLAY};
    for(const key of Object.keys(t))if(Number.isFinite(display[key]))t[key]=Math.min(5000,Math.max(0,display[key]));
    const run=createInitialRunState();
    run.relicIds=run.relicIds.filter(id=>id!==samples.relic.relic);
    if(kind==='heal'||kind==='sleep')run.playerHp=Math.ceil(run.playerHp*.4);
    if(kind==='sleep'){run.playerEp=8;run.playerEpReserveValue=4;}
    const effects=new MapEffects(run),hud=mapHud(this,effects);
    const deckButton=(root,n)=>{
      root.setPosition(106,670);
      const text=this.add.text(0,0,'デッキ  '+n,{fontFamily:GAME_FONT,fontSize:17,color:'#ffefdc',stroke:'#201126',strokeThickness:4}).setOrigin(.5);
      root.add([new CrayonPatch(this,0,0,164,38,CRAYON_COLORS.button,1,{surface:'button'}),text]);
      return text;
    };
    const max=effects.player.effectiveMaxEp;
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
    if(kind==='sleep')effects.sleep();
    else await effects.apply(e);
    await showMapChanges(this,hud,effects,effects.changesSince(before,e),deckButton,kind==='sleep',t);
  }
}
await loadGameFont();
new Phaser.Game({type:Phaser.CANVAS,width:1280,height:720,transparent:true,scene:Preview,
  banner:false,audio:{noAudio:true},input:{keyboard:false,mouse:false,touch:false}});
