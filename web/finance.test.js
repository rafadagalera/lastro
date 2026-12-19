import test from "node:test";
import assert from "node:assert/strict";
import { plan, stress, annuity } from "./finance.js";
const p = {
  initial: 12000,
  deposit: 1000,
  years: 15,
  nominal: 10,
  inflation: 5,
  income: 3000,
  duration: 20,
};
function close(a, b) {
  assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);
}
test("zero real return", () => {
  const r = plan({ ...p, nominal: 5 });
  close(r.target, 720000);
  close(r.end, 192000);
  close(r.monthlyIncome, 800);
  close(annuity(1e-14, 12), 12);
});
test("monthly recurrence independently verifies accumulation and drawdown", () => {
  for (const nominal of [-5, 5, 10]) {
    const r = plan({ ...p, nominal });
    const factor = ((1 + nominal / 100) / 1.05) ** (1 / 12);
    let balance = p.initial;
    for (let i = 0; i < 180; i++) balance = balance * factor + r.required;
    close(balance, r.target);
    for (let i = 0; i < 240; i++) balance = balance * factor - p.income;
    close(balance, 0);
  }
});
test("funded goals never require negative contributions", () =>
  close(plan({ ...p, initial: 1e7 }).required, 0));
test("constant history collapses the percentile range", () => {
  const points = Array(24).fill({ rate: 0 });
  const end = plan({ ...p, inflation: 0 }).end;
  const r = stress(p, points).at(-1);
  close(r.low, end);
  close(r.high, end);
});
test("seeded paths are reproducible and quantiles ordered", () => {
  const data = Array.from({ length: 36 }, (_, i) => ({ rate: i / 30 }));
  const a = stress(p, data);
  assert.deepEqual(a, stress(p, data));
  assert.ok(a.every((r) => r.low <= r.median && r.median <= r.high));
});
test("inflation before the first deposit leaves it intact", () => {
  const data = [{ rate: 10 }, ...Array(11).fill({ rate: 0 })];
  const run = (rows) =>
    stress({ ...p, initial: 0, years: 1, nominal: 0 }, rows)[0].median;
  close(run(data), 12000);
  close(run(data.reverse()), 11000);
});
