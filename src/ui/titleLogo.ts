import type Phaser from 'phaser';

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

export function playTitleLogo(scene: Phaser.Scene, onLit: () => void): void {
  const echo = scene.add.image(X, Y, logos.weak.key).setScale(SCALE).setVisible(false);
  const glow = createGlow(scene);
  const main = scene.add.image(X, Y, logos.main.key).setScale(SCALE);
  // Two separate strikes, then three in quick succession. The fifth stays lit.
  const beats = TITLE_BEATS;
  const dim = [0.12, 0.22, 0.38, 0.52];
  scene.tweens.addCounter({
    from: 0, to: beats[4], duration: beats[4],
    onUpdate: tween => {
      const ms = tween.getValue() ?? 0;
      const i = beats.findIndex(at => at > ms) - 1;
      if (i < 0) return;
      const phase = (ms - beats[i]) / (beats[i + 1] - beats[i]);
      const light = 1 - Math.min(1, phase * 1.4) ** 2;
      main.setAlpha(dim[i] + (1 - dim[i]) * light);
      glow.setAlpha(light * 0.85);
    },
    onComplete: () => {
      main.setAlpha(1);
      scene.tweens.add({ targets: glow.setAlpha(1), alpha: 0, duration: 220, onComplete: () => glow.destroy() });
      onLit();
      startGlitches(scene, echo);
    },
  });
}
