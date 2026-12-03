// Breakout continuation entry: while a liquidity draw is active, a closed 15m
// candle beyond the draw's break level, in the draw's direction, files a market
// entry with the stop at that candle's extreme and the target at the next
// unswept pool. Grading reuses the draw policy and the F4/F5 late caps.
import type { Candle } from "@/lib/agents/types";
import type { LiquidityPool } from "./liquidity-pools";
import { drawGrade, drawLateCaps, type DrawCap, type DrawState } from "./liquidity-draw";

export type BreakoutCandidate = {
  side: "long" | "short";
  entry: number;
  stop: number;
  target: number;
  breakLevel: number;
  barTime: number;
  grade: "A" | "B" | "C";
  caps: DrawCap[];
  reason: string;
};

export function breakoutContinuation(a: {
  state: DrawState;
  bars15m: Candle[];
  targets: LiquidityPool[];
  pools: LiquidityPool[];
  aligned: boolean;
}): { candidate: BreakoutCandidate | null; reason: string } {
  const { state } = a;
  if (state.status !== "active" || !state.side || !state.sweep) return { candidate: null, reason: "No active liquidity draw" };
  const bar = a.bars15m.at(-1);
  if (!bar) return { candidate: null, reason: "No closed 15m candle" };
  const long = state.side === "buyside";
  const breakLevel = state.sweep.breakLevel;
  const confirms = long ? bar.close > breakLevel && bar.close > bar.open : bar.close < breakLevel && bar.close < bar.open;
  if (!confirms) return { candidate: null, reason: `Last 15m close ${bar.close} has not confirmed beyond the break level ${breakLevel}` };
  const entry = bar.close;
  const stop = long ? bar.low : bar.high;
  const risk = Math.abs(entry - stop);
  if (!(risk > 0)) return { candidate: null, reason: "Breakout candle has no range for a stop" };
  const next = a.targets
    .filter(p => p.status === "unswept" && (long ? p.side === "buyside" && p.price > entry : p.side === "sellside" && p.price < entry))
    .sort((x, y) => Math.abs(x.price - entry) - Math.abs(y.price - entry))[0];
  if (!next) return { candidate: null, reason: "No unswept pool left beyond the breakout" };
  if (Math.abs(next.price - entry) < risk) return { candidate: null, reason: "Next pool is closer than the stop distance" };
  const policy = drawGrade({ aligned: a.aligned, nested: false, continuation: true, opposingInsideStop: false });
  const caps = drawLateCaps({ long, entry, stop, tp1: next.price, sweepPrice: state.sweep.extreme,
    drawPrice: state.target?.price ?? null, continuation: true, pools: a.pools });
  const grade = caps.some(c => c.cap === "C") ? "C" : caps.length && policy.cap === "A" ? "B" : policy.cap;
  return {
    candidate: { side: long ? "long" : "short", entry, stop, target: next.price, breakLevel, barTime: bar.time, grade, caps,
      reason: `15m closed ${long ? "above" : "below"} the draw break level ${breakLevel}; stop at the breakout candle ${long ? "low" : "high"}, target the next unswept pool.` },
    reason: "Breakout confirmed",
  };
}
