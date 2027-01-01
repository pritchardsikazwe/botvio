export interface HomeSignalRow {
  id: string;
  symbol: string;
  direction: string | null;
  timeframe: string | null;
  confidence: number | null;
  status: string | null;
  created_at: string;
}

/** Keep the newest saved setup for each market; never manufacture missing rows. */
export function latestUniqueSignals<T extends HomeSignalRow>(rows: T[], limit: number): T[] {
  const seen = new Set<string>();
  return [...rows]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .filter((row) => {
      const market = row.symbol.trim().toUpperCase();
      if (!market || seen.has(market)) return false;
      seen.add(market);
      return true;
    })
    .slice(0, Math.max(0, limit));
}

export function formatSignalTimeframe(timeframe: string | null | undefined): string {
  const value = (timeframe || "").trim().toUpperCase();
  const match = value.match(/^(\d+)\s*([MHD])$/);
  return match ? `${match[2]}${match[1]}` : value || "—";
}

export function displaySignalMarket(symbol: string): string {
  const value = symbol.trim();
  const volatility = value.match(/^R_(\d+)$/i);
  if (volatility) return `Volatility ${volatility[1]}`;
  const boom = value.match(/^BOOM\s*(\d+)(?:\s*INDEX)?$/i);
  if (boom) return `Boom ${boom[1]}`;
  const crash = value.match(/^CRASH\s*(\d+)(?:\s*INDEX)?$/i);
  if (crash) return `Crash ${crash[1]}`;
  return value.replace(/\s+Index$/i, "");
}

/** Percentage movement of the latest displayed candle against the previous one. */
export function latestCandleChangePercent(candles: Array<{ close: number }>): number | null {
  if (candles.length < 2) return null;
  const previous = candles[candles.length - 2]?.close;
  const latest = candles[candles.length - 1]?.close;
  if (!Number.isFinite(previous) || !Number.isFinite(latest) || previous === 0) return null;
  return ((latest - previous) / Math.abs(previous)) * 100;
}
