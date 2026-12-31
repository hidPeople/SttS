import { MapScene } from './scenes/MapScene';
import { initializeRenderResolution, renderScale } from './models/renderResolution';
import { USER_SETTINGS } from './models/userSettings';
import { installSoundEffects } from './platform/soundEffects';
import { gameAudioContext, installBgm } from './platform/bgm';
import { desktopStorage, installDesktopCloseHandler } from './platform/desktopStorage';
import { SCREEN_WIDTH, SCREEN_HEIGHT } from './ui/layout';
import Phaser from 'phaser';
import './styles.css';
import { loadGameFont } from './ui/fonts';
import { UiTextRendering } from './ui/uiTextRendering';
import { installGameSpeed } from './ui/gameSpeed';
import { installClickEffects } from './ui/clickEffects';
import { SELECTION_GLOW } from './data/ui';
import { BattleScene } from './scenes/BattleScene';
import { DefeatEventScene } from './scenes/DefeatEventScene';
import { RewardScene } from './scenes/RewardScene';
import { TitleScene } from './scenes/TitleScene';
import { initializeUserSettings } from './platform/userSettingsStorage';
import { initializeRunSaves } from './platform/runSaveStorage';
import { ExtraScene } from './scenes/ExtraScene';
import { SaveLoadScene } from './scenes/SaveLoadScene';
import { StorageErrorScene, installStorageNotifications } from './scenes/StorageErrorScene';

// Phaser 3.90 reads fx.glow in Core.Config but omits it from GameConfig's declaration.
const config: Phaser.Types.Core.GameConfig & { fx: { glow: { quality: number; distance: number } } } = {
  type: Phaser.AUTO,
  callbacks: { postBoot: game => {
    installGameSpeed(game);
    installClickEffects(game);
    installStorageNotifications(game);
    installBgm(game);
    game.events.once('destroy', installSoundEffects(gameAudioContext()));
  } },
  parent: 'app',
  plugins: { scene: [{ key: 'UiTextRendering', plugin: UiTextRendering }] },
  transparent: true, // MapScene projects its SVG under the shared HUD canvas.
  // Enemy selection uses a shared sprite-local PreFX shader instead of per-enemy PostFX.
  fx: { glow: { quality: 0.1, distance: Math.max(1, Math.round(SELECTION_GLOW.enemy.spread)) } },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [TitleScene, MapScene, BattleScene, RewardScene, DefeatEventScene, ExtraScene, SaveLoadScene, StorageErrorScene],
};

void Promise.all([installDesktopCloseHandler(), initializeUserSettings(desktopStorage('settings')), initializeRunSaves(desktopStorage('runSaves')), loadGameFont().catch(error => {
  console.error('ゲーム用フォントの読み込みに失敗しました。代替フォントを使用します。', error);
})]).then(() => {
  initializeRenderResolution(USER_SETTINGS.value.renderResolution);
  new Phaser.Game({ ...config, width: SCREEN_WIDTH * renderScale, height: SCREEN_HEIGHT * renderScale });
});
