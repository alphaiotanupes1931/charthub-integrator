import { describe, it, expect } from "vitest";
import { recognizeSetups, setupAlertText, pivots, levels, SETUP_NAMES, type SetupCandle } from "@/lib/detector/setup-recognition";

const T0 = Date.UTC(2026, 11, 10, 0, 0) / 1000;
function bars(closes: number[], wick = 0.3): SetupCandle[] {
  return closes.map((c, i) => {
    const o = i ? closes[i - 1]! : c;
    return { time: T0 + i * 900, open: o, close: c, high: Math.max(o, c) + wick, low: Math.min(o, c) - wick };
  });
}
const flat = (n: number, base = 100) => Array.from({ length: n }, (_, i) => base + Math.sin(i / 2) * 0.4);
const names = (c: SetupCandle[]) => recognizeSetups(c).map((s) => s.name);

describe("setup recognition", () => {
  it("lists exactly 50 setups", () => expect(SETUP_NAMES.length).toBe(50));

  it("needs enough candles", () => expect(recognizeSetups(bars(flat(10)))).toEqual([]));

  it("3-bar fractal pivots and level clustering", () => {
    const c = [1, 2, 3, 2, 1, 2, 3.05, 2, 1].map((h, i) => ({ time: i, open: h - 0.5, close: h - 0.4, high: h, low: h - 1 }));
    const p = pivots(c);
    expect(p.highs.map((x) => x.i)).toEqual([2, 6]);
    expect(levels(p.highs, 0.1)).toEqual([{ price: 3.025, touches: 2 }]);
  });

  it("bullish engulfing on the last candle", () => {
    const c = bars(flat(60));
    const n = c.length;
    c[n - 2] = { time: c[n - 2]!.time, open: 100.5, close: 100.0, high: 100.6, low: 99.9 };
    c[n - 1] = { time: c[n - 1]!.time, open: 99.95, close: 100.7, high: 100.8, low: 99.9 };
    const s = recognizeSetups(c).find((x) => x.name === "Bullish Engulfing");
    expect(s).toMatchObject({ direction: "long", level: 100.5 });
  });

  it("three white soldiers", () => {
    const c = bars([...flat(60), 100.2, 101.4, 102.6, 103.8], 0.05);
    expect(names(c)).toContain("Three White Soldiers");
    expect(names(c)).not.toContain("Three Black Crows");
  });

  it("three black crows", () => {
    const c = bars([...flat(60), 99.8, 98.6, 97.4, 96.2], 0.05);
    expect(names(c)).toContain("Three Black Crows");
  });

  it("inside bar breakout", () => {
    const c = bars(flat(60));
    const n = c.length;
    c[n - 3] = { time: c[n - 3]!.time, open: 100, close: 100.5, high: 101, low: 99 };
    c[n - 2] = { time: c[n - 2]!.time, open: 100.4, close: 100.2, high: 100.6, low: 99.8 };
    c[n - 1] = { time: c[n - 1]!.time, open: 100.3, close: 101.3, high: 101.4, low: 100.2 };
    expect(recognizeSetups(c).find((x) => x.name === "Inside Bar Breakout")).toMatchObject({ direction: "long", level: 101 });
  });

  it("asia session breakout in the London window", () => {
    // 32 Asia bars (00:00-08:00 UTC) ranging 100..101, then London bars; last closes above the Asia high.
    const closes = [...Array.from({ length: 32 }, (_, i) => 100.5 + Math.sin(i) * 0.4), 100.6, 100.7, 100.8, 101.6];
    const c = bars(closes, 0.05);
    const s = recognizeSetups(c).find((x) => x.name === "Asia Session Breakout");
    expect(s?.direction).toBe("long");
  });

  it("no setups on a perfectly flat market", () => {
    const c = bars(Array.from({ length: 80 }, () => 100), 0.1);
    expect(recognizeSetups(c)).toEqual([]);
  });

  it("alert text", () => {
    expect(setupAlertText([{ name: "Breakout + Retest", direction: "long", level: 1 }])).toBe("Setup: Breakout + Retest");
    expect(setupAlertText([])).toBe("");
  });
});
