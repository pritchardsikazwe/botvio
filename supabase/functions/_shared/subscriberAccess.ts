/** Shared, fail-closed paid-membership policy for UI and server requests. */
export function isActivePaidMembership(row: any, now = Date.now()): boolean {
  if (!row || row.status !== "active") return false;
  if (row.current_period_end && !(Date.parse(row.current_period_end) > now)) return false;
  const plan = row.pricing_plans;
  if (!plan) return false;
  const code = String(plan.maps_to_tier || plan.code || "").toLowerCase().trim();
  if (["", "free", "trial"].includes(code)) return false;
  return ["starter", "entry", "basic", "standard", "all_access", "all-access", "vip", "pro", "elite", "premium"].includes(code) || Number(plan.price_usd) > 0;
}

export async function requireSubscriber(client: any, headers: Record<string, string>, sports = false): Promise<{ userId: string; isStaff: boolean } | Response> {
  const reject = (status: number, error: string) => new Response(JSON.stringify({ ok: false, error, error_code: status === 401 ? "unauthorized" : "subscription_required", redirect: "/choose-plan" }), { status, headers: { ...headers, "Content-Type": "application/json" } });
  const { data, error } = await client.auth.getUser();
  if (error || !data?.user) return reject(401, "Sign in with an active subscription to use this feature.");
  const userId = data.user.id;
  const roles = await Promise.all(["admin", "super_admin"].map(role => client.rpc("has_role", { _user_id: userId, _role: role })));
  const isStaff = roles.some(result => !result.error && result.data === true);
  if (isStaff) return { userId, isStaff };
  const { data: rows, error: membershipError } = await client.from("user_plan_subscriptions")
    .select("status,current_period_end,pricing_plans(code,maps_to_tier,price_usd)").eq("user_id", userId).eq("status", "active");
  if (membershipError || !rows?.some((row: any) => isActivePaidMembership(row))) return reject(403, "An active paid subscription is required. Free trials do not include AI chart uploads or sports betting tools.");
  if (sports) {
    const access = await client.rpc("has_sports_betting_access", { _user_id: userId });
    if (access.error || access.data !== true) return reject(403, "Your subscription must include Sports Betting access.");
  }
  return { userId, isStaff };
}
