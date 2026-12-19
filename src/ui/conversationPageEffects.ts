import { movableCrop } from './conversationCrop';
import type Phaser from 'phaser';
import type { ConversationPage } from '../data/conversations';
import { PLAYER_PORTRAIT_FLASH as flash } from '../data/ui';
import { pageFrame, pageTiming, paintPulse } from '../models/conversationTransition';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H } from './layout';

let sequence = 0;

/** Optional page-local effects never block advancing or transform the dialogue window. */
export function playPageEffects(scene: Phaser.Scene, scenery: Phaser.GameObjects.Container,
  previous: Phaser.GameObjects.Image | undefined, next: Phaser.GameObjects.Image | undefined,
  portrait: Phaser.GameObjects.Container | undefined, page: ConversationPage,
  heartFiles: readonly string[] = [], onBeat?: (cue: { file: string; rate: number; offset: number }) => void) {
  const images = [previous, next].filter((img, i, list): img is Phaser.GameObjects.Image =>
    !!img?.active && list.indexOf(img) === i);
  const h = page.heartbeat, m = page.pageMotion, f = page.pageFlash;
  const anchor = portrait && {x: portrait.x, y: portrait.y, scale: portrait.scaleX};
  const sprite = portrait?.list[0] as Phaser.GameObjects.Sprite | undefined;
  const motion = m?.target ?? (portrait ? 'portrait' : 'background');
  const crops = m && motion !== 'portrait' ? images.map(img => ({img,crop:movableCrop(img)})) : [];
  const tint = f?.target ?? (portrait ? 'portrait' : 'background');
  const seed = Math.floor(Math.random() * 0x7fffffff);
  const length = pageTiming(page,flash);
  const end = Math.max(h ? (h.delayMs??0)+(length.pulse||Infinity) : 0,
    m ? (m.delayMs??0)+(length.motion||Infinity) : 0, (f?.delayMs??0)+length.flash);
  const kind = h?.vignette ?? 'dark';
  let rim: Phaser.GameObjects.Image | undefined;
  const key = 'conversation-pulse-'+sequence++;
  if(h && kind !== 'none') {
    const texture = scene.textures.createCanvas(key,256,144);
    if(texture){
      paintPulse(texture.context,256,144,kind);
      texture.refresh();
      rim = scene.add.image(W/2,H/2,key).setDisplaySize(W,H);
      const root = scenery.parentContainer;
      root.addAt(rim,root.length-1);
    }
  }
  const filters = new Map<Phaser.GameObjects.Image,Phaser.FX.Blur>();
  let elapsed = 0, ended = false, lastBeat = -1;
  function stop(){
    if(ended)return;
    ended=true;
    scene.events.off('update',update);
    for(const {img,crop} of crops){
      crop?.restore();
      if(img.active && !crop)img.y=H/2;
    }
    if(scenery.active)scenery.setPosition(0,0).setScale(1);
    if(portrait?.active && anchor)portrait.setPosition(anchor.x,anchor.y).setScale(anchor.scale);
    if(sprite?.active && f)sprite.clearTint();
    for(const img of images)if(img.active){
      if(f)img.clearTint();
      const filter=filters.get(img);
      if(filter)img.preFX?.remove(filter);
    }
    if(rim){rim.destroy();scene.textures.remove(key);}
  }
  function update(_time:number, delta:number){
    elapsed+=delta;
    if(elapsed>=end){stop();return;}
    const {x,y,scale,blur,power,color,jitter,pulse}=pageFrame(page,elapsed,flash,seed,heartFiles);
    if(pulse && pulse.index !== lastBeat && h?.sound !== false){
      lastBeat = pulse.index;
      onBeat?.(pulse);
    }
    const offsetX=(1-scale)*W/2+jitter,offsetY=(1-scale)*H/2-jitter;
    scenery.setScale(scale).setPosition(offsetX+(motion==='portrait'?0:x),offsetY+(crops.length || motion==='portrait'?0:y));
    for(const {img,crop} of crops){
      if(!img.active)continue;
      if(crop)crop.move(y/scale);
      else img.y=H/2+y/scale;
    }
    if(portrait && anchor){
      portrait.setPosition(anchor.x*scale+offsetX+(motion==='background'?0:x),
        anchor.y*scale+offsetY+(motion==='background'?0:y)).setScale(anchor.scale*scale);
      if(sprite && tint!=='background' && f)sprite.setTint(color??0xffffff);
    }
    rim?.setAlpha(.8*power);
    for(const img of images)if(img.active){
      if(f && tint!=='portrait')img.setTint(color??0xffffff);
      if(!h || !img.preFX || !('gl' in scene.sys.renderer))continue;
      let filter=filters.get(img);
      if(!filter && blur>.02){
        filter=img.preFX.addBlur(0,blur,blur,1,0xffffff,1);
        filters.set(img,filter);
      }
      if(filter){filter.x=filter.y=blur;filter.setActive(blur>.02);}
    }
  }
  scene.events.on('update',update);
  update(0,0);
  return stop;
}
