/**
 * Fixes for answer handling in the original engine.
 *
 * Fix 1: "3+4=9" was accepted when the expected answer was 9. The old parser
 *        only read the right-hand side. Equations now have to be true.
 * Fix 2: "constructor" (and other Object.prototype names) counted as a valid
 *        number because number words were looked up on a plain object.
 * Fix 3: makeChoices could return fewer than 4 options in tight ranges.
 *
 * Drop-in replacements: same signatures and result shapes as the original
 * `parseAnswer`, `checkTypedAnswer` and `makeChoices`.
 */

const NUMBER_WORDS = new Map<string, number>([
  ["zero", 0], ["one", 1], ["two", 2], ["three", 3], ["four", 4], ["five", 5], ["six", 6], ["seven", 7],
  ["eight", 8], ["nine", 9], ["ten", 10], ["eleven", 11], ["twelve", 12], ["thirteen", 13], ["fourteen", 14],
  ["fifteen", 15], ["sixteen", 16], ["seventeen", 17], ["eighteen", 18], ["nineteen", 19], ["twenty", 20],
  ["noll", 0], ["en", 1], ["ett", 1], ["två", 2], ["tre", 3], ["fyra", 4], ["fem", 5], ["sex", 6], ["sju", 7],
  ["åtta", 8], ["nio", 9], ["tio", 10], ["elva", 11], ["tolv", 12], ["tretton", 13], ["fjorton", 14],
  ["femton", 15], ["sexton", 16], ["sjutton", 17], ["arton", 18], ["nitton", 19], ["tjugo", 20],
]);

const toNumber = (w: string): number | null =>
  /^-?\d+$/.test(w) ? parseInt(w, 10) : NUMBER_WORDS.get(w) ?? null;

export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: "not-a-number" | "false-equation" };

/** Like the original parser, but checks equations and never reads the prototype. */
export function parseAnswerDetailed(raw: string): ParseResult {
  const t = raw.trim().toLowerCase().replace(/[.!?]+$/g, "").trim();
  const direct = toNumber(t);
  if (direct !== null) return { ok: true, value: direct };

  const eq = t.match(/^(\d+)\s*([-−+])\s*(\d+)\s*=\s*(-?\d+)$/);
  if (eq) {
    const [, a, op, b, rhs] = eq;
    const lhs = op === "+" ? +a + +b : +a - +b;
    return lhs === +rhs ? { ok: true, value: +rhs } : { ok: false, reason: "false-equation" };
  }

  const unit = t.match(/^(-?\d+|[a-zåäö]+)\s+(?:äpplen?|apples?|st|stycken?)$/);
  if (unit) {
    const v = toNumber(unit[1]);
    if (v !== null) return { ok: true, value: v };
  }
  return { ok: false, reason: "not-a-number" };
}

export function parseAnswer(raw: string): number | null {
  const r = parseAnswerDetailed(raw);
  return r.ok ? r.value : null;
}

export type CheckResult =
  | { valid: true; correct: boolean }
  | { valid: false; correct: false; reason: "empty" | "not-a-number" | "out-of-range" | "false-equation" };

/**
 * A false equation is reported as valid but wrong, so the child gets the
 * normal "try again" feedback rather than "that's not a number".
 */
export function checkTypedAnswer(input: string | number, expected: number, min = 0, max = 20): CheckResult {
  const s = typeof input === "number" ? String(input) : input.trim();
  if (s.length === 0) return { valid: false, correct: false, reason: "empty" };
  const r = parseAnswerDetailed(s);
  if (!r.ok) return r.reason === "false-equation" ? { valid: true, correct: false } : { valid: false, correct: false, reason: r.reason };
  if (r.value < min || r.value > max) return { valid: false, correct: false, reason: "out-of-range" };
  return { valid: true, correct: r.value === expected };
}

/**
 * Same as the original for every case that already gave 4 choices (same
 * offsets in the same order). When the range is too tight, it fills up with
 * the nearest free numbers above, then below.
 */
export function makeChoices(answer: number, min = 0, max = 12, count = 4): number[] {
  const set = new Set([answer]);
  for (const d of [-2, -1, 1, 2, 3, -3, 4]) {
    if (set.size >= count) break;
    const c = answer + d;
    if (c >= min && c <= max) set.add(c);
  }
  for (let d = 1; set.size < count && d < 50; d++) {
    if (answer + d >= 0) set.add(answer + d);
    if (set.size < count && answer - d >= Math.max(0, Math.min(min, answer))) set.add(answer - d);
  }
  return [...set].sort((a, b) => a - b);
}
