import './theatre.mjs';

// Comparison-only skins. Keep the theatre's paths, trap signs, depth ordering,
// encounters, animation and survey camera intact. All crops share one source.
const atlas='../../assets/image/map/studies/cave.png';
const crop=(y,h,w,height)=>`<svg width="${w}" height="${height}" viewBox="4 ${y} 1246 ${h}" preserveAspectRatio="none" overflow="hidden"><use href="#cave-sheet"/></svg>`;
const stone=(id,w,h,rock=false,tint='')=>`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">
  ${crop(rock?554:889,rock?324:360,w/2+.5,h)}
  <g transform="translate(${w} 0) scale(-1 1)">${crop(rock?554:889,rock?324:360,w/2+.5,h)}</g>
  ${tint?`<rect width="100%" height="100%" fill="${tint}" opacity=".33"/>`:''}
</pattern>`;
const defs=`<defs id="stone-atlas">
  <image id="cave-sheet" width="1254" height="1254" href="${atlas}"/>
  ${stone('pavers',418,44,false,'#80444a')}
  ${stone('rubble',418,74,true,'#f1a975')}
  ${stone('tiles',836,72,false,'#573044')}
  ${stone('slabs',624,49)}
  ${stone('ledges',640,92,true)}
  ${stone('basalt',1050,150,true,'#35192f')}
  <linearGradient id="vault-shadow" x2="0" y2="1">
    <stop stop-color="#140e20" stop-opacity=".53"/><stop offset=".31" stop-color="#35192f" stop-opacity=".04"/>
    <stop offset=".65" stop-color="#210f25" stop-opacity=".52"/><stop offset="1" stop-color="#1c1021"/>
  </linearGradient>
  <linearGradient id="rock-shadow" x2="0" y2="1">
    <stop stop-color="#391332" stop-opacity=".12"/><stop offset="1" stop-color="#170e20" stop-opacity=".88"/>
  </linearGradient>
</defs>`;

// Contours clip the photographed paper texture; y=0 is the walker's sole.
const plates=[
  null,
  ['M-127 1L-108 -10L-46 -18L37 -20L99 -13L128 0L111 12L35 21L-34 21L-105 14Z',
   'M-127 0L128 0L123 22L104 31L69 34L53 40L-31 42L-101 31L-120 23Z'],
  ['M-129 -2L-101 -12L-66 -10L-32 -24L29 -22L53 -16L95 -18L130 1L103 9L91 18L29 16L14 23L-44 22L-73 11L-108 13Z',
   'M-129 -2L130 1L116 23L91 35L71 32L67 49L24 64L10 56L-25 69L-58 47L-79 48L-86 32L-118 24Z'],
  ['M-129 1L-116 -11L-42 -22L-27 -18L27 -24L93 -16L125 -6L131 6L96 12L72 18L16 17L-33 24L-98 14Z',
   'M-129 1L131 5L128 30L101 42L59 43L38 57L-29 56L-43 44L-85 46L-118 34Z']
];
function slab(index){
  const [cap,face]=plates[index];
  const top=index===2?'ledges':'slabs';
  return `<g stroke-linejoin="round">
    <path d="${face}" fill="url(#ledges)" stroke="#251429" stroke-width="5"/>
    <path d="${face}" fill="url(#rock-shadow)"/>
    <path d="${cap}" transform="translate(0 5)" fill="#56273b" stroke="#291329" stroke-width="3"/>
    <path d="${cap}" fill="url(#${top})" stroke="#efaa78" stroke-width="2.3"/>
    <path d="${cap}" fill="${index===2?'#ffbf82':'#522036'}" opacity=".27"/>
  </g>`;
}
function wall(index){
  const w=index===3?480:960,h=index===2?510:410;
  const cell=crop(3,542,w+.5,h);
  return `<rect width="961" height="720" fill="url(#basalt)"/>
    <g transform="translate(0 ${index===3?-42:0})">${cell}${index===3?`<g transform="translate(960 0) scale(-1 1)">${cell}</g>`:''}</g>
    <rect width="961" height="720" fill="url(#vault-shadow)"/>
    <rect width="961" height="720" fill="${index===3?'#ac4c28':'#250f27'}" opacity="${index===2?.15:.20}"/>`;
}
const ledge=`<path d="M0 538L79 521L175 546L223 536L296 574L396 516L456 525L530 485L646 531L688 523L762 542L895 503L961 538V720H0Z" fill="url(#basalt)"/>`;
const svg=document.querySelector('#picture'),bar=document.querySelector('#views');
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
bar.querySelector('[data-mode=gallows]').textContent='比較に戻る';
const variants=document.createElement('div'),materials=document.createElement('div');
variants.className='variants';materials.className='materials';
materials.append(...controls);
const presets=[[0,0,0],[1,1,1],[2,2,2],[3,3,3]];
const buttons=['現行','A　石畳の吊り牢','B　崩れ岩の洞穴','C　石造りの獄廊'].map((name,i)=>{
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>choose(i);variants.append(b);return b;
});
bar.querySelector('.device').after(variants,materials);
function choose(i){
  controls.forEach((el,k)=>el.lastChild.selectedIndex=presets[i][k]);
  apply();
}
let surfaces=[],back=[],plane;
const shift=()=>{
  const x=plane.transform.baseVal.getItem(0).matrix.e*418/34;
  for(const id of ['pavers','tiles','rubble'])svg.querySelector('#'+id)?.setAttribute('patternTransform',`translate(${x} 0)`);
};
const travel=new MutationObserver(shift);
function install(){
  if(svg.querySelector('#stone-atlas'))return;
  travel.disconnect();
  svg.insertAdjacentHTML('afterbegin',defs);
  plane=svg.querySelector('[data-scroll="34"]');
  travel.observe(plane,{attributes:true,attributeFilter:['transform']});
  shift();
  back=['furnace','bridge'].map(id=>{
    const tile=svg.querySelector('#tile-'+id);
    return {tile,original:tile.innerHTML};
  });
  surfaces=Array.from(svg.querySelectorAll('g[id^="piece-"]>g[color]'),el=>({
    el,original:el.innerHTML,emblem:el.querySelector(':scope > .stand')?.outerHTML??''
  }));
}
function apply(){
  if(!svg.querySelector('#tile-furnace'))return;
  install();
  const [road,floor,depth]=controls.map(el=>el.lastChild.selectedIndex);
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(presets[i].join()===[road,floor,depth].join())));
  Object.assign(svg.dataset,{road,floor,wall:depth});
  for(const {el,original,emblem} of surfaces)el.innerHTML=floor?slab(floor)+emblem:original;
  const [rear,mid]=back;
  rear.tile.innerHTML=depth?wall(depth):rear.original;
  // The illustration is not seamless. Alternate the full-width panels just
  // as the two half-width windows in C are mirrored within each panel.
  for(const panel of svg.querySelectorAll('use[href="#tile-furnace"]')){
    const x=Number(panel.getAttribute('x'));
    if((depth===1||depth===2)&&Math.abs(x/960)%2===1)
      panel.setAttribute('transform',`translate(${2*x+960} 0) scale(-1 1)`);
    else panel.removeAttribute('transform');
  }
  mid.tile.innerHTML=depth===2?ledge:depth===3?mid.original+ledge:mid.original;
}
// Replay and new seeds replace the outer SVG contents. Route walking only
// replaces the world group and can continue to use the same definitions.
new MutationObserver(()=>{if(!svg.querySelector('#stone-atlas'))apply();}).observe(svg,{childList:true});
const sample=new Image();
sample.onerror=()=>{
  choose(0);
  for(const b of buttons.slice(1))b.disabled=true;
  materials.classList.add('missing');
  materials.textContent='比較用の画像 assets/image/map/studies/cave.png が見つかりません。';
};
sample.src=atlas;
choose(1);
