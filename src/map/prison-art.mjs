import {barShadows,ledge,wall as rockWall} from './stone.mjs';
import {at,use,path,star,copies,chain,gradient} from './paper-art.mjs';

// The names of motifs are drawing recipes. Colours and layer speeds are independent.
// Travel is the number of logical pixels scrolled per depth. All motifs repeat horizontally.
export const stageThemes={1:'cave',2:'flood'};
export const themes={
  cells:{name:'月光の独房',sky:['#101a35','#526395','#b0cbdf','#554065'],ink:'#19182f',wall:'#383457',
    trim:'#706b93',light:'#beeaff',fire:'#ffb875',road:['#493853','#ac8b91','#ffdfbc'],
    floor:'masonry',planes:[['windows',29],['gallery',72],['bars',155],['ivy',428]]},
  gallows:{name:'城への道',sky:['#250f28','#702644','#fa955e','#432041'],ink:'#230f26',wall:'#56223d',
    trim:'#ac5351',light:'#ffcb7c',fire:'#ff784a',road:['#341b30','#92444b','#ffd48a'],
    floor:'iron',planes:[['furnace',34],['bridge',76],['cages',163],['hooks',492]]},
  flood:{name:'毒霧の水牢',sky:['#102237','#145051','#63b7a8','#274569'],ink:'#111e32',wall:'#21414e',
    trim:'#518384',light:'#acf6c3',fire:'#ed96d7',road:['#22364c','#588789','#c8f9ce'],
    floor:'raft',planes:[['drain',24],['pipes',59],['water',119],['reeds',443]]}
};
// The material study can mix the same three surfaces independently.
export function cavern(road=1,floor=2,depth=2){
  return {...themes.gallows,name:'石牢の洞穴',stone:{road,floor,depth},
    planes:depth===2?[['cavern',34],['ledge',76],['shadows',163],['braziers',492]]:themes.gallows.planes};
}
themes.cave=cavern();
const span=960;
const tile=(name,body)=>`<g id="tile-${name}">${body}</g>`;
const rect=(x,y,w,h,color,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const disc=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
export function platform(t){
  const {ink,wall,trim,light}=t;
  if(t.floor==='iron')return path('M-125 0H125L107 31H-107Z',ink,trim,3)+
    copies(7,i=>disc(i*32-96,20,4,light))+
    copies(2,i=>at(i?82:-82,28,.85,chain(0,0,i?-39:39,0,31)));
  if(t.floor==='raft')return '<ellipse cy="33" rx="135" ry="16" fill="'+wall+'" stroke="'+trim+'" stroke-width="3"/>'+
    copies(6,i=>at(-100+i*40,0,1,path('M-22 2H23L18 30L-19 33Z',ink,trim,2)))+
    path('M-103 37Q-31 24 11 35T110 31','none',light,3);
  return path('M-125 3H125L113 34L68 39L65 54L15 60L-56 52L-60 37H-110Z',ink)+
    copies(6,i=>rect(-105+i*35,10,33,23,wall,4))+copies(3,i=>rect(-53+i*37,35,34,15,trim,3));
}
function halo(x,y,r,color){
  return at(x,y,r/100,`<circle r="100" fill="url(#torch)"/>${disc(0,0,5,color)}`);
}
function grid(w,h,count,color){
  return copies(count,i=>rect((i+.5)*w/count-4,0,8,h,color));
}
function arch(t){
  const d='M-113 380V-24A113 113 0 0 1 113-24V380';
  return path(d,'none',t.trim,37)+path(d,'none',t.ink,18)+
    copies(11,i=>at(0,-24,1,path('M0-136V-94','none',t.wall,4),90-i*18))+
    at(-110,-51,1,grid(220,420,6,t.wall))+rect(-110,46,220,10,t.wall)+rect(-110,178,220,10,t.wall)+
    copies(2,i=>rect(i?86:-142,-35,56,20,t.trim,3)+rect(i?91:-137,-14,46,10,t.ink));
}
function cage(t){
  const d='M-58 0V-104Q-58-159 0-174Q58-158 58-104V0Z';
  return rect(-5,-382,10,212,t.ink)+disc(0,-175,17,t.ink)+disc(0,-175,8,t.trim)+
    path(d,'none',t.ink,10)+at(-56,-115,1,grid(112,115,5,t.ink))+
    copies(3,i=>rect(-65,-118+55*i,130,15,t.ink,3)+rect(-61,-117+55*i,122,2,t.trim))+
    path('M-54-112L-20-162V-112H20V-160L54-112','none',t.ink,7)+
    path('M-62 6L0 25L62 6Z',t.ink);
}
function flames(t){
  return halo(0,-46,143,t.light)+path('M-14 4Q-44-18-28-64L-15-40Q9-53-1-97Q37-67 19-33L32-48Q43-1 10 4Z',t.fire)+
    path('M0 8Q-24-9-6-33L-1-19L12-54Q28-7 0 8',t.light)+path('M-48-7H48L22 24H-22Z',t.ink)+rect(-13,24,26,184,t.ink);
}
function reed(t){
  return copies(8,i=>at(i*16-60,0,.6+(i*37%9)*.13,path('M0 0Q-30-61 11-122Q2-44 24-9Z',t.ink),i*11-37))+
    copies(4,i=>at(i*35-47,-24-(i*51%61),.54+i*.1,
      path('M0 0Q-18 56-8 76','none',t.ink,11)+path('M-37 4Q-4-54 35 4Q17 12-37 4Z',t.ink,t.fire,2)+halo(-5,-10,32,t.fire)));
}
function motif(key,t){
  const {wall,ink,trim,light,fire}=t;
  const stone=(y,count)=>copies(count,j=>copies(12,i=>rect((i+j%2*.5)*80,y+j*36,79,35,((i+j*7)%3?wall:ink),3)));
  switch(key){
    case 'windows':return disc(385,166,113,light)+disc(357,141,92,'#869fc5')+
      copies(4,i=>at(80+i*243,304+(i%2)*50,1.13,`<g color="${wall}">${use('tower')}</g>`))+
      path('M0 388Q237 277 497 364T960 388V720H0Z',wall);
    case 'gallery':return copies(3,i=>at(160+i*320,185,1,arch(t)))+
      rect(0,400,960,30,ink)+stone(428,9)+copies(3,i=>rect(i*320-54,0,108,450,wall)+rect(i*320-58,0,12,445,trim));
    case 'bars':return chain(0,5,480,0,111)+chain(480,0,960,5,176)+
      copies(2,i=>at(i*480+240,132+i*65,1.42,use('lantern')))+rect(0,568,960,152,ink)+
      copies(12,i=>path('M'+i*80+' 568l-100 152','none',wall,4))+rect(0,567,960,5,trim);
    case 'cavern':return rockWall(2);
    case 'ledge':return ledge;
    case 'shadows':return barShadows();
    case 'braziers':{
      const fire='<ellipse cy="-46" rx="231" ry="194" fill="url(#firelight)"/>'+flames(t);
      return path('M0 702Q160 663 311 697T640 689Q790 641 960 702V740H0Z',ink)+
        at(160,714,.9,fire)+at(826,730,.84,fire);
    }
    case 'furnace':if(t.stone?.depth)return rockWall(t.stone.depth);
      return copies(6,i=>at(80+i*160,242+(i%3)*50,1.4,`<g color="${wall}">${use(i%2?'keep':'tower')}</g>`+
      rect(-9,16,16,130,light)+halo(0,137,75,fire)))+rect(0,500,960,230,ink);
    case 'bridge':return copies(4,i=>at(i*240,350,1,
      path('M0 0H240V370H214V132C214 47 26 47 26 132V370H0Z',wall)+
      path('M0 7H240M20 352V129C20 33 220 33 220 129V352','none',ink,11)+
      at(0,-52,1,grid(240,52,9,wall))+rect(0,-53,240,6,wall)+at(120,9,.61,flames(t))))+(t.stone?.depth===3?ledge:'');
    case 'cages':return chain(0,40,490,-20,102)+chain(490,-20,960,40,66)+
      copies(4,i=>at(110+i*234,[321,195,404,256][i],[1,.7,1.22,.88][i],cage(t),i%2?4:-4))+
      copies(49,i=>disc((i*83)%960,170+(i*37)%521,1+i%3,light));
    case 'drain':return copies(2,i=>at(230+i*480,323,1,
      disc(0,0,224,wall)+disc(0,0,196,trim)+disc(0,0,184,ink)+disc(0,0,147,wall)+
      disc(0,0,121,ink)+at(-109,-105,1,grid(218,209,7,trim))+copies(22,j=>at(0,0,1,rect(-3,-224,6,32,ink),j*360/22))+
      halo(0,117,139,light)));
    case 'pipes':return copies(2,i=>at(i*480,0,1,
      path('M41-10V206Q41 257 97 257H169V327','none',ink,69)+
      path('M30-10V200Q30 246 95 246H182V327','none',trim,13)+
      rect(126,316,88,23,wall)+rect(126,316,88,6,trim)+rect(9,121,65,14,wall)+
      path('M146 339Q163 408 141 544H202Q174 439 193 339',light)+at(359,144,1.3,use('lantern'))));
    case 'water':return rect(0,496,960,224,'url(#pool)')+copies(32,i=>at(i*223%960,498+i*67%215,1,
      path('M0 0q32-5 77 0q-34 4-77 0',i%4?trim:light)))+copies(2,i=>at(i*480+14,628,1.05,reed(t)));
    case 'ivy':case 'hooks':case 'reeds':return chain(0,-52,522,-41,109)+chain(522,-41,960,-52,92)+
      path('M0 702Q160 663 311 697T640 689Q790 641 960 702V740H0Z',ink)+
      (key==='reeds'?at(204,754,1,reed(t))+at(872,754,1.13,reed(t)):
       key==='hooks'?at(160,714,.9,flames(t))+at(826,730,.84,flames(t))+at(526,92,.88,cage(t)):
       copies(4,i=>at(i*230-5,759,1.03,`<g color="${ink}">${use('leaf')}</g>`,i%2?13:-25)));
    default:throw Error('Unknown paper layer '+key);
  }
}
export function scenery(t,side,depthIndex,stains=false){
  const defs=gradient('dusk',...t.sky)+gradient('pool',t.trim,t.wall,t.ink)+
    `<radialGradient id="torch"><stop stop-color="${t.light}" stop-opacity=".72"/><stop offset="1" stop-color="${t.fire}" stop-opacity="0"/></radialGradient>`+
    t.planes.map(([key])=>tile(key,motif(key,t))).join('');
  const layers=t.planes.map(([key,d])=>{
    const depth=t.stone?.depth;
    const mirror=key==='cavern'||(key==='furnace'&&depth===1);
    const period=mirror?span*2:span;
    const opacity=depth?({76:.85,163:[1,.56,1,.36][depth],492:depth===2?.95:.74}[d]??1):1;
    return `<g data-scroll="${d}" data-period="${period}" opacity="${opacity}" transform="translate(${offset(depthIndex,d,period)} 0)">
      ${copies(mirror?6:5,i=>{
        const x=(i-1)*span;
        const flip=mirror&&i%2===0?` transform="translate(${2*x+span} 0) scale(-1 1)"`:'';
        return `<use href="#tile-${key}" x="${x}"${flip}/>`;
      })}</g>`;
  });
  const tint=stains?'#b6296f':{pit:'#c13728',vault:'#843fca',well:'#23ceea',mire:'#779c30'}[side];
  return {back:`<defs>${defs}</defs>${rect(0,0,1280,720,'url(#dusk)')}${layers.slice(0,-1).join('')}
    ${tint?`<rect width="1280" height="720" fill="${tint}" opacity=".28"/>`:''}
    <rect width="1280" height="720" fill="url(#shade)"/>`,front:layers.at(-1)};
}
export const offset=(depth,travel,period=span)=>-(depth*travel%period);
