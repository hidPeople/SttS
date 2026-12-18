import type Phaser from 'phaser';
import { HAND_BACKGROUND } from '../data/ui';
import { paintSmoke, smokeHeight, smokeOffset, smokeSweep, tintSmoke } from '../models/handBackground.mjs';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from './layout';

const mask = 'hand-background-mask';
const source = new URL('../../assets/image/overlay/HandBackground.png', import.meta.url).href;

export function preloadHandBackground(scene: Phaser.Scene): void {
  if (!scene.textures.exists(mask)) scene.load.image(mask, source);
}

export function createHandBackground(scene: Phaser.Scene, pipeline?: string, enemyTurn = false) {
  const cfg = HAND_BACKGROUND;
  const sweep = smokeSweep(enemyTurn);
  const rgb = (color: string) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  const layer = (mirror: boolean, speed: number, requestedHeight: number, alpha: number, player: string, enemy: string) => {
    const height = smokeHeight(requestedHeight, cfg.solidHeight);
    const tile = (key: string) => scene.add.image(0, SCREEN_HEIGHT, key)
      .setOrigin(0, 1).setDisplaySize(SCREEN_WIDTH, height).setDepth(12).setAlpha(alpha);
    let offset = mirror ? SCREEN_WIDTH / 3 : 0;
    if (pipeline) {
      // Scroll the UVs, leaving the colour sweep fixed to screen coordinates.
      const data = { sweep, mirror, offset: offset / SCREEN_WIDTH, height, solid: cfg.solidHeight,
        player: rgb(player), enemy: rgb(enemy) };
      tile(mask).setPipeline(pipeline, data, false);
      return (delta: number) => {
        offset = smokeOffset(offset, speed, delta, SCREEN_WIDTH);
        data.offset = offset / SCREEN_WIDTH;
      };
    }

    // Canvas renderer: only repaint the moving gradient while the turn changes.
    const key = 'hand-smoke-' + (mirror ? 'back' : 'front');
    const image = scene.textures.get(mask).getSourceImage() as HTMLImageElement;
    const texture = scene.textures.exists(key) ? scene.textures.get(key) as Phaser.Textures.CanvasTexture
      : scene.textures.createCanvas(key, image.width, image.height)!;
    paintSmoke(texture.getContext(), image, enemyTurn ? enemy : player, height, cfg.solidHeight);
    texture.refresh();
    const left = tile(key).setFlipX(mirror), right = tile(key).setFlipX(mirror);
    let settled: boolean | undefined = enemyTurn;
    return (delta: number) => {
      offset = smokeOffset(offset, speed, delta, SCREEN_WIDTH);
      left.x = offset - SCREEN_WIDTH;
      right.x = offset;
      if (settled === sweep.enemy && sweep.progress === 1) return;
      tintSmoke(texture.getContext(), player, enemy, sweep, offset / SCREEN_WIDTH, mirror);
      texture.refresh();
      settled = sweep.progress === 1 ? sweep.enemy : undefined;
    };
  };
  const back = layer(true, cfg.backSpeed, cfg.backHeight, cfg.backAlpha, cfg.backPlayerColor, cfg.backEnemyColor);
  const front = layer(false, cfg.frontSpeed, cfg.frontHeight, cfg.frontAlpha, cfg.frontPlayerColor, cfg.frontEnemyColor);
  function update(delta: number) {
    sweep.advance(enemyTurn, delta, cfg.turnFadeMs);
    back(delta);
    front(delta);
  }
  update(0);
  return {
    update,
    setTurn(turn: 'player' | 'enemy') {
      enemyTurn = turn === 'enemy';
      update(0);
    },
  };
}
