import type Phaser from 'phaser';
import type { EntranceImage } from './navigation';

const logos = {
  main: { key: 'title-neon', url: new URL('../../assets/image/logo/title1.png', import.meta.url).href },
  weak: { key: 'title-glitch-weak', url: new URL('../../assets/image/logo/title2.png', import.meta.url).href },
  strong: { key: 'title-glitch-strong', url: new URL('../../assets/image/logo/title3.png', import.meta.url).href },
};
// All three files have the same canvas. Preserve the offsets drawn into the artwork.
const X = 616, Y = 149, SCALE = 0.36;
const GLOW = 'title-neon-glow';
export const TITLE_BEATS = [0, 195, 410, 505, 600] as const;

export function preloadTitleLogo(scene: Phaser.Scene): void {
  for (const { key, url } of Object.values(logos)) {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  }
}

// Bake a soft halo once at half display resolution, only used during ignition.
function createGlow(scene: Phaser.Scene) {
  if (!scene.textures.exists(GLOW)) {
    const source = scene.textures.get(logos.main.key).getSourceImage() as HTMLImageElement;
    const w = source.width * SCALE / 2, h = source.height * SCALE / 2;
    const texture = scene.textures.createCanvas(GLOW, Math.ceil(w) + 32, Math.ceil(h) + 32)!;
    texture.context.filter = 'blur(4px)';
    texture.context.drawImage(source, 16, 16, w, h);
    texture.refresh();
  }
  return scene.add.image(X, Y, GLOW).setScale(2);
}

function startGlitches(scene: Phaser.Scene, echo: Phaser.GameObjects.Image): void {
  // The same distribution for on and off gives half coverage without a fixed cycle.
  const interval = () => Math.round(180 + Math.random() * 500);
  const show = () => {
    const strong = Math.random() < 0.3;
    const duration = interval();
    const offset = Math.round(strong ? 7 + Math.random() * 5 : 2 + Math.random() * 3)
      * (Math.random() < 0.5 ? -1 : 1);
    echo.setTexture(strong ? logos.strong.key : logos.weak.key).setX(X + offset).setVisible(true);
    if (strong) scene.time.delayedCall(42, () => echo.setX(X - offset * 0.6));
    scene.time.delayedCall(strong ? 92 : 60, () => echo.setX(X));
    scene.time.delayedCall(duration, () => {
      echo.setVisible(false);
      scene.time.delayedCall(interval(), show);
    });
  };
  scene.time.delayedCall(interval(), show);
}

const ignitionMs = TITLE_BEATS[4], afterglowMs = 220;
const dim = [0.12, 0.22, 0.38, 0.52];

function ignitionFrame(ms: number) {
  if (ms >= ignitionMs) return { main: 1, glow: Math.max(0, 1 - (ms - ignitionMs) / afterglowMs) };
  const i = TITLE_BEATS.findIndex(at => at > ms) - 1;
  const phase = (ms - TITLE_BEATS[i]) / (TITLE_BEATS[i + 1] - TITLE_BEATS[i]);
  const light = 1 - Math.min(1, phase * 1.4) ** 2;
  return { main: dim[i] + (1 - dim[i]) * light, glow: light * 0.85 };
}

// Keep the same beats on both sides of the radial reveal. The two cached
// textures are copied once; the transition only changes their opacity.
export function beginTitleIgnition(scene: Phaser.Scene, image: EntranceImage, start: number) {
  const glow = image(scene.textures.get(GLOW).getSourceImage() as HTMLCanvasElement, X, Y, 2);
  const main = image(scene.textures.get(logos.main.key).getSourceImage() as HTMLImageElement, X, Y, SCALE);
  let frame = 0;
  const update = () => {
    const ms = performance.now() - start;
    const alpha = ignitionFrame(ms);
    main.style.opacity = String(alpha.main);
    glow.style.opacity = String(alpha.glow);
    if (ms < ignitionMs + afterglowMs) frame = requestAnimationFrame(update);
  };
  update();
  return () => cancelAnimationFrame(frame);
}

export function playTitleLogo(scene: Phaser.Scene, onLit: () => void, start?: number, parent?: Phaser.GameObjects.Container): void {
  const echo = scene.add.image(X, Y, logos.weak.key).setScale(SCALE).setVisible(false);
  const glow = createGlow(scene);
  const main = scene.add.image(X, Y, logos.main.key).setScale(SCALE);
  // The echo changes its own visibility on a timer, so hide all three layers through their parent.
  parent?.add([echo, glow, main]);
  const draw = (ms: number) => {
    const alpha = ignitionFrame(ms);
    main.setAlpha(alpha.main);
    glow.setAlpha(alpha.glow);
  };
  const finish = (ms: number) => {
    draw(ms);
    const remaining = ignitionMs + afterglowMs - ms;
    if (remaining > 0) scene.tweens.add({ targets: glow, alpha: 0, duration: remaining, onComplete: () => glow.destroy() });
    else glow.destroy();
    onLit();
    startGlitches(scene, echo);
  };
  if (start !== undefined) {
    // Scene loading may have consumed some or all of the ignition.
    const stop = () => {
      scene.events.off('update', update);
      scene.events.off('shutdown', stop);
    };
    const update = () => {
      const ms = performance.now() - start;
      if (ms < ignitionMs) draw(ms);
      else { stop(); finish(ms); }
    };
    scene.events.on('update', update);
    scene.events.once('shutdown', stop);
    update();
    return;
  }
  scene.tweens.addCounter({
    from: 0, to: ignitionMs, duration: ignitionMs,
    onUpdate: tween => draw(tween.getValue() ?? 0),
    onComplete: () => finish(ignitionMs),
  });
}
