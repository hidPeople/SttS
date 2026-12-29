import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createServer } from 'vite';
import { numericPolicy, numericWarnings } from '../tools/data-editor/public/field-policy.js';
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const {cardTextResolution}=await server.ssrLoadModule('/src/models/cardTextResolution.ts');
const {bindCardTextResolution}=await server.ssrLoadModule('/src/ui/cardTextResolution.ts');
const {bindCardSurface}=await server.ssrLoadModule('/src/ui/cardSurface.ts');
await server.close();

test('fading cards retain their logical size across hover resolutions, cache changes and parent fades', () => {
 const root = Object.assign(new EventEmitter(), { visible: true, alpha: 1, width: 160, height: 232,
   add() {}, addAt() {}, getIndex: () => 0 });
 const face = { setVisible(v) { this.visible = v; return this; }, setScale(x, y=x) { this.scaleX=x; this.scaleY=y; return this; } };
 let draws = 0;
 const captures = [];
 const events = new EventEmitter();
 const art = { list: [] };
 const description = { getData: () => 'body' };
 const nameText = { style: { resolution: 1.4 }, text: 'card' };
 const scene = { events, add: {
   renderTexture(_x, _y, width, height) {
     const snapshot = { ...face, width, height, setOrigin() { return this; }, clear() { return this; },
       setDisplaySize(w, h) { this.displayWidth=w; this.displayHeight=h; },
       draw(source, x, y) {
         assert.equal(source, face); assert.equal(source.visible, true);
         assert.equal(x, width / 2); assert.equal(y, height / 2);
         assert.ok(Math.abs(root.width * face.scaleX * this.displayWidth / width - 160) < 1e-6);
         assert.ok(Math.abs(root.height * face.scaleY * this.displayHeight / height - 232) < 1e-6);
         draws++; return this;
       }, destroy() { this.destroyed=true; }
     };
     captures.push(snapshot); return snapshot;
   },
 } };
 bindCardSurface(scene, { container: root, face, description, art, nameText, category: { text: 'attack' }, costText: { text: '1', style: { color: '#fff' } } });
 const render = () => events.emit('prerender');
 render(); assert.equal(draws, 0);
 root.alpha = .45; render(); render();
 assert.equal(draws, 1); assert.equal(face.visible, false); assert.equal(captures[0].visible, true);
 art.list.push({ visible: true, texture: { key: 'loaded' } }); render();
 nameText.style.resolution = 3; render();
 description.getData = () => 'changed damage'; render();
 assert.equal(draws, 4); assert.equal(captures.length, 2); assert.equal(captures[0].destroyed, true);
 root.alpha = 1; render(); assert.equal(face.visible, true); assert.equal(captures[1].visible, false);
 root.parentContainer = { alpha: 0.35, visible: true }; render();
 assert.equal(face.visible, false); assert.equal(captures[1].visible, true); assert.equal(draws, 4);
 nameText.style.resolution = 1.4; render(); assert.equal(captures[1].destroyed, true);
 root.emit('destroy'); assert.equal(events.listenerCount('prerender'), 0);
});

test('size selection preserves all four calibrated values and uses nearest endpoints elsewhere',()=>{
 for(const [scale,resolution] of [[0.74,1],[1,1.4],[1.12,1.5],[1.48,3],[0.2,1],[0.98,1.4],[1.04,1.4],[1.11,1.5],[2,3],[-1.12,1.5]])assert.equal(cardTextResolution(scale),resolution);
 const reordered=[{cardScale:2,resolution:4},{cardScale:0.5,resolution:1}];
 assert.equal(cardTextResolution(1.8,reordered),4);
 assert.equal(cardTextResolution(0.7,reordered),1);
 assert.equal(cardTextResolution(1,[]),1);
 assert.equal(cardTextResolution(1,[{cardScale:0,resolution:2},{cardScale:1,resolution:0.5}]),1);
});

function text() { return {type:'Text',style:{resolution:0},updates:0,setResolution(value){this.style.resolution=value;this.updates++;}}; }
function container(list=[]) { return Object.assign(new EventEmitter(),{type:'Container',list,active:true,visible:true,parentContainer:null,scaleX:1,angle:0,
 getWorldTransformMatrix(matrix={destroy(){this.destroyed=true;}}){let scale=this.scaleX;for(let p=this.parentContainer;p;p=p.parentContainer)scale*=p.scaleX;Object.assign(matrix,{a:scale*Math.cos(this.angle),b:scale*Math.sin(this.angle)});return matrix;},
 getLocalTransformMatrix(){return {destroy(){this.destroyed=true;}};}}); }

test('shared card binding follows hover and parent scale without redrawing stable text, and handles regenerated descriptions',()=>{
 const scene={events:new EventEmitter()},name=text(),description=text(),body=container([description]),root=container([name,body]);
 bindCardTextResolution(scene,root);
 assert.equal(name.style.resolution,1.4);assert.equal(description.style.resolution,1.4);
 for(let i=0;i<10;i++)scene.events.emit('postupdate');
 assert.equal(name.updates,1);assert.equal(description.updates,1);
 root.scaleX=1.12;root.angle=0.23;scene.events.emit('postupdate');
 assert.equal(name.style.resolution,1.5);assert.equal(description.style.resolution,1.5);
 root.scaleX=1;scene.events.emit('postupdate');assert.equal(name.style.resolution,1.4);
 root.scaleX=0.74;scene.events.emit('postupdate');assert.equal(name.style.resolution,1);
 root.parentContainer=container();root.parentContainer.scaleX=2;scene.events.emit('postupdate');assert.equal(name.style.resolution,3);
 const replacement=text();body.list=[replacement];const updates=name.updates;
 scene.events.emit('postupdate');assert.equal(replacement.style.resolution,3);assert.equal(name.updates,updates);
 root.parentContainer.visible=false;root.scaleX=0.5;scene.events.emit('postupdate');assert.equal(name.style.resolution,3);
 root.parentContainer.visible=true;scene.events.emit('postupdate');assert.equal(name.style.resolution,1.4);
 root.emit('destroy');assert.equal(scene.events.listenerCount('postupdate'),0);assert.equal(scene.events.listenerCount('shutdown'),0);
});

test('scene shutdown also releases card observers and decimal settings are accepted',()=>{
 const scene={events:new EventEmitter()},root=container([text()]);
 bindCardTextResolution(scene,root);scene.events.emit('shutdown');
 assert.equal(scene.events.listenerCount('postupdate'),0);assert.equal(root.listenerCount('destroy'),0);
 for(const value of [1,1.4,1.5,3])assert.deepEqual(numericWarnings(value,numericPolicy('resolution')),[]);
 assert.ok(numericWarnings(0.9,numericPolicy('resolution')).length);
 assert.deepEqual(numericPolicy('fhdResolution'),{step:0.05,min:1});
 assert.ok(numericWarnings(0,numericPolicy('cardScale')).length);
 assert.deepEqual(numericWarnings(0.74,numericPolicy('cardScale')),[]);
});

test('stable card faces skip matrix and text tree work until a rebuild or scale change',()=>{
 const scene={events:new EventEmitter()},line=text(),body=container([line]),root=container([body]);
 let visits=0;
 Object.defineProperty(line,'type',{get(){visits++;return 'Text';}});
 bindCardTextResolution(scene,root,body);
 root.getWorldTransformMatrix=()=>assert.fail('uniform parent needs no matrix');
 root.parentContainer=container();root.parentContainer.scaleY=1;
 for(let i=0;i<60;i++)scene.events.emit('postupdate');
 assert.equal(visits,1);
 root.parentContainer.scaleX=root.parentContainer.scaleY=1.5;
 scene.events.emit('postupdate');
 assert.equal(line.style.resolution,3);
 const replacement=text();body.list=[replacement];
 scene.events.emit('postupdate');
 assert.equal(replacement.style.resolution,3);
 scene.events.emit('shutdown');
});

test('preview can compare HD and FHD for the same draft without changing renderScale',()=>{
 const points=[{cardScale:1,resolution:1.25,fhdResolution:2.25},{cardScale:2,resolution:2}];
 assert.equal(cardTextResolution(1.1,points,1),1.25);
 assert.equal(cardTextResolution(1.1,points,1.5),2.25);
 assert.equal(cardTextResolution(1.9,points,1.5),3);
 assert.equal(cardTextResolution(1.1,points,1),1.25);
});
