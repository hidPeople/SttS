import Phaser from 'phaser';
import { GAME_FONT } from '../ui/fonts';
import { RibbonHud } from '../ui/ribbonHud';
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
  const icons=scene.add.container().setDepth(10);
  const tip=(icon:Phaser.GameObjects.GameObject,text:()=>string,x:number,y:number)=>{
    icon.on('pointerover',()=>{tooltip.show(text());tooltip.place(x,y+22);});
    icon.on('pointerout',()=>tooltip.hide());
  };
  const bar=(y:number,color:number)=>scene.add.rectangle(28,y,190,16,color).setOrigin(0,.5).setAlpha(0);
  const fill=(y:number,color:number)=>new Phaser.GameObjects.Rectangle(scene,28,y,190,16,color).setOrigin(0,.5);
  const hpBg=bar(52,0x17351f),hpFill=fill(52,0x39b769);
  const epBg=bar(79,0x3a1730),epFill=fill(79,0xf14694),epReserveFill=fill(79,0x98345c);
  const text=(y:number)=>scene.add.text(123,y,'',{fontFamily:GAME_FONT,fontSize:15,fontStyle:'bold',stroke:'#25152a',strokeThickness:3}).setOrigin(.5).setDepth(6);
  const hp=text(52),ep=text(79);
  text(25).setText(localize(p.definition.name));
  const setEp=(v:number,max:number)=>{
    epFill.setScale(v/max,1);
    epReserveFill.setScale(effects.run.playerEpReserveValue/max,1);
    ep.setText('EP  '+Math.round(v)+' / '+max);
  };
  // RibbonHud samples the highest fill from its first frame, including construction.
  hpFill.setScale(p.hp/p.maxHp,1);
  setEp(p.ep,p.effectiveMaxEp);
  const ribbon=new RibbonHud(scene,{hpBg,hpFill,epBg,epFill,epReserveFill},true);
  const refresh=()=>{
    hpFill.setScale(p.hp/p.maxHp,1);
    hpFill.setFillStyle(p.hp<p.maxHp/3?0xd94a56:0x39b769);
    ribbon.setVitals(p.hp,p.maxHp,0,false,false);
    hp.setText('HP  '+p.hp+' / '+p.maxHp);
    setEp(p.ep,p.effectiveMaxEp);
    icons.removeAll(true);
    tooltip.hide();
    const grid=relicGrid(R,I.gap);
    p.relicIds.forEach((id,i)=>{
      const def=RELIC_DEFINITIONS[id],pos=grid.offset(i);
      const {group,icon}=createDataIcon(scene,'Relic',id,def,R.iconSize,{counter:def.counter});
      icons.add(group.setPosition(R.x+pos.x,R.y+pos.y));
      tip(icon,()=>relicTipDescription(def,p.orgasmCount),group.x,group.y);
    });
    [...p.statuses].forEach(([id,stacks],i)=>{
      const {group,icon}=createDataIcon(scene,'Status',id,STATUS_DESCRIPTIONS[id],S.iconSize,{stacks,defeatMark:hasDefeatMark(id,effects.run)});
      icons.add(group.setPosition(S.x+(i%I.statusColumns)*(S.iconSize+I.gap),S.y+Math.floor(i/I.statusColumns)*(S.iconSize+I.statusRowGap)));
      tip(icon,()=>cardTermDescription(id,false,undefined,'player'),group.x,group.y);
    });
  };
  refresh();
  return {ribbon,refresh,setEp,tooltip,epFill,context};
}
