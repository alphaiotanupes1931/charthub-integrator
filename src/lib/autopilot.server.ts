// Server-only autopilot helpers: turn the scan stack into concrete trade
// proposals and size them against the trader's risk rails.
import { getSnapshot } from "@/lib/agents/market-data.server";
import { runResearch } from "@/lib/agents/research.server";
import { runPlanner } from "@/lib/agents/planner.server";
import { autopilotRiskPct, breakoutRiskPct, type AutopilotSettings } from "@/lib/autopilot.shared";
import type { TradePlan } from "@/lib/agents/types";
import type { BreakoutCandidate } from "@/lib/detector/breakout-continuation";
import { runnerLevels, type RunnerLevels } from "@/lib/stop-management.shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { logAutopilotEvaluation } from "@/lib/autopilot-evaluation.server";

export type ProposalDraft = {
  scanId?: string;
  symbol: string;
  timeframe: string;
  side: "long" | "short";
  grade: string;
  confidence: number;
  entry: number;
  stopLoss: number | null;
  takeProfit: number | null;
  units: number | null;
  reasoning: string;
  /** False when the lower timeframes have not confirmed yet: too early to take. */
  triggered: boolean;
  triggerRule: string | null;
  riskPct?: number;
  /** F9: liquidity-draw runner levels; the broker target goes to the final pool. */
  runner?: RunnerLevels | null;
  /** Set when this is a breakout continuation entry rather than a zone entry. */
  entryModel?: string | null;
};

export type DraftContext = { candles15m?: import("@/lib/agents/types").Candle[]; notes?: string };

export function parseLevel(text: string | null | undefined): number | null {
  if (text == null) return null;
  const m = String(text).replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
}

// Risk-based sizing: units such that a stop-out costs riskPct of equity.
export function sizeUnits(equity: number, riskPct: number, entry: number, stop: number | null): number | null {
  if (!stop || !Number.isFinite(stop) || stop === entry) return null;
  const riskAmount = (equity * riskPct) / 100;
  const perUnit = Math.abs(entry - stop);
  if (perUnit <= 0) return null;
  const units = riskAmount / perUnit;
  if (!Number.isFinite(units) || units <= 0) return null;
  return units >= 1 ? Math.floor(units) : null;
}

export async function buildProposalDraft(
  apiKey: string,
  symbol: string,
  timeframe: string,
  settings: AutopilotSettings,
  equity: number,
  evaluation: { client: SupabaseClient<Database>; userId: string },
  out?: DraftContext,
): Promise<ProposalDraft | null> {
  const snap = await getSnapshot(symbol, timeframe);
  if (snap.source === "unavailable" || snap.candles.length < 20) return null;
  if (out) out.candles15m = snap.candles15m ?? (timeframe === "15" ? snap.candles : undefined);

  const memo = await runResearch(apiKey, snap);
  const { withSetups } = await import("@/lib/setup-recognition.server");
  const planned = withSetups(await runPlanner(apiKey, snap, memo), snap, settings.setupRecognitionEnabled === true);
  if (out) out.notes = planned.notes;
  // Opt-in breakout continuation: only replaces a NO ENTRY, never a zone entry.
  const bo = settings.breakoutContinuationEnabled && planned.grade === "NO ENTRY" ? planned.breakoutCandidate ?? null : null;
  const plan = bo ? breakoutPlan(planned, bo) : planned;
  if (bo) {
    const riskPct = breakoutRiskPct(settings, bo.grade);
    const scanId = await logAutopilotEvaluation(evaluation.client, evaluation.userId, symbol, timeframe, plan,
      { entry: bo.entry, stop: bo.stop, tp1: bo.target, tp2: null }, equity * riskPct / 100);
    return {
      scanId, symbol, timeframe, side: bo.side, grade: bo.grade, confidence: Number(plan.confidence) || 0,
      entry: bo.entry, stopLoss: bo.stop, takeProfit: bo.target, units: sizeUnits(equity, riskPct, bo.entry, bo.stop),
      riskPct, reasoning: plan.notes, triggered: true, triggerRule: null, runner: null, entryModel: "breakout_continuation",
    };
  }
  const entry = parseLevel(plan.entry);
  const stopLoss = parseLevel(plan.stop);
  const takeProfit = parseLevel(plan.tp1);
  const riskPct = autopilotRiskPct(settings.riskPct * (plan.liquidityDraw?.sizeMultiplier ?? 1), plan.grade);
  const scanId = await logAutopilotEvaluation(evaluation.client, evaluation.userId, symbol, timeframe, plan,
    { entry, stop: stopLoss, tp1: takeProfit, tp2: parseLevel(plan.tp2) }, equity * riskPct / 100);
  if (plan.bias === "Neutral" || plan.grade === "NO ENTRY" || entry === null) return null;

  return {
    scanId,
    symbol,
    timeframe,
    side: plan.bias === "Long" ? "long" : "short",
    // String(null) is the truthy text "null"; keep a missing grade missing.
    grade: typeof plan.grade === "string" && plan.grade.trim() ? plan.grade : "",
    confidence: Number(plan.confidence) || 0,
    entry,
    stopLoss,
    takeProfit,
    units: sizeUnits(equity, riskPct, entry, stopLoss),
    riskPct,
    reasoning: plan.notes ?? "",
    triggered: plan.triggered !== false,
    triggerRule: plan.triggerRule ?? null,
    runner: plan.liquidityDraw ? runnerLevels(plan.bias === "Long", takeProfit, parseLevel(plan.tp2), plan.liquidityDraw.finalPool) : null,
  };
}

/** Directional plan record for a breakout continuation, so scan_log shows exactly what was filed. */
export function breakoutPlan(plan: TradePlan, bo: BreakoutCandidate): TradePlan {
  const caps = bo.caps.map(c => ({ label: c.label, cap: c.cap, reason: c.reason }));
  return {
    ...plan, grade: bo.grade, bias: bo.side === "long" ? "Long" : "Short", entryModel: "breakout_continuation",
    entry: String(bo.entry), stop: String(bo.stop), tp1: String(bo.target), tp2: "-", triggered: true, triggerRule: undefined,
    gradeCaps: [...(plan.gradeCaps ?? []), ...caps],
    notes: `Breakout continuation: ${bo.reason}`,
  };
}
