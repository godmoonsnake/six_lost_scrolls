// Tileable multi-octave noise. Render the moving density field at quarter scale.
const noise = new Float32Array(256 * 256);
let seed = 8741;
for (let i = 0; i < noise.length; i++) {
  seed = (seed * 16807) % 2147483647;
  noise[i] = seed / 2147483647;
}
function sample(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y);
  let u = x - i,
    v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const l = i & 255,
    r = (i + 1) & 255,
    a = (j & 255) << 8,
    b = ((j + 1) & 255) << 8;
  return (
    (noise[a + l] * (1 - u) + noise[a + r] * u) * (1 - v) +
    (noise[b + l] * (1 - u) + noise[b + r] * u) * v
  );
}
export class Squall {
  canvas = document.createElement("canvas");
  ctx = this.canvas.getContext("2d")!;
  field = this.ctx.createImageData(320, 180);
  last = -1;
  constructor() {
    this.canvas.width = 320;
    this.canvas.height = 180;
  }
  draw(c: CanvasRenderingContext2D, t: number, progress: number) {
    const front = 45 + progress * 290;
    const frame = Math.floor(t * 24) + Math.floor(progress * 320) * 10000;
    if (frame !== this.last) {
      this.last = frame;
      const data = this.field.data;
      for (let y = 0; y < 180; y++) {
        const curl = sample(t * 0.62, y * 0.036) * 36;
        for (let x = 0; x < 320; x++) {
          const k = (320 * y + x) * 4;
          const dist = front - x + curl - 19;
          if (dist < -55) {
            data[k + 3] = 0;
            continue;
          }
          const a = x * 0.026 - t * 0.72,
            b = y * 0.032 + t * 0.21;
          const broad = sample(a, b);
          const detail = sample(
            a * 2.8 + broad * 1.65 + t * 0.45,
            b * 2.8 - broad * 1.1,
          );
          const grit =
            sample(a * 8 + detail * 2, b * 8 + t * 1.4) * 0.7 +
            sample(a * 19, b * 19) * 0.3;
          const mass =
            dist + (broad - 0.5) * 56 + (detail - 0.5) * 25 + (grit - 0.5) * 12;
          const light =
            0.22 +
            detail * 0.43 +
            grit * 0.35 +
            Math.exp(-Math.abs(mass) * 0.053) * 0.47 -
            broad * 0.32;
          data[k] = 106 + light * 137;
          data[k + 1] = 34 + light * 121;
          data[k + 2] = 9 + light * 72;
          data[k + 3] =
            Math.min(1, Math.max(0, (mass + 15) / 26)) *
            (mass < 28 ? 225 : 165 + 50 * detail);
        }
      }
      this.ctx.putImageData(this.field, 0, 0);
    }
    c.drawImage(this.canvas, 0, 0, 1280, 720);
    for (let i = 0; i < 370; i++) {
      const span = front * 4 + 200,
        x = (i * 137 + t * (210 + (i % 9) * 45)) % span,
        y = (i * 337 + Math.sin(i + t * 4) * 14 + 720) % 720;
      c.fillStyle = i % 3 ? "#ffdc9399" : "#652609b0";
      c.fillRect(x, y, 1 + (i % 7), 1 + (i % 3));
    }
  }
}
