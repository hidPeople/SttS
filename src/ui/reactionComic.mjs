// Procedural outlines shared by the battle and the editor. Work in local pixels.
// Only the initial paths are sampled; the animation reuses the same seed and anchors.
const matte=true
// Grain is identical at every size. Keeping it out of the size-keyed halftones
// avoids rebuilding thousands of pencil strokes as a burst overflows the cache.
let paperGrainCanvas
const paperCache=new Map()
const TAU=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**3,smooth=x=>clamp(x)**2*(3-2*clamp(x))
const random=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
const contours=[
 [[-.12,-1.09,.06],[.74,-.89,.08],[1.05,-.38,.045],[.84,.25,.03],[.75,.83,.08],[-.18,1.1,.05],[-.78,.63,.03],[-1,-.7,.085]],
 [[.41,-1.13,.25],[.99,-.78,.05],[.92,.56,.18],[.48,.64,.1],[-.2,1.12,.22],[-1.07,.71,.16],[-.91,-.34,.19],[-.99,-.63,.19],[-.68,-.86,.14]],
 [[-1.04,-.94,.012],[-.69,-.84,.012],[-.56,-1.06,.065],[-.26,-.86,.092],[.83,-1.075,.006],[.83,-.792,.006],[1.105,-.78,.078],[.99,.76,.01],[.76,.75,.01],[.71,1.035,.19],[-.97,1.035,.12],[-.79,.61,.045],[-1.015,.46,.087],[-1,-.16,.092]],
 [[-.59,-.85],[-.11,-1],[.54,-.95],[.88,-.7],[.86,-.39],[1,.15],[.96,.62],[.46,.94],[-.08,1],[-.58,.83],[-.91,.77],[-.92,.34],[-1,-.26],[-.95,-.52],[-.69,-.66]],
 [[-.69,-.87],[-.37,-1],[.08,-.98],[.63,-.93],[.76,-.66],[.96,-.16],[1,.19],[.76,.43],[.56,.77],[.01,.98],[-.69,1.02],[-.77,.73],[-.97,.35],[-.93,.06],[-.96,-.39],[-.77,-.62]],
 [[-.81,-.66],[-.73,-.94],[-.29,-1.05],[.32,-1.01],[.65,-.83],[.68,-.53],[.88,-.23],[.94,.04],[1.07,.28],[.8,.48],[.58,.88],[.26,1.03],[-.36,1.01],[-.64,.76],[-.73,.54],[-1,.29],[-.92,-.02],[-.99,-.31],[-.8,-.49]]
]
const samples=new WeakMap()
const upperLobes=new WeakSet()
export function hasUpperLobe(path){return upperLobes.has(path)}
// Give the smaller lobes the same winding as the main bubble. Extending rays
// from the centre leaves one boundary for the ink, texture, spikes and charms.
function leanLobes(trace,w,h,seed){
  // Game seeds are consecutive. Mix the high bits back in before choosing sides.
  const mixed=Math.imul(seed,0x9e3779b1)
  const r=random(mixed^(mixed>>>16)^0x4bd312af)
  const pick=r()
  const top=pick<.75, bottom=pick>=.25
  function lobe(side){
    // A little farther around the lower-left arc moves both shoulders up and left.
    const angle=-.81+(r()-.5)*.25+(side<0?Math.PI+.052:0)
    const breadth=.196+.113*r(), skew=(r()-.5)*.44
    const depth=.24+.165*r(), roundness=.35+.22*r()
    const phase=r()*TAU, ripple=.01+.032*r()
    return {angle,breadth,skew,depth,roundness,phase,ripple}
  }
  const upper=lobe(1),lower=lobe(-1)
  const moved=trace.map(([x,y])=>{
    const u=x/w,v=y/h
    const l=u>0&&v<0&&top?upper:u<0&&v>0&&bottom?lower:null
    if(!l)return [x,y]
    const delta=(Math.atan2(v,u)-l.angle)/l.breadth
    const t=delta/(1+Math.sign(delta)*l.skew)
    if(Math.abs(t)>=1)return [x,y]
    const shoulder=(1-t*t)**l.roundness
    const bend=l.ripple*(Math.sin(t*7+l.phase)+.42*Math.cos(13*t-l.phase))
    const lift=shoulder*(l.depth+bend)
    // Keep the outer tip inside the room reserved for the frame and accents.
    // A constant Y ceiling flattened the lower lobe when several rays reached it.
    const limit=l===lower?1.16-.09*t*t:1.16
    const room=Math.min(limit/Math.abs(u)-1,limit/Math.abs(v)-1)
    const gain=lift/Math.hypot(u,v)
    if(room<=0)return [x,y]
    const k=1+(gain<=room*.7?gain:room*(.7+.3*Math.tanh((gain/room-.7)/.3)))
    return [x*k,y*k]
  })
  // Ease the two shoulders without smoothing away the small uneven edges.
  const p=new Path2D()
  const last=moved.at(-1), rim=[]
  p.moveTo((last[0]+moved[0][0])/2,(last[1]+moved[0][1])/2)
  for(let j=0;j<moved.length;j++){
    const [x,y]=moved[j],[a,b]=moved[(j+1)%moved.length]
    const [u,v]=moved[(j+moved.length-1)%moved.length]
    p.quadraticCurveTo(x,y,(x+a)/2,(y+b)/2)
    // The animated ridge effect samples the same rounded path by arc length.
    const count=Math.max(1,Math.ceil((Math.hypot(x-u,y-v)+Math.hypot(a-x,b-y))/2.8))
    for(let i=0;i<count;i++){
      const t=i/count,m=(1-t)**2/2,n=t*t/2
      rim.push([x+m*(u-x)+n*(a-x),y+m*(v-y)+n*(b-y)])
    }
  }
  p.closePath()
  if(top)upperLobes.add(p)
  samples.set(p,rim)
  return p
}
export function comicOutline(id,w,h,seed,vertical,leanCry=id===4){
  const r=random(seed),slope=(r()-.5)*.17,lean=(r()-.5)*.105
  // Double tips share one long bowed edge. Independent shoulders stay inside disjoint angular sectors.
  let profile=contours[id]
  // Ordinary thought/speech styles can also use contour 4 as their base.
  const drape=id===4&&leanCry
  if(drape){
    profile=profile.slice()
    profile.splice(9,4,[-.036,.984],[-.405,1.059],[-.776,.821],[-.946,.357])
  }
  if(id===2){
    const left=r(),right=r(),wedge=r()
    profile=[
      [-.99-r()*.073,-.84-r()*.18,.014],
      [-.704-.042*r(),-.745-.073*left,.012],
      [-.53+.17*wedge,-1.008-.115*left,.137+.043*r()],
      [.72+.19*r(),-.993-.119*right,.012],
      [.718+.072*right,-.71-.105*r(),.013],
      [1.01+.088*r(),-.57-.15*r(),.09],
      [.99,.76,.01],[.76,.75,.01],[.71,1.035,.19],[-.97,1.035,.12],[-.79,.61,.045],[-1.015,.46,.087],[-1,-.16,.092]
    ]
    // Keep the notch inside both adjacent tips, with enough angular room for a curved join.
    const notch=(idx,depth,t)=>{
      const [x,y]=profile[idx-1],[X,Y]=profile[idx+1]
      profile[idx]=[(x+(X-x)*t)*depth,(y+(Y-y)*t)*depth,.012]
    }
    notch(1,.776+r()*.126,.38+r()*.26)
    notch(4,.744+r()*.145,.37+r()*.25)
  }
  if(id===3&&vertical){
    // Keep the weight at the bottom of the page even when the type runs vertically.
    profile=[[-.62,-.849],[-.07,-1],[.49,-.944],[.89,-.693],[.91,-.39],[1,.09],[.918,.46],[.86,.78],[.606,.995],[.21,1.036],[-.245,.938],[-.638,.943],[-.885,.79],[-.947,.493],[-1,.147],[-.924,-.22],[-.92,-.555]]
  }
  const pts=profile.map(([u,v,k],j)=>{
    const variance=drape&&j>=9&&j<=11?.35:id===2?(j<6?.2:.59):id===3&&vertical?.52:1
    const a=u+v*slope+(r()-.5)*.115*variance,b=v+u*lean+(r()-.5)*.087*variance
    return vertical?[a*w,b*h,k]:[b*w,-a*h,k]
  })
  const path=new Path2D(),n=pts.length,trace=[]
  // Each sector has positive winding. Keep both control points between its rays.
  const cross=(x,y,u,v)=>x*v-y*u
  const thin=pts.some(([x,y],j)=>cross(x,y,...pts[(j+1)%n])<=.018*w*h)
  if(thin)profile.forEach(([u,v,k],j)=>{pts[j]=vertical?[u*w,v*h,k]:[v*w,-u*h,k]})
  path.moveTo(pts[0][0],pts[0][1])
  for(let j=0;j<n;j++){
    const [x,y,bow]=pts[j], [X,Y]=pts[(j+1)%n]
    const chord=Math.hypot(X-x,Y-y), sector=cross(x,y,X,Y)
    let ax,ay,bx,by
    if(id<3){
      const d=Math.min(.21,Math.min(w,h)*bow*(1.1+r()*1.6)/chord)
      const k=id===2&&j===2?.45+.1*r():.32+r()*.36
      let cx=x+(X-x)*k-(Y-y)*d,cy=y+(Y-y)*k+(X-x)*d
      for(let n=0;n<10&&(cross(x,y,cx,cy)<.13*sector||cross(cx,cy,X,Y)<.13*sector);n++){
        cx=(cx+(x+X)*.5)*.5;cy=(cy+(y+Y)*.5)*.5
      }
      ax=(x+2*cx)/3;ay=(y+2*cy)/3;bx=(X+2*cx)/3;by=(Y+2*cy)/3
    }else{
      const A=pts[(j+n-1)%n],B=pts[(j+2)%n],t=vertical&&id===3&&j>=6&&j<=12?.166+r()*.018:.11+r()*.08
      const tension=drape&&j>=9&&j<=11?.185:t
      ax=x+tension*(X-A[0]);ay=y+tension*(Y-A[1]);bx=X+tension*(x-B[0]);by=Y+tension*(y-B[1])
      for(let n=0;n<10&&(cross(x,y,ax,ay)<.04*sector||cross(ax,ay,bx,by)<.04*sector||cross(bx,by,X,Y)<.04*sector);n++){
        ax=(ax+(2*x+X)/3)/2;ay=(ay+(2*y+Y)/3)/2
        bx=(bx+(x+2*X)/3)/2;by=(by+(y+2*Y)/3)/2
      }
    }
    path.bezierCurveTo(ax,ay,bx,by,X,Y)
    const count=Math.max(6,Math.ceil(chord/1.4))
    for(let m=0;m<count;m++){
      const t=m/count,s=1-t
      trace.push([s*s*s*x+3*s*s*t*ax+3*s*t*t*bx+t*t*t*X,s*s*s*y+3*s*s*t*ay+3*s*t*t*by+t*t*t*Y])
    }
  }
  path.closePath()
  if(drape)return leanLobes(trace,w,h,seed)
  samples.set(path,trace)
  return path
}

function verticalGlyphs(s){
  return s.includes('゛') ? s.match(/[^\s゛]゛|./gu)??[] : Array.from(s)
}
export function reactionCells(s,vertical){
  if(vertical)return verticalGlyphs(s).length
  return Array.from(s).length-(s.match(/゛/g)?.length??0)/2
}

// A spacing dakuten's own font bearings vary considerably. Draw both strokes
// relative to the cell, keeping the ink within its right and top edges.
function dakuten(c,x,y,size,heavy){
  c.strokeStyle=c.fillStyle
  c.lineCap='round'
  c.lineWidth=size*(heavy?.102:.09)
  c.beginPath()
  for(const dx of [-.083,.083]){
    c.moveTo(x+(dx-.041)*size,y-.059*size)
    c.lineTo(x+(dx+.041)*size,y+.059*size)
  }
  c.stroke()
}

// Animated frames and their tinted echoes share the same measured text runs.
const markedLines=new WeakMap()
function horizontalLine(c,lines,i,size,y,heavy,maxWidth){
  const line=lines[i]
  if(!line.includes('゛')){
    if(maxWidth)c.fillText(line,0,y,maxWidth)
    else c.fillText(line,0,y)
    return
  }
  let cache=markedLines.get(lines)
  if(!cache||cache.font!==c.font){
    cache={font:c.font,rows:[]}
    markedLines.set(lines,cache)
  }
  let layout=cache.rows[i]
  if(!layout||layout.line!==line){
    const runs=line.split('゛').map(text=>({text,width:text?c.measureText(text).width:0}))
    const width=runs.reduce((sum,r)=>sum+r.width,0)+(runs.length-1)*size/2
    layout=cache.rows[i]={line,runs,width}
  }
  c.save()
  if(maxWidth&&layout.width>maxWidth)c.scale(maxWidth/layout.width,1)
  let x=-layout.width/2
  layout.runs.forEach(({text,width},j)=>{
    if(j){
      dakuten(c,x+size*.23,y-size*.3,size,heavy)
      x+=size/2
    }
    if(text)c.fillText(text,x+width/2,y)
    x+=width
  })
  c.restore()
}

export function write(c,lines,size,ink,vertical, font, heavy=false,classic=false){
  c.save();c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  c.font=(heavy?'900 ':'bold ')+size+'px '+font
  const step=size*(classic&&!vertical?1.32:1.27)
  lines.forEach((s,i)=>{
    const row=step*(i-(lines.length-1)/2)
    if(!vertical){ horizontalLine(c,lines,i,size,row+(classic?0:size*.04),heavy,classic?208:undefined);return }
    const chars=verticalGlyphs(s)
    chars.forEach((glyph,k)=>{
      c.save();c.translate(-row,(k-(chars.length-1)/2)*size*1.035)
      const marked=glyph!=='゛'&&glyph.endsWith('゛')
      const ch=marked?glyph.slice(0,-1):glyph
      if(marked){
        dakuten(c,size*.315,-size*.38,size,heavy)
        // Leave headroom for the marks, including above small kana.
        c.translate(0,size*.1)
        c.scale(1,.84)
      }
      // One upright arch for either width, independent of the fallback font's vertical metrics.
      if('（）()'.includes(ch)){
        const y=size*('（('.includes(ch)?1:-1)
        c.beginPath();c.moveTo(-size*.4,y*.16)
        c.bezierCurveTo(-size*.18,-y*.18,size*.18,-y*.18,size*.4,y*.16)
        c.strokeStyle=ink;c.lineWidth=size*(heavy?.135:.105);c.lineCap='round';c.stroke()
        c.restore();return
      }
      if('…ー～〜―「」'.includes(ch))c.rotate(Math.PI/2)
      if('、。'.includes(ch))c.translate(size*.51,-size*.5)
      if('ぁぃぅぇぉっゃゅょッ'.includes(ch))c.translate(size*.08,marked?0:-size*.075)
      c.fillText(ch,0,size*.04);c.restore()
    })
  })
  c.restore()
}

const styles=[
  ['紅蜜のしぶき',1,'#471027','#c11e54','#fff7f3','#ff90ac','#451026','#ff357a'],
  ['ハート雪崩',4,'#4b142f','#fb5087','#fff2f2','#ff98c7','#67102e','#fa1768'],
  ['蜜の決壊',2,'#1e1023','#ff86bb','#41182f','#200f29','#fff4ed','#ff277e'],
  ['感覚の飽和',5,'#340e31','#ffaadf','#96376e','#411038','#fff3fb','#ff578f'],
  ['裂ける脈拍',0,'#1b0c16','#ff6053','#591225','#1c0b16','#fff5d9','#ff382d'],
  ['滲む思考',3,'#563358','#c17fb5','#fff9f0','#dbc1e9','#4b284c','#b762ad'],
  ['とろける雫',5,'#662138','#ee5383','#fff0d9','#ffc9a0','#661730','#ff6b70'],
  ['恋の破裂音',2,'#671339','#ff357d','#fffcee','#ffc9d5','#611030','#e91c67'],
  ['かすれた息',4,'#682e4e','#df86a7','#fff5f7','#ffe5ee','#692546','#d63671'],
]
function heartSign(x,angle,bend=0){
  const tipX=(-7+4*bend)*Math.cos(angle)-20*Math.sin(angle)
  return x*tipX>0?-1:1
}
function flight(x,skew,u){
  const bend=skew*1.95,base=skew*1.7
  const mirror=heartSign(x,base,bend)
  const axis=Math.atan2(7-4*bend,20)
  const raw=axis+base+.32*Math.sin(4*u)
  // Retain the mirrored silhouette throughout the flight. Ease a straight-down crossing.
  const a=Math.abs(raw),amount=a<.06?.03+a*a/.12:a
  return {mirror,bend,angle:(axis+base<0?-amount:amount)-axis}
}

export function prepareComic(i,g,rows,secondRows,seedValue,helpers){
const {surface,paint,pen,spot,spiral,GAME_FONT}=helpers
const probe=surface(1,1)
// Keep the same space in the decoration pattern when only the tail disappears.
const speech=g.speech&&!g.cry&&g.outline!=='paper',vertical=g.vertical,thought=!g.speech&&!g.cry
function fitInk(p,rows,size){
  const extent=Math.max(...rows.map(s=>reactionCells(s,vertical)))*(vertical?1.035:1)
  const measure=rows.length*1.27-.26
  const hx=(vertical?measure:extent)*.5,hy=(vertical?extent:measure)*.5
  for(let i=0;i<9;i++){
    const x=hx*size+4,y=hy*size+4
    let pass=true
    for(const t of [-1,-.75,-.5,-.25,0,.25,.5,.75,1]){
      if(!probe.isPointInPath(p,x*t,-y)||!probe.isPointInPath(p,x*t,y)||!probe.isPointInPath(p,-x,t*y)||!probe.isPointInPath(p,x,t*y)){pass=false;break}
    }
    if(pass)break
    size*=.954
  }
  return size
}
function border(p,theta){
  const dx=Math.cos(theta),dy=Math.sin(theta)
  let a=0,b=320
  for(let j=0;j<13;j++){
    const m=(a+b)/2
    if(probe.isPointInPath(p,m*dx,m*dy))a=m;else b=m
  }
  return [a*dx,a*dy]
}
function fontFor(lines,across,along,max=25){
  const count=Math.max(...lines.map(s=>reactionCells(s,vertical)))
  return Math.min(max,along/Math.max(1,count*(vertical?1.035:1)),across/(lines.length*1.27-.24))
}
function manga(c,x,y,r,rot,fill,edge='#541330',open=false,bend=0){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(r/16,r/16)
  const p=new Path2D()
  const a=-7+4*bend
  p.moveTo(a,20)
  p.bezierCurveTo(a+1,8,-21,-5,-13,-13-3*bend)
  p.quadraticCurveTo(-7,-19-3*bend,0,-6+bend*2)
  p.bezierCurveTo(6,-21,21+4*bend,-24,18+2*bend,-12)
  p.bezierCurveTo(15,-2,1,2,a,20);p.closePath()
  c.lineJoin='round';paint(c,p,open?null:fill,edge,open?5:4)
  if(!matte||open)paint(c,p,null,open?fill:'#ffb6cc',open?2.6:1.1)
  if(matte&&!open){
    c.save();c.clip(p)
    for(let j=0;j<7;j++)pen(c,'M'+(-16+j*4)+' 18l13 -17','#56142a42',1.5)
    pen(c,'M-12 -6q0 -5 4 -4','#ffe7dd85',2.5);c.restore()
  }else if(!open){
    pen(c,'M3 -7Q11 -19 14 -15Q9 -14 3 -7M-12 -6Q-13 -10 -10 -10','#fffbf3',2.3)
    pen(c,'M-6 12Q-4 5 8 -3','#b5104f',1.55)
  }
  c.restore()
}

let dotsCanvas
function tones(c,w,h,col,grain=true){
  if(col&&!dotsCanvas){
    const key=[w,h,col].join('/')
    dotsCanvas=paperCache.get(key)
    if(!dotsCanvas){
      const d=surface(840,820)
      d.scale(2,2);d.translate(210,205)
      for(let j=-34;j<35;j++)for(let k=-34;k<35;k++){
        const x=6.25*(j+(k&1)*.5),y=6.25*k
        const edge=Math.sqrt(.45*(x/w)**2+.94*(y/h)**2)
        const t=smooth((edge-.24)/.77)
        if(t>.02)spot(d,x,y,.19+t*1.54,col)
      }
      if(paperCache.size>6)paperCache.delete(paperCache.keys().next().value)
      dotsCanvas=d.canvas
      paperCache.set(key,dotsCanvas)
    }
  }
  if(dotsCanvas)c.drawImage(dotsCanvas,-210,-205,420,410)
  if(!grain)return
  if(!paperGrainCanvas){
    const d=surface(840,820),r=random(993)
    d.scale(2,2);d.translate(210,205)
    for(let j=0;j<13540;j++){
      const x=r()*420-210,y=r()*410-205
      d.fillStyle=j%2?'#fff4e325':'#300d2913'
      d.fillRect(x,y,.45+r()*2,.26+r()*.69)
    }
    for(let j=0;j<830;j++){
      const x=r()*420-210,y=r()*410-205
      pen(d,'M'+x+' '+y+'l'+(2+9*r())+' '+(-2*r()),'#fff5df17',r()*.86+.27)
    }
    paperGrainCanvas=d.canvas
  }
  c.drawImage(paperGrainCanvas,-210,-205,420,410)
}
// Work in local screen units. Only the top lip follows the contour, not the axis of gravity.
function farY(p,x,h,sgn=1){
  let hi=h*1.6+20,lo=0
  for(let j=0;j<14;j++){
    const v=(hi+lo)*.5
    if(probe.isPointInPath(p,x,v*sgn))lo=v
    else hi=v
  }
  return sgn*lo
}
function hang(p,w,h,u,len,r,lag){
  const x=w*u,y=farY(p,x,h),lip=[]
  for(let j=-8;j<=8;j++)lip.push(farY(p,x+j*r*.18,h)-y-2)
  return [x,y,len,r,lag,lip]
}
function syrup(c,[x,y,len,r,lag,lip],time,m=null,pale=false){
  const t=clamp((time-lag)/365)
  if(!t)return
  const grow=ease(t)+.27*Math.sin(t*TAU*1.6)*Math.sin(t*Math.PI)
  const z=r/8*(1-.08*Math.sin(t*TAU)),h=len*grow/24
  const dx=m?-m.c/m.a:0
  // One open stroke, from the left shoulder to the right. Only the fill follows the rim back.
  const rim=j=>lip[j]+2-3*h
  const p=new Path2D(),mouth=new Path2D()
  function trace(d){
    d.moveTo(-r*1.44,rim(0))
    d.quadraticCurveTo(-3*z,rim(5)+h,-5*z+dx*9*h,9*h)
    d.bezierCurveTo(-5*z+dx*12*h,12*h,-8*z+dx*14*h,14*h,-7*z+dx*18*h,18*h)
    d.bezierCurveTo(-6*z+dx*26*h,26*h,6*z+dx*26*h,26*h,7*z+dx*18*h,18*h)
    d.bezierCurveTo(8*z+dx*13*h,13*h,4*z+dx*12*h,12*h,4*z+dx*7*h,7*h)
    d.quadraticCurveTo(3*z,rim(11)+h,r*1.44,rim(16))
  }
  trace(p);trace(mouth)
  for(let j=15;j>=0;j--)mouth.lineTo((j-8)*r*.18,rim(j))
  mouth.closePath()
  c.save();c.translate(x,y);c.globalAlpha*=smooth(t*4)
  paint(c,mouth,pale?'#e78aa2':'#d75077')
  paint(c,p,null,'#46162f',Math.min(2,1.95*z))
  c.clip(mouth);c.transform(1,0,dx,1,0,0);c.scale(z,h)
  pen(c,'M-3 14Q-5 19 -2 20',matte?'#ffe6db94':'#ffd6e5',2)
  if(!matte)spot(c,2,21,1,'#fff1ef')
  c.restore()
}
function offsetOn(p,w,h,a){
  return border(p,Math.atan2(h*Math.sin(a),w*Math.cos(a)))
}

function charms(p,w,h,seed,maxR=18,aux=true){
  const r=random(seed*13+84)
  const place=(a,size,angle,open=false)=>{
    const [x,y]=offsetOn(p,w,h,a)
    const k=1+(r()-.42)*4/Math.hypot(x,y)
    return {x:x*k,y:y*k,size,angle:angle+.42*(r()-.5),open,bend:2*r()-1}
  }
  const main=place(-.24-r()*.99,maxR*(.86+.14*r()),.23)
  const small=place(Math.PI-.3-r()*.95,maxR*(.46+.2*r()),-.62,r()>.45)
  const used=[main,small]
  const bias=vertical?(main.y+small.y)/h:(main.x+small.x)/w
  if(aux&&(Math.abs(bias)>.235||r()<.24)){
    const lower=bias<0
    const third=place(lower?.31+.48*r():-Math.PI+.34+.56*r(),maxR*(.38+.13*r()),lower?-.25:.28,r()<.38)
    if(used.every(d=>Math.hypot(d.x-third.x,d.y-third.y)>(d.size+third.size)*1.48))used.push(third)
  }
  return used
}
function rimManga(c,baseX,x,y,r,angle,fill,edge,open=false,bend=0){
  c.save();c.translate(x,y);c.scale(heartSign(baseX+x,angle,bend),1)
  manga(c,0,0,r,angle,fill,edge,open,bend)
  c.restore()
}
function measureRim(p){
  const pts=samples.get(p),n=pts.length
  const lengths=[0]
  pts.forEach(([x,y],j)=>{
    const [a,b]=pts[(j+1)%n]
    lengths.push(lengths[j]+Math.hypot(x-a,y-b))
  })
  return {pts,n,lengths,L:lengths[n]}
}
function ridges(p,seed,kind,k,linked,icons){
  const {pts,n,lengths,L}=measureRim(p),r=random(seed+773)
  const count=Math.round(L/(kind===4?41:kind===7?30:34)),step=L/count
  const spikes=Array.from({length:count},(_,j)=>{
    const s=step*(j+.13+.68*r())
    const idx=lengths.findIndex(a=>a>=s)-1
    const [x,y]=pts[idx]
    const linkSide=linked&&(k?-1:1)*(vertical?(-x*1.65+y):(.95*x+y))>58
    const heart=icons.some(d=>Math.hypot(x-d.x,y-d.y)<d.size*1.26)
    const block=linkSide||heart||speech&&(g.tailRight?x>0:x<0)&&Math.abs(y)<26||kind===4&&y>0&&Math.abs(x)<40
    return {s:lengths[idx],a:step*(.27+.14*r()),b:step*(.25+.15*r()),rise:block?0:(9+21*r())*(k?.75:1)*(Math.abs(y)>112?.64:1),phase:r()*TAU}
  })
  const weights=pts.map(([x,y],j)=>{
    let best=0,phase=0
    for(const sp of spikes){
      const dist=((lengths[j]-sp.s+L*1.5)%L)-L*.5
      const f=Math.max(0,1-Math.abs(dist)/(dist<0?sp.a:sp.b))
      const z=f**1.85*sp.rise
      if(z>best){best=z;phase=sp.phase}
    }
    return [x,y,best/Math.hypot(x,y),phase]
  })
  return function(t,beat,shake){
    const path=new Path2D()
    for(let j=0;j<n;j++){
      const [x,y,w,phase]=weights[j]
      const push=!w?0:kind===4?.13+.98*beat:kind===7?
        .24+.83*Math.exp(-(((t-143-22*Math.sin(phase))/94)**2))+.31*beat:
        .22+shake*(.6+.29*Math.sin(t*.038+phase))
      const s=1+w*push
      if(j===0)path.moveTo(x*s,y*s);else path.lineTo(x*s,y*s)
    }
    path.closePath()
    return path
  }
}
function pulsePosition(p,w,h){
  if(!vertical)return [0,h*.83,Math.min(1.12,w/92)]
  let scale=Math.min(1,w/65)
  // Place the whole trace, including its tips, under the text in the lower lobe.
  for(let j=0;j<8;j++,scale*=.93){
    for(let y=h*.79;y>h*.635;y-=2){
      let ok=true
      for(let x=-50;x<=50;x+=5)if(!probe.isPointInPath(p,x*scale,y+4)){ok=false;break}
      if(ok)return [0,y,scale]
    }
  }
  return [0,h*.675,.52]
}
function heartbeatInk(c,loc,beat,outer,line){
  const [x,y,s]=loc
  c.save();c.translate(x,y);c.scale(s,s*(1+beat*.22))
  const wire='M-49 0H-37L-32 -5L-27 5L-22 -17L-17 9L-12 0H-7C-15 -13 -3 -16 2 -8C13 -24 23 -11 3 4Q7 -3 15 0H21L25 -6L30 3L34 0H47'
  c.shadowColor='#ff443b'
  c.shadowBlur=18*beat
  pen(c,wire,outer,7.6)
  pen(c,wire,line,3.2+.7*beat)
  if(beat>.01){
    c.globalAlpha*=beat*.95
    pen(c,wire,'#ffe5c5',1.64)
  }
  c.restore()
}
function dryTear(c,x,y,size,turn){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(size,size)
  paint(c,new Path2D('M0 -16C-2 -9 -10 -1 -8 5C-6 14 7 13 8 5C9 -2 2 -10 0 -16Z'),'#82b3c3','#37435c',2.2)
  pen(c,'M-6 7l6 -4m-3 7l7 -5','#42577477',1.5);c.restore()
}

const fragments=[
  new Path2D('M-1 -7C-12 -22 -29 -3 -3 15L-8 4L-2 0L-6 -5Z'),
  new Path2D('M2 -7C15 -22 29 -3 1 16L-3 6L3 1L-1 -5Z')
]
function splitHeart(c,beat,t,fill){
  c.save()
  c.shadowColor='#ff443b'
  c.shadowBlur=18*beat
  c.rotate(.13)
  for(let j=0;j<2;j++){
    const side=j?1:-1
    c.save()
    c.translate(side*beat*5,side*beat*1.5*Math.sin(94*t))
    c.rotate(side*beat*.16+beat*.08*Math.sin(87*t))
    paint(c,fragments[j],fill,'#1c101a',6)
    paint(c,fragments[j],null,'#ffbc98',1.6)
    if(!matte&&!j)pen(c,'M-13 -4Q-13 -7 -10 -7','#ffdfbd',2.3)
    c.restore()
  }
  c.restore()
}
// Cache short arcs from the finished outline, including any extra lobes.
// Slide off sharp corners where a single normal would cut across the turn.
function echoLines(p,k){
  const {pts,n,lengths,L}=measureRim(p),marks=[]
  const count=i===5?13:10,step=L/count
  for(let j=0;j<count;j++){
    const span=Math.min(step*.53,(k?12:16)*(i===5?1+.22*Math.sin(j*2.41):1))
    for(const shift of [0,.18,-.18]){
      const start=(j+.5+shift)*step-span/2
      const a=lengths.findIndex(v=>v>=start),b=lengths.findIndex(v=>v>=start+span)
      const [x,y]=pts[a],[X,Y]=pts[b%n],d=Math.hypot(X-x,Y-y)
      if(speech&&(g.tailRight?x>0:x<0)&&Math.abs(y)<28)break
      if(d<1||d<.965*(lengths[b]-lengths[a]))continue
      const path=new Path2D()
      path.moveTo(x,y)
      for(let m=a+1;m<=b;m++)path.lineTo(...pts[m%n])
      marks.push({path,nx:(Y-y)/d,ny:(x-X)/d,phase:2.41*j})
      break
    }
  }
  return marks
}

function pendants(p,w,h,kind){
  const positions={
    milk:vertical?[-.26,.31]:[-.32,-.158,.46],
    tip:[0,.51], melt:vertical?[-.21,.24]:[-.24,.13,.45],
    gauge:vertical?[-.31,.08,.48]:[-.63,-.22,-.061,.49],
    mist:vertical?[-.19,.37]:[-.45,-.24,.03,.38],
    breach:vertical?[-.28,.31]:[-.47,-.28,.018,.31,.52],
    nectar:vertical?[-.185,.206]:[-.45,-.23,.03,.34,.53]
  }[kind]
  const big=kind==='gauge'?1:positions.length>3?2:0
  if(kind==='tip')return [[0,h-6,31,9,30],hang(p,w,h,.61,13,5,158)]
  return positions.map((u,j)=>hang(p,w,h,u,j===big?(kind==='milk'?23:27):11+(j*7%9),j===big?8:4.5+.5*(j%3),j===big?20:68+j*35))
}

  const [,def,borderColor,,,,letterColor]=styles[i]
  const outer=g.input.edge??borderColor,ink=g.input.ink??letterColor
  const dry=[
    ['#ffe2df','#d85271','#cc3f64'],['#ffe8e6','#e06289','#d9366a'],
    ['#3e1e31','#ef91a5','#d44a74'],['#65234f','#f39bc8','#f15a98'],
    ['#361420','#eb7567','#de4845'],['#f5dfee','#be7da7','#ac5b90'],
    ['#ffdfcd','#d56d77','#d64d69'],['#ffe5db','#da4866','#cb244f'],
    ['#ffedef','#cd7b95','#bd4066']
  ][i]
  const [basePaper,lip,berry]=dry, paper=g.input.fill??basePaper
  const raised=i===3||i===4||i===7
  const id=g.cryIndex<0?def:g.cryIndex, soft=id>=3
  const seed=seedValue*1871+i*317, rand=random(seed)
  const link=!!secondRows, slim=i===8
  const {w:width,h:height}=g
  const second=[g.joinX,g.joinY]
  const bx=link?width+Math.abs(second[0])/2:width,by=link?height+Math.abs(second[1])/2:height
  function unit(k){
    const phrases=k?secondRows:rows
    const w=width,h=height
    const p=comicOutline(id,w,h,seed+91*k,vertical,g.cryIndex===4)
    const x=link?(k-.5)*second[0]:0,y=link?(k-.5)*second[1]:0
    const at=theta=>border(p,theta)
    const bottom=i===1?Array.from({length:21},(_,n)=>{
      const [u,v]=at((n+10)*TAU/80)
      return {u,v}
    }).sort((a,b)=>b.v-a.v)[0]:null
    const trace=i===4?pulsePosition(p,w,h):null
    const space=trace?2*(trace[1]-25*trace[2]+6):Infinity
    const along=Math.min(1.38*Math.max(w,h),vertical?space:Infinity)
    const across=Math.min(1.23*Math.min(w,h),vertical?Infinity:space)
    const fn=fitInk(p,phrases,fontFor(phrases,across,along,g.font))
    const mitre=at(-.79),top=at(-1.73),left=at(-2.58)
    const mist=[0,1,2,6,7].includes(i)
    const splashes=Array.from({length:26},(_,j)=>{
      const theta=(j+(rand()-.5)*.7)*TAU/26
      // Preserve the seeded stream for the second panel, even without spray.
      const [x,y]=mist?at(theta):[0,0]
      return {theta,x,y,size:2+rand()*5,gap:15+rand()*47,offset:rand()*190,skew:rand()-.5}
    })
    const drops=[0,2,6].includes(i)?pendants(p,w,h,i===2?'breach':i===0?'mist':'nectar'):[]
    if(!mist)splashes.length=0
    const gems=mist?charms(p,w,h,seed+91*k,(i===1||i===7?23:18)*(k?.76:1),!link):[]
    const flakes=Array.from({length:66},()=>[rand()*w*2-w,rand()*h*2-h,rand()*2.4+.3])
    const lowerLeft=offsetOn(p,w,h,2.31)
    const echoes=i===5||i===8?echoLines(p,k):null
    const sharp=raised?ridges(p,seed+91*k,i,k,link,i===7?gems:[mitre,lowerLeft].map(([x,y],j)=>({x,y,size:j?14:22}))):null
    return {p,w,h,x,y,fn,phrases,splashes,mitre,top,left,drops,gems,flakes,bottom,k,trace,sharp,lowerLeft,echoes,spiralAt:i===5?at(2.37):null}
  }
  const one=unit(0),two=link?unit(1):null
  const tail=new Path2D()
  // Reverse traversal as well as X so the tail and body keep the same winding.
  const tx=g.tailRight?one.w:-one.w,ty=g.tip
  const start=g.tailRight?g.upper:g.lower,end=g.tailRight?g.lower:g.upper
  const dir=g.tailRight?1:-1
  tail.moveTo(tx*.56,start-dir*3)
  tail.quadraticCurveTo(tx+g.curve,start,tx+dir*g.length,ty)
  tail.quadraticCurveTo(tx-g.curve,end,tx*.56,end+dir*3);tail.closePath()
  const lag=g.joinDelay??445
  const stroke=(c,p,col,w)=>paint(c,p,null,col,w)
  const sin=Math.sin,cos=Math.cos
  const bell=(ms,at,b)=>Math.exp(-(((ms-at)/b)**2))
  function transform(u,ms){
    const t=ms-u.k*lag
    const q=clamp(t/g.duration),push=sin(q*Math.PI)*(.7-q)*.23
    const phase=clamp(t/1190),last=smooth((1-phase)*6)
    const peak=(when,width)=>bell(phase,when,width)*last
    const breath=i===8?peak(.21,.096)+.67*peak(.64,.107):0
    const beat=i===4?peak(.19,.033)+.55*peak(.32,.032)+.69*peak(.79,.044)+.26*peak(.89,.028):
      bell(t,137,44)+.79*bell(t,294,39)+.46*bell(t,683,58)
    const shake=i===3?(.08+bell(t,260,148)+.6*bell(t,693,110)):i===4?beat:.08*beat
    const grow=.08+.92*ease(q*1.52)+.095*sin(q*Math.PI)-.055*sin(q*TAU)
    const dip=i===6?sin(t*.008)*4:i===5?sin(t*.006)*2:0
    const sx=grow*(1+push+beat*(i===4?.055:0)+.036*breath)
    const sy=grow*(1-push+dip*.008+beat*(i===4?.084:0)+.105*breath)
    const angle=(i===4?-.075:i===1?.055:i===8?.074:-.035)+.04*(1-q)+shake*.046*cos(t*.101)
    const matrix=new DOMMatrix().translate(u.x+shake*sin(t*.176)*6,u.y+dip+shake*cos(t*.109)*3+(slim?11*(1-ease(phase/.29))-6*breath:(1-q)*(soft?-16:8))).rotate(angle*180/Math.PI).scale(sx,sy)
    return {...u,t,beat,breath,phase,shake,q,matrix,p:u.sharp?u.sharp(t,beat,shake):u.p}
  }
  function bridge(p,A,B){
    const dx=B.matrix.e-A.matrix.e,dy=B.matrix.f-A.matrix.f
    const m=new DOMMatrix().translate(A.matrix.e,A.matrix.f).rotate(Math.atan2(dy,dx)*180/Math.PI)
    const d=Math.hypot(dx,dy),z=Math.min(1,B.q*2.5)
    const band=new Path2D()
    const a=22*z,b=11*z
    band.moveTo(0,-a);band.bezierCurveTo(.43*d,-a,.56*d,-b,d,-b)
    band.lineTo(d,b);band.bezierCurveTo(.56*d,b,.43*d,a,0,a);band.closePath()
    p.addPath(band,m)
  }
  function drawEchoes(c,u){
    if(!u.echoes)return
    c.save()
    const {a,b,c:cc,d,e,f}=u.matrix
    c.transform(a,b,cc,d,e,f)
    c.globalAlpha*=smooth((u.q-.5)*2)
    for(const mark of u.echoes){
      const wave=sin(u.t*.053+mark.phase)*smooth((1-u.phase)*4)
      const gap=i===5?11.5+2.3*wave:9-3*u.breath+(1.1+1.6*u.breath)*wave
      c.save();c.translate(mark.nx*gap,mark.ny*gap)
      if(i===5)stroke(c,mark.path,'#fffdefad',2)
      else{
        stroke(c,mark.path,'#712e50aa',3.8)
        stroke(c,mark.path,'#fff1ed',1.9)
      }
      c.restore()
    }
    c.restore()
  }
  function base(c,P,A,B){
    const {t,shake,beat}=A
    c.save()
    const H=by
    if(i===3||i===5){
      for(const dir of [-1,1]){
        c.save();c.translate((4+shake*7)*dir,dir*(-3-shake*2))
        c.globalAlpha*=matte?.32:.58
        if(!g.light)c.filter='blur('+(i===3?1+6*shake:9)+'px)'
        else c.globalAlpha*=.55
        paint(c,P,i===5?'#e4bdeb':null,matte?(dir===1?berry:lip):dir===1?(i===3?'#fc418e':'#bd6aa6'):(i===3?'#d76cfe':'#5fede7'),5)
        c.restore()
      }
    }
    // Paint the union over the marks to hide inner arcs at joins and the tail.
    drawEchoes(c,A)
    if(B)drawEchoes(c,B)
    c.shadowColor=g.light?'transparent':i===4&&!matte?'#ec2c35a8':'#19092088'
    c.shadowBlur=matte?5:i===4?10+22*beat:10;c.shadowOffsetY=matte?4:7
    stroke(c,P,outer,slim?9:raised?11:13)
    c.shadowColor='transparent';c.shadowOffsetY=0
    stroke(c,P,lip,slim?5:raised?6:7.5)
    const wash=paper
    c.fillStyle=wash;c.fill(P)
    c.save();c.clip(P)
    if(matte||[1,7,8].includes(i)){
      const screen=i===1?berry+'69':i===7?berry+'47':i===8?berry+'34':null
      tones(c,bx,H,screen,matte)
    }
    if([0,1,2,6].includes(i)){
      const h=H*(i===2?.59+.2*Math.cos(t*.007):i===6?.68:.83)
      if(i===2){
        for(let j=-180;j<190;j+=10){
          c.fillStyle=matte?'#e89ab511':'#ff86981c';c.fillRect(j,-200,(j+200)%7+2,410)
        }
      }
      const wave=new Path2D()
      for(let x=-240;x<=240;x+=4){
        const y=h+sin(x/17+t*.006)*4+cos(x/7-t*.004)*1.3+sin(x/54+t*.004)*6
        if(x===-240)wave.moveTo(x,y);else wave.lineTo(x,y)
      }
      wave.lineTo(240,228);wave.lineTo(-240,228);wave.closePath()
      paint(c,wave,berry,matte?'#ef9ca8':'#ffd9ea',matte?1.7:2.3)
      c.save();c.clip(wave)
      for(let x=-235;x<235;x+=11)pen(c,'M'+x+' 204l53 -175','#74163941',3)
      c.restore()
    }

    if(i===5||i===3){
      for(const [x,y,r] of one.flakes){
        spot(c,x+12*sin(y+t*.004),y,r,i===3?'#ffdeee68':'#98599a32')
      }
    }
    if(i===4){
      for(let j=-200;j<210;j+=6){
        const len=16+sin(j)*9+cos(2*j)*8
        pen(c,'M'+j+' '+(H+3)+'l9 -'+len,i===4?'#ff58597a':'#ff92bd52',3)
      }
    }
    // A clipped inner edge would cut across a joined balloon. Keep the ink outside the union.
    c.restore()
    c.restore()
  }
  function outward(c,A,B){
    const {t,w,h,shake,beat,breath,phase}=A
    const inverse=B?.matrix.inverse()
    const exterior=(x,y)=>{
      if(!B)return true
      const v=A.matrix.transformPoint({x,y}),l=inverse.transformPoint(v)
      return !probe.isPointInPath(B.p,l.x,l.y)
    }
    c.save();c.transform(A.matrix.a,A.matrix.b,A.matrix.c,A.matrix.d,A.matrix.e,A.matrix.f)
    c.globalAlpha*=smooth(A.q*1.6)
    const flourish=(where,f)=>{const [x,y]=where;if(exterior(x,y)){c.save();c.translate(x,y);f();c.restore()}}
    for(const [j,p] of A.splashes.entries()){
      const {x,y,size,gap,theta:a,offset,skew}=p
      const u=clamp((t-offset-65)/(i===1?880:600)),fade=1-smooth((u-.48)*2)
      if(!u||fade<=0||!exterior(x,y))continue
      if(i===0||i===2||i===6){
        if(i===6&&j%4)continue
        const d=gap*(.36+ease(u)*.76),r=size*fade*(i===6?.65:1)
        if(!u||r<=.07)continue
        c.save();c.translate(x+d*cos(a),y+d*sin(a)+u*u*42)
        // Positive local Y is the heavy, round end. Follow the radial burst with a downward bias.
        c.rotate(Math.atan2(d*sin(a)+u*u*42,d*cos(a))-Math.PI/2+u*skew*.45)
        c.scale(r/7,r/7*(1.9-u))
        paint(c,new Path2D('M0 -12C-1 -6 -8 2 -6 6C-2 15 9 9 6 2Q5 0 0 -12Z'),berry,outer,2.1)
        if(!matte)pen(c,'M-3 1Q-5 6 -2 7','#fff4da',1.8)
        c.restore()
      }
      if([1,7].includes(i)&&j%(i===1?2:3)===0&&u>0&&fade>.02){
        const d=gap*ease(u)*(i===7?1.33:.86)
        const X=x+d*cos(a),Y=y+d*sin(a)-u*23
        const r=(5+size)*fade*(1+.33*sin(u*Math.PI))
        {
          const v=flight(X,skew,u)
          c.save();c.translate(X,Y);c.scale(v.mirror,1)
          manga(c,0,0,Math.min(21,r),v.angle,berry,outer,j%4===0,v.bend)
          c.restore()
        }
      }
    }
    if([0,2,6].includes(i))for(const [j,d] of A.drops.entries()){
      if(!exterior(d[0],d[1])||j===3&&i===0)continue
      syrup(c,d,t-40+Math.sin(t/170+j)*36,A.matrix,i===6)
    }
    if([0,1,2,6,7].includes(i)){
      for(const [j,d] of A.gems.entries()){
        if(!exterior(d.x,d.y))continue
        c.save();c.translate(d.x,d.y);c.scale(heartSign(d.x,d.angle,d.bend),1)
        const size=d.size*(1+.085*beat)
        if(i===7&&!j){
          for(const side of [-1,1]){
            c.save();c.translate(side*(2+beat*6),0);c.rotate(d.angle+side*.12)
            c.beginPath();c.moveTo(0,-35);c.lineTo(-3,-6);c.lineTo(4,1);c.lineTo(-4,7);c.lineTo(-7,34);c.lineTo(side*55,34);c.lineTo(side*55,-35);c.clip()
            manga(c,0,0,size,0,berry,outer,false,d.bend);c.restore()
          }
        }else manga(c,0,0,size,d.angle,berry,outer,d.open,d.bend)

        c.restore()
      }
    }
    if(i===1){
      flourish(A.top,()=>{rimManga(c,A.top[0],-9,-6,13,-.47,'#ec7996');rimManga(c,A.top[0],10,-4,10,.28,berry,outer,true)})
      flourish([A.bottom.u,A.bottom.v],()=>{rimManga(c,A.bottom.u,3,0,19,.06,berry);rimManga(c,A.bottom.u,26,-3,8,.6,'#ff97ba')})
    }
    if(i===2){
      flourish(A.left,()=>{for(let j=0;j<3;j++)pen(c,'M'+(j*7-9)+' 7l4 -15','#ffdfeb',3.5)})
    }
    if(i===3){
      const size=A.k?.76:1
      flourish(A.mitre,()=>{
        c.scale(size,size)
        const pulse=1+shake*.16
        rimManga(c,A.mitre[0],0,-2,21*pulse,.22+shake*.08,berry,'#370e32',false,.37)
        rimManga(c,A.mitre[0],19,12-3*beat,8,-.08,matte?'#ffb8d7':'#ffe1fc',outer,true,-.53)
      })
      flourish(A.lowerLeft,()=>{
        c.scale(size,size)
        rimManga(c,A.lowerLeft[0],-1,-2,13+2*shake,-.68,lip,outer,false,.12)
      })
    }
    if(i===5){
      flourish(A.mitre,()=>{spiral(c,0,0,14,1)})
      flourish(A.spiralAt,()=>spiral(c,0,0,12,-1))
    }
    if(i===4){
      if(exterior(A.trace[0],A.trace[1]))heartbeatInk(c,A.trace,beat,outer,matte?'#ff7769':'#ff655e')
      flourish(A.mitre,()=>{
        const size=A.k?.82:1.14
        c.scale(size,size)
        splitHeart(c,beat,phase,matte?'#e45451':'#ff374d')
      })
      flourish(A.lowerLeft,()=>{
        c.shadowColor='#ff443b';c.shadowBlur=18*beat
        rimManga(c,A.lowerLeft[0],0,0,(A.k?10:14)*(1+.13*beat),-.74,matte?'#d85052':'#fd4a56','#1c101a',false,.37)
      })
      flourish(A.left,()=>pen(c,'M-12 -14L-3 1 6 -3 16 10 11 -1 15 -6','#240a1b',3))
    }
    if(i===8){
      flourish(A.top,()=>{
        c.translate(0,-5*breath)
        for(let j=0;j<5;j++)pen(c,'M'+j*6+' 4l4 -12','#d44a6c',2)
      })
      flourish(A.mitre,()=>{
        c.translate(0,-5*breath)
        manga(c,1,1,13,.15,'#ffdae4',outer,true)
      })
      flourish(A.lowerLeft,()=>{
        const size=A.k?.78:1
        c.translate(0,-5*breath)
        c.scale(size,size)
        const tear=dryTear
        tear(c,-4,1,1.12,.26)
        tear(c,-21,10,.62,.57)
      })
    }
    c.restore()
  }
  // Transparent skins and opaque text are composited separately at the same time.
  let frameTime,first,secondPanel
  // Only the offset of the hazy ink changes. Filter a whole line group once
  // instead of filtering every vertical glyph separately on every frame.
  function softInk(c,u){
    const W=Math.ceil(u.w+36),H=Math.ceil(u.h+36)
    if(!u.haze){
      const mask=surface(W*2,H*2),blur=surface(W*2,H*2)
      mask.translate(W,H)
      write(mask,u.phrases,u.fn,i===5?'#b25a9e':'#ff539b',vertical,GAME_FONT)
      blur.filter='blur('+(i===5?5:3)+'px)'
      blur.drawImage(mask.canvas,0,0)
      u.haze=blur.canvas
    }
    c.drawImage(u.haze,-W,-H)
  }
  function draw(c,t,skin,alpha){
    c.save();c.lineCap='round';c.lineJoin='round'
    if(frameTime!==t){
      frameTime=t
      first=transform(one,t)
      secondPanel=two&&t>lag?transform(two,t):null
    }
    const A=first,B=secondPanel
    c.globalAlpha*=smooth(A.q*2)
    if(skin){
      const P=new Path2D();P.addPath(A.p,A.matrix)
      if(g.tail&&(!g.tailSecond||B))P.addPath(tail,g.tailSecond?B.matrix:A.matrix)
      if(B){bridge(P,A,B);P.addPath(B.p,B.matrix)}
      base(c,P,A,B)
    }
    for(const u of B?[A,B]:[A]){
      if(skin)outward(c,u,u===A?B:A)
      if(!alpha)continue
      const {a,b,c:cc,d,e,f}=u.matrix
      c.save();c.transform(a,b,cc,d,e,f)
      c.translate(g.textX,g.textY)
      c.globalAlpha*=alpha*smooth((u.q-.17)*2.8)
      if((i===3||i===5)&&!g.light){
        c.save();c.translate(i===5?-3:6*u.shake,3)
        c.globalAlpha*=.54
        if(g.automatic)softInk(c,u.k?two:one)
        else{
          c.filter='blur('+(i===5?5:3)+'px)'
          write(c,u.phrases,u.fn,i===5?'#b25a9e':'#ff539b',vertical,GAME_FONT)
        }
        c.restore()
      }
      if(i===4)c.translate(0,-6)
      write(c,u.phrases,u.fn,ink,vertical,GAME_FONT,!soft)
      c.restore()
    }
    c.restore()
  }
  return {draw,font:one.fn,paper,outer,lip}
}
