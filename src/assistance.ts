import {
  observationVersion,
  describe,
  strategy,
  type Observation,
} from "./observations";
import catalogue from "../production/chotu/coach.json";
export type Task = keyof typeof catalogue;
export type Snapshot = {
  observation?: Observation;
  task: Task;
  signal: 0 | 1;
  region: number;
  phase: number;
  done: boolean;
};
export const version =
  "20122056e0cb2615e6624720b5a936fc0a9953246f683f2098297912db0a3c1c";
export const routes: Record<string, Record<number, Task>> = {
  dholavira: {
    1: "ruins",
    2: "water",
    3: "water",
    4: "water",
    5: "seals",
    6: "storm",
    7: "storm",
    8: "storm",
    10: "dive",
    12: "flood",
  },
  kerala: {
    1: "training",
    2: "spar",
    3: "pearls",
    4: "race",
    5: "captain",
    6: "captain",
    7: "captain",
    9: "chest",
  },
  meghalaya: {
    1: "roots",
    2: "roots",
    3: "trail",
    4: "climb",
    6: "bridge",
    8: "ladder",
  },
  abhaneri: {
    1: "puppet",
    2: "puppet",
    3: "puppet",
    5: "stairs",
    6: "pool",
    8: "stealth",
    9: "lantern",
    11: "lift",
    13: "strings",
  },
  konark: {
    1: "mirrors",
    2: "mirrors",
    3: "mirrors",
    5: "dance",
    6: "reverse",
    7: "gifts",
    9: "lenses",
    10: "lenses",
    11: "roof",
    12: "horse",
    14: "library",
    19: "collector",
    20: "floodWard",
    21: "orb",
  },
};
export function rowing(offsets: number[]): Task {
  const recent = offsets.slice(-6);
  if (recent.length >= 4) {
    if (recent.every((x) => x < -0.09)) return "early";
    if (recent.every((x) => x > 0.09)) return "late";
  }
  return "race";
}
export function truthfulHint(line: string, target: number[], last?: number[]) {
  if (
    line === "Did those last two trade places?" &&
    (!last ||
      !target.every(
        (v, i) =>
          v === last[i < target.length - 2 ? i : 2 * target.length - 3 - i],
      ))
  )
    return "Listen for the order of the sounds. Trace each beat as it plays.";
  return line;
}
type Evidence = Omit<Observation, "detail"> & { hash: string };
type Payload = {
  evidence?: Evidence;
  puzzle: "coach";
  task: Task;
  signal: number;
  tier: number;
  version: string;
  focus: number;
  done: boolean;
};
type Reply = {
  evidence?: Evidence;
  kind: string;
  focus: number;
  done: boolean;
  signal: number;
  tier: number;
  variant: number;
  version: string;
  device: string;
  score: number;
};
type Choose = (p: Payload) => Promise<Reply | null>;
export async function coach(
  s: Snapshot,
  repeat = false,
  choose?: Choose,
  fixed = false,
  focus = 0,
) {
  const started = performance.now();
  const tier = Number(repeat);
  const pair = catalogue[s.task];
  const payload: Payload = {
    puzzle: "coach",
    task: s.task,
    signal: s.signal,
    tier,
    version,
    focus,
    done: s.done,
  };
  const o = s.done ? undefined : s.observation;
  if (o)
    payload.evidence = {
      hash: observationVersion,
      code: o.code,
      count: o.count,
      previous: o.previous,
    };
  const finish = (source: string, index: number, reason = "") => {
    const variant =
      o && source !== "Fixed" && o.lastAdvice === index && !focus
        ? 1 - index
        : index;
    return {
      task: s.task,
      phase: s.phase,
      source,
      variant,
      reason,
      ms: Math.round(performance.now() - started),
      line:
        o && source !== "Fixed"
          ? describe(o) + " " + strategy(o, variant)
          : pair[variant][1],
      baseline: pair[s.signal][1],
      topic: pair[s.signal][0],
    };
  };
  const fallback = (reason: string) => finish("Offline hint", s.signal, reason);
  if (fixed) return finish("Fixed", s.signal);
  if (!choose) return fallback("No desktop worker");
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const r = await Promise.race([
      choose(payload),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 2500);
      }),
    ]);
    if (performance.now() - started >= 2500) return fallback("Deadline");
    if (!r) return fallback("Worker unavailable");
    if (
      (o
        ? r.evidence?.hash !== observationVersion ||
          r.evidence.code !== o.code ||
          r.evidence.previous !== o.previous ||
          r.evidence.count !== o.count
        : !!r.evidence) ||
      r.focus !== focus ||
      r.done !== s.done ||
      r.kind !== s.task ||
      r.version !== version ||
      r.signal !== s.signal ||
      r.tier !== tier ||
      !Number.isFinite(r.score) ||
      ![0, 1].includes(r.variant) ||
      !/^(CPU|GPU|NPU)(\.\d+)?$/.test(r.device)
    )
      return fallback("Invalid local result");
    return finish("OpenVINO · " + r.device + " (local)", r.variant);
  } catch {
    return fallback("Worker error");
  } finally {
    clearTimeout(timer);
  }
}
export function ask(s: Snapshot, repeat = false, fixed = false, focus = 0) {
  return coach(
    s,
    repeat,
    (window as Window & { chotu?: { choose: Choose } }).chotu?.choose,
    fixed,
    focus,
  );
}
export function alternative(task: Task, variant: number) {
  return catalogue[task][1 - variant][1];
}
