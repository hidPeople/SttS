import {RELIC_HUD_LAYOUT as relic,PLAYER_STATUS_HUD_LAYOUT as status,ICON_HUD_LAYOUT as grid,RIBBON_HUD} from '../../src/data/ui.ts';
import {PLAYER_DEFINITION as player} from '../../src/data/player.ts';
import {relicGrid,settingsBounds} from '../../src/models/relicLayout.mjs';

const relics=['succubusBlood','contractSigil','marathonRunner','manualOfBrothel','livingClothes','professionalism','lilimBlood','extremeYoga','essenceBarrier','secretPocket','heroicAppetite','pheromones','provocateur','todaysTreat','alluringBody','burusera','neverSkipPussyDay'];
const states=['BSensitivityLv1','VSensitivityLv2','Aphrodisiac','TurnedOn','CSensitivityLv3','ASensitivityLv2','Aftershocks','ExtremeFatigue'];
const box=({x,y,width:w,height:h})=>`left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px`;
export function badges(kind,count){
  const isRelic=kind==='Relic',layout=isRelic?relic:status;
  const {iconSize:size}=layout,slots=relicGrid(relic,grid.gap);
  const list=isRelic?relics:states;
  return Array.from({length:count},(_,i)=>{
    const {x,y}=isRelic?slots.offset(i):{x:i%grid.statusColumns*(size+grid.gap),y:Math.floor(i/grid.statusColumns)*(size+grid.statusRowGap)};
    const name=list[i%list.length];
    return `<img style="${box({x:x+layout.x,y:y+layout.y,width:size,height:size})}" alt="${name}" title="${name}（配置見本）" src="../../assets/image/icon/fhd/${kind}/${name}.png">`;
  }).join('');
}
function gauge(label,y,n,max,colors){
  return `<div class="ribbon" style="top:${y-8}px"><i style="width:${100*n/max}%;background:linear-gradient(${[...colors].reverse().join(',')})"></i>
    <strong>${label}　${n} / ${max}</strong></div>`;
}
export function setupHud(){
  const $=id=>document.getElementById(id);
  const settings=$('hudSettings');
  $('gear').style.cssText=box(settingsBounds);
  $('gear').onclick=()=>settings.showModal();
  $('epDemo').max=player.maxEp;
  const update=()=>{
    for(const el of settings.querySelectorAll('[type=range]'))el.nextElementSibling.value=el.value;
    $('icons').innerHTML=badges('Relic',+$('relicDemo').value)+badges('Status',+$('stateDemo').value);
    $('epDemoBar').innerHTML=gauge('EP',79,+$('epDemo').value,player.maxEp,RIBBON_HUD.epColors);
  };
  settings.oninput=update;
  update();
  return (hp,max)=>{
    $('health').innerHTML=`<span class="brush">${player.name.ja}</span>`+
      gauge('HP',52,hp,max,hp/max<.25?RIBBON_HUD.lowHpColors:RIBBON_HUD.hpColors);
  };
}
