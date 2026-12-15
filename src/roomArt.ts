import { quality } from "./canvasQuality";
// All compressed sources keep their existing lifetime. Only the decoded working
// set is bounded. The optional room pack flag never changes the default fetch list.
const exhibits = new Set([
  "tanks",
  "arrival2",
  "regatta",
  "deck",
  "opponents",
  "stance",
  "ravine",
  "keeper",
  "baori",
  "mela",
  "solar",
  "guru",
  "reunion",
]);
export function artGroup(file: string) {
  const name = file.split("/").at(-1)!.split(".")[0];
  const region = file.startsWith("../") ? file.split("/")[1] : "hampi";
  return region === "hampi" || region === "hub" || exhibits.has(name)
    ? "shared"
    : region;
}
export class RoomArt {
  costume?: ReadonlyMap<HTMLImageElement, HTMLCanvasElement>;
  private lane = new Map<HTMLImageElement, HTMLCanvasElement>();
  releaseLane() {
    for (const layer of this.lane.values()) layer.width = layer.height = 0;
    this.lane.clear();
  }
  warmLane(images: Record<string, HTMLImageElement>, facades: string[]) {
    // Pre-rasterize only the live facade states and shared travel layers.
    // Original pixel dimensions preserve the camera's own scaling.
    for (const id of [...facades, "treehub", "studyhouse", "laneground",
      "meeralane", "meeramotes", "cast", "tiles", "journal"]) {
      const image = images[id];
      if (!image?.naturalWidth) continue;
      const layer = document.createElement("canvas");
      layer.width = image.naturalWidth;
      layer.height = image.naturalHeight;
      const g = layer.getContext("2d");
      if (!g) continue;
      g.drawImage(image, 0, 0);
      this.lane.set(image, layer);
    }
  }
  private sets = new Map<string, HTMLImageElement[]>();
  private bitmap = new Map<HTMLImageElement, ImageBitmap>();
  private prepared = new Set<string>();
  private current = "";
  register(file: string, image: HTMLImageElement) {
    const group = artGroup(file);
    if (!this.sets.has(group)) this.sets.set(group, []);
    this.sets.get(group)!.push(image);
  }
  needed(group: string) {
    return this.sets.has(group) && !this.prepared.has(group);
  }
  async prepare(group: string) {
    if (!this.needed(group)) return;
    const queue = [...this.sets.get(group)!];
    const run = async () => {
      while (queue.length) {
        const image = queue.pop()!;
        try {
          await image.decode();
          if (
            quality.name !== "HIGH" &&
            !image.src.includes(".svg") &&
            typeof createImageBitmap === "function"
          ) {
            const bitmap = await createImageBitmap(image);
            this.bitmap.set(image, bitmap);
          }
        } catch {
          /* Keep the original image and existing missing-media fallback. */
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, run));
    if (this.current && this.current !== group) {
      for (const image of this.sets.get(this.current)!) {
        this.bitmap.get(image)?.close();
        this.bitmap.delete(image);
      }
      this.prepared.delete(this.current);
    }
    if (group !== "shared") this.current = group;
    this.prepared.add(group);
  }
  attach(ctx: CanvasRenderingContext2D) {
    const owner = this;
    const original = ctx.drawImage,
      cache = this.bitmap, lane = this.lane;
    ctx.drawImage = function (
      this: CanvasRenderingContext2D,
      source: CanvasImageSource,
    ) {
      const replacement =
        owner.costume?.get(source as HTMLImageElement) ??
        lane.get(source as HTMLImageElement) ??
        (quality.name !== "HIGH" && cache.get(source as HTMLImageElement));
      if (replacement) arguments[0] = replacement;
      Reflect.apply(original, this, arguments);
    } as typeof ctx.drawImage;
  }
}
