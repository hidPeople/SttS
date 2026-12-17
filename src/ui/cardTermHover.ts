import { logical } from '../models/renderResolution';
import Phaser from 'phaser';
import type { CardTerm } from '../models/cardDescription';
import type { HoverTooltip } from './hoverTooltip';

/** Text hit testing without making the text steal card clicks or hover events. */
export function bindCardTermHover(scene: Phaser.Scene, description: Phaser.GameObjects.Container, hover: HoverTooltip, options: {
  enabled: () => boolean;
  describe: (term: CardTerm) => string;
  visible: () => boolean;
  show: (text: string, bounds: Phaser.Geom.Rectangle, term: CardTerm) => void;
}): void {
  let active: Phaser.GameObjects.Text | undefined;
  let lastText = '', lastX = 0, lastY = 0;
  const clear = () => {
    if (active) hover.leaveSource(active);
    active = undefined;
  };
  const findTerm = () => {
    if (!scene.input.manager.isOver || !options.enabled() || hover.coversPointer()) return undefined;
    const pointer = scene.input.activePointer;
    for (const line of description.list as Phaser.GameObjects.Container[]) {
      const text = line.list.find((object) => object instanceof Phaser.GameObjects.Text
        && object.getData('cardTerm') && object.getBounds().contains(logical(pointer.x), logical(pointer.y)));
      if (text) return text as Phaser.GameObjects.Text;
    }
    return undefined;
  };
  const update = () => {
    const text = findTerm();
    if (!text) { clear(); return; }
    const term = text.getData('cardTerm') as CardTerm;
    const content = options.describe(term);
    const bounds = text.getBounds();
    if (active === text && content === lastText && bounds.centerX === lastX && bounds.top === lastY && options.visible()) return;
    active = text;
    lastText = content; lastX = bounds.centerX; lastY = bounds.top;
    hover.request(text, () => {
      // Scrolling can hide a term before the scene's next UPDATE callback.
      if (findTerm() !== text) { hover.leaveSource(text); return; }
      options.show(content, text.getBounds(), term);
    });
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  description.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    clear();
  });
}
