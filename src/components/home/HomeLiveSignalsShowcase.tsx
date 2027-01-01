import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Clock3,
  Headphones,
  LineChart,
  MonitorSmartphone,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useMarketFeed } from "@/hooks/useMarketFeed";
import {
  displaySignalMarket,
  formatSignalTimeframe,
  latestCandleChangePercent,
  latestUniqueSignals,
  type HomeSignalRow,
} from "@/lib/homeLiveSignals";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const SIGNAL_COLUMNS = "id,symbol,direction,timeframe,confidence,status,created_at,category,broker";
const SIGNAL_WINDOW_MS = 36 * 60 * 60 * 1000;

function usePublishedSignals(category: "syntx" | "synthetic", broker: "weltrade" | "deriv", limit: number) {
  return useQuery({
    queryKey: ["home-live-signals-showcase", category, broker, limit],
    queryFn: async () => {
      const since = new Date(Date.now() - SIGNAL_WINDOW_MS).toISOString();
      const [recent, daily] = await Promise.all([
        supabase
          .from("trading_signals")
          .select(SIGNAL_COLUMNS)
          .eq("category", category)
          .contains("broker", [broker])
          .eq("status", "ACTIVE")
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .limit(60),
        supabase.rpc("get_home_daily_signals"),
      ]);
      if (recent.error && daily.error) throw recent.error;
      const dailyRows = ((daily.data ?? []) as Array<HomeSignalRow & { category?: string; broker?: string[] }>)
        .filter((row) => row.status === "ACTIVE" && row.category === category && row.broker?.includes(broker));
      return latestUniqueSignals([...(recent.data ?? []), ...dailyRows] as HomeSignalRow[], limit);
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

function BrokerMark({ broker }: { broker: "weltrade" | "deriv" }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg font-black ${
        broker === "weltrade" ? "bg-weltrade text-weltrade-foreground" : "bg-deriv text-deriv-foreground"
      }`}
      aria-hidden="true"
    >
      {broker === "weltrade" ? "W" : "D"}
    </span>
  );
}

function SignalPanel({
  broker,
  title,
  signals,
  isLoading,
  isError,
  to,
}: {
  broker: "weltrade" | "deriv";
  title: string;
  signals: HomeSignalRow[] | undefined;
  isLoading: boolean;
  isError: boolean;
  to: string;
}) {
  const isWeltrade = broker === "weltrade";
  const rows = signals ?? [];
  const status = isLoading ? "LOADING" : isError ? "UNAVAILABLE" : rows.length ? "ACTIVE" : "NO SIGNALS";

  return (
    <div className={`overflow-hidden rounded-2xl border ${isWeltrade ? "border-weltrade/50" : "border-deriv/50"}`}>
      <div className={`flex items-center justify-between gap-3 bg-gradient-to-r px-4 py-3 ${isWeltrade ? "from-weltrade/80 to-weltrade/20" : "from-deriv/80 to-deriv/20"}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          <BrokerMark broker={broker} />
          <h3 className="truncate text-xl font-black">{title}</h3>
        </div>
        <Badge variant="outline" className="shrink-0 gap-1.5 border-success/40 bg-background/50 text-[10px] font-black text-success">
          <span className={`h-2 w-2 rounded-full ${rows.length && !isError ? "bg-success" : "bg-muted-foreground"}`} />
          {status}
        </Badge>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_2.8rem_3.8rem_4.3rem] gap-2 border-y border-border/50 bg-background/50 px-3 py-2 text-[9px] font-bold uppercase tracking-wide text-muted-foreground sm:grid-cols-[minmax(0,1fr)_4rem_5rem_5rem_5rem] sm:px-4">
        <span>Asset<span className="hidden sm:inline"> / Product</span></span><span><span className="sm:hidden">TF</span><span className="hidden sm:inline">Timeframe</span></span><span><span className="sm:hidden">Bias</span><span className="hidden sm:inline">Direction</span></span><span className="text-right"><span className="sm:hidden">Score</span><span className="hidden sm:inline">Confidence</span></span><span className="hidden text-right sm:block">Status</span>
      </div>

      <div className="min-h-[13rem] divide-y divide-border/40 bg-card/40">
        {rows.map((signal) => {
          const direction = (signal.direction || "").toUpperCase();
          const isBuy = direction === "BUY";
          return (
            <div key={signal.id} className="grid grid-cols-[minmax(0,1fr)_2.8rem_3.8rem_4.3rem] items-center gap-2 px-3 py-3 text-xs sm:grid-cols-[minmax(0,1fr)_4rem_5rem_5rem_5rem] sm:px-4">
              <div className="min-w-0">
                <Link to={`/chart/${encodeURIComponent(signal.symbol)}?signal=${encodeURIComponent(signal.id)}`} className="flex min-w-0 items-center gap-2 font-bold hover:text-primary">
                  {isWeltrade ? <BrokerMark broker={broker} /> : isBuy ? <TrendingUp className="h-4 w-4 shrink-0 text-deriv" /> : <TrendingDown className="h-4 w-4 shrink-0 text-deriv" />}
                  <span className="truncate">{displaySignalMarket(signal.symbol)}</span>
                </Link>
                <span className="mt-1 flex items-center gap-1 text-[9px] text-muted-foreground"><Clock3 className="h-2.5 w-2.5" />{new Date(signal.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {signal.status || "Saved"}</span>
              </div>
              <span className="font-mono font-bold">{formatSignalTimeframe(signal.timeframe)}</span>
              <span className={`flex items-center gap-1 font-black ${isBuy ? "text-success" : direction === "SELL" ? "text-destructive" : "text-muted-foreground"}`}>
                {isBuy ? <TrendingUp className="h-3.5 w-3.5" /> : direction === "SELL" ? <TrendingDown className="h-3.5 w-3.5" /> : null}{direction || "—"}
              </span>
              <span className="justify-self-end rounded-full border border-success/40 bg-success/10 px-2 py-1 font-mono text-[11px] font-black text-success">{signal.confidence == null ? "—" : `${signal.confidence}%`}</span>
              <span className="hidden justify-self-end text-[10px] font-bold text-muted-foreground sm:block">{signal.status || "SAVED"}</span>
            </div>
          );
        })}
        {!isLoading && !isError && rows.length === 0 && (
          <div className="flex min-h-[13rem] items-center justify-center px-5 text-center text-xs leading-5 text-muted-foreground">No active published {title} signals in the current 36-hour feed.</div>
        )}
        {isLoading && <div className="flex min-h-[13rem] items-center justify-center text-xs text-muted-foreground">Loading saved signals…</div>}
        {isError && <div className="flex min-h-[13rem] items-center justify-center px-5 text-center text-xs text-muted-foreground">Signal feed unavailable. Open the full Signals page to retry.</div>}
      </div>

      <Link to={to} className={`flex items-center justify-center gap-2 px-4 py-3 text-center text-xs font-black ${isWeltrade ? "bg-weltrade text-weltrade-foreground" : "bg-deriv text-deriv-foreground"}`}>
        <BarChart3 className="h-4 w-4" />{title} Signals – Review the setups <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

const QUOTES = [
  { symbol: "EUR/USD", feedSymbol: "frxEURUSD", decimals: 5, to: "/eur-usd" },
  { symbol: "GBP/USD", feedSymbol: "frxGBPUSD", decimals: 5, to: "/gbp-usd" },
  { symbol: "XAU/USD", feedSymbol: "frxXAUUSD", decimals: 2, to: "/gold" },
  { symbol: "BTC/USD", feedSymbol: "cryBTCUSD", decimals: 2, to: "/bitcoin" },
];

function LiveQuote({ symbol, feedSymbol, decimals, to }: (typeof QUOTES)[number]) {
  const { candles, price, status } = useMarketFeed({ source: "deriv", feedSymbol, timeframe: "15m", historyLimit: 30, flushMs: 1000 });
  const change = latestCandleChangePercent(candles);
  return (
    <Link to={to} className="min-w-0 rounded-xl border border-border/60 bg-background/50 px-3 py-2.5 transition hover:border-success/50">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-black">{symbol}</span>
        <span className={`text-[8px] font-bold uppercase ${status === "live" ? "text-success" : "text-muted-foreground"}`}>{status === "live" ? "Live" : status}</span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="font-mono text-sm font-bold">{price == null ? "—" : price.toLocaleString(undefined, { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}</span>
        <span className={`font-mono text-[10px] font-bold ${change == null ? "text-muted-foreground" : change >= 0 ? "text-success" : "text-destructive"}`}>
          {change == null ? "15m —" : `${change >= 0 ? "+" : ""}${change.toFixed(2)}% · 15m`}
        </span>
      </div>
    </Link>
  );
}

const FEATURES = [
  { icon: ShieldCheck, title: "Risk-aware setups", text: "Review stops and targets" },
  { icon: Zap, title: "Real-Time Signals", text: "Latest published setups" },
  { icon: MonitorSmartphone, title: "Any Device", text: "Web, Mobile & App" },
  { icon: Headphones, title: "WhatsApp Support", text: "Talk to the Botvio team" },
  { icon: BarChart3, title: "Track Your Results", text: "Review wins and losses" },
];

export function HomeLiveSignalsShowcase({ onCreateAccount }: { onCreateAccount: () => void }) {
  const { user } = useAuth();
  const weltrade = usePublishedSignals("syntx", "weltrade", 4);
  const deriv = usePublishedSignals("synthetic", "deriv", 5);

  return (
    <section className="relative overflow-hidden border-y border-success/30 bg-background" aria-labelledby="home-live-signals-showcase">
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-weltrade/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-success/15 blur-3xl" />
      <div className="container relative mx-auto px-4 py-10 sm:py-14">
        <div className="overflow-hidden rounded-3xl border border-success/40 bg-card/60 shadow-2xl shadow-success/5">
          <div className="relative grid gap-7 border-b border-success/30 bg-gradient-to-br from-weltrade/15 via-card to-success/10 p-5 sm:p-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
            <div>
              <Badge variant="outline" className="mb-4 border-success/40 bg-success/10 text-[10px] font-black uppercase tracking-[0.18em] text-success">Botvio.live · Live market workflow</Badge>
              <h2 id="home-live-signals-showcase" className="text-4xl font-black italic leading-[0.95] tracking-tight sm:text-5xl">Live Trading <span className="block text-primary">Signals</span></h2>
              <p className="mt-3 text-2xl font-black">with <span className="text-weltrade">Weltrade</span> <span className="text-muted-foreground">&</span> <span className="text-deriv">Deriv</span></p>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">Review real published setups, live market prices and risk levels before you trade. Confidence scores describe the saved setup, not a guaranteed outcome.</p>
              <Button asChild size="lg" className="mt-5 font-black"><Link to="/signals">Start Trading Now <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
            </div>
            <div className="relative rounded-2xl border border-weltrade/30 bg-background/50 p-5">
              <ArrowUpRight className="absolute -right-2 -top-5 h-20 w-20 text-success/30" strokeWidth={1.5} aria-hidden="true" />
              <div className="relative flex items-center gap-3">
                <div className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-weltrade/40 bg-weltrade/10 px-3 py-4"><BrokerMark broker="weltrade" /><span className="font-black">Weltrade</span></div>
                <div className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-deriv/40 bg-deriv/10 px-3 py-4"><BrokerMark broker="deriv" /><span className="font-black">Deriv</span></div>
              </div>
              <ul className="relative mt-5 grid gap-3 text-sm font-semibold sm:grid-cols-2">
                {["Forex & Synthetic", "Published BUY/SELL", "Signal confidence", "Live market updates"].map((item) => <li key={item} className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-success text-success-foreground"><Check className="h-3.5 w-3.5" /></span>{item}</li>)}
              </ul>
            </div>
          </div>

          <div className="p-3 sm:p-5">
            <div className="mb-4 flex items-center justify-center gap-2 text-center"><LineChart className="h-6 w-6 text-success" /><h3 className="text-2xl font-black sm:text-3xl">LIVE SIGNALS</h3></div>
            <div className="grid gap-4 lg:grid-cols-2">
              <SignalPanel broker="weltrade" title="Weltrade" signals={weltrade.data} isLoading={weltrade.isLoading} isError={weltrade.isError} to="/weltrade" />
              <SignalPanel broker="deriv" title="Deriv" signals={deriv.data} isLoading={deriv.isLoading} isError={deriv.isError} to="/synthetic-hub" />
            </div>
            <p className="mt-3 text-center text-[10px] leading-4 text-muted-foreground">Source: Botvio published signals from the last 36 hours. Empty markets remain empty; no signal rows are invented.</p>
          </div>

          <div className="border-t border-border/50 bg-card/80 p-3 sm:p-5">
            <div className="mb-3 flex items-center gap-2"><LineChart className="h-5 w-5 text-success" /><h3 className="font-black">Trending Markets</h3><span className="text-[10px] text-muted-foreground">Deriv live prices · latest 15m candle change</span></div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{QUOTES.map((quote) => <LiveQuote key={quote.feedSymbol} {...quote} />)}</div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border/50 p-3 sm:grid-cols-3 sm:p-5 lg:grid-cols-5">
            {FEATURES.map(({ icon: Icon, title, text }) => <div key={title} className="rounded-xl border border-success/30 bg-background/40 p-3 text-center"><Icon className="mx-auto h-6 w-6 text-success" /><h4 className="mt-2 text-xs font-black">{title}</h4><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{text}</p></div>)}
          </div>

          <div className="border-t border-success/30 bg-gradient-to-r from-success/10 via-card to-primary/10 p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3"><Trophy className="h-9 w-9 shrink-0 text-primary" /><div><h3 className="text-lg font-black sm:text-xl">Build your trading plan with Botvio</h3><p className="mt-1 text-xs text-muted-foreground">Explore real signals, market context and your recorded results.</p></div></div>
              {user ? <Button asChild size="lg" className="shrink-0 bg-success font-black text-success-foreground hover:bg-success/90"><Link to="/signals">Open Signals <ArrowRight className="ml-2 h-4 w-4" /></Link></Button> : <Button size="lg" onClick={onCreateAccount} className="shrink-0 bg-success font-black text-success-foreground hover:bg-success/90">Create Free Account <ArrowRight className="ml-2 h-4 w-4" /></Button>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
