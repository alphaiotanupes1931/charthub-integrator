// AI Signal Engine - scans a watchlist through the 3-layer stack and returns
// a compact BUY/SELL/HOLD signal per ticker. Reuses market-data + research +
// planner helpers directly (not through runResearchPlan) so it stays a single
// server call for the whole watchlist.

import { getGatewayKey } from "@/lib/gateway-key";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSnapshot } from "./market-data.server";
import { runResearch } from "./research.server";
import { runPlanner } from "./planner.server";
import type { TradePlan } from "./types";

/**
 * Signal lifecycle. A setup that satisfies the structure rules is not an entry
 * yet: it becomes one when the confirming bar has CLOSED and price is actually
 * at the planned entry. "forming" is surfaced as "setup developing" so the
 * engine is visibly working without putting anyone in early; only "confirmed"
 * is an entry.
 */
export type SignalState = "forming" | "confirmed" | "invalidated";

export type Signal = {
  liquidityDraw?: TradePlan["liquidityDraw"];
  ticker: string;
  /** Market price used to build the plan, required when filing it for scoring. */
  refPrice: number | null;
  action: "BUY" | "SELL" | "HOLD";
  grade: TradePlan["grade"];
  confidence: number;
  entry: string;
  stop: string;
  tp1: string;
  rr: string;
  notes: string;
  generatedAt: string;
  state: SignalState;
  /** Why the signal sits in this state, in plain language. */
  stateReason: string;
  /** Price that has to trade/close before "forming" becomes "confirmed". */
  triggerLevel?: number;
  /** Seconds until the bar being watched closes; 0 when it already has. */
  secondsToBarClose?: number;
  /** Background entry trials, saved with the signal and never used for live levels. */
  trials?: SignalTrials;
  /** Rules that held the grade down. */
  gradeCaps?: Array<{ label: string; cap: string }>;
  /** Setup recognition labels, only for accounts with the flag on. */
  recognizedSetups?: TradePlan["recognizedSetups"];
};

export type SignalTrials = {
  obShadowEntry: number | null;
  obShadowStop: number | null;
  obShadowLabel: string | null;
  seqShadowEntry: number | null;
  seqShadowStop: number | null;
  seqShadowTarget: number | null;
  seqShadowStatus: string | null;
  seqShadowLabel: string | null;
  seqSessionPhase: string | null;
  seqH1Phase: string | null;
  entryModel: string;
  entryCandidates: import("../entry-candidates").EntryCandidates | null;
};

export function trialFields(plan: TradePlan): SignalTrials {
  const ob = plan.obEntryShadow;
  const seq = plan.sequenceShadow;
  return {
    obShadowEntry: ob?.entry ?? null,
    obShadowStop: ob?.stop ?? null,
    obShadowLabel: ob?.label ?? null,
    seqShadowEntry: seq?.entry ?? null,
    seqShadowStop: seq?.stop ?? null,
    seqShadowTarget: seq?.target ?? null,
    seqShadowStatus: seq?.status ?? null,
    seqShadowLabel: seq?.label ?? null,
    seqSessionPhase: seq?.sessionPhase ? `${seq.sessionPhase.session}:${seq.sessionPhase.phase}` : null,
    seqH1Phase: seq?.h1Phase ?? null,
    entryModel: plan.entryModel ?? "legacy",
    entryCandidates: plan.entryCandidates ?? null,
  };
}

const DEFAULT_WATCHLIST = [
  "XAU/USD", "XAG/USD", "WTI Oil",
  "NAS100", "SPX500", "US30",
  "EUR/USD", "GBP/USD", "USD/JPY",
  "BTC/USD", "ETH/USD",
];


const Input = z.object({
  tickers: z.array(z.string().min(1).max(20)).optional(),
  interval: z.string().default("60"),
});

/**
 * The grade is the authority, not the confidence number. A graded plan with a
 * direction (including Demo-tradeable C setups, whose confidence sits around
 * 40) is a BUY/SELL, the same as Autopilot reads it. A confidence cut-off here
 * used to hide every C setup on the Signals page as HOLD / NO ENTRY.
 */
export function toAction(plan: TradePlan): Signal["action"] {
  if (plan.grade === "NO ENTRY" || plan.bias === "Neutral") return "HOLD";
  return plan.bias === "Long" ? "BUY" : "SELL";
}

/**
 * Promotion rule: a setup is only an entry once the lower timeframe has
 * confirmed on a CLOSED bar and price is at the planned entry. Everything else
 * that still has a valid thesis stays "forming" instead of being shown as a
 * live entry, which is what put traders in one to two bars early.
 */
export function signalState(
  plan: TradePlan,
  action: Signal["action"],
): { state: SignalState; stateReason: string } {
  if (plan.grade === "NO ENTRY" || plan.bias === "Neutral") {
    return { state: "invalidated", stateReason: "No valid setup on this instrument right now." };
  }
  if (action === "HOLD") {
    return { state: "forming", stateReason: "Thesis is valid but conviction is below the entry threshold." };
  }
  if (plan.triggered === false) {
    return {
      state: "forming",
      stateReason: plan.triggerRule ?? "Waiting for the confirming candle to close at the entry.",
    };
  }
  return { state: "confirmed", stateReason: plan.triggerRule ?? "Confirmed on the closed candle at the entry." };
}


export const runSignalScan = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => Input.parse(raw))
  .handler(async ({ data }): Promise<Signal[]> => {
    const apiKey = getGatewayKey();
    if (!apiKey) return [];
    const tickers = data.tickers && data.tickers.length ? data.tickers : DEFAULT_WATCHLIST;
    const sr = await import("@/lib/setup-recognition.server");
    const setupsOn = await sr.setupRecognitionEnabled(await sr.optionalRequestUserId());
    const results = await Promise.all(tickers.map(async (ticker): Promise<Signal | null> => {
      try {
        const snap = await getSnapshot(ticker, data.interval);
        if (snap.source === "unavailable" || snap.candles.length < 20) {
          // Keep the instrument visible instead of dropping it silently, so a
          // feed hiccup on US30 / Silver / Oil is obvious rather than looking
          // like the scanner skipped them.
          return {
            ticker,
            refPrice: null,
            action: "HOLD",
            grade: "NO ENTRY",
            confidence: 0,
            entry: "-",
            stop: "-",
            tp1: "-",
            rr: "-",
            notes: "Price feed unavailable for this instrument right now. Re-run the scan in a moment.",
            generatedAt: new Date().toISOString(),
            state: "invalidated",
            stateReason: "No price feed for this instrument right now.",
          };
        }

        const memo = await runResearch(apiKey, snap);
        const plan = await runPlanner(apiKey, snap, memo);
        const action = toAction(plan);
        const lifecycle = signalState(plan, action);
        // Neutral / NO ENTRY carries no trade levels.
        const noTrade = plan.grade === "NO ENTRY" || plan.bias === "Neutral";
        return {
          ticker,
          refPrice: snap.lastPrice,
          action,
          grade: plan.grade,
          confidence: plan.confidence,
          entry: noTrade ? "-" : plan.entry,
          stop: noTrade ? "-" : plan.stop,
          tp1: noTrade ? "-" : plan.tp1,
          rr: plan.rr,
          notes: plan.notes,
          generatedAt: new Date().toISOString(),
          state: lifecycle.state,
          stateReason: lifecycle.stateReason,
          triggerLevel: plan.triggerLevel,
          secondsToBarClose: snap.bar?.secondsToClose ?? 0,
          trials: trialFields(plan),
          gradeCaps: (plan.gradeCaps ?? []).map((c) => ({ label: c.label, cap: c.cap })),
          liquidityDraw: plan.liquidityDraw,
          ...(setupsOn ? { recognizedSetups: sr.setupsForSnapshot(snap) } : {}),
        };
      } catch { return null; }
    }));
    const signals = results.filter((s): s is Signal => s !== null);

    // Fire-and-forget: post A/A+ actionable signals to the shared Discord feed.
    // Only CONFIRMED setups are posted - a forming setup broadcast as an entry
    // is exactly the "too early" complaint.
    const topSignals = signals.filter(
      (s) => (s.grade === "A" || s.grade === "A+") && s.action !== "HOLD" && s.state === "confirmed",
    );
    if (topSignals.length > 0) {
      try {
        const { sendDiscordShared } = await import("@/lib/briefings.server");
        const lines = topSignals.map((s) =>
          `**${s.grade}** ${s.action} ${s.ticker} · Entry ${s.entry} · Stop ${s.stop} · TP1 ${s.tp1} · R:R ${s.rr} · ${s.confidence}%`,
        );
        await sendDiscordShared(`**High-conviction signals**\n${lines.join("\n")}`).catch(() => undefined);
      } catch { /* non-fatal */ }
    }

    return signals;
  });
