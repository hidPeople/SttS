import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const source = readFileSync('src/ui/crayonMaterial.ts', 'utf8');
const {outputText} = ts.transpileModule(source, {
  compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS}
});
const asset = path => path.endsWith('/renderResolution') ? {renderScale:1} : ({default: path.endsWith('.json')
  ? JSON.parse(readFileSync('assets/ui/crayon-strokes.json', 'utf8')) : path});
const paper = {width:648, height:648};
const coverage = {};
const scene = {textures:{get:key=>({getSourceImage:()=>{
  if (key === 'shared-menu-paper') return paper;
  assert.equal(key,'shared-crayon-coverage');
  return coverage;
}})}};

function setup(w,h) {
  const draws = [];
  function canvas(width,height) {
    const stack = [];
    const ctx = {
      globalAlpha:1, globalCompositeOperation:'source-over',
      save(){ stack.push([this.globalAlpha,this.globalCompositeOperation]); },
      restore(){ [this.globalAlpha,this.globalCompositeOperation] = stack.pop(); },
      fillRect(x,y,w,h){
        if(this.globalCompositeOperation==='source-over' && this.globalAlpha===1 && x===0 && y===0 && w===this.canvas.width && h===this.canvas.height)
          this.canvas.opaque=true;
      }, clearRect(){}, scale(){},
      drawImage(image,...args){ draws.push({image,args,ctx,op:this.globalCompositeOperation,alpha:this.globalAlpha}); },
    };
    ctx.canvas = {width,height,getContext:()=>ctx};
    return ctx.canvas;
  }
  const document = {createElement:()=>canvas(0,0)};
  const api = new Function('exports','require','document',outputText+';return exports;')({},asset,document);
  return {draws,ctx:canvas(w,h).getContext(),...api};
}

test('energy, labels, buttons and panels apply one continuous grain after all strokes',()=>{
  for(const [w,h,surface] of [[132,96],[1070,33],[380,220],[208,34,'label'],[320,52,'button'],[1160,116,'panel']]){
    const {draws,ctx,crayonArtwork,drawCrayon} = setup(w,h);
    const art = crayonArtwork(w,h,surface);
    drawCrayon(scene,ctx,art,0x182230);
    assert.ok(art.strokes.length>1);
    assert.equal(draws.length,art.strokes.length+1);
    assert.ok(draws.slice(0,-1).every(d=>d.image===coverage));
    const grain = draws.at(-1);
    assert.equal(grain.image,paper);
    assert.equal(grain.op,'source-atop');
    assert.deepEqual(grain.args.slice(4),[0,0,w,h]);
    assert.ok(Math.abs(grain.args[2]/grain.args[3]-w/h)<1e-8);
    draws.length=0;
    drawCrayon(scene,ctx,crayonArtwork(w,h,surface,art.paperOrigin),0x63e68a);
    assert.deepEqual(draws.at(-1).args,grain.args);
  }
});

test('button repaint prepares fresh strokes once and retains them throughout the sweep',()=>{
  const {draws,ctx,paintCanvas,crayonArtwork,prepareButtonPaint} = setup(320,52);
  const base=paintCanvas(320,52);
  const old=crayonArtwork(320,52,'button');
  const sweep=prepareButtonPaint(scene,base,old,0x344860);
  assert.notEqual(sweep.art.strokes,old.strokes);
  assert.equal(sweep.art.surface,'button');
  const pigment=draws.find(d=>d.ctx.canvas===sweep.ink && d.op==='source-in').image;
  assert.ok(pigment.opaque,'the brush supplies the only alpha mask, including at the edges');
  assert.equal(draws.filter(d=>d.image===paper).length,1);
  draws.length=0;
  sweep.paint(ctx,0);
  assert.equal(draws[0].image,base);
  const first = sweep.paint(ctx,.25);
  assert.ok(first > 0);
  assert.equal(sweep.paint(ctx,.25), first);
  assert.ok(sweep.paint(ctx,.75) > first);
  assert.equal(draws.filter(d=>d.image===pigment && d.op==='source-in').length,3);
  assert.ok(!draws.some(d=>d.image===sweep.ink),'intermediate frames never mask the finished translucent edges again');
  assert.ok(!draws.some(d=>d.image===paper));
  sweep.paint(ctx,1);
  assert.equal(draws.at(-1).image,sweep.ink);
});

test('the wipe erases with coverage only and applies paper only to incoming strokes',()=>{
  const {draws,ctx,crayonArtwork,drawCrayon} = setup(132,96);
  const art = crayonArtwork(132,96);
  ctx.globalCompositeOperation='destination-out';
  drawCrayon(scene,ctx,art,0,.5);
  assert.ok(draws.length>0 && draws.every(d=>d.image===coverage));
  ctx.globalCompositeOperation='source-over';
  draws.length=0;
  drawCrayon(scene,ctx,art,0,.5);
  const grains=draws.filter(d=>d.image===paper);
  assert.equal(grains.length,1);
  assert.notEqual(grains[0].ctx,ctx);
  assert.equal(draws.at(-1).image,grains[0].ctx.canvas);
});

