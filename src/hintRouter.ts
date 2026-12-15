export type RequestBody = {
  puzzle: string;
  round: number;
  attempts: number[][];
  tier: number;
};
type Choice = {
  kind: string;
  tier: number;
  variant: number;
  version: string;
  device?: string;
};
export type Local = (payload: RequestBody) => Promise<Choice | null>;
export const contentVersion =
  "7312350b7d605cebf0c9b963bc4d513ce69dc7cc27ed4af1c3c4ef9d99647dc2";
export function defaultOnline(desktop: boolean) {
  return !desktop;
}
export async function chooseHint(
  payload: RequestBody,
  kind: "order" | "glyph",
  desktop: boolean,
  local: Local | undefined,
  online: boolean,
  url: string,
) {
  const start = performance.now();
  const fallback = { variant: 1, source: "Local", detail: "Offline hint" };
  const valid = (r: Choice) =>
    r.version === contentVersion &&
    r.kind === kind &&
    r.tier === payload.tier &&
    [0, 1].includes(r.variant);
  async function bounded<T>(
    end: number,
    run: (signal: AbortSignal) => Promise<T>,
  ) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const left = end - performance.now();
    if (left <= 0) return null;
    try {
      const limit = new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          controller.abort();
          resolve(null);
        }, left);
      });
      const value = await Promise.race([limit, run(controller.signal)]);
      return performance.now() < end ? value : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
  if (desktop && local) {
    const r = await bounded(start + (online ? 2000 : 2500), () =>
      local(payload),
    );
    if (r != null) {
      if (!valid(r) || !r.device || !/^(NPU|GPU|CPU)(\.\d+)?$/.test(r.device))
        return fallback;
      return {
        variant: r.variant,
        source: "Live AI",
        detail: r.device + " (local)",
      };
    }
  }
  if (online && url) {
    const r = await bounded(start + 2500, async (signal) => {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal,
      });
      if (!response.ok) return null;
      const data = await response.json();
      return { ...data, version: response.headers.get("X-Hint-Version") };
    });
    if (r && valid(r))
      return { variant: r.variant, source: "Live AI", detail: "Cloud" };
  }
  return fallback;
}
export function noticed(
  target: number[],
  attempts: number[][],
  kind: "order" | "glyph",
) {
  const last = attempts.at(-1);
  if (!last) return "you’re learning the song";
  const misses = target.flatMap((v, i) => (last[i] === v ? [] : [i]));
  if (kind === "order") {
    if (misses.length !== 2) return "the notes changed order";
    const [a, b] = misses;
    return a === target.length - 2 && b === target.length - 1
      ? "you swapped the last two notes"
      : "you swapped notes " + (a + 1) + " and " + (b + 1);
  }
  const repeated = misses.find((i) => attempts.at(-2)?.[i] === last[i]);
  if (repeated !== undefined)
    return "the same carving changed at beat " + (repeated + 1) + " twice";
  return "a different carving at beat " + (misses[0] + 1);
}
