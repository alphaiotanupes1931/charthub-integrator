import { describe, expect, it } from "vitest";
import { isUnderReview } from "@/lib/instrument-review";
import { decideAlert } from "@/lib/signal-alerts.shared";

const plan = { grade: "A", bias: "long", entry: 1.3, stop: 1.29, tp1: 1.32, confidence: 70 };

describe("instruments under review", () => {
  it("GBP/USD is released for auto trading (Dec 1, 2026)", () => {
    expect(isUnderReview("GBP/USD")).toBe(false);
  });
  it("GBP/USD alerts again", () => {
    expect(decideAlert({ plan, symbol: "GBP/USD", minGrade: "A", stale: false, quiet: false }).alert).toBe(true);
  });
});
