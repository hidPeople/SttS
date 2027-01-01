// The neutral face is printed on the head. Only cover the eyes or lips
// during a gesture, independently of the expression used by a trap.
export const faceSpace='scale(1.82) translate(-178 -268)';
export const nearEye='M155 195Q175 182 197 188L217 201L215 228Q192 234 164 225Z';
export const farEye='M239 197L268 192L272 217L258 228L237 225Z';
export const lips='M211 231L251 235L243 261Q212 278 211 231Z';
export const normalFace=`<g data-normal-face="" transform="${faceSpace}" fill="#ffcfb4">
  <g opacity="0">
    <path d="${nearEye} ${farEye}"/>
    <path d="M161 209Q183 225 207 208M241 208Q255 218 269 207" stroke="#391731" stroke-width="5" stroke-linecap="round" fill="none"/>
  </g>
  <g opacity="0">
    <path d="${lips}"/>
    <path d="M218 249Q226 252 234 248" fill="none" stroke="#552039" stroke-width="3" stroke-linecap="round"/>
  </g>
</g>`;

// Use elapsed time rather than the repeating step / breathing phase. The
// closed portion spans an idle tick even when the map runs at 12.5 fps.
const blinks=[1040,4220,6810,11090,11370,14900];
const pulse=(t,rise,hold,end)=>Math.max(0,Math.min(1,t/rise,(end-t)/(end-hold)));
export function normalFaceAt(time,waiting){
  const t=time%17900;
  let blink=0;
  for(const at of blinks)if(t>=at&&t<at+186)blink=pulse(t-at,46,129,186);
  const m=time%14100;
  return {blink,closed:waiting?pulse(m-2480,175,1510,1760)+pulse(m-8980,220,960,1150):0};
}

export function bindNormalFace(actor){
  const group=actor.querySelector?.('[data-normal-face]');
  if(!group)return ()=>{};
  const [eyes,mouth]=group.children;
  let lastBlink,lastClosed;
  return (time,waiting=false,visible=true,override)=>{
    const {blink,closed}=visible?(override??normalFaceAt(time,waiting)):{blink:0,closed:0};
    if(blink!==lastBlink)eyes.setAttribute('opacity',lastBlink=blink);
    if(closed!==lastClosed)mouth.setAttribute('opacity',lastClosed=closed);
  };
}
