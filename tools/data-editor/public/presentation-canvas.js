export const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;};
export const button=(label,fn)=>{const b=el('button',label);b.onclick=fn;return b;};
export const picture=path=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>resolve(image);image.onerror=()=>resolve(null);
    image.src='/asset?name='+encodeURIComponent(path);
});
export const mix=(a,b,t)=>a+(b-a)*t;
export function box(ctx,x,y,w,h,fill,r=8){
    ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
export function text(ctx,label,x,y,size=24,color='white',bold=false){
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=(bold?'bold ':'')+size+'px sans-serif';ctx.fillText(label,x,y);
}
