import {cueTypes,cueWeights,chooseCues} from './encounter-cues.mjs';
import {drawCues} from './encounter-art.mjs';

const storage='stts.map-theatre.cues.1';
const keys=id=>Object.keys(cueWeights[id]??{});
function load(enemies){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(storage));}catch{}
  return Object.fromEntries(enemies.map(({id})=>[id,Object.fromEntries(keys(id).map(k=>{
    const value=saved?.[id]?.[k];
    return [k,Number.isInteger(value)&&value>=0&&value<=9?value:cueWeights[id]?.[k]??0];
  }))]));
}

export function setupCues(session,onChange){
  const $=id=>document.getElementById(id);
  const dialog=$('cueEditor'),enemies=session.enemies;
  let applied=load(enemies),sample=0;
  const inputs=[];
  for(const {id,name,isGiant} of enemies){
    const tr=$('cueRows').insertRow();
    const label=document.createElement('label');
    const check=document.createElement('input');
    check.type='checkbox';check.checked=!isGiant;
    label.append(check,name);
    tr.insertCell().append(label);
    const cell=tr.insertCell();
    if(!keys(id).length)cell.textContent='共通の戦闘マーク';
    const fields=keys(id).map(key=>{
      const el=document.createElement('input');
      el.type='number';el.min=0;el.max=9;el.required=true;
      el.setAttribute('aria-label',name+' '+cueTypes[key].name);
      const item=document.createElement('label');
      item.append(cueTypes[key].name+' ',el);
      cell.append(item);
      return el;
    });
    inputs.push({id,check,fields});
  }
  $('cueHead').innerHTML='<th>見本に含める</th><th>敵専用の示唆と重み</th>';
  function values(){
    return Object.fromEntries(inputs.map(({id,fields})=>[id,Object.fromEntries(keys(id).map((key,i)=>[key,Number(fields[i].value)]))]));
  }
  function preview(){
    const ids=inputs.filter(row=>row.check.checked).map(row=>row.id);
    const layers=chooseCues(ids,'demo/'+sample,values());
    $('cuePreview').innerHTML=layers.length?'<use href="#piece-floor"/>'+drawCues(layers):'<use href="#piece-battle"/>';
    $('cueResult').textContent=layers.map(layer=>cueTypes[layer.key].name).join(' ＋ ')||'共通の戦闘マーク';
  }
  function fill(table){
    for(const {id,fields} of inputs)fields.forEach((el,i)=>el.value=table[id]?.[keys(id)[i]]??0);
    preview();
  }
  $('editCues').onclick=()=>{fill(applied);dialog.showModal();};
  $('cueRoll').onclick=()=>{sample++;preview();};
  $('cueReset').onclick=()=>fill(cueWeights);
  $('cueCancel').onclick=()=>dialog.close();
  dialog.oninput=preview;
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const next=values();
    dialog.close();
    if(JSON.stringify(applied)===JSON.stringify(next))return;
    applied=next;
    try{localStorage.setItem(storage,JSON.stringify(applied));}
    catch{session.toast('設定はこのページを開いている間だけ有効です。');}
    onChange();
  };
  return ()=>applied;
}
