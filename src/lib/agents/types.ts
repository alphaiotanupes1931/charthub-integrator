// Shared types for the 3-layer agent stack:
//   L1 Data  → MarketSnapshot
//   L2 Research → AnalystNote[] + ResearchMemo
//   L3 Planner → TradePlan

import type { BosRead } from "@/lib/protectedStructure";
export type { BosRead };

export type Candle = { time: number; open: number; high: number; low: number; close: number; volume?: number };

export type OrderBlockRead = {
  kind: "bullish" | "bearish";
  top: number;
  bot: number;
  time: number;
  mitigated: boolean;
  mitigations: number;
  strength: number;
  breakLevel: number;
  quality: number;
  qualityLabel: "high" | "medium" | "low";
  aligned: boolean;
  liquiditySweep: boolean;
  distanceAtr: number;
};

/** Real order-flow metrics derived from OHLCV. See order-flow.server.ts. */
export type OrderFlow = {
  /** True when the feed supplied no volume and it was estimated from bar range. */
  estimated: boolean;
  bars: number;
  delta: number;
  deltaAvg: number;
  cvd: number;
  cvdSlope: number;
  poc: number;
  valueAreaLow: number;
  valueAreaHigh: number;
  priceVsPoc: "above" | "below" | "at";
  buyPct: number;
  imbalanceSkew: number;
  stackedImbalances: number;
  stackedSide: "buy" | "sell" | "none";
  depth: "thin" | "normal" | "deep" | "absorbing";
  lastVolRatio: number;
  bias: "bullish" | "bearish" | "neutral";
  /**
   * True when the most recent bar's delta points the opposite way to the
   * cumulative read (e.g. CVD rising while the live bar sells off hard). The
   * flow is then not confirming anything, so it cannot back a high grade.
   */
  deltaConflict: boolean;
};

export type MarketSnapshot = {
  /** Exact homogeneous host/price stream used for draw detection. */
  liquidityFeed?: string;
  candlesDaily?: Candle[];
  ticker: string;
  interval: string;
  source: "oanda" | "yahoo" | "coingecko" | "twelvedata" | "binance" | "cached" | "backup" | "unavailable";
  lastPrice: number;
  candles: Candle[];
  stats: {
    high20: number;
    low20: number;
    high50: number;
    low50: number;
    atr14: number;
    changePct24h: number;
    range20Pct: number;
  };
  cisd: {
    state: "bullish" | "bearish" | "none";
    level: number;
    trigger: number;
    proj1: number;
    proj2: number;
    htfBias: "bullish" | "bearish" | "neutral";
  };
  sessionsActive: string[];
  fetchedAt: string;
  mtf?: MtfContext;
  orderFlow?: OrderFlow;
  /** Closed 4H candles, the anchor series the bias engine reads. */
  candles4h?: Candle[];
  /** ATR(14) of the 4H series, used for every ATR gate in the bias engine. */
  atr4h?: number;
  /** Closed 1H/15m/5m series used by the top-down entry cascade. */
  candles1h?: Candle[];
  candles15m?: Candle[];
  candles5m?: Candle[];
  /**
   * Bar completion. `candles` holds CLOSED bars only, so structure and grading
   * never read a half-formed candle. The live price of the bar still forming is
   * kept separately for distance/entry checks.
   */
  bar?: {
    /** True when the feed's newest row was still forming and was set aside. */
    formingDropped: boolean;
    /** Seconds until the forming bar closes; 0 when the series is fully closed. */
    secondsToClose: number;
    /** Close of the last CLOSED bar - what confirmation is judged on. */
    lastClosedPrice: number;
  };
};

// Multi-timeframe context (4H → 1H → 15m cascade).
// 4H sets direction/trend/key levels/S&D. 1H reads structure (breaks, reversal,
// OB, FVG, liquidity). 15m confirms entry.
export type MtfContext = {
  h4: {
    direction: "bullish" | "bearish" | "neutral";
    trend: "up" | "down" | "range";
    keyLevels: { support: number[]; resistance: number[] };
    supplyDemand: { supply: [number, number][]; demand: [number, number][] };
  };
  h1: {
    structureBreak: "bullish" | "bearish" | "none";
    reversal: "bullish" | "bearish" | "none";
    orderBlocks: { bull: [number, number][]; bear: [number, number][] };
    orderBlockDetails?: OrderBlockRead[];
    fvg: { bull: [number, number][]; bear: [number, number][] };
    liquidity: { buyside: number[]; sellside: number[] };
    /**
     * Quality of the most recent 1H break of structure: did the low/high that
     * produced the broken swing sweep liquidity first (protected) or not
     * (unprotected, the break that stops traders out).
     */
    bos?: BosRead | null;
  };
  m15: {
    confirmation: "bullish" | "bearish" | "none";
    reason: string;
  };
  alignment: "aligned-long" | "aligned-short" | "mixed" | "none";
  /** Full ladder: Monthly, Weekly, Daily, 4H, 1H, 15m, 5m, 1m. */
  ladder?: TimeframeRead[];
};

/** One rung of the timeframe ladder. */
export type TimeframeRead = {
  label: "Monthly" | "Weekly" | "Daily" | "4H" | "1H" | "15m" | "5m" | "1m";
  interval: string;
  bias: "bullish" | "bearish" | "neutral";
  trend: "up" | "down" | "range";
  structure: "bullish" | "bearish" | "none";
  last: number;
  high: number;
  low: number;
  changePct: number;
  bars: number;
};

export type AnalystRole = "technical" | "macro" | "sentiment" | "risk";

export type AnalystNote = {
  role: AnalystRole;
  bias: "bullish" | "bearish" | "neutral";
  confidence: number; // 0..100
  summary: string;    // one to three sentences
  keyLevels?: number[];
};

export type ResearchMemo = {
  ticker: string;
  interval: string;
  generatedAt: string;
  notes: AnalystNote[];
  consensus: "bullish" | "bearish" | "neutral";
  consensusConfidence: number;
};

export type TradePlan = {
  liquidityDraw?: {
    status: string; side: "buyside" | "sellside" | null; feed: string;
    lastSweep: { price: number; time: number } | null;
    pools: Array<{ price: number; frame: string }>;
    sizeMultiplier: number; continuation: boolean; finalTarget?: number;
    /** F9: last ordered liquidity pool; the runner's hard exit after TP2. */
    finalPool?: number;
    /** Hours between the sweep wick bar and the scan. */
    sweepAgeHours?: number;
    cancelled?: { reason: string; time: number; level: number; previousSide: "buyside" | "sellside" } | null;
  };
  /** Breakout continuation seen while waiting for a fresh zone. Used only for opted-in autopilot users. */
  breakoutCandidate?: import("../detector/breakout-continuation").BreakoutCandidate | null;
  /** Immutable ruleset identifier used to reproduce and audit this scan. */
  methodologyVersion: string;
  grade: "A+" | "A" | "B" | "C" | "NO ENTRY";
  bias: "Long" | "Short" | "Neutral";
  confidence: number;
  notes: string;
  entry: string;
  stop: string;
  tp1: string;
  tp2: string;
  rr: string;
  details: string;
  memo: ResearchMemo;
  /** Real order-flow metrics for the scanned instrument. */
  orderFlow?: OrderFlow;
  /** Daily bias for the day, from the Daily rung of the ladder. */
  dailyBias?: "bullish" | "bearish" | "neutral";
  /** Current trend, from the 4H rung - can disagree with daily bias. */
  currentTrend?: "up" | "down" | "range";
  /** Short plain-language synopsis of why this grade was given. */
  synopsis?: string;
  /** Trial-only entry/stop from this market's measured pullbacks. Never traded. */
  instrumentEntryShadow?: import("../instrument-entry-shadow").EntryShadow | null;
  /** Trial-only entry at the 15m order block inside the 1H order block. Never traded. */
  obEntryShadow?: import("../ob-entry-shadow").ObEntryShadow | null;
  /** Trial-only full sequence: session phase, 1H phase, sweep, break, retest, OB entry. Never traded. */
  sequenceShadow?: import("../sequence-entry-shadow").SequenceShadow | null;
  /** Entry framework v2: four candidate entries off one confirmed break. Recorded only. */
  entryCandidates?: import("../entry-candidates").EntryCandidates | null;
  /** Which entry model produced the live entry price. */
  entryModel?: import("../entry-candidates").EntryModel;
  /** Every rule that capped this grade, with the binding one flagged. */
  gradeCaps?: Array<{
    label: string;
    cap: "A+" | "A" | "B" | "C" | "NO ENTRY";
    reason: string;
    binding?: boolean;
  }>;
  /** Provider and candle audit trail for this exact scan. */
  dataSource?: MarketSnapshot["source"];
  dataFetchedAt?: string;
  candleCount?: number;
  /** Market price this plan was measured against, at dataFetchedAt. */
  refPrice?: number;
  /** True when the setup fights the Daily and 4H direction. */
  counterTrend?: boolean;
  /**
   * Label only: with the daily bias, against it (a retracement inside the daily
   * move), or counter-trend to both. Does not change grading.
   */
  trendRelation?: {
    label: string;
    note: string;
    againstDaily: boolean;
    counterTrend: boolean;
    pullbackIntoDaily: boolean;
  };
  /**
   * Whether the 4H and 1H agree (trend), disagree (fade, B at best), or the 4H
   * itself has turned (reversal, C at best).
   */
  setupType?: "trend" | "fade" | "reversal";
  /** On a fade: the level that kills the thesis and turns the other side on. */
  flipLevel?: number;
  /** False when the lower timeframes have not confirmed yet: plan is not live. */
  triggered?: boolean;
  /** Price that has to trade/close before the plan is valid. */
  triggerLevel?: number;
  /** Liquidity sweep gate, recorded in shadow next to the published plan. */
  sweepGate?: import("@/lib/sweep-gate").SweepGateResult;
  /** Spec 2 Fix 4/5 shadow: reversal (internal only) and Wyckoff context labels. */
  spec2Shadow?: {
    reversal: import("@/lib/sweep-reversal").SweepReversal;
    context: import("@/lib/wyckoff-context").WyckoffContext;
    contextCap: import("@/lib/spec2").GradeCap | null;
  };
  /** Plain-language confirmation rule for this setup. */
  triggerRule?: string;
  /** Machine-readable risk flags, e.g. COUNTER_TREND_FADE. */
  flags?: string[];
  /** Higher-timeframe (Daily) bias at scan time. */
  htfBias?: "bullish" | "bearish" | "neutral";
  /** Session/execution warnings the trader must see (thin volume, mitigated block). */
  warnings?: string[];
  /** Setup recognition labels (display only; never affect grade or orders). */
  recognizedSetups?: import("@/lib/detector/setup-recognition").RecognizedSetup[];
  /** Classic chart pattern read on the scan's candles, for drawing on the chart. */
  chartPattern?: {
    name: string;
    direction: "bullish" | "bearish" | "neutral";
    status: "forming" | "confirmed";
    trigger: number;
    invalidation: number;
    points: Array<{ time: number; price: number }>;
  };
  /** Session volume read for the last bar and the stop floor it produced. */
  sessionVolume?: {
    session: "Sydney" | "Tokyo" | "London" | "New York";
    /** last bar volume as a multiple of the session median */
    ratio: number;
    thin: boolean;
    label: string;
    /** minimum stop distance applied, in ATR multiples */
    stopAtr: number;
  };
  /** Set when the entry sits inside an order block price has already tested. */
  mitigatedEntry?: { mitigations: number; warning: string };
  /** Set when the platform chose the playbook from live market conditions. */
  autoStrategy?: { name: string; slug: string; regime: string; reason: string };
  /** Auto-selected or trader-overridden holding style for this setup. */
  tradeStyle?: "scalp" | "intraday" | "swing";
  /** The selected institutional entry zone and its deterministic quality. */
  entryZone?: {
    label: string;
    top: number;
    bottom: number;
    quality: number;
    qualityLabel: "high" | "medium" | "low";
    distanceAtr: number;
  };

};
