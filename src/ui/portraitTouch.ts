import { logical } from '../models/renderResolution';
import type Phaser from 'phaser';
import { characterPortraitAssets } from '../models/portraitAssets';
import { portraitLocalPoint } from '../models/epHeartMotion';
import {
  resolvePortraitTouch,
  type PortraitTouchCandidate,
  type PortraitTouchCircleTarget,
  type PortraitTouchHit,
} from '../models/portraitTouch';
import { portraitContainsOpaquePixel, portraitIsExposedInScene } from './portraitHover';

export function portraitTouchTargetAt(
  body: Phaser.GameObjects.Sprite,
  portraitId: string | undefined,
  screenX: number,
  screenY: number,
  radii: Readonly<Record<PortraitTouchCircleTarget, number>>,
): PortraitTouchHit | undefined {
  if (!portraitId || !body.active || !body.visible) return undefined;
  const placement = characterPortraitAssets[portraitId];
  const points = placement?.epPoints;
  if (!placement || !points) return undefined;

  const matrix = body.getWorldTransformMatrix();
  const worldPoint = (point: { x: number; y: number }) => {
    const local = portraitLocalPoint(point, body);
    return matrix.transformPoint(local.x, local.y);
  };
  const candidates: PortraitTouchCandidate[] = [];
  if (placement.sigilPoint) candidates.push({ target: 'sigil', ...worldPoint(placement.sigilPoint) });
  const mouth = points.M && worldPoint(points.M);
  if (mouth) candidates.push({ target: 'M', ...mouth });
  for (const target of ['C', 'V', 'A'] as const) {
    if (points[target]) candidates.push({ target, ...worldPoint(points[target]!) });
  }
  if (points.B1 || points.B2) {
    if (points.B1) candidates.push({ target: 'B', bOrigin: 'B1', ...worldPoint(points.B1) });
    if (points.B2) candidates.push({ target: 'B', bOrigin: 'B2', ...worldPoint(points.B2) });
  } else if (points.B) {
    candidates.push({ target: 'B', ...worldPoint(points.B) });
  }

  const inMouthRadius = mouth && (screenX - mouth.x) ** 2 + (screenY - mouth.y) ** 2 <= Math.max(0, radii.M) ** 2;
  const headEligible = Boolean(mouth && screenY < mouth.y && !inMouthRadius && portraitContainsOpaquePixel(body, screenX, screenY));
  const hit = resolvePortraitTouch({ x: screenX, y: screenY }, candidates, radii, headEligible);
  return hit && portraitIsExposedInScene(body, screenX, screenY) ? hit : undefined;
}

export function bindPortraitTouch(
  body: Phaser.GameObjects.Sprite,
  portraitId: () => string | undefined,
  radii: () => Readonly<Record<PortraitTouchCircleTarget, number>>,
  enabled: () => boolean,
  touched: (hit: PortraitTouchHit) => void,
): void {
  const scene = body.scene;
  body.setInteractive({
    useHandCursor: true,
    hitArea: {},
    hitAreaCallback: () => {
      const pointer = scene.input.manager.mousePointer;
      return Boolean(pointer && enabled() && portraitTouchTargetAt(body, portraitId(), logical(pointer.x), logical(pointer.y), radii()));
    },
  });
  const onPointerUp = (pointer: Phaser.Input.Pointer) => {
    if (pointer.button !== 0 || !enabled()) return;
    const hit = portraitTouchTargetAt(body, portraitId(), logical(pointer.x), logical(pointer.y), radii());
    if (hit) touched(hit);
  };
  body.on('pointerup', onPointerUp);
  body.once('destroy', () => body.off('pointerup', onPointerUp));
}
