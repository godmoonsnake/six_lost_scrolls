// VITE_GAME_FEEL=0 restores the original controller and presentation.
export const feel = {
  enabled: import.meta.env.VITE_GAME_FEEL !== "0",
  hz: 60,
  fallRatio: 1.4,
  hangFrames: 1,
  tapHeight: 0.72,
  lipTolerance: 2,
  approach: 48,
  hardLanding: 720,
  landingFrames: 7,
  squash: 0.075,
  holdFrames: 2,
  shake: [2, -2, 1, -1, 0],
} as const;

export const exploration = (scene: string, part = -1) =>
  feel.enabled && (scene === "bazaar" || (scene === "dholavira" && part === 1));

// The legacy semi-implicit step is still the reach envelope. Keep the same
// zero crossings at takeoff and landing, including fractional flight times.
export class Jump {
  private frame = 0;
  private released = -1;
  private start = 0;
  private peak = 0;
  private rise = 0;
  private fall = 0;
  private duration = 0;
  private gravity = 0;
  private velocity = 0;
  reference = 0;
  active = false;
  falling = false;

  begin(y: number, speed: number, gravity: number) {
    this.start = this.reference = y;
    this.velocity = -speed;
    this.gravity = gravity;
    this.frame = 0;
    this.released = -1;
    this.falling = false;
    this.active = true;
    this.duration = 2 * speed * feel.hz / gravity - 1;
    this.peak = gravity * (this.duration / feel.hz) ** 2 / 8;
    this.fall = (this.duration - feel.hangFrames) / (1 + Math.sqrt(feel.fallRatio));
    this.rise = this.duration - feel.hangFrames - this.fall;
  }
  step(held: boolean) {
    this.velocity += this.gravity / feel.hz;
    this.reference += this.velocity / feel.hz;
    if (!held && this.released < 0) this.released = this.frame;
    const t = ++this.frame;
    this.falling = t > this.rise + feel.hangFrames;
    if (t >= this.duration) return this.reference;
    const phase = t < this.rise ? (this.rise - t) / this.rise
      : Math.max(0, (t - this.rise - feel.hangFrames) / this.fall);
    // A release removes only the remaining rise, never height already gained.
    const remaining = this.released < 0 ? 0 : Math.max(0, 1 - this.released / this.rise);
    const cut = (1 - feel.tapHeight) * remaining ** 2;
    const height = t < this.rise
      ? 1 - phase ** 2 - Math.max(0, cut - (1 - feel.tapHeight) * phase ** 2)
      : (1 - phase ** 2) * (1 - cut);
    return this.start - this.peak * height;
  }
  get descending() { return this.velocity >= 0; }
  get speed() { return this.velocity; }

  // Blend back to the protected trajectory at a contact plane so neither
  // short nor full jumps gain or lose a frame of ledge eligibility.
  protect(y: number, plane: number, gap = 0) {
    if (gap >= feel.approach) return y;
    const margin = Math.abs(this.reference - plane) * 0.75;
    const protectedY = this.reference + Math.max(-margin, Math.min(margin, y - this.reference));
    return protectedY + (y - protectedY) * Math.max(0, gap) / feel.approach;
  }
  lip(y: number, plane: number) {
    return !this.descending && y > plane && y - plane <= feel.lipTolerance ? plane : y;
  }
}

export class Feedback {
  private landing = 0;
  private impact = 0;
  reset() { this.landing = this.impact = 0; }
  tick() {
    if (this.landing && !this.stopped) this.landing--;
    if (this.impact) this.impact--;
  }
  land() { this.landing = feel.landingFrames; }
  hit() { this.impact = feel.shake.length; }
  get stopped() { return this.impact > feel.shake.length - feel.holdFrames; }
  offset(quiet: boolean) {
    return quiet || !this.impact ? 0 : feel.shake[feel.shake.length - this.impact];
  }
  pose(c: CanvasRenderingContext2D, x: number, y: number, quiet: boolean) {
    if (!this.landing || quiet) return;
    const k = feel.squash * (this.landing / feel.landingFrames) ** 2;
    c.translate(x, y);
    c.scale(1 + k * 0.6, 1 - k);
    c.translate(-x, -y);
  }
}
