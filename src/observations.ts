import tips from "../production/chotu/observations.json";
export const observationVersion =
  "8a737445e367611cced76d2dca8d68383325d4031880be2f0d2e6ad2b6395021";
export type Mistake = keyof typeof tips;
export type Observation = {
  code: Mistake;
  count: number;
  detail: string;
  previous?: Mistake;
  lastAdvice?: number;
};
export class Notebook {
  private scope = "";
  private recent: { code: Mistake; detail: string; advice?: number }[] = [];
  remember(variant: number) {
    const last = this.recent.at(-1);
    if (last) last.advice = variant;
  }
  enter(scope: string) {
    if (this.scope === scope) return;
    this.scope = scope;
    this.recent.length = 0;
  }
  add(code: Mistake, detail = "") {
    this.recent.push({ code, detail });
    if (this.recent.length > 6) this.recent.shift();
  }
  clear() {
    this.recent.length = 0;
  }
  read(): Observation | undefined {
    const last = this.recent.at(-1);
    if (!last) return;
    const count = this.recent.filter(
      (e) => e.code === last.code && e.detail === last.detail,
    ).length;
    const past = this.recent
      .slice(0, -1)
      .reverse()
      .find(
        (e) =>
          e.code === last.code &&
          e.detail === last.detail &&
          e.advice !== undefined,
      );
    return {
      code: last.code,
      detail: last.detail,
      count,
      previous: this.recent.at(-2)?.code,
      lastAdvice: past?.advice,
    };
  }
}
export const notes = new Notebook();
export function miss(code: Mistake, detail = "") {
  notes.add(code, detail);
}
export function describe(o: Observation) {
  const prefix =
    o.count === 2
      ? "That happened twice. "
      : o.count > 2
        ? "I’ve seen that " + o.count + " times recently. "
        : "";
  return prefix + tips[o.code][0] + (o.detail ? " " + o.detail : "");
}
export function strategy(o: Observation, i: number) {
  return tips[o.code][1 + i];
}
export function songMiss(target: number[], input: number[]) {
  const i = target.findIndex((v, j) => v !== input[j]);
  if (i < 0) {
    notes.clear();
    return;
  }
  const same = [...target].sort().join() === [...input].sort().join();
  miss(
    same ? "order" : "glyph",
    same&&i>=target.length-2?"The opening was steady.":"The first difference was on beat " + (i + 1) + ".",
  );
}
