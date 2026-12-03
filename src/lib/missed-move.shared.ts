// Missed-move alert: a large move over the last 3 hours with no setup filed.
import type { Candle } from "@/lib/agents/types";

export const MISSED_MOVE_WINDOW_HOURS = 3;

/** Price move over the window that counts as large. Unknown symbols never alert. */
export function missedMoveThreshold(symbol: string): number | null {
  const s = symbol.trim().toUpperCase();
  const table: Record<string, number> = { NAS100: 300, US30: 400, SPX500: 60, "XAU/USD": 30, "XAG/USD": 0.8, WTI: 1.5, USOIL: 1.5 };
  if (table[s] != null) return table[s];
  if (/^[A-Z]{3}\/[A-Z]{3}$/.test(s)) return s.endsWith("/JPY") ? 0.5 : 0.005; // 50 pips
  return null;
}

/** Net move across the last 3 hours of closed 15m candles, when it reaches the threshold. */
export function detectMissedMove(symbol: string, bars15m: Candle[]): { move: number; from: number; to: number; direction: "up" | "down" } | null {
  const threshold = missedMoveThreshold(symbol);
  const n = MISSED_MOVE_WINDOW_HOURS * 4;
  if (threshold == null || bars15m.length < n) return null;
  const window = bars15m.slice(-n);
  const from = window[0].open, to = window[n - 1].close;
  const move = to - from;
  if (Math.abs(move) < threshold) return null;
  return { move: Math.abs(move), from, to, direction: move > 0 ? "up" : "down" };
}
