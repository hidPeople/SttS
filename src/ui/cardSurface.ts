import type Phaser from 'phaser';

interface CardSurface {
  container: Phaser.GameObjects.Container;
  face: Phaser.GameObjects.Container;
  description: Phaser.GameObjects.Container;
  art: Phaser.GameObjects.Container;
  category: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
  costText: Phaser.GameObjects.Text;
}

/** Phaser containers multiply each child's alpha separately. Bake overlapping ink, art
 * and shadow at full opacity before fading. Input, glow and queue badges stay live. */
export function bindCardSurface(scene: Phaser.Scene, { container, face, description, art, category, nameText, costText }: CardSurface): void {
  // Include the offset shadow. These local dimensions are independent of hover scale and pixel density.
  const logicalWidth = container.width + 16;
  const logicalHeight = container.height + 16;
  let snapshot: Phaser.GameObjects.RenderTexture | undefined;
  let lastResolution = 0;
  let lastLabels = '';
  let lastBody: string | undefined;
  let lastArt: string | undefined;

  const sync = () => {
    let translucent = false;
    for (let node: Phaser.GameObjects.Container | null = container; node; node = node.parentContainer) {
      if (!node.visible || node.alpha === 0) return;
      translucent ||= node.alpha < 1;
    }
    if (!translucent) {
      snapshot?.setVisible(false);
      face.setVisible(true);
      return;
    }

    // Text resolution follows the hand/hover scale in postupdate. Run after that,
    // also catching artwork that finished loading while the card was disabled.
    const resolution = nameText.style.resolution;
    const labels = [nameText.text, costText.text, costText.style.color, category.text].join('\n');
    const body: string | undefined = description.getData('cardTextContent');
    const image = art.list[0] as Phaser.GameObjects.Image | undefined;
    const artKey = image?.visible ? image.texture.key : undefined;
    if (!snapshot || lastResolution !== resolution || lastLabels !== labels || lastBody !== body || lastArt !== artKey) {
      if (!snapshot || lastResolution !== resolution) {
        // Phaser's DynamicTexture uses a non-resizing WebGL render target.
        // Recreate the backing buffer so capture and sampling have the same dimensions.
        snapshot?.destroy();
        const width = 2 * Math.ceil(logicalWidth * resolution / 2);
        const height = 2 * Math.ceil(logicalHeight * resolution / 2);
        snapshot = scene.add.renderTexture(0, 0, width, height).setOrigin(0.5);
        snapshot.setDisplaySize(logicalWidth, logicalHeight);
        container.addAt(snapshot, container.getIndex(face) + 1);
      }
      face.setVisible(true).setScale(snapshot.width / logicalWidth, snapshot.height / logicalHeight);
      try {
        snapshot.clear().draw(face, snapshot.width / 2, snapshot.height / 2);
      } finally {
        face.setScale(1);
      }
      lastResolution = resolution;
      lastLabels = labels;
      lastBody = body;
      lastArt = artKey;
    }
    face.setVisible(false);
    snapshot.setVisible(true);
  };
  scene.events.on('prerender', sync);
  container.once('destroy', () => scene.events.off('prerender', sync));
}
