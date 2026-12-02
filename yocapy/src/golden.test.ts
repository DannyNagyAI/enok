// Golden test: the reconstruction must behave exactly like the shipped bundle.
// Run: node --experimental-strip-types --test src/golden.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import * as R from "./math-engine.ts";
// @ts-ignore original minified module
import * as O from "../reference/math-engine.original.mjs";

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const N = range(-3, 25);

test("catalogue", () => {
  assert.deepEqual(R.LESSONS, O.t);
  assert.deepEqual([...R.LESSON_IDS], O.n);
  assert.deepEqual(R.SHOP_ITEMS, O.s);
  assert.deepEqual(R.SHAPE_INFO, O.a);
  assert.deepEqual(R.SHAPES, O.i);
});

test("generators", () => {
  for (const a of N) {
    assert.deepEqual(R.makeTen(a), O.m(a));
    assert.deepEqual(R.double(a), O.f(a));
    for (const f of [1, 2, 3, 4]) assert.deepEqual(R.melonParty(a, f), O.h(a, f));
    for (const b of N) {
      assert.deepEqual(R.addition(a, b), O.l(a, b));
      assert.deepEqual(R.subtraction(a, b), O.v(a, b));
      assert.deepEqual(R.numberLine(a, b), O.g(a, b));
      assert.deepEqual(R.compare(a, b), O.d(a, b));
      assert.deepEqual(R.shop("x", b), O._("x", b));
      assert.equal(R.payStatus(a, b), O.x(a, b));
      for (const st of [1, 2, 5]) assert.deepEqual(R.lostNumber(a, st, b % 7), O.p(a, st, b % 7));
    }
  }
  for (const bp of ["house", "bridge", "wagon", "tower", "nope"])
    for (const s of [undefined, ...R.SHAPES]) assert.deepEqual(R.buildingCapy(bp, s as any), O.u(bp, s));
});

test("share + parser", () => {
  for (const piles of [[], [2, 2], [3, 1], [1, 1, 1], [2, 2, 2], [5]]) for (const t of [3, 4, 6]) assert.equal(R.shareStatus(piles, t), O.b(piles, t));
  for (const s of ["7", " 7. ", "seven", "SJU!", "3+4=7", "3 − 4 = -1", "7 apples", "sju äpplen", "fem st", "", "hej", "25", "-1", 7, 0])
    for (const e of [7, 5]) assert.deepEqual(R.checkTypedAnswer(s as any, e), O.P(s, e));
});

test("random pickers with seeded rng", () => {
  const seq = range(0, 99).map((i) => i / 100);
  for (const r of seq) {
    const old = Math.random; Math.random = () => r;
    try {
      assert.deepEqual(R.randomAddition([3, 4], () => r), O.S([3, 4]));
      assert.deepEqual(R.randomSubtraction(undefined, () => r), O.j(undefined));
      assert.deepEqual(R.randomMakeTen(7, () => r), O.D(7));
      assert.deepEqual(R.randomNumberLine([2, 4], () => r), O.k([2, 4]));
      assert.deepEqual(R.randomCompare([4, 4], () => r), O.w([4, 4]));
      assert.deepEqual(R.randomShop("melon", () => r), O.A("melon"));
      assert.deepEqual(R.randomLostNumber([2, 2, 2], () => r), O.E([2, 2, 2]));
      for (const p of [undefined, 2, 3]) assert.deepEqual(R.randomDouble(p, () => r), O.T(p));
      assert.deepEqual(R.randomMelonParty([8, 2], () => r), O.O([8, 2]));
      assert.deepEqual(R.randomBuilding(["bridge", "rectangle"], () => r), O.C(["bridge", "rectangle"]));
    } finally { Math.random = old; }
  }
});
