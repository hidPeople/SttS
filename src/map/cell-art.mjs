// Stage 1 study. Coordinates are local to the 260-unit rock platform.
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const ink='#231622';
const path=(d,fill='none',stroke='none',sw=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const lines=(d,c,w=1)=>path(d,'none',c,w);
const group=(content,x=0,y=0,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round" stroke-linejoin="round">${content}</g>`;
const oval=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const palette=[['#493044','#714652','#ad695d','#efaa78'],['#3a2431','#704043','#a75845','#e88c53'],['#362539','#584152','#886172','#cd8973']];
export const studyDefs=`<defs>
<radialGradient id="hearth"><stop stop-color="#fff09a"/><stop offset=".4" stop-color="#ff9d38" stop-opacity=".65"/><stop offset="1" stop-color="#ff8538" stop-opacity="0"/></radialGradient>
<linearGradient id="cell-back" x2="0" y2="1"><stop stop-color="#170f20"/><stop offset=".72" stop-color="#4a242b"/><stop offset="1" stop-color="#9c5141"/></linearGradient>
${['#ff5eab','#4b2732','#67edce'].map((c,i)=>`<radialGradient id="seep${i}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}</defs>`;
function shard(points,p,lit=true){
  const [a,b,c,d,e]=points;
  const q=[(a[0]+d[0])/2,(b[1]+e[1])/2];
  return path('M'+points.join('L')+'Z',p[0],ink,2.5)
    +path('M'+[a,b,c,q,e].join('L')+'Z',p[1])
    +path('M'+[a,b,c,q].join('L')+'Z',p[2])
    +lines('M'+[a,b,c].join('L'),lit?p[3]:p[2],1.5)
    +lines('M'+[q,c].join('L'),p[3],.65);
}
const rubble=(x,y,r,p)=>group(shard([[-9,0],[-4,-6],[2,-7],[10,0],[4,2]],p),x,y,r);
export function fissure(i){
  const p=palette[i],color=['#ffb2db','#915540','#8cffe3'][i];
  const seam=[
    'M-12 -127L6 -93L-10 -73L-3 -55L-22 -21L-29 -5H14L25 -39L15 -65L29 -92Z',
    'M20 -123L-8 -100L-3 -86L-24 -55L-14 -33L-33 -6H23L15 -45L7 -58L21 -82Z',
    'M-26 -119L-11 -91L-20 -61L-1 -36L-13 -4H29L20 -40L6 -65L10 -91Z'
  ][i];
  const outline=[
    'M-107 -5L-96 -42L-73 -54L-63 -99L-34 -117L-15 -126L10 -108L28 -118L68 -101L78 -51L97 -36L108 -6Z',
    'M-115 -4L-88 -64L-80 -92L-42 -114L-15 -108L6 -98L26 -122L66 -111L64 -83L99 -47L108 -5Z',
    'M-108 -4L-86 -81L-52 -104L-31 -120L-7 -101L14 -107L72 -86L85 -49L103 -23L111 -5Z'
  ][i];
  // Broken planes, with a single continuous cut through the face.
  const left=[
    [[-99,-30],[-75,-83],[-46,-96],[-38,-18],[-65,-5]],
    [[-66,-79],[-50,-109],[-15,-121],[-22,-69],[-47,-43]],
    [[-59,-46],[-39,-72],[-16,-77],[-24,-23],[-54,-5]],
    [[-111,-9],[-91,-45],[-73,-47],[-59,-10],[-91,0]]
  ];
  let face=path(outline,p[0],ink,4);
  for(const side of [-1,1]){
    face+=`<g transform="scale(${side} 1) skewX(${side===1?[0,10,-4][i]:[4,-4,-8][i]})">`+
      left.map((ps,n)=>shard(ps.map(([x,y])=>[x,y*(side===1?1-n*.02:.93-n*.04)]),p)).join('')+'</g>';
  }
  if(i===1)face+=path(seam,'#1c101b',ink,4);
  else face+=path(seam,'#160f24',ink,4)+path(seam,'url(#seep'+i+')')
    +lines(['M-9 -119L9 -93L-6 -73L2 -55L-18 -20M18 -66L27 -91','M12 -115L-5 -100L0 -86L-20 -55L-11 -33L-28 -8','M-21 -112L-8 -91L-17 -61L2 -36L-8 -6'][i],color,2)
    +oval(-1,-18,53,29,'url(#seep'+i+')');
  if(i===1)face+=group(path('M-53 -3V-80L-38 -84V-3M42 -5V-75L55 -84V-5M-65 -89L64 -96L69 -81L-67 -74Z','#662f29',ink,3)
    +lines('M-65 -88L62 -95M-49 -72V-11M45 -75V-16M-57 -82L-4 -86M10 -88L47 -90','#ef9d55',2)
    +lines('M-55 -87L-50 -76M-49 -87L-44 -76M46 -93L50 -82M52 -93L56 -82','#d2986a',3),0,0,.91);
  if(i===2)face+=lines('M8 -58L17 -34L14 -12L21 -6M10 -42L13 -33L11 -12M-11 -8L-3 -7L-21 -4L10 -2L2 0L44 3M23 -6L47 -4','#9de7cf',1.4);
  return group(oval(0,-4,113,13,'#231226')+face+
    (i===1?'':path('M-24 -10L14 -11L35 1L19 5L-54 8Z','url(#seep'+i+')'))+
    [-82,-56,-39,34,61,88].map((x,j)=>rubble(x,(j%2)*5-4,[2,1,.64,.87,2.1,1.3][j],p)).join('')+
    repeat(i===1?0:7,j=>oval((i===2?8:-5)+13*Math.cos(2*j),-11-j*7,1+j%2*.35,1.5,color)));
}
function lantern(x,y){
  return group(oval(0,0,41,44,'url(#hearth)')+lines('M0 -28V-11M-5 -8L0 -14L5 -8',ink,2)+
    path('M-8 -6L-5 -9H5L8 -6L5 9H-5Z','#ffab44',ink,2)+path('M-3 -6H3L2 6H-2Z','#fff4a5')
    +lines('M-7 -6H7M-5 7H5',ink,2),x,y);
}
function bars(x,y,width,h,n,slant){
  const rail=`M0 0H${width}V${h}H0Z`;
  const rods=repeat(n,j=>'M'+(width*(j+1)/(n+1))+' 0v'+h);
  const edges=rail+rods+'M0 12H'+width+'M0 '+(h-12)+'H'+width;
  return `<g transform="translate(${x} ${y}) skewY(${slant})">`+lines(edges,ink,6)+lines(edges,'#735569',2.8)
    +lines(rail+'M0 12H'+width+'M0 '+(h-12)+'H'+width,'#dc9381',1)
    +repeat(n,j=>oval(width*(j+1)/(n+1),12,1.4,1.4,'#fac895'))
    +path('M4 37H14V51H4Z','#a4684d',ink,1.4)+lines('M9 42v5',ink,2.6)+'</g>';
}
export function gaol(i){
  const p=palette[i];
  const vault=i===0?'M-98 -4V-71Q-97 -119 -30 -121L22 -118Q71 -109 73 -75V-5Z':
    i===1?'M-104 -4L-97 -105L85 -111L90 -4Z':'M-110 -5L-99 -56L-75 -102L-22 -121L15 -109L59 -115L90 -87L105 -7Z';
  let room=oval(0,-3,115,12,'#281526')+path(vault,'url(#cell-back)',ink,4);
  for(let row=0;row<4;row++){
    const y=-82+row*19;
    room+=lines('M-65 '+y+'h119M'+(-32+row%2*23)+' '+y+'v18M'+(13+row%2*23)+' '+y+'v18','#301c29',2);
  }
  if(i===0){
    for(let j=0;j<9;j++){
      const at=(u,r)=>[-13+85*r*Math.cos(u*Math.PI/9),-66-54*r*Math.sin(u*Math.PI/9)];
      room+=shard([at(j,1),at(j+.5,1.04),at(j+1,1),at(j+1,.72),at(j,.72)],p);
    }
    room+=lines('M-69 -68H43M-62 -78H34M-41 -91V-69M-25 -96V-69M-9 -96V-69M7 -92V-69',ink,4);
  }else if(i===1){
    room+=path('M-106 -107L88 -113L90 -91L-107 -87Z',p[1],ink,3)
      +lines('M-103 -104L86 -111M-71 -102L-70 -90M-12 -107L-10 -90M53 -108L54 -93',p[3],1.6);
  }else room+=shard([[-100,-66],[-71,-107],[-22,-119],[-60,-80],[-83,-47]],p)
    +shard([[-21,-116],[42,-119],[79,-91],[5,-85],[-54,-89]],p);
  for(const side of [-1,1]){
    const x=side===-1?-84:67;
    room+=repeat(4,j=>group(shard([[-14,-16],[-9,-21],[12,-19],[14,0],[-13,1]],p),x+3*(j%2),-6-19*j));
  }
  room+=path('M-67 -81H-39V-9H-67Z','#372130',ink,3)+bars(20,-81,34,72,3,0);
  // The moving leaf is hinged at the left jamb and opens toward the viewer.
  room+=bars(-39-(i===1?35:47),i===1?-74:-71,i===1?35:47,79,4,i===1?-11:-12)
    +lines('M-39 -73v10M-39 -22v10','#efb573',3.2);
  room+=lantern(i===2?-58:39,i===2?-54:-49);
  if(i===2)room+=lines('M71 -88q-10 14 -7 23t-7 16M84 -70q-8 2 -8 16','#839579',2);
  return group(room+rubble(-97,3,1.1,p)+rubble(-111,-3,.75,p),-13,-1);
}
export function straw(i,x){
  const a=['#f4c56a','#ffcc86','#e9bc80'][i];
  let bed=oval(0,7,55,8,'#341729');
  bed+=path('M-51 4L-44 -5L-28 -9L21 -11L42 -5L51 6L31 10L-19 11Z','#8c472d',ink,2);
  bed+=path('M-49 1L-42 -7L-24 -10L4 -8L30 -13L46 -6L50 1L27 5L-20 7Z','#cc843e','#6d3527',1.5);
  bed+=repeat(44,j=>{
    const u=42*Math.sin(j*7.71),v=3.6*Math.sin(j*2.6)+Math.abs(u)*.04-3;
    return lines('M'+u+' '+v+'q'+(u*.15)+' -3 '+(u*.3+3)+' '+(j%4-1),[a,'#a45a2f','#ffdf8e','#d99349'][j%4],1.35);
  });
  bed+=repeat(18,j=>lines('M'+(-44+5*j)+' '+(2+(j%3))+'l'+(2*j%9-5)+' '+(5+j%3),a,1.2));
  if(i===1)bed+=path('M-36 -6Q-24 -10 3 -8L-3 4L-1 13L-16 10L-31 13L-29 2Z','#a35345',ink,1.6)+lines('M-30 9L-14 7L-3 10','#f5b269',1.4);
  if(i===2)bed+=lines('M-30 -7Q-23 1 -27 9M32 -10Q38 -2 35 8','#733622',3);
  return group(bed,x,2,.94);
}
