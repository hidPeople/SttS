// All dimensions are in the game's 1280 x 720 logical space.
import { random } from './graph.mjs';
export const copies=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
const at=(x,y,s,art,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${art}</g>`;
const use=id=>`<use href="#art-${id}"/>`;
const path=(d,fill,stroke='none',w=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const star='M0-12Q1-2 8 0Q1 1 0 12Q-1 1-8 0Q-1-2 0-12';
const ink='#21192f', shell='#fff2cd', rose='#f479a6', gold='#ffcf83';
const gradient=(name,...colors)=>`<linearGradient id="${name}" x2="0" y2="1">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
export { at, use, path, star, gradient };
export function chain(x1,y1,x2,y2,h){
  const n=Math.round(Math.hypot(x2-x1,y2-y1)/14);
  return copies(n+1,i=>{
    const t=i/n,angle=Math.atan2(y2-y1+4*h*(1-2*t),x2-x1)*180/Math.PI;
    return at(x1+(x2-x1)*t,y1+(y2-y1)*t+4*h*t*(1-t),1,
      `<rect x="-10" y="-${i%2?3:5}" width="20" height="${i%2?6:10}" rx="5" fill="none" stroke="currentColor" stroke-width="4"/>`,angle);
  });
}
function branch(){
  return path('M-4 5Q22-84 123-135Q43-92 6 8Z','currentColor')+
    copies(9,i=>{
      const t=(i+1)/10;
      return at(44*(1-t)*t+123*t*t,-168*(1-t)*t-135*t*t,1-.45*t,
        path('M0 0Q-9-12-1-46Q16-25 0 0','currentColor'),i%2?97:4);
    });
}
function tower(large=false){
  return path('M-30 195V4H-38V-14H-28V-6H-12V-14H-4V-6H12V-14H22V-6H31V-14H39V4H31V195Z','currentColor')+
  (large?path('M-36-10L-13-59L0-134L11-63L36-10Z M-1-125V-166L29-157L2-147V-125Z','currentColor'):'')+
  copies(6,i=>at((i%2)*26-13,26+Math.floor(i/2)*37,1,path('M-3 11V-3L0-9L3-3V11Z',i%3===1?'#ffbe92':'#a48baa')));
}
function windowArt(){
  const frame='M-93 163V-14Q-93-108 0-165Q93-108 93-14V163Z';
  return path(frame,'url(#glass)','#261830',16)+path(frame,'none','#d3947a',3)+
    path('M0-160V162M-51 162V-14Q-51-63 0-96Q51-63 51-14V162M-90-10H90M-90 74H90M-89 159L0 72L89 159M-87-10L0 74L87-10','none','#4f2647',7)+
    `<circle cy="-23" r="68" fill="#8e355b" stroke="#ffb98b" stroke-width="5"/>
    ${copies(12,i=>at(0,-23,1,path('M0 0Q-34-29 0-62Q33-29 0 0','#e37878','#571b48',3),i*30))}
    <circle cy="-23" r="26" fill="#ffb578" stroke="#65274a" stroke-width="5"/>${at(0,-23,2.1,path(star,shell))}`;
}
const lantern=`<circle r="49" fill="url(#light)"/>${path('M-10-14L0-25L10-14L7 12L0 20L-7 12Z',ink)}
  ${path('M-7-11H7L5 8L0 13L-5 8Z','#ffb451')}${path(star,shell)}`;
const bat=path('M0 2Q-12-17-36-8Q-20-5-21 5Q-8 0-2 10L0 15L3 9Q9-2 21 5Q17-2 33-13Q13-16 0 2','currentColor');
const stone=path('M-135 0L-119-10L-69-15L77-11L115-9L136 0L99 20L-98 18Z','currentColor')+
  path('M-135 0Q0 17 136 0L115 38L105 36L96 60L60 64L38 93L0 111L-20 79L-36 82L-84 55L-105 29L-124 27Z',ink)+
  path('M-103 12L-45 19L-38 69L-78 47ZM-33 18L45 14L30 77L0 99ZM55 15L117 7L92 52L61 57Z','#3b3049')+
  path('M-127-1Q-25 9 129 0','none',shell,3);
const vignette=`<rect width="1280" height="720" fill="url(#shade)"/>`;
export function defs(){
  return `<defs>
    ${gradient('sky','#191932','#4c507e','#ce96ae','#674460','#251e3c')}
    ${gradient('hallSky','#160e2e','#702856','#ee8a83','#713052','#261533')}
    ${gradient('glass','#e56893','#ffb77e','#71244f')}
    ${gradient('parchment','#e4b888','#ffeac5','#f2d6a5')}
    ${gradient('house','#996486','#41274c','#241a36')}
    ${gradient('sail','#ffb3ba','#bb3266','#672146')}
    <radialGradient id="light"><stop stop-color="#ffe48f" stop-opacity=".96"/><stop offset=".27" stop-color="#ffb763" stop-opacity=".56"/><stop offset="1" stop-color="#ff9452" stop-opacity="0"/></radialGradient>
    <radialGradient id="shade" r=".7"><stop offset=".48" stop-color="#140a26" stop-opacity="0"/><stop offset="1" stop-color="#100923" stop-opacity=".88"/></radialGradient>
    <linearGradient id="crease"><stop stop-color="#5d382c" stop-opacity="0"/><stop offset=".48" stop-color="#633b32" stop-opacity=".46"/><stop offset=".53" stop-color="#ffeeca" stop-opacity=".78"/><stop offset="1" stop-color="#f7be99" stop-opacity="0"/></linearGradient>
    <g id="art-leaf">${branch()}</g><g id="art-lantern">${lantern}</g>
    <g id="art-bat">${bat}</g><g id="art-stone">${stone}</g>
    <g id="art-window">${windowArt()}</g>
    <g id="art-tower">${tower(true)}</g><g id="art-keep">${tower()}</g>
    <g id="art-spark">${path(star,'currentColor')}</g>
    <g id="art-pin">${pin()}</g>
  </defs>`;
}

export function background(mode,side){
  const rng=random('night-'+mode);
  const stars=copies(72,()=>at(rng()*1280,rng()*410,.13+rng()*.49,use('spark')));
  const bats=copies(7,i=>at(330+i*69,78+rng()*79,rng()*.55+.21,use('bat'),rng()*46-23));
  const skyline=copies(30,i=>at(i*61-220,182+rng()*165,rng()*.74+.6,use(i%3?'keep':'tower')));
  const moon=`<g transform="translate(399 138)"><circle r="170" fill="url(#light)" opacity=".45"/>
    <circle r="84" stroke="#ffefd5" stroke-width="1" fill="none" opacity=".65"/>
    <circle r="74" fill="#ffebc2"/>${path('M-59-3Q-32-4-18 13L42 12L-9 19H-96Z M26-47H90L17-43Z','#e9bcb2')}</g>`;
  const hills=copies(5,i=>{
    const y=260+i*80;
    return path('M-200 790V'+y+copies(23,j=>' L'+(j*90-180)+' '+(y+Math.sin(j+i*3)*43+rng()*58))+' V790Z',['#7a6892','#584970','#473961','#362949','#211933'][i]);
  });
  const sideScene=`<rect width="1280" height="720" fill="url(#sky)"/>
   <g data-plane="16" color="#fff0cf">${stars}${moon}<g color="#211934">${bats}</g></g>
   <g data-plane="42" color="#564a70" opacity=".87">${skyline}${hills}</g>
   <g data-plane="96" color="#362844">
    ${chain(-180,30,340,258,126)}${chain(779,230,1440,30,94)}
    ${copies(10,i=>at(-170+i*174,411+Math.sin(i*3.2)*70,1.23,use(i%4?'keep':'tower')))}
    ${path('M-230 750V528Q283 394 789 528T1510 487V750Z','#2b223e')}
    </g>`;
  const hall=`<rect width="1280" height="720" fill="url(#hallSky)"/>
    <g data-plane="20" color="#ffc797">${stars}${at(640,93,1.12,use('window'))}
      ${copies(2,i=>at(i?1000:280,144,1.55,use('window')))}
    </g>
    ${copies(3,i=>`<g data-plane="${40+i*42}" transform="translate(640 ${232+110*i}) scale(${.69+i*.44})">
      ${copies(2,j=>`<g transform="scale(${j?1:-1} 1)">
        ${path('M238 250V-86Q238-221 0-322V-420H510V270ZM246-169L392-276V179H300V-54Z',['#6c3056','#482446','#301932'][i])}
        ${path('M0-322Q235-218 238-80V270M226-99H291M225-87H294M258-78V270','none',['#f8a17a','#b86268','#753758'][i],6)}
        ${at(236,-68,.9,use('lantern'))}</g>`)}
      </g>`)}
    <g data-plane="92">${path('M-200 720V362L640 190L1500 362V720Z','#693255')}
      ${copies(13,i=>path('M640 190L'+(i*198-540)+' 734','none','#bc6476',1.5))}
      ${copies(9,i=>path('M-150 '+(192+i*i*8)+'Q640 '+(202+i*i*8)+' 1450 '+(192+i*i*8),'none','#43213e',4))}
      ${path('M574 203H706L1017 720H263Z','#84294a','#cd814d',5)}
    </g>`;
  const page='M640 138Q450 34 112 97L18 628Q342 586 640 686Q928 585 1262 628L1168 97Q810 44 640 138Z';
  const book=`<rect width="1280" height="720" fill="#3b2336"/>
    ${copies(13,i=>path('M0 '+i*64+'H1280','none','#30182b',5))}
    <g data-plane="31">
     ${copies(8,i=>at(0,33-i*4,1,path(page,i===0?'#792341':'#c78c62',i===0?'#311628':'#633630',i===0?22:2)))}
     ${path(page,'url(#parchment)','#a66e4b',4)}
     ${at(640,378,.956,`<g transform="translate(-640 -378)">${path(page,'none','#b88161',2)}</g>`)}
     ${path('M640 137Q840 80 1143 114L1224 598Q827 588 640 664Q387 579 55 598L135 117Q421 53 640 137Z','none','#ac7858',1.7)}
     <rect x="575" y="140" width="130" height="523" fill="url(#crease)"/>
     <g color="#9d6e54" opacity=".37">${copies(13,i=>at(174+i*76,175+Math.sin(i)*33,.41,use(i%3?'keep':'tower')))}
       ${at(488,178,.8,bats)}
       ${copies(19,i=>at(101+i*60,582+Math.sin(i)*26,.35,use('leaf')))}</g>
     <g transform="translate(236 235)" stroke="#ae6c50" fill="none" opacity=".66"><circle r="72"/><circle r="61"/>
       ${copies(16,i=>at(0,0,1,path('M0-70V-53','none','#ae6c50',2),i*22.5))}
       ${copies(4,i=>at(0,0,1,path('M0 0L-12-12L0-92L13-12Z','#b27153','#834531'),i*90))}</g>
     ${path('M900 88L969 86L990 226L950 205L923 231Z','#973454','#542442',3)}
     ${at(949,151,2.4,path(star,'#edbb79'))}
    </g>`;
  const top=mode==='book'?book:mode==='hall'?hall:sideScene;
  const tint={pit:'#ba3526',well:'#0fbdbe',vault:'#8a4cef',mire:'#4b9342'}[side];
  return top+(tint?`<rect width="1280" height="720" fill="${tint}" opacity=".23" style="mix-blend-mode:color"/>`:'')+vignette;
}
export function frame(mode){
  if(mode==='book')return `<g data-plane="60" color="#1a0e1d">${at(-30,712,1.52,use('leaf'))}
    ${at(1050,700,1.38,use('leaf'),33)}${at(1199,77,1.4,use('lantern'))}</g>`;
  return `<g data-plane="155" color="#191229">
    ${path('M-220-30H1420L1430 138Q1095-76 790 26L697 9L535 30Q197-44-10 212L-190 245Z','#191229')}
    ${chain(-80,-63,263,-25,154)}${chain(940,-25,1350,-110,175)}
    ${copies(2,i=>`<g transform="translate(${i*1280} 0) scale(${i?-1:1} 1)">
       ${path('M-212 810V0H184Q49 62 42 217V508L84 595L232 687L455 707H830V810Z','#171226')}
       ${path('M92-10V184','none',ink,4)}${at(92,193,1.39,use('lantern'))}
       ${copies(8,j=>at(j*66-70,668+j*19,1.05+(j%3)*.39,use('leaf'),j%2?25:-19))}
    </g>`)}
    </g>`;
}

function pin(){
  // Small paper familiar, drawn in separate pieces so the wings & feet can move.
  return `<ellipse rx="35" ry="7" fill="#1a0e2c" opacity=".55"/>
    <g class="spirit">
    ${path('M20-13Q56-12 51-47L45-40Q49-54 62-52Q71-40 51-33L53-37Q55-5 20-9Z',rose,ink,2)}
    ${copies(2,i=>`<g transform="scale(${i?-1:1} 1)">
      ${path('M4-24L6-3Q11 3 18-4L14-27Z',ink,shell,2)}
      <g class="wing">${path('M15-49Q40-74 56-62Q42-50 51-32Q37-40 24-23Z',ink,shell,2)}
      ${path('M22-48L43-59L39-45L30-41Z','#9a4879')}</g></g>`)}
    ${path('M0-68Q28-40 31-14Q4-4-31-14Q-26-41 0-68','url(#sail)',shell,2.4)}
    ${path('M-29-61Q-36-102 1-103Q35-102 34-64L39-33Q24-43 17-29L7-42L-5-35L-22-41L-38-33Z','#412349',shell,3)}
    ${path('M-22-79Q0-62 22-74L21-60Q15-49-1-51Q-23-51-22-79Z',ink)}
    ${copies(2,i=>`<g transform="scale(${i?-1:1} 1)">
      ${path('M13-95Q44-99 33-120Q56-93 26-80Z','#27192f',shell,2.3)}
      ${path('M14-91L30-92L27-86Z',rose)}
      ${path('M7-69Q9-74 13-69L12-61Q8-57 7-63Z','#ffd79e')}</g>`)}
    ${path('M0-25C-15-35-2-45 0-37C7-47 13-34 0-25',shell)}
    ${at(-19,-86,.8,path(star,gold))}
    ${at(-35,-18,.87,use('lantern'))}</g>`;
}
const arch='M-38 0V-55Q-38-87 0-111Q38-87 38-55V0Z';
function emblem(type){
  switch(type){
    case 'start':return path('M-4 0V-91H3V0Z M3-91Q20-100 50-87L31-73L47-54Q21-65 3-56Z',rose,ink,3);
    case 'battle':return copies(2,i=>at(0,-51,1,
      path('M-7-45L0-64L8-46L7 24H19V30H4V50H-4V30H-19V24H-7Z',i?'#d5dded':'#ffefc8',ink,3)+
      path('M0-58L7-45V23H0Z','#c16e6a')+path('M-19 22H19V31H-19Z',gold,ink,3),i?42:-42))+
      path('M0-68L24-57Q26-23 0-13Q-26-23-24-57Z','#9b3052',gold,4)+at(0,-43,1.48,path(star,shell));
    case 'gate':case 'exit':return path(arch,'#692f8f',ink,22)+path(arch,'url(#house)','#e1a9ff',9)+
      at(0,0,.83,path(arch,'#ae6fcf','#fabdf2',3))+
      at(0,0,.63,path(arch,'#592a80','#f8dafa',2))+
      at(0,-42,2.46,path(star,'#fff0fc'))+copies(2,i=>at(i?48:-48,0,1,path('M-9 0L-6-44L0-57L6-42L11 0Z','#652e88','#f4b1f4',2)));
    case 'event':return `<g transform="rotate(-12 0 -46)">${path('M-32-8Q-47-12-43-27L-31-96H37L31-8Z','#ffe3ab','#633143',4)}
      ${path('M-38-88Q-43-102-29-100H39Q51-95 42-83H-37Z M-44-24H31Q19-13 35-8H-33Q-49-10-44-24Z','#bd8053','#6e3340',3)}
      ${path('M-17-63C-20-90 27-83 15-61L0-49V-43','none','#873457',8)}
      <circle cy="-33" r="4.5" fill="#873457"/></g>`+at(47,-64,1.2,path(star,gold));
    case 'rest':return path('M-78-10L-12-92L30-82L75-5Z','#4a776c',ink,4)+
      path('M-61-7L-12-92L35-4L-8-52L-35-6Z','#8cc9a5',shell,3)+
      path('M-10-92L-3-116L26-105L-5-98Z',rose,ink,2)+
      at(34,-16,.81,`<circle cy="-26" r="74" fill="url(#light)"/>`+
      path('M-30 0L26 10M-28 10L29 0','none','#331d32',10)+
      path('M0 0Q-31-6-13-46L-9-31Q4-38-2-68Q34-34 18-12L26-19Q18 4 0 0','#fc783f',gold,3)+
      path('M0 0Q-16-12 0-32Q20-12 0 0','#fff5af'));
    case 'trap':return path('M0-112L60-12H-60Z','#ce4a41',ink,6)+
      path('M0-96L47-20H-47Z','none',gold,4)+path('M-4-75H4L3-45H-3Z',shell)+
      '<circle cy="-33" r="5" fill="#ffefb0"/>';
    case 'boss':return path('M-82-1L-76-122L-55-71L-42-99L-23-65L0-132L24-62L53-102L54-61L81-114L83-1Z','#54233e',ink,6)+
      path('M-47-76L-24-61L0-87L26-62L48-81L38-30H-39Z','#db4d73',gold,4)+at(0,-54,1.6,path(star,shell));
    default:return path('M-43-5Q-63-42-31-53Q-35-94 2-87Q24-75 23-56Q58-46 43-6Z','#665978','#c3b5bb',3)+
      path('M-12-59C-13-81 26-73 9-53L0-43V-38M0-26V-25','none',shell,7);
  }
}

export const accents={start:'#7fddc8',boss:'#ff5c82',gate:'#d9a0ff',exit:'#d9a0ff',rest:'#94dfa6',battle:'#ff896c',trap:'#ffc671',event:'#94cfff',hidden:'#c5b6d0'};
export function model(type,mode,bare=false,base=''){
  const color=accents[type],book=mode==='book';
  const edge=book?'#6f3836':'#352345';
  return `<g color="${color}">
    <ellipse cy="11" rx="132" ry="21" fill="#170c27" opacity=".28"/>
    ${base||(mode==='side'?at(0,0,.87,use('stone')):path('M-126 3Q-111-17-14-20Q100-24 126 3L115 19L0 32L-116 17Z',edge))}
    ${path('M-128 2L-84-12L-4-19L88-11L128 2L88 15L0 22L-84 16Z',book?'#fff1cf':'#685069',color,3)}
    ${path('M-109 3L-67-9L-46-42L-30-12L6-25L50-16L76-46L79-12L108 3Z',edge)}
    ${copies(2,j=>`<g transform="scale(${j?-1:1} 1)">
      ${at(55,0,.33,use('leaf'),13)}
      ${at(82,-31,.46,path(star,color))}</g>`)}
    ${bare?'':`<g class="stand">
    ${at(2,4,1.04,`<g fill="#271523" opacity=".25" style="filter:brightness(0)">${emblem(type)}</g>`)}
    ${emblem(type)}</g>`}
    ${path('M-73 2L-40-8L-29-3L-13-9L4-2L41-7L66 0L0 9Z',edge)}
    ${at(0,4,.54,path(star,shell))}
    </g>`;
}
export function player(){
  return use('pin');
}
