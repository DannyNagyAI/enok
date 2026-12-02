// Run: node --experimental-strip-types --test src/improvements/improvements.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import * as A from "./answers.ts";
import * as M from "./mastery.ts";
import { buildParentReport } from "./parent-report.ts";
import { exportSaveCode, importSaveCode, decodeSaveCode, SAVE_KEYS, type KV } from "./save-code.ts";
import * as Engine from "../math-engine.ts";
import { LESSON_IDS } from "../math-engine.ts";

// ------------------------------------------------------------ answers

test("false equations are no longer accepted", () => {
  assert.deepEqual(A.checkTypedAnswer("3+4=9", 9), { valid: true, correct: false });
  assert.deepEqual(A.checkTypedAnswer("3+4=7", 7), { valid: true, correct: true });
  assert.deepEqual(A.checkTypedAnswer("9 − 4 = 5", 5), { valid: true, correct: true });
  assert.deepEqual(A.checkTypedAnswer("9-4=6", 6), { valid: true, correct: false });
});

test("prototype names are not numbers", () => {
  for (const w of ["constructor", "toString", "__proto__", "hasOwnProperty", "constructor apples"])
    assert.deepEqual(A.checkTypedAnswer(w, 7), { valid: false, correct: false, reason: "not-a-number" });
});

test("valid inputs behave exactly like the original", () => {
  for (const s of ["7", " 7. ", "seven", "SJU!", "7 apples", "sju äpplen", "fem st", "", "hej", "25", "-1", "0", "tjugo"])
    for (const e of [7, 5, 20])
      assert.deepEqual(A.checkTypedAnswer(s, e), Engine.checkTypedAnswer(s, e), `${s} / ${e}`);
});

test("makeChoices: identical when the original gave 4, always 4 otherwise", () => {
  for (let ans = 0; ans <= 20; ans++)
    for (let min = 0; min <= ans; min++)
      for (const max of [ans, ans + 1, ans + 2, 10, 12, 20]) {
        if (max < ans) continue;
        const orig = Engine.makeChoices(ans, min, max);
        const next = A.makeChoices(ans, min, max);
        if (orig.length === 4) assert.deepEqual(next, orig);
        assert.equal(next.length, 4, `${ans} [${min},${max}]`);
        assert.ok(next.includes(ans));
        assert.equal(new Set(next).size, 4);
        assert.ok(next.every((n) => n >= 0));
      }
  assert.deepEqual(A.makeChoices(1, 1, 3), [1, 2, 3, 4]); // subtraction(3, 2)
});

// ------------------------------------------------------------ mastery

test("every pool entry produces a valid problem at the intended params", () => {
  for (const id of LESSON_IDS)
    for (const lvl of [1, 2, 3] as const) {
      const pool = M.LEVEL_POOLS[id][lvl];
      assert.ok(pool.length >= 2, `${id} L${lvl} needs at least 2 entries`);
      for (const p of pool) {
        const prob: any = M.makeProblem(id, p as any[]);
        assert.ok(prob, `${id} ${JSON.stringify(p)}`);
        if ("choices" in prob && typeof prob.answer === "number") assert.ok(prob.choices.includes(prob.answer));
      }
    }
});

test("pools get harder: average answer grows with level for arithmetic lessons", () => {
  const avg = (id: any, lvl: 1 | 2 | 3) => {
    const xs = (M.LEVEL_POOLS[id][lvl] as any[][]).map((p) => (M.makeProblem(id, p) as any).answer as number);
    return xs.reduce((a, b) => a + b, 0) / xs.length;
  };
  for (const id of ["apple-tree", "frog-jump", "double-trouble"] as const) {
    assert.ok(avg(id, 1) < avg(id, 2) && avg(id, 2) < avg(id, 3), id);
  }
});

test("levels go up after 3 first-try correct, down after 2 misses of 3", () => {
  let s = M.emptyMastery();
  for (let i = 0; i < 3; i++) s = M.recordResult(s, "apple-tree", true, "2026-12-01");
  assert.equal(s.skills["apple-tree"]!.level, 2);
  for (let i = 0; i < 3; i++) s = M.recordResult(s, "apple-tree", true, "2026-12-01");
  assert.equal(s.skills["apple-tree"]!.level, 3);
  for (let i = 0; i < 3; i++) s = M.recordResult(s, "apple-tree", true, "2026-12-01");
  assert.equal(s.skills["apple-tree"]!.level, 3, "caps at 3");
  s = M.recordResult(s, "apple-tree", false);
  assert.equal(s.skills["apple-tree"]!.level, 3, "one miss is fine");
  s = M.recordResult(s, "apple-tree", false);
  assert.equal(s.skills["apple-tree"]!.level, 2);
  // never below 1
  let t = M.emptyMastery();
  for (let i = 0; i < 5; i++) t = M.recordResult(t, "make-ten", false);
  assert.equal(t.skills["make-ten"]!.level, 1);
  assert.equal(t.skills["make-ten"]!.score, 0);
});

test("nextProblem uses the current level and never repeats twice in a row", () => {
  let s = M.emptyMastery();
  let last = "";
  for (let i = 0; i < 50; i++) {
    const n = M.nextProblem(s, "hungry-capy");
    assert.equal(n.level, 1);
    assert.notEqual(n.key, last);
    last = n.key;
    s = M.markShown(s, "hungry-capy", n.key);
  }
});

test("practiceOrder: weak skills first, then new in curriculum order, then stale secure", () => {
  let s = M.emptyMastery();
  for (let i = 0; i < 9; i++) s = M.recordResult(s, "apple-tree", true, "2026-11-01");
  for (let i = 0; i < 9; i++) s = M.recordResult(s, "make-ten", true, "2026-12-01");
  for (const r of [true, false, false, true]) s = M.recordResult(s, "frog-jump", r, "2026-12-01");
  const order = M.practiceOrder(s, "2026-12-02");
  assert.equal(order[0], "frog-jump");
  assert.equal(order[1], "hungry-capy");
  assert.deepEqual(order.slice(-2), ["apple-tree", "make-ten"]);
});

test("loadMastery tolerates garbage", () => {
  assert.deepEqual(M.loadMastery(null), M.emptyMastery());
  assert.deepEqual(M.loadMastery("{bad json"), M.emptyMastery());
  assert.deepEqual(M.loadMastery('{"version":2}'), M.emptyMastery());
  const s = M.loadMastery(JSON.stringify({ version: 1, skills: { "apple-tree": { level: 9, score: 7, attempts: -3, recent: [true, "x"] }, evil: {} } }));
  assert.deepEqual(Object.keys(s.skills), ["apple-tree"]);
  assert.equal(s.skills["apple-tree"]!.level, 1);
  assert.equal(s.skills["apple-tree"]!.score, 1);
  assert.equal(s.skills["apple-tree"]!.attempts, 0);
  assert.deepEqual(s.skills["apple-tree"]!.recent, [true]);
});

// ------------------------------------------------------------ parent report

test("parent report in both languages", () => {
  let s = M.emptyMastery();
  assert.match(buildParentReport(s, "sv", "Lisa").summary[0], /Lisa har inte spelat/);
  for (let i = 0; i < 9; i++) s = M.recordResult(s, "make-ten", true);
  for (const r of [true, false, true]) s = M.recordResult(s, "frog-jump", r);
  const en = buildParentReport(s, "en", "Lisa");
  assert.deepEqual(en.summary, [
    "Lisa is secure in number bonds to 10.",
    "Lisa is still practicing number lines. Talking about it at home helps!",
    "Suggested next: Number lines.",
  ]);
  const sv = buildParentReport(s, "sv");
  assert.equal(sv.summary[0], "Ditt barn är säker på tiokompisar.");
  assert.equal(sv.rows.find((r) => r.lesson === "frog-jump")!.accuracy, 67);
  assert.equal(sv.rows.length, 10);
});

// ------------------------------------------------------------ save code

const fakeStorage = (init: Record<string, string> = {}): KV & { map: Map<string, string> } => {
  const map = new Map(Object.entries(init));
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, String(v)), removeItem: (k) => void map.delete(k) };
};

test("save code round-trips all progress and nothing else", async () => {
  const src = fakeStorage({
    yocapy_progress_v1: JSON.stringify({ completed: ["apple-tree", "make-ten"] }),
    yocapy_town_v1: JSON.stringify({ coins: 42, basket: { carrot: 3 } }),
    yocapy_diploma_name_v1: "Lisa Åström",
    yocapy_mastery_v1: JSON.stringify(M.recordResult(M.emptyMastery(), "apple-tree", true)),
    unrelated_key: "do not export",
  });
  const code = await exportSaveCode(src);
  assert.match(code, /^YOCAPY1-[A-Za-z0-9_-]+-[0-9a-z]{7}$/);
  assert.ok(code.length < 600, `code length ${code.length}`);

  const dst = fakeStorage({ yocapy_farm_v1: "old farm", other: "keep me" });
  const r = await importSaveCode(dst, code);
  assert.equal(r.ok, true);
  for (const k of SAVE_KEYS) assert.equal(dst.getItem(k), src.getItem(k), k);
  assert.equal(dst.getItem("yocapy_farm_v1"), null, "keys absent from the code are cleared");
  assert.equal(dst.getItem("other"), "keep me", "foreign keys untouched");
  assert.equal(dst.getItem("unrelated_key"), null);
});

test("save code rejects typos, truncation and junk", async () => {
  const code = await exportSaveCode(fakeStorage({ yocapy_progress_v1: '{"completed":["apple-tree"]}' }));
  const i = 15;
  const typo = code.slice(0, i) + (code[i] === "A" ? "B" : "A") + code.slice(i + 1);
  assert.deepEqual(await decodeSaveCode(typo), { ok: false, error: "checksum" });
  assert.deepEqual(await decodeSaveCode(code.slice(0, -3)), { ok: false, error: "format" });
  assert.deepEqual(await decodeSaveCode("hello"), { ok: false, error: "format" });
  assert.equal((await decodeSaveCode(`  ${code.slice(0, 20)}\n${code.slice(20)}  `)).ok, true, "whitespace from copy-paste is ignored");
  const dst = fakeStorage({ yocapy_progress_v1: "keep" });
  assert.equal((await importSaveCode(dst, "garbage")).ok, false);
  assert.equal(dst.getItem("yocapy_progress_v1"), "keep", "failed import changes nothing");
});
