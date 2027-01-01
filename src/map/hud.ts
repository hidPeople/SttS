import Phaser from 'phaser';
import { GAME_FONT } from '../ui/fonts';
import { RibbonHud } from '../ui/ribbonHud';
import { HoverTooltip } from '../ui/hoverTooltip';
import { vitalTip } from '../ui/vitalTips';
import { TipPanel } from '../ui/tipPanel';
import { createDataIcon } from '../ui/dataIcon';
import { RELIC_HUD_LAYOUT as R, PLAYER_STATUS_HUD_LAYOUT as S, ICON_HUD_LAYOUT as I } from '../data/ui';
import { relicGrid } from '../models/relicLayout.mjs';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { RELIC_DEFINITIONS } from '../data/relics';
import { cardTermDescription } from '../models/cardDescription';
import { relicStatusConsumptionBonus } from '../models/relicRules';
import type { StatusEffect } from '../models/types';
import { relicTipDescription } from '../models/tipTerms';
import { hasDefeatMark } from '../models/defeat';
import type { MapEffects } from './effects';
import { localize } from '../models/localization';

export function mapHud(scene:Phaser.Scene,effects:MapEffects){
  const p=effects.player;
  const context=()=>({
    orgasms:p.orgasmCount,carryBlock:p.relicIds.includes('livingClothes'),
    consumptionBonus:(status:StatusEffect)=>relicStatusConsumptionBonus(p,status),
  });
  const tooltip=new TipPanel(scene,context).setDepth(6500);
  const hover=new HoverTooltip(scene,()=>tooltip.hide(),()=>tooltip);
  const icons=scene.add.container().setDepth(10);
  const relicIcons=new Map<string,Phaser.GameObjects.Container>();
  const statusIcons=new Map<StatusEffect,Phaser.GameObjects.Container>();
  const tip=(icon:Phaser.GameObjects.GameObject,text:()=>string,x:number,y:number)=>{
    hover.bind(icon,()=>{tooltip.show(text());tooltip.place(x,y+22);});
  };
  const bar=(y:number,color:number)=>scene.add.rectangle(28,y,190,16,color,0).setOrigin(0,.5).setInteractive({useHandCursor:true});
  const fill=(y:number,color:number)=>new Phaser.GameObjects.Rectangle(scene,28,y,190,16,color).setOrigin(0,.5);
  const hpBg=bar(52,0x17351f),hpFill=fill(52,0x39b769);
  const epBg=bar(79,0x3a1730),epFill=fill(79,0xf14694),epReserveFill=fill(79,0x98345c);
  const text=(y:number)=>scene.add.text(123,y,'',{fontFamily:GAME_FONT,fontSize:15,fontStyle:'bold',stroke:'#25152a',strokeThickness:3}).setOrigin(.5).setDepth(6);
  const hp=text(52),ep=text(79);
  const name=text(25);
  const bars={hpBg,epBg,hasEp:true};
  for(const [kind,hit] of [['hp',hpBg],['ep',epBg]] as const){
    hover.bind(hit,()=>{
      tooltip.show(vitalTip(p,kind,p.effectiveMaxEp,effects.run.playerEpReserveValue));
      tooltip.place(hit.x,hit.y+14);
    });
  }
  const setEp=(v:number,max:number,reserve=effects.run.playerEpReserveValue)=>{
    epFill.setScale(v/max,1);
    epReserveFill.setScale(reserve/max,1);
    ep.setText('EP  '+Math.round(v)+' / '+max);
  };
  // RibbonHud samples the highest fill from its first frame, including construction.
  hpFill.setScale(p.hp/p.maxHp,1);
  setEp(p.ep,p.effectiveMaxEp);
  const ribbon=new RibbonHud(scene,{hpBg,hpFill,epBg,epFill,epReserveFill},true);
  const setHp=(value:number)=>{
    hpFill.setScale(value/p.maxHp,1);
    hpFill.setFillStyle(value<p.maxHp/3?0xd94a56:0x39b769);
    ribbon.setVitals(value,p.maxHp,0,false,false);
    hp.setText('HP  '+Math.round(value)+' / '+p.maxHp);
  };
  const refresh=()=>{
    name.setText(localize(p.definition.name));
    setHp(p.hp);
    setEp(p.ep,p.effectiveMaxEp);
    icons.removeAll(true);
    relicIcons.clear();statusIcons.clear();
    hover.refreshVisible();
    const grid=relicGrid(R,I.gap);
    p.relicIds.forEach((id,i)=>{
      const def=RELIC_DEFINITIONS[id],pos=grid.offset(i);
      const {group,icon}=createDataIcon(scene,'Relic',id,def,R.iconSize,{counter:def.counter});
      icons.add(group.setPosition(R.x+pos.x,R.y+pos.y));
      relicIcons.set(id,group);
      tip(icon,()=>relicTipDescription(def,p.orgasmCount),group.x,group.y);
    });
    [...p.statuses].forEach(([id,stacks],i)=>{
      const {group,icon}=createDataIcon(scene,'Status',id,STATUS_DESCRIPTIONS[id],S.iconSize,{stacks,defeatMark:hasDefeatMark(id,effects.run)});
      icons.add(group.setPosition(S.x+(i%I.statusColumns)*(S.iconSize+I.gap),S.y+Math.floor(i/I.statusColumns)*(S.iconSize+I.statusRowGap)));
      statusIcons.set(id,group);
      tip(icon,()=>cardTermDescription(id,context().carryBlock,undefined,'player',context().consumptionBonus),group.x,group.y);
    });
  };
  refresh();
  return {ribbon,refresh,setHp,setEp,tooltip,epFill,context,hover,bars,relicIcons,statusIcons};
}
