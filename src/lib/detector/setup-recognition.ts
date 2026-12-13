// Setup recognition (Dec 2026): labels only. Names classic setups on the scanner's
// own closed candles so scans, signals and alerts can say "Setup: <name>".
// Never feeds grade, direction, sizing or any order; gated per user by
// autopilot_settings.setup_recognition_enabled.

export type SetupCandle = { time: number; open: number; high: number; low: number; close: number };

export const SETUP_NAMES = [
  "Breakout Setup", "Breakout + Retest", "Support Bounce", "Resistance Rejection", "Trendline Breakout",
  "Trendline Retest", "Double Bottom", "Double Top", "Head & Shoulders", "Inverse H&S",
  "Ascending Triangle", "Descending Triangle", "Symmetrical Triangle", "Bull Flag", "Bear Flag",
  "Rising Wedge", "Falling Wedge", "Cup & Handle", "Bullish Engulfing", "Bearish Engulfing",
  "Pin Bar / Hammer", "Shooting Star", "Morning Star", "Evening Star", "Inside Bar Breakout",
  "Fakeout (False Break)", "Liquidity Sweep", "Order Block (OB)", "Fair Value Gap (FVG)", "Break of Structure",
  "Change of Character", "Supply Zone", "Demand Zone", "Range Trading", "Higher Low Entry",
  "Lower High Entry", "EMA Bounce", "Golden Cross", "Death Cross", "RSI Bullish Divergence",
  "RSI Bearish Divergence", "Bollinger Squeeze", "Fibonacci 61.8%", "Triple Bottom", "Rounding Bottom",
  "Channel Trading", "Three White Soldiers", "Asia Session Breakout", "Breakdown + Retest", "Three Black Crows",
] as const;
export type SetupName = (typeof SETUP_NAMES)[number];
export type Dir = "long" | "short";
export type RecognizedSetup = { name: SetupName; direction: Dir; level: number };

export const SETUP_LOOKBACK = 200;

// ---------- indicators ----------
export function atrSeries(c: SetupCandle[], n = 14): number[] {
  const out: number[] = [];
  let a = 0;
  for (let i = 0; i < c.length; i++) {
    const b = c[i]!, p = c[i - 1];
    const tr = p ? Math.max(b.high - b.low, Math.abs(b.high - p.close), Math.abs(b.low - p.close)) : b.high - b.low;
    a = i < n ? (a * i + tr) / (i + 1) : (a * (n - 1) + tr) / n;
    out.push(a);
  }
  return out;
}
export function emaSeries(v: number[], n: number): number[] {
  const k = 2 / (n + 1);
  const out: number[] = [];
  v.forEach((x, i) => out.push(i === 0 ? x : x * k + out[i - 1]! * (1 - k)));
  return out;
}
export function rsiSeries(v: number[], n = 14): number[] {
  const out: number[] = [50];
  let g = 0, l = 0;
  for (let i = 1; i < v.length; i++) {
    const d = v[i]! - v[i - 1]!;
    const up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g = (g * (i - 1) + up) / i; l = (l * (i - 1) + dn) / i; }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
    out.push(l === 0 ? (g === 0 ? 50 : 100) : 100 - 100 / (1 + g / l));
  }
  return out;
}
export function bollinger(v: number[], n = 20, k = 2) {
  return v.map((_, i) => {
    const s = v.slice(Math.max(0, i - n + 1), i + 1);
    const m = s.reduce((a, b) => a + b, 0) / s.length;
    const sd = Math.sqrt(s.reduce((a, b) => a + (b - m) ** 2, 0) / s.length);
    return { mid: m, upper: m + k * sd, lower: m - k * sd, width: m ? (2 * k * sd) / m : 0 };
  });
}

// ---------- structure ----------
export type Pivot = { i: number; price: number };
/** 3-bar fractal: centre bar beyond both neighbours; confirmed once the next bar has closed. */
export function pivots(c: SetupCandle[]) {
  const highs: Pivot[] = [], lows: Pivot[] = [];
  for (let i = 1; i < c.length - 1; i++) {
    const a = c[i - 1]!, b = c[i]!, d = c[i + 1]!;
    if (b.high > a.high && b.high > d.high) highs.push({ i, price: b.high });
    if (b.low < a.low && b.low < d.low) lows.push({ i, price: b.low });
  }
  return { highs, lows };
}
export type Level = { price: number; touches: number };
/** Horizontal levels from pivot clusters: touches within tol of the running cluster mean. */
export function levels(points: Pivot[], tol: number): Level[] {
  const sorted = [...points].sort((a, b) => a.price - b.price);
  const out: Level[] = [];
  let group: number[] = [];
  const flush = () => { if (group.length) out.push({ price: group.reduce((a, b) => a + b, 0) / group.length, touches: group.length }); group = []; };
  for (const p of sorted) {
    const mean = group.length ? group.reduce((a, b) => a + b, 0) / group.length : p.price;
    if (group.length && Math.abs(p.price - mean) > tol) flush();
    group.push(p.price);
  }
  flush();
  return out;
}
type Line = { slope: number; at: (i: number) => number; touches: number };
function fitLine(ps: Pivot[]): Line | null {
  if (ps.length < 2) return null;
  const n = ps.length;
  const mx = ps.reduce((a, p) => a + p.i, 0) / n, my = ps.reduce((a, p) => a + p.price, 0) / n;
  const den = ps.reduce((a, p) => a + (p.i - mx) ** 2, 0);
  if (!den) return null;
  const slope = ps.reduce((a, p) => a + (p.i - mx) * (p.price - my), 0) / den;
  return { slope, at: (i) => my + slope * (i - mx), touches: n };
}
/** Line through the last k pivots, only when every pivot sits within tol of it. */
function trendline(ps: Pivot[], k: number, tol: number): Line | null {
  const s = ps.slice(-k);
  if (s.length < k) return null;
  const l = fitLine(s);
  if (!l || s.some((p) => Math.abs(p.price - l.at(p.i)) > tol)) return null;
  return l;
}

const body = (x: SetupCandle) => Math.abs(x.close - x.open);
const isBull = (x: SetupCandle) => x.close > x.open;
const isBear = (x: SetupCandle) => x.close < x.open;
const upperWick = (x: SetupCandle) => x.high - Math.max(x.open, x.close);
const lowerWick = (x: SetupCandle) => Math.min(x.open, x.close) - x.low;

/** Recognize setups firing on the last closed candle. Labels only. */
export function recognizeSetups(input: SetupCandle[]): RecognizedSetup[] {
  const c = input.slice(-SETUP_LOOKBACK);
  const n = c.length;
  if (n < 30) return [];
  const out: RecognizedSetup[] = [];
  const add = (name: SetupName, direction: Dir, level: number) => {
    if (Number.isFinite(level) && !out.some((s) => s.name === name)) out.push({ name, direction, level });
  };
  const last = n - 1;
  const L = c[last]!, P = c[last - 1]!;
  const atrS = atrSeries(c);
  const A = atrS[last] ?? 0;
  if (!(A > 0)) return [];
  const closes = c.map((x) => x.close);
  const ema20 = emaSeries(closes, 20), ema50 = emaSeries(closes, 50), ema200 = emaSeries(closes, 200);
  const rsi = rsiSeries(closes);
  const bb = bollinger(closes);
  const all = pivots(c);
  // Pivots confirmed before bar k (pivot i needs bar i+1 closed, and i+1 < k).
  const pivAt = (k: number) => ({ highs: all.highs.filter((p) => p.i + 1 < k), lows: all.lows.filter((p) => p.i + 1 < k) });
  const { highs: PH, lows: PL } = pivAt(last);
  const tol = 0.25 * A;
  const lvls = levels([...PH, ...PL], tol).filter((l) => l.touches >= 2);
  const between = (ps: Pivot[], a: number, b: number) => ps.filter((p) => p.i > a && p.i < b);
  const crossUp = (lvl: number, prev = lvl) => P.close <= prev && L.close > lvl;
  const crossDn = (lvl: number, prev = lvl) => P.close >= prev && L.close < lvl;

  // 1 / 2 / 49 Breakout, Breakout + Retest, Breakdown + Retest
  const breakoutAt = (k: number): { dir: Dir; level: number } | null => {
    const b = c[k], p = c[k - 1], a = atrS[k] ?? A;
    if (!b || !p) return null;
    const pv = pivAt(k);
    for (const lv of levels([...pv.highs, ...pv.lows], 0.25 * a).filter((l) => l.touches >= 2)) {
      if (p.close <= lv.price && b.close > lv.price && b.close - Math.max(b.open, lv.price) >= 0.6 * a) return { dir: "long", level: lv.price };
      if (p.close >= lv.price && b.close < lv.price && Math.min(b.open, lv.price) - b.close >= 0.6 * a) return { dir: "short", level: lv.price };
    }
    return null;
  };
  const bo = breakoutAt(last);
  if (bo) add("Breakout Setup", bo.dir, bo.level);
  for (let k = last - 1; k >= Math.max(2, last - 20); k--) {
    const b = breakoutAt(k);
    if (!b) continue;
    const after = c.slice(k + 1, last + 1);
    if (b.dir === "long" && after.some((x) => x.low <= b.level + tol) && L.close > b.level && isBull(L)) add("Breakout + Retest", "long", b.level);
    if (b.dir === "short" && after.some((x) => x.high >= b.level - tol) && L.close < b.level && isBear(L)) add("Breakdown + Retest", "short", b.level);
    break;
  }

  // 3 / 4 Support Bounce, Resistance Rejection
  for (const lv of lvls) {
    if (L.low <= lv.price + tol && L.low >= lv.price - tol * 2 && L.close > lv.price && isBull(L)) add("Support Bounce", "long", lv.price);
    if (L.high >= lv.price - tol && L.high <= lv.price + tol * 2 && L.close < lv.price && isBear(L)) add("Resistance Rejection", "short", lv.price);
  }

  // 5 / 6 Trendline Breakout and Retest
  const tlBreakAt = (k: number): { dir: Dir; line: Line } | null => {
    const b = c[k], p = c[k - 1];
    if (!b || !p) return null;
    const pv = pivAt(k), t = 0.25 * (atrS[k] ?? A);
    const dn = trendline(pv.highs, 3, t);
    if (dn && dn.slope < 0 && p.close <= dn.at(k - 1) && b.close > dn.at(k)) return { dir: "long", line: dn };
    const up = trendline(pv.lows, 3, t);
    if (up && up.slope > 0 && p.close >= up.at(k - 1) && b.close < up.at(k)) return { dir: "short", line: up };
    return null;
  };
  const tb = tlBreakAt(last);
  if (tb) add("Trendline Breakout", tb.dir, tb.line.at(last));
  for (let k = last - 1; k >= Math.max(2, last - 20); k--) {
    const b = tlBreakAt(k);
    if (!b) continue;
    let touched = false;
    for (let j = k + 1; j <= last; j++) {
      const x = c[j]!, v = b.line.at(j);
      if (b.dir === "long" ? x.low <= v + tol : x.high >= v - tol) touched = true;
    }
    const v = b.line.at(last);
    if (touched && (b.dir === "long" ? L.close > v && isBull(L) : L.close < v && isBear(L))) add("Trendline Retest", b.dir, v);
    break;
  }

  // 7 / 8 Double Bottom / Top
  const [l1, l2] = PL.slice(-2);
  if (l1 && l2 && Math.abs(l1.price - l2.price) <= 0.3 * A && l2.i - l1.i >= 10) {
    const mid = between(PH, l1.i, l2.i);
    if (mid.length) { const neck = Math.max(...mid.map((p) => p.price)); if (crossUp(neck)) add("Double Bottom", "long", neck); }
  }
  const [h1, h2] = PH.slice(-2);
  if (h1 && h2 && Math.abs(h1.price - h2.price) <= 0.3 * A && h2.i - h1.i >= 10) {
    const mid = between(PL, h1.i, h2.i);
    if (mid.length) { const neck = Math.min(...mid.map((p) => p.price)); if (crossDn(neck)) add("Double Top", "short", neck); }
  }

  // 44 Triple Bottom
  const tl3 = PL.slice(-3);
  if (tl3.length === 3) {
    const ps = tl3.map((p) => p.price);
    if (Math.max(...ps) - Math.min(...ps) <= 0.3 * A) {
      const mid = between(PH, tl3[0]!.i, tl3[2]!.i);
      if (mid.length) { const neck = Math.max(...mid.map((p) => p.price)); if (crossUp(neck)) add("Triple Bottom", "long", neck); }
    }
  }

  // 9 / 10 Head & Shoulders, Inverse
  const hs = PH.slice(-3);
  if (hs.length === 3) {
    const [a, b, d] = hs as [Pivot, Pivot, Pivot];
    if (b.price > a.price && b.price > d.price && Math.abs(a.price - d.price) <= 0.5 * A) {
      const t1 = between(PL, a.i, b.i), t2 = between(PL, b.i, d.i);
      if (t1.length && t2.length) {
        const lo1 = t1.reduce((m, p) => (p.price < m.price ? p : m)), lo2 = t2.reduce((m, p) => (p.price < m.price ? p : m));
        const neck = fitLine([lo1, lo2]);
        if (neck && crossDn(neck.at(last), neck.at(last - 1))) add("Head & Shoulders", "short", neck.at(last));
      }
    }
  }
  const ihs = PL.slice(-3);
  if (ihs.length === 3) {
    const [a, b, d] = ihs as [Pivot, Pivot, Pivot];
    if (b.price < a.price && b.price < d.price && Math.abs(a.price - d.price) <= 0.5 * A) {
      const t1 = between(PH, a.i, b.i), t2 = between(PH, b.i, d.i);
      if (t1.length && t2.length) {
        const hi1 = t1.reduce((m, p) => (p.price > m.price ? p : m)), hi2 = t2.reduce((m, p) => (p.price > m.price ? p : m));
        const neck = fitLine([hi1, hi2]);
        if (neck && crossUp(neck.at(last), neck.at(last - 1))) add("Inverse H&S", "long", neck.at(last));
      }
    }
  }

  // 11 / 12 / 13 Triangles (recent pivots only)
  const recentH = PH.filter((p) => p.i >= last - 80), recentL = PL.filter((p) => p.i >= last - 80);
  const flatTop = levels(recentH.slice(-4), tol).filter((l) => l.touches >= 2).pop();
  const flatBot = levels(recentL.slice(-4), tol).filter((l) => l.touches >= 2)[0];
  const lowLine = fitLine(recentL.slice(-3)), highLine = fitLine(recentH.slice(-3));
  if (flatTop && lowLine && lowLine.slope > 0 && crossUp(flatTop.price)) add("Ascending Triangle", "long", flatTop.price);
  if (flatBot && highLine && highLine.slope < 0 && crossDn(flatBot.price)) add("Descending Triangle", "short", flatBot.price);
  const sh = fitLine(recentH.slice(-2)), sl = fitLine(recentL.slice(-2));
  if (sh && sl && sh.slope < 0 && sl.slope > 0) {
    if (crossUp(sh.at(last), sh.at(last - 1))) add("Symmetrical Triangle", "long", sh.at(last));
    else if (crossDn(sl.at(last), sl.at(last - 1))) add("Symmetrical Triangle", "short", sl.at(last));
  }

  // 16 / 17 Wedges
  const wh = fitLine(recentH.slice(-2)), wl = fitLine(recentL.slice(-2));
  const wTouches = Math.min(recentH.length, 2) + Math.min(recentL.length, 2);
  if (wh && wl && wTouches >= 3 && wh.at(last) > wl.at(last)) {
    if (wh.slope > 0 && wl.slope > wh.slope && crossDn(wl.at(last), wl.at(last - 1))) add("Rising Wedge", "short", wl.at(last));
    if (wh.slope < 0 && wl.slope < 0 && wh.slope < wl.slope && crossUp(wh.at(last), wh.at(last - 1))) add("Falling Wedge", "long", wh.at(last));
  }

  // 46 Channel Trading
  if (wh && wl && Math.abs(wh.slope - wl.slope) * 20 <= 0.5 * A && wh.at(last) - wl.at(last) >= A) {
    const top = wh.at(last), bot = wl.at(last);
    if (L.low <= bot + tol && L.close > bot && isBull(L)) add("Channel Trading", "long", bot);
    else if (L.high >= top - tol && L.close < top && isBear(L)) add("Channel Trading", "short", top);
  }

  // 14 / 15 Flags: impulse (>= 3 ATR within 15 bars), counter-sloped channel of >= 5 bars, close through it.
  for (let f = 5; f <= 20 && last - f - 15 >= 0; f++) {
    const fs = last - f, flag = c.slice(fs, last);
    const imp = c.slice(fs - 15, fs + 1);
    const hl = fitLine(flag.map((x, j) => ({ i: fs + j, price: x.high })));
    const ll = fitLine(flag.map((x, j) => ({ i: fs + j, price: x.low })));
    if (!hl || !ll) continue;
    const upOff = Math.max(...flag.map((x, j) => x.high - hl.at(fs + j)));
    const dnOff = Math.min(...flag.map((x, j) => x.low - ll.at(fs + j)));
    const rise = Math.max(...imp.map((x) => x.high)) - Math.min(...imp.map((x) => x.low));
    const impUp = imp[imp.length - 1]!.close > imp[0]!.open;
    if (rise >= 3 * A && impUp && hl.slope < 0 && ll.slope < 0 && L.close > hl.at(last) + upOff) { add("Bull Flag", "long", hl.at(last) + upOff); break; }
    if (rise >= 3 * A && !impUp && hl.slope > 0 && ll.slope > 0 && L.close < ll.at(last) + dnOff) { add("Bear Flag", "short", ll.at(last) + dnOff); break; }
  }

  // 18 Cup & Handle / 45 Rounding Bottom
  for (let h = 5; h <= 15; h++) {
    const hs0 = last - h, handle = c.slice(hs0, last);
    for (const cupLen of [40, 60, 80, 120]) {
      const cs = hs0 - cupLen;
      if (cs < 0) break;
      const cup = c.slice(cs, hs0);
      const leftRim = Math.max(...cup.slice(0, 10).map((x) => x.high));
      const rightRim = Math.max(...cup.slice(-5).map((x) => x.high));
      const bottom = Math.min(...cup.map((x) => x.low));
      const rim = Math.max(leftRim, rightRim);
      const hiH = Math.max(...handle.map((x) => x.high)), loH = Math.min(...handle.map((x) => x.low));
      if (Math.abs(leftRim - rightRim) <= 0.3 * A && rim - bottom >= 2 * A && hiH <= rim && rim - loH <= A
        && handle[handle.length - 1]!.close < handle[0]!.close && crossUp(rim)) { add("Cup & Handle", "long", rim); }
    }
  }
  for (const win of [40, 60, 90, 120]) {
    const s = last - win;
    if (s < 0) break;
    const w = c.slice(s, last), third = Math.floor(win / 3);
    const avg = (xs: SetupCandle[]) => xs.reduce((a, x) => a + x.low, 0) / xs.length;
    const a1 = avg(w.slice(0, third)), a2 = avg(w.slice(third, 2 * third)), a3 = avg(w.slice(2 * third));
    const rim = Math.max(...w.slice(0, 5).map((x) => x.high));
    if (a2 < a1 && a2 < a3 && a1 - a2 >= A && a3 - a2 >= A && crossUp(rim)) { add("Rounding Bottom", "long", rim); break; }
  }

  // 19 / 20 Engulfing
  if (isBear(P) && isBull(L) && L.open <= P.close && L.close >= P.open && L.close > P.open) add("Bullish Engulfing", "long", P.open);
  if (isBull(P) && isBear(L) && L.open >= P.close && L.close <= P.open && L.close < P.open) add("Bearish Engulfing", "short", P.open);

  // 21 / 22 Pin bar / Shooting star
  const bd = Math.max(body(L), 1e-9 * L.close);
  const ref5 = c[last - 5]!.close;
  const nearSupport = lvls.find((l) => Math.abs(L.low - l.price) <= tol);
  const nearRes = lvls.find((l) => Math.abs(L.high - l.price) <= tol);
  if (lowerWick(L) >= 2 * bd && upperWick(L) <= 0.5 * bd && (nearSupport || L.close < ref5)) add("Pin Bar / Hammer", "long", nearSupport?.price ?? L.low);
  if (upperWick(L) >= 2 * bd && lowerWick(L) <= 0.5 * bd && (nearRes || L.close > ref5)) add("Shooting Star", "short", nearRes?.price ?? L.high);

  // 23 / 24 Morning / Evening star
  const c1 = c[last - 2]!, c2 = P;
  const trendDown = c[last - 3]!.close < c[Math.max(0, last - 13)]!.close;
  const trendUp = c[last - 3]!.close > c[Math.max(0, last - 13)]!.close;
  const mid1 = (c1.open + c1.close) / 2;
  if (trendDown && isBear(c1) && body(c1) >= 0.6 * A && body(c2) <= 0.3 * body(c1) && isBull(L) && L.close > mid1) add("Morning Star", "long", c2.low);
  if (trendUp && isBull(c1) && body(c1) >= 0.6 * A && body(c2) <= 0.3 * body(c1) && isBear(L) && L.close < mid1) add("Evening Star", "short", c2.high);

  // 25 Inside Bar Breakout
  const mother = c[last - 2]!;
  if (P.high <= mother.high && P.low >= mother.low) {
    if (L.close > mother.high) add("Inside Bar Breakout", "long", mother.high);
    else if (L.close < mother.low) add("Inside Bar Breakout", "short", mother.low);
  }

  // 26 Fakeout
  for (const lv of lvls) {
    const prevBelow = P.close < lv.price, prevAbove = P.close > lv.price;
    if (prevBelow && L.high >= lv.price + 0.2 * A && L.close < lv.price) add("Fakeout (False Break)", "short", lv.price);
    if (prevAbove && L.low <= lv.price - 0.2 * A && L.close > lv.price) add("Fakeout (False Break)", "long", lv.price);
  }

  // 27 Liquidity Sweep: most recent unswept swing (or equal highs/lows), wick through, close back with rejection.
  const unswept = (ps: Pivot[], above: boolean) => [...ps].reverse().find((p) =>
    c.slice(p.i + 1, last).every((x) => (above ? x.high <= p.price : x.low >= p.price)));
  const eq = (ps: Pivot[]) => { const s = ps.slice(-2); return s.length === 2 && Math.abs(s[0]!.price - s[1]!.price) <= 0.2 * A ? s : null; };
  const sH = unswept(PH, true) ?? eq(PH)?.[1], sL = unswept(PL, false) ?? eq(PL)?.[1];
  if (sH && L.high > sH.price && L.close < sH.price && upperWick(L) >= bd) add("Liquidity Sweep", "short", sH.price);
  if (sL && L.low < sL.price && L.close > sL.price && lowerWick(L) >= bd) add("Liquidity Sweep", "long", sL.price);

  // 28 Order Block
  for (let k = last - 3; k >= Math.max(1, last - 60); k--) {
    const ob = c[k]!, a = atrS[k] ?? A, seg = c.slice(k + 1, Math.min(k + 6, last));
    if (!seg.length) continue;
    const pv = pivAt(k);
    const ph = pv.highs[pv.highs.length - 1], pl = pv.lows[pv.lows.length - 1];
    const later = c.slice(k + 1, last);
    if (isBear(ob) && Math.max(...seg.map((x) => x.close)) - ob.close >= 2 * a && ph && Math.max(...seg.map((x) => x.close)) > ph.price
      && later.every((x) => x.close >= ob.low) && L.low <= ob.high && L.close >= ob.low) { add("Order Block (OB)", "long", ob.high); break; }
    if (isBull(ob) && ob.close - Math.min(...seg.map((x) => x.close)) >= 2 * a && pl && Math.min(...seg.map((x) => x.close)) < pl.price
      && later.every((x) => x.close <= ob.high) && L.high >= ob.low && L.close <= ob.high) { add("Order Block (OB)", "short", ob.low); break; }
  }

  // 29 Fair Value Gap
  for (let k = last - 2; k >= Math.max(1, last - 50); k--) {
    const a0 = c[k - 1]!, m = c[k]!, a2 = c[k + 1]!, a = atrS[k] ?? A;
    if (body(m) < a) continue;
    const later = c.slice(k + 2, last);
    if (isBull(m) && a2.low > a0.high) {
      const top = a2.low, bot = a0.high;
      if (later.every((x) => x.low > bot) && L.low <= top && L.close >= bot) { add("Fair Value Gap (FVG)", "long", (top + bot) / 2); break; }
    }
    if (isBear(m) && a2.high < a0.low) {
      const bot = a2.high, top = a0.low;
      if (later.every((x) => x.high < top) && L.high >= bot && L.close <= top) { add("Fair Value Gap (FVG)", "short", (top + bot) / 2); break; }
    }
  }

  // 30 / 31 BOS and CHoCH
  if (h1 && h2 && l1 && l2) {
    const up = h2.price > h1.price && l2.price > l1.price;
    const dn = h2.price < h1.price && l2.price < l1.price;
    if (up && crossUp(h2.price)) add("Break of Structure", "long", h2.price);
    if (dn && crossDn(l2.price)) add("Break of Structure", "short", l2.price);
    if (dn && crossUp(h2.price)) add("Change of Character", "long", h2.price);
    if (up && crossDn(l2.price)) add("Change of Character", "short", l2.price);
    // 35 / 36 Higher Low / Lower High entries
    const pl = c[l2.i]!, ph = c[h2.i]!;
    if (up && last - l2.i <= 5 && isBull(L) && L.close > pl.high) add("Higher Low Entry", "long", l2.price);
    if (dn && last - h2.i <= 5 && isBear(L) && L.close < ph.low) add("Lower High Entry", "short", h2.price);
  }

  // 32 / 33 Supply and Demand zones
  for (let k = last - 4; k >= Math.max(2, last - 80); k--) {
    const base = c.slice(k - 2, k + 1), a = atrS[k] ?? A;
    const bHi = Math.max(...base.map((x) => x.high)), bLo = Math.min(...base.map((x) => x.low));
    if (bHi - bLo > a) continue;
    const imp = c.slice(k + 1, Math.min(k + 6, last));
    if (!imp.length) continue;
    const later = c.slice(k + 1, last);
    if (bLo - Math.min(...imp.map((x) => x.low)) >= 2 * a && later.every((x) => x.close <= bHi) && L.high >= bLo && L.close <= bHi) { add("Supply Zone", "short", bLo); break; }
    if (Math.max(...imp.map((x) => x.high)) - bHi >= 2 * a && later.every((x) => x.close >= bLo) && L.low <= bHi && L.close >= bLo) { add("Demand Zone", "long", bHi); break; }
  }

  // 34 Range Trading
  const rw = c.slice(Math.max(0, last - 60), last);
  const rHi = Math.max(...rw.map((x) => x.high)), rLo = Math.min(...rw.map((x) => x.low));
  const rStart = last - rw.length;
  const tHi = PH.filter((p) => p.i >= rStart && Math.abs(p.price - rHi) <= tol).length;
  const tLo = PL.filter((p) => p.i >= rStart && Math.abs(p.price - rLo) <= tol).length;
  if (tHi >= 2 && tLo >= 2 && rHi - rLo >= 2 * A) {
    if (L.low <= rLo + tol && L.close > rLo && isBull(L)) add("Range Trading", "long", rLo);
    else if (L.high >= rHi - tol && L.close < rHi && isBear(L)) add("Range Trading", "short", rHi);
  }

  // 37 EMA Bounce
  const slope50 = ema50[last]! - ema50[last - 5]!;
  for (const e of [ema20[last]!, ema50[last]!]) {
    if (slope50 > 0 && Math.abs(L.low - e) <= tol && L.close > e && isBull(L)) { add("EMA Bounce", "long", e); break; }
    if (slope50 < 0 && Math.abs(L.high - e) <= tol && L.close < e && isBear(L)) { add("EMA Bounce", "short", e); break; }
  }

  // 38 / 39 Golden / Death cross within the last 10 bars (needs a real 200 EMA history)
  if (n >= 200) {
    for (let i = last; i > last - 10; i--) {
      const d0 = ema50[i]! - ema200[i]!, d1 = ema50[i - 1]! - ema200[i - 1]!;
      if (d1 <= 0 && d0 > 0) { add("Golden Cross", "long", ema200[last]!); break; }
      if (d1 >= 0 && d0 < 0) { add("Death Cross", "short", ema200[last]!); break; }
    }
  }

  // 40 / 41 RSI divergence
  if (l1 && l2 && last - l2.i <= 10 && l2.price < l1.price && rsi[l2.i]! > rsi[l1.i]! && rsi[l1.i]! <= 40) add("RSI Bullish Divergence", "long", l2.price);
  if (h1 && h2 && last - h2.i <= 10 && h2.price > h1.price && rsi[h2.i]! < rsi[h1.i]! && rsi[h1.i]! >= 60) add("RSI Bearish Divergence", "short", h2.price);

  // 42 Bollinger Squeeze
  if (n >= 100) {
    const widths = bb.slice(last - 100, last).map((b) => b.width);
    const minW = Math.min(...widths);
    const recentMin = Math.min(...bb.slice(last - 10, last).map((b) => b.width));
    const band = bb[last]!;
    if (recentMin <= minW) {
      if (L.close > band.upper) add("Bollinger Squeeze", "long", band.upper);
      else if (L.close < band.lower) add("Bollinger Squeeze", "short", band.lower);
    }
  }

  // 43 Fibonacci 61.8%
  const lh = PH[PH.length - 1], ll = PL[PL.length - 1];
  if (lh && ll) {
    if (ll.i < lh.i && lh.price - ll.price >= 3 * A) {
      const fib = lh.price - 0.618 * (lh.price - ll.price);
      if (L.low <= fib + tol && L.low >= fib - tol * 2 && L.close > fib && isBull(L)) add("Fibonacci 61.8%", "long", fib);
    } else if (lh.i < ll.i && lh.price - ll.price >= 3 * A) {
      const fib = ll.price + 0.618 * (lh.price - ll.price);
      if (L.high >= fib - tol && L.high <= fib + tol * 2 && L.close < fib && isBear(L)) add("Fibonacci 61.8%", "short", fib);
    }
  }

  // 47 / 50 Three White Soldiers / Black Crows
  const t3 = c.slice(-3), t0 = c[last - 3]!;
  const within = (x: SetupCandle, prev: SetupCandle) => x.open >= Math.min(prev.open, prev.close) && x.open <= Math.max(prev.open, prev.close);
  if (t3.every((x, j) => isBull(x) && body(x) >= 0.5 * A && x.close > (j ? t3[j - 1]! : t0).close && (j === 0 || within(x, t3[j - 1]!)))) add("Three White Soldiers", "long", t3[0]!.open);
  if (t3.every((x, j) => isBear(x) && body(x) >= 0.5 * A && x.close < (j ? t3[j - 1]! : t0).close && (j === 0 || within(x, t3[j - 1]!)))) add("Three Black Crows", "short", t3[0]!.open);

  // 48 Asia Session Breakout: Asia 00:00-08:00 UTC, London window 08:00-16:00 UTC.
  const ms = (t: number) => (t > 1e12 ? t : t * 1000);
  const dt = new Date(ms(L.time));
  const hr = dt.getUTCHours();
  if (hr >= 8 && hr < 16) {
    const day = dt.toISOString().slice(0, 10);
    const asia = c.filter((x) => { const d = new Date(ms(x.time)); return d.toISOString().slice(0, 10) === day && d.getUTCHours() < 8; });
    if (asia.length >= 2) {
      const ah = Math.max(...asia.map((x) => x.high)), al = Math.min(...asia.map((x) => x.low));
      if (crossUp(ah)) add("Asia Session Breakout", "long", ah);
      else if (crossDn(al)) add("Asia Session Breakout", "short", al);
    }
  }

  return out;
}

/** "Setup: A, B" line for alerts and notifications, or "" when nothing matched. */
export function setupAlertText(setups: RecognizedSetup[] | null | undefined): string {
  return setups?.length ? `Setup: ${setups.map((s) => s.name).join(", ")}` : "";
}
