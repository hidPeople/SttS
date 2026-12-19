import Phaser from 'phaser';
import { SCREEN_WIDTH as W, SCREEN_HEIGHT as H } from './layout';
import { CONVERSATION_TRANSITIONS as STYLE, type ConversationBackgroundTransition } from '../data/conversationTransitions';
import { backgroundRevealRadius, backgroundTransitionFrame, backgroundTransitionSettings, conversationMotion, jaggedWipe, wakeWipe, rewindCue, rewindFrame, faintFrame } from '../models/conversationTransition';

// Each image may share its texture frame with other pages, including the
// other side of this transition. Only move a private crop, never the UI.
function movableCrop(image: Phaser.GameObjects.Image) {
  const original = image.frame;
  const travel = original.source.height - original.cutHeight;
  if (travel <= 0) return;
  const moving = original.clone();
  image.setFrame(moving, false, false);
  return {
    move(offset: number) {
      const y = original.cutY - offset * original.cutHeight / H;
      moving.setSize(original.cutWidth, original.cutHeight, original.cutX, Math.max(0, Math.min(travel, y)));
    },
    restore() {
      image.setFrame(original, false, false);
      moving.destroy();
    },
  };
}

let maskSequence = 0;
/** Only background layers are touched; text/portraits/dimming retain their own ordering. */
export function transitionConversationBackground(
  scene: Phaser.Scene, root: Phaser.GameObjects.Container,
  previous: Phaser.GameObjects.Image, next: Phaser.GameObjects.Image,
  config: ConversationBackgroundTransition, complete: () => void,
  onRewind?: (cue: { rate: number; offset: number }) => void,
): { cancel: () => void } {
  const options = backgroundTransitionSettings(config);
  const state = { progress: 0 };
  let tween: Phaser.Tweens.Tween | undefined;
  let overlay: Phaser.GameObjects.Graphics | undefined;
  let maskImage: Phaser.GameObjects.Image | undefined;
  let mask: Phaser.Display.Masks.BitmapMask | undefined;
  let wipe: Phaser.GameObjects.Graphics | undefined;
  let geometry: Phaser.Display.Masks.GeometryMask | undefined;
  let maskKey: string | undefined;
  let finished = false;
  const isRadial = options.type === 'radial';
  const isPage = options.type === 'pageTurn';
  const instant = options.duration === 0;
  const horizontal = config.shakePattern === 'horizontal' && options.shakeDurationMs > 0;
  const exchangeEnd = (options.delayMs ?? 0) + options.duration;
  const outgoing = !horizontal && options.shakeDurationMs && options.shakeStartMs < exchangeEnd ? movableCrop(previous) : undefined;
  const incoming = !horizontal && options.shakeDurationMs ? movableCrop(next) : undefined;
  // A full-height source has no room to shake. Do not hold the page for
  // invisible motion; the outgoing image is gone when the transition ends.
  const totalDuration = incoming || horizontal ? options.totalDuration : exchangeEnd;
  const rewind = options.type === 'rewind';
  const blurred = rewind || options.type === 'faint';
  const filters = !instant && blurred && scene.sys.game.renderer.type === Phaser.WEBGL
    ? [previous,next].map(img => img.preFX?.addBlur(1, 0, 0, 1, 0xffffff, 2)) : [];
  const hands: Phaser.GameObjects.Image[] = [];
  // next was inserted below previous. Radial reveal needs it directly above previous.
  if (isRadial) root.moveTo(next, root.getIndex(previous));
  if (instant) previous.setVisible(!!options.delayMs);
  else if (options.type === 'jaggedPan') {
    wipe = scene.make.graphics({ x: 0, y: 0 }, false);
    geometry = wipe.createGeometryMask();
    previous.setMask(geometry);
  } else if (isRadial && scene.sys.game.renderer.type === Phaser.WEBGL) {
    const size = Math.max(32, Math.floor(STYLE.maskResolution));
    maskKey = 'conversation-reveal-' + maskSequence++;
    const texture = scene.textures.createCanvas(maskKey, size, size)!;
    const context = texture.context, center = size / 2;
    const gradient = context.createRadialGradient(center, center, 0, center, center, center);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(1 - options.feather, 'rgba(255,255,255,1)');
    gradient.addColorStop(1, options.feather ? 'rgba(255,255,255,0)' : 'rgba(255,255,255,1)');
    context.fillStyle = gradient;
    context.beginPath(); context.arc(center, center, center, 0, Math.PI * 2); context.fill();
    texture.refresh();
    maskImage = scene.make.image({ x: W * options.originX, y: H * options.originY, key: maskKey, add: false });
    mask = new Phaser.Display.Masks.BitmapMask(scene, maskImage);
    next.setMask(mask);
  } else if (!isRadial && options.type !== 'crossfade') {
    overlay = scene.add.graphics();
    root.addAt(overlay, Math.max(root.getIndex(previous), root.getIndex(next)) + 1);
  }
  if (!instant && rewind) {
    wipe = scene.make.graphics({ x: 0, y: 0 }, false);
    geometry = wipe.createGeometryMask();
    previous.setMask(geometry);
    for (const kind of ['minute','hour']) {
      const key = 'novel-clock-' + kind;
      if (!scene.textures.exists(key)) continue;
      const hand = scene.add.image(W/2,H/2,key).setOrigin(.5,.8);
      hand.setScale(.6*H/hand.height);
      root.addAt(hand,root.getIndex(overlay!)+1+hands.length);
      hands.push(hand);
    }
  }
  if (isPage) previous.setOrigin(0, 0.5).setX(0);
  const radius = backgroundRevealRadius(W, H, options.originX, options.originY, options.feather);
  let cue = rewindCue(config,options);
  const draw = () => {
    const elapsed = totalDuration * state.progress;
    if (cue && elapsed >= cue.delay) {
      onRewind?.({ rate: cue.rate, offset: elapsed - cue.delay });
      cue = undefined;
    }
    const { p, x, y, edge, foldAlpha } = conversationMotion(options, elapsed, config.shakePattern, W);
    outgoing?.move(y);
    incoming?.move(y);
    if (horizontal) {
      previous.setX((isPage ? 0 : W/2) + x);
      next.setX(W/2 + x);
    }
    if (instant) {previous.setVisible(p < 1);return;}
    if (blurred) {
      const clock = rewindFrame(p), faint = faintFrame(p);
      const radius = rewind ? 4.5 * clock.dim : faint.blur;
      filters.forEach((f,i) => {
        if (f) { f.x=f.y=(rewind ? i===0 : i===Number(faint.swapped)) ? radius : 0; f.setActive(f.x>0); }
      });
      if (rewind) {
        previous.setVisible(clock.sweep<1).setTint(Math.round(255-66*clock.dim)*0x010101);
        const points=[{x:W/2,y:H/2}];
        const n=Math.ceil(96*(1-clock.sweep));
        for(let i=0; i<=n && n>0; i++){
          const angle=(2*Math.PI+clock.angle)*i/n;
          points.push({x:W/2+Math.sin(angle)*W,y:H/2-Math.cos(angle)*W});
        }
        wipe!.clear();
        if(n>0)wipe!.fillStyle(0xffffff).fillPoints(points,true);
        hands.forEach((hand,i)=>hand.setRotation(clock.angle/(i?12:1)).setAlpha(clock.opacity));
      } else {
        previous.setVisible(!faint.swapped);
        overlay!.clear().fillStyle(0,faint.dark).fillRect(0,0,W,H);
      }
      return;
    }
    if (options.type === 'crossfade') {
      // The new background is already opaque underneath the outgoing image.
      previous.setAlpha(1 - p);
    } else if (isRadial) {
      if (maskImage) maskImage.setDisplaySize(Math.max(0.001, radius * 2 * p), Math.max(0.001, radius * 2 * p));
      else next.setAlpha(p); // Canvas renderer fallback: smooth crossfade.
    } else if (wipe) {
      wipe.clear().fillStyle(0xffffff).fillPoints(jaggedWipe(p, W, H), true);
    } else if (options.type === 'wake') {
      const frame = wakeWipe(p, H);
      previous.setVisible(!frame.swapped);
      const shadow = overlay!.clear().fillStyle(0, frame.alpha);
      if (frame.edge > 0) shadow.fillRect(0, 0, W, frame.edge);
      if (frame.swapped && frame.width > 0) {
        shadow.fillGradientStyle(0, 0, 0, 0, 1, 1, 0, 0).fillRect(0, frame.edge, W, frame.width);
      }
    } else if (isPage) {
      previous.setDisplaySize(Math.max(0.001, edge), H);
      overlay!.clear().fillStyle(0x000000, foldAlpha)
        .fillRect(Math.max(0, edge - STYLE.pageFoldWidth), 0, Math.min(edge, STYLE.pageFoldWidth), H);
    } else {
      const frame = backgroundTransitionFrame(options.type, p);
      previous.setVisible(!frame.swapped);
      overlay!.clear().fillStyle(options.type === 'flash' ? 0xffffff : 0x000000, options.type === 'blink' ? 1 : frame.alpha);
      if (options.type === 'blink') {
        const height = H * frame.alpha / 2;
        overlay!.fillRect(0, 0, W, height).fillRect(0, H - height, W, height);
      } else overlay!.fillRect(0, 0, W, H);
    }
  };
  const cleanup = () => {
    if (finished) return;
    finished = true;
    tween?.remove();
    outgoing?.restore();
    incoming?.restore();
    if (geometry) { previous.clearMask(); geometry.destroy(); wipe?.destroy(); }
    next.clearMask(); mask?.destroy(); maskImage?.destroy();
    if (maskKey) scene.textures.remove(maskKey);
    hands.forEach(hand=>hand.destroy());
    if(horizontal)next.setX(W/2);
    if(filters[1])next.preFX?.remove(filters[1]);
    overlay?.destroy(); previous.destroy(); next.setAlpha(1).setVisible(true);
  };
  draw();
  tween = scene.tweens.add({ targets: state, progress: 1, duration: Math.max(1, totalDuration), ease: 'Linear', onUpdate: draw, onComplete: () => { cleanup(); complete(); } });
  return { cancel: cleanup };
}
