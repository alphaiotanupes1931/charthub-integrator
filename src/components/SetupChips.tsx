import type { RecognizedSetup } from "@/lib/detector/setup-recognition";

function fmt(v: number) {
  const a = Math.abs(v);
  return v.toFixed(a >= 1000 ? 1 : a >= 20 ? 2 : a >= 1 ? 3 : 5);
}

/** Labeled setup-recognition chips. Renders nothing when there are no setups. */
export function SetupChips({ setups, compact = false }: { setups?: RecognizedSetup[] | null; compact?: boolean }) {
  if (!setups?.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs" data-testid="setup-chips">
      <span className="text-muted-foreground">Setup:</span>
      {setups.map((s) => (
        <span
          key={`${s.name}-${s.direction}`}
          className={`rounded-full border px-2 py-0.5 ${s.direction === "long" ? "border-primary/40 text-primary" : "border-destructive/40 text-destructive"}`}
          title={`${s.name} · ${s.direction} · key level ${fmt(s.level)}`}
        >
          {s.name}{compact ? "" : ` · ${s.direction === "long" ? "Long" : "Short"} @ ${fmt(s.level)}`}
        </span>
      ))}
    </div>
  );
}
