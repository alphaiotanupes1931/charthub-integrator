// Server side of setup recognition: per-user gate plus attaching labels to a plan.
// Labels only - never touches grade, levels, sizing or proposals.
import type { MarketSnapshot, TradePlan } from "@/lib/agents/types";
import { recognizeSetups, type RecognizedSetup } from "@/lib/detector/setup-recognition";

/** True only when autopilot_settings.setup_recognition_enabled is set for this user. */
export async function setupRecognitionEnabled(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("autopilot_settings").select("setup_recognition_enabled").eq("user_id", userId).maybeSingle();
    return (data as { setup_recognition_enabled?: boolean } | null)?.setup_recognition_enabled === true;
  } catch { return false; }
}

/** User ids with the flag on, for batch jobs (alert ticks). */
export async function setupRecognitionUsers(): Promise<Set<string>> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("autopilot_settings").select("user_id").eq("setup_recognition_enabled", true);
    return new Set(((data ?? []) as Array<{ user_id: string }>).map((r) => r.user_id));
  } catch { return new Set(); }
}

/** Signed-in caller of a server function that has no auth middleware, or null. */
export async function optionalRequestUserId(): Promise<string | null> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const auth = getRequest()?.headers.get("authorization") ?? "";
    const token = auth.replace(/^Bearer\s+/i, "");
    if (!token) return null;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.auth.getUser(token);
    return data.user?.id ?? null;
  } catch { return null; }
}

/** 15m is primary; falls back to the scan's own candles. */
export function setupsForSnapshot(snap: Pick<MarketSnapshot, "candles" | "candles15m">): RecognizedSetup[] {
  try {
    const c = snap.candles15m?.length ? snap.candles15m : snap.candles;
    return recognizeSetups(c);
  } catch { return []; }
}

export function withSetups<T extends TradePlan>(plan: T, snap: Pick<MarketSnapshot, "candles" | "candles15m">, enabled: boolean): T {
  if (!enabled) return plan;
  return { ...plan, recognizedSetups: setupsForSnapshot(snap) };
}
