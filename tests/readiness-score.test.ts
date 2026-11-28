import { expect, test } from "vitest";
import { calculateReadinessScore } from "@/lib/readiness";

test("calculates the equally weighted mean of the readiness metrics", () => {
  expect(calculateReadinessScore([78, 72, 76, 70])).toBe(74);
  expect(calculateReadinessScore([74, 68, 72, 66])).toBe(70);
});

test("rounds the mean to the nearest whole percentage point", () => {
  expect(calculateReadinessScore([70, 70, 71, 71])).toBe(71);
  expect(calculateReadinessScore([70, 70, 70, 71.9])).toBe(70);
});

test("preserves the limits of the scoring scale", () => {
  expect(calculateReadinessScore([0, 0, 0, 0])).toBe(0);
  expect(calculateReadinessScore([100, 100, 100, 100])).toBe(100);
});

test("requires all four dimension scores", () => {
  expect(calculateReadinessScore([])).toBeNull();
  expect(calculateReadinessScore([78, 72, 76])).toBeNull();
});
