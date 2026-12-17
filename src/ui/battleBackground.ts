import { fitBackground } from './backgroundFrame';
import type Phaser from 'phaser';
import { BATTLE_BACKGROUNDS } from '../data/battlePresentation';
import { battleBackgroundFile } from '../models/battlePresentation';

const sources = import.meta.glob('../../assets/image/background/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const battleBackgroundKey = (file: string) => `battle-background:${file}`;
export function preloadBattleBackgrounds(scene: Phaser.Scene, stage: number, eventId?: string): void {
  const selected = battleBackgroundFile(stage, eventId);
  const file = sources[`../../assets/image/background/${selected}`] ? selected : BATTLE_BACKGROUNDS.fallback;
  const source = sources[`../../assets/image/background/${file}`];
  if (source && !scene.textures.exists(battleBackgroundKey(file))) scene.load.image(battleBackgroundKey(file), source);
}
export function addBattleBackground(scene: Phaser.Scene, stage: number, eventId: string | undefined, width: number, height: number): void {
  const selected = battleBackgroundFile(stage, eventId);
  const file = scene.textures.exists(battleBackgroundKey(selected)) ? selected : BATTLE_BACKGROUNDS.fallback;
  const key = battleBackgroundKey(file);
  const scope = eventId && BATTLE_BACKGROUNDS.events[eventId] ? 'battle:' + eventId
    : BATTLE_BACKGROUNDS.stages[stage] ? 'stage:' + stage : '';
  if (scene.textures.exists(key)) {
    fitBackground(scene.add.image(width / 2, height / 2, key), 'background/' + file, scope, width, height).setDepth(-20);
  }
}
