import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allocateDiscount,
  appliedDiscount,
  discountLabel,
  evaluateDiscount,
  reasonError,
} from "./discounts.ts";

test("percentage and amount discounts, up to 100%", () => {
  assert.deepEqual(evaluateDiscount("pct", "50", 850), { amt: 425, pct: 50 });
  assert.deepEqual(evaluateDiscount("pct", "100", 850), { amt: 850, pct: 100 });
  assert.deepEqual(evaluateDiscount("pct", "12,5", 800), {
    amt: 100,
    pct: 12.5,
  });
  assert.deepEqual(evaluateDiscount("amt", "200", 800), {
    amt: 200,
    pct: null,
  });
  assert.deepEqual(evaluateDiscount("amt", "800", 800), {
    amt: 800,
    pct: null,
  });
  assert.ok("error" in evaluateDiscount("pct", "101", 850));
  assert.ok("error" in evaluateDiscount("amt", "900", 850));
  assert.ok("error" in evaluateDiscount("pct", "", 850));
  assert.ok("error" in evaluateDiscount("amt", "-1", 850));
});

test("a reason is required", () => {
  assert.equal(reasonError(""), "Indique o motivo do desconto");
  assert.equal(reasonError("  ok "), "Indique o motivo do desconto");
  assert.equal(reasonError("Bolsa de estudo"), null);
  assert.ok(reasonError("x".repeat(201)));
});

test("amount discounts are split in proportion and add up exactly", () => {
  assert.deepEqual(allocateDiscount(300, [500, 850]), [111, 189]);
  assert.deepEqual(allocateDiscount(1350, [500, 850]), [500, 850]);
  assert.deepEqual(allocateDiscount(5000, [500, 850]), [500, 850]);
  assert.deepEqual(allocateDiscount(100, [0, 0]), [0, 0]);
});

test("applied discounts never exceed the charge", () => {
  assert.equal(appliedDiscount(850, { pct: 50, amt: 425, reason: "x" }), 425);
  assert.equal(appliedDiscount(600, { pct: null, amt: 900, reason: "x" }), 600);
  assert.equal(appliedDiscount(850, undefined), 0);
  const fmt = (n: number) => n + " MTn";
  assert.equal(
    discountLabel({ pct: 50, amt: 425, reason: "Bolsa de estudo" }, fmt),
    "50% · Bolsa de estudo",
  );
  assert.equal(
    discountLabel({ pct: null, amt: 200, reason: "Irmãos" }, fmt),
    "200 MTn · Irmãos",
  );
});
