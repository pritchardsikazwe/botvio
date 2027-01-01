import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrentMembership } from "@/hooks/useCurrentMembership";
import { isActivePaidMembership } from "../../../supabase/functions/_shared/subscriberAccess";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function useSubscriberToolsAccess() {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const membership = useCurrentMembership();
  return { allowed: !!user && (isAdmin || isSuperAdmin || isActivePaidMembership(membership.data)), loading: !!user && membership.isLoading && !isAdmin && !isSuperAdmin };
}

export function SubscriberToolsGate({ children, feature }: { children: ReactNode; feature: string }) {
  const { allowed, loading } = useSubscriberToolsAccess();
  if (loading) return <p role="status" className="p-6 text-muted-foreground">Checking subscription…</p>;
  if (allowed) return <>{children}</>;
  return <Card className="m-4 border-primary/30">
    <CardHeader><CardTitle>{feature} — Subscription required</CardTitle>
      <CardDescription>AI chart uploads and sports betting tools are for subscribed members only. The free trial does not include these tools.</CardDescription></CardHeader>
    <CardContent className="flex flex-wrap gap-3"><Button asChild><Link to="/choose-plan">View memberships</Link></Button>
      <Button asChild variant="outline"><Link to="/auth?redirect=/choose-plan">Sign in</Link></Button></CardContent>
  </Card>;
}
