import {variants} from './timing.mjs';

export const storageKey='stts-reaction-playback-v1';
const automatic=variants.flatMap((s,i)=>s.type==='auto'?[i]:[]);
const choices={
  life:['seconds','count','keep'],
  movement:['common','follow','forecast'],
  hoverPolicy:['overlap','new','move','hide'],
  horizontalBody:['overlapVac','split'],
};

// The defaults define the transferable fields. Never copy preview labels,
// simulation state or unknown properties from browser storage into a patch.
function placement(index,source){
  const values={};
  for(const [key,base] of Object.entries(variants[index])){
    if(key==='name'||key==='type')continue;
    const value=source?.[key];
    const valid=choices[key]?choices[key].includes(value):
      typeof base==='number'?Number.isFinite(value):typeof value===typeof base;
    values[key]=valid?value:base;
  }
  // Existing plans used one scale for both writing directions.
  if(!Number.isFinite(source?.horizontalBodyScale))values.horizontalBodyScale=values.body;
  return values;
}

export function studioPlacements({initial,applied}){
  const view=(config,name)=>({...structuredClone(config.placement),name,type:'auto'});
  return {settings:[view(initial,'編集中'),view(applied,'本体')],active:0};
}
export function studioPlacementPatch({type,name,...placement}){
  return {format:'stts-reaction-placement',version:1,placement};
}

export function placementPatch(settings,active){
  if(!automatic.includes(active))throw Error('自動配置を選んでください。');
  return {format:'stts-reaction-placement',version:1,placement:placement(active,settings[active])};
}

export function savePlacements(settings,active){
  return JSON.stringify({selected:automatic.indexOf(active),plans:automatic.map(i=>placement(i,settings[i]))});
}

export function restorePlacements(text){
  let saved;
  try{saved=JSON.parse(text)}catch{ /* A damaged local snapshot should not block startup. */ }
  const settings=structuredClone(variants);
  if(Array.isArray(saved?.plans)){
    automatic.forEach((index,i)=>Object.assign(settings[index],placement(index,saved.plans[i])));
  }
  const active=Number.isInteger(saved?.selected)?automatic[saved.selected]:undefined;
  return {settings,active:active??automatic[0]};
}
