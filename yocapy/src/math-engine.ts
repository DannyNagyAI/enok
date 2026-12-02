/**
 * YoCapy math engine — reconstructed from the production bundle
 * `assets/math-engine-DQP3D3k8.js` (yocapy.com, 2026-12-02).
 *
 * Every function here is a 1:1 rename of a minified function. The original
 * export letter is noted in each doc comment, and `golden.test.ts` checks
 * this file against the original bundle on a grid of inputs.
 */

// ---------------------------------------------------------------- catalogue

export const LESSON_IDS = [
  "apple-tree",
  "hungry-capy",
  "make-ten",
  "frog-jump",
  "big-potato",
  "capys-shop",
  "lost-number",
  "double-trouble",
  "melon-party",
  "building-capy",
] as const; // export `n`
export type LessonId = (typeof LESSON_IDS)[number];

export interface LessonMeta {
  id: LessonId;
  number: string;
  available: boolean;
  skillKey: string;
  titleKey: string;
  subtitleKey: string;
}

const meta = (id: LessonId, number: string, skill: string, camel: string): LessonMeta => ({
  id,
  number,
  available: true,
  skillKey: `skill.${skill}`,
  titleKey: `lesson.${camel}.title`,
  subtitleKey: `lesson.${camel}.short`,
});

/** export `t` */
export const LESSONS: LessonMeta[] = [
  meta("apple-tree", "01", "addition", "appleTree"),
  meta("hungry-capy", "02", "subtraction", "hungryCapy"),
  meta("make-ten", "03", "numberBonds", "makeTen"),
  meta("frog-jump", "04", "numberLines", "frogJump"),
  meta("big-potato", "05", "comparing", "bigPotato"),
  meta("capys-shop", "06", "money", "capysShop"),
  meta("lost-number", "07", "missingNumbers", "lostNumber"),
  meta("double-trouble", "08", "doubling", "doubleTrouble"),
  meta("melon-party", "09", "halves", "melonParty"),
  meta("building-capy", "10", "geometry", "buildingCapy"),
];

/** export `o` and `r` (two identical arrays in the bundle) */
export const COIN_VALUES = [1, 2, 5] as const;

/** export `s` */
export const SHOP_ITEMS = [
  { id: "apple", price: 3, nameKey: "l6.item.apple" },
  { id: "sunflower", price: 4, nameKey: "l6.item.sunflower" },
  { id: "carrot", price: 5, nameKey: "l6.item.carrot" },
  { id: "berries", price: 6, nameKey: "l6.item.berries" },
  { id: "melon", price: 7, nameKey: "l6.item.melon" },
  { id: "honey", price: 8, nameKey: "l6.item.honey" },
] as const;

export type Shape = "triangle" | "square" | "rectangle" | "circle";
/** export `i` */
export const SHAPES: Shape[] = ["triangle", "square", "rectangle", "circle"];
/** export `a` */
export const SHAPE_INFO: Record<Shape, { id: Shape; corners: number; sides: number }> = {
  triangle: { id: "triangle", corners: 3, sides: 3 },
  square: { id: "square", corners: 4, sides: 4 },
  rectangle: { id: "rectangle", corners: 4, sides: 4 },
  circle: { id: "circle", corners: 0, sides: 0 },
};

export type BlueprintId = "house" | "bridge" | "wagon" | "tower";
interface Slot { id: string; shape: Shape; partKey: string }
const slot = (id: string, shape: Shape): Slot => ({ id, shape, partKey: `l10.part.${id}` });
const BLUEPRINTS: Record<BlueprintId, { id: BlueprintId; slots: Slot[]; defaultFocus: Shape }> = {
  house: { id: "house", slots: [slot("roof", "triangle"), slot("wall", "square"), slot("window", "circle")], defaultFocus: "triangle" },
  bridge: { id: "bridge", slots: [slot("flag", "triangle"), slot("plank", "rectangle"), slot("pillar", "square")], defaultFocus: "rectangle" },
  wagon: { id: "wagon", slots: [slot("crate", "square"), slot("bed", "rectangle"), slot("wheel", "circle")], defaultFocus: "circle" },
  tower: { id: "tower", slots: [slot("spire", "triangle"), slot("lamp", "circle"), slot("base", "square")], defaultFocus: "square" },
};

// ---------------------------------------------------------------- helpers

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.trunc(v)));

/**
 * Four sorted answer choices including the correct one. Offsets are tried
 * in the order -2,-1,+1,+2,+3,-3,+4 and must stay within [min,max].
 * Can return fewer than 4 when the range is tight.
 */
export function makeChoices(answer: number, min = 0, max = 12): number[] {
  const set = new Set([answer]);
  for (const d of [-2, -1, 1, 2, 3, -3, 4]) {
    if (set.size >= 4) break;
    const c = answer + d;
    if (c >= min && c <= max) set.add(c);
  }
  return [...set].sort((a, b) => a - b);
}

// ---------------------------------------------------------------- problems

/** L1 Apple Tree. export `l` */
export function addition(start: number, add: number) {
  const s = clamp(start, 1, 8), a = clamp(add, 1, 6), answer = s + a;
  return { kind: "addition" as const, start: s, add: a, answer, choices: makeChoices(answer, 2, Math.max(12, answer + 2)) };
}

/** L2 Hungry Capy. export `v` */
export function subtraction(start: number, take: number) {
  const s = clamp(start, 3, 10), t = Math.max(1, Math.min(s - 1, Math.trunc(take))), answer = s - t;
  return { kind: "subtraction" as const, start: s, take: t, answer, choices: makeChoices(answer, 1, s) };
}

/** L3 Make Ten (ten-frame). export `m` */
export function makeTen(red: number) {
  const r = clamp(red, 1, 9), answer = 10 - r;
  return { kind: "make-ten" as const, redCount: r, answer, total: 10, choices: makeChoices(answer, 1, 9) };
}

/** L4 Frog Jump (0–10 number line). export `g` */
export function numberLine(start: number, jumps: number) {
  const s = clamp(start, 0, 8), maxJ = Math.max(1, 10 - s), j = Math.max(1, Math.min(maxJ, Math.trunc(jumps))), answer = s + j;
  return { kind: "number-line" as const, start: s, jumps: j, answer, max: 10, choices: makeChoices(answer, Math.max(1, s), 10) };
}

export type Cmp = ">" | "<" | "=";
/** export `c` */
export const compareSymbol = (a: number, b: number): Cmp => (a > b ? ">" : a < b ? "<" : "=");

/** L5 Big Potato (balance scale). export `d` */
export function compare(left: number, right: number) {
  const l = clamp(left, 1, 9), r = clamp(right, 1, 9);
  return { kind: "compare" as const, left: l, right: r, answer: compareSymbol(l, r), choices: [">", "=", "<"] as Cmp[] };
}

/** export `N` */
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
/** L6 coin check. export `x` */
export const payStatus = (paid: number, price: number) => (paid === price ? "exact" : paid < price ? "under" : "over");

/** L6 Capy's Shop. export `_` */
export function shop(item: string, price: number) {
  return { kind: "shop" as const, item, price: clamp(price, 2, 12), coins: COIN_VALUES };
}

/** Choices for skip-counting; offsets depend on the step. */
function sequenceChoices(answer: number, step: number): number[] {
  const set = new Set([answer]);
  const offsets = step === 5 ? [-5, -2, 2, 5, -1, 1, 3, -3, 10] : step === 2 ? [-2, -1, 1, 2, 3, -3, 4] : [-1, 1, 2, -2, 3, -3, 4];
  for (const d of offsets) {
    if (set.size >= 4) break;
    const c = answer + d;
    if (c >= 0 && c <= 40) set.add(c);
  }
  return [...set].sort((a, b) => a - b);
}

/** L7 Lost Number (stepping stones). export `p` */
export function lostNumber(start: number, step: number, missingIndex: number, length = 5) {
  const len = clamp(length, 4, 5), s = clamp(start, 0, 15), mi = clamp(missingIndex, 0, len - 1);
  const sequence = Array.from({ length: len }, (_, i) => s + i * step);
  const answer = sequence[mi] ?? s + mi * step;
  return { kind: "lost-number" as const, start: s, step, length: len, missingIndex: mi, sequence, answer, choices: sequenceChoices(answer, step) };
}

/** L8 Double Trouble. export `f` */
export function double(base: number) {
  const b = clamp(base, 1, 6), answer = b * 2;
  return { kind: "double" as const, base: b, answer, choices: makeChoices(answer, 1, 12) };
}

/** L9 Melon Party (fair sharing between 2 or 3 friends). export `h` */
export function melonParty(total: number, friends = 2) {
  const f = friends === 3 ? 3 : 2;
  const each = Math.max(1, Math.min(f === 2 ? 5 : 3, Math.round(Math.trunc(total) / f)));
  const t = each * f;
  return { kind: "melon-party" as const, total: t, friends: f, answer: each, choices: makeChoices(each, 1, Math.max(6, t)) };
}

/** L9 drag-to-share check. export `b` */
export function shareStatus(piles: number[], total: number): "incomplete" | "fair" | "unfair" {
  if (piles.length === 0) return "incomplete";
  const s = sum(piles);
  if (s < total) return "incomplete";
  const first = piles[0] ?? 0;
  return s === total && total % piles.length === 0 && piles.every((p) => p === first) ? "fair" : "unfair";
}

/** L10 Building Capy (count corners). export `u` */
export function buildingCapy(blueprint: string = "house", focus?: Shape) {
  const bp = BLUEPRINTS[blueprint as BlueprintId] ?? BLUEPRINTS.house;
  const target = focus && bp.slots.some((s) => s.shape === focus) ? focus : bp.defaultFocus;
  return { kind: "building-capy" as const, blueprint: bp.id, slots: bp.slots, targetShape: target, answer: SHAPE_INFO[target].corners, choices: [0, 2, 3, 4] };
}

/** export `y` */
export const isCorrect = <T>(given: T, expected: T) => given === expected;

// ---------------------------------------------------------------- random pickers
// Each picks a curated example, never repeating the previous one (`prev`).

type Rng = () => number;
function pick<T>(pool: T[], same: (x: T) => boolean, fallback: T, rng: Rng): T {
  const rest = pool.filter((x) => !same(x));
  return rest[Math.floor(rng() * rest.length)] ?? fallback;
}
const pairEq = (p?: number[]) => (x: number[]) => !!p && x.every((v, i) => v === p[i]);

const ADD_POOL = [[3, 4], [5, 2], [2, 5], [5, 4], [3, 5], [6, 3], [4, 4]];
const SUB_POOL = [[7, 2], [9, 4], [6, 2], [8, 5], [7, 4], [9, 3]];
const TEN_POOL = [7, 4, 8, 3, 5, 2];
const LINE_POOL = [[2, 4], [4, 3], [1, 5], [5, 4], [3, 5], [6, 3], [2, 6]];
const CMP_POOL = [[3, 7], [4, 4], [8, 5], [2, 6], [6, 6], [7, 4]];
const SEQ_POOL = [[2, 2, 2], [1, 2, 3], [5, 5, 2], [6, 2, 1], [3, 1, 3], [0, 5, 3], [4, 2, 2]];
const DOUBLE_POOL = [3, 4, 5, 1, 2];
const MELON_POOL = [[4, 2], [8, 2], [10, 2], [6, 3], [9, 3]];
const BUILD_POOL: [BlueprintId, Shape][] = [["bridge", "rectangle"], ["wagon", "circle"], ["tower", "square"], ["bridge", "triangle"], ["wagon", "square"], ["house", "circle"]];

/** export `S` */ export const randomAddition = (prev?: number[], rng: Rng = Math.random) => { const [a, b] = pick(ADD_POOL, pairEq(prev), [3, 4], rng); return addition(a, b); };
/** export `j` */ export const randomSubtraction = (prev?: number[], rng: Rng = Math.random) => { const [a, b] = pick(SUB_POOL, pairEq(prev), [7, 2], rng); return subtraction(a, b); };
/** export `D` */ export const randomMakeTen = (prev?: number, rng: Rng = Math.random) => makeTen(pick(TEN_POOL, (x) => x === prev, 7, rng));
/** export `k` */ export const randomNumberLine = (prev?: number[], rng: Rng = Math.random) => { const [a, b] = pick(LINE_POOL, pairEq(prev), [2, 4], rng); return numberLine(a, b); };
/** export `w` */ export const randomCompare = (prev?: number[], rng: Rng = Math.random) => { const [a, b] = pick(CMP_POOL, pairEq(prev), [3, 7], rng); return compare(a, b); };
/** export `A`: only items priced 5+ unless none remain. */
export function randomShop(prevItem?: string, rng: Rng = Math.random) {
  const pricey = SHOP_ITEMS.filter((i) => i.id !== prevItem && i.price >= 5);
  const pool = pricey.length > 0 ? pricey : SHOP_ITEMS.filter((i) => i.id !== prevItem);
  const it = pool[Math.floor(rng() * pool.length)] ?? SHOP_ITEMS[4];
  return shop(it.id, it.price);
}
/** export `E` */ export const randomLostNumber = (prev?: number[], rng: Rng = Math.random) => { const [s, st, mi] = pick(SEQ_POOL, pairEq(prev), [2, 2, 2], rng); return lostNumber(s, st, mi); };
/** export `T`: after base 2, only 3+ is offered. */
export function randomDouble(prev?: number, rng: Rng = Math.random) {
  const a = DOUBLE_POOL.filter((x) => x !== prev && (prev !== 2 || x >= 3));
  const pool = a.length > 0 ? a : DOUBLE_POOL.filter((x) => x !== prev);
  return double(pool[Math.floor(rng() * pool.length)] ?? 3);
}
/** export `O` */ export const randomMelonParty = (prev?: number[], rng: Rng = Math.random) => { const [t, f] = pick(MELON_POOL, pairEq(prev), [8, 2], rng); return melonParty(t, f); };
/** export `C` */
export function randomBuilding(prev?: [string, string], rng: Rng = Math.random) {
  const [b, s] = pick(BUILD_POOL, (x) => !!prev && x[0] === prev[0] && x[1] === prev[1], ["bridge", "rectangle"], rng);
  return buildingCapy(b, s);
}

// ---------------------------------------------------------------- free-text answers

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  noll: 0, en: 1, ett: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10,
  elva: 11, tolv: 12, tretton: 13, fjorton: 14, femton: 15, sexton: 16, sjutton: 17, arton: 18, nitton: 19, tjugo: 20,
};

/** Accepts "7", "seven", "sju", "3+4=7", "7 apples", "sju äpplen", "7 st". */
export function parseAnswer(raw: string): number | null {
  const t = raw.trim().toLowerCase().replace(/[.!?]+$/g, "").trim();
  if (/^-?\d+$/.test(t)) return parseInt(t, 10);
  if (NUMBER_WORDS[t] !== undefined) return NUMBER_WORDS[t];
  const eq = t.match(/^\d+\s*[-−+]\s*\d+\s*=\s*(-?\d+)$/);
  if (eq?.[1] !== undefined) return parseInt(eq[1], 10);
  const unit = t.match(/^(-?\d+|[a-zåäö]+)\s+(?:äpplen?|apples?|st|stycken?)$/);
  if (unit?.[1] !== undefined) {
    const w = unit[1];
    if (/^-?\d+$/.test(w)) return parseInt(w, 10);
    if (NUMBER_WORDS[w] !== undefined) return NUMBER_WORDS[w];
  }
  return null;
}

/** export `P` */
export function checkTypedAnswer(input: string | number, expected: number, min = 0, max = 20) {
  const s = typeof input === "number" ? String(input) : input.trim();
  if (s.length === 0) return { valid: false, correct: false, reason: "empty" as const };
  const n = parseAnswer(s);
  if (n === null) return { valid: false, correct: false, reason: "not-a-number" as const };
  if (n < min || n > max) return { valid: false, correct: false, reason: "out-of-range" as const };
  return { valid: true, correct: n === expected };
}

/** export `M` */
export const isLessonId = (id: string): id is LessonId => (LESSON_IDS as readonly string[]).includes(id);
