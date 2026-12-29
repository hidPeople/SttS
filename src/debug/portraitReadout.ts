import { PLAYER_DEFINITION } from '../data/player';
import { PORTRAIT_FACTORS } from '../data/portraitFactors';
import { characterPortraitAssets, portraitGalleryId } from '../models/portraitAssets';
import { PortraitSelection } from '../models/portraitSelection';
import { RUN_STATE } from '../models/RunState';
import type { BattleScene } from '../scenes/BattleScene';
import { GAME_FONT } from '../ui/fonts';

// DEBUG_MODE_START
export function installPortraitReadout(scene: BattleScene): void {
  const selector = new PortraitSelection(Object.keys(characterPortraitAssets), PORTRAIT_FACTORS);
  const variants = selector.availableVariants(PLAYER_DEFINITION.id, RUN_STATE.eventBattleId ?? 'normal');
  const factors = new Map(variants.map(({id, tags}) => [id, tags.join(' · ')]));
  const width = 336;
  const root = scene.add.container(1160 - width, 6).setDepth(5999).setVisible(false);
  // 戦闘背景（-20）のすぐ手前に敷き、レリックなどのUIを覆わない。
  const bg = scene.add.rectangle(root.x, root.y, width, 42, 0x171b23, .88)
    .setOrigin(0).setDepth(-19).setVisible(false);
  const style = { fontFamily: GAME_FONT, fontSize: '13px', color: '#ffffff' };
  const file = scene.add.text(width - 6, 11, '', style).setOrigin(1, .5);
  const tags = scene.add.text(width - 6, 31, '', { ...style, color: '#a6eddb' }).setOrigin(1, .5);
  root.add([file, tags]);

  let previous: string | undefined;
  const update = () => {
    const id = scene.currentPlayerPortraitId();
    if (previous === id) return;
    previous = id;
    root.setVisible(!!id);
    bg.setVisible(!!id);
    if (!id) return;
    // An alias uses the source PNG but keeps its own winning conditions.
    file.setText(portraitGalleryId(id) + '.png');
    tags.setText(factors.get(id) ?? id);
    for (const line of [file, tags]) line.setScale(Math.min(1, (width - 12) / Math.max(1, line.width)));
  };
  update();
  scene.events.on('postupdate', update);
  scene.events.once('shutdown', () => scene.events.off('postupdate', update));
}
// DEBUG_MODE_END
