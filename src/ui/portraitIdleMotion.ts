import type Phaser from 'phaser';
import { PORTRAIT_IDLE_MOTION as motion } from '../data/ui';

import { createPortraitMotion, type IdleMode, type HeldMotion, type Connection } from '../models/portraitIdle';

/** Returned callback syncs clocks on status changes, without scanning enemies on every frame. */
export function bindPortraitIdleMotion(
  layer: Phaser.GameObjects.Container, getMode: () => IdleMode,
  connectedEnemy: (part: Connection) => Phaser.GameObjects.Container | undefined, aftershockStacks: () => number,
  onConnectionStart: (part: Connection, enemyLayer: Phaser.GameObjects.Container) => void,
  held?: HeldMotion,
): () => void {
  const events = layer.scene.events;
  const { update, sync, finish } = createPortraitMotion(motion, layer, getMode, connectedEnemy, aftershockStacks, onConnectionStart, undefined, held);
  events.on('update', update);
  layer.once('destroy', () => { finish(); events.off('update', update); });
  return sync;
}
