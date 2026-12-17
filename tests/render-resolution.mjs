import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';

const vite = await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const display = await vite.ssrLoadModule('/src/models/renderResolution.ts');
const {cardTextResolution} = await vite.ssrLoadModule('/src/models/cardTextResolution.ts');
const {uiTextResolution} = await vite.ssrLoadModule('/src/ui/fonts.ts');
const {tipHeadingIcon} = await vite.ssrLoadModule('/src/ui/dataIcon.ts');
const {preloadEpEffects} = await vite.ssrLoadModule('/src/ui/epHeartEffect.ts');
const {SCREEN_WIDTH:w, SCREEN_HEIGHT:h} = await vite.ssrLoadModule('/src/ui/layout.ts');
await vite.close();

// Use Phaser's actual projection code in a Node process without device detection.
const require = createRequire(import.meta.url);
for (const name of ['index','OS','Features','Browser','CanvasFeatures','Audio','Input','Video']) {
  const key = require.resolve('phaser/src/device/' + name);
  require.cache[key] = {exports:{}, loaded:true};
}
const Camera = require('phaser/src/cameras/2d/Camera');

test('both canvas sizes preserve input, viewport and placement across six window widths',()=>{
  for (const mode of ['hd','fhd']) {
    display.initializeRenderResolution(mode);
    const z = display.renderScale;
    const cam = new Camera(0,0,w*z,h*z);
    cam.setZoom(z).centerOn(w/2,h/2);
    cam.preRender();
    const r = cam.worldView;
    assert.deepEqual([r.x,r.y,r.width,r.height],[0,0,1280,720]);
    for (const width of [640,1024,1280,1600,1920,2560]) {
      for (const [x,y] of [[0,0],[640,360],[1279,719],[30,118],[525,176],[865,176],[1280,720],[1029*2/3,938*2/3]]) {
        const p = cam.matrix.transformPoint(x-cam.scrollX,y-cam.scrollY);
        const px = (x*width/w) * (w*z/width), py = (y*width/w) * (w*z/width);
        const world = cam.getWorldPoint(px,py);
        for (const delta of [p.x-px,p.y-py,world.x-x,world.y-y,display.logical(px)-x,display.logical(py)-y])
          assert.ok(Math.abs(delta)<1e-6);
      }
    }
  }
});

test('card and UI resolution follow the running profile and respect per-size overrides',()=>{
  for (const mode of ['hd','fhd']) {
    display.initializeRenderResolution(mode);
    const full=mode==='fhd';
    assert.deepEqual([0.74,1,1.12,1.48].map(s=>cardTextResolution(s)),full?[1.5,2.1,2.25,4.5]:[1,1.4,1.5,3]);
    assert.equal(cardTextResolution(1,[{cardScale:1,resolution:2,fhdResolution:3.25}]),full?3.25:2);
    assert.equal(cardTextResolution(1,[{cardScale:1,resolution:2}]),full?3:2);
    assert.equal(uiTextResolution(12,true),full?1.5:1);
    assert.equal(uiTextResolution(16,true),full?3:2);
    assert.equal(uiTextResolution(16,false),full?1.5:1);
    assert.equal(display.snapPixel(15.5)*display.renderScale,full?23:16);
  }
});

test('linked Tips and heart particles request only the matching image set',t=>{
  const requested=[];
  const previous=globalThis.Image;
  globalThis.Image=class { set src(url){requested.push(url);} };
  t.after(()=>{globalThis.Image=previous;});
  for (const mode of ['hd','fhd']) {
    display.initializeRenderResolution(mode);
    const textures={exists:()=>false};
    const scene={textures,load:{image:(key,url)=>{if(key.startsWith('ep-heart-image'))requested.push(url);}}};
    requested.length=0;
    tipHeadingIcon('Hunger').image(textures,()=>{});
    tipHeadingIcon('contractSigil').image(textures,()=>{});
    preloadEpEffects(scene);
    assert.equal(requested.length,8);
    for (const url of requested) assert.equal(url.includes('/fhd/'),mode==='fhd',url);
  }
});

test('the HD and FHD sets share filenames and aspect ratios, missing variants can fall back',()=>{
  for (const kind of ['Status','Relic','ui']) {
    const root = kind==='ui'?'assets/image/ui':'assets/image/icon';
    const dir = kind==='ui'?'':'/'+kind;
    const dimensions = p => {const b=readFileSync(p);return [b.readUInt32BE(16),b.readUInt32BE(20)];};
    for(const name of readdirSync(root+'/fhd'+dir).filter(f=>f.endsWith('.png'))){
      const hd=dimensions(root+dir+'/'+name);
      const full=dimensions(root+'/fhd'+dir+'/'+name);
      assert.ok(full[0]>=hd[0]*1.5 && full[1]>=hd[1]*1.5,name);
      assert.equal(hd[0]*full[1],hd[1]*full[0],name);
    }
  }
});
