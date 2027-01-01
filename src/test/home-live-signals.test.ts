import { describe, expect, it } from "vitest";
import { displaySignalMarket, formatSignalTimeframe, latestCandleChangePercent, latestUniqueSignals, type HomeSignalRow } from "@/lib/homeLiveSignals";

const row = (id: string, symbol: string, created_at: string): HomeSignalRow => ({
  id, symbol, created_at, direction: "BUY", timeframe: "15m", confidence: 80, status: "ACTIVE",
});

describe("homepage live signals showcase", () => {
  it("keeps only the newest real row for each market", () => {
    const rows = [row("old", "GainX 600", "2027-01-01T10:00:00Z"), row("new", "GainX 600", "2027-01-01T11:00:00Z"), row("other", "Boom 500 Index", "2027-01-01T10:30:00Z")];
    expect(latestUniqueSignals(rows, 4).map((item) => item.id)).toEqual(["new", "other"]);
  });

  it("does not invent rows when the saved feed is empty", () => {
    expect(latestUniqueSignals([], 5)).toEqual([]);
  });

  it("normalizes saved timeframes and common Deriv market names", () => {
    expect(formatSignalTimeframe("15m")).toBe("M15");
    expect(formatSignalTimeframe("1H")).toBe("H1");
    expect(displaySignalMarket("R_75")).toBe("Volatility 75");
    expect(displaySignalMarket("Boom 500 Index")).toBe("Boom 500");
  });

  it("calculates the latest candle change and rejects incomplete data", () => {
    expect(latestCandleChangePercent([{ close: 100 }, { close: 101 }])).toBeCloseTo(1);
    expect(latestCandleChangePercent([{ close: 100 }, { close: 99 }])).toBeCloseTo(-1);
    expect(latestCandleChangePercent([{ close: 100 }])).toBeNull();
    expect(latestCandleChangePercent([{ close: 0 }, { close: 1 }])).toBeNull();
  });
});
