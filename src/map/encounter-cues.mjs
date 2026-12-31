import {random} from './graph.mjs';

// Enemy IDs come from the stage encounter pool. A positive value is a relative
// weight within that enemy's row. The visual stream cannot affect a battle roll.
export const cueTypes={
  sword:{name:'直剣',slot:'blade',shape:'plain'},
  banner:{name:'布巻き剣',slot:'blade',shape:'cloth'},
  aqua:{name:'水色・染み',slot:'blue',shape:'trail'},
  foam:{name:'水色・泡',slot:'blue',shape:'foam'},
  rose:{name:'桃色・染み',slot:'pink',shape:'trail'},
  fizz:{name:'桃色・泡',slot:'pink',shape:'foam'},
  cluster:{name:'群生・泡溜まり',slot:'colony',shape:'cluster'}
};
export const cueWeights={
  grunt:{sword:3,banner:2},
  slime:{aqua:2,foam:1},
  aphrodisiacSlime:{rose:1,fizz:2},
  slimeColony:{cluster:1}
};
export function chooseCues(ids,seed,weights=cueWeights){
  const slots=new Map();
  for(const id of [...new Set(ids)].sort()){
    const rng=random(seed+'/cue/'+id);
    const row=weights[id]??{};
    const choices=Object.keys(cueWeights[id]??row).filter(k=>Object.hasOwn(cueTypes,k)).filter(k=>Number.isFinite(row[k])&&row[k]>0);
    let n=rng()*choices.reduce((sum,k)=>sum+row[k],0);
    const key=choices.find(k=>(n-=row[k])<0);
    if(!key)continue;
    const {slot}=cueTypes[key];
    if(!slots.has(slot))slots.set(slot,key);
  }
  const rng=random(seed+'/arrangement');
  const flip=rng()<.5?-1:1;
  const stains=['blue','pink','colony'].filter(slot=>slots.has(slot));
  const layers=stains.map((slot,i)=>({key:slots.get(slot),mirror:(i?-1:1)*flip,
    x:((stains.length-1)/2-i)*flip*(stains.length===3?72:102),scale:[1,1,.64,.43][stains.length]}));
  if(slots.has('blade'))layers.push({key:slots.get('blade'),angle:flip*(9+Math.floor(rng()*17)),x:Math.round(rng()*18-9)});
  return layers;
}
