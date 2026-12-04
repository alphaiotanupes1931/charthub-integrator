import { matchBrokerCloses, type BrokerClose, type JournalRowLite } from "@/lib/journal-broker-sync.shared";

/** Write broker-confirmed exits and profit onto this user's journal rows. */
export async function syncBrokerClosesToJournal(userId: string): Promise<number> {
  const { buildBrokerSnapshots } = await import("@/lib/broker-readonly.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const snap = await buildBrokerSnapshots(userId);
  if (!snap.connected) return 0;
  const closes = snap.snapshots.flatMap((s) => s.recentCloses as unknown as BrokerClose[]);
  if (!closes.length) return 0;
  await journalFilledRestingOrders(userId, closes);
  const { data } = await supabaseAdmin.from("journal_trades").select("id, data").eq("user_id", userId)
    .order("created_at", { ascending: false }).limit(300);
  const rows = ((data ?? []) as unknown as JournalRowLite[]).filter((r) => r.data);
  const updates = matchBrokerCloses(rows, closes);
  for (const u of updates) {
    await supabaseAdmin.from("journal_trades")
      .update({ data: u.data as never, trade_date: u.tradeDate, updated_at: new Date().toISOString() })
      .eq("id", u.id).eq("user_id", userId);
  }
  return updates.length;
}

/**
 * Resting limit orders are journaled only once they fill. When the broker reports a
 * close matching an approved limit proposal (symbol, side, size, after placement) and
 * no journal row exists yet, create it so the close sync below can fill in the result.
 */
async function journalFilledRestingOrders(userId: string, closes: BrokerClose[]): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const since = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const { data: props } = await supabaseAdmin.from("autopilot_proposals")
    .select("id, symbol, side, entry, stop_loss, take_profit, units, grade, timeframe, decided_at, order_type")
    .eq("user_id", userId).eq("status", "approved")
    .in("order_type", ["limit", "limit_tradelocker", "limit_tradelocker_closed"])
    .gte("decided_at", since).limit(200);
  if (!props?.length) return;
  const ids = props.map((p) => `auto-${p.id}`);
  const { data: existing } = await supabaseAdmin.from("journal_trades").select("id").eq("user_id", userId).in("id", ids);
  const have = new Set((existing ?? []).map((r) => r.id as string));
  const used = new Set<BrokerClose>();
  const { journalPlacedTrade } = await import("@/lib/journal-auto.server");
  const { symbolKey } = await import("@/lib/auto-trade.server");
  for (const p of props) {
    if (have.has(`auto-${p.id}`) || p.stop_loss == null) continue;
    const units = Math.max(1, Math.floor(Number(p.units ?? 1)));
    const placed = new Date(p.decided_at as string).getTime();
    const c = closes.find((c) => !used.has(c) && c.closedAt && symbolKey(c.symbol) === symbolKey(p.symbol)
      && c.side === p.side && Math.abs(c.units - units) / units <= 0.01 && new Date(c.closedAt).getTime() >= placed);
    if (!c) continue;
    used.add(c);
    await journalPlacedTrade({
      userId, proposalId: p.id as string, symbol: p.symbol, side: p.side === "short" ? "short" : "long",
      timeframe: p.timeframe, entry: Number(p.entry), stopLoss: Number(p.stop_loss), takeProfit: p.take_profit,
      units, grade: p.grade, detail: "Filled via waiting limit order.", executedAt: placed,
    });
  }
}
