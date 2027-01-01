import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bot, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { isStoreBuild } from "@/lib/mobile";

const KEY = "botvio_new_year_2027_notice_v1";

/** One-time homepage announcement per browser/app install. */
export function MembersOnlyNotice() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname !== "/" || isStoreBuild()) return;
    try { if (localStorage.getItem(KEY)) return; } catch { /* Still show when storage is unavailable. */ }
    const t = setTimeout(() => setOpen(true), 800);
    return () => clearTimeout(t);
  }, [pathname]);

  if (!open || pathname !== "/" || isStoreBuild()) return null;
  const close = () => { try { localStorage.setItem(KEY, new Date().toISOString()); } catch {} setOpen(false); };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <DialogContent className="z-[120] max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border-primary/30 bg-card p-6 text-center shadow-xl">
        <div className="mx-auto flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary"><Sparkles className="h-4 w-4" /> A fresh start for traders</div>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Bot className="h-9 w-9" /></div>
        <DialogTitle className="text-3xl font-extrabold">Happy New Year 2027!</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed">
          Wishing the Botvio community a year of disciplined trading, learning and smarter decisions.
        </DialogDescription>
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <h3 className="font-bold text-foreground">The Botvio Robot has been upgraded</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Start 2027 with Botvio. Subscribe to access the upgraded robot and the trading tools included in your membership.</p>
        </div>
        <p className="text-xs text-muted-foreground">New to Botvio? Sign up for a 7-day free trial. AI chart uploads and sports tools require a paid subscription.</p>
        <div className="flex flex-col gap-2">
          <Button asChild className="font-bold" onClick={close}><Link to="/choose-plan">Subscribe now</Link></Button>
          <Button asChild variant="outline" onClick={close}><Link to="/auth?mode=signup">Sign up for a 7-day free trial</Link></Button>
          <Button variant="ghost" onClick={close}>Maybe later</Button>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">Trade responsibly. Trading involves risk; upgrades do not guarantee profits.</p>
      </DialogContent>
    </Dialog>
  );
}
