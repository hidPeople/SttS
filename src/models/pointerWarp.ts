/** Coordinates and displacements are in source pixels, relative to the cropped layer. */
export function makeWarpField(rgba: Uint8ClampedArray, width: number, height: number) {
  const distance = new Uint16Array(width * height);
  let left = width, right = 0, top = height, bottom = 0, sx = 0, sy = 0, count = 0;
  // Two passes give the distance to the nearest transparent edge, including holes.
  // Ignore faint stray pixels when locating the centre; pin the antialiased rim.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x, alpha = rgba[i * 4 + 3];
      if (alpha < 128) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
      sx += x + 0.5; sy += y + 0.5; count++;
      if (alpha === 255 && x && y && x < width - 1 && y < height - 1) {
        distance[i] = 1 + Math.min(distance[i-1], distance[i-width-1], distance[i-width], distance[i-width+1]);
      }
    }
  }
  if (!count) return;
  const cx = sx / count, cy = sy / count;
  const rx = (right - left + 1) / 2, ry = (bottom - top + 1) / 2;
  const radius = Math.min(rx, ry);
  const weights = new Uint8Array(width * height);
  for (let y = height - 2; y > 0; y--) {
    for (let x = width - 2; x > 0; x--) {
      const i = y * width + x;
      if (!distance[i]) continue;
      const d = distance[i] = Math.min(distance[i], 1 + Math.min(
        distance[i+1], distance[i+width-1], distance[i+width], distance[i+width+1]));
      if (d <= 2) continue;
      const t = Math.min(1, (d - 2) / (radius * 0.4));
      const r2 = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      weights[i] = Math.round(255 * Math.exp(-2.4 * r2) * t * t * (3 - 2 * t));
    }
  }
  return { width, height, cx, cy, rx, ry, weights };
}

export type WarpField = NonNullable<ReturnType<typeof makeWarpField>>;

export class PointerWarp {
  x = 0;
  y = 0;
  private targetX = 0;
  private targetY = 0;
  private engaged = false;
  private speed = 0;
  private recoil?: { time: number; x: number; y: number; kickX: number; kickY: number; decay: number };

  constructor(private field: WarpField, private innerScale = 0.5, private strength = 0.17) {}

  private get limit() {
    return Math.min(this.field.rx, this.field.ry) * this.strength;
  }

  private contains(x: number, y: number): boolean {
    const { width, height, weights } = this.field;
    return x >= 0 && y >= 0 && x < width && y < height
      && weights[Math.floor(y) * width + Math.floor(x)] > 0;
  }

  private release(kickX = 0, kickY = 0): void {
    const decay = kickX || kickY ? 9 : 13 - 3.5 * this.speed;
    this.recoil = { time: 0, x: this.x, y: this.y, kickX, kickY, decay };
    this.engaged = false;
    this.speed = this.targetX = this.targetY = 0;
  }

  /** The caller checks the click mask. Accept the entire patch, not just the drag zone. */
  click(x: number, y: number): boolean {
    if (!this.contains(x, y)) return false;
    const horizontal = Math.abs(this.x) > Math.abs(this.y);
    const offset = horizontal ? this.x : this.y;
    const kick = -Math.sign(offset || 1) * this.limit * 0.8;
    this.release(horizontal ? kick : 0, horizontal ? 0 : kick);
    return true;
  }

  private settle(ms: number): void {
    const r = this.recoil;
    if (!r) return;
    r.time += ms / 1000;
    const envelope = Math.exp(-r.decay * r.time);
    if (envelope * this.limit < 0.05) {
      this.recoil = undefined;
      this.x = this.y = 0;
      return;
    }
    // Evaluate from the release pose so the frequency is independent of the frame rate.
    const phase = r.time * (r.kickX || r.kickY ? 33 : 29);
    const wave = Math.cos(phase), impulse = Math.sin(phase);
    const rest = Math.exp(-30 * r.time);
    this.x = envelope * (r.x * (r.kickY ? rest : wave) + r.kickX * impulse);
    this.y = envelope * (r.y * (r.kickX ? rest : wave) + r.kickY * impulse);
  }

  // Hit-test against the moving artwork, but only actual mouse travel drives the pull.
  update(x: number, y: number, dx: number, dy: number, ms: number): void {
    const { cx, cy, rx, ry } = this.field;
    const inside = this.contains(x, y) && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= this.innerScale ** 2;
    if (this.engaged) {
      const velocity = Math.hypot(dx, dy) * 1000 / Math.max(1, ms);
      this.speed += (Math.min(1, velocity / (8 * Math.min(rx, ry))) - this.speed) * (1 - Math.exp(-ms / 45));
      if (!inside) this.release();
    }
    const recoil = this.recoil;
    // Let the initial kick play through small pointer movements on release.
    if (recoil && (recoil.kickX || recoil.kickY) && recoil.time < 0.12) return this.settle(ms);
    if (inside && (x - cx) * dx + (y - cy) * dy < (dx * dx + dy * dy) / 2) {
      this.engaged = true;
      this.recoil = undefined;
    }
    if (!this.engaged) return this.settle(ms);
    const tx = this.targetX + dx * 0.5, ty = this.targetY + dy * 0.5;
    const divisor = Math.max(1, Math.hypot(tx, ty) / this.limit);
    this.targetX = tx / divisor;
    this.targetY = ty / divisor;
    const ease = 1 - Math.exp(-ms / 45);
    this.x += (this.targetX - this.x) * ease;
    this.y += (this.targetY - this.y) * ease;
  }
}
