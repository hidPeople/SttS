export function curve(mode,a,b){
  const t=mode==='hall'?.25:.43;
  const dx=mode==='hall'?0:(b.x-a.x)*t,dy=mode==='hall'?(b.y-a.y)*.68:0;
  return [a,{x:a.x+dx,y:a.y+dy},{x:b.x-dx,y:b.y-dy*.5},b];
}
export function along([a,b,c,d],t){
  const s=1-t, value=k=>a[k]*s**3+3*b[k]*s*s*t+3*c[k]*s*t*t+d[k]*t**3;
  return {x:value('x'),y:value('y')};
}
