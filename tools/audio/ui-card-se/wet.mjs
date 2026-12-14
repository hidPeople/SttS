export const wetTones=[
  {name:'元音',code:'original'},
  {name:'低め',code:'low',pitch:.76},
  {name:'こもり',code:'soft',muffle:1510},
  {name:'低め＋こもり',code:'deep',pitch:.68,muffle:1030},
];

// New water takes. The references supply only short-time spectral magnitudes.
// Rebuild the texture with independent phases before shaping each gesture.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const wetRows=[
  ['gurgleWet','泡の声',['小さなくぐもり',268],['ごくり、ぷつっ',422],['喉を抜ける水',640],['泡まじりの唸り',928],-27],
  ['wobbleWet','蠢き',['きゅぷっ',132],['小泡のさざめき',302],['身をよじる',510],['ぬるりと起きる',735],-30],
  ['adhereWet','まとわりつき',['膜がくっつく',165],['ねばつく足音',321],['濡れた糸をひく',486],['吸着して剥がれる',690],-28],
  ['soakWet','寄生',['ちゅるっ',202],['水を含む',363],['奥へ染みる',588],['吸い込み二段',857],-28],
  ['slipWet','侵入',['すべり込む',215],['細い吸い口',379],['押し分ける',539],['渦を巻いて潜る',780],-28],
  ['pounceWet','飛びつき',['ぺちゃっ',150],['弾む水袋',290],['重い水しぶき',421],['潰れて広がる',638],-25],
  ['spitWet','粘液',['ぷちゅっ',118],['跳ねる飛沫',271],['勢いよく吐く',403],['しぶきの連射',565],-26],
  ['corrodeWet','酸性粘液',['小さく弾ける',176],['泡の飛散',324],['溶けて泡立つ',512],['沸き立つ酸',750],-27],
  ['syrupWet','媚毒粘液',['ねっとり一滴',189],['蜜がはじける',344],['とろける膜',554],['絡みつく蜜',803],-27],
  ['delugeWet','覆いかぶさる',['水塊の落下',284],['波の直撃',446],['崩れ落ちる大波',759],['濁流に沈む',1060],-25],
  ['twinWet','両穴寄生',['左右から吸着',313],['せり上がる渦',487],['二筋の流れ',732],['二度呑み込む',982],-27],
  ['surfWet','酸性粘液の海',['噴き出す泡',329],['泡立つ波',570],['煮えたぎる水面',848],['足元から噴き上がる',1160],-26],
];

const files={a:'kucha02', b:'kucha03', c:'kucha06', d:'kucha07', e:'kucha10', f:'kucha11',
  s:'monster_slime', v:'monster_voice03'};
const rate=22050, size=256, hop=64;
const window=Float64Array.from({length:size},(_,i)=>Math.sin(i*Math.PI/size)**2);
const cos=window.map((_,i)=>Math.cos(i*2*Math.PI/size));
const sin=window.map((_,i)=>Math.sin(i*2*Math.PI/size));
const textures=new Map();
function texture(key,pitch=1){
  const cacheKey=key+':'+pitch;
  if(textures.has(cacheKey))return textures.get(cacheKey);
  const path=fileURLToPath(new URL('../../../assets/se/se_'+files[key]+'.mp3',import.meta.url));
  const pcm=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i',path,'-ar',String(rate),'-ac','1','-f','f32le','pipe:1'],{windowsHide:true});
  const x=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4);
  const out=new Float64Array(x.length);
  let seed=key.charCodeAt(0)*7793;
  for(let start=0;start+size<=x.length;start+=hop){
    const frame=window.map((w,i)=>w*x[start+i]);
    const energy=pitch===1?null:new Float64Array(size/2);
    for(let k=1;k<size/2;k++){
      let re=0,im=0;
      for(let i=0;i<size;i++){
        const p=(k*i)&255;
        re+=frame[i]*cos[p]; im+=frame[i]*sin[p];
      }
      if(energy){
        // Move the spectrum of this instant, not the time of the impact.
        // Split power between adjacent bins to avoid comb-like gaps.
        const bin=Math.max(1,k*pitch),lo=Math.floor(bin),f=bin-lo;
        const power=re*re+im*im;
        energy[lo]+=power*(1-f);
        if(f)energy[lo+1]+=power*f;
      }else addBand(k,Math.hypot(re,im));
    }
    if(energy)for(let k=1;k<size/2;k++)addBand(k,Math.sqrt(energy[k]));
    function addBand(k,amp){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const phase=seed>>>24;
      for(let i=0;i<size;i++)out[start+i]+=window[i]*amp*cos[(k*i+phase)&255];
    }
  }
  let peak=0;
  for(const value of out)peak=Math.max(peak,Math.abs(value));
  const result=out.map(value=>value/peak);
  textures.set(cacheKey,result);
  return result;
}

// Each score is a sequence of overlapping gestures. Time, source band, start and
// end of the articulation (ms), speed, level. Reversed sweeps draw water in.
const scores={
  gurgle:[
    [[0,'v',35,174,.82,1],[85,'c',128,255,.88,.8]],
    [[0,'v',48,244,.9,1],[88,'s',605,762,1.05,.6],[271,'e',72,210,1.2,.58]],
    [[0,'s',160,435,1.13,.62],[60,'v',395,94,.78,1],[388,'b',185,358,.86,.8]],
    [[0,'v',39,309,.56,1],[105,'s',328,675,.78,.55],[449,'v',243,518,.69,.68],[729,'d',94,226,.82,.48]]],
  wobble:[
    [[0,'a',128,244,1.04,1],[53,'f',135,197,1.13,.6]],
    [[0,'s',284,578,1.14,1],[34,'a',120,282,1.16,.52],[179,'e',33,180,1.3,.29]],
    [[0,'c',44,251,.74,.84],[113,'s',602,366,1,.42],[254,'d',61,254,.89,.71]],
    [[0,'s',110,574,.84,.83],[221,'v',59,247,.63,.56],[406,'b',172,401,.8,.65],[615,'f',123,239,1.14,.33]]],
  adhere:[
    [[0,'e',38,186,1.03,1],[14,'a',233,149,.73,.45]],
    [[0,'c',92,199,.99,1],[116,'d',40,214,.93,.84],[194,'b',445,556,1.29,.45]],
    [[0,'s',723,480,.91,.58],[84,'b',117,330,.81,.87],[328,'e',47,212,1.16,.61]],
    [[0,'f',120,295,.73,1],[109,'s',132,421,.9,.46],[321,'a',30,290,.82,.89],[525,'b',284,410,1.03,.54]]],
  soak:[
    [[0,'s',391,205,1.23,.6],[44,'d',87,233,.99,1]],
    [[0,'a',264,45,.97,.71],[57,'s',430,705,1.05,.72],[166,'v',46,198,.91,.46]],
    [[0,'s',78,484,.83,.85],[148,'c',282,98,.71,.73],[326,'v',164,364,.85,.56]],
    [[0,'v',276,42,.7,.9],[46,'e',27,210,.76,.82],[265,'s',112,560,.83,.56],[538,'d',39,254,.76,.82]]],
  slip:[
    [[0,'s',567,798,1.24,.83],[21,'f',105,237,1.04,.76]],
    [[0,'s',131,558,1.22,.94],[97,'a',243,64,1.08,.4],[232,'e',88,207,1.14,.48]],
    [[0,'c',40,291,.89,1],[74,'s',564,195,.87,.64],[238,'v',57,266,.78,.72]],
    [[0,'s',612,85,.79,.75],[109,'v',402,88,.76,.91],[426,'a',83,267,.69,.72],[609,'b',253,414,1.08,.45]]],
  pounce:[
    [[0,'e',82,211,1.14,1],[0,'s',235,364,1.2,.56]],
    [[0,'d',122,234,.83,1],[4,'f',92,222,.88,.72],[151,'e',48,198,1.18,.35]],
    [[0,'a',163,290,.61,1],[3,'s',158,410,.75,.85],[38,'c',64,274,1,.47],[202,'b',408,580,.97,.37]],
    [[0,'f',128,257,.53,1],[0,'s',115,639,.92,.64],[73,'v',221,63,.66,.56],[272,'a',28,291,.94,.38]]],
  spit:[
    [[0,'f',113,251,1.31,1],[24,'d',128,220,1.11,.53]],
    [[0,'e',28,201,1.31,.86],[81,'b',205,392,1.21,.83],[169,'a',156,269,1.23,.51]],
    [[0,'v',153,22,.91,.62],[19,'s',277,649,1.14,.78],[143,'d',28,262,1.02,1]],
    [[0,'a',129,280,1.1,1],[123,'c',67,263,1.18,.8],[263,'f',82,297,.95,.89],[404,'s',683,815,1.2,.46]]],
  corrode:[
    [[0,'b',223,370,1.17,1],[14,'s',278,438,1.34,.73]],
    [[0,'e',72,246,1,.91],[6,'s',342,744,1.37,.84],[130,'d',54,251,1.14,.42]],
    [[0,'d',116,284,.91,1],[32,'s',115,672,1.29,.88],[240,'s',672,396,1.22,.53]],
    [[0,'s',55,831,1.15,.9],[27,'f',68,290,1,.68],[195,'s',782,191,1.17,.6],[369,'b',125,550,1.35,.63]]],
  syrup:[
    [[0,'c',83,218,.83,1],[36,'a',168,268,.76,.71]],
    [[0,'d',110,305,.68,.75],[115,'e',34,252,1.07,.87]],
    [[0,'a',24,295,.66,.75],[61,'s',415,722,.73,.69],[245,'c',258,28,.84,.63]],
    [[0,'b',103,390,.77,.83],[128,'s',513,201,.66,.64],[370,'d',43,286,.68,.76],[585,'f',128,228,.71,.53]]],
  deluge:[
    [[0,'f',122,235,.49,1],[0,'s',269,501,.91,.87],[20,'e',88,261,1,.62]],
    [[0,'d',113,264,.52,.96],[0,'s',702,368,.8,.81],[83,'a',99,279,.74,.52],[173,'v',54,213,.69,.41]],
    [[0,'e',75,242,.55,1],[0,'s',145,622,.73,.81],[129,'f',87,307,.59,.78],[277,'s',480,869,.98,.66],[451,'b',161,393,1.07,.42]],
    [[0,'a',137,312,.54,.98],[0,'s',202,787,.61,.75],[108,'v',62,442,.51,.93],[305,'c',61,291,.74,.58],[615,'s',704,299,1.03,.43]]],
  twin:[
    [[0,'c',108,231,1.05,.89],[80,'d',68,251,.91,1],[122,'v',193,41,.92,.54]],
    [[0,'s',733,361,.89,.71],[29,'d',28,238,.88,.76],[168,'a',69,291,.79,.94]],
    [[0,'v',345,40,.81,.8],[26,'s',232,600,1.11,.69],[215,'s',611,200,.88,.73],[351,'b',120,416,.86,.85]],
    [[0,'v',70,318,.7,.88],[0,'c',70,253,.72,.91],[156,'s',114,642,.69,.56],[408,'v',311,78,.57,.95],[591,'f',50,291,.78,.85]]],
  surf:[
    [[0,'s',220,572,1.22,1],[20,'a',76,261,.98,.67],[137,'d',74,246,1.2,.55]],
    [[0,'s',317,796,.92,.95],[20,'d',32,231,.77,.74],[125,'s',618,251,.97,.75],[266,'c',114,283,1.14,.56]],
    [[0,'s',222,745,.86,.95],[95,'s',633,216,.91,.8],[103,'f',115,292,.8,.47],[281,'s',91,681,1.15,.79],[482,'b',108,435,1,.6]],
    [[0,'v',98,401,.54,.71],[0,'s',697,131,.82,.87],[135,'c',43,207,.67,.66],[290,'s',151,756,.77,1],[476,'a',37,285,.72,.74],[708,'s',582,198,1.12,.66]]],
};

export function makeWet(id,j,{random,layer,swipe},{pitch=1,muffle=0}={}){
  const key=id.slice(0,-3);
  const heavy=key==='pounce'||key==='deluge';
  for(const [at,source,start,end,speed,level] of scores[key][j]){
    const wave=texture(source,pitch);
    const d=Math.abs(end-start)/speed;
    const wobble=.02+.045*random();
    let low=0,body=0;
    layer(at,d,level,(t,u)=>{
      const pos=(start+(end-start)*(u+wobble*Math.sin(u*Math.PI*2)/6.28))*rate/1000;
      const i=Math.floor(pos), mix=pos-i;
      const fade=Math.min(1,t*1000/(heavy?3:9),(1-u)*d/Math.min(65,d*.36));
      let sample=wave[i]*(1-mix)+wave[i+1]*mix;
      if(muffle){
        // Let a little of each new splash through, then close the filter
        // on its tail. No resonant peak, synthetic reverb or added hiss.
        const edge=Math.exp(-t/.039);
        const cutoff=muffle*(1+.94*edge-.32*u);
        const a=1-Math.exp(-2*Math.PI*cutoff/44100);
        low+=a*(sample-low);
        body+=a*(low-body);
        sample=body+(.025+.11*edge)*(sample-body);
      }
      return sample*fade*fade*(3-2*fade);
    });
    // A broad, soft impact under the wet contact, without sustained resonances.
    swipe(at,Math.min(160,d),(heavy?330:580)*pitch,(heavy?80:170)*pitch,level*(heavy?.58:.17),.59,.12);
  }
}
