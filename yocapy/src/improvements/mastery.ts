/**
 * Adaptive difficulty and mastery tracking for the 10 lessons.
 *
 * Today each lesson draws randomly from one fixed pool. With this module
 * every skill has three levels. The child moves up after 3 first-try correct
 * answers in a row and down after 2 misses among the last 3. A mastery score
 * (exponentially weighted first-try accuracy) drives the practice mix and the
 * parent report.
 *
 * State is plain JSON, designed for `localStorage["yocapy_mastery_v1"]`, and
 * is included in the save code (save-code.ts).
 */
import {
  addition, subtraction, makeTen, numberLine, compare, shop, lostNumber,
  double, melonParty, buildingCapy, SHOP_ITEMS, type LessonId, LESSON_IDS, type Shape,
} from "../math-engine.ts";

export type Level = 1 | 2 | 3;
export const MASTERY_STORAGE_KEY = "yocapy_mastery_v1";

/** Problem parameters per lesson and level, ordered from easy to hard. */
export const LEVEL_POOLS: Record<LessonId, Record<Level, number[][] | [string, Shape][]>> = {
  // sums up to 5, sums up to 10, crossing ten
  "apple-tree": { 1: [[1, 1], [2, 1], [2, 2], [3, 1], [1, 3], [3, 2], [2, 3], [4, 1]], 2: [[3, 4], [5, 2], [2, 5], [5, 4], [3, 5], [6, 3], [4, 4], [6, 2]], 3: [[7, 4], [8, 3], [6, 5], [8, 5], [7, 6], [8, 6], [5, 6]] },
  // from 5 or less, from 10 taking a little, from 10 taking a lot
  "hungry-capy": { 1: [[3, 1], [4, 1], [4, 2], [5, 2], [5, 1], [5, 3]], 2: [[7, 2], [9, 4], [6, 2], [8, 3], [10, 2], [9, 3]], 3: [[10, 7], [9, 6], [8, 5], [10, 6], [7, 5], [10, 8]] },
  // number bonds: halves and near-ten first, then the tricky middle, then small reds
  "make-ten": { 1: [[5], [9], [8]], 2: [[7], [6], [4]], 3: [[3], [2], [1]] },
  "frog-jump": { 1: [[0, 2], [1, 2], [2, 3], [1, 3], [3, 2]], 2: [[2, 4], [4, 3], [1, 5], [5, 4], [3, 5], [6, 3]], 3: [[2, 6], [3, 7], [4, 6], [1, 8], [0, 9]] },
  // far apart, close, equal or off by one
  "big-potato": { 1: [[2, 8], [9, 3], [1, 7], [8, 2]], 2: [[3, 5], [6, 4], [7, 9], [5, 3]], 3: [[4, 4], [6, 7], [8, 8], [5, 6], [9, 8]] },
  // price
  "capys-shop": { 1: [[3], [4]], 2: [[5], [6]], 3: [[7], [8]] },
  // [start, step, missingIndex]: +1, then +2, then +5 or a gap in the middle
  "lost-number": { 1: [[1, 1, 4], [3, 1, 4], [5, 1, 3], [2, 1, 2]], 2: [[2, 2, 2], [4, 2, 2], [6, 2, 1], [1, 2, 3]], 3: [[5, 5, 2], [0, 5, 3], [10, 5, 1], [3, 2, 1]] },
  "double-trouble": { 1: [[1], [2]], 2: [[3], [4]], 3: [[5], [6]] },
  // [total, friends]
  "melon-party": { 1: [[2, 2], [4, 2]], 2: [[6, 2], [8, 2], [10, 2]], 3: [[6, 3], [9, 3]] },
  // [blueprint, shape]: circle and triangle, then square, then rectangle
  "building-capy": { 1: [["house", "triangle"], ["wagon", "circle"], ["house", "circle"]], 2: [["tower", "square"], ["wagon", "square"], ["bridge", "triangle"]], 3: [["bridge", "rectangle"], ["wagon", "rectangle"]] },
};

/** Builds a problem with the original engine's generators. */
export function makeProblem(lesson: LessonId, params: any[]) {
  switch (lesson) {
    case "apple-tree": return addition(params[0], params[1]);
    case "hungry-capy": return subtraction(params[0], params[1]);
    case "make-ten": return makeTen(params[0]);
    case "frog-jump": return numberLine(params[0], params[1]);
    case "big-potato": return compare(params[0], params[1]);
    case "capys-shop": {
      const item = SHOP_ITEMS.find((i) => i.price === params[0]) ?? SHOP_ITEMS[0];
      return shop(item.id, item.price);
    }
    case "lost-number": return lostNumber(params[0], params[1], params[2]);
    case "double-trouble": return double(params[0]);
    case "melon-party": return melonParty(params[0], params[1]);
    case "building-capy": return buildingCapy(params[0], params[1]);
  }
}

export interface SkillState {
  level: Level;
  /** 0..1, exponentially weighted first-try accuracy */
  score: number;
  attempts: number;
  firstTryCorrect: number;
  streak: number;
  /** last results, newest last, max 5 */
  recent: boolean[];
  /** last params, so the same problem never repeats twice in a row */
  lastKey?: string;
  lastPlayed?: string; // YYYY-MM-DD
}

export interface MasteryState {
  version: 1;
  skills: Partial<Record<LessonId, SkillState>>;
}

export const emptyMastery = (): MasteryState => ({ version: 1, skills: {} });
const freshSkill = (): SkillState => ({ level: 1, score: 0, attempts: 0, firstTryCorrect: 0, streak: 0, recent: [] });

const ALPHA = 0.3;

/**
 * Records one problem. Only the first try counts toward mastery, so a child
 * who guesses through all four options isn't rewarded.
 */
export function recordResult(state: MasteryState, lesson: LessonId, firstTryCorrect: boolean, today = isoDate()): MasteryState {
  const s = { ...(state.skills[lesson] ?? freshSkill()) };
  s.attempts += 1;
  if (firstTryCorrect) s.firstTryCorrect += 1;
  s.score = s.score * (1 - ALPHA) + (firstTryCorrect ? ALPHA : 0);
  s.recent = [...s.recent, firstTryCorrect].slice(-5);
  s.streak = firstTryCorrect ? s.streak + 1 : 0;
  s.lastPlayed = today;

  if (s.streak >= 3 && s.level < 3) {
    s.level = (s.level + 1) as Level;
    s.streak = 0;
    s.recent = [];
  } else if (s.recent.slice(-3).filter((r) => !r).length >= 2 && s.level > 1) {
    s.level = (s.level - 1) as Level;
    s.streak = 0;
    s.recent = [];
  }
  return { ...state, skills: { ...state.skills, [lesson]: s } };
}

/** Picks the next problem for a lesson at the child's current level. */
export function nextProblem(state: MasteryState, lesson: LessonId, rng: () => number = Math.random) {
  const s = state.skills[lesson] ?? freshSkill();
  const pool = LEVEL_POOLS[lesson][s.level] as any[][];
  const options = pool.filter((p) => JSON.stringify(p) !== s.lastKey);
  const params = options[Math.floor(rng() * options.length)] ?? pool[0];
  return { lesson, level: s.level, key: JSON.stringify(params), problem: makeProblem(lesson, params)! };
}

/** Remember which params were shown (call when a problem is displayed). */
export function markShown(state: MasteryState, lesson: LessonId, key: string): MasteryState {
  const s = { ...(state.skills[lesson] ?? freshSkill()), lastKey: key };
  return { ...state, skills: { ...state.skills, [lesson]: s } };
}

export type SkillStatus = "new" | "practicing" | "secure";
export function skillStatus(s?: SkillState): SkillStatus {
  if (!s || s.attempts < 3) return "new";
  return s.level === 3 && s.score >= 0.6 ? "secure" : "practicing";
}

/**
 * Lessons ordered by how much they need practice: practicing skills with the
 * lowest score first, then unplayed lessons in curriculum order, then secure
 * skills that haven't been played for the longest time (spaced review).
 */
export function practiceOrder(state: MasteryState, today = isoDate()): LessonId[] {
  const days = (d?: string) => (d ? Math.round((Date.parse(today) - Date.parse(d)) / 864e5) : 0);
  const rank = (id: LessonId): [number, number] => {
    const s = state.skills[id];
    const st = skillStatus(s);
    if (st === "practicing") return [0, s!.score];
    if (st === "new") return [1, LESSON_IDS.indexOf(id)];
    return [2, -days(s!.lastPlayed)];
  };
  return [...LESSON_IDS].sort((a, b) => {
    const [ra, va] = rank(a), [rb, vb] = rank(b);
    return ra - rb || va - vb;
  });
}

/** Tolerant loader for localStorage contents. */
export function loadMastery(raw: string | null): MasteryState {
  try {
    const v = JSON.parse(raw ?? "null");
    if (!v || v.version !== 1 || typeof v.skills !== "object") return emptyMastery();
    const skills: MasteryState["skills"] = {};
    for (const id of LESSON_IDS) {
      const s = v.skills[id];
      if (!s || typeof s !== "object") continue;
      const level = [1, 2, 3].includes(s.level) ? s.level : 1;
      skills[id] = {
        ...freshSkill(),
        level,
        score: Math.min(1, Math.max(0, Number(s.score) || 0)),
        attempts: Math.max(0, s.attempts | 0),
        firstTryCorrect: Math.max(0, s.firstTryCorrect | 0),
        streak: Math.max(0, s.streak | 0),
        recent: Array.isArray(s.recent) ? s.recent.filter((r: unknown) => typeof r === "boolean").slice(-5) : [],
        lastKey: typeof s.lastKey === "string" ? s.lastKey : undefined,
        lastPlayed: typeof s.lastPlayed === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.lastPlayed) ? s.lastPlayed : undefined,
      };
    }
    return { version: 1, skills };
  } catch {
    return emptyMastery();
  }
}

export function isoDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
