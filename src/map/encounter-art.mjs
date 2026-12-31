import {at,copies,path,star} from './paper-art.mjs';
import {cueTypes} from './encounter-cues.mjs';

const ink='#21152d',paper='#fff1ce';
function blade(cloth){
  const steel=cloth?'#b7aacf':'#bcd7eb',gold='#f0ae58';
  return path('M-11 0L-14-75L0-90L14-75L11 0Z',steel,ink,4)+
    path('M-9-2L-11-71L0-81V-8Z',paper)+
    path('M3-69L10-74L8-6L2-17Z','#63618a')+
    path('M-6-112H6V-78H-6Z','#79394c',ink,4)+
    copies(4,i=>path('M-5 '+(-107+i*7)+'l10 4','none',gold,2))+
    path('M0-129L11-118L5-108H-5L-11-118Z',gold,ink,3)+
    path('M-35-64L-30-83L-15-80L0-92L15-80L30-83L35-64L15-71L0-64L-15-71Z',gold,ink,4)+
    path('M0-85L8-77L0-70L-8-77Z','#bb3962',ink,2)+
    (cloth?path('M-3-104Q-24-116-43-100T-79-95L-68-84L-76-74Q-56-71-38-88T0-95Z','#c93c58',ink,3)+
      path('M-8-103Q-23-109-44-96T-70-91','none','#ffac90',3):at(-15,-54,1,path(star,paper)))+
    path('M-26 1L-13-10L-6-3L5-6L15-10L22 1Z',ink);
}
const colors={
  blue:['#194b83','#45c5ee','#c3fcff'],pink:['#913270','#f16bab','#ffdaed']
};
function stain(slot,foam){
  const [dark,mid,light]=colors[slot];
  const puddle='M-103-4Q-114-17-73-18Q-64-31-36-26Q-11-43 28-29C50-29 47-22 70-23Q108-24 96-12Q121-4 87 1Q80 2 80 14Q77 30 70 15L67 3Q49 8 33 4Q12 14-14 6Q-45 9-61 1C-72 1-64 25-77 22Q-83 19-80 4Q-95 4-103-4Z';
  return path(puddle,dark,ink,4)+
    path('M-99-7Q-101-14-70-14Q-64-27-33-22Q-11-38 24-25Q45-26 57-18Q111-22 88-9Q104-4 77-2L73 10L71-2Q53 3 35-1Q-6 9-31 0Q-73-9-76 9L-78-3Z',mid)+
    path('M-59-17Q-45-21-28-16M-21-22Q-2-29 19-22M46-10L71-12','none',light,4)+
    (foam?copies(5,i=>{
      const [x,y,r]=[[-43,-38,12],[-22,-56,6],[15,-39,15],[53,-32,7],[31,-73,5]][i];
      return at(x,y,1,`<circle r="${r}" fill="${mid}" stroke="${dark}" stroke-width="2"/><circle cx="${-r*.3}" cy="${-r*.4}" r="${r*.31}" fill="${light}"/>`);
    }):copies(4,i=>{
      const [x,y,r]=[[-73,-29,9],[-53,-39,4],[46,-36,11],[80,-29,5]][i];
      return at(x,y,1,`<ellipse rx="${r}" ry="${r*.49}" fill="${mid}" stroke="${dark}" stroke-width="2"/>`);
    }))+
    at(74,-39,.86,path(star,light)) +at(-17,-12,.49,path(star,light));
}
export function cueDefs(){
  return Object.entries(cueTypes).map(([key,{slot,shape}])=>
    `<g id="cue-${key}">${slot==='blade'?blade(shape==='cloth'):slot==='colony'?
      at(-38,-27,.7,stain('blue',true))+at(42,-17,.72,stain('blue',true))+at(-5,4,.74,stain('blue',false)):stain(slot,shape==='foam')}</g>`).join('');
}
export function drawCues(layers){
  return layers.map(({key,x,mirror=1,scale=1,angle=0})=>
    `<use href="#cue-${key}" transform="translate(${x} -8) rotate(${angle}) scale(${scale*mirror} 1)"/>`).join('');
}
