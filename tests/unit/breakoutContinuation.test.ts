import { describe, it, expect } from "vitest";
import { breakoutContinuation } from "@/lib/detector/breakout-continuation";
import { LIQUIDITY_DRAW_VERSION, type DrawState } from "@/lib/detector/liquidity-draw";
import type { LiquidityPool } from "@/lib/detector/liquidity-pools";
import type { Candle } from "@/lib/agents/types";
import { DEFAULT_AUTOPILOT_SETTINGS, evaluateBreakoutRails, breakoutRiskPct, type AutopilotSettings } from "@/lib/autopilot.shared";
import { breakoutPlan } from "@/lib/autopilot.server";
import { detectMissedMove } from "@/lib/missed-move.shared";

const t = Date.parse("2026-12-03T14:00:00Z") / 1000;
const pool = (side: "buyside" | "sellside", price: number, status: LiquidityPool["status"] = "unswept"): LiquidityPool =>
  ({ id: `${side}:${price}`, side, price, time: t - 86400, confirmedAt: t - 3600, frame: "1H", kind: "swing", status });
const draw = pool("buyside", 27786.8);
const state: DrawState = {
  version: LIQUIDITY_DRAW_VERSION, feed: "OANDA:api-fxtrade.oanda.com:mid", processedTime: t, side: "buyside",
  sweep: { side: "sellside", pool: pool("sellside", 26950, "swept"), extreme: 26900, time: t - 7200, confirmedAt: t - 6300, breakLevel: 27050 },
  pending: null, target: draw, status: "active",
};
const bar = (open: number, high: number, low: number, close: number): Candle => ({ time: t, open, high, low, close });
const run = (b: Candle, aligned = false, s: DrawState = state) =>
  breakoutContinuation({ state: s, bars15m: [b], targets: [draw], pools: [draw], aligned });

const marcus: AutopilotSettings = { ...DEFAULT_AUTOPILOT_SETTINGS, mode: "auto", minGrade: "B", riskPct: 0.5, maxOpenPositions: 2,
  liveAcknowledged: true, allowedSymbols: ["NAS100"], breakoutContinuationEnabled: true };

describe("breakout continuation entry", () => {
  it("places the stop at the breakout candle low and the target at the next unswept pool", () => {
    const { candidate } = run(bar(27200, 27310, 27250, 27300));
    expect(candidate).toMatchObject({ side: "long", entry: 27300, stop: 27250, target: 27786.8, grade: "B" });
  });
  it("short draw: stop at the breakout candle high, target the next sellside pool below", () => {
    const low = pool("sellside", 26400);
    const s: DrawState = { ...state, side: "sellside", target: low,
      sweep: { ...state.sweep!, side: "buyside", extreme: 27400, breakLevel: 27100 } };
    const { candidate } = breakoutContinuation({ state: s, bars15m: [bar(27050, 27060, 26990, 27000)], targets: [low], pools: [low], aligned: false });
    expect(candidate).toMatchObject({ side: "short", entry: 27000, stop: 27060, target: 26400 });
  });
  it("no entry when the 15m close does not confirm beyond the break level", () => {
    expect(run(bar(27000, 27100, 26990, 27040)).candidate).toBeNull(); // closed below 27050
    expect(run(bar(27200, 27210, 27100, 27150)).candidate).toBeNull(); // beyond, but a bearish candle
  });
  it("no entry while the draw is not active", () => {
    expect(run(bar(27200, 27310, 27250, 27300), false, { ...state, status: "reached" }).candidate).toBeNull();
  });
  it("late in the leg grades C and the rails refuse it", () => {
    const { candidate } = run(bar(27600, 27710, 27650, 27700));
    expect(candidate?.grade).toBe("C");
    expect(evaluateBreakoutRails(marcus, { symbol: "NAS100", grade: candidate!.grade, openPositions: 0 }).allowed).toBe(false);
  });
  it("refuses below B even when the trader's minimum allows every grade", () => {
    const v = evaluateBreakoutRails({ ...marcus, minGrade: "ALL" }, { symbol: "NAS100", grade: "C", openPositions: 0 });
    expect(v).toEqual({ allowed: false, reason: "Breakout grade C is below B" });
  });
  it("refuses at the open position limit and at the per-symbol limit", () => {
    expect(evaluateBreakoutRails(marcus, { symbol: "NAS100", grade: "B", openPositions: 2 }).allowed).toBe(false);
    expect(evaluateBreakoutRails(marcus, { symbol: "NAS100", grade: "B", openPositions: 1, openOnSymbol: 2 }).allowed).toBe(false);
    expect(evaluateBreakoutRails(marcus, { symbol: "NAS100", grade: "B", openPositions: 1 }).allowed).toBe(true);
  });
  it("refuses when the account has not opted in", () => {
    expect(evaluateBreakoutRails({ ...marcus, breakoutContinuationEnabled: false }, { symbol: "NAS100", grade: "A", openPositions: 0 }).allowed).toBe(false);
  });
  it("uses the trader's own risk, never more", () => {
    expect(breakoutRiskPct(marcus, "B")).toBe(0.5);
    expect(breakoutRiskPct(marcus, "A")).toBe(0.5);
  });
  it("records a directional plan with the breakout entry model", () => {
    const { candidate } = run(bar(27200, 27310, 27250, 27300));
    const p = breakoutPlan({ grade: "NO ENTRY", bias: "Neutral", notes: "", gradeCaps: [] } as never, candidate!);
    expect(p).toMatchObject({ entryModel: "breakout_continuation", bias: "Long", grade: "B", entry: "27300", stop: "27250", tp1: "27786.8", triggered: true });
  });
});

describe("missed-move alert", () => {
  const bars = (from: number, to: number) => Array.from({ length: 12 }, (_, i) => {
    const o = from + ((to - from) * i) / 12, c = from + ((to - from) * (i + 1)) / 12;
    return { time: t + i * 900, open: o, high: Math.max(o, c), low: Math.min(o, c), close: c };
  });
  it("NAS100: 300+ points in 3 hours alerts, less does not", () => {
    expect(detectMissedMove("NAS100", bars(27286, 27786))).toMatchObject({ move: 500, direction: "up" });
    expect(detectMissedMove("NAS100", bars(27286, 27500))).toBeNull();
  });
});
