import Phaser from 'phaser';
import { SMOKE_EDGE, type SmokeSweep } from '../models/handBackground.mjs';

const key = 'HandSmoke';
const fragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uMainSampler;
uniform vec4 uLayer;
uniform vec3 uFrom;
uniform vec3 uTo;
uniform float uEdge;
varying vec2 outTexCoord;
varying vec4 outTint;
void main () {
  float x = outTexCoord.x;
  float u = fract((x - uLayer.x) * uLayer.y);
  float mask = texture2D(uMainSampler, vec2(u, outTexCoord.y)).a;
  float bottom = (1.0 - outTexCoord.y) * uLayer.z;
  float fill = uLayer.w > 0.0 ? clamp(1.0 - (bottom - uLayer.w) / 20.0, 0.0, 1.0) : 0.0;
  float alpha = mix(mask, 1.0, fill) * outTint.a;
  vec3 color = mix(uFrom, uTo, smoothstep(0.0, ${SMOKE_EDGE}, uEdge - x));
  gl_FragColor = vec4(color * alpha, alpha);
}`;

class HandSmokePipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
  onBind(object?: Phaser.GameObjects.GameObject): void {
    if (!object) return;
    this.flush();
    const { offset, mirror, height, solid, sweep, player, enemy } =
      (object as Phaser.GameObjects.Image).pipelineData as {
        offset: number; mirror: boolean; height: number; solid: number;
        sweep: SmokeSweep; player: number[]; enemy: number[];
      };
    this.set4f('uLayer', offset, mirror ? -1 : 1, height, solid);
    this.set3fv('uFrom', sweep.enemy ? player : enemy);
    this.set3fv('uTo', sweep.enemy ? enemy : player);
    this.set1f('uEdge', (1 + SMOKE_EDGE) * sweep.progress);
  }
}

export function handSmokePipeline(scene: Phaser.Scene) {
  const renderer = scene.game.renderer;
  if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer)) return;
  if (!renderer.pipelines.has(key)) {
    renderer.pipelines.add(key, new HandSmokePipeline({ game: scene.game, fragShader: fragment }));
  }
  return key;
}
