import './theatre.mjs';
import {themes,cavern} from './prison-art.mjs';
const atlas='../../assets/image/map/studies/cave.png';
const bar=document.querySelector('#views');
const controls=['道','足場','奥壁'].map((name,i)=>{
  const label=document.createElement('label'),select=document.createElement('select');
  label.append(name,select);
  for(const [id,text] of ['現行',...[
    ['石畳','砕石','大判石'],['敷石','岩棚','厚い敷石'],['吊り牢','洞穴','連窓']
  ][i]].entries())select.add(new Option(text,String(id)));
  select.onchange=apply;
  return label;
});
bar.querySelector('.device').textContent='第一層  /  石牢';
bar.querySelector('[data-mode=cave]').textContent='比較に戻る';
const variants=document.createElement('div'),materials=document.createElement('div');
variants.className='variants';materials.className='materials';
materials.append(...controls);
const {road,floor,depth}=themes.cave.stone;
const presets=[[0,0,0],[1,1,1],[2,2,2],[3,3,3],[road,floor,depth]];
const buttons=['現行　城への道','A　石畳の吊り牢','B　崩れ岩の洞穴','C　石造りの獄廊','採用案　石畳・岩棚・洞穴'].map((name,i)=>{
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>choose(i);variants.append(b);return b;
});
bar.querySelector('.device').after(variants,materials);
function choose(i){
  controls.forEach((el,k)=>el.lastChild.selectedIndex=presets[i][k]);
  apply();
}
function apply(){
  const choice=controls.map(el=>el.lastChild.selectedIndex);
  themes.cave=cavern(...choice);
  bar.querySelector('[data-mode=cave]').click();
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(presets[i].join()===choice.join())));
}
const sample=new Image();
sample.onerror=()=>{
  choose(0);
  for(const b of buttons.slice(1))b.disabled=true;
  materials.classList.add('missing');
  materials.textContent='比較用の画像 assets/image/map/studies/cave.png が見つかりません。';
};
sample.src=atlas;
choose(4);
