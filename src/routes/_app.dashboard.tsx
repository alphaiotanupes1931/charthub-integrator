import { PageInstructions } from "@/components/PageInstructions";
import { pipsBetween } from "@/lib/pips.shared";
import { TraderTypePrompt } from "@/components/trader-profile/TraderTypePrompt";
import { InfoTip } from "@/components/InfoTip";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TradingViewChart } from "@/components/TradingViewChart";
import { NativeChart, LEVEL_META, type LevelKey, type ChartSnapshot } from "@/components/NativeChart";
import { CANDLE_STYLES, CANDLE_STYLE_MAP, type CandleStyleId } from "@/lib/candleStyles";
import { enforceGradeDirection } from "@/lib/chartAnnotations";

import { emitFirstWeekEvent } from "@/hooks/useFirstWeek";
import { ChevronDown, Crosshair, Loader2, Check, Activity, LayoutGrid, Clock, MessageSquare, X, Plug, Square, Paperclip, ChevronUp, PanelRightClose, PanelRightOpen, BarChart3, ThumbsUp, ThumbsDown, Brain, LineChart, Settings2, Maximize, Minimize, Maximize2, Minimize2, BookOpen, FlaskConical, Zap, Info, Bot } from "lucide-react";


import { useCoachVoice } from "@/hooks/useCoachVoice";
import { DashboardChatPanel, type DashboardChatHandle } from "@/components/DashboardChatPanel";
import { ChartConceptOverlay } from "@/components/ConceptDiagram";
import { ChartSignalCards } from "@/components/ChartSignalCards";
import { TradeMindAccuracy } from "@/components/TradeMindAccuracy";
import { ScanStamp } from "@/components/ScanStamp";
import { ScanVersionHistory } from "@/components/ScanVersionHistory";
import { ChartTradeBar } from "@/components/ChartTradeBar";
import { useTimezone, TIMEZONE_OPTIONS } from "@/hooks/useTimezone";
import { computeTiming, clockLabel, tzAbbrev, type TradeStyle } from "@/lib/tradeTiming";

import { TodaysRecommendation } from "@/components/TodaysRecommendation";
import { findStrategyByName, allStrategies } from "@/lib/customStrategies";
import { StrategyPresetCard } from "@/components/StrategyPresetCard";
import { readActiveStrategy, writeActiveStrategy } from "@/lib/chat-client";
import { AUTO_STRATEGY, isAutoStrategy } from "@/lib/strategyAuto";
import { SCAN_LENSES, readActiveLensId, writeActiveLensId, findLens, type ScanLensId } from "@/lib/scanLens";
import { ActionLoader } from "@/components/ActionLoader";
import { clearLastThreadId, readActiveCoach, writeActiveCoach, COACH_KEY, writeLastChart, readLastThreadId, writeLastThreadId } from "@/lib/chat-client";
import { voiceForCoach } from "@/lib/coachVoices";
import { COACH_ICON_META, DEFAULT_COACH_ICON } from "@/lib/coachMeta";
import { ANALYSIS_MODELS } from "@/lib/analysis-models";
import { useAnalysisModel } from "@/hooks/useAnalysisModel";
import { reportSystemNotice } from "@/lib/notifications.functions";
import { runResearchPlan } from "@/lib/agents/research.functions";
import { TradingDesk } from "@/components/TradingDesk";
import { recordHermesFeedback } from "@/lib/agents/hermes.functions";
import { listChatThreads, createChatThread, deleteChatThread, renameChatThread } from "@/lib/chat.functions";
import type { ResearchMemo, OrderFlow } from "@/lib/agents/types";
import { Link } from "@tanstack/react-router";
import { useTradeLogged } from "@/hooks/useTradeLogged";
import { PassTradeButton } from "@/components/PassTradeButton";
import { recordSignal, takeTrade } from "@/lib/signalHistory";
import { SetupChips } from "@/components/SetupChips";
import { formatJournalPerf } from "@/lib/journalStats";
import { toast } from "sonner";
import { AutoBacktestVerify } from "@/components/AutoBacktestVerify";
import { useEntitlements } from "@/hooks/useEntitlements";
import { QuotaBadge } from "@/components/QuotaBadge";
import { UpgradeModal } from "@/components/UpgradeModal";
import { PreScanCheck } from "@/components/PreScanCheck";
import { MarketClock } from "@/components/MarketClock";
import { AutoTradingToggle, AUTO_TRADE_CONTEXT_KEY } from "@/components/AutoTradingToggle";
import { TradeOfferDialog, type TradeOffer } from "@/components/TradeOfferDialog";
import { setupAction } from "@/lib/setup-action.shared";
import { gradeMeets } from "@/lib/autopilot.shared";
import { deriveOrderType } from "@/lib/order-type";
import { getAutoTradeContext } from "@/lib/auto-trade.functions";
import { SCANNER_METHODOLOGY_VERSION } from "@/lib/scanner-methodology";
import { useQuery } from "@tanstack/react-query";
import { useServerFn as useServerFnForAutoTrade } from "@tanstack/react-start";
import { listOandaInstruments } from "@/lib/broker-oanda.functions";
import { listTradeLockerTradable } from "@/lib/broker-tradelocker.functions";
import { OANDA_NAME_BY_TICKER, tvSymbolForOanda, oandaLabel, FUTURES_ONLY_TICKERS } from "@/lib/oanda-instruments";


// Scan context: the active strategy playbook is fed to the planner so the
// Analysis grade is scored against the same rules the chat coach uses.
function autoStrategyOn(): boolean {
  return isAutoStrategy(readActiveStrategy());
}

function activeStrategyId(): string | undefined {
  const name = readActiveStrategy();
  return !name || isAutoStrategy(name) ? undefined : name;
}

function activeStrategyDesc(): string | undefined {
  const name = readActiveStrategy();
  if (!name || isAutoStrategy(name)) return undefined;
  const s = findStrategyByName(name);
  if (!s) return name;
  const bits = [
    s.name,
    "style" in s && s.style ? `style ${s.style}` : "",
    "level" in s && s.level ? `level ${s.level}` : "",
    "rr" in s && s.rr != null ? `baseline R:R ${s.rr}` : "",
    "winRate" in s && s.winRate != null ? `baseline win rate ${s.winRate}%` : "",
    "rules" in s && s.rules ? `rules: ${s.rules}` : "",
    s.description ?? "",
  ].filter(Boolean);
  return bits.join(" | ").slice(0, 800);
}




type DashboardSearch = { ask?: string; symbol?: string; thread?: string; scan?: string };

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard, TradeMind" },
      { name: "description", content: "Live chart and AI setup analysis for your active instrument." },
      { property: "og:title", content: "TradeMind Trading Dashboard" },
      { property: "og:description", content: "Review liquidity draws, chart patterns and protected trading setups." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): DashboardSearch => ({
    ask: typeof s.ask === "string" ? s.ask : undefined,
    symbol: typeof s.symbol === "string" ? s.symbol : undefined,
    thread: typeof s.thread === "string" ? s.thread : undefined,
    scan: typeof s.scan === "string" ? s.scan : undefined,
  }),

  component: Dashboard,
});

const INTERVALS = [
  { label: "1m",  value: "1"   },
  { label: "5m",  value: "5"   },
  { label: "15m", value: "15"  },
  { label: "1H",  value: "60"  },
  { label: "4H",  value: "240" },
  { label: "1D",  value: "D"   },
  { label: "1W",  value: "W"   },
  { label: "1M",  value: "M"   },
];

type Symbol = { tv: string; ticker: string; name: string; venue: string };

function symbolLabel(s: Symbol) {
  // Human-friendly label used in AI prompts so the assistant refers to the
  // instrument the trader sees on the chart (e.g. "Gold" instead of "XAU/USD").
  return s.name ? `${s.name} (${s.ticker})` : s.ticker;
}

function historyInstrumentTitle(s: Symbol) {
  const key = s.ticker.toUpperCase().replace("/", "");
  const nice: Record<string, string> = {
    XAUUSD: "XAU Gold",
    XAGUSD: "XAG Silver",
    BTCUSD: "BTC",
    ETHUSD: "ETH",
    XRPUSD: "XRP",
    NAS100: "NAS100",
    US30: "US30",
    SPX500: "SPX500",
    "WTI OIL": "WTI Oil",
  };
  return nice[key] ?? key;
}

// Guard: any scan prompt must reference the symbol currently shown on the chart.
// If the prompt is missing the friendly name or the ticker, we warn loudly so the
// mismatch can never silently ship (e.g. "analyzing XAU/USD" while viewing Gold,
// or scanning Silver while Gold is loaded).
function assertScanPromptMatchesSymbol(prompt: string, symbol: Symbol, ctx: string) {
  const p = prompt.toLowerCase();
  const missing: string[] = [];
  if (symbol.name && !p.includes(symbol.name.toLowerCase())) missing.push(`name "${symbol.name}"`);
  if (symbol.ticker && !p.includes(symbol.ticker.toLowerCase())) missing.push(`ticker "${symbol.ticker}"`);

  // Detect a foreign symbol slipping into the prompt (e.g. Gold prompt mentioning EUR/USD).
  const foreign = SYMBOLS.find(
    (s) =>
      s.tv !== symbol.tv &&
      (p.includes(s.ticker.toLowerCase()) ||
        (s.name && p.includes(s.name.toLowerCase()))),
  );

  if (missing.length === 0 && !foreign) return true;

  const detail = [
    missing.length ? `missing ${missing.join(", ")}` : null,
    foreign ? `references other symbol "${foreign.ticker}"` : null,
  ]
    .filter(Boolean)
    .join("; ");

  const msg = `Scan/symbol mismatch (${ctx}): chart is ${symbolLabel(symbol)} [${symbol.tv}] but prompt ${detail}.`;
  console.warn("[scan-guard]", msg, { prompt, symbol });
  toast.warning("Scan/symbol mismatch", {
    description: `Chart is ${symbolLabel(symbol)} but the scan prompt ${detail}.`,
  });
  return false;
}


const SYMBOLS: Symbol[] = [
  { tv: "OANDA:XAUUSD",      ticker: "XAU/USD", name: "Gold Spot",        venue: "OANDA"     },
  { tv: "OANDA:XAGUSD",      ticker: "XAG/USD", name: "Silver Spot",      venue: "OANDA"     },
  { tv: "OANDA:NAS100USD",   ticker: "NAS100",  name: "US Nasdaq 100",    venue: "OANDA"     },
  { tv: "OANDA:US30USD",     ticker: "US30",    name: "Dow Jones",        venue: "OANDA"     },
  { tv: "OANDA:SPX500USD",   ticker: "SPX500",  name: "S&P 500",          venue: "OANDA"     },
  { tv: "OANDA:WTICOUSD",    ticker: "WTI Oil", name: "US Crude Oil",     venue: "OANDA"     },
  { tv: "OANDA:EURUSD",      ticker: "EUR/USD", name: "Euro / Dollar",    venue: "OANDA"     },
  { tv: "OANDA:GBPUSD",      ticker: "GBP/USD", name: "Pound / Dollar",   venue: "OANDA"     },
  { tv: "OANDA:USDJPY",      ticker: "USD/JPY", name: "Dollar / Yen",     venue: "OANDA"     },
  // Crypto is quoted from Coinbase: Binance.com does not serve US residents and
  // Binance.US is a separate, more limited exchange, so Coinbase Advanced Trade
  // is the venue a US trader can actually execute on.
  { tv: "COINBASE:BTCUSD",   ticker: "BTC/USD", name: "Bitcoin",          venue: "Coinbase"  },
  { tv: "COINBASE:ETHUSD",   ticker: "ETH/USD", name: "Ethereum",         venue: "Coinbase"  },
  { tv: "COINBASE:XRPUSD",   ticker: "XRP/USD", name: "Ripple",           venue: "Coinbase"  },
  { tv: "COINBASE:SOLUSD",   ticker: "SOL/USD", name: "Solana",           venue: "Coinbase"  },

];

// Resolve a chat-history "symbol" tag (e.g. "XAU Gold", "SPX500", "BTC")
// back to a SYMBOLS entry so clicking a past chat can switch the chart.
function findSymbolFromTag(tag?: string | null): Symbol | null {
  if (!tag) return null;
  const norm = tag.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const map: Record<string, string> = {
    XAUGOLD: "XAU/USD", XAU: "XAU/USD", GOLD: "XAU/USD", XAUUSD: "XAU/USD",
    XAGSILVER: "XAG/USD", XAG: "XAG/USD", SILVER: "XAG/USD", XAGUSD: "XAG/USD",
    BTC: "BTC/USD", BTCUSD: "BTC/USD",
    ETH: "ETH/USD", ETHUSD: "ETH/USD",
    XRP: "XRP/USD", XRPUSD: "XRP/USD",
    SOL: "SOL/USD", SOLUSD: "SOL/USD", SOLANA: "SOL/USD", SOLUSDT: "SOL/USD",
    NAS100: "NAS100", NDX: "NAS100", QQQ: "NAS100",
    US30: "US30", DJI: "US30", DIA: "US30",
    SPX500: "SPX500", SPX: "SPX500", GSPC: "SPX500", SPY: "SPX500",
    WTIOIL: "WTI Oil", WTI: "WTI Oil", OIL: "WTI Oil",
    EURUSD: "EUR/USD", GBPUSD: "GBP/USD", USDJPY: "USD/JPY",
  };
  const ticker = map[norm];
  if (!ticker) return null;
  return SYMBOLS.find((s) => s.ticker === ticker) ?? null;
}

type ScanResult = {
  recognizedSetups?: import("@/lib/detector/setup-recognition").RecognizedSetup[];
  chartPattern?: import("@/components/NativeChart").ChartPatternOverlay;
  obEntryShadow?: import("@/lib/ob-entry-shadow").ObEntryShadow | null;
  sequenceShadow?: import("@/lib/sequence-entry-shadow").SequenceShadow | null;
  entryCandidates?: import("@/lib/entry-candidates").EntryCandidates | null;
  entryModel?: import("@/lib/entry-candidates").EntryModel;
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
  memo?: ResearchMemo;
  orderFlow?: OrderFlow;
  dailyBias?: "bullish" | "bearish" | "neutral";
  currentTrend?: "up" | "down" | "range";
  synopsis?: string;
  liquidityDraw?: import("@/lib/agents/types").TradePlan["liquidityDraw"];
  gradeCaps?: Array<{ label: string; cap: string; reason: string; binding?: boolean }>;
  dataSource?: string;
  dataFetchedAt?: string;
  candleCount?: number;
  refPrice?: number;
  counterTrend?: boolean;
  trendRelation?: {
    label: string;
    note: string;
    againstDaily: boolean;
    counterTrend: boolean;
    pullbackIntoDaily: boolean;
  };
  htfBias?: "bullish" | "bearish" | "neutral";
  autoStrategy?: { name: string; slug: string; regime: string; reason: string };
  tradeStyle?: TradeStyle;
  triggered?: boolean;
  triggerLevel?: number;
  triggerRule?: string;
  /** Institutional zone (usually a 1H order block) the entry is anchored to. */
  entryZone?: {
    label: string;
    top: number;
    bottom: number;
    quality: number;
    qualityLabel: "high" | "medium" | "low";
    distanceAtr: number;
  };

};

function fmtPrice(n: number, decimals: number): string {
  return n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Compact volume figures: 1.2M, 340K, 512. */
function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
}

function decimalsFor(price: number): number {
  if (price >= 1000) return 2;
  if (price >= 10) return 3;
  if (price >= 1) return 4;
  return 5;
}

type NormalizedLevels = {
  bias: "long" | "short" | "neutral";
  entry?: number;
  stop?: number;
  tp1?: number;
  tp2?: number;
};

/** Single source of truth for the numbers shown in chat and on the Setup chart. */
function normalizePlanLevels(plan: ScanResult, last?: number): NormalizedLevels {
  const num = (s: string): number | undefined => {
    if (!s || s === "-") return undefined;
    const n = parseFloat(String(s).replace(/[^0-9.\-]/g, ""));
    return isFinite(n) ? n : undefined;
  };
  const bias = (plan.bias === "Long" ? "long" : plan.bias === "Short" ? "short" : "neutral") as NormalizedLevels["bias"];
  // A Neutral or NO ENTRY read is not a trade: never show entry, stop or target.
  if (bias === "neutral" || plan.grade === "NO ENTRY") return { bias };
  let entry = num(plan.entry);
  let stop = num(plan.stop);
  let tp1 = num(plan.tp1);
  let tp2 = num(plan.tp2);
  // Draw levels are the actual proximal edge / ordered pools, never synthetic R floors.
  if (plan.entryModel === "liquidity_draw_proximal") return { bias, entry, stop, tp1, tp2 };
  if (entry && stop && tp1 && tp2 && last && isFinite(last) && last > 0) {
    const tol = Math.max(last * 0.0001, Math.abs(entry - stop) * 0.05);
    if (bias === "long" && entry > last + tol) entry = last;
    if (bias === "short" && entry < last - tol) entry = last;
    const risk = Math.max(Math.abs(entry - stop), last * 0.001);
    if (bias === "long") {
      stop = entry - risk;
      tp1 = Math.max(tp1, entry + risk * 1.5);
      tp2 = Math.max(tp2, tp1 + risk * 1.5, entry + risk * 3);
    } else if (bias === "short") {
      stop = entry + risk;
      tp1 = Math.min(tp1, entry - risk * 1.5);
      tp2 = Math.min(tp2, tp1 - risk * 1.5, entry - risk * 3);
    }
  }
  return { bias, entry, stop, tp1, tp2 };
}

/**
 * Spell the entry out on the chart: order type (stop vs limit relative to the
 * live price), the exact price, an entry zone band, then stop and targets with
 * their R multiples. Shared by the scan pass and the sniper refinement so both
 * always draw the same way.
 */
function buildLevelAnnotations(
  bias: "long" | "short",
  entry: number,
  stop: number,
  tp1: number,
  tp2: number,
  last?: number,
): import("@/lib/chartAnnotations").ChartAnnotation[] {
  const dp = entry >= 10 ? (entry >= 100 ? 2 : 3) : entry >= 1 ? 4 : 5;
  const fmt = (v: number) => v.toFixed(dp);
  const risk = Math.abs(entry - stop) || entry * 0.001;
  const side = bias === "long" ? "BUY" : "SELL";
  const derived = deriveOrderType(bias, entry, last ?? null, risk);
  const orderType = derived ? derived.split(" ")[1] : "MARKET";
  const entryColor = bias === "long" ? "#22c55e" : "#ef4444";
  const band = risk * 0.12;
  const r1 = Math.abs(tp1 - entry) / risk;
  const r2 = Math.abs(tp2 - entry) / risk;
  return [
    {
      kind: "zone",
      top: entry + band,
      bottom: entry - band,
      label: `ENTRY ZONE ${fmt(entry - band)} - ${fmt(entry + band)}`,
      color: bias === "long" ? "#34d399" : "#ef4444",
    },
    {
      kind: "hline",
      price: entry,
      label: `ENTER HERE - ${side} ${orderType} @ ${fmt(entry)}`,
      color: entryColor,
    },
    { kind: "hline", price: stop, label: `STOP ${fmt(stop)} (-1R)`, color: "#ef4444", dashed: true },
    { kind: "hline", price: tp1, label: `TP1 ${fmt(tp1)} (${r1.toFixed(1)}R)`, color: "#22c55e", dashed: true },
    { kind: "hline", price: tp2, label: `TP2 ${fmt(tp2)} (${r2.toFixed(1)}R)`, color: "#22c55e", dashed: true },
  ];
}




function gradeFor(symbol: Symbol, lastPrice?: number): ScanResult {
  let h = 0;
  for (let i = 0; i < symbol.tv.length; i++) h = (h * 31 + symbol.tv.charCodeAt(i)) >>> 0;
  const grades: ScanResult["grade"][] = ["A+", "A", "B", "C", "NO ENTRY"];
  const grade = grades[h % grades.length];
  const bias = (["Long", "Short", "Neutral"] as const)[(h >> 4) % 3];
  const confidence = 55 + ((h >> 8) % 40);
  const notesByGrade: Record<ScanResult["grade"], string> = {
    "A+": "Sweep then BOS confirmed. Clean retest forming. Stop is structurally tight.",
    A:   "Strong setup. Wait for first 5m close back inside range before entry.",
    B:   "Confluence is partial. R:R only justifies a half size.",
    C:   "Choppy structure. Liquidity above and below. Skip until one side resolves.",
    "NO ENTRY": "No edge. Range mid with conflicting HTF bias. Stand down.",
  };
  // Build plan numbers - anchored to lastPrice when we have it; otherwise illustrative.
  const px = typeof lastPrice === "number" && isFinite(lastPrice) ? lastPrice : 100;
  const dec = decimalsFor(px);
  const stopPct = 0.004 + ((h >> 12) % 7) / 1000; // 0.4% - 1.1%
  const tp1R = 1.5;
  const tp2R = 3;
  let entry = px;
  let stop: number;
  let tp1: number;
  let tp2: number;
  if (bias === "Long") {
    stop = px * (1 - stopPct);
    const risk = entry - stop;
    tp1 = entry + risk * tp1R;
    tp2 = entry + risk * tp2R;
  } else if (bias === "Short") {
    stop = px * (1 + stopPct);
    const risk = stop - entry;
    tp1 = entry - risk * tp1R;
    tp2 = entry - risk * tp2R;
  } else {
    stop = px * (1 - stopPct);
    tp1 = px * (1 + stopPct * tp1R);
    tp2 = px * (1 + stopPct * tp2R);
  }
  return {
    methodologyVersion: SCANNER_METHODOLOGY_VERSION,
    grade,
    bias,
    confidence,
    notes: notesByGrade[grade],
    entry: fmtPrice(entry, dec),
    stop: fmtPrice(stop, dec),
    tp1: fmtPrice(tp1, dec),
    tp2: fmtPrice(tp2, dec),
    rr: `1 : ${tp2R}`,
    details: `Trigger: ${bias === "Neutral" ? "wait for a sweep + BOS in either direction" : `${bias.toLowerCase()} on a 5m close back through the retest`}. Invalidation: ${bias === "Long" ? "close below" : bias === "Short" ? "close above" : "structural break of"} ${fmtPrice(stop, dec)}. Manage to break-even at TP1 (${fmtPrice(tp1, dec)}), trail the runner toward TP2 (${fmtPrice(tp2, dec)}). Risk fixed at 0.5-1R of account.`,
  };
}

const gradeColor: Record<ScanResult["grade"], string> = {
  "A+": "text-primary",
  A:   "text-bull",
  B:   "text-foreground/80",
  C:   "text-destructive",
  "NO ENTRY": "text-destructive",
};

function ScreenshotAttach({ onPick }: { onPick: (file: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 rounded-full bg-accent/60 px-4 py-2.5 text-sm font-semibold hover:bg-accent transition"
        title="Upload or paste a chart screenshot for the AI to scan"
      >
        <Paperclip className="h-3.5 w-3.5" /> Scan a screenshot
      </button>
    </>
  );
}

function toBacktestTf(interval: string): "15" | "60" | "240" | "D" {
  if (interval === "1" || interval === "5" || interval === "15" || interval === "30") return "15";
  if (interval === "240") return "240";
  if (interval === "D" || interval === "1D" || interval === "W") return "D";
  return "60";
}

function ScanTicket({
  result, symbol, interval, onRescan, onAttach, onStopVoice, voiceSpeaking, onAutoTrade,
}: {
  onAutoTrade?: () => void;
  result: ScanResult;
  symbol: Symbol;
  interval: string;
  lensId: ScanLensId;
  onRescan: () => void;
  onAttach: (file: File) => void;
  onStopVoice: () => void;
  voiceSpeaking: boolean;
}) {
  const isNoEntry = result.grade === "NO ENTRY";

  const parseNum = (v?: string) => {
    const n = parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, ""));
    return Number.isFinite(n) ? n : undefined;
  };
  // Was this exact setup already saved into the journal (not just prefilled)?
  const logged = useTradeLogged({ symbol: symbol.ticker, entry: parseNum(result.entry) ?? null });

  // Compact volume / order-flow read from the research memo. The written
  // narrative (strength/weakness, coach reasoning) lives in the chat panel;
  // this card stays purely numeric and glanceable.
  const notes = result.memo?.notes ?? [];
  const riskNote = notes.find((n) => n.role === "risk");

  // Real order-flow metrics computed server-side from OHLCV.
  const of = result.orderFlow;

  // Session timing and R-multiple management for this exact plan, rendered in
  // the trader's timezone (Auto follows the device).
  const { effectiveTimezone: panelTz } = useTimezone();
  const panelTzLabel = tzAbbrev(panelTz);
  const panelTiming = computeTiming({
    symbol: symbol.ticker,
    interval,
    bias: result.bias?.toLowerCase().includes("short") ? "short" : result.bias?.toLowerCase().includes("long") ? "long" : "neutral",
    entry: parseNum(result.entry),
    stop: parseNum(result.stop),
    tp1: parseNum(result.tp1),
    tp2: parseNum(result.tp2),
    tradeStyle: result.tradeStyle,
  });

  // Daily bias is the direction for the day; current trend is what price is
  // doing right now. When they disagree the trader needs to know.
  const dailyBias = result.dailyBias ?? "neutral";
  const currentTrend = result.currentTrend ?? "range";
  const dailyBiasLabel = dailyBias === "bullish" ? "Bullish" : dailyBias === "bearish" ? "Bearish" : "Neutral";
  const currentTrendLabel = currentTrend === "up" ? "Up" : currentTrend === "down" ? "Down" : "Ranging";
  const biasTrendConflict =
    (dailyBias === "bullish" && currentTrend === "down") || (dailyBias === "bearish" && currentTrend === "up");

  // Volatility from the risk analyst read.
  const volatilityConf = riskNote?.confidence ?? 50;
  const volatilityTag = volatilityConf >= 65 ? "Elevated" : volatilityConf >= 40 ? "Normal" : "Quiet";

  return (
    <div className="space-y-5">
      {notes.length > 0 && (
        <TradingDesk
          notes={notes}
          grade={result.grade}
          bias={result.bias}
          verdict={result.synopsis ?? result.notes}
          playKey={`${result.memo?.ticker}-${result.memo?.interval}-${result.memo?.generatedAt}`}
        />
      )}
      <div className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-2 truncate">
              {symbol.ticker} · {result.bias}
            </div>
            <div className="flex items-baseline gap-3">
              <div className={`font-display text-5xl leading-none tracking-tight ${gradeColor[result.grade]}`}>
                {result.grade}
              </div>
            </div>
            {result.autoStrategy && (
              <div className="mt-3 rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-primary">
                  Strategy chosen for you · {result.autoStrategy.name}
                  <InfoTip
                    term="Why this strategy"
                    text={`${result.autoStrategy.regime} — ${result.autoStrategy.reason}`}
                  />
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {voiceSpeaking && (
              <button
                onClick={onStopVoice}
                className="inline-flex items-center gap-1.5 rounded-full bg-destructive/12 px-3.5 py-2 text-xs font-semibold text-destructive hover:bg-destructive/20 transition"
                title="Stop voice"
              >
                <Square className="h-3 w-3" /> Stop
              </button>
            )}
            <button
              onClick={onRescan}
              className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition whitespace-nowrap"
              title="Run a new scan on the current chart"
            >
              <Crosshair className="h-3 w-3" /> New scan
            </button>
          </div>
        </div>

        {/* Neal's note: say plainly whether this trades with the daily bias, is a
            retracement against it, or fights everything. Label only. */}
        {!isNoEntry && result.trendRelation && (
          <div
            className={`rounded-xl border px-3 py-2 ${
              result.trendRelation.counterTrend
                ? "border-destructive/40 bg-destructive/10"
                : result.trendRelation.againstDaily
                  ? "border-gold/40 bg-gold/10"
                  : "border-border/60 bg-muted/20"
            }`}
          >
            <div
              className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] ${
                result.trendRelation.counterTrend
                  ? "text-destructive"
                  : result.trendRelation.againstDaily
                    ? "text-gold"
                    : "text-muted-foreground"
              }`}
            >
              {result.trendRelation.label}
              <InfoTip term="Daily bias check" text={result.trendRelation.note} />
            </div>
          </div>
        )}

        <SetupChips setups={result.recognizedSetups} />

        {result.liquidityDraw && (
          <div className="border-y border-border py-3 text-xs space-y-2">
            <div className="flex justify-between gap-3 flex-wrap">
              <strong>Draw: {result.liquidityDraw.side ?? "Awaiting sweep"} · {result.liquidityDraw.status}</strong>
              <span className="text-muted-foreground">{result.liquidityDraw.feed.replace("api-fxtrade.oanda.com", "Live").replace("api-fxpractice.oanda.com", "Practice")}</span>
            </div>
            {result.liquidityDraw.lastSweep && <p>Last sweep: {fmtPrice(result.liquidityDraw.lastSweep.price, decimalsFor(result.liquidityDraw.lastSweep.price))} · {new Date(result.liquidityDraw.lastSweep.time * 1000).toLocaleString()}</p>}
            <p>Next pools: {result.liquidityDraw.pools.map(p => `${fmtPrice(p.price, decimalsFor(p.price))} (${p.frame})`).join(" → ") || "None mapped"}</p>
            <p className="text-muted-foreground">{result.liquidityDraw.continuation ? "Continuation" : "Sweep setup"} · {result.liquidityDraw.sizeMultiplier * 100}% of configured risk</p>
          </div>
        )}
        {!isNoEntry && result.triggered === false && (
          <div className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-gold">
              Not triggered yet — do not take it here
              <InfoTip
                term="Not at the entry yet"
                text={`${result.triggerRule}${result.triggerLevel ? ` Watch level: ${result.triggerLevel}.` : ""} Taking it here is early and gives you a worse price with a wider stop — leave a limit order at the entry or wait for the pullback.`}
              />
            </div>
          </div>
        )}

        {/* Order blocks are the anchor of the methodology, so the zone the entry
            came from is stated up front - above the numbers - with its measured
            quality and how far away it sits. */}
        {!isNoEntry && result.entryZone && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-primary">
                Entry anchored to {result.entryZone.label}
                <InfoTip
                  term="Why this zone"
                  text={result.entryZone.label.toLowerCase().includes("order block")
                    ? "The order block is the reason this trade exists: price has to trade back into it before the entry is valid. The stop sits just past its far edge."
                    : "No fresh order block qualified, so this entry falls back to the next-best institutional zone. Treat it as a lower-conviction anchor."}
                />
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  result.entryZone.qualityLabel === "high"
                    ? "bg-bull/15 text-bull"
                    : result.entryZone.qualityLabel === "medium"
                      ? "bg-gold/15 text-gold"
                      : "bg-destructive/15 text-destructive"
                }`}
              >
                {result.entryZone.qualityLabel} quality
              </span>
            </div>
            <div className="mt-1 text-[11px] leading-snug text-foreground/85">
              Zone {fmtPrice(Math.min(result.entryZone.bottom, result.entryZone.top), decimalsFor(result.entryZone.top))}
              {" – "}
              {fmtPrice(Math.max(result.entryZone.bottom, result.entryZone.top), decimalsFor(result.entryZone.top))}
              {" · "}quality score {Math.round(result.entryZone.quality)}/100
              {" · "}{result.entryZone.distanceAtr.toFixed(2)}x ATR from price.
            </div>
          </div>
        )}

        <div className="space-y-2">
          {!isNoEntry && logged && (
            <Link
              to="/journal"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-bull/40 bg-bull/10 px-4 py-2.5 text-xs font-semibold text-bull hover:bg-bull/20 transition"
              title={`Saved to your journal on ${new Date(logged.at).toLocaleString()}. Open the journal to edit it.`}
            >
              <Check className="h-3.5 w-3.5" /> You already logged this trade
            </Link>
          )}

          {!isNoEntry && !logged && (
            <button
              onClick={() => {
                takeTrade({
                  symbol: symbol.ticker,
                  bias: result.bias,
                  interval,
                  grade: result.grade,
                  rr: result.rr,
                  entry: parseNum(result.entry),
                  stop: parseNum(result.stop),
                  tp1: parseNum(result.tp1),
                  tp2: parseNum(result.tp2),
                  why: result.notes,
                  risk: result.details,
                });
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent/70 px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-accent transition"
              title="Log this setup in your trade journal"
            >
              <BookOpen className="h-3.5 w-3.5" /> Log this trade
            </button>
          )}


          {!isNoEntry && (
            <PassTradeButton
              setup={{
                symbol: symbol.ticker,
                interval,
                grade: result.grade,
                bias: result.bias,
                entry: parseNum(result.entry),
                stop: parseNum(result.stop),
                tp1: parseNum(result.tp1),
              }}
            />
          )}

          <AutoBacktestVerify
            symbol={symbol.ticker}
            interval={interval}
            side={result.bias?.toLowerCase().includes("short") ? "short" : result.bias?.toLowerCase().includes("long") ? "long" : "both"}
            grade={result.grade}
            className="w-full text-left"
          />
        </div>
      </div>


      <SetupActionBar result={result} onAutoTrade={isNoEntry ? undefined : onAutoTrade} />

      {!isNoEntry && (
        <div className="grid grid-cols-2 gap-2">
          <TicketCell label="Entry" value={result.entry} />
          <TicketCell label="Stop"  value={result.stop} tone="bad" sub={ticketPips(symbol.ticker, result.entry, result.stop)} />
          <TicketCell label="TP1"   value={result.tp1} tone="good" sub={ticketPips(symbol.ticker, result.entry, result.tp1)} />
          <TicketCell label="TP2"   value={result.tp2} tone="good" sub={ticketPips(symbol.ticker, result.entry, result.tp2)} />
        </div>
      )}

      {!isNoEntry && (
        <div className="flex items-baseline justify-between rounded-2xl bg-card border border-border/50 px-3.5 py-3 text-[11px]">
          <span className="text-muted-foreground tracking-tight text-[10px]">Risk / reward</span>
          <span className="font-mono font-semibold text-foreground">{result.rr}</span>
        </div>
      )}

      {/* Audit line plus the earlier scans of this instrument, so a changed
          grade can be traced to the price and moment it was measured against. */}
      <div className="space-y-2">
        <ScanStamp
          fetchedAt={result.dataFetchedAt}
          refPrice={result.refPrice}
          dataSource={result.dataSource ?? "feed unknown"}
          candleCount={result.candleCount ?? 0}
        />
        <ScanVersionHistory symbol={symbol.ticker} interval={interval} className="w-full" />
      </div>


      {/* When to enter, when to give up on the entry, when to be flat, and how
          to scale out by R multiple. Times follow the trader's timezone. */}
      {!isNoEntry && panelTiming && (
        <MetricBlock
          title="Timing and management"
          tag={panelTiming.live ? "Window open" : "Window later"}
          tone={panelTiming.live ? "good" : "neutral"}
        >
          <MetricRow label="Session" value={panelTiming.session} />
          <MetricRow label="Trade style" value={`${panelTiming.tradeStyle.charAt(0).toUpperCase()}${panelTiming.tradeStyle.slice(1)}`} />
          <MetricRow label="Enter from" value={clockLabel(panelTiming.enterFrom, panelTz)} />
          <MetricRow label="Enter before" value={clockLabel(panelTiming.enterUntil, panelTz)} />
          <MetricRow label="Cancel if unfilled" value={clockLabel(panelTiming.cancelIfUnfilled, panelTz)} />
          <MetricRow label="Exit by" value={clockLabel(panelTiming.exitBy, panelTz)} />
          <MetricRow label="Expected hold" value={panelTiming.holdTime} />
          <MetricRow label="TP1 / TP2 in R" value={`${panelTiming.tp1R.toFixed(1)}R / ${panelTiming.tp2R.toFixed(1)}R`} />
          <p className="pt-1 text-[10px] leading-relaxed text-foreground">{panelTiming.ratioAdvice}</p>
          <div className="space-y-1 pt-1">
            {panelTiming.scale.map((s2) => (
              <div key={s2.label} className="flex items-baseline gap-2 text-[10px]">
                <span className="w-14 shrink-0 font-semibold tracking-wider text-muted-foreground">{s2.label}</span>
                <span className="font-mono text-foreground">{s2.price}</span>
                <span className="text-muted-foreground">{s2.action}</span>
              </div>
            ))}
          </div>
          <p className="pt-1 text-[10px] text-muted-foreground">
            All times in {panelTz}{panelTzLabel ? ` (${panelTzLabel})` : ""}.
          </p>
        </MetricBlock>
      )}

      {/* Daily bias and current trend - they can disagree, and that matters */}
      <MetricBlock
        title="Bias and trend"
        tag={biasTrendConflict ? "Conflict" : "Aligned"}
        tone={biasTrendConflict ? "bad" : "neutral"}
      >
        <MetricRow label="Daily bias (today)" value={dailyBiasLabel} />
        <MetricRow label="Current trend (4H)" value={currentTrendLabel} />
        {biasTrendConflict && !result.liquidityDraw && (
          <p className="pt-1 text-[10px] leading-relaxed text-muted-foreground">
            Price is moving against the daily bias, so it is travelling into the level rather than away from it. Wait
            for confirmation on the lower timeframe.
          </p>
        )}
      </MetricBlock>

      {/* Real order flow: delta, CVD, VPOC, imbalance, depth */}
      <MetricBlock
        title={of ? (of.estimated ? "Order flow (estimated)" : "Order flow") : "Order flow"}
        tag={of ? (of.bias === "bullish" ? "Buyers in control" : of.bias === "bearish" ? "Sellers in control" : "Balanced") : "No data"}
        tone={of ? (of.bias === "bullish" ? "good" : of.bias === "bearish" ? "bad" : "neutral") : "muted"}
      >
        {of ? (
          <>
            <MetricRow label="Delta (last bar)" value={`${of.delta >= 0 ? "+" : ""}${fmtCompact(of.delta)}`} />
            <MetricRow
              label="Cumulative volume delta"
              value={`${of.cvd >= 0 ? "+" : ""}${fmtCompact(of.cvd)} · ${of.cvdSlope >= 0 ? "rising" : "falling"}`}
            />
            <MetricRow label="Volume point of control" value={of.poc.toLocaleString()} />
            <MetricRow
              label="Volume imbalance"
              value={`${of.buyPct.toFixed(0)}% buy / ${(100 - of.buyPct).toFixed(0)}% sell${of.stackedSide !== "none" ? ` · ${of.stackedImbalances} stacked ${of.stackedSide}` : ""}`}
            />
            <MetricRow label="Market depth" value={`${of.depth} · ${of.lastVolRatio.toFixed(2)}x average`} />
            <MetricRow label="Value area" value={`${of.valueAreaLow.toLocaleString()} to ${of.valueAreaHigh.toLocaleString()}`} />
            <MetricRow label="Price vs point of control" value={of.priceVsPoc} />
            {of.estimated && (
              <p className="pt-1 text-[10px] leading-relaxed text-muted-foreground">
                This feed does not publish volume for this instrument, so these figures are derived from bar range and
                close position. Treat them as directional, not exact.
              </p>
            )}
          </>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            No volume data available for this instrument on this timeframe.
          </p>
        )}
      </MetricBlock>

      {/* Volatility */}
      <MetricBlock title="Volatility" tag={volatilityTag} tone={volatilityConf >= 65 ? "bad" : "neutral"}>
        <MetricRow label="Risk read" value={volatilityTag} />
        {riskNote?.summary && <MetricRow label="Note" value={riskNote.summary.slice(0, 80)} />}
      </MetricBlock>

      {/* Why this grade - built from the real numbers, not generic bullets */}
      {result.synopsis && (
        <div className="rounded-2xl border border-border/60 bg-background/30 p-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold mb-1.5">
            Why this grade
          </div>
          <p className="text-[11px] leading-relaxed text-foreground/90">{result.synopsis}</p>
        </div>
      )}

      {/* What is holding the grade down - one line per rule that fired */}
      {result.gradeCaps && result.gradeCaps.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-background/30 p-3 space-y-2">
          <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">
            What is holding this grade at {result.grade}
          </div>
          <ul className="space-y-2">
            {result.gradeCaps.map((c, i) => (
              <li key={i} className="rounded-xl bg-accent/40 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-foreground/90">{c.label}</span>
                  <span
                    className={`text-[10px] font-semibold rounded-full px-2 py-0.5 ${
                      c.binding ? "text-destructive bg-destructive/12" : "text-foreground/70 bg-background/50"
                    }`}
                  >
                    {c.binding ? `sets the ${c.cap}` : `max ${c.cap}`}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{c.reason}</p>
              </li>
            ))}
          </ul>
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            The lowest rule above decides the grade. Clear that condition and the grade lifts on the next scan.
          </p>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground text-center">
        Read the full breakdown in the Chat tab.
      </p>

      <div className="pt-1 flex justify-center">
        <ScreenshotAttach onPick={onAttach} />
      </div>
    </div>
  );
}

function SetupActionBar({ result, onAutoTrade }: { result: ScanResult; onAutoTrade?: () => void }) {
  const num = (v?: string) => {
    const n = parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, ""));
    return Number.isFinite(n) ? n : undefined;
  };
  const b = result.bias?.toLowerCase() ?? "";
  const side = b.includes("short") ? "short" : b.includes("long") ? "long" : null;
  const entry = num(result.entry);
  const dec = decimalsFor(result.refPrice || entry || 1);
  const a = setupAction({
    grade: result.grade, side, entry, stop: num(result.stop), tp1: num(result.tp1),
    price: typeof result.refPrice === "number" ? result.refPrice : undefined,
    fmt: (n) => n.toFixed(dec),
  });
  const tone = a.kind === "enter"
    ? "border-primary/40 bg-primary/10 text-primary"
    : a.kind === "wait"
      ? "border-border bg-card text-foreground"
      : "border-destructive/30 bg-destructive/5 text-destructive";
  const canAuto = onAutoTrade && (a.kind === "enter" || a.kind === "wait" || a.kind === "low_grade");
  return (
    <div className={`rounded-2xl border px-3.5 py-3 ${tone}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.15em] opacity-80">What to do</div>
          <div className="text-base font-semibold leading-tight">{a.label}</div>
        </div>
        {canAuto && (
          <button
            type="button"
            onClick={onAutoTrade}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
            title="Place this setup with your broker at TradeMind's entry, stop and target"
          >
            <Bot className="h-4 w-4" /> Auto-trade
          </button>
        )}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{a.detail}</p>
    </div>
  );
}

function MetricBlock({ title, tag, tone = "neutral", children }: { title: string; tag: string; tone?: "good" | "bad" | "neutral" | "muted"; children: React.ReactNode }) {
  const tagColor = tone === "good" ? "text-bull bg-bull/12"
    : tone === "bad" ? "text-destructive bg-destructive/12"
    : tone === "muted" ? "text-muted-foreground bg-accent/60"
    : "text-foreground/80 bg-accent/60";
  return (
    <div className="rounded-2xl bg-card border border-border/50 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold">{title}</span>
        <span className={`text-[10px] font-semibold tracking-tight rounded-full px-2 py-0.5 ${tagColor}`}>{tag}</span>
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function MetricRow({ label, value, hidden }: { label: string; value: string; hidden?: boolean }) {
  if (hidden) return null;
  return (
    <div className="flex items-baseline justify-between gap-3 text-[11px]">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono text-foreground text-right truncate">{value}</span>
    </div>
  );
}


// Distance from entry in pips, e.g. "24 pips away".
function ticketPips(ticker: string, entry: string, level: string): string | undefined {
  const n = (v: string) => Number(String(v ?? "").replace(/,/g, "").match(/-?\d+(?:\.\d+)?/)?.[0]);
  const e = n(entry), l = n(level);
  if (!Number.isFinite(e) || !Number.isFinite(l)) return undefined;
  const p = Math.abs(pipsBetween(ticker, e, l) ?? NaN);
  return Number.isFinite(p) ? `${p.toLocaleString(undefined, { maximumFractionDigits: 1 })} pips away` : undefined;
}

function TicketCell({ label, value, tone, sub }: { label: string; value: string; tone?: "good" | "bad"; sub?: string }) {
  const color = tone === "good" ? "text-bull" : tone === "bad" ? "text-destructive" : "text-foreground";
  return (
    <div className="rounded-2xl bg-card border border-border/50 px-3.5 py-3">
      <div className="text-[10px] tracking-tight text-muted-foreground mb-0.5">{label}</div>
      <div className={`font-mono text-sm font-semibold ${color}`}>{value}</div>
      {sub && <div className="text-[10px] text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  );
}

const ALL_LEVELS: LevelKey[] = ["VWAP","POC","SR","ZONES","FVG","FIB","LIQ","OF","CISD","OB"];

const STORAGE_KEY = "trademind.levels.enabled.v3";
const SESSIONS_STORAGE_KEY = "trademind.sessions.enabled.v1";

const DEFAULT_LEVELS: Record<LevelKey, boolean> = { VWAP: false, POC: false, SR: false, ZONES: false, FVG: false, FIB: false, LIQ: false, OF: false, CISD: false, OB: false };

function loadLevels(): Record<LevelKey, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LEVELS };
    return { ...DEFAULT_LEVELS, ...JSON.parse(raw) };
  } catch { return { ...DEFAULT_LEVELS }; }
}

function loadSessionsOn(): boolean {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    return raw === "true";
  } catch { return false; }
}

function Dashboard() {
  const voice = useCoachVoice();
  const [interval, setIntervalState] = useState("60");
  const [symbol, setSymbol] = useState<Symbol>(SYMBOLS[0]);
  const [pickerOpen, setPickerOpen] = useState(false);

  // The tradable list comes from the trader's own OANDA account, not a static
  // table: what OANDA offers depends on the regulated entity for their country.
  // Demo and live tokens both resolve server-side, so no host picking here.
  const loadOandaInstruments = useServerFn(listOandaInstruments);
  const oandaInstruments = useQuery({
    queryKey: ["oanda", "instruments"],
    queryFn: () => loadOandaInstruments(),
    retry: false,
    staleTime: 10 * 60_000,
  });
  const oandaConnected = oandaInstruments.data?.connected === true;
  const supportedOanda = useMemo(
    () => new Set((oandaInstruments.data?.instruments ?? []).map((i) => i.name)),
    [oandaInstruments.data],
  );
  /** null = unknown (no account connected yet), true/false = account fact. */
  const isTradableHere = useCallback(
    (s: Symbol): boolean | null => {
      if (s.venue !== "OANDA") return null;
      if (!oandaConnected) return null;
      const name = OANDA_NAME_BY_TICKER[s.ticker];
      return name ? supportedOanda.has(name) : null;
    },
    [oandaConnected, supportedOanda],
  );
  const loadTlTradable = useServerFn(listTradeLockerTradable);
  const tlTradable = useQuery({
    queryKey: ["tradelocker", "tradable"],
    queryFn: () => loadTlTradable({ data: { tickers: SYMBOLS.map((s) => s.ticker) } }),
    retry: false,
    staleTime: 10 * 60_000,
  });
  const tlConnected = tlTradable.data?.connected === true;
  const tlSet = useMemo(() => new Set(tlTradable.data?.tickers ?? []), [tlTradable.data]);
  const untradableReason = useCallback(
    (s: Symbol) =>
      FUTURES_ONLY_TICKERS.has(s.ticker)
        ? "your OANDA account cannot trade this; use a futures broker (Tradovate, IBKR)"
        : "not offered on your OANDA account",
    [],
  );
  const accountInstruments = useMemo<Symbol[]>(() => {
    if (!oandaConnected) return [];
    const curated = new Set(Object.values(OANDA_NAME_BY_TICKER));
    return (oandaInstruments.data?.instruments ?? [])
      .filter((i) => !curated.has(i.name))
      // ticker must be the raw OANDA instrument name (DE30_EUR), not the display
      // name ("Bund") - the price feeds resolve raw names, display names scan to nothing.
      .map((i) => ({ tv: tvSymbolForOanda(i.name), ticker: i.name, name: oandaLabel(i), venue: "OANDA" }));
  }, [oandaConnected, oandaInstruments.data]);

  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.sessionStorage.getItem(`trademind.scanResult.${SYMBOLS[0].ticker}`);
      return raw ? (JSON.parse(raw) as ScanResult) : null;
    } catch { return null; }
  });

  const [levelsOpen, setLevelsOpen] = useState(false);
  // Analysis timing is rendered in the trader's timezone; "Auto" tracks the
  // device so a timezone change (travel, DST, OS setting) is picked up live.
  const { timezone, effectiveTimezone: tz, setTimezone } = useTimezone();
  const tzLabel = tzAbbrev(tz);

  
  const [levels, setLevels] = useState<Record<LevelKey, boolean>>(() =>
    typeof window !== "undefined" ? loadLevels() : { ...DEFAULT_LEVELS },
  );
  const [sessionsOn, setSessionsOn] = useState(() =>
    typeof window !== "undefined" ? loadSessionsOn() : false,
  );
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(Date.now());

  const [lastUpdatedText, setLastUpdatedText] = useState<string>("");

  // Switching instrument always starts from a blank analysis: no stale card
  // from another ticker, and no old result for this one either. Run a fresh
  // scan to populate it.
  const firstSymbolRenderRef = useRef(true);
  useEffect(() => {
    if (firstSymbolRenderRef.current) {
      firstSymbolRenderRef.current = false;
      return;
    }
    setResult(null);
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(`trademind.scanResult.${symbol.ticker}`);
    } catch { /* ignore */ }
  }, [symbol.ticker]);

  // Clear any stale AI signal/annotations when the user switches symbols so
  // the previous ticker's grade card doesn't hang over the new chart.
  useEffect(() => {
    setAiGrade(null);
    setAiAnnotationsRaw([]);
    setScanPattern(null);
    setAiConcept(null);
  }, [symbol.ticker]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      // On a symbol change React renders once with the old result before the
      // loader effect above replaces it. The memo check prevents that stale
      // result from being copied into every symbol's storage slot.
      if (result?.memo?.ticker === symbol.ticker) {
        window.sessionStorage.setItem(`trademind.scanResult.${symbol.ticker}`, JSON.stringify(result));
      }
    } catch { /* ignore */ }
  }, [result, symbol.ticker]);


  useEffect(() => {
    if (!lastUpdatedAt) {
      setLastUpdatedText("");
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((Date.now() - lastUpdatedAt) / 60000));
      setLastUpdatedText(diff === 0 ? "just now" : `${diff} min ago`);
    };
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, [lastUpdatedAt]);

  const [rightTab, setRightTab] = useState<"analysis" | "chat">("analysis");
  const [chatPanelView, setChatPanelView] = useState<"conversation" | "history">("conversation");
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => readLastThreadId());
  const [rightOpen, setRightOpen] = useState(true);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const viewMenuRef = useRef<HTMLDivElement>(null);
  // Chat panel width is a free drag (Claude-style): the trader decides how much
  // room the conversation gets versus the chart. Persisted per browser.
  const [chatWidth, setChatWidth] = useState<number>(() => {
    if (typeof window === "undefined") return 460;
    const raw = Number(window.localStorage.getItem("tm_chat_panel_w"));
    return Number.isFinite(raw) && raw >= 280 ? raw : 460;
  });
  const [resizing, setResizing] = useState(false);
  useEffect(() => {
    if (typeof window !== "undefined") window.localStorage.setItem("tm_chat_panel_w", String(Math.round(chatWidth)));
  }, [chatWidth]);
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    setResizing(true);
    const onMove = (ev: PointerEvent) => {
      const max = Math.max(360, window.innerWidth - 360);
      setChatWidth(Math.min(max, Math.max(300, window.innerWidth - ev.clientX)));
    };
    const onUp = () => {
      setResizing(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };
  const narrowPanel = chatWidth < 360;
  // "split" = chart + chat side by side. "chat" = chart minimized, chat full width.
  // "chart" = chat minimized to a rail, chart full width.
  const [layout, setLayout] = useState<"split" | "chat" | "chart">("split");
  const chatHalf = layout === "chat";


  useEffect(() => {
    if (activeThreadId) writeLastThreadId(activeThreadId);
  }, [activeThreadId]);

  // The live (TradingView-style) price chart is what traders see first.
  // The setup view with our own analysis engine remains one click away.
  const [chartTab, setChartTab] = useState<"live" | "setup">("live");
  // Mobile-only: which pane is visible full-height (chart / scan / chat). On >=lg
  // both are shown side-by-side and this state is ignored.
  const [mobileView, setMobileView] = useState<"chart" | "scan" | "chat">("chart");
  const [candleType, setCandleType] = useState<CandleStyleId>(() => {
    if (typeof window === "undefined") return "candle";
    const saved = window.localStorage.getItem("trademind:candleStyle");
    return (saved && CANDLE_STYLES.some((s) => s.id === saved) ? saved : "candle") as CandleStyleId;
  });
  useEffect(() => {
    try { window.localStorage.setItem("trademind:candleStyle", candleType); } catch { /* ignore */ }
  }, [candleType]);
  const [snapshot, setSnapshot] = useState<ChartSnapshot | null>(null);
  // Latest market price, readable from stable callbacks without re-creating them.
  const snapshotPriceRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    snapshotPriceRef.current = typeof snapshot?.lastPrice === "number" ? snapshot.lastPrice : undefined;
  }, [snapshot?.lastPrice]);
  const [scanPattern, setScanPattern] = useState<import("@/components/NativeChart").ChartPatternOverlay | null>(null);
  // A scan's pattern belongs to its selected timeframe, not the next chart.
  useEffect(() => { setScanPattern(null); }, [interval]);
  const [aiAnnotationsRaw, setAiAnnotationsRaw] = useState<import("@/lib/chartAnnotations").ChartAnnotation[]>([]);
  const [aiConcept, setAiConcept] = useState<import("@/lib/chartAnnotations").ConceptRef | null>(null);
  const [aiGrade, setAiGrade] = useState<import("@/lib/chartAnnotations").ChartGrade | null>(null);
  const handleChatAnnotations = useCallback((annotations: import("@/lib/chartAnnotations").ChartAnnotation[]) => {
    setAiAnnotationsRaw(annotations);
    if (annotations.length > 0) setChartTab("setup");
  }, []);
  const handleShowMe = useCallback(() => setChartTab("setup"), []);
  // A grade card arriving from chat becomes the chart. Scan-engine cards
  // (they carry a dataSource) are already validated and clamped once inside the
  // chat panel, so re-clamping them here is what produced a second entry price
  // that disagreed with the card the trader was reading. Free-form coach cards
  // still get sanitized. Either way the entry/stop/target lines are rebuilt
  // from the very numbers shown on the card.
  const handleChatGrade = useCallback((incoming: import("@/lib/chartAnnotations").ChartGrade | null) => {
    const grade = enforceGradeDirection(incoming?.dataSource ? incoming : sanitizeVisibleGrade(incoming));
    setAiGrade(grade);
    const bias = grade?.bias === "long" || grade?.bias === "short" ? grade.bias : null;
    const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : undefined);
    const entry = num(grade?.entry);
    const stop = num(grade?.stop);
    const tp1 = num(grade?.tp1);
    const risk = entry !== undefined && stop !== undefined ? Math.abs(entry - stop) : undefined;
    const tp2 =
      num(grade?.tp2) ??
      (entry !== undefined && risk ? (bias === "short" ? entry - risk * 3 : entry + risk * 3) : undefined);
    if (bias && entry && stop && tp1 && tp2) {
      setAiAnnotationsRaw(buildLevelAnnotations(bias, entry, stop, tp1, tp2, snapshotPriceRef.current));
      setChartTab("setup");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Full-screen chart toggle
  const chartAreaRef = useRef<HTMLDivElement>(null);
  const [isChartFullscreen, setIsChartFullscreen] = useState(false);
  useEffect(() => {
    const onChange = () => setIsChartFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggleChartFullscreen = async () => {
    try {
      const el = chartAreaRef.current;
      if (!el) return;
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch (e) {
      console.error("Fullscreen toggle failed", e);
    }
  };

  // Reject AI prices that are wildly outside the current price (>8%).
  const aiAnnotations = useMemo(() => {
    const lp = snapshot?.lastPrice;
    if (!lp || !isFinite(lp)) return aiAnnotationsRaw;
    const ok = (p: number) => Math.abs((p - lp) / lp) <= 0.08;
    return aiAnnotationsRaw.filter((a) => {
      if (a.kind === "zone") return ok(a.top) && ok(a.bottom);
      return ok(a.price);
    });
  }, [aiAnnotationsRaw, snapshot?.lastPrice]);
  const pickerRef = useRef<HTMLDivElement>(null);
  const levelsRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<DashboardChatHandle>(null);
  const activeScanRequestRef = useRef(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const [lensId, setLensId] = useState<ScanLensId>("wyckoff");
  // One consolidated Setup menu holds model, lens, coach, strategy and style so
  // the toolbar never fills up with dropdown buttons.
  const setupRef = useRef<HTMLDivElement>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [modelInfoFor, setModelInfoFor] = useState<string | null>(null);
  const { modelId, select: selectModel, saving: modelSaving } = useAnalysisModel();
  // Pre-scan confirmation checklist (teaching gate before every scan).
  const [checkOpen, setCheckOpen] = useState(false);
  const [checkFrom, setCheckFrom] = useState<"chat" | "analysis">("analysis");
  const [activeStrategy, setActiveStrategy] = useState<string | null>(null);
  const [tradeStyle, setTradeStyle] = useState<"auto" | TradeStyle>("auto");
  useEffect(() => {
    // New traders default to Auto: the platform reads conditions and picks the
    // playbook, then tells them which one it used on the scan card.
    const stored = readActiveStrategy();
    if (!stored) {
      writeActiveStrategy(AUTO_STRATEGY);
      setActiveStrategy(AUTO_STRATEGY);
      return;
    }
    setActiveStrategy(stored);
  }, []);
  const strategyOptions = useMemo(
    () => allStrategies().map((s) => ({ name: s.name, blurb: s.description ?? "" })),
    [setupOpen],
  );
  const [broker, setBroker] = useState<{ email: string; server: string; accountType: "demo" | "live" } | null>(null);
  const [activeCoach, setActiveCoach] = useState<string>(() =>
    typeof window === "undefined" ? "The Analyst" : readActiveCoach(),
  );
  useEffect(() => { setLensId(readActiveLensId()); }, []);
  useEffect(() => {
    const sync = () => setActiveCoach(readActiveCoach());
    const onStorage = (e: StorageEvent) => { if (e.key === COACH_KEY) sync(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", sync);
    };
  }, []);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("trademind.tradelocker.creds.v1");
      if (raw) {
        const c = JSON.parse(raw) as { email?: string; server?: string; accountType?: "demo" | "live" };
        if (c.email && c.server) setBroker({ email: c.email, server: c.server, accountType: c.accountType ?? "demo" });
      }
    } catch { /* ignore */ }
  }, []);
  const activeLens = SCAN_LENSES.find((l) => l.id === lensId) ?? SCAN_LENSES[0];

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);



  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(levels)); } catch { /* ignore */ }
  }, [levels]);

  useEffect(() => {
    try { localStorage.setItem(SESSIONS_STORAGE_KEY, sessionsOn ? "true" : "false"); } catch { /* ignore */ }
  }, [sessionsOn]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setPickerOpen(false);
      if (levelsRef.current && !levelsRef.current.contains(e.target as Node)) setLevelsOpen(false);
      if (setupRef.current && !setupRef.current.contains(e.target as Node)) setSetupOpen(false);
      if (viewMenuRef.current && !viewMenuRef.current.contains(e.target as Node)) setViewMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function pickLens(id: ScanLensId) {
    setLensId(id);
    writeActiveLensId(id);
    const lens = SCAN_LENSES.find((l) => l.id === id);
    toast.success(`Scan Lens: ${lens?.name ?? id}`);
  }

  // Note: intentionally do NOT reset scan result or coach state when the symbol changes.
  // The AI coach and analysis panel must persist exactly where the user left them.


  // Honor ?ask= deep links (from Analytics quick questions)
  const search = Route.useSearch();
  const navigate = useNavigate();
  const askedRef = useRef<string | null>(null);
  const intervalLabel = INTERVALS.find((i) => i.value === interval)?.label ?? interval;

  // Persist current instrument/timeframe so the standalone chat route also
  // knows what the trader is looking at even without a live chart panel.
  useEffect(() => {
    const enabledLevels = ALL_LEVELS.filter((k) => levels[k]).map((k) => LEVEL_META[k].label).join(", ") || "none";
    writeLastChart({ ticker: symbolLabel(symbol), intervalLabel, enabledLevels, tvSymbol: symbol.tv, interval });
  }, [symbol, intervalLabel, interval, levels]);


  // Invalidate any in-flight scan as soon as the chart context changes. A
  // slower response for the previous instrument/timeframe must never replace
  // the result on the chart the trader is viewing now.
  useEffect(() => {
    activeScanRequestRef.current += 1;
    setScanning(false);
  }, [symbol.ticker, interval]);

  const runPlan = useServerFn(runResearchPlan);
  const reportSystemNoticeFn = useServerFn(reportSystemNotice);
  const createChatThreadFn = useServerFn(createChatThread);
  const renameChatThreadFn = useServerFn(renameChatThread);

  // Free-plan grade quota. Paid and admin accounts get an inactive quota, so the
  // badge and paywall below simply never render for them.
  const ent = useEntitlements();
  const [paywall, setPaywall] = useState(false);

  const sendToChat = (prompt: string, opts?: { focusChat?: boolean; targetThreadId?: string | null }) => {
    setRightOpen(true);
    setChatPanelView("conversation");
    if (opts?.focusChat !== false) {
      setRightTab("chat");
      setMobileView("chat");
    }
    let attempts = 0;
    const trySend = () => {
      attempts += 1;
      if (chatRef.current) {
        chatRef.current.scan(prompt, opts?.targetThreadId);
        return;
      }
      if (attempts < 20) window.setTimeout(trySend, 100);
    };
    window.setTimeout(trySend, 0);
  };

  const sanitizeVisibleGrade = (grade: import("@/lib/chartAnnotations").ChartGrade | null) => {
    if (!grade) return grade;
    const last = snapshot?.lastPrice;
    const bias = grade.bias ?? "neutral";
    if (!last || !isFinite(last) || last <= 0 || typeof grade.entry !== "number" || typeof grade.stop !== "number") return grade;
    if (!isFinite(grade.entry) || !isFinite(grade.stop)) return grade;
    const riskBase = Math.max(Math.abs(grade.entry - grade.stop), last * 0.001);
    const tol = Math.max(last * 0.0001, riskBase * 0.05);
    let entry = grade.entry;
    let stop = grade.stop;
    let tp1 = grade.tp1;
    let tp2 = grade.tp2;
    if (bias === "long" && entry > last + tol) entry = last;
    if (bias === "short" && entry < last - tol) entry = last;
    const risk = Math.max(Math.abs(entry - stop), last * 0.001);
    if (bias === "long") {
      stop = entry - risk;
      tp1 = typeof tp1 === "number" && isFinite(tp1) ? Math.max(tp1, entry + risk * 1.5) : entry + risk * 1.5;
      tp2 = typeof tp2 === "number" && isFinite(tp2) ? Math.max(tp2, tp1 + risk * 1.5, entry + risk * 3) : entry + risk * 3;
    } else if (bias === "short") {
      stop = entry + risk;
      tp1 = typeof tp1 === "number" && isFinite(tp1) ? Math.min(tp1, entry - risk * 1.5) : entry - risk * 1.5;
      tp2 = typeof tp2 === "number" && isFinite(tp2) ? Math.min(tp2, tp1 - risk * 1.5, entry - risk * 3) : entry - risk * 3;
    }
    return { ...grade, entry, stop, tp1, tp2 };
  };

  useEffect(() => {
    const q = search.ask?.trim();
    if (!q || askedRef.current === q) return;
    askedRef.current = q;
    sendToChat(q);
    navigate({ to: "/dashboard", search: (prev: DashboardSearch) => ({ ...prev, ask: undefined }), replace: true });
  }, [search.ask, navigate]);

  // Honor ?symbol= deep links (e.g. from AI Signals tab)
  const symbolAppliedRef = useRef<string | null>(null);
  const [pendingScanTicker, setPendingScanTicker] = useState<string | null>(null);
  useEffect(() => {
    const t = search.symbol?.trim();
    if (!t || symbolAppliedRef.current === t) return;
    const match = SYMBOLS.find((s) => s.ticker.toLowerCase() === t.toLowerCase() || s.tv.toLowerCase() === t.toLowerCase());
    if (match) {
      setSymbol(match);
      symbolAppliedRef.current = t;
      // Clicking an instrument in AI Signals should re-run the scan for that
      // instrument and drop the trader straight into the chat conversation.
      if (search.scan === "1") setPendingScanTicker(match.ticker);
    }
    navigate({ to: "/dashboard", search: (prev: DashboardSearch) => ({ ...prev, symbol: undefined, scan: undefined }), replace: true });
  }, [search.symbol, search.scan, navigate]);



  // One conversation per instrument. Switching the instrument on the chart opens
  // a brand new chat titled after that instrument, so a Gold conversation never
  // continues into a NAS100 scan and history entries stay identifiable.
  const threadSymbolRef = useRef<string>(symbol.ticker);
  useEffect(() => {
    if (threadSymbolRef.current === symbol.ticker) return;
    threadSymbolRef.current = symbol.ticker;
    const title = historyInstrumentTitle(symbol);
    let cancelled = false;
    setChatPanelView("conversation");
    (async () => {
      try {
        const t = await createChatThreadFn({ data: { title } });
        if (!cancelled && t?.id) setActiveThreadId(t.id);
      } catch {
        // non-fatal: the next scan/message still creates a thread
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol.ticker]);




  // Honor ?thread= deep links (e.g. "AI chat" button on a journal trade)
  const threadAppliedRef = useRef<string | null>(null);
  useEffect(() => {
    const id = search.thread?.trim();
    if (!id || threadAppliedRef.current === id) return;
    threadAppliedRef.current = id;
    setActiveThreadId(id);
    setChatPanelView("conversation");
    setRightTab("chat");
    setRightOpen(true);
    setMobileView("chat");
    navigate({ to: "/dashboard", search: (prev: DashboardSearch) => ({ ...prev, thread: undefined }), replace: true });
  }, [search.thread, navigate]);


  // Chat and the Setup chart must never show different prices for the same
  // scan. The levels are clamped against the live price once, cached per plan,
  // and then reused by both surfaces even if the price ticks afterwards.
  const planLevelsRef = useRef<{ key: string; levels: NormalizedLevels } | null>(null);

  const levelsForPlan = (plan: ScanResult): NormalizedLevels => {
    const key = [plan.grade, plan.bias, plan.entry, plan.stop, plan.tp1, plan.tp2, plan.rr, plan.dataFetchedAt ?? ""].join("|");
    const cached = planLevelsRef.current;
    if (cached && cached.key === key) return cached.levels;
    const levels = normalizePlanLevels(plan, snapshot?.lastPrice);
    planLevelsRef.current = { key, levels };
    return levels;
  };

  const applyPlanToSignalCards = (plan: ScanResult) => {
    const last = snapshot?.lastPrice;
    setScanPattern(plan.chartPattern ?? null);
    if (plan.chartPattern) setChartTab("setup");
    const { bias, entry, stop, tp1, tp2 } = levelsForPlan(plan);

    setAiGrade(enforceGradeDirection({
      grade: plan.grade,
      bias,
      confidence: typeof plan.confidence === "number" ? plan.confidence : undefined,
      entry,
      stop,
      tp1,
      tp2,
      strength: plan.notes,
      weakness: plan.details,
      dataSource: plan.dataSource,
      dataFetchedAt: plan.dataFetchedAt,
      candleCount: plan.candleCount,
      refPrice: typeof plan.refPrice === "number" ? plan.refPrice : last,
    }));
    if (entry && stop && tp1 && tp2 && bias !== "neutral") {
      // The order block (or other institutional zone) the entry is anchored to
      // is drawn first so the trader sees WHERE the entry comes from, not just
      // the price. Order blocks are the primary anchor in our methodology.
      const zone = plan.entryZone;
      const zoneAnn: import("@/lib/chartAnnotations").ChartAnnotation[] =
        zone && Number.isFinite(zone.top) && Number.isFinite(zone.bottom) && zone.bottom > 0
          ? [{
              kind: "zone",
              top: Math.max(zone.top, zone.bottom),
              bottom: Math.min(zone.top, zone.bottom),
              label: `${zone.label.toUpperCase()} · ${zone.qualityLabel.toUpperCase()} QUALITY`,
              color: bias === "long" ? "#38bdf8" : "#c084fc",
            }]
          : [];
      setAiAnnotationsRaw([...zoneAnn, ...buildLevelAnnotations(bias, entry, stop, tp1, tp2, last)]);


      // TradingView (Live) can't render our markers, so a scan always drops the
      // chart onto the Setup view where entry/stop/TP lines are drawn. Without
      // this, desktop stayed on Live and the marked-up chart never appeared.
      setChartTab("setup");
    } else {
      setAiAnnotationsRaw([]);
    }

    // Record every scan so the signal history shows previous signals.
    recordSignal({
      symbol: symbol.ticker,
      interval,
      grade: plan.grade,
      bias: plan.bias,
      entry,
      stop,
      tp1,
      tp2,
      rr: plan.rr,
      synopsis: plan.synopsis ?? plan.notes,
      source: "chart",
      confidence: typeof plan.confidence === "number" ? plan.confidence : null,
      strategyId: readActiveStrategy() ?? null,
      refPrice: typeof plan.refPrice === "number" ? plan.refPrice : (snapshot?.lastPrice ?? null),
      dataSource: plan.dataSource ?? null,
      counterTrend: plan.counterTrend ?? false,
      htfBias: plan.htfBias ?? null,
      methodologyVersion: plan.methodologyVersion,
      obShadowEntry: plan.obEntryShadow?.entry ?? null,
      obShadowStop: plan.obEntryShadow?.stop ?? null,
      obShadowLabel: plan.obEntryShadow?.label ?? null,
      seqShadowEntry: plan.sequenceShadow?.entry ?? null,
      seqShadowStop: plan.sequenceShadow?.stop ?? null,
      seqShadowTarget: plan.sequenceShadow?.target ?? null,
      seqShadowStatus: plan.sequenceShadow?.status ?? null,
      seqShadowLabel: plan.sequenceShadow?.label ?? null,
      seqSessionPhase: plan.sequenceShadow?.sessionPhase ? `${plan.sequenceShadow.sessionPhase.session}:${plan.sequenceShadow.sessionPhase.phase}` : null,
      seqH1Phase: plan.sequenceShadow?.h1Phase ?? null,
      entryModel: plan.entryModel ?? "legacy",
      liquidityDraw: plan.liquidityDraw,
      entryCandidates: plan.entryCandidates ?? null,
      gradeCaps: plan.gradeCaps ?? null,
      recognizedSetups: plan.recognizedSetups ?? null,
    });

  };

  const scanResultToChatText = (plan: ScanResult, scanSymbol: Symbol) => {
    const last = snapshot?.lastPrice;
    const { bias, entry, stop, tp1, tp2 } = levelsForPlan(plan);
    const dec = decimalsFor(last || entry || 1);

    const safeEntry = entry === undefined ? plan.entry : fmtPrice(entry, dec);
    const safeStop = stop === undefined ? plan.stop : fmtPrice(stop, dec);
    const safeTp1 = tp1 === undefined ? plan.tp1 : fmtPrice(tp1, dec);
    const safeTp2 = tp2 === undefined ? plan.tp2 : fmtPrice(tp2, dec);
    const scanTiming = computeTiming({
      symbol: scanSymbol.ticker,
      interval,
      bias,
      entry,
      stop,
      tp1,
      tp2,
    });
    // Levels are rounded to the instrument's own precision so saved cards and
    // the AI context recap never show float noise like 4348.450000000001.
    const round = (v: number | undefined) =>
      typeof v === "number" && isFinite(v) ? Number(v.toFixed(dec)) : v;
    const gradePayload = {
      // Symbol and timeframe travel with the card so the context inspector and
      // the coach's recap can name the instrument the scan belongs to.
      symbol: scanSymbol.name,
      ticker: scanSymbol.ticker,
      timeframe: intervalLabel,
      grade: plan.grade,
      bias,
      confidence: plan.confidence,
      entry: round(entry),
      stop: round(stop),
      tp1: round(tp1),
      tp2: round(tp2),
      strength: plan.notes,
      weakness: plan.details,
      dataSource: plan.dataSource,
      dataFetchedAt: plan.dataFetchedAt,
      candleCount: plan.candleCount,
      refPrice: round(typeof plan.refPrice === "number" ? plan.refPrice : last),
    };
    const autoLine = plan.autoStrategy
      ? `Strategy chosen for you: ${plan.autoStrategy.name} (${plan.autoStrategy.regime}). ${plan.autoStrategy.reason}`
      : null;
    const levelLines = plan.grade === "NO ENTRY"
      ? ["No entry - stand down until the setup improves."]
      : [
          `Entry: ${safeEntry}`,
          `Stop: ${safeStop}`,
          `TP1: ${safeTp1}`,
          `TP2: ${safeTp2}`,
          `R:R: ${plan.rr}`,
          ...(scanTiming
            ? [
                `Timing (${tzLabel}): enter between ${clockLabel(scanTiming.enterFrom, tz)} and ${clockLabel(scanTiming.enterUntil, tz)} during the ${scanTiming.session}. Cancel the order if unfilled by ${clockLabel(scanTiming.cancelIfUnfilled, tz)}. Exit by ${clockLabel(scanTiming.exitBy, tz)}; expected hold ${scanTiming.holdTime}.`,
                `Management: ${scanTiming.ratioAdvice} ${scanTiming.scale.map((s2) => `${s2.label} at ${s2.price} - ${s2.action}`).join("; ")}.`,
              ]
            : []),
        ];
    return [
      `${scanSymbol.name} scan: ${plan.grade} ${plan.bias}. Confidence ${plan.confidence}%.`,
      `Market data: ${plan.dataSource ?? "unavailable"}, ${plan.candleCount ?? 0} real candles, fetched ${plan.dataFetchedAt ?? "unknown"}, market price used ${typeof (plan.refPrice ?? last) === "number" ? fmtPrice((plan.refPrice ?? last) as number, dec) : "unknown"}.`,
      ...(autoLine ? [autoLine] : []),
      ...(plan.tradeStyle ? [`Trade style: ${plan.tradeStyle}.`] : []),
      ...levelLines,
      `Why take this trade: ${plan.notes}`,
      ...(plan.sequenceShadow
        ? [`Session sequence (trial, not used for the live levels): ${plan.sequenceShadow.sessionPhase ? `last session ${plan.sequenceShadow.sessionPhase.session} ${plan.sequenceShadow.sessionPhase.phase}; ` : ""}1H phase ${plan.sequenceShadow.h1Phase}; step reached: ${plan.sequenceShadow.status}. ${plan.sequenceShadow.note}`]
        : []),
      ...(plan.details && plan.details !== plan.notes ? [`Risk and invalidation: ${plan.details}`] : []),
      "```chart-grade",
      JSON.stringify(gradePayload),
      "```",
    ].join("\n");
  };

  const startNewChat = async () => {
    setRightTab("chat");
    setChatPanelView("conversation");
    try {
      // Title new chats with the currently-viewed instrument so history entries
      // stay identifiable even before any scan or symbol is mentioned in-thread.
      const t = await createChatThreadFn({ data: { title: historyInstrumentTitle(symbol) } });
      if (t?.id) setActiveThreadId(t.id);
    } catch {
      setActiveThreadId(null);
      toast.error("Could not start a new chat");
    }
  };


  // Auto Trading: when it is on, a scan at or above the trader's minimum grade
  // opens an offer popup. Nothing reaches the broker without that tap.
  const loadAutoTradeContext = useServerFnForAutoTrade(getAutoTradeContext);
  const autoTradeCtx = useQuery({
    queryKey: AUTO_TRADE_CONTEXT_KEY,
    queryFn: () => loadAutoTradeContext(),
    retry: false,
    staleTime: 30_000,
  });
  const [tradeOffer, setTradeOffer] = useState<TradeOffer | null>(null);

  const maybeOfferTrade = (plan: ScanResult, scanSymbol: Symbol, scanInterval: string) => {
    const ctx = autoTradeCtx.data;
    if (!ctx?.settings || ctx.settings.mode !== "auto") return;
    // Auto is on, so every skip gets an explanation. Silence used to look like
    // a bug: a B setup with an "A and better" minimum simply never appeared.
    if (!ctx.broker?.connected) {
      toast.info("Auto Trading is on but no broker is connected", {
        description: "Connect a broker on the Accounts page to have setups placed for you.",
      });
      return;
    }
    if (!gradeMeets(plan.grade, ctx.settings.minGrade)) {
      toast.info(`No trade offered: ${plan.grade} is below your ${ctx.settings.minGrade} minimum`, {
        description: "Lower the Auto Trading grade filter next to the toggle to include this setup.",
      });
      return;
    }
    openTradeOffer(plan, scanSymbol, scanInterval);
  };

  // The setup card's Auto-trade button: opens the same confirm popup on demand,
  // whatever the Auto Trading toggle says. The server still applies every rail.
  const openTradeOffer = (plan: ScanResult, scanSymbol: Symbol, scanInterval: string) => {
    const { bias, entry, stop, tp1 } = levelsForPlan(plan);
    if (bias !== "long" && bias !== "short") {
      toast.info("No trade offered: this scan has no directional bias");
      return;
    }
    if (typeof entry !== "number" || typeof stop !== "number") {
      toast.info("No trade offered: this scan has no usable entry and stop");
      return;
    }
    setTradeOffer({
      symbol: scanSymbol.ticker,
      label: symbolLabel(scanSymbol),
      timeframe: scanInterval,
      side: bias,
      grade: plan.grade,
      confidence: typeof plan.confidence === "number" ? plan.confidence : null,
      entry,
      stop,
      target: typeof tp1 === "number" ? tp1 : null,
      reasoning: plan.synopsis ?? plan.notes ?? null,
      decimals: decimalsFor(snapshot?.lastPrice || entry || 1),
    });
  };

  const runScanNow = async (from: "chat" | "analysis" = "analysis") => {
    // Free plan: the 4th grade opens the paywall instead of running. Nothing is
    // consumed here - the charge happens only once an answer is delivered.
    if (ent.gradesExhausted) {
      setPaywall(true);
      return;
    }
    const requestId = ++activeScanRequestRef.current;
    const scanSymbol = symbol;
    const scanInterval = interval;
    setScanning(true);
    emitFirstWeekEvent("scan-run");


    setAiGrade(null);
    const enabledLevels = ALL_LEVELS.filter((k) => levels[k]).map((k) => LEVEL_META[k].label).join(", ") || "none";
    const lens = findLens(lensId);
    const displayText = `Scanning ${symbolLabel(symbol)} (${intervalLabel})…`;
    const modelPrompt = `Scan ${symbolLabel(symbol)} on ${intervalLabel}. Give me 2-3 short sentences of coaching context: what to watch for right now, what would confirm or invalidate, and any risk note. Refer to the instrument by its friendly name (e.g. "Gold"), not the raw ticker. Levels I'm watching: ${enabledLevels}. Do not produce your own grade card or numeric entry/stop/targets - the grade card comes separately.`;
    const prompt = `<<<SCAN_DISPLAY:${displayText}>>>\n${modelPrompt}`;
    assertScanPromptMatchesSymbol(modelPrompt, symbol, "runScan");
    setRightOpen(true);
    if (from === "chat") {
      setRightTab("chat");
      setChatPanelView("conversation");
      setMobileView("chat");
    } else {
      setRightTab("analysis");
      setChatPanelView("conversation");
      setMobileView("scan");
    }
    // Keep the scan in the conversation the trader is already having. Starting a
    // fresh thread per scan split trade-management chats across many history
    // entries and wiped the coach's memory of what was just discussed, so a new
    // thread is only created when there is no active conversation yet.
    let scanThreadId: string | null = activeThreadId;
    if (!scanThreadId) {
      try {
        const t = await createChatThreadFn({ data: { title: historyInstrumentTitle(symbol) } });
        if (t?.id) {
          scanThreadId = t.id;
          setActiveThreadId(t.id);
        }
      } catch {
        // non-fatal - fall through with existing thread
      }
    } else {
      // History entries are always named after the instrument that was scanned,
      // never after a casual first message.
      try { await renameChatThreadFn({ data: { threadId: scanThreadId, title: historyInstrumentTitle(symbol) } }); } catch { /* non-fatal */ }
    }
    // Always post the scan prompt to chat so the user sees activity immediately.
    sendToChat(prompt, { focusChat: from === "chat", targetThreadId: scanThreadId });

    runPlan({ data: { ticker: scanSymbol.ticker, interval: scanInterval, lensDesc: `${lens.name}: ${lens.promptEmphasis}`, strategyDesc: activeStrategyDesc(), autoStrategy: autoStrategyOn(), strategyId: activeStrategyId(), tradeStyle: tradeStyle === "auto" ? undefined : tradeStyle, coach: readActiveCoach(), journalPerf: formatJournalPerf(scanSymbol.ticker) ?? undefined } })
      .then((plan) => {
        const r = plan as ScanResult;
        if (requestId !== activeScanRequestRef.current) return;
        if (r.memo?.ticker !== scanSymbol.ticker || r.memo?.interval !== scanInterval) {
          throw new Error(`Scan response mismatch: requested ${scanSymbol.ticker} ${scanInterval}`);
        }
        setResult(r);
        applyPlanToSignalCards(r);
        maybeOfferTrade(r, scanSymbol, scanInterval);
        // Single source of truth: the Analysis engine's grade card is always
        // appended to the chat thread so Chat and Analysis never disagree.
        const replyText = scanResultToChatText(r, scanSymbol);
        chatRef.current?.appendScanReply(replyText, scanThreadId);
        // Charged only now, once a real answer exists. A legitimate "No Entry"
        // is a real answer and does count; the server also de-dupes an identical
        // re-scan inside ten minutes so it stays free.
        void ent.recordScanOutcome(r.grade === "NO ENTRY" ? "no_entry" : "graded", {
          symbol: scanSymbol.ticker,
          timeframe: scanInterval,
          methodology: lens.name,
        });
      })
      .catch(() => {
        if (requestId !== activeScanRequestRef.current) return;
        // Log a system notice so the trader can see the failure in their inbox
        // later (deduped server-side to once every few hours).
        void reportSystemNoticeFn({ data: { reason: "scan_failed", detail: `${scanSymbol.ticker} ${scanInterval}` } })
          .catch(() => { /* best-effort */ });
        // Our failure, so it costs the trader nothing.
        void ent.recordScanOutcome("error");
        setResult({
          methodologyVersion: SCANNER_METHODOLOGY_VERSION,
          grade: "NO ENTRY", bias: "Neutral", confidence: 0,
          notes: "Research service is temporarily unavailable. Please try again in a moment.",
          entry: "-", stop: "-", tp1: "-", tp2: "-", rr: "-",
          details: "The analysis engine couldn't be reached. Your chart and levels are unaffected.",
        });
      })
      .finally(() => {
        if (requestId !== activeScanRequestRef.current) return;
        setScanning(false);
        setLastUpdatedAt(Date.now());
      });
  };

  // Teaching step: the trader confirms the setup conditions this model needs
  // before any scan runs. Answers never change the scan, only what the coach
  // explains afterwards.
  const runScan = (from: "chat" | "analysis" = "analysis") => {
    if (ent.gradesExhausted) {
      setPaywall(true);
      return;
    }
    setCheckFrom(from);
    setCheckOpen(true);
  };

  // Deep-linked scan (?symbol=X&scan=1): wait until the chart is actually on
  // that instrument, then run the scan straight into the chat conversation.
  const runScanRef = useRef(runScan);
  runScanRef.current = runScan;
  useEffect(() => {
    if (!pendingScanTicker) return;
    if (symbol.ticker !== pendingScanTicker) return;
    setPendingScanTicker(null);
    const id = window.setTimeout(() => { void runScanRef.current("chat"); }, 250);
    return () => window.clearTimeout(id);
  }, [pendingScanTicker, symbol.ticker]);










  const toggleLevel = (k: LevelKey) => setLevels((p) => ({ ...p, [k]: !p[k] }));
  const enabledCount = ALL_LEVELS.filter((k) => levels[k]).length;

  return (
    <div className="trade-dashboard h-full flex flex-col overflow-hidden">
      <MarketClock className="shrink-0 border-b border-border/60 bg-background px-3 py-2 sm:px-4" />
      {/* Row 1: symbol + timeframes + right-side pickers */}
      <div className="shrink-0 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 px-3 py-2 border-b border-border/60 bg-background sm:flex sm:gap-3 sm:px-4 sm:py-2.5">


        <div className="relative shrink-0" ref={pickerRef} data-tour="symbol-picker">
          <button
            onClick={() => setPickerOpen((o) => !o)}
            className="dashboard-control inline-flex min-w-0 items-center gap-2 px-2.5 py-1.5 text-sm transition sm:px-3"
            aria-haspopup="listbox"
            aria-expanded={pickerOpen}
          >
            <span className="h-2 w-2 rounded-full bg-bull" />
             <span className="max-w-24 truncate font-display text-base sm:max-w-none sm:text-lg">{symbol.ticker.replace("/", "").replace("XAUUSD", "Gold")}</span>
            <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
          </button>
          {pickerOpen && (
            <div role="listbox" className="dashboard-popover absolute left-0 mt-2 w-[min(20rem,calc(100vw-2rem))] max-h-80 overflow-y-auto border border-border/60 bg-card z-50">
              {SYMBOLS.map((s) => {
                const active = s.tv === symbol.tv;
                const oandaOk = isTradableHere(s);
                const tlOk = tlSet.has(s.ticker);
                const tradable = oandaOk === true || tlOk ? true : oandaOk === false && !tlOk ? false : null;
                const venues = [oandaOk === true ? "OANDA" : null, tlOk ? "TradeLocker" : null].filter(Boolean).join(" + ");
                return (
                  <button
                    key={s.tv}
                    role="option"
                    aria-selected={active}
                    onClick={() => { setSymbol(s); setPickerOpen(false); }}
                    className={`w-full text-left px-3 py-2.5 text-sm flex items-center justify-between gap-3 hover:bg-accent/40 transition ${
                      active ? "bg-primary/10 text-primary" : oandaOk === true ? "text-oanda" : "text-foreground"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate flex items-center gap-1.5">
                        {s.ticker}
                        {oandaOk === true && !active && <span className="h-1.5 w-1.5 rounded-full bg-oanda shrink-0" />}
                        {tlOk && (
                          <span className="rounded border border-primary/40 bg-primary/10 px-1 text-[9px] font-semibold uppercase tracking-wide text-primary">
                            TL
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-[11px] truncate ${oandaOk === true && !active ? "text-oanda/70" : "text-muted-foreground"}`}
                        title={tradable === false ? untradableReason(s) : undefined}
                      >
                        {tradable === false ? `${s.name} · Analysis only` : venues ? `${s.name} · ${venues}` : `${s.name} · ${s.venue}`}
                      </div>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
              {accountInstruments.length > 0 && (
                <>
                  <div className="px-3 pt-3 pb-1 text-[11px] font-medium text-foreground">
                    Also on OANDA
                  </div>
                  {accountInstruments.map((s) => {
                    const active = s.tv === symbol.tv;
                    return (
                      <button
                        key={s.tv}
                        role="option"
                        aria-selected={active}
                        onClick={() => { setSymbol(s); setPickerOpen(false); }}
                        className={`w-full text-left px-3 py-2.5 text-sm flex items-center justify-between gap-3 hover:bg-accent/40 transition ${
                          active ? "bg-primary/10 text-primary" : "text-oanda"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-medium truncate flex items-center gap-1.5">
                            {s.ticker}
                            {!active && <span className="h-1.5 w-1.5 rounded-full bg-oanda shrink-0" />}
                          </div>
                          <div className={`text-[11px] truncate ${active ? "text-muted-foreground" : "text-oanda/70"}`}>{s.name} · Tradable on OANDA</div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </>
              )}
              <Link
                to="/broker"
                onClick={() => setPickerOpen(false)}
                className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-medium text-foreground hover:bg-accent/40 border-t border-border/60 transition"
              >
                <span className="flex items-center gap-1.5">
                  <Plug className="h-3.5 w-3.5 text-primary" />
                  {oandaConnected || tlConnected ? "Manage broker accounts" : "Connect a broker"}
                </span>
                <span className="text-muted-foreground">→</span>
              </Link>
            </div>
          )}

        </div>

        {/* Timeframe pills */}
        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-md border border-border/60 p-0.5 no-scrollbar">
          {INTERVALS.map((i) => (
            <button
              key={i.value}
              onClick={() => setIntervalState(i.value)}
               className={`shrink-0 rounded-sm px-2.5 py-1 text-[11px] font-medium transition sm:px-3 ${
                interval === i.value ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {i.label}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Right side: one Setup menu holds model, lens, coach, strategy and
            style so the toolbar stays clean no matter how many pickers exist. */}
        <div className="hidden md:flex items-center shrink-0">
          <div className="relative" ref={setupRef}>
            <button
              onClick={() => setSetupOpen((o) => !o)}
              className="dashboard-control inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-foreground transition"
              aria-haspopup="menu"
              aria-expanded={setupOpen}
            title="Analysis setup: alt. strategy, lens, coach, strategy, style"
            >
              <Settings2 className="h-3.5 w-3.5 text-primary" />
              <span>Setup</span>
              <ChevronDown className={`h-3 w-3 transition-transform ${setupOpen ? "rotate-180" : ""}`} />
            </button>
            {setupOpen && (
              <div className="absolute right-0 mt-2 w-80 max-h-[70vh] overflow-y-auto rounded-2xl border border-border/60 bg-card shadow-xl z-50 p-2">

                <div className="px-2 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Alt. strategy</div>
                {ANALYSIS_MODELS.map((m) => (
                  <div key={m.id}>
                    <button
                      type="button"
                      disabled={modelSaving}
                      onClick={() => {
                        if (m.id === modelId) return;
                        void selectModel(m.id).then((r) => {
                          if (r?.error) toast.error(r.error.message);
                          else toast.success(`Now using ${m.name}`);
                        });
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-accent/40 transition disabled:opacity-50"
                    >
                      <Check className={`h-3.5 w-3.5 shrink-0 ${m.id === modelId ? "text-foreground" : "text-transparent"}`} />
                      <span className="min-w-0 flex-1 truncate font-medium">{m.name}</span>
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`About ${m.name}`}
                        onClick={(e) => { e.stopPropagation(); setModelInfoFor((v) => (v === m.id ? null : m.id)); }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            setModelInfoFor((v) => (v === m.id ? null : m.id));
                          }
                        }}
                        className="shrink-0 text-muted-foreground hover:text-foreground"
                      >
                        <Info className="h-3.5 w-3.5" />
                      </span>
                    </button>
                    {modelInfoFor === m.id && (
                      <div className="mx-2 mb-1 border-t border-border/60 pt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                        <p>{m.tagline}</p>
                        <p className="mt-1">{m.description}</p>
                        <p className="mt-1 text-muted-foreground/80">{m.version}</p>
                        {m.sourceUrl && (
                          <a
                            href={m.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1 block font-medium text-foreground underline underline-offset-2 hover:text-foreground/80"
                          >
                            {m.sourceLabel ?? m.sourceUrl}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                <Link
                  to="/strategies/alt-strategies"
                  onClick={() => setSetupOpen(false)}
                  className="mt-1 block border-t border-border/40 px-2 py-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  Manage all alt. strategies →
                </Link>

                <div className="mt-1 border-t border-border/40 px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Scan lens</div>
                {SCAN_LENSES.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => pickLens(l.id)}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-accent/40 transition"
                  >
                    <Check className={`h-3.5 w-3.5 shrink-0 ${l.id === lensId ? "text-foreground" : "text-transparent"}`} />
                    <span className="min-w-0 flex-1 truncate font-medium">{l.name}</span>
                  </button>
                ))}
                <Link to="/scan-lens" className="block px-2 py-1.5 text-[11px] text-muted-foreground hover:text-foreground">
                  Manage all lenses →
                </Link>

                <div className="mt-1 border-t border-border/40 px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Coach</div>
                {Object.keys(COACH_ICON_META).map((name) => {
                  const meta = COACH_ICON_META[name] ?? DEFAULT_COACH_ICON;
                  const CIcon = meta.icon;
                  return (
                    <button
                      key={name}
                      onClick={() => {
                        writeActiveCoach(name);
                        setActiveCoach(name);
                        if (name !== activeCoach) toast.success(`${name} is now your coach`);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-accent/40 transition"
                    >
                      <Check className={`h-3.5 w-3.5 shrink-0 ${name === activeCoach ? "text-foreground" : "text-transparent"}`} />
                      <span className={`inline-flex h-5 w-5 items-center justify-center rounded-xl ${meta.iconBg} ${meta.iconText} shrink-0`}>
                        <CIcon className="h-3 w-3" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                    </button>
                  );
                })}
                <Link to="/coaches" className="block px-2 py-1.5 text-[11px] text-muted-foreground hover:text-foreground">
                  Manage all coaches →
                </Link>

                <div className="mt-1 border-t border-border/40 px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Strategy</div>
                <button
                  onClick={() => {
                    writeActiveStrategy(AUTO_STRATEGY);
                    setActiveStrategy(AUTO_STRATEGY);
                    toast.success("The platform will pick the strategy from current market conditions");
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-accent/40 transition"
                >
                  <Check className={`h-3.5 w-3.5 shrink-0 ${isAutoStrategy(activeStrategy) ? "text-foreground" : "text-transparent"}`} />
                  <span className="min-w-0 flex-1 truncate font-medium">{AUTO_STRATEGY}</span>
                </button>
                {strategyOptions.map((s) => (
                  <button
                    key={s.name}
                    onClick={() => {
                      writeActiveStrategy(s.name);
                      setActiveStrategy(s.name);
                      if (s.name !== activeStrategy) toast.success(`Scans now graded against ${s.name}`);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-accent/40 transition"
                  >
                    <Check className={`h-3.5 w-3.5 shrink-0 ${s.name === activeStrategy ? "text-foreground" : "text-transparent"}`} />
                    <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                  </button>
                ))}
                <Link to="/strategies" search={{ edit: undefined }} className="block px-2 py-1.5 text-[11px] text-muted-foreground hover:text-foreground">
                  Manage all strategies →
                </Link>

                <div className="mt-1 border-t border-border/40 px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Trade style</div>
                {[
                  { value: "auto", label: "Auto" },
                  { value: "scalp", label: "Scalp" },
                  { value: "intraday", label: "Intraday" },
                  { value: "swing", label: "Swing" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setTradeStyle(opt.value as "auto" | TradeStyle)}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm capitalize hover:bg-accent/40 transition"
                  >
                    <Check className={`h-3.5 w-3.5 shrink-0 ${tradeStyle === opt.value ? "text-foreground" : "text-transparent"}`} />
                    <span className="min-w-0 flex-1 truncate font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Live / Setup segmented control + chart controls */}
      <div className={`shrink-0 items-center gap-1.5 px-3 py-2 border-b border-border/60 bg-background text-xs sm:gap-3 sm:px-4 sm:py-2.5 ${chatHalf ? "flex lg:hidden" : "flex"}`}>
        <div className="inline-flex items-center rounded-md border border-border/60 p-0.5">
          <button
            onClick={() => setChartTab("live")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-[11px] font-medium transition ${
              chartTab === "live" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Activity className="h-3.5 w-3.5" /> Live
          </button>
          <button
            onClick={() => { setChartTab("setup"); setIntervalState("60"); }}
            className={`inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 text-[11px] font-medium transition ${
              chartTab === "setup" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" /> Setup
          </button>
        </div>

        <button
          type="button"
          onClick={toggleChartFullscreen}
            className="hidden sm:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent/60 hover:text-foreground transition"
          title={isChartFullscreen ? "Exit full screen" : "Full screen chart"}
          aria-label={isChartFullscreen ? "Exit full screen" : "Full screen chart"}
        >
          {isChartFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
        </button>

        <StrategyPresetCard name={activeStrategy} className="hidden min-w-0 flex-1 md:flex" />

        {/* Single "View" popover holding candle style, sessions, and indicators */}
        <div className="relative" ref={viewMenuRef}>
          <button
            onClick={() => setViewMenuOpen((o) => !o)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent/60 px-3.5 text-[11px] font-medium text-foreground/80 hover:bg-accent hover:text-foreground transition"
            title="Chart levels"
          >
            <Settings2 className="h-3 w-3" />
             <span className="hidden sm:inline">Levels</span>
            {enabledCount > 0 && (
              <span className="text-primary">· {enabledCount}</span>
            )}

            <ChevronDown className={`h-3 w-3 transition-transform ${viewMenuOpen ? "rotate-180" : ""}`} />
          </button>
          {viewMenuOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-border/60 bg-card shadow-xl z-50 p-3 space-y-3">
              <div className="text-[10px] text-muted-foreground italic border-b border-border/40 pb-2">
                Levels, styles and sessions apply to both Live and Setup.
              </div>

              {/* Candle / chart display style — all 21 options */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-medium text-foreground/80">Candle style</span>
                  <span className="text-[10px] text-muted-foreground">
                    {CANDLE_STYLE_MAP[candleType]?.label ?? "Candles"}
                  </span>
                </div>
                <div className="max-h-44 overflow-y-auto pr-0.5 grid grid-cols-2 gap-1">
                  {CANDLE_STYLES.map((s) => {
                    const on = candleType === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setCandleType(s.id)}
                        title={s.hint}
                        className={`text-left rounded-xl border px-2 py-1 text-[11px] font-medium transition ${
                          on
                            ? "border-primary/40 bg-primary/15 text-primary"
                            : "border-border/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sessions */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-foreground/80 inline-flex items-center gap-1.5">
                  <Clock className="h-3 w-3" /> Sessions
                </span>
                <button
                  onClick={() => setSessionsOn((v) => !v)}
                  className={`inline-flex items-center rounded-xl border px-2 py-0.5 text-[11px] font-medium transition ${
                    sessionsOn
                      ? "border-bull/40 bg-bull/10 text-bull"
                      : "border-border/60 bg-background/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {sessionsOn ? "On" : "Off"}
                </button>
              </div>


              {/* Indicators */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-medium text-foreground/80">Indicators</span>
                  <span className="text-[10px] text-muted-foreground">{enabledCount} / {ALL_LEVELS.length}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {ALL_LEVELS.map((k) => {
                    const on = levels[k];
                    const meta = LEVEL_META[k];
                    return (
                      <button
                        key={k}
                        onClick={() => toggleLevel(k)}
                        className={`rounded-xl border px-1.5 py-1 text-[11px] font-medium transition ${
                          on ? meta.tone : "border-border/60 text-muted-foreground hover:text-foreground"
                        }`}
                        style={on ? { boxShadow: `inset 0 0 0 1px ${meta.color}40` } : undefined}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 pt-2 border-t border-border/60 flex items-center justify-between text-[10px]">
                  <button
                    onClick={() => setLevels(Object.fromEntries(ALL_LEVELS.map((k) => [k, true])) as Record<LevelKey, boolean>)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    All on
                  </button>
                  <button
                    onClick={() => setLevels(Object.fromEntries(ALL_LEVELS.map((k) => [k, false])) as Record<LevelKey, boolean>)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    All off
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <label
          className="hidden lg:inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border/60 bg-background/50 px-3 text-xs font-medium text-muted-foreground"
          title={`Analysis times are shown in ${tz}. Auto follows your device, so a timezone change is picked up automatically.`}
        >
          <Clock className="h-3 w-3" />
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="bg-transparent text-xs font-medium text-foreground outline-none dark:[color-scheme:dark]"
          >
            {TIMEZONE_OPTIONS.map((o) => (
              <option
                key={o.value}
                value={o.value}
                className="bg-background text-foreground"
                style={{ backgroundColor: "var(--color-background)", color: "var(--color-foreground)" }}
              >
                {o.label}
              </option>
            ))}
          </select>
          <span className="font-mono text-[10px] text-muted-foreground">{tzLabel}</span>
        </label>

        <UpgradeModal
          open={paywall}
          onClose={() => setPaywall(false)}
          reason="grades"
          used={ent.quota.used}
          limit={ent.quota.limit}
        />

         <AutoTradingToggle className="hidden lg:inline-flex" />

        <TradeOfferDialog offer={tradeOffer} onClose={() => setTradeOffer(null)} />

        <PreScanCheck
          open={checkOpen}
          modelId={modelId}
          symbol={symbolLabel(symbol)}
          ticker={symbol.ticker}
          interval={interval}
          timeframe={intervalLabel}
          onCancel={() => setCheckOpen(false)}
          onContinue={() => { setCheckOpen(false); void runScanNow(checkFrom); }}
        />

        <QuotaBadge quota={ent.quota} className="hidden lg:inline-flex" />

        <button
          onClick={scanning ? () => { chatRef.current?.stop(); voice.stop(); setScanning(false); } : () => runScan("analysis")}
          className={`hidden lg:inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
            scanning
              ? "border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15"
              : "bg-primary text-primary-foreground hover:opacity-90"
          }`}
          title={scanning ? "Stop scan" : "Run scan on this chart"}
        >
          {scanning ? <Square className="h-3 w-3" /> : <Crosshair className="h-3 w-3" />}
          <span>{scanning ? "Stop Scan" : "Run Scan"}</span>
        </button>


        <button
          onClick={() => setRightOpen((v) => !v)}
          className="hidden lg:inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-accent/60 px-4 text-xs font-semibold text-foreground hover:bg-accent transition"
          title={rightOpen ? "Hide chat panel" : "Open chat panel"}
        >
          {rightOpen ? <PanelRightClose className="h-3 w-3" /> : <PanelRightOpen className="h-3 w-3" />}
          <span>{rightOpen ? "Hide Chat" : "Open Chat"}</span>
        </button>
      </div>



      {/* Mobile-only view switcher: Chart / Scan / Chat are mutually exclusive on small screens
          so the coach panel never squishes the chart and vice versa. */}
      <div className="lg:hidden shrink-0 flex items-center gap-1 px-3 py-1 border-b border-border/60 bg-card/40">
        {([
          { id: "chart", label: "Chart", Icon: LineChart },
          { id: "scan",  label: "Scan",  Icon: BarChart3 },
          { id: "chat",  label: "Chat",  Icon: MessageSquare },
        ] as const).map(({ id, label, Icon }) => {
          const active = mobileView === id;
          return (
            <button
              key={id}
              onClick={() => { setMobileView(id); if (id !== "chart") setRightTab(id === "scan" ? "analysis" : "chat"); }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-2 text-xs font-semibold transition ${
                active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          );
        })}
      </div>

      {/* Chart area */}
      <div ref={chartAreaRef} className={`flex-1 min-h-0 bg-card overflow-hidden ${mobileView === "chart" ? "flex" : "hidden"} lg:flex`} data-tour="chart">

        {/* Chart column. Minimized (collapsed to a restore rail) when the chat is maximized. */}
        {chatHalf && rightOpen && !isChartFullscreen && (
          <div className="hidden lg:flex w-10 shrink-0 flex-col items-center gap-2 border-r border-border/50 bg-card py-3">
            <button
              type="button"
              onClick={() => setLayout("split")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent/60 hover:text-foreground transition"
              title="Restore chart"
              aria-label="Restore chart"
            >
              <LineChart className="h-4 w-4" />
            </button>
            <span className="mt-1 text-[10px] font-semibold tracking-widest text-muted-foreground [writing-mode:vertical-rl]">CHART</span>
          </div>
        )}

        <div className={`flex-1 min-w-0 flex-col ${chatHalf && rightOpen && !isChartFullscreen ? "flex lg:hidden" : "flex"}`}>

          {/* Scan output preview + live performance strip */}
          {!isChartFullscreen && (
            <div className="space-y-3">
              <TradeMindAccuracy />
              <ChartSignalCards
                grade={aiGrade}
                lastPrice={snapshot?.lastPrice}
                symbol={symbol.ticker}
                interval={interval}
                scanning={scanning}
                onClear={aiGrade ? () => { setAiGrade(null); setAiAnnotationsRaw([]); } : undefined}
                onApplySniper={({ entry, stop, tp1, tp2, notes }) => {
                  const bias = aiGrade?.bias === "short" ? "short" : "long";

                  setAiGrade((prev) => (prev ? enforceGradeDirection({ ...prev, entry, stop, tp1, tp2, strength: notes || prev.strength }) : prev));
                  setAiAnnotationsRaw(buildLevelAnnotations(bias, entry, stop, tp1, tp2, snapshot?.lastPrice));
                  setChartTab("setup");
                }}

              />

              
            </div>
          )}


          <div className="flex-1 min-h-0 overflow-hidden relative">
            {chartTab === "live" ? (
              <TradingViewChart
                symbol={symbol.tv}
                interval={interval}
                enabled={levels}
                sessions={sessionsOn}
                candleType={candleType}

                fallback={
                  <NativeChart
                    symbol={symbol.tv}
                    ticker={symbol.ticker}
                    interval={interval}
                    enabled={levels}
                    sessions={sessionsOn}
                    onSnapshot={setSnapshot}
                    annotations={aiAnnotations}
                    candleType={candleType}
                    pattern={scanPattern}
                  />
                }
              />

            ) : (
              <NativeChart symbol={symbol.tv} ticker={symbol.ticker} interval={interval} enabled={levels} sessions={sessionsOn} onSnapshot={setSnapshot} annotations={aiAnnotations} candleType={candleType} pattern={scanPattern} />
            )}

            {/* Exit-fullscreen floater (only visible in fullscreen, top-left so it never covers TradingView's camera button) */}
            {isChartFullscreen && (
              <button
                type="button"
                onClick={toggleChartFullscreen}
                className="absolute left-3 top-3 z-40 rounded-xl border border-border/60 bg-background/90 px-2 py-1 text-[10px] font-mono tracking-tight text-muted-foreground hover:text-foreground backdrop-blur inline-flex items-center gap-1"
                title="Exit full screen"
                aria-label="Exit full screen"
              >
                <Minimize className="h-3 w-3" /> Exit
              </button>
            )}

            {chartTab === "live" && aiAnnotations.length > 0 && (
              <div className="pointer-events-none absolute left-3 top-12 z-20 rounded-xl border border-primary/40 bg-background/90 px-2 py-1 text-[10px] font-mono tracking-tight text-primary backdrop-blur">
                Entry markers available on Setup
              </div>
            )}
            {scanPattern && chartTab !== "live" && (
              <div className="pointer-events-none absolute left-3 top-12 z-20 max-w-[70%] rounded-xl border border-border/60 bg-background/90 px-2.5 py-1.5 backdrop-blur">
                <div className={`text-xs font-semibold ${scanPattern.direction === "bullish" ? "text-bull" : scanPattern.direction === "bearish" ? "text-bear" : "text-foreground"}`}>
                  {scanPattern.name} · {scanPattern.status === "confirmed" ? "Confirmed" : "Forming"}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {scanPattern.direction === "bullish" ? "Bullish" : scanPattern.direction === "bearish" ? "Bearish" : "Either way"} · {scanPattern.status === "confirmed" ? "broke" : "breaks on a close past"} {scanPattern.trigger.toFixed(scanPattern.trigger >= 100 ? 2 : 5)}
                </div>
              </div>
            )}
            {aiConcept && (
              <ChartConceptOverlay concept={aiConcept} onClose={() => setAiConcept(null)} />
            )}
            {aiAnnotations.length > 0 && (
              <button
                type="button"
                onClick={() => setAiAnnotationsRaw([])}
                className="absolute right-3 top-12 z-30 rounded-xl border border-border/60 bg-background/90 px-2 py-1 text-[10px] font-mono tracking-tight text-muted-foreground hover:text-foreground backdrop-blur"
              >
                Clear markers
              </button>
            )}
          </div>

          {/* Buy / Sell through the connected broker - under both Live and Setup charts */}
          {!isChartFullscreen && (
            <ChartTradeBar
              tvSymbol={symbol.tv}
              ticker={symbol.ticker}
              interval={interval}
              bias={aiGrade?.bias}
              entry={aiGrade?.entry ?? null}
              stop={aiGrade?.stop ?? null}
              takeProfit={aiGrade?.tp1 ?? null}
            />
          )}





          {/* Broker strip - thin, single line so it doesn't eat chart height */}
          {!isChartFullscreen && (
            <div className="hidden shrink-0 border-t border-border/60 px-3 py-0.5 sm:flex items-center justify-between gap-2 text-[11px]">


              {broker ? (
                <div className="flex items-center gap-2 min-w-0 text-muted-foreground">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-bull opacity-75 animate-ping" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-bull" />
                  </span>
                  <span className="truncate">
                    <span className="text-foreground font-medium">Broker connected</span>
                    <span className="hidden sm:inline"> · {broker.email} · {broker.accountType}</span>
                  </span>
                </div>
              ) : null}

            </div>
          )}

        </div>

        {/* Minimized chat — floating bubble, bottom-right. Chat is never destroyed, just collapsed. */}
        {!rightOpen && !isChartFullscreen && (
          <button
            type="button"
            onClick={() => { setRightOpen(true); setLayout("split"); }}
            title="Open chat"
            aria-label="Open chat"
            className="hidden lg:inline-flex fixed bottom-6 right-6 z-40 items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground shadow-lg shadow-black/30 transition hover:brightness-110 active:scale-95"
          >
            <MessageSquare className="h-5 w-5" />
            <span className="text-sm font-semibold">Chat</span>
          </button>
        )}


        {/* Kept mounted while hidden so the live conversation (including the
            reply that is still streaming) survives Hide Chat / Open Chat. */}

          {/* Drag handle: grab and pull to give the conversation as much room as you want. */}
          {rightOpen && !isChartFullscreen && !chatHalf && (
            <div
              onPointerDown={startResize}
              onDoubleClick={() => setChatWidth(460)}
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize the chat (double-click to reset)"
              className={`hidden lg:flex w-2 shrink-0 cursor-col-resize items-center justify-center border-l border-border/50 bg-card/60 hover:bg-accent transition ${resizing ? "bg-accent" : ""}`}
            >
              <span className="h-10 w-0.5 rounded-full bg-border" />
            </div>
          )}

          <aside
            aria-hidden={!(rightOpen && !isChartFullscreen)}
            style={chatHalf ? undefined : { width: chatWidth }}
            className={`hidden h-full min-h-0 max-h-full overflow-hidden border-l border-border/50 bg-background ${
              rightOpen && !isChartFullscreen ? "lg:flex lg:flex-col" : ""
            } ${
              chatHalf
                ? "w-full flex-1 min-w-0"
                : "shrink-0"
            } lg:[&_p]:text-[15px] lg:[&_p]:leading-7 lg:[&_li]:text-[15px]`}
          >
            {/* Header: tabs row, then a quiet meta row for width + model */}
            <div className="border-b border-border/50">
              <div className={`grid min-w-0 items-center gap-2 px-3 py-2.5 ${
                narrowPanel && !chatHalf
                  ? "grid-cols-[minmax(0,1fr)_auto_auto]"
                  : "grid-cols-[minmax(0,1fr)_auto_auto]"
              }`}>
                <div className="flex min-w-0 items-center gap-1 overflow-hidden">
                  <button
                    onClick={() => setRightTab("analysis")}
                    className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      rightTab === "analysis" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Analysis</span>
                  </button>
                  <button
                    onClick={() => { setRightTab("chat"); setChatPanelView("conversation"); }}
                    className={`inline-flex min-w-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      rightTab === "chat" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">Chat</span>
                  </button>
                </div>

                <button
                  onClick={() => setLayout((m) => (m === "chat" ? "split" : "chat"))}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent/60 transition shrink-0"
                  title={chatHalf ? "Restore chart" : "Maximize chat (minimize chart)"}
                  aria-label={chatHalf ? "Restore chart" : "Maximize chat"}
                >
                  {chatHalf ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => { setRightOpen(false); setLayout("chart"); }}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent/60 transition shrink-0"
                  title="Minimize chat"
                  aria-label="Minimize chat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>



            <div className="flex-1 min-h-0 overflow-hidden relative">
            <div className={`absolute inset-0 overflow-y-auto ${rightTab === "analysis" ? "" : "hidden"}`}>
              <div className="p-5">
                <TraderTypePrompt className="mb-4" />
                <PageInstructions path="/dashboard" className="mb-4" />
                <ScanBody
                  onAutoTrade={result ? () => openTradeOffer(result, symbol, interval) : undefined}
                  result={result}
                  scanning={scanning}
                  symbol={symbol}
                  intervalLabel={intervalLabel}
                  interval={interval}
                  lensId={lensId}
                  runScan={() => runScan("analysis")}

                  onAttach={(file) => {
                    setRightTab("chat");
                    setChatPanelView("conversation");
                    const attachPrompt = `Scan this chart screenshot for ${symbolLabel(symbol)} on ${intervalLabel}. Refer to the instrument by its friendly name (e.g. "Gold"), not the raw ticker. Give me grade, bias, entry, stop, TP1, TP2, R:R, and a 1-2 sentence rationale.`;
                    // Defer so the chat panel mounts (chatRef becomes valid) before we attach.
                    setTimeout(() => { chatRef.current?.attach(file, attachPrompt); }, 0);
                    setScanning(true);
                    const lens = findLens(lensId);
                    runPlan({ data: { ticker: symbol.ticker, interval, lensDesc: `${lens.name}: ${lens.promptEmphasis}`, strategyDesc: activeStrategyDesc(), autoStrategy: autoStrategyOn(), strategyId: activeStrategyId(), tradeStyle: tradeStyle === "auto" ? undefined : tradeStyle, coach: readActiveCoach() } })
                      .then((plan) => { const r = plan as ScanResult; setResult(r); applyPlanToSignalCards(r); })
                      .catch(() => { /* coach chat still runs the vision analysis */ })
                      .finally(() => setScanning(false));
                  }}
                  onStopScan={() => { chatRef.current?.stop(); voice.stop(); setScanning(false); }}
                  onStopVoice={() => voice.stop()}
                  voiceSpeaking={voice.speaking}
                />
              </div>
            </div>
              <div className={`absolute inset-0 ${rightTab === "chat" ? "" : "hidden"}`}>
                <div className="flex h-full min-h-0 flex-col">
                  <div className="shrink-0 flex items-center gap-2 border-b border-border/50 px-3 py-2.5">
                    <button
                      onClick={startNewChat}
                      className="inline-flex items-center gap-1.5 rounded-full bg-accent/60 px-3.5 py-1.5 text-xs font-semibold hover:bg-accent transition"
                    >
                      New
                    </button>
                    <button
                      onClick={() => setChatPanelView("history")}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        chatPanelView === "history" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" /> History
                    </button>
                  </div>
                  {/* The conversation stays mounted while History is open so
                      switching back never loses the latest reply. */}
                  <div className={chatPanelView === "conversation" ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "hidden"}>


                      <DashboardChatPanel
                        ref={isDesktop ? chatRef : null}
                        onRunScan={() => runScan("chat")}

                        onStopScan={() => { voice.stop(); setScanning(false); }}
                        scanning={scanning}
                        threadIdOverride={activeThreadId}
                        onAnnotations={handleChatAnnotations}
                        onShowMe={handleShowMe}
                        onGrade={handleChatGrade}
                        onConcept={setAiConcept}
                        chart={{
                          ticker: symbolLabel(symbol),
                          intervalLabel,
                          tvSymbol: symbol.tv,
                          interval,
                          enabledLevels: ALL_LEVELS.filter((k) => levels[k]).map((k) => LEVEL_META[k].label).join(", ") || "none",
                          snapshot: snapshot ?? undefined,
                        }}
                      />
                  </div>
                  {chatPanelView === "history" && (
                    <div className="flex-1 min-h-0 overflow-y-auto">
                      <ChatHistoryList
                        activeThreadId={activeThreadId}
                        currentTitle={historyInstrumentTitle(symbol)}
                        onPick={(id, sym) => { const s = findSymbolFromTag(sym); if (s) { threadSymbolRef.current = s.ticker; setSymbol(s); } setActiveThreadId(id); setChatPanelView("conversation"); }}
                        onNew={(id) => { setActiveThreadId(id); setChatPanelView("conversation"); }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </aside>


      </div>

      {/* Mobile panel: Analysis / Chat. Only visible when the mobile view
          switcher is on Scan or Chat, and expands to fill the remaining height so it
          isn't squished under the chart. */}
      <div className={`overflow-hidden bg-card lg:hidden ${mobileView === "chart" ? "hidden" : "flex min-h-0 flex-1 flex-col"}`} data-tour="scan">
        <div className="shrink-0 flex items-center gap-0.5 border-b border-border/60 px-2 py-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setRightTab("analysis")}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              rightTab === "analysis" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" /> Analysis
          </button>
          <button
            onClick={() => { setRightTab("chat"); setChatPanelView("conversation"); }}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              rightTab === "chat" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" /> Chat
          </button>
        </div>
        {rightTab === "analysis" && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
            <ScanBody
              onAutoTrade={result ? () => openTradeOffer(result, symbol, interval) : undefined}
              result={result}
              scanning={scanning}
              symbol={symbol}
              intervalLabel={intervalLabel}
              interval={interval}
              lensId={lensId}
              runScan={() => runScan("analysis")}
              onAttach={(file) => {
                setRightTab("chat");
                setChatPanelView("conversation");
                const attachPrompt = `Scan this chart screenshot for ${symbolLabel(symbol)} on ${intervalLabel}. Refer to the instrument by its friendly name (e.g. "Gold"), not the raw ticker. Give me grade, bias, entry, stop, TP1, TP2, R:R, and a 1-2 sentence rationale.`;
                assertScanPromptMatchesSymbol(attachPrompt, symbol, "attachScan");
                setTimeout(() => { chatRef.current?.attach(file, attachPrompt); }, 0);
                setScanning(true);
                const lens = findLens(lensId);
                runPlan({ data: { ticker: symbol.ticker, interval, lensDesc: `${lens.name}: ${lens.promptEmphasis}`, strategyDesc: activeStrategyDesc(), autoStrategy: autoStrategyOn(), strategyId: activeStrategyId(), tradeStyle: tradeStyle === "auto" ? undefined : tradeStyle, coach: readActiveCoach() } })
                  .then((plan) => { const r = plan as ScanResult; setResult(r); applyPlanToSignalCards(r); })
                  .catch(() => { /* coach chat still runs the vision analysis */ })
                  .finally(() => setScanning(false));
              }}
              onStopScan={() => { chatRef.current?.stop(); voice.stop(); setScanning(false); }}
              onStopVoice={() => voice.stop()}
              voiceSpeaking={voice.speaking}
            />
          </div>
        )}
        <div className={`flex-1 min-h-0 ${rightTab === "chat" ? "" : "hidden"}`}>
          <div className="flex h-full min-h-0 flex-col">
            <div className="shrink-0 flex items-center gap-2 border-b border-border/50 px-3 py-2.5">
              <button
                onClick={startNewChat}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent/60 px-3.5 py-1.5 text-xs font-semibold hover:bg-accent transition"
              >
                New
              </button>
              <button
                onClick={() => setChatPanelView("history")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  chatPanelView === "history" ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                }`}
              >
                <Clock className="h-3.5 w-3.5" /> History
              </button>
            </div>
            <div className={chatPanelView === "conversation" ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "hidden"}>


                <DashboardChatPanel
                  ref={!isDesktop ? chatRef : null}
                  onRunScan={() => runScan("chat")}
                  onStopScan={() => { voice.stop(); setScanning(false); }}
                  scanning={scanning}
                  threadIdOverride={activeThreadId}
                  onAnnotations={handleChatAnnotations}
                  onShowMe={handleShowMe}
                  onGrade={handleChatGrade}
                  onConcept={setAiConcept}
                  chart={{
                    ticker: symbolLabel(symbol),
                    intervalLabel,
                    tvSymbol: symbol.tv,
                    interval,
                    enabledLevels: ALL_LEVELS.filter((k) => levels[k]).map((k) => LEVEL_META[k].label).join(", ") || "none",
                    snapshot: snapshot ?? undefined,
                  }}
                />
            </div>
            {chatPanelView === "history" && (
              <div className="flex-1 min-h-0 overflow-y-auto">
                <ChatHistoryList
                  activeThreadId={activeThreadId}
                  currentTitle={historyInstrumentTitle(symbol)}
                  onPick={(id, sym) => { const s = findSymbolFromTag(sym); if (s) { threadSymbolRef.current = s.ticker; setSymbol(s); } setActiveThreadId(id); setChatPanelView("conversation"); }}
                  onNew={(id) => { setActiveThreadId(id); setChatPanelView("conversation"); }}
                />
              </div>
            )}
          </div>
        </div>
      </div>



    </div>
  );
}

function ScanBody({
  result, scanning, symbol, intervalLabel, interval, lensId, runScan, onAttach, onStopScan, onStopVoice, voiceSpeaking, onAutoTrade,
}: {
  onAutoTrade?: () => void;
  result: ScanResult | null;
  scanning: boolean;
  symbol: Symbol;
  intervalLabel: string;
  interval: string;
  lensId: ScanLensId;
  runScan: () => void;
  onAttach: (file: File) => void;
  onStopScan: () => void;
  onStopVoice: () => void;
  voiceSpeaking: boolean;
}) {
  if (!result && !scanning) {
    return (
      <div className="flex flex-col items-center text-center gap-3">
        <Crosshair className="h-6 w-6 text-primary" />
        <div className="font-semibold">Ready to scan</div>
        <p className="text-sm text-muted-foreground max-w-sm">
          Grade the current setup on {symbol.ticker}, or attach a chart screenshot to scan that instead.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
          <button
            onClick={runScan}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
          >
            Run scan
          </button>
          <ScreenshotAttach onPick={onAttach} />
        </div>
      </div>
    );
  }
  if (scanning) {
    return (
      <div className="flex flex-col items-center text-center gap-3 py-2">
        <ActionLoader label={`Scanning ${symbol.ticker}`} hint="Reading structure, sweeps, BOS, retests." />
        <button
          onClick={onStopScan}
          className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/15 transition"
        >
          <Square className="h-3 w-3" /> Stop scan
        </button>
      </div>
    );
  }
  return (
    <ScanTicket
      result={result!}
      symbol={symbol}
      interval={interval}
      lensId={lensId}
      onRescan={runScan}
      onAttach={onAttach}
      onStopVoice={onStopVoice}
      voiceSpeaking={voiceSpeaking}
      onAutoTrade={onAutoTrade}
    />
  );
}

function FloatingCoach({
  open, onOpen, onClose, chatRef, chart, onRunScan, onStopScan, scanning,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  chatRef: React.RefObject<DashboardChatHandle | null>;
  chart: { ticker: string; intervalLabel: string; enabledLevels: string; snapshot?: ChartSnapshot };
  onRunScan?: () => void;
  onStopScan?: () => void;
  scanning?: boolean;
}) {
  const [minimized, setMinimized] = useState(false);
  const expanded = open && !minimized;
  const collapsed = open && minimized;

  return (
    <>
      {/* Bubble - hidden when panel is open */}
      {!open && (
        <button
          onClick={() => { setMinimized(false); onOpen(); }}
          aria-label="Open chat"
          data-tour="coach-bubble"
          className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-xl shadow-primary/30 ring-1 ring-primary/40 hover:scale-105 active:scale-95 transition flex items-center justify-center"
        >
          <MessageSquare className="h-6 w-6" />
        </button>
      )}

      {/* Minimized pill */}
      {collapsed && (
        <button
          onClick={() => setMinimized(false)}
          aria-label="Expand chat"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/95 backdrop-blur px-3 py-2 shadow-xl hover:bg-card transition"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
          </span>
          <span className="text-xs font-medium">Chat</span>
          <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      )}

      {/* Mobile backdrop - tap to minimize */}
      {expanded && (
        <button
          aria-label="Hide coach"
          onClick={() => setMinimized(true)}
          className="sm:hidden fixed inset-0 z-30 bg-background/60 backdrop-blur-sm"
        />
      )}

      {/* Expanded panel - full-screen sheet on mobile, anchored card on desktop. Always mounted so chat state survives. */}
      <div
        className={`fixed z-40 left-0 right-0 bottom-0 top-0 h-[100dvh] sm:h-[min(640px,calc(100vh-3rem))] sm:top-auto sm:left-auto sm:right-6 sm:bottom-6 sm:w-[min(420px,calc(100vw-3rem))] transition-transform duration-200 ease-out ${
          expanded
            ? "translate-y-0 pointer-events-auto"
            : "translate-y-full sm:translate-y-4 pointer-events-none sm:opacity-0"
        }`}
      >
        <DashboardChatPanel ref={chatRef} chart={chart} onClose={() => { setMinimized(false); onClose(); }} onMinimize={() => setMinimized(true)} onRunScan={onRunScan} onStopScan={onStopScan} scanning={scanning} />
      </div>
    </>
  );
}

function ChatHistoryList({
  activeThreadId,
  currentTitle,
  onPick,
  onNew,
}: {
  activeThreadId: string | null;
  currentTitle: string;
  onPick: (id: string, symbol?: string | null) => void;
  onNew: (id: string | null) => void;
}) {
  const listFn = useServerFn(listChatThreads);
  const createFn = useServerFn(createChatThread);
  const delFn = useServerFn(deleteChatThread);
  type ThreadRow = { id: string; title: string; updated_at: string; preview?: string; symbol?: string | null };
  const [threads, setThreads] = useState<Array<ThreadRow>>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    listFn()
      .then((rows: unknown) => setThreads(rows as Array<ThreadRow>))
      .catch(() => { /* ignore */ })
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const handleNew = async () => {
    try {
      const t = await createFn({ data: { title: currentTitle } });
      if (t) {
        setThreads((prev) => [{ id: t.id, title: t.title, updated_at: t.updated_at, preview: currentTitle }, ...prev]);
        onNew(t.id);
      }
    } catch { toast.error("Could not start a new conversation"); }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this TradeMind conversation?")) return;
    try {
      await delFn({ data: { threadId: id } });
      setThreads((prev) => prev.filter((t) => t.id !== id));
      if (activeThreadId === id) {
        clearLastThreadId(id);
        onNew(null);
      }
    } catch { toast.error("Could not delete conversation"); }
  };

  return (
    <div className="p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Chat history</div>
        <button
          onClick={handleNew}
          className="inline-flex items-center gap-1 rounded-xl border border-border/60 bg-background px-2 py-1 text-[11px] font-medium hover:border-primary/50 transition"
        >
          + New
        </button>
      </div>
      {loading && <div className="text-xs text-muted-foreground italic px-1 py-2">Loading…</div>}
      {!loading && threads.length === 0 && (
        <div className="text-xs text-muted-foreground italic px-1 py-2">No conversations yet.</div>
      )}
      <div className="space-y-1">
        {threads.map((t) => {
          const active = activeThreadId === t.id;
          const when = (() => {
            try {
              const d = new Date(t.updated_at);
              const now = new Date();
              const sameDay = d.toDateString() === now.toDateString();
              return sameDay
                ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
                : d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
            } catch { return ""; }
          })();
          return (
            <div
              key={t.id}
              onClick={() => onPick(t.id, t.symbol ?? null)}
              className={`group flex items-start gap-2 rounded-xl px-2 py-2 text-sm cursor-pointer transition ${
                active ? "bg-primary/15 text-primary" : "hover:bg-accent/40 text-foreground/85"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[12px] font-medium text-foreground/90">{t.preview || t.title}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{when}</span>
                </div>
              </div>
              <button
                onClick={(e) => handleDelete(t.id, e)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive p-1"
                aria-label="Delete conversation"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

