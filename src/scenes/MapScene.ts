import { animateMapRise } from '../map/feedback';
import Phaser from 'phaser';
import atlas from '../../assets/image/map/studies/cave.png?url';
import sheet from '../../assets/sprite/map/steps.webp?inline';
import { MAP_STAGES, MAP_REST, MAP_SIDES, MAP_EVENTS, MAP_TRAPS, MAP_CUES, MAP_DISPLAY, type MapEffect } from '../data/map';
import { bodyPartDefaultName } from '../data/bodyParts';
import { ENEMY_DEFINITIONS } from '../data/enemies';
import { CARD_DEFINITIONS } from '../data/cards';
import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { BGM_BINDINGS } from '../data/bgm';
import { EFFECT_TIMINGS as T } from '../models/types';
import { RUN_STATE as run, snapshotRunState, previousEncounter, setCurrentEncounterEnemyIds } from '../models/RunState';
import { RUN_SAVES } from '../models/runSaves';
import { reportStorageError } from '../models/storageErrors';
import { logical } from '../models/renderResolution';
import { localize, SETTINGS_STATE, text as l, type LocalizedText } from '../models/localization';
import { here, offerCards, resolveTile, gate, leaveSide, newJourney, advance, mapConfig, projection, mainBoss, type Journey } from '../map/run';
import { visible } from '../map/graph.mjs';
import { MapEffects, type Rise } from '../map/effects';
import { theatre } from '../map/theatre.mjs';
import { mapHud } from '../map/hud';
import { showMapChanges } from '../map/feedback';
import { BGM } from '../platform/bgm';
import { BattleVoice } from '../platform/battleVoice';
import { playSe } from '../platform/soundEffects';
import { createPilePreview, populatePileBrowser } from '../ui/pileBrowser';
import { showRemovedCards } from '../ui/cardMotion';
import { ConversationWindow } from '../ui/conversation';
import { preloadConversationGraphite } from '../ui/conversationGraphite';
import { localizeGameText } from '../models/gameText';
import { relatedTip, relatedTipCards } from '../models/tipTerms';
import { GAME_FONT } from '../ui/fonts';
import { CrayonPatch, CRAYON_COLORS } from '../ui/crayon';
import { isControlKeyHeld } from '../ui/gameSpeed';
import { KeyboardNavigation } from '../ui/keyboardNavigation';
import { emitPrimaryClick, installPointerBack, onBackdropClick, onButtonClick, pointerActionHandled } from '../ui/pointerActions';
import { isNavigationInProgress, startScreen } from '../ui/navigation';
import { settingsButton } from '../ui/menuButton';
import { populateRunSettings, runMenuButton } from '../ui/runSettings';
import { openRunHelp } from '../ui/runHelp';
import { openMenuConfirmation } from '../ui/menuConfirmation';
import { closeMenuPage } from '../ui/menuPage';
import { captureSavePreview } from '../ui/savePreview';
// DEBUG_MODE_START
import { appendMapDebugButtons, installMapDebugBarControls, shouldSkipMapBattle } from '../debug/debugMode';
// DEBUG_MODE_END
import { saveMenuActions } from './SaveLoadScene';

const ui=(ja:string,en:string)=>SETTINGS_STATE.language==='ja'?ja:en;
type Data={newStage?:boolean;result?:'victory'|'defeat';inheritance?:boolean;loaded?:boolean;bgm?:string|null};
type Choice=[string,()=>void,boolean?];
type Group=Phaser.GameObjects.Container;
const effectText=(e:MapEffect)=>[
  e.heal?'HP +'+e.heal:'',e.ep?ui('快感値','EP')+' +'+e.ep:'',
  e.status?localize(STATUS_DESCRIPTIONS[e.status].name)+' ×'+(e.stacks??1):'',
  e.relic?localize(RELIC_DEFINITIONS[e.relic].name):'',e.card?localize(CARD_DEFINITIONS[e.card].name):'',
].filter(Boolean).join('  ');

export class MapScene extends Phaser.Scene {
  constructor(){super('MapScene');}
  private j!:Journey;
  private effects!:MapEffects;
  private board!:ReturnType<typeof theatre>;
  private hud!:ReturnType<typeof mapHud>;
  private voice!:BattleVoice;
  private panel!:Group;
  private modalOverlay!:Group;
  private tools!:Group;
  private busy=true;
  private dialogue=false;
  private settingsButtonBg?:CrayonPatch;
  private boardConfig!:ReturnType<typeof mapConfig>;
  private back?:()=>void;
  private revision=0;
  private get stage(){return MAP_STAGES[run.stage];}
  private route=()=>projection(this.j,run.stage);

  preload(){preloadConversationGraphite(this);}

  create(data:Data={}){
    this.dialogue=false;
    this.busy=true;this.back=undefined;
    RUN_SAVES.invalidateRetry();
    const fresh=!run.map;
    if(!MAP_STAGES[run.stage])run.stage=1;
    this.j=run.map??=newJourney(run.stage,undefined,data.newStage?0:run.battleIndex+Number(data.result==='defeat'),previousEncounter());
    if(data.inheritance)this.j.inheritance=true;
    const music=data.bgm!==undefined?data.bgm:BGM_BINDINGS.stageRoutes[run.stage];
    if(music!==undefined)void BGM.play(music);
    this.effects=new MapEffects(run,this.rise);
    if(fresh)this.effects.timing(T.MapStageStart);
    this.voice=new BattleVoice(()=>this.effects.voiceFacts());
    this.boardConfig=mapConfig(this.stage);
    this.board=theatre(this.game.canvas,{walker:sheet,atlas},this.route,this.boardConfig,MAP_CUES,MAP_DISPLAY,isControlKeyHeld);
    this.hud=mapHud(this,this.effects);
    this.panel=this.add.container().setDepth(100);
    this.tools=this.add.container().setDepth(500);
    this.modalOverlay=this.add.container().setDepth(7000).setVisible(false);
    this.bindInput();
    this.events.once('shutdown',RUN_SAVES.setCaptureProvider(()=>this.capture()));
    this.events.once('shutdown',()=>{this.revision++;this.voice.dispose();this.board.destroy();});
    void this.resumeMap(fresh?undefined:data.result,data.loaded);
  }

  private async resumeMap(result?:Data['result'],loaded=false){
    if(result && this.j.phase==='battle'){
      this.j.cycle=0;
      if(this.j.key!=='main'&&(result==='defeat'||here(this.j).kind==='boss')){
        await this.returnFromSide(result==='victory');return;
      }
      if(mainBoss(this.j)){
        const next=this.stage.next;
        if(next){
          run.stage=next;
          delete run.map;
          this.scene.restart({newStage:true});return;
        }
        this.j.phase='clear';
      }else resolveTile(this.j);
    }
    if(this.j.phase==='fight'){await this.fight();return;}
    this.stable(!loaded);
  }
  mapBackground(){return this.board.background();}
  private capture(){
    const p=this.effects.player;
    return {bgm:BGM.state.id,scene:'map' as const,floor:run.stage,run:snapshotRunState(),
      preview:{kind:'map' as const,hp:p.hp,maxHp:p.maxHp,ep:p.ep,maxEp:p.effectiveMaxEp}};
  }
  private stable(auto=true){
    this.busy=false;
    this.back=undefined;
    this.panel.removeAll(true);
    this.tools.setVisible(true).removeAll(true);
    this.board.show();
    this.syncPose();
    this.hud.refresh();

    const j=this.j, g=j.graphs[j.key];
    const stageName=localize(g.side?MAP_SIDES[g.side].name:this.stage.name);
    this.tools.add(this.label(640,659,stageName+'    '+here(j).d+' / '+g.depth,22));
    if(j.phase==='move'){
      const deck=this.add.container();
      this.tools.add(deck);
      this.deckButton(deck,run.deckIds.length);
      this.button(this.tools,1080,670,128,ui('現在地','Center'),()=>this.board.survey.close());
      this.button(this.tools,1200,670,104,ui('全体図','Map'),()=>this.overview());
      this.tools.add(this.label(640,692,ui('行き先を選択  ·  左右ドラッグで見渡す','Choose a path  ·  Drag to look around'),15));
    }else if(j.phase==='gate')this.sideChoice();
    else if(j.phase==='event')this.eventChoice();
    else if(j.phase==='clear')this.choices(ui('踏破しました！','Stage clear!'),[[ui('タイトルへ','Title'),()=>startScreen(this,'TitleScene',{})]]);
    else this.rest();
    const settings=settingsButton(this,ui('設定','Settings'),()=>this.showSettingsMenu(),'settings',
      ()=>!this.busy&&!this.modalOverlay.visible);
    this.settingsButtonBg=settings.bg;
    this.tools.add(settings.root);
    if(auto){
      const rev=++this.revision,save=this.capture();
      void captureSavePreview(this).then(image=>{
        if(rev===this.revision && this.sys.isActive())return RUN_SAVES.saveAuto({...save,preview:{...save.preview,image}});
      }).catch(e=>reportStorageError(e,'auto'));
    }
  }
  private lock(){
    this.busy=true;this.back=undefined;
    this.panel.removeAll(true);this.tools.removeAll(true);
    this.hud.hover.cancel();
  }
  private syncPose(){
    const {motion,calmPose}=this.board;
    const j=this.j;
    if(j.phase==='purge'||j.phase==='calm'){
      if(!motion.current)void motion.enter(j.phase==='purge'?'sit':calmPose(Math.max(0,(j.calmCount??1)-1)),true);
    }else if(this.effects.player.hasStatus('Aftershocks')){
      if(!motion.current)void motion.enter('pant');
    }else if(motion.current==='pant')void motion.exit();
  }
  private bindInput(){
    const free=()=>!this.busy&&!this.modalOverlay.visible&&!this.panel.length&&this.j.phase==='move'&&!isNavigationInProgress(this.game);
    // DEBUG_MODE_START
    installMapDebugBarControls(this,this.effects,this.hud.bars,()=>!free(),this.hud.refresh);
    // DEBUG_MODE_END
    installPointerBack(this,()=>{if(this.dialogue)return false;this.goBack();return true;});
    KeyboardNavigation.for(this).configure({
      scope:()=>this.modalOverlay.visible?this.modalOverlay:this.back?this.panel:undefined,
      escape:()=>this.goBack(),
    });
    this.input.keyboard?.on('keydown',(e:KeyboardEvent)=>{
      if(!free()||e.repeat||!/^([123])$/.test(e.key))return;
      const edge=here(this.j).edges[Number(e.key)-1];
      if(edge)void this.travel(edge.to);
    });
    const onActor=(p:Phaser.Input.Pointer)=>this.board.hitsPlayer(logical(p.x),logical(p.y));
    let press:{x:number;actor:boolean;offset:number;target?:string;drag:boolean}|undefined;
    const target=(p:Phaser.Input.Pointer)=>this.board.target(logical(p.x),logical(p.y));
    this.input.on('pointerdown',(p:Phaser.Input.Pointer,over:unknown[])=>{
      press=free()&&!over.length&&p.button===0?{x:logical(p.x),actor:onActor(p),offset:this.board.survey.offset,target:target(p),drag:false}:undefined;
    });
    this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{
      if(!free())return;
      if(press&&p.isDown){
        const delta=press.x-logical(p.x);
        if(Math.abs(delta)>6)press.drag=true;
        if(press.drag){this.board.focus(null);this.board.survey.pan(press.offset+delta);}
      }else this.board.focus(target(p)??null);
    });
    this.input.on('pointerup',(p:Phaser.Input.Pointer)=>{
      const start=press;press=undefined;
      if(!start||!free()||pointerActionHandled(p)||p.button!==0)return;
      if(start.drag){if(Math.abs(this.board.survey.offset)<40)this.board.survey.close();return;}
      if(start.actor&&onActor(p)){
        const done=this.board.motion.poke();
        if(done){
          const release=this.voice.play('touch',{'touch:head':1});
          void done.finally(()=>release?.());
        }
        return;
      }
      if(start.target&&start.target===target(p))void this.travel(start.target);
    });
    this.input.on('pointerupoutside',()=>{press=undefined;});
  }

  private async travel(id:string){
    const edge=here(this.j).edges.find(e=>e.to===id);
    if(!edge||this.busy)return;
    this.lock();playSe('confirm');
    advance(this.j,id);
    const n=here(this.j);
    // DEBUG_MODE_START
    if(shouldSkipMapBattle(n.kind))resolveTile(this.j);
    // DEBUG_MODE_END
    if(n.kind==='battle'&&this.j.phase==='fight')this.chooseTeam();
    const messages:{text:string;ms:number}[]=[];
    const stop=(key:string,tile:boolean)=>({
      trap:MAP_TRAPS[key],tile,
      apply:async(shake:(value:number)=>void,peak:()=>void)=>{
        if(tile)this.effects.timing(T.MapMove);
        const message={text:'',ms:0};
        messages.push(message);
        this.trapShake=shake;this.trapPeak=peak;
        try{
          const trap=MAP_TRAPS[key],result=await this.applyEffect(trap.effect);
          const title=[localize(trap.name),result].filter(Boolean).join('　');
          message.text=trap.message?localize(trap.message)+'\n'+title:title;
          message.ms=trap.message?2600:800;
        }finally{if(this.trapShake===shake){this.trapShake=undefined;this.trapPeak=undefined;}}
      }
    });
    await this.board.walk(id,[...(edge.trap?[stop(edge.trap,false)]:[]),...(n.trap?[stop(n.trap,true)]:[])]);
    if(!n.trap)this.effects.timing(T.MapMove);
    for(const {text,ms} of messages)await this.narrate(text,ms);
    if(n.kind==='exit'){await this.returnFromSide(true);return;}
    if(n.kind==='event'&&this.novel(MAP_EVENTS[n.event!].conversation))return;
    if(this.j.phase==='fight')await this.fight();
    else this.stable();
  }
  private chooseTeam(){
    const n=here(this.j),ids=this.route().opponents(n);
    if(n.kind!=='boss')this.j.previous={ids,threat:n.threat!};
    return ids;
  }
  private async fight(){
    this.lock();
    const n=here(this.j);
    const ids=n.kind==='battle'?this.j.previous!.ids:this.chooseTeam();
    this.j.phase='battle';
    this.effects.timing(T.MapBattle);
    setCurrentEncounterEnemyIds(ids,n.threat);
    const openingConversation=this.j.inheritance?'inheritanceStart':undefined;
    delete this.j.inheritance;
    const ms=MAP_DISPLAY.fadeMs;
    this.cameras.main.fadeOut(ms);
    await this.delay(ms);
    startScreen(this,'BattleScene',{openingConversation});
  }
  private deckButton(root:Group,count:number){
    root.setPosition(106,670);
    const {bg,text}=this.button(root,0,0,164,ui('デッキ','Deck')+'  '+count,()=>this.deck(false));
    if(this.busy)bg.disableInteractive();
    return text;
  }
  private async feedback(before:ReturnType<MapEffects['beforeChange']>,effect:MapEffect={},sleep=false){
    const change=this.effects.changesSince(before,effect);
    await showMapChanges(this,this.hud,this.effects,change,(root,count)=>this.deckButton(root,count),sleep);
    return change;
  }
  private async applyEffect(effect:MapEffect){
    const before=this.effects.beforeChange();
    await this.effects.apply(effect);
    const change=await this.feedback(before,effect);
    // Descriptions before a choice show nominal values. After it, report the actual result.
    const status=change.statuses.find(s=>s.id===effect.status);
    return effectText({...effect,heal:change.hp>0?change.hp:undefined,
      relic:change.owned?undefined:effect.relic,status:status&&status.to>status.from?status.id:undefined,
      stacks:status?status.to-status.from:undefined});
  }
  private trapPeak?:()=>void;
  private trapShake?: (value:number)=>void;
  private novel(id?:string){
    if(!id)return false;
    startScreen(this,'DefeatEventScene',{conversationId:id,completion:'map'});
    return true;
  }
  private eventChoice(){
    const event=MAP_EVENTS[here(this.j).event!];
    const choose=async(index:number,card?:string)=>{
      if(this.busy)return;
      const o=event.choices[index];
      if(o.chooseCard&&!card){
        offerCards(this.j,index);
        if(this.j.offer){this.stable();return;}
      }
      this.lock();
      await this.applyEffect(card?{...o.effect,card}:o.effect);
      this.effects.timing(T.MapEventEnd);
      if(o.battle){
        if(o.team)here(this.j).team=o.team;
        this.j.phase='fight';
      }else resolveTile(this.j);
      if(!this.novel(o.conversation))await this.resumeMap();
    };
    const offer=this.j.offer;
    if(offer){
      this.box(this.panel,718,432,ui('祈りに応えたカードを1枚選ぶ','Choose one card'));
      const text=(value:LocalizedText)=>localizeGameText(value,undefined,undefined,this.hud.context().consumptionBonus);
      offer.ids.forEach((id,i)=>{
        const x=640+(i-(offer.ids.length-1)/2)*214;
        const view=createPilePreview(this,CARD_DEFINITIONS[id],x,352,1,text);
        this.panel.add(view);
        const hit=this.add.rectangle(x,352,170,235,0,0).setInteractive({useHandCursor:true});
        this.panel.add(hit);
        hit.on('pointerover',()=>view.setScale(1.07));
        hit.on('pointerout',()=>view.setScale(1));
        onButtonClick(hit,()=>choose(offer.choice,id),'confirm',()=>!this.busy&&!this.modalOverlay.visible);
        this.button(this.panel,x,520,170,ui('受け取る','Take'),()=>choose(offer.choice,id));
      });
      return;
    }
    this.choices(localize(event.name),event.choices.map((o,index)=>[
      localize(o.name)+(o.chooseCard?'　'+ui(o.chooseCard.category==='caress'?'愛撫':'攻撃',o.chooseCard.category==='caress'?'Caress':'Attack')+
        ui(' '+o.chooseCard.count+'枚から1枚',' · 1 of '+o.chooseCard.count):'   '+effectText(o.effect)),()=>choose(index),
    ]),event.prompt?localize(event.prompt):'');
  }
  private sideChoice(){
    const side=MAP_SIDES[here(this.j).gate!],opt=side.decline;
    const mods=this.stage.stageEffects?[side.offset?ui('危険度 ','Danger ')+(side.offset>0?'+':'')+side.offset:'',side.trap?ui('道中の罠 ','Road traps ')+(side.trap>0?'+':'')+side.trap+'%':''].filter(Boolean).join('  '):'';
    this.choices(localize(side.name),[
      [ui('脇道に入る','Enter')+'   '+mods,()=>{gate(this.j,true);this.effects.timing(T.MapSideEnter);this.stable();}],
      [opt?localize(opt.name)+'   '+effectText(opt.effect):ui('通り過ぎる','Pass by'),async()=>{
        this.lock();gate(this.j,false);
        if(opt)await this.applyEffect(opt.effect);
        if(!this.novel(opt?.conversation))this.stable();
      }],
    ],localize(side.description)+'\n'+localize(side.goal)+(effectText(side.reward)?'   '+effectText(side.reward):''));
  }
  private async returnFromSide(won:boolean){
    const side=MAP_SIDES[this.j.key];
    const result=won?await this.applyEffect(side.reward):'';
    leaveSide(this.j);
    this.effects.timing(T.MapSideExit);
    this.board.show();
    this.hud.refresh();
    this.message(won?ui('狭い通路を抜けると、見覚えのある分かれ道に出た。','She emerges at a familiar fork. She made it through the side path.')+(result?'\n'+result:''):ui('脇道の入口で目を覚ました。頬に触れる石が冷たい。\n身体に残る痛みが、さっきの出来事を思い出させる。','The cold stone wakes her at the side path entrance. The ache in her body brings it all back.'),()=>this.stable());
  }

  private async finishRest(action?:'deck'|'sleep'){
    this.lock();
    await this.board.motion.exit();
    if(!this.scene.isActive())return;
    const j=this.j;
    if(here(j).camp){
      const used=action??(j.phase==='purge'?'purge':j.phase==='calm'?'calm':undefined);
      if(used){
        (j.campUsed??=[]).push(used);
        delete j.calmCount;delete j.restClimaxes;delete j.purgeTarget;
        j.phase='rest';
        this.message(ui('この場所はまだ安全そうだ。','This place still seems safe.'),()=>this.stable());
        return;
      }
      this.effects.timing(T.MapRest);
      await this.returnFromSide(true);
      return;
    }
    this.effects.timing(T.MapRest);
    resolveTile(j);this.stable();
  }
  private rest(){
    this.back=undefined;
    const f=this.effects,c=MAP_REST;
    const done:Choice=[ui('休憩を終える','Finish'),()=>this.finishRest()];
    const calm:Choice=[ui('身体を鎮める','Calm down')+'    '+ui('絶頂するまで','Until climax'),async()=>{
      this.lock();this.j.phase='calm';
      const count=this.j.calmCount??0;
      await this.board.motion.enter(this.board.calmPose(count));
      this.j.calmCount=count+1;
      const before=f.beforeChange();
      await f.calm();await this.feedback(before);
      this.message(localize(c.calmMessage),()=>f.canCalm?this.stable():this.finishRest());
    },f.canCalm];
    const describe=(id:NonNullable<Journey['purgeTarget']>,text:LocalizedText)=>{
      const kind=id.split('_')[1],enemy=ENEMY_DEFINITIONS[kind[0].toLowerCase()+kind.slice(1)];
      return localize(text).replace(/\{parasite\}/g,localize((enemy??STATUS_DESCRIPTIONS[id]).name))
        .replace(/\{part\}/g,localize(bodyPartDefaultName(id.startsWith('InfestedV')?'V':'A')));
    };
    const target=this.j.purgeTarget;
    if(target){
      const title=ui('引き抜く　絶頂','Pull out　Climaxes ')+f.restClimaxes+ui('回　成功率 ','　Chance ')+f.pullChance+'%';
      this.choices(ui('異物を掻き出す','Remove a parasite'),[[title,async()=>{
        this.lock();
        const before=f.beforeChange(),ok=f.pull();
        await this.feedback(before);
        this.message(describe(target,ok?c.pullSuccess:f.pullFailureMessage),
          ()=>f.canPurge('V')||f.canPurge('A')?this.stable():this.finishRest());
      }],done],localize(STATUS_DESCRIPTIONS[target].name));
      return;
    }
    const purge=(part:'V'|'A'):Choice=>[
      localize(bodyPartDefaultName(part))+'    '+ui('快感値','EP')+' +'+f.purgeCost,
      async()=>{
        this.lock();this.j.phase='purge';
        await this.board.motion.enter('squat');
        const before=f.beforeChange();
        const previousChance=f.pullChance;
        if(!await f.stir(part,id=>this.narrate(describe(id,c.stirMessage))))return;
        await this.board.motion.enter('sit');
        await this.feedback(before);
        if(previousChance>0&&!f.pullChance&&!await this.narrate(localize(c.pullLimit),undefined,'quote'))return;
        this.stable();
      },f.canPurge(part)];
    const parts=()=>{
      this.back=this.j.phase==='purge'?undefined:()=>this.rest();
      this.choices(ui('異物を掻き出す','Remove a parasite'),[purge('V'),purge('A'),this.back?[ui('戻る','Back'),this.back]:done]);
    };
    if(this.j.phase==='calm')this.choices(ui('身体を鎮める','Calm down'),[calm,done]);
    else if(this.j.phase==='purge')parts();
    else {
      const camp=here(this.j).camp;
      const activities:Choice[]=[
      [ui('休む','Sleep')+'     HP +'+c.healPercent+'%    '+ui('快感値・下限','EP & floor')+' ×'+c.epRetainedPercent+'%',async()=>{
        this.lock();
        const before=f.beforeChange();
        await this.board.motion.enter('sleep');
        f.sleep();await this.feedback(before,{heal:c.healPercent},true);
        this.message(this.boardConfig.cellBedX&&!camp&&(MAP_SIDES[this.j.key]?.theme??this.stage.theme)==='cave'?localize(c.sleepMessage):localize(c.tentMessage),()=>this.finishRest('sleep'));
      }],calm,
      [ui('異物を掻き出す','Remove a parasite'),parts,f.canPurge('V')||f.canPurge('A')],
      [ui('持ち物を整理する    最大','Remove up to ')+c.removeCards+ui('枚削除',' cards'),()=>this.deck(true),run.deckIds.length>1],
      ];
      if(camp){
        const used=this.j.campUsed??[];
        const keys=['sleep','calm','purge','deck'] as const;
        this.choices(ui('放置されたテント','Abandoned tent'),[
          ...activities.filter((_,i)=>!used.includes(keys[i])),[ui('脇道の入口に戻る','Return to the entrance'),()=>this.finishRest()],
        ],ui('それぞれの行動を一度ずつ選べる。','Each activity is available once.'));
      }else this.choices(ui('休憩','Rest'),activities,ui('次の見回りまで、できることは一つだけ。','Time for one activity before the next patrol.'));
    }
  }

  private delay(ms:number):Promise<void>{return new Promise(resolve=>this.time.delayedCall(ms,()=>resolve()));}
  private rise:Rise=async(start,end,max,parts,peak,index)=>{
    const voice=this.voice,hit=Symbol(),hud=this.hud;
    if(index)hud.refresh();
    const cause={...Object.fromEntries(parts.map(part=>['part:'+part,1])),...(this.j.phase==='calm'?{'source:card':1,'card:rubOneOut':1}:{'source:system':1})};
    voice.beginAction();
    const release=voice.play(peak?'peak':'ep',cause,hit);
    await animateMapRise(this,hud,start,end,max,peak,index,()=>isControlKeyHeld()?0:voice.peakTiming(hit)?.start??0,MAP_DISPLAY,this.trapShake,(ratio,atPeak)=>{
      if(atPeak)this.trapPeak?.();
      this.board.motion.rise(ratio,atPeak);
    });
    release?.();voice.endAction();
    await this.board.motion.settle();
  };

  private label(x:number,y:number,s:string,size=18){
    return this.add.text(x,y,s,{fontFamily:GAME_FONT,fontSize:size,color:'#ffefdc',stroke:'#201126',strokeThickness:4,align:'center'}).setOrigin(.5);
  }
  private button(root:Group,x:number,y:number,width:number,title:string,action:()=>void,enabled=true){
    const bg=new CrayonPatch(this,x,y,width,38,CRAYON_COLORS.button,1,{surface:'button'});
    const text=this.label(x,y,title,17);
    if(text.width>width-18)text.setScale((width-18)/text.width);
    root.add([bg,text]);
    if(!enabled){bg.setAlpha(.42);text.setAlpha(.5);return {bg,text};}
    bg.setInteractive({useHandCursor:true});
    bg.on('pointerover',()=>bg.setHoverColor(CRAYON_COLORS.hover));
    bg.on('pointerout',()=>bg.setHoverColor());
    onButtonClick(bg,()=>action(),'confirm',()=>!this.busy&&(!this.modalOverlay.visible||root===this.modalOverlay));
    KeyboardNavigation.for(this).register(bg);
    return {bg,text};
  }
  private box(root:Group,w:number,h:number,title:string){
    root.removeAll(true);
    const shade=this.add.rectangle(640,360,1280,720,0x100b21,.46).setInteractive();
    if(this.back)onBackdropClick(shade,this.back);
    root.add([shade,new CrayonPatch(this,640,360,w,h,0x261c31,.97).setInteractive(),this.label(640,400-h/2,title,24)]);
  }
  private choices(title:string,options:Choice[],caption=''){
    const extra=caption.includes('\n')?24:0;
    const h=140+options.length*54+extra;
    this.box(this.panel,580,h,title);
    if(caption){
      const hint=this.label(640,431+extra/2-h/2,caption,16);
      if(hint.width>540)hint.setScale(540/hint.width);
      this.panel.add(hint);
    }
    options.forEach(([name,action,enabled],i)=>this.button(this.panel,640,478+extra-h/2+i*54,490,name,action,enabled));
  }
  private async narrate(text:string,dismissMs?:number,speaker?:'quote'){
    this.lock();
    this.dialogue=true;
    const completed=await ConversationWindow.narration(this,text,dismissMs,speaker);
    if(completed)this.dialogue=false;
    return completed;
  }
  private message(text:string,next:()=>void){
    void this.narrate(text).then(completed=>{if(completed)next();});
  }
  private deck(edit:boolean){
    this.tools.setVisible(false);
    this.panel.removeAll(true);
    this.hud.hover.cancel();
    const context=this.hud.context;
    const limit=Math.min(MAP_REST.removeCards,run.deckIds.length-1);
    const close=()=>{
      this.hud.hover.cancel();
      this.tweens.killTweensOf(this.panel);
      this.panel.setAlpha(1);
    };
    this.back=()=>{close();this.stable(false);};
    const tip=this.hud.tooltip;
    let owner:Group|undefined;
    const cards=run.deckIds.map((id,index)=>({uid:'deck-'+index,definition:CARD_DEFINITIONS[id]}));
    const displayText=(text:LocalizedText)=>localizeGameText(text,undefined,undefined,context().consumptionBonus);
    populatePileBrowser(this,this.panel,cards,{
      title:edit?ui('持ち物を整理する','Organize deck'):ui('デッキ','Deck'),
      subtitle:edit?ui('削除するカードを選択してください。もう一度選ぶと解除します。','Select cards to remove. Select again to deselect.'):
        ui('所持カード一覧・表示順はドロー順とは異なります','All cards · display order is not draw order'),
      close:this.back,
      localize:displayText,
      hover:this.hud.hover,
      tips:view=>({
        enabled:()=>!this.modalOverlay.visible,
        describe:term=>relatedTip(term,context()),
        visible:()=>tip.visible&&owner===view,
        show:(text,bounds,term)=>{
          owner=view;
          tip.show(text,relatedTipCards(term),undefined,undefined,term);
          tip.place(bounds.centerX-tip.width/2,bounds.top-4,true);
        },
      }),
      removal:edit?{limit,confirm:indices=>{
        if(this.busy||!this.effects.remove(indices))return;
        close();
        this.lock();
        this.panel.add(this.add.rectangle(640,360,1280,720,0x080d16,.88).setInteractive());
        const views=indices.map(i=>createPilePreview(this,cards[i].definition,640,360,1,displayText));
        showRemovedCards(this,views,()=>this.finishRest('deck'),MAP_DISPLAY);
      }}:undefined,
    });
  }
  private overview(){
    this.tools.setVisible(false);
    this.hud.hover.cancel();
    this.back=()=>this.stable(false);
    this.box(this.panel,1170,566,ui('全体図','Overview'));
    const j=this.j,g=j.graphs[j.key],c=mapConfig(this.stage),lines=this.add.graphics();
    this.panel.add(lines);
    const xy=(d:number,i:number)=>[120+1040*d/g.depth,355+(i-(g.rows[d].length-1)/2)*Math.min(93,380/Math.max(1,g.rows[d].length-1))];
    const size=Math.min(21,465/g.depth);
    const names={battle:ui('戦','Fight'),event:'?',trap:'!',boss:ui('ボス','Boss'),rest:ui('休','Rest'),gate:ui('脇','Gate'),exit:ui('出口','Exit'),start:'◈'};
    for(const row of g.rows)for(const n of row){
      const seen=visible(n,here(j).d,c);
      if(!seen.layout)continue;
      const [x,y]=xy(n.d,n.i),taken=j.path[n.d]===n.id;
      for(const e of n.edges){
        const next=g.rows[n.d+1].find(v=>v.id===e.to)!;
        const vis=visible(next,here(j).d,c);
        if(!vis.layout)continue;
        const [u,v]=xy(next.d,next.i);
        const used=taken&&j.path[next.d]===next.id;
        lines.lineStyle(used?4:2,used?0xff86b2:0x91758b,1).lineBetween(x,y,u,v);
        if(e.trap&&vis.road)this.panel.add(this.label((x+u)/2,(y+v)/2,'!',14));
      }
      lines.fillStyle(n===here(j)?0xad4f79:0x473048).fillCircle(x,y,size);
      const title=seen.type&&!(n.kind==='gate'&&!seen.gate)?names[n.kind]:'·';
      this.panel.add(this.label(x,y,title+(seen.risk&&n.kind==='battle'?n.threat:'')+(seen.gate&&n.kind!=='gate'?' +':''),15).setScale(size/21).setAlpha(!taken&&n.d<=here(j).d?.42:1));
    }
    this.button(this.panel,640,599,160,ui('閉じる','Close'),this.back);
  }
  private goBack(){
    if(this.busy||isNavigationInProgress(this.game))return;
    if(this.modalOverlay.visible){
      playSe('back');
      if(!closeMenuPage(this.modalOverlay))this.hideModal();
    }else if(this.back){playSe('back');this.back();}
    else if(this.board.survey.active)this.board.survey.close();
    else if(this.settingsButtonBg?.input?.enabled)emitPrimaryClick(this.settingsButtonBg);
  }
  private createModalButton=runMenuButton.bind(null,this);
  private showHelpPage(){
    openRunHelp(this.modalOverlay,this.effects.player,this.createModalButton);
  }
  private showConfirmDialog(message:LocalizedText,onConfirm:()=>void){
    openMenuConfirmation(this.modalOverlay,message,onConfirm,this.createModalButton);
  }
  private hideModal(){this.modalOverlay.setVisible(false).removeAll(true);}
  private showSettingsMenu(){
    this.modalOverlay.removeAll(true);
    this.hud.hover.cancel();
    this.board.focus(null);
    populateRunSettings(this.modalOverlay,{
      close:()=>this.hideModal(),
      refreshLanguage:()=>{
        Object.assign(this.boardConfig,mapConfig(this.stage));
        this.stable(false);
        this.showSettingsMenu();
      },
      saves:saveMenuActions(this,()=>this.hideModal(),()=>this.showSettingsMenu()),
      help:()=>this.showHelpPage(),
      returnToTitle:()=>this.showConfirmDialog(l('Return to title?','タイトルに戻ります。よろしいですか？'),
        ()=>startScreen(this,'TitleScene',{})),
    });
    // DEBUG_MODE_START
    appendMapDebugButtons(this,this.modalOverlay,this.effects,()=>{
      this.hud.refresh();
      this.syncPose();
      if(['rest','calm','purge'].includes(this.j.phase))this.rest();
    });
    // DEBUG_MODE_END
  }
}
