import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { accepts, positionAt } from '../src/models/reactionPlacement.mjs';

const {placement:config}=JSON.parse(readFileSync('src/data/reactionPlacement.json','utf8'));
// Exercise the live scheduler without a WebGL context. Only the painter is
// substituted; both portrait guards and the placement search are real.
const result=await build({entryPoints:['src/ui/automaticReactions.ts'],bundle:true,write:false,format:'esm',
  plugins:[{name:'test-painter',setup(build){
    build.onLoad({filter:/reactionArt\.ts$/},()=>({contents:`
      export const reactionLayers=()=>()=>{};
      export function reactionPainter(ctx,images,bubble,speech,text,font,lead,width,layer,shape,view,ui,seed,format){
        const v=format.vertical;
        return {wait:lead,exitMs:145,geometry:{x:0,y:0,w:v?45:90,h:v?90:45,scale:1,tail:true,speech,
          joinX:format.link?(v?-65:40):0,joinY:format.link?(v?15:60):0},
          draw(){ctx.last={shape,format,text}}};
      }`}));
  }}]});
const {AutomaticReactions}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));

function setup(vertical=true){
  const stage={portrait:'left',vertical,hand:5,log:{left:300,top:150,right:580,bottom:498}};
  const left={textureKey:'a',displayHeight:600,epPoints:{M:{x:.32,y:.2},B1:{x:.26,y:.36},B2:{x:.38,y:.36},V:{x:.32,y:.64}}};
  const right={...left,offsetX:100};
  const context={scale(){},save(){},restore(){},clearRect(){},translate(){}};
  let shutdown;
  const scene={
    events:{once(name,fn){shutdown=fn}},
    textures:{exists:()=>true,get:()=>({getSourceImage:()=>({})}),getFrame:()=>({realWidth:300,realHeight:600}),
      createCanvas:key=>({context:{...context},refresh(){},key}),remove(){}},
    add:{image:()=>({setOrigin(){return this},setScale(){return this},setDepth(d){this.depth=d;return this},
      setVisible(v){this.visible=v;return this},setAlpha(a){this.alpha=a;return this}})}
  };
  const ui=new AutomaticReactions(scene,{left,right},()=>({...stage}),160,220);
  const show=(text,flash=null,bubble='cloud',forecast=[])=>ui.show({speech:true,bubble,text},flash,forecast);
  return {ui,show,stage,shutdown};
}

for(const vertical of [true,false]) test('live quote layout, joins and layer changes, vertical='+vertical,()=>{
  const {ui,show,shutdown}=setup(vertical);
  show('one',null,'cloud',['right']);
  ui.update(80,false);
  const front=ui.planes.get(false);
  assert.equal(front.image.visible,true);
  assert.equal(front.texture.context.last.shape.transparency,config.transparent);
  assert.equal(front.texture.context.last.shape.textTransparency,0);
  assert.equal(front.texture.context.last.format.vertical,vertical);
  const first=ui.cues[0],point=positionAt(first.path,ui.now,config.moveMs);
  assert.ok(accepts(point,first.size,[ui.current,ui.guard('right')],ui.options));
  assert.equal(ui.options.intersectBody??false,!vertical);
  ui.beginPeak();
  assert.equal(ui.hideHover,true);
  show('two',5);
  ui.update(100,false);
  assert.equal(ui.cues.length,1);
  assert.equal(front.texture.context.last.format.link,'two');
  assert.equal(front.texture.context.last.format.joinDelay,80);
  show('third',1);
  show('batch',0);
  ui.update(100,false);
  assert.equal(ui.cues.length,3);
  assert.equal(ui.cues[1].behind,false);
  assert.equal(ui.cues[2].behind,true);
  assert.ok(ui.planes.get(true).image.depth<0 && front.image.depth>0);
  ui.endHit();
  assert.equal(ui.hideHover,false);
  ui.fade();
  ui.update(80,false);
  show('blocked');
  assert.equal(ui.cues.length,3);
  for(const {image} of ui.planes.values())assert.equal(image.alpha,.5);
  ui.update(81,false);
  assert.equal(ui.cues.length,0);
  shutdown();
  assert.equal(ui.planes.size,0);
});

test('near expiry keeps its position and rewind clears all layers',()=>{
  const {ui,show,stage}=setup();
  show('short');
  ui.update(config.hold-300,false);
  stage.portrait='right';
  ui.update(50,false);
  assert.equal(ui.cues[0].path.length,1);
  ui.update(500,false);
  assert.equal(ui.cues.length,0);
  show('again');
  ui.update(60,false);
  assert.ok(ui.planes.get(false).image.visible);
  ui.update(1,true);
  assert.equal(ui.cues.length,0);
  assert.equal(ui.planes.get(false).image.visible,false);
});
