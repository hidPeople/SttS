import { renderScale, snapPixel } from '../models/renderResolution';
import { SCREEN_CENTER_X, SCREEN_CENTER_Y } from './layout';
import Phaser from 'phaser';
import { BATTLE_EFFECT_FONT, GAME_FONT, uiTextResolution } from './fonts';

class UiText extends Phaser.GameObjects.Text {
  private explicitResolution?: boolean;
  // Phaser's Origin component caches these pixel offsets separately from normalized layout anchors.
  declare protected _displayOriginX: number;
  declare protected _displayOriginY: number;

  override updateDisplayOrigin(): this {
    super.updateDisplayOrigin();
    if (!this.explicitResolution) {
      // Some HUD anchors intentionally sit on half pixels. Snap the glyph texture's
      // top-left, keeping the public position and its input/layout anchor intact.
      if (this.scaleX === 1) this._displayOriginX = this.x - snapPixel(this.x - this.displayOriginX);
      if (this.scaleY === 1) this._displayOriginY = this.y - snapPixel(this.y - this.displayOriginY);
    }
    return this;
  }

  override setPosition(x = 0, y = x, z = 0, w = 0): this {
    super.setPosition(x, y, z, w);
    if (this.frame && !this.explicitResolution) this.updateDisplayOrigin();
    return this;
  }

  private desiredResolution(): number {
    const { fontSize, fontStyle } = this.style;
    const px = typeof fontSize === 'number' ? fontSize : parseFloat(fontSize);
    return uiTextResolution(px * Math.abs(this.scaleY), /bold|[6-9]00/i.test(fontStyle));
  }

  override updateText(): this {
    if (!this.explicitResolution) this.style.resolution = this.desiredResolution();
    this.frame.source.resolution = this.style.resolution;
    return super.updateText();
  }

  override setScale(x = 1, y = x): this {
    super.setScale(x, y);
    if (this.frame && !this.explicitResolution) {
      if (this.desiredResolution() !== this.style.resolution) this.updateText();
      else this.updateDisplayOrigin();
    }
    return this;
  }

  override setResolution(value: number): this {
    this.explicitResolution = true;
    return super.setResolution(value);
  }
}

/** Install on each game scene's text factory once. Text is rasterized on edits, never on a frame timer. */
export class UiTextRendering extends Phaser.Plugins.ScenePlugin {
  override boot(): void {
    const scene = this.scene!;
    // Scene restarts replace the main camera. Reapply the same logical viewport
    // after CameraManager.start and before any scene creates its UI.
    if (renderScale !== 1) scene.events.on(Phaser.Scenes.Events.START, () => {
      scene.cameras.main.setZoom(renderScale).centerOn(SCREEN_CENTER_X, SCREEN_CENTER_Y);
    });
    const factory = scene.add;
    const originalText = factory.text.bind(factory);
    factory.text = (x, y, text, style) => {
      if (style?.resolution || (style?.fontFamily !== GAME_FONT && style?.fontFamily !== BATTLE_EFFECT_FONT)) {
        return originalText(x, y, text, style);
      }
      return factory.existing(new UiText(scene, x, y, text, style));
    };
  }
}
