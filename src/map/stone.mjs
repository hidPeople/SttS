// One atlas for the rock wall, the ledges and the paving. Hosts supply the URL.
export const pavingTransform=depth=>`translate(${-418*depth} 0)`;
const crop=(y,h,w,height)=>`<svg width="${w}" height="${height}" viewBox="4 ${y} 1246 ${h}" preserveAspectRatio="none" overflow="hidden"><use href="#cave-sheet"/></svg>`;
const stone=(id,w,h,rock=false,tint='',now)=>`<pattern id="${id}"${now===undefined?'':` data-paving="" patternTransform="${pavingTransform(now)}"`} width="${w}" height="${h}" patternUnits="userSpaceOnUse">
  ${crop(rock?554:889,rock?324:360,w/2+.5,h)}
  <g transform="translate(${w} 0) scale(-1 1)">${crop(rock?554:889,rock?324:360,w/2+.5,h)}</g>
  ${tint?`<rect width="100%" height="100%" fill="${tint}" opacity=".33"/>`:''}
</pattern>`;
export function stoneDefs({road,depth},now){
  const paving=['','pavers','rubble','tiles'][road];
  return `<defs id="stone-atlas">
  <style>
.pathways.stone-road :is(.road-art,[data-incoming])>path:first-child {stroke:#260f23;transform:translateY(8px)}
.pathways.stone-road :is(.road-art,[data-incoming])>path:nth-child(2) {stroke:#592c36}
.pathways.stone-road :is(.road-art,[data-incoming])>path:nth-child(3) {stroke:${paving?'url(#'+paving+')':'none'}}
.pathways.stone-road :is(.road-art,[data-incoming])>path:nth-child(4) {stroke:#f8d0ab;stroke-opacity:.46}
.pathways.stone-road .road-art.flow>.shine{stroke:#fff8c8;filter:drop-shadow(0 1px 2px #671529)}
.pathways.road-2 :is(.road-art,[data-incoming])>path:nth-child(2) {stroke:#da8360}
.pathways.road-3 :is(.road-art,[data-incoming])>path:nth-child(4) {opacity:0}
.pathways.stone-floor .footing>ellipse {fill:transparent;stroke:#ffe8b2;opacity:.65}
  </style>
  <image id="cave-sheet" width="1254" height="1254"/>
  ${road?stone(paving,road===3?836:418,[0,44,74,72][road],road===2,['','#80444a','#f1a975','#573044'][road],now):''}
  ${stone('slabs',624,49)}
  ${stone('ledges',640,92,true)}
  <!-- A continuous rock face from the skyline to the bottom. Do not repeat
       its lit upper rim halfway down the foreground. -->
  <pattern id="basalt" width="960" height="720" patternUnits="userSpaceOnUse">
    <rect width="960" height="720" fill="#221226"/>
    <g transform="translate(0 ${depth===2?459:312})">${crop(558,315,961,depth===2?262:409)}</g>
    <rect width="960" height="720" fill="url(#rock-shadow)"/>
  </pattern>
  <linearGradient id="wall-fade" x2="0" y2="1">
    <stop offset=".89" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
  </linearGradient>
  <mask id="wall-end"><rect width="961" height="510" fill="url(#wall-fade)"/></mask>
  <radialGradient id="bar-fade">
    <stop stop-color="white"/><stop offset=".55" stop-color="white" stop-opacity=".68"/>
    <stop offset="1" stop-color="white" stop-opacity="0"/>
  </radialGradient>
  <mask id="bar-light" maskUnits="userSpaceOnUse" x="-160" y="-192" width="320" height="384">
    <ellipse rx="160" ry="192" fill="url(#bar-fade)"/>
  </mask>
  <radialGradient id="firelight">
    <stop stop-color="#ffd28a" stop-opacity=".57"/><stop offset=".48" stop-color="#ff8945" stop-opacity=".29"/>
    <stop offset="1" stop-color="#f5502a" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="vault-shadow" x2="0" y2="1">
    <stop stop-color="#140e20" stop-opacity=".53"/><stop offset=".31" stop-color="#35192f" stop-opacity=".04"/>
    <stop offset=".65" stop-color="#210f25" stop-opacity=".52"/><stop offset="1" stop-color="#1c1021"/>
  </linearGradient>
  <linearGradient id="rock-shadow" x2="0" y2="1">
    <stop stop-color="#391332" stop-opacity=".12"/><stop offset="1" stop-color="#170e20" stop-opacity=".88"/>
  </linearGradient>
</defs>`;
}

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
export function slab(index){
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
export function wall(index){
  const w=index===3?480:960,h=index===2?510:410;
  const cell=crop(3,542,w+.5,h);
  return `<rect width="961" height="720" fill="url(#basalt)"/>
    <g ${index===2?'mask="url(#wall-end)"':''} transform="translate(0 ${index===3?-42:0})">${cell}${index===3?`<g transform="translate(960 0) scale(-1 1)">${cell}</g>`:''}</g>
    <rect width="961" height="720" fill="url(#vault-shadow)"/>
    <rect width="961" height="720" fill="${index===3?'#ac4c28':'#250f27'}" opacity="${index===2?.15:.20}"/>`;
}
export const ledge=`<path d="M0 538L79 521L175 546L223 536L296 574L396 516L456 525L530 485L646 531L688 523L762 542L895 503L961 538V720H0Z" fill="url(#basalt)"/>`;

export function barShadows(){
  // Two skewed projections with a soft falloff. Keep the bars and their
  // crosspieces in one path so the intersections do not get darker.
  const shadow='<g mask="url(#bar-light)"><path d="M-138 -192V192M-92 -192V192M-46 -192V192M0 -192V192M46 -192V192M92 -192V192M138 -192V192M-160 -78H160M-160 64H160" fill="none" stroke="#10091b" stroke-width="15"/></g>';
  return `<g opacity=".58" transform="translate(247 236) rotate(-9) skewX(-24)">${shadow}</g>
    <g opacity=".43" transform="translate(719 350) scale(.78 .88) rotate(12) skewX(31)">${shadow}</g>`;
}
