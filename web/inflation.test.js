import test from "node:test";
import assert from "node:assert/strict";
import { compound, rolling } from "./inflation.js";
test("a loss and a gain of the same percentage do not cancel", () =>
  assert.ok(Math.abs(compound([{ rate: 10 }, { rate: -10 }]) - 0.99) < 1e-10));
test("requires twelve observations and drops the oldest", () => {
  const series = rolling([{ rate: 10 }, ...Array(12).fill({ rate: 0 })]);
  assert.equal(series[10].annual, null);
  assert.equal(series[11].annual.toFixed(2), "10.00");
  assert.equal(series[12].annual, 0);
});
